/**
 * Core constants, verdicts, severities, and transparent scoring configuration
 * for the ReleaseGuard AI readiness and risk assessment engine.
 */

export const VERDICTS = Object.freeze({
  READY: 'READY',
  AT_RISK: 'AT RISK',
  NOT_READY: 'NOT READY',
  INSUFFICIENT_EVIDENCE: 'INSUFFICIENT EVIDENCE',
});

export const SEVERITIES = Object.freeze({
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
  UNKNOWN: 'UNKNOWN',
});

export const RISK_TYPES = Object.freeze({
  BLOCKING_DEPENDENCY: 'BLOCKING_DEPENDENCY',
  HIGH_PRIORITY_ISSUE: 'HIGH_PRIORITY_ISSUE',
  OVERDUE_ISSUE: 'OVERDUE_ISSUE',
  UNASSIGNED_WORK: 'UNASSIGNED_WORK',
  INCOMPLETE_TESTING: 'INCOMPLETE_TESTING',
  MISSING_EVIDENCE: 'MISSING_EVIDENCE',
});

export const EVIDENCE_BASIS = Object.freeze({
  VERIFIED: 'VERIFIED',
  HEURISTIC: 'HEURISTIC',
  UNKNOWN: 'UNKNOWN',
});

export const DEFAULT_CONFIG = Object.freeze({
  readyMinScore: 80,
  atRiskMinScore: 50,
  maxIncompleteRatioPenalty: 25,
  penalties: {
    blockingDependency: { perItem: 20, max: 40 },
    criticalPriority: { perItem: 15, max: 30 },
    highPriority: { perItem: 8, max: 24 },
    overdueIssue: { perItem: 10, max: 25 },
    incompleteTesting: { perItem: 12, max: 24 },
    unassignedWork: { perItem: 5, max: 15 },
    missingEvidence: { perItem: 5, max: 15 },
  },
  criticalPriorities: ['highest', 'critical', 'blocker'],
  highPriorities: ['high'],
  testingIssueTypes: ['test', 'qa', 'testing', 'sub-test', 'test execution'],
  testingKeywords: ['test', 'qa', 'e2e', 'regression', 'uat', 'verification', 'smoke test'],
});
