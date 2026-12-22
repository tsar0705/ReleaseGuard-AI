/**
 * Normalizes raw Jira Cloud REST API v3 issue payloads into the clean
 * domain shape consumed by the ReleaseGuard AI assessment engine.
 * Preserves missing/inaccessible markers rather than fabricating defaults.
 */

/**
 * Extracts plain text from a Jira Cloud Atlassian Document Format (ADF) description
 * or returns a string description as-is.
 * @param {object | string | null | undefined} description
 * @returns {string | null}
 */
export function extractDescriptionText(description) {
  if (!description) return null;
  if (typeof description === 'string') return description.trim() || null;

  const chunks = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.text === 'string') {
      chunks.push(node.text);
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  };
  walk(description);
  const text = chunks.join(' ').replace(/\s+/g, ' ').trim();
  return text || null;
}

/**
 * Extracts the Jira site origin (e.g. https://example.atlassian.net) from an issue's self URL.
 * @param {Array<object>} rawIssues
 * @returns {string | null}
 */
export function extractSiteBaseUrl(rawIssues) {
  for (const issue of rawIssues || []) {
    if (typeof issue?.self === 'string') {
      try {
        const url = new URL(issue.self);
        return url.origin;
      } catch {
        // Ignore malformed self URL
      }
    }
  }
  return null;
}

/**
 * Normalizes a single raw Jira REST API v3 issue into the engine domain model.
 * @param {object} rawIssue
 * @returns {object | null}
 */
export function normalizeJiraIssue(rawIssue) {
  if (!rawIssue || !rawIssue.key) return null;
  const fields = rawIssue.fields || {};

  const issueLinks = Array.isArray(fields.issuelinks)
    ? fields.issuelinks.map((link) => {
        const inward = link?.inwardIssue || null;
        const outward = link?.outwardIssue || null;
        return {
          id: link?.id || null,
          typeName: link?.type?.name || null,
          inwardLabel: link?.type?.inward || null,
          outwardLabel: link?.type?.outward || null,
          inwardIssueKey: inward?.key || null,
          inwardIssueSummary: inward?.fields?.summary || null,
          inwardIssueStatus: inward?.fields?.status?.name || null,
          inwardIssueStatusCategory:
            inward?.fields?.status?.statusCategory?.key || null,
          inwardIssueInaccessible: Boolean(
            inward && (!inward.fields || !inward.fields.status)
          ),
          outwardIssueKey: outward?.key || null,
          outwardIssueStatus: outward?.fields?.status?.name || null,
          outwardIssueStatusCategory:
            outward?.fields?.status?.statusCategory?.key || null,
        };
      })
    : [];

  const fixVersions = Array.isArray(fields.fixVersions)
    ? fields.fixVersions.map((v) => ({
        id: v?.id ? String(v.id) : null,
        name: v?.name || null,
        released: Boolean(v?.released),
        releaseDate: v?.releaseDate || null,
      }))
    : [];

  return {
    key: String(rawIssue.key).trim().toUpperCase(),
    summary: fields.summary || null,
    status: fields.status?.name || null,
    statusCategory: fields.status?.statusCategory?.key || null,
    priority: fields.priority?.name || null,
    issueType: fields.issuetype?.name || null,
    assignee: fields.assignee
      ? {
          accountId: fields.assignee.accountId || null,
          displayName: fields.assignee.displayName || 'Assigned User',
        }
      : null,
    updated: fields.updated || null,
    dueDate: fields.duedate || null,
    labels: Array.isArray(fields.labels) ? fields.labels : [],
    fixVersions,
    issueLinks,
    description: extractDescriptionText(fields.description),
  };
}

/**
 * Normalizes an array of raw Jira issues.
 * @param {Array<object>} rawIssues
 * @returns {Array<object>}
 */
export function normalizeJiraIssues(rawIssues) {
  return (rawIssues || []).map(normalizeJiraIssue).filter(Boolean);
}
