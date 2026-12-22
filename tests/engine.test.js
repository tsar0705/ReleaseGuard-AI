import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessRelease,
  EVIDENCE_BASIS,
  RISK_TYPES,
  SEVERITIES,
  VERDICTS,
} from '../src/engine/index.js';
import {
  ALL_COMPLETED_ISSUES,
  FIXED_REFERENCE_DATE,
  makeHighScoreWithGateIssues,
  makeIssue,
  SYNTHETIC_BASE_URL,
  UNRESOLVED_BLOCKER_ISSUES,
} from './fixtures.js';

test('All issues completed yields READY with score 100 and zero risks', () => {
  const res = assessRelease(ALL_COMPLETED_ISSUES, {
    baseUrl: SYNTHETIC_BASE_URL,
    referenceDate: FIXED_REFERENCE_DATE,
    dataSource: 'SYNTHETIC_DEMO',
  });

  assert.equal(res.verdict, VERDICTS.READY);
  assert.equal(res.score, 100);
  assert.equal(res.risks.length, 0);
  assert.equal(res.metrics.completedIssues, 3);
  assert.equal(res.metrics.incompleteIssues, 0);
});

test('Release with unresolved inward blocker yields NOT READY and CRITICAL blocker risk', () => {
  const res = assessRelease(UNRESOLVED_BLOCKER_ISSUES, {
    baseUrl: SYNTHETIC_BASE_URL,
    referenceDate: FIXED_REFERENCE_DATE,
  });

  assert.equal(res.verdict, VERDICTS.NOT_READY);
  assert.equal(res.metrics.unresolvedBlockingDependencies, 1);
  assert.ok(res.activeGates.length >= 1);

  const blockerRisk = res.risks.find((r) => r.type === RISK_TYPES.BLOCKING_DEPENDENCY);
  assert.ok(blockerRisk);
  assert.equal(blockerRisk.severity, SEVERITIES.CRITICAL);
  assert.equal(blockerRisk.evidenceBasis, EVIDENCE_BASIS.VERIFIED);
  assert.deepEqual(blockerRisk.issueKeys, ['DEMO-10', 'DEMO-9']);
  assert.equal(blockerRisk.issueLinks[0].url, `${SYNTHETIC_BASE_URL}/browse/DEMO-10`);
});

test('High readiness score (>=80) with critical release gate still prevents READY verdict', () => {
  const issues = makeHighScoreWithGateIssues();
  const res = assessRelease(issues, {
    baseUrl: SYNTHETIC_BASE_URL,
    referenceDate: FIXED_REFERENCE_DATE,
  });

  assert.ok(res.score >= 80, `Expected score >= 80, got ${res.score}`);
  assert.ok(res.activeGates.length > 0);
  assert.equal(res.verdict, VERDICTS.NOT_READY);
});

test('Unassigned unfinished issues are flagged as MEDIUM UNASSIGNED_WORK', () => {
  const issues = [
    makeIssue({
      key: 'UN-1',
      status: 'To Do',
      statusCategory: 'new',
      assignee: null,
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  const risk = res.risks.find((r) => r.type === RISK_TYPES.UNASSIGNED_WORK);
  assert.ok(risk);
  assert.equal(risk.severity, SEVERITIES.MEDIUM);
  assert.equal(res.metrics.unassignedOpenIssues, 1);
});

test('Overdue unfinished issues are flagged as HIGH OVERDUE_ISSUE and prevent READY', () => {
  const issues = [
    makeIssue({
      key: 'OV-1',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      dueDate: '2026-12-10',
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  const risk = res.risks.find((r) => r.type === RISK_TYPES.OVERDUE_ISSUE);
  assert.ok(risk);
  assert.equal(risk.severity, SEVERITIES.HIGH);
  assert.equal(res.metrics.overdueIssues, 1);
  assert.notEqual(res.verdict, VERDICTS.READY);
});

test('Incomplete testing tasks are detected via both verified issueType and heuristic summary', () => {
  const issues = [
    makeIssue({
      key: 'QA-1',
      issueType: 'Test',
      summary: 'Execute checkout verification',
      status: 'To Do',
      statusCategory: 'new',
    }),
    makeIssue({
      key: 'QA-2',
      issueType: 'Task',
      summary: 'Run regression suite',
      status: 'In Progress',
      statusCategory: 'indeterminate',
    }),
    makeIssue({
      key: 'DEV-1',
      issueType: 'Story',
      summary: 'Use latest API version', // should NOT match "test"
      status: 'In Progress',
      statusCategory: 'indeterminate',
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  const testingRisks = res.risks.filter((r) => r.type === RISK_TYPES.INCOMPLETE_TESTING);
  assert.equal(testingRisks.length, 2);

  const qa1 = testingRisks.find((r) => r.issueKeys.includes('QA-1'));
  const qa2 = testingRisks.find((r) => r.issueKeys.includes('QA-2'));
  assert.equal(qa1.evidenceBasis, EVIDENCE_BASIS.VERIFIED);
  assert.equal(qa2.evidenceBasis, EVIDENCE_BASIS.HEURISTIC);
});

test('Outward blocks links and Relates links do not trigger false blocking dependencies', () => {
  const issues = [
    makeIssue({
      key: 'DIR-1',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      issueLinks: [
        {
          id: 'L-out',
          typeName: 'Blocks',
          inwardLabel: 'is blocked by',
          outwardLabel: 'blocks',
          outwardIssueKey: 'DIR-2',
          outwardIssueStatus: 'To Do',
          outwardIssueStatusCategory: 'new',
        },
        {
          id: 'L-rel',
          typeName: 'Relates',
          inwardLabel: 'relates to',
          outwardLabel: 'relates to',
          inwardIssueKey: 'DIR-3',
          inwardIssueStatus: 'To Do',
          inwardIssueStatusCategory: 'new',
        },
      ],
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  assert.equal(res.metrics.unresolvedBlockingDependencies, 0);
  const blockerRisks = res.risks.filter((r) => r.type === RISK_TYPES.BLOCKING_DEPENDENCY);
  assert.equal(blockerRisks.length, 0);
});

test('Missing status and inaccessible linked blockers emit UNKNOWN MISSING_EVIDENCE risks', () => {
  const issues = [
    makeIssue({
      key: 'MISS-1',
      status: null,
      statusCategory: null,
    }),
    makeIssue({
      key: 'MISS-2',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      issueLinks: [
        {
          id: 'L-inacc',
          typeName: 'Blocks',
          inwardLabel: 'is blocked by',
          inwardIssueKey: 'SEC-99',
          inwardIssueInaccessible: true,
          inwardIssueStatus: null,
          inwardIssueStatusCategory: null,
        },
      ],
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  const missingRisks = res.risks.filter((r) => r.type === RISK_TYPES.MISSING_EVIDENCE);
  assert.equal(missingRisks.length, 2);
  assert.ok(missingRisks.every((r) => r.severity === SEVERITIES.UNKNOWN));
  assert.ok(missingRisks.every((r) => r.evidenceBasis === EVIDENCE_BASIS.UNKNOWN));
  assert.notEqual(res.verdict, VERDICTS.READY);
});

test('Empty project or release returns INSUFFICIENT EVIDENCE with score 0', () => {
  const res = assessRelease([], { referenceDate: FIXED_REFERENCE_DATE });
  assert.equal(res.verdict, VERDICTS.INSUFFICIENT_EVIDENCE);
  assert.equal(res.score, 0);
  assert.equal(res.metrics.totalIssues, 0);
});

test('Resolved inward blocker does not trigger BLOCKING_DEPENDENCY risk', () => {
  const issues = [
    makeIssue({
      key: 'REL-5',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      issueLinks: [
        {
          id: 'L-done',
          typeName: 'Blocks',
          inwardLabel: 'is blocked by',
          outwardLabel: 'blocks',
          inwardIssueKey: 'REL-4',
          inwardIssueStatus: 'Done',
          inwardIssueStatusCategory: 'done',
        },
      ],
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  assert.equal(res.metrics.unresolvedBlockingDependencies, 0);
  assert.equal(res.activeGates.length, 0);
});

test('Moderate risks without critical gates yield AT RISK verdict', () => {
  const issues = [
    makeIssue({ key: 'AR-1' }),
    makeIssue({ key: 'AR-2' }),
    makeIssue({
      key: 'AR-3',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      priority: 'High',
    }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  assert.equal(res.verdict, VERDICTS.AT_RISK);
  assert.ok(res.score >= 50 && res.score < 100);
});

test('Partial or failed data retrieval returns INSUFFICIENT EVIDENCE', () => {
  const res = assessRelease(ALL_COMPLETED_ISSUES, {
    referenceDate: FIXED_REFERENCE_DATE,
    dataStatus: { incomplete: true, errors: ['Pagination interrupted at page 2'] },
  });
  assert.equal(res.verdict, VERDICTS.INSUFFICIENT_EVIDENCE);
  assert.ok(
    res.risks.some((r) => r.type === RISK_TYPES.MISSING_EVIDENCE)
  );
});

test('Duplicate issues are deduplicated by key', () => {
  const issues = [
    makeIssue({ key: 'DUP-1' }),
    makeIssue({ key: 'dup-1' }),
    makeIssue({ key: 'DUP-2' }),
  ];
  const res = assessRelease(issues, { referenceDate: FIXED_REFERENCE_DATE });
  assert.equal(res.metrics.totalIssues, 2);
  assert.deepEqual(res.duplicateKeys, ['DUP-1']);
});

test('Readiness score is clamped between 0 and 100 and boundary verdicts hold', () => {
  const manyBrokenIssues = [];
  for (let i = 1; i <= 15; i += 1) {
    manyBrokenIssues.push(
      makeIssue({
        key: `BAD-${i}`,
        status: 'To Do',
        statusCategory: 'new',
        priority: 'Highest',
        dueDate: '2026-01-01',
        assignee: null,
        issueType: 'Test',
      })
    );
  }
  const res = assessRelease(manyBrokenIssues, { referenceDate: FIXED_REFERENCE_DATE });
  assert.ok(res.score >= 0 && res.score <= 100);
  assert.equal(res.score, 0);
  assert.equal(res.verdict, VERDICTS.NOT_READY);
});

test('Assessment results are strictly deterministic for identical inputs', () => {
  const first = assessRelease(UNRESOLVED_BLOCKER_ISSUES, {
    baseUrl: SYNTHETIC_BASE_URL,
    referenceDate: FIXED_REFERENCE_DATE,
    scopeLabel: 'v1.0.0',
  });
  const second = assessRelease(UNRESOLVED_BLOCKER_ISSUES, {
    baseUrl: SYNTHETIC_BASE_URL,
    referenceDate: FIXED_REFERENCE_DATE,
    scopeLabel: 'v1.0.0',
  });

  assert.deepEqual(first, second);
});
