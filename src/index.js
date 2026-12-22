import Resolver from '@forge/resolver';
import { assessRelease } from './engine/index.js';
import { fetchProjectVersions, fetchReleaseIssues } from './jira/client.js';

const resolver = new Resolver();

/**
 * Loads Jira project metadata and release versions for the current project context.
 */
resolver.define('getProjectReleases', async ({ context }) => {
  const projectKey = context?.extension?.project?.key;
  const projectId = context?.extension?.project?.id || null;

  if (!projectKey) {
    return {
      ok: false,
      errorCode: 'MISSING_CONTEXT',
      errorMessage: 'Could not detect Jira project context from Forge.',
    };
  }

  try {
    const versions = await fetchProjectVersions(projectKey);
    return {
      ok: true,
      projectKey,
      projectId,
      versions,
    };
  } catch (err) {
    return {
      ok: false,
      projectKey,
      errorCode: err.status === 403 || err.status === 401 ? 'PERMISSION_DENIED' : 'JIRA_API_ERROR',
      errorMessage: err.message || 'Failed to load Jira project versions.',
    };
  }
});

/**
 * Fetches live Jira issues for the selected release scope and runs the
 * deterministic ReleaseGuard AI readiness and risk assessment engine.
 */
resolver.define('assessProjectRelease', async ({ payload, context }) => {
  const projectKey = payload?.projectKey || context?.extension?.project?.key;
  const versionId = payload?.versionId || 'ALL_RECENT';
  const scopeLabel = payload?.scopeLabel || `Project ${projectKey} (Recent Issues)`;

  if (!projectKey) {
    return {
      ok: false,
      errorCode: 'MISSING_CONTEXT',
      errorMessage: 'No Jira project key available for release assessment.',
    };
  }

  try {
    const { issues, baseUrl, dataStatus } = await fetchReleaseIssues({
      projectKey,
      versionId,
      maxIssues: 200,
    });

    const assessment = assessRelease(issues, {
      scopeLabel,
      dataSource: 'LIVE_JIRA',
      baseUrl,
      dataStatus,
    });

    return {
      ok: true,
      projectKey,
      versionId,
      assessment,
    };
  } catch (err) {
    return {
      ok: false,
      projectKey,
      errorCode: err.status === 403 || err.status === 401 ? 'PERMISSION_DENIED' : 'JIRA_API_ERROR',
      errorMessage: err.message || 'Failed to assess release readiness.',
    };
  }
});

export const handler = resolver.getDefinitions();
