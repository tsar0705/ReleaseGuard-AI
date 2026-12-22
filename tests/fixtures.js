/**
 * Clearly labeled SYNTHETIC fixtures for automated unit testing of ReleaseGuard AI.
 * These are NOT live Jira data.
 */

export const SYNTHETIC_BASE_URL = 'https://synthetic-demo.atlassian.net';
export const FIXED_REFERENCE_DATE = '2026-12-22T12:00:00.000Z';

export function makeIssue(overrides = {}) {
  return {
    key: 'DEMO-1',
    summary: 'Implement feature',
    status: 'Done',
    statusCategory: 'done',
    priority: 'Medium',
    issueType: 'Story',
    assignee: { accountId: 'acc-1', displayName: 'Alice' },
    updated: '2026-12-20T10:00:00.000Z',
    dueDate: '2026-12-30',
    labels: [],
    fixVersions: [{ id: '100', name: 'v1.0.0', released: false }],
    issueLinks: [],
    description: 'Synthetic test issue',
    ...overrides,
  };
}

export const ALL_COMPLETED_ISSUES = [
  makeIssue({ key: 'DEMO-1', summary: 'Core API endpoint' }),
  makeIssue({ key: 'DEMO-2', summary: 'UI integration' }),
  makeIssue({ key: 'DEMO-3', summary: 'Regression test suite', issueType: 'Test' }),
];

export const UNRESOLVED_BLOCKER_ISSUES = [
  makeIssue({
    key: 'DEMO-10',
    summary: 'Checkout flow',
    status: 'In Progress',
    statusCategory: 'indeterminate',
    priority: 'Medium',
    issueLinks: [
      {
        id: 'L1',
        typeName: 'Blocks',
        inwardLabel: 'is blocked by',
        outwardLabel: 'blocks',
        inwardIssueKey: 'DEMO-9',
        inwardIssueStatus: 'To Do',
        inwardIssueStatusCategory: 'new',
      },
    ],
  }),
  makeIssue({ key: 'DEMO-11', summary: 'Already done task' }),
];

export function makeHighScoreWithGateIssues() {
  const issues = [];
  for (let i = 1; i <= 19; i += 1) {
    issues.push(makeIssue({ key: `GATE-${i}`, summary: `Completed item ${i}` }));
  }
  // 1 incomplete issue out of 20 -> ratio penalty = round(1/20 * 25) = 1
  // 1 unresolved blocker -> penalty = 20
  // Score = 100 - 1 - 20 = 79 (or if we have 40 completed + 1 blocker -> score = 100 - 1 - 20 = 79; wait: with 1 critical priority issue: 100 - 1 - 15 = 84!)
  issues.push(
    makeIssue({
      key: 'GATE-20',
      summary: 'Critical security fix',
      status: 'In Progress',
      statusCategory: 'indeterminate',
      priority: 'Highest',
    })
  );
  return issues;
}
