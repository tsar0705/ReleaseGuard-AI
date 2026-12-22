import { assessRelease } from '../engine/index.js';
import { fetchProjectVersions, fetchReleaseIssues } from '../jira/client.js';

/**
 * Rovo Action: Lists Jira release versions for a project so the agent
 * can ground its queries in real project versions.
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function listReleasesAction(payload) {
  const projectKey = payload?.projectKey;
  if (!projectKey) {
    return {
      ok: false,
      error: 'projectKey is required (for example, "RG").',
    };
  }

  try {
    const versions = await fetchProjectVersions(projectKey);
    return {
      ok: true,
      dataSource: 'LIVE_JIRA',
      projectKey: projectKey.trim().toUpperCase(),
      versions,
    };
  } catch (err) {
    return {
      ok: false,
      error: err.message || 'Failed to fetch Jira project versions.',
    };
  }
}

/**
 * Rovo Action: Runs the deterministic ReleaseGuard AI assessment engine
 * against live Jira project/version data.
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function assessReleaseAction(payload) {
  const projectKey = payload?.projectKey;
  const requestedVersion = payload?.versionName?.trim() || null;

  if (!projectKey) {
    return {
      ok: false,
      error: 'projectKey is required (for example, "RG").',
    };
  }

  try {
    const versions = await fetchProjectVersions(projectKey);
    let targetVersion = null;

    if (requestedVersion) {
      const lower = requestedVersion.toLowerCase();
      targetVersion =
        versions.find((v) => v.name.toLowerCase() === lower) ||
        versions.find((v) => v.name.toLowerCase().includes(lower)) ||
        null;

      if (!targetVersion) {
        return {
          ok: false,
          error: `Release version "${requestedVersion}" was not found in project ${projectKey.toUpperCase()}.`,
          availableVersions: versions.map((v) => v.name),
        };
      }
    } else {
      targetVersion =
        versions.find((v) => !v.released && !v.archived) || null;
    }

    const versionId = targetVersion ? targetVersion.id : 'ALL_RECENT';
    const scopeLabel = targetVersion
      ? `Version: ${targetVersion.name}`
      : `Project ${projectKey.toUpperCase()} — Recent Issues (up to 200)`;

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
      deterministicEngine: 'ReleaseGuard AI Rules Engine v1',
      dataSource: 'LIVE_JIRA',
      projectKey: projectKey.trim().toUpperCase(),
      scopeLabel: assessment.scopeLabel,
      assessedAt: assessment.assessedAt,
      verdict: assessment.verdict,
      score: assessment.score,
      metrics: assessment.metrics,
      activeGates: assessment.activeGates,
      risks: assessment.risks.slice(0, 15),
      totalRisksDetected: assessment.risks.length,
      evidenceLimitations: assessment.evidenceLimitations,
      decisionSummary: assessment.report.formattedText,
    };
  } catch (err) {
    return {
      ok: false,
      error: err.message || 'Failed to assess Jira release readiness.',
    };
  }
}
