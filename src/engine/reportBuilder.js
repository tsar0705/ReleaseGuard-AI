import { RISK_TYPES, SEVERITIES, VERDICTS } from './constants.js';

/**
 * Generates a concise, deterministic Release Decision Summary from the
 * assessment output.
 *
 * @param {object} params
 * @param {string} params.scopeLabel - e.g. "Version 1.2.0" or "Project REL (Recent Issues)"
 * @param {string} params.dataSource - "LIVE_JIRA" | "SYNTHETIC_DEMO"
 * @param {string} params.assessedAt - ISO timestamp
 * @param {object} params.metrics
 * @param {number} params.score
 * @param {string} params.verdict
 * @param {Array<object>} params.activeGates
 * @param {Array<object>} params.risks
 * @param {Array<string>} params.evidenceLimitations
 * @returns {{ verdict: string, mainReasons: string[], highestPriorityActions: string[], remainingBlockers: string[], evidenceLimitations: string[], releaseConditions: string[], formattedText: string }}
 */
export function buildDecisionReport({
  scopeLabel,
  dataSource,
  assessedAt,
  metrics,
  score,
  verdict,
  activeGates,
  risks,
  evidenceLimitations,
}) {
  const mainReasons = [];

  if (verdict === VERDICTS.READY) {
    mainReasons.push(
      `All ${metrics.completedIssues} of ${metrics.totalIssues} analyzed issues are completed with no active release gates or high-severity risks.`
    );
  } else if (verdict === VERDICTS.INSUFFICIENT_EVIDENCE) {
    mainReasons.push(
      'Available Jira evidence is insufficient or incomplete to verify release readiness.'
    );
  } else {
    if (activeGates.length > 0) {
      mainReasons.push(
        `${activeGates.length} critical release gate(s) triggered (unresolved blockers or critical-priority issues).`
      );
    }
    if (metrics.incompleteIssues > 0) {
      mainReasons.push(
        `${metrics.incompleteIssues} of ${metrics.totalIssues} analyzed issues remain incomplete.`
      );
    }
    if (metrics.incompleteTestingIssues > 0) {
      mainReasons.push(
        `${metrics.incompleteTestingIssues} testing/QA task(s) are not yet completed.`
      );
    }
    if (metrics.overdueIssues > 0) {
      mainReasons.push(
        `${metrics.overdueIssues} unfinished issue(s) are past their due date.`
      );
    }
  }

  const remainingBlockers = risks
    .filter(
      (r) =>
        r.type === RISK_TYPES.BLOCKING_DEPENDENCY ||
        (r.type === RISK_TYPES.HIGH_PRIORITY_ISSUE &&
          r.severity === SEVERITIES.CRITICAL)
    )
    .map((r) => r.explanation);

  // Deduplicate recommended actions while preserving priority order (risks are already sorted by severity)
  const seenActions = new Set();
  const highestPriorityActions = [];
  for (const risk of risks) {
    if (!risk.recommendedAction || seenActions.has(risk.recommendedAction)) {
      continue;
    }
    seenActions.add(risk.recommendedAction);
    highestPriorityActions.push(risk.recommendedAction);
    if (highestPriorityActions.length >= 5) break;
  }

  const releaseConditions = [];
  if (verdict === VERDICTS.READY) {
    releaseConditions.push('All automated readiness gates are satisfied. Proceed with standard deployment checklist.');
  } else {
    if (activeGates.length > 0) {
      releaseConditions.push('Resolve all critical blocking dependencies and Critical/Highest priority open issues.');
    }
    if (metrics.incompleteTestingIssues > 0) {
      releaseConditions.push('Complete all identified testing/QA verification tasks.');
    }
    if (metrics.overdueIssues > 0) {
      releaseConditions.push('Complete or formally reschedule overdue release issues.');
    }
    if (metrics.unassignedOpenIssues > 0) {
      releaseConditions.push('Assign owners to all unassigned unfinished issues or remove them from release scope.');
    }
    if (evidenceLimitations.length > 0) {
      releaseConditions.push('Resolve missing/inaccessible Jira data and re-run assessment.');
    }
  }

  const lines = [
    `RELEASEGUARD AI — DECISION SUMMARY`,
    `Scope: ${scopeLabel}`,
    `Data Source: ${dataSource === 'LIVE_JIRA' ? 'Live Jira Cloud' : 'Synthetic Demo'}`,
    `Assessed At: ${assessedAt}`,
    `Verdict: ${verdict} (Readiness Score: ${score}/100)`,
    `Issues: ${metrics.completedIssues}/${metrics.totalIssues} completed | ${metrics.incompleteIssues} incomplete | ${metrics.unresolvedBlockingDependencies} blockers | ${metrics.overdueIssues} overdue`,
    '',
    'MAIN REASONS:',
    ...mainReasons.map((r) => `- ${r}`),
    '',
    'REMAINING BLOCKERS:',
    ...(remainingBlockers.length > 0
      ? remainingBlockers.map((b) => `- ${b}`)
      : ['- None detected.']),
    '',
    'HIGHEST-PRIORITY ACTIONS:',
    ...(highestPriorityActions.length > 0
      ? highestPriorityActions.map((a, i) => `${i + 1}. ${a}`)
      : ['- No immediate remediation actions required.']),
    '',
    'EVIDENCE LIMITATIONS:',
    ...(evidenceLimitations.length > 0
      ? evidenceLimitations.map((e) => `- ${e}`)
      : ['- None observed.']),
    '',
    'CONDITIONS BEFORE RELEASE:',
    ...releaseConditions.map((c) => `- ${c}`),
    '',
    'Note: Readiness scores are deterministic, rules-based indicators of tracked Jira work and do not guarantee production stability.',
  ];

  return {
    verdict,
    mainReasons,
    highestPriorityActions,
    remainingBlockers,
    evidenceLimitations,
    releaseConditions,
    formattedText: lines.join('\n'),
  };
}
