# ReleaseGuard AI

**Ship with evidence, not assumptions.**

ReleaseGuard AI is a Jira-native release readiness and risk assessment application built on **Atlassian Forge** for **Atlassian Codegeist 2026** (*Apps for Software Teams*).

> **Judge Installation Guide:** See [**INSTALL.md**](https://github.com/tsar0705/ReleaseGuard-AI/blob/main/INSTALL.md) for the signed Forge installation link and step-by-step setup instructions.

---

## Problem & Target Users

Software engineering leads, release managers, and product teams often make go/no-go release decisions from fragmented Jira boards, linked dependencies, QA tasks, and ad-hoc status checks. Missing a single unresolved blocker, overdue task, or incomplete verification step can turn a seemingly ready release into a post-deployment incident.

## Proposed Solution

ReleaseGuard AI embeds directly inside Jira projects (`jira:projectPage`) and performs **explainable, evidence-backed release verification** against live Jira Cloud issue data:

- **Rules-Based Readiness Scoring (0–100):** Transparent deductions with configurable weights and category caps.
- **Hard Release Gates:** Unresolved critical blocking dependencies and Critical/Highest-priority open issues prevent a `READY` verdict even if the numerical score is high.
- **Direction-Aware Dependency Analysis:** Respects Jira link types and direction (`is blocked by` vs `blocks` or `relates to`).
- **Explicit Incomplete-Evidence Handling:** Reports `UNKNOWN` / `INSUFFICIENT EVIDENCE` when Jira fields, linked issues, or paginated fetches are missing or inaccessible—never treating missing data as proof of safety.
- **Deterministic Decision Summary:** Generates a concise, copyable go/no-go report with main reasons, remaining blockers, highest-priority actions, and release conditions.

## Architecture

```
manifest.yml            # Forge jira:projectPage, nodejs22.x runtime, read:jira-work scope
src/
  index.js              # @forge/resolver backend (getProjectReleases, assessProjectRelease)
  jira/
    client.js           # Jira Cloud REST API v3 client (versions, paginated /rest/api/3/search/jql)
    normalizer.js       # Maps Jira issue & ADF payloads into domain objects
  engine/
    constants.js        # Verdicts, severities, risk types, default scoring weights
    riskDetector.js     # Pure risk detection & dependency direction analysis
    scorer.js           # Transparent 0-100 scorer & hard release gates
    reportBuilder.js    # Deterministic Release Decision Summary generator
    index.js            # assessRelease() entry point
  frontend/
    index.jsx           # @forge/react UI Kit dashboard
  rovo/
    agentHandler.js     # Rovo agent actions reusing the deterministic engine
tests/
  fixtures.js           # Synthetic Jira fixtures for unit testing
  engine.test.js        # Readiness engine & gate tests (node --test)
  normalizer.test.js    # Jira payload normalization & JQL safety tests
```

## Release Assessment Methodology

1. **Scope Retrieval:** Fetches project versions (`GET /rest/api/3/project/{projectKey}/versions`) and bounded issues (`POST /rest/api/3/search/jql` with `nextPageToken` cursor pagination, up to 200 issues).
2. **Risk Detection:** Evaluates each unfinished issue for:
   - Unresolved inward blocking dependencies (`BLOCKING_DEPENDENCY`, `CRITICAL`)
   - Unresolved Critical/Highest or High priority issues (`HIGH_PRIORITY_ISSUE`, `CRITICAL` / `HIGH`)
   - Overdue due dates (`OVERDUE_ISSUE`, `HIGH`)
   - Incomplete testing/QA tasks (`INCOMPLETE_TESTING`, `HIGH`, distinguishing `VERIFIED` issue types from `HEURISTIC` summary/label matches)
   - Unassigned unfinished work (`UNASSIGNED_WORK`, `MEDIUM`)
   - Missing status or inaccessible linked issues (`MISSING_EVIDENCE`, `UNKNOWN`)
3. **Verdict Rules:**
   - `INSUFFICIENT EVIDENCE`: Empty scope, partial/failed API pagination, or ≥50% unknown statuses.
   - `NOT READY`: Any hard release gate triggered or score < 50.
   - `AT RISK`: Score 50–79, or any overdue, incomplete testing, high-priority, or missing-evidence risk.
   - `READY`: Score ≥ 80, zero release gates, and no high-severity/overdue/testing/missing-evidence risks.

*Note: Readiness scores are deterministic, rules-based indicators of tracked Jira work and do not predict actual production incidents or guarantee successful deployments.*

## Development Setup & Installation

### Prerequisites
- Node.js 22.x+ (LTS recommended for Forge CLI)
- Atlassian Forge CLI (`npm install -g @forge/cli`)
- An Atlassian account and Jira Cloud development site

### Local Setup
```bash
npm install
npm test
```

### Forge Registration & Deployment
```bash
forge login
forge register "ReleaseGuard AI"
forge lint
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira -e development
```

### Production Deployment & Judge Sharing
```bash
forge deploy -e production
forge install --site <your-site>.atlassian.net --product jira -e production
```
Enable external sharing in the Atlassian Developer Console under **Distribution** to generate the shareable judge installation link.

## Testing

```bash
npm test
forge lint
```

## Security Considerations

- **Least-Privilege Scope:** Uses only `read:jira-work` (read-only).
- **User-Context Auth:** All Jira API calls run via `api.asUser().requestJira(...)`, respecting Jira project and issue-level permissions.
- **No External Data Exfiltration:** No Jira issue data leaves Atlassian Forge.
- **JQL Injection Prevention:** Project keys and version IDs are strictly validated before JQL construction.

## Known Limitations

- Issue search is bounded to 200 issues per assessment to stay within Forge resolver execution limits.
- Testing task detection uses `Test`/`QA` issue types (verified) and keyword matching on summaries/labels (marked `HEURISTIC`).

## Rovo Integration (Implemented)

ReleaseGuard AI includes a **Rovo Release Readiness Agent** (`rovo:agent` + `action` modules in `manifest.yml`) that reuses the exact same `assessRelease` engine and live Jira REST API v3 data retrieval (`list-project-releases`, `assess-release-readiness`). It separates deterministic engine outputs from AI-generated summaries and never invents issue keys or scores.

## Future Improvements

- Configurable per-project scoring thresholds stored in Forge Storage.
- Historical readiness trend snapshots per release version.
