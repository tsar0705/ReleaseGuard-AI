import { DEFAULT_CONFIG } from './constants.js';
import { detectRisks } from './riskDetector.js';
import { computeReadiness } from './scorer.js';
import { buildDecisionReport } from './reportBuilder.js';

/**
 * Runs the full deterministic ReleaseGuard AI assessment pipeline on a set of
 * normalized Jira issues.
 *
 * @param {Array<object>} issues
 * @param {object} [options]
 * @param {string} [options.scopeLabel]
 * @param {string} [options.dataSource] - 'LIVE_JIRA' | 'SYNTHETIC_DEMO'
 * @param {string} [options.baseUrl]
 * @param {Date | string} [options.referenceDate]
 * @param {string} [options.assessedAt]
 * @param {object} [options.dataStatus]
 * @param {object} [options.config]
 * @returns {object} Complete assessment payload for UI, Rovo agent, or tests
 */
export function assessRelease(issues, options = {}) {
  const config = options.config || DEFAULT_CONFIG;
  const scopeLabel = options.scopeLabel || 'Selected Release Scope';
  const dataSource = options.dataSource || 'LIVE_JIRA';
  const assessedAt =
    options.assessedAt ||
    (options.referenceDate
      ? new Date(options.referenceDate).toISOString()
      : new Date().toISOString());

  const detection = detectRisks(issues, {
    baseUrl: options.baseUrl,
    referenceDate: options.referenceDate,
    dataStatus: options.dataStatus,
    config,
  });

  const readiness = computeReadiness(detection, {
    dataStatus: options.dataStatus,
    config,
  });

  const report = buildDecisionReport({
    scopeLabel,
    dataSource,
    assessedAt,
    metrics: detection.metrics,
    score: readiness.score,
    verdict: readiness.verdict,
    activeGates: readiness.activeGates,
    risks: detection.risks,
    evidenceLimitations: readiness.evidenceLimitations,
  });

  return {
    scopeLabel,
    dataSource,
    assessedAt,
    score: readiness.score,
    verdict: readiness.verdict,
    metrics: detection.metrics,
    activeGates: readiness.activeGates,
    scoreBreakdown: readiness.scoreBreakdown,
    risks: detection.risks,
    evidenceLimitations: readiness.evidenceLimitations,
    duplicateKeys: detection.duplicateKeys,
    report,
    scoringConfig: config,
  };
}

export * from './constants.js';
export { detectRisks, classifyTestingIssue, deduplicateIssues, isIssueDone } from './riskDetector.js';
export { computeReadiness } from './scorer.js';
export { buildDecisionReport } from './reportBuilder.js';
