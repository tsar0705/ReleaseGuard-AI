import api, { route } from '@forge/api';
import { extractSiteBaseUrl, normalizeJiraIssues } from './normalizer.js';

const ISSUE_FIELDS = [
  'summary',
  'status',
  'priority',
  'issuetype',
  'assignee',
  'updated',
  'duedate',
  'issuelinks',
  'fixVersions',
  'description',
  'labels',
];

/**
 * Validates a Jira project key to prevent JQL injection.
 * @param {string} projectKey
 * @returns {string}
 */
export function sanitizeProjectKey(projectKey) {
  if (typeof projectKey !== 'string') {
    throw new Error('Project key is required.');
  }
  const trimmed = projectKey.trim();
  if (!/^[A-Za-z][A-Za-z0-9_]{0,24}$/.test(trimmed)) {
    throw new Error(`Invalid Jira project key format: "${trimmed}"`);
  }
  return trimmed.toUpperCase();
}

/**
 * Builds a safe JQL query for either a specific fixVersion ID or bounded project issues.
 * @param {string} projectKey
 * @param {string | null | undefined} versionId
 * @returns {string}
 */
export function buildReleaseJql(projectKey, versionId) {
  const safeKey = sanitizeProjectKey(projectKey);
  if (versionId && versionId !== 'ALL_RECENT') {
    const trimmedId = String(versionId).trim();
    if (!/^\d+$/.test(trimmedId)) {
      throw new Error(`Invalid Jira version ID: "${trimmedId}"`);
    }
    return `project = "${safeKey}" AND fixVersion = ${trimmedId} ORDER BY updated DESC`;
  }
  return `project = "${safeKey}" ORDER BY updated DESC`;
}

/**
 * Fetches all release versions for a Jira project using the current user's permissions.
 * @param {string} projectKey
 * @returns {Promise<Array<object>>}
 */
export async function fetchProjectVersions(projectKey) {
  const safeKey = sanitizeProjectKey(projectKey);
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/project/${safeKey}/versions`, {
      headers: { Accept: 'application/json' },
    });

  if (!response.ok) {
    const errorText = await response.text();
    const err = new Error(
      `Failed to fetch project versions (${response.status}): ${errorText}`
    );
    err.status = response.status;
    throw err;
  }

  const versions = await response.json();
  if (!Array.isArray(versions)) return [];

  return versions.map((v) => ({
    id: String(v.id),
    name: v.name,
    description: v.description || null,
    released: Boolean(v.released),
    archived: Boolean(v.archived),
    releaseDate: v.releaseDate || null,
    overdue: Boolean(v.overdue),
  }));
}

/**
 * Fetches Jira issues via POST /rest/api/3/search/jql with cursor pagination
 * (nextPageToken) and safe bounds. If pagination fails mid-way, returns partial
 * results with dataStatus.incomplete = true so the engine reports INSUFFICIENT EVIDENCE.
 *
 * @param {object} params
 * @param {string} params.projectKey
 * @param {string | null} [params.versionId]
 * @param {number} [params.maxIssues=200]
 * @returns {Promise<{ issues: Array<object>, baseUrl: string | null, dataStatus: { incomplete: boolean, errors: string[], pagesFetched: number } }>}
 */
export async function fetchReleaseIssues({
  projectKey,
  versionId = null,
  maxIssues = 200,
}) {
  const jql = buildReleaseJql(projectKey, versionId);
  const rawIssues = [];
  const errors = [];
  let nextPageToken = null;
  let pagesFetched = 0;
  let incomplete = false;
  const maxPages = Math.max(1, Math.ceil(maxIssues / 100));

  while (pagesFetched < maxPages && rawIssues.length < maxIssues) {
    const pageSize = Math.min(100, maxIssues - rawIssues.length);
    const body = {
      jql,
      maxResults: pageSize,
      fields: ISSUE_FIELDS,
    };
    if (nextPageToken) {
      body.nextPageToken = nextPageToken;
    }

    let response;
    try {
      response = await api
        .asUser()
        .requestJira(route`/rest/api/3/search/jql`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
    } catch (networkErr) {
      incomplete = true;
      errors.push(`Network error during Jira search: ${networkErr.message}`);
      break;
    }

    if (response.status === 429) {
      incomplete = true;
      errors.push('Jira API rate limit (429) encountered during pagination.');
      break;
    }

    if (!response.ok) {
      const errorText = await response.text();
      if (pagesFetched === 0) {
        const err = new Error(
          `Jira issue search failed (${response.status}): ${errorText}`
        );
        err.status = response.status;
        throw err;
      }
      incomplete = true;
      errors.push(`Partial pagination failure (${response.status}): ${errorText}`);
      break;
    }

    const data = await response.json();
    const pageIssues = Array.isArray(data.issues) ? data.issues : [];
    rawIssues.push(...pageIssues);
    pagesFetched += 1;

    nextPageToken = data.nextPageToken || null;
    if (!nextPageToken || pageIssues.length === 0) {
      break;
    }

    if (pagesFetched >= maxPages && nextPageToken) {
      incomplete = true;
      errors.push(
        `Issue count exceeded the ${maxIssues}-issue analysis bound; additional pages exist.`
      );
    }
  }

  return {
    issues: normalizeJiraIssues(rawIssues),
    baseUrl: extractSiteBaseUrl(rawIssues),
    dataStatus: {
      incomplete,
      errors,
      pagesFetched,
    },
  };
}
