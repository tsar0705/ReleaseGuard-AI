import {
  DEFAULT_CONFIG,
  RISK_TYPES,
  SEVERITIES,
  VERDICTS,
} from './constants.js';

/**
 * Computes a transparent, reproducible 0-100 readiness score, active release
 * gates, and the deterministic release verdict from detected risks and metrics.
 *
 * @param {object} detectionResult - Output of detectRisks()
 * @param {object} options
 * @param {object} [options.dataStatus]
 * @param {object} [options.config]
 * @returns {{ score: number, verdict: string, activeGates: Array<object>, scoreBreakdown: Array<object>, evidenceLimitations: Array<string> }}
 */
export function computeReadiness(detectionResult, options = {}) {
  const config = options.config || DEFAULT_CONFIG;
  const dataStatus = options.dataStatus || {};
  const { risks = [], metrics = {} } = detectionResult;

  const totalIssues = metrics.totalIssues || 0;
  const incompleteIssues = metrics.incompleteIssues || 0;

  const scoreBreakdown = [];
  let totalDeduction = 0;

  const addDeduction = (label, count, deduction, maxPossible) => {
    if (deduction > 0 || count > 0) {
      scoreBreakdown.push({ label, count, deduction, maxPossible });
      totalDeduction += deduction;
    }
  };

  if (totalIssues > 0 && incompleteIssues > 0) {
    const ratioPenalty = Math.round(
      (incompleteIssues / totalIssues) * config.maxIncompleteRatioPenalty
    );
    addDeduction(
      'Incomplete release issues ratio',
      incompleteIssues,
      ratioPenalty,
      config.maxIncompleteRatioPenalty
    );
  }

  const countBy = (predicate) => risks.filter(predicate).length;

  const blockerCount = countBy((r) => r.type === RISK_TYPES.BLOCKING_DEPENDENCY);
  addDeduction(
    'Unresolved blocking dependencies',
    blockerCount,
    Math.min(
      blockerCount * config.penalties.blockingDependency.perItem,
      config.penalties.blockingDependency.max
    ),
    config.penalties.blockingDependency.max
  );

  const criticalPriorityCount = countBy(
    (r) =>
      r.type === RISK_TYPES.HIGH_PRIORITY_ISSUE &&
      r.severity === SEVERITIES.CRITICAL
  );
  addDeduction(
    'Critical/Highest priority open issues',
    criticalPriorityCount,
    Math.min(
      criticalPriorityCount * config.penalties.criticalPriority.perItem,
      config.penalties.criticalPriority.max
    ),
    config.penalties.criticalPriority.max
  );

  const highPriorityCount = countBy(
    (r) =>
      r.type === RISK_TYPES.HIGH_PRIORITY_ISSUE && r.severity === SEVERITIES.HIGH
  );
  addDeduction(
    'High priority open issues',
    highPriorityCount,
    Math.min(
      highPriorityCount * config.penalties.highPriority.perItem,
      config.penalties.highPriority.max
    ),
    config.penalties.highPriority.max
  );

  const overdueCount = countBy((r) => r.type === RISK_TYPES.OVERDUE_ISSUE);
  addDeduction(
    'Overdue unfinished issues',
    overdueCount,
    Math.min(
      overdueCount * config.penalties.overdueIssue.perItem,
      config.penalties.overdueIssue.max
    ),
    config.penalties.overdueIssue.max
  );

  const testingCount = countBy((r) => r.type === RISK_TYPES.INCOMPLETE_TESTING);
  addDeduction(
    'Incomplete testing/QA tasks',
    testingCount,
    Math.min(
      testingCount * config.penalties.incompleteTesting.perItem,
      config.penalties.incompleteTesting.max
    ),
    config.penalties.incompleteTesting.max
  );

  const unassignedCount = countBy((r) => r.type === RISK_TYPES.UNASSIGNED_WORK);
  addDeduction(
    'Unassigned unfinished issues',
    unassignedCount,
    Math.min(
      unassignedCount * config.penalties.unassignedWork.perItem,
      config.penalties.unassignedWork.max
    ),
    config.penalties.unassignedWork.max
  );

  const missingEvidenceRiskCount = countBy(
    (r) => r.type === RISK_TYPES.MISSING_EVIDENCE
  );
  addDeduction(
    'Missing or inaccessible evidence',
    missingEvidenceRiskCount,
    Math.min(
      missingEvidenceRiskCount * config.penalties.missingEvidence.perItem,
      config.penalties.missingEvidence.max
    ),
    config.penalties.missingEvidence.max
  );

  const score =
    totalIssues === 0 || (metrics.completedIssues || 0) + (metrics.incompleteIssues || 0) === 0
      ? 0
      : Math.max(0, Math.min(100, 100 - totalDeduction));

  const activeGates = risks
    .filter((r) => r.isReleaseGate)
    .map((r) => ({
      id: r.id,
      type: r.type,
      reason: r.explanation,
      issueKeys: r.issueKeys,
    }));

  const evidenceLimitations = [];
  if (dataStatus.incomplete) {
    evidenceLimitations.push(
      'Jira data retrieval was partial or interrupted; not all release issues may be included.'
    );
  }
  if (totalIssues === 0) {
    evidenceLimitations.push(
      'No issues were found in the selected release scope.'
    );
  }
  if (metrics.unknownStatusIssues > 0) {
    evidenceLimitations.push(
      `${metrics.unknownStatusIssues} issue(s) had missing or unreadable status fields.`
    );
  }
  const inaccessibleBlockers = risks.filter(
    (r) => r.type === RISK_TYPES.MISSING_EVIDENCE && r.issueKeys.length > 1
  ).length;
  if (inaccessibleBlockers > 0) {
    evidenceLimitations.push(
      `${inaccessibleBlockers} linked blocker issue(s) could not be verified due to missing status or permissions.`
    );
  }

  // Determine verdict
  let verdict;
  const knownStatusIssues =
    (metrics.completedIssues || 0) + (metrics.incompleteIssues || 0);

  if (
    dataStatus.incomplete ||
    totalIssues === 0 ||
    knownStatusIssues === 0 ||
    (metrics.unknownStatusIssues || 0) >= totalIssues / 2
  ) {
    verdict = VERDICTS.INSUFFICIENT_EVIDENCE;
  } else if (activeGates.length > 0 || score < config.atRiskMinScore) {
    verdict = VERDICTS.NOT_READY;
  } else if (
    score < config.readyMinScore ||
    overdueCount > 0 ||
    testingCount > 0 ||
    highPriorityCount > 0 ||
    missingEvidenceRiskCount > 0
  ) {
    verdict = VERDICTS.AT_RISK;
  } else {
    verdict = VERDICTS.READY;
  }

  return {
    score,
    verdict,
    activeGates,
    scoreBreakdown,
    evidenceLimitations,
  };
}
