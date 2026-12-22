# ReleaseGuard AI — Hackathon Execution Plan

**Event:** Atlassian Codegeist 2026 (Devpost)  
**Tagline:** *Ship with evidence, not assumptions.*  
**Category:** Apps for Software Teams  
**Platform:** Atlassian Forge (Jira Cloud `jira:projectPage`, UI Kit `@forge/react`)  

## Architecture Overview

```
src/
  engine/
    constants.js       # Scoring weights, severity levels, verdicts, gate definitions
    riskDetector.js    # Pure risk detection rules (blockers, priority, overdue, unassigned, testing, missing evidence)
    scorer.js          # Explainable rules-based scoring + hard release gates + deterministic verdict
    reportBuilder.js   # Deterministic Release Decision Summary generator (plain text / markdown)
    index.js           # Unified assessRelease() entry point
  jira/
    client.js          # Jira Cloud REST API v3 client (versions, paginated /rest/api/3/search/jql, issue links)
    normalizer.js      # Maps raw Jira issue payloads into clean domain objects, preserving missing/inaccessible markers
  index.js             # Forge backend resolver (@forge/resolver) exposing getProjectReleases, assessRelease
  frontend/
    index.jsx          # Forge UI Kit (@forge/react) interactive ReleaseGuard AI dashboard
tests/
  fixtures.js          # Clearly labeled synthetic Jira fixtures for all 13+ required test scenarios
  engine.test.js       # Automated unit tests using Node.js native test runner (node --test)
  normalizer.test.js   # Automated tests for Jira payload normalization, pagination/dedup, missing fields
```

## Phases & Milestones

1. **Phase 1 — Environment Setup & Forge Initialization**
   - Verify Node.js, npm, Git, `@forge/cli` (`16.2.0`).
   - User logs in via `forge login` and confirms Jira Cloud dev site.
   - Register & deploy minimal Forge app early.
2. **Phase 2 — Readiness & Risk Assessment Engine (Pure, Testable)**
   - Rules-based scoring (0–100) with transparent deductions and hard release gates.
   - Direction-aware blocking dependency analysis (`is blocked by` vs `blocks`).
   - Explicit `UNKNOWN` / `INSUFFICIENT EVIDENCE` handling when data is missing or inaccessible.
   - Deterministic Decision Summary report.
3. **Phase 3 — Jira Integration Layer**
   - `GET /rest/api/3/project/{projectKey}/versions`
   - `POST /rest/api/3/search/jql` with `nextPageToken` cursor pagination and deduplication.
   - Least-privilege `read:jira-work` scope, `api.asUser()`.
4. **Phase 4 — UI Kit Dashboard (`jira:projectPage`)**
   - Release selector, Reassess button, Readiness Score & Verdict banner.
   - Metric cards, Risk table with severity/type filters, clickable Jira issue links.
   - Decision Summary view with copyable report text.
   - Clear separation of live Jira data vs demo/synthetic test data.
5. **Phase 5 — Automated Testing & Live Jira Verification**
   - Full `node --test` suite + `forge lint`.
   - Live Jira demo project verification (Scenario A: NOT READY / AT RISK -> Scenario B: Resolved -> READY).
   - Optional Rovo agent (`rovo:agent` / `rovo:action`) only if core MVP is deployed and verified with time remaining.
6. **Phase 6 — Production Deployment & Sharing**
   - `forge deploy -e production`
   - Enable external sharing and generate judge installation link.
7. **Phase 7 — Documentation, Demo Video (<5 min), Devpost Submission**
   - Finalize `README.md`, `DEMO_SCRIPT.md`, `DEVPOST_SUBMISSION.md`.
