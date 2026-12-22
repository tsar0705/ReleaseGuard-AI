import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDescriptionText,
  extractSiteBaseUrl,
  normalizeJiraIssue,
} from '../src/jira/normalizer.js';
import { buildReleaseJql, sanitizeProjectKey } from '../src/jira/client.js';

test('normalizeJiraIssue maps Jira REST API v3 fields and preserves missing markers', () => {
  const raw = {
    key: 'rel-42',
    self: 'https://demo-team.atlassian.net/rest/api/3/issue/10042',
    fields: {
      summary: 'Verify payment webhook',
      status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
      priority: { name: 'High' },
      issuetype: { name: 'Task' },
      assignee: null,
      updated: '2026-12-21T08:00:00.000Z',
      duedate: '2026-12-20',
      labels: ['regression'],
      fixVersions: [{ id: '101', name: '2.0.0', released: false }],
      issuelinks: [
        {
          id: '500',
          type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
          inwardIssue: {
            key: 'REL-40',
            fields: null, // inaccessible linked issue
          },
        },
      ],
      description: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Check webhook retries.' }],
          },
        ],
      },
    },
  };

  const normalized = normalizeJiraIssue(raw);
  assert.equal(normalized.key, 'REL-42');
  assert.equal(normalized.assignee, null);
  assert.equal(normalized.issueLinks[0].inwardIssueInaccessible, true);
  assert.equal(normalized.description, 'Check webhook retries.');
  assert.equal(extractSiteBaseUrl([raw]), 'https://demo-team.atlassian.net');
});

test('extractDescriptionText handles null and string descriptions safely', () => {
  assert.equal(extractDescriptionText(null), null);
  assert.equal(extractDescriptionText('  Plain text  '), 'Plain text');
});

test('sanitizeProjectKey and buildReleaseJql prevent JQL injection', () => {
  assert.equal(sanitizeProjectKey('rel'), 'REL');
  assert.equal(
    buildReleaseJql('rel', '10001'),
    'project = "REL" AND fixVersion = 10001 ORDER BY updated DESC'
  );
  assert.equal(
    buildReleaseJql('rel', 'ALL_RECENT'),
    'project = "REL" ORDER BY updated DESC'
  );
  assert.throws(() => sanitizeProjectKey('REL" OR 1=1'));
  assert.throws(() => buildReleaseJql('REL', '100 OR 1=1'));
});
