import {
  DEFAULT_CONFIG,
  EVIDENCE_BASIS,
  RISK_TYPES,
  SEVERITIES,
} from './constants.js';

/**
 * Normalizes a string for case-insensitive comparisons.
 * @param {string | null | undefined} value
 * @returns {string}
 */
function norm(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

/**
 * Determines whether a Jira issue is considered completed based on statusCategory.
 * Returns null when status information is missing or unknown.
 * @param {object} issue
 * @returns {boolean | null}
 */
export function isIssueDone(issue) {
  const cat = norm(issue?.statusCategory);
  if (cat === 'done') return true;
  if (cat === 'new' || cat === 'indeterminate' || cat === 'to do' || cat === 'in progress') {
    return false;
  }
  const statusName = norm(issue?.status);
  if (statusName === 'done' || statusName === 'closed' || statusName === 'resolved') {
    return true;
  }
  if (!cat && !statusName) return null;
  return false;
}

/**
 * Builds a clickable Jira issue URL if baseUrl is available.
 * @param {string | null | undefined} baseUrl
 * @param {string} key
 * @returns {string | null}
 */
function buildIssueUrl(baseUrl, key) {
  if (!baseUrl || !key) return null;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return `${cleanBase}/browse/${encodeURIComponent(key)}`;
}

/**
 * Checks whether an issue represents an explicitly identified testing/QA task.
 * Distinguishes verified issueType vs heuristic summary/label matching.
 * @param {object} issue
 * @param {object} config
 * @returns {{ isTesting: boolean, basis: string, matchedSignal: string | null }}
 */
export function classifyTestingIssue(issue, config = DEFAULT_CONFIG) {
  const issueType = norm(issue?.issueType);
  if (config.testingIssueTypes.includes(issueType)) {
    return {
      isTesting: true,
      basis: EVIDENCE_BASIS.VERIFIED,
      matchedSignal: `Issue type "${issue.issueType}"`,
    };
  }

  const summary = norm(issue?.summary);
  const labels = Array.isArray(issue?.labels) ? issue.labels.map(norm) : [];

  for (const kw of config.testingKeywords) {
    if (labels.includes(kw)) {
      return {
        isTesting: true,
        basis: EVIDENCE_BASIS.HEURISTIC,
        matchedSignal: `Label "${kw}"`,
      };
    }
  }

  // Word-boundary match in summary to avoid false positives like "latest" matching "test"
  for (const kw of config.testingKeywords) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(summary)) {
      return {
        isTesting: true,
        basis: EVIDENCE_BASIS.HEURISTIC,
        matchedSignal: `Summary keyword "${kw}"`,
      };
    }
  }

  return { isTesting: false, basis: EVIDENCE_BASIS.VERIFIED, matchedSignal: null };
}

/**
 * Parses an ISO date string (YYYY-MM-DD or full ISO) to epoch ms at end of day UTC
 * for due-date comparison, or null if invalid.
 * @param {string | null | undefined} dateStr
 * @returns {number | null}
 */
function parseDueDateMs(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const ms = Date.parse(`${trimmed}T23:59:59.999Z`);
    return Number.isNaN(ms) ? null : ms;
  }
  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Deduplicates normalized issues by key (case-insensitive), keeping the first occurrence.
 * @param {Array<object>} issues
 * @returns {{ uniqueIssues: Array<object>, duplicateKeys: Array<string> }}
 */
export function deduplicateIssues(issues) {
  const seen = new Set();
  const uniqueIssues = [];
  const duplicateKeys = [];

  for (const issue of issues || []) {
    if (!issue || !issue.key) continue;
    const key = String(issue.key).trim().toUpperCase();
    if (seen.has(key)) {
      duplicateKeys.push(key);
      continue;
    }
    seen.add(key);
    uniqueIssues.push({ ...issue, key });
  }

  return { uniqueIssues, duplicateKeys };
}

/**
 * Pure risk detection function. Inspects normalized Jira issues and data retrieval
 * metadata to produce evidence-backed risk items.
 *
 * @param {Array<object>} rawIssues
 * @param {object} options
 * @param {string} [options.baseUrl]
 * @param {Date | string} [options.referenceDate]
 * @param {object} [options.dataStatus] - { incomplete?: boolean, errors?: string[], missingFieldsCount?: number }
 * @param {object} [options.config]
 * @returns {{ risks: Array<object>, metrics: object, uniqueIssues: Array<object>, duplicateKeys: Array<string> }}
 */
export function detectRisks(rawIssues, options = {}) {
  const config = options.config || DEFAULT_CONFIG;
  const baseUrl = options.baseUrl || null;
  const refDateMs = options.referenceDate
    ? new Date(options.referenceDate).getTime()
    : Date.now();
  const dataStatus = options.dataStatus || {};

  const { uniqueIssues, duplicateKeys } = deduplicateIssues(rawIssues);
  const risks = [];

  let completedCount = 0;
  let incompleteCount = 0;
  let unknownStatusCount = 0;
  let openHighPriorityCount = 0;
  let unresolvedBlockersCount = 0;
  let unassignedOpenCount = 0;
  let overdueOpenCount = 0;
  let incompleteTestingCount = 0;
  let missingEvidenceCount = 0;

  if (dataStatus.incomplete) {
    missingEvidenceCount += 1;
    risks.push({
      id: 'missing-evidence-partial-fetch',
      type: RISK_TYPES.MISSING_EVIDENCE,
      severity: SEVERITIES.UNKNOWN,
      evidenceBasis: EVIDENCE_BASIS.UNKNOWN,
      issueKeys: [],
      issueLinks: [],
      explanation:
        'Issue retrieval was partial or failed; release evidence is incomplete and cannot guarantee full coverage.',
      observedEvidence:
        Array.isArray(dataStatus.errors) && dataStatus.errors.length > 0
          ? dataStatus.errors.join('; ')
          : 'Data retrieval marked as incomplete.',
      recommendedAction:
        'Verify Jira permissions and network connectivity, then click Reassess to fetch complete release data.',
      isReleaseGate: false,
    });
  }

  for (const issue of uniqueIssues) {
    const done = isIssueDone(issue);
    const issueUrl = buildIssueUrl(baseUrl, issue.key);

    if (done === null) {
      unknownStatusCount += 1;
      missingEvidenceCount += 1;
      risks.push({
        id: `missing-status-${issue.key}`,
        type: RISK_TYPES.MISSING_EVIDENCE,
        severity: SEVERITIES.UNKNOWN,
        evidenceBasis: EVIDENCE_BASIS.UNKNOWN,
        issueKeys: [issue.key],
        issueLinks: issueUrl ? [{ key: issue.key, url: issueUrl }] : [],
        explanation: `Issue ${issue.key} has missing or unreadable status information.`,
        observedEvidence: 'Status and statusCategory fields were null or unavailable.',
        recommendedAction: `Inspect ${issue.key} in Jira to confirm its workflow status and permissions.`,
        isReleaseGate: false,
      });
      continue;
    }

    if (done) {
      completedCount += 1;
      continue;
    }

    incompleteCount += 1;

    // 1. Unresolved blocking dependencies (respecting link type and direction)
    const links = Array.isArray(issue.issueLinks) ? issue.issueLinks : [];
    for (const link of links) {
      const inwardLabel = norm(link?.inwardLabel);
      const typeName = norm(link?.typeName);
      const isBlockingInward =
        Boolean(link?.inwardIssueKey) &&
        (inwardLabel.includes('blocked by') || typeName === 'blocks');

      if (!isBlockingInward) {
        // Outward "blocks" or non-blocking links ("relates to", "duplicates") are not blockers on this issue.
        continue;
      }

      if (link.inwardIssueInaccessible || !link.inwardIssueStatusCategory && !link.inwardIssueStatus) {
        missingEvidenceCount += 1;
        risks.push({
          id: `unknown-blocker-${issue.key}-${link.inwardIssueKey}`,
          type: RISK_TYPES.MISSING_EVIDENCE,
          severity: SEVERITIES.UNKNOWN,
          evidenceBasis: EVIDENCE_BASIS.UNKNOWN,
          issueKeys: [issue.key, link.inwardIssueKey],
          issueLinks: [
            ...(issueUrl ? [{ key: issue.key, url: issueUrl }] : []),
            ...(buildIssueUrl(baseUrl, link.inwardIssueKey)
              ? [{ key: link.inwardIssueKey, url: buildIssueUrl(baseUrl, link.inwardIssueKey) }]
              : []),
          ],
          explanation: `${issue.key} references blocker ${link.inwardIssueKey}, but its status could not be verified.`,
          observedEvidence: `Link "${link.inwardLabel || 'is blocked by'}" -> ${link.inwardIssueKey} (status inaccessible or missing).`,
          recommendedAction: `Verify access permissions and completion status of ${link.inwardIssueKey} before releasing.`,
          isReleaseGate: false,
        });
        continue;
      }

      const blockerDone = isIssueDone({
        status: link.inwardIssueStatus,
        statusCategory: link.inwardIssueStatusCategory,
      });

      if (blockerDone === false) {
        unresolvedBlockersCount += 1;
        const blockerUrl = buildIssueUrl(baseUrl, link.inwardIssueKey);
        risks.push({
          id: `blocker-${issue.key}-by-${link.inwardIssueKey}`,
          type: RISK_TYPES.BLOCKING_DEPENDENCY,
          severity: SEVERITIES.CRITICAL,
          evidenceBasis: EVIDENCE_BASIS.VERIFIED,
          issueKeys: [issue.key, link.inwardIssueKey],
          issueLinks: [
            ...(issueUrl ? [{ key: issue.key, url: issueUrl }] : []),
            ...(blockerUrl ? [{ key: link.inwardIssueKey, url: blockerUrl }] : []),
          ],
          explanation: `${issue.key} is blocked by unresolved issue ${link.inwardIssueKey}.`,
          observedEvidence: `${issue.key} (${issue.status || 'Open'}) "${link.inwardLabel || 'is blocked by'}" ${link.inwardIssueKey} (${link.inwardIssueStatus || 'Open'}).`,
          recommendedAction: `Resolve ${link.inwardIssueKey} first to unblock ${issue.key}.`,
          isReleaseGate: true,
        });
      }
    }

    // 2. Unresolved high-priority issues
    const priorityNorm = norm(issue.priority);
    if (config.criticalPriorities.includes(priorityNorm)) {
      openHighPriorityCount += 1;
      risks.push({
        id: `critical-priority-${issue.key}`,
        type: RISK_TYPES.HIGH_PRIORITY_ISSUE,
        severity: SEVERITIES.CRITICAL,
        evidenceBasis: EVIDENCE_BASIS.VERIFIED,
        issueKeys: [issue.key],
        issueLinks: issueUrl ? [{ key: issue.key, url: issueUrl }] : [],
        explanation: `Unresolved ${issue.priority} priority ${issue.issueType || 'issue'} ${issue.key}: ${issue.summary || 'No summary'}.`,
        observedEvidence: `Priority=${issue.priority}, Status=${issue.status || 'Open'}, Type=${issue.issueType || 'Unknown'}.`,
        recommendedAction: `Resolve or explicitly descope ${issue.key} before shipping.`,
        isReleaseGate: true,
      });
    } else if (config.highPriorities.includes(priorityNorm)) {
      openHighPriorityCount += 1;
      risks.push({
        id: `high-priority-${issue.key}`,
        type: RISK_TYPES.HIGH_PRIORITY_ISSUE,
        severity: SEVERITIES.HIGH,
        evidenceBasis: EVIDENCE_BASIS.VERIFIED,
        issueKeys: [issue.key],
        issueLinks: issueUrl ? [{ key: issue.key, url: issueUrl }] : [],
        explanation: `Unresolved High priority ${issue.issueType || 'issue'} ${issue.key}: ${issue.summary || 'No summary'}.`,
        observedEvidence: `Priority=${issue.priority}, Status=${issue.status || 'Open'}.`,
        recommendedAction: `Prioritize completion or risk sign-off for ${issue.key}.`,
        isReleaseGate: false,
      });
    }

    // 3. Overdue unfinished issues
    const dueMs = parseDueDateMs(issue.dueDate);
    if (dueMs !== null && dueMs < refDateMs) {
      overdueOpenCount += 1;
      risks.push({
        id: `overdue-${issue.key}`,
        type: RISK_TYPES.OVERDUE_ISSUE,
        severity: SEVERITIES.HIGH,
        evidenceBasis: EVIDENCE_BASIS.VERIFIED,
        issueKeys: [issue.key],
        issueLinks: issueUrl ? [{ key: issue.key, url: issueUrl }] : [],
        explanation: `Unfinished issue ${issue.key} is past its due date (${issue.dueDate}).`,
        observedEvidence: `DueDate=${issue.dueDate}, Status=${issue.status || 'Open'}.`,
        recommendedAction: `Confirm updated delivery date or complete ${issue.key} immediately.`,
        isReleaseGate: false,
      });
    }

    // 4. Unassigned unfinished release work
    if (!issue.assignee) {
      unassignedOpenCount += 1;
      risks.push({
        id: `unassigned-${issue.key}`,
        type: RISK_TYPES.UNASSIGNED_WORK,
        severity: SEVERITIES.MEDIUM,
        evidenceBasis: EVIDENCE_BASIS.VERIFIED,
        issueKeys: [issue.key],
        issueLinks: issueUrl ? [{ key: issue.key, url: issueUrl }] : [],
        explanation: `Unfinished issue ${issue.key} has no assignee.`,
        observedEvidence: `Assignee=Unassigned, Status=${issue.status || 'Open'}.`,
        recommendedAction: `Assign an owner to ${issue.key} or remove it from the release scope.`,
        isReleaseGate: false,
      });
    }

    // 5. Incomplete explicitly identified testing tasks
    const testingCheck = classifyTestingIssue(issue, config);
    if (testingCheck.isTesting) {
      incompleteTestingCount += 1;
      risks.push({
        id: `incomplete-testing-${issue.key}`,
        type: RISK_TYPES.INCOMPLETE_TESTING,
        severity: SEVERITIES.HIGH,
        evidenceBasis: testingCheck.basis,
        issueKeys: [issue.key],
        issueLinks: issueUrl ? [{ key: issue.key, url: issueUrl }] : [],
        explanation: `Testing/QA task ${issue.key} is still incomplete (${issue.status || 'Open'}).`,
        observedEvidence: `${testingCheck.matchedSignal}, Status=${issue.status || 'Open'}.`,
        recommendedAction: `Complete verification task ${issue.key} and record test results before release.`,
        isReleaseGate: false,
      });
    }
  }

  // Sort risks deterministically by severity rank then id
  const severityRank = {
    [SEVERITIES.CRITICAL]: 0,
    [SEVERITIES.HIGH]: 1,
    [SEVERITIES.MEDIUM]: 2,
    [SEVERITIES.UNKNOWN]: 3,
    [SEVERITIES.LOW]: 4,
  };
  risks.sort((a, b) => {
    const rankDiff = (severityRank[a.severity] ?? 99) - (severityRank[b.severity] ?? 99);
    if (rankDiff !== 0) return rankDiff;
    return a.id.localeCompare(b.id);
  });

  return {
    risks,
    uniqueIssues,
    duplicateKeys,
    metrics: {
      totalIssues: uniqueIssues.length,
      completedIssues: completedCount,
      incompleteIssues: incompleteCount,
      unknownStatusIssues: unknownStatusCount,
      openHighPriorityIssues: openHighPriorityCount,
      unresolvedBlockingDependencies: unresolvedBlockersCount,
      unassignedOpenIssues: unassignedOpenCount,
      overdueIssues: overdueOpenCount,
      incompleteTestingIssues: incompleteTestingCount,
      missingEvidenceCount,
    },
  };
}
