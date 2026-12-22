# Devpost Submission Draft — ReleaseGuard AI

## Project Title
ReleaseGuard AI

## Tagline
Ship with evidence, not assumptions.

## Category
Apps for Software Teams

## Bonus Category Eligibility
- **Best Agents (Rovo):** Implemented and live-verified `rovo:agent` (`ReleaseGuard Readiness Agent`) with `action` modules (`assess-release-readiness`, `list-project-releases`) in `manifest.yml`, backed by the deterministic ReleaseGuard AI rules engine and live Jira REST API v3 data.

## Inspiration
Engineering teams routinely make release go/no-go calls by scanning fragmented Jira boards and trusting gut feel. A single unresolved blocking dependency, overdue bug, or skipped QA task can derail a release. We built **ReleaseGuard AI** to replace assumptions with transparent, verifiable Jira evidence directly inside the project.

## What it does
ReleaseGuard AI is a Jira-native Forge project page that analyzes live Jira Cloud release versions and issues to deliver:
- **Explainable Readiness Score (0–100):** Rules-based scoring with visible deductions and category caps.
- **Hard Release Gates:** Unresolved critical blockers and Critical/Highest-priority open issues prevent a `READY` verdict even when the numerical score is high.
- **Evidence-Backed Risk Table:** Every finding includes severity, evidence basis (`VERIFIED`, `HEURISTIC`, or `UNKNOWN`), clickable Jira issue links, observed evidence, and a recommended next action.
- **Direction-Aware Dependency Checks:** Distinguishes inward `is blocked by` dependencies from outward `blocks` or `relates to` links.
- **Honest Incomplete-Evidence Handling:** Surfaces `UNKNOWN` / `INSUFFICIENT EVIDENCE` when linked issues are inaccessible or API pagination is incomplete.
- **Deterministic Decision Summary:** Generates a concise, copyable go/no-go report.

## How we built it
- **Platform:** Atlassian Forge (`jira:projectPage` with `render: native`, `nodejs22.x` runtime).
- **Frontend:** React with Forge UI Kit (`@forge/react`) and `@forge/bridge`.
- **Backend:** `@forge/resolver` and `@forge/api` (`api.asUser().requestJira(...)`) calling Jira Cloud REST API v3 (`GET /rest/api/3/project/{projectKey}/versions` and `POST /rest/api/3/search/jql` with `nextPageToken` cursor pagination).
- **Assessment Engine:** Pure, independently testable JavaScript modules (`src/engine/`) verified with Node's native test runner (`node --test`).

## Challenges we ran into
- Respecting Jira Cloud's transition from `/rest/api/3/search` to `/rest/api/3/search/jql` with `nextPageToken` cursor pagination.
- Correctly modeling Jira issue link directionality so outward `blocks` links do not create false positives.
- Handling missing or permission-restricted linked issues without silently treating them as resolved.

## Accomplishments that we're proud of
- Zero external servers, zero external databases, and least-privilege `read:jira-work` scope.
- Pure, deterministic, 100% reproducible assessment engine with comprehensive unit test coverage.
- Live end-to-end reassessment workflow in Jira Cloud (`NOT READY` -> resolve blockers -> `READY`).

## What we learned
Explainable, deterministic rules paired with strict evidence provenance (`VERIFIED` vs `HEURISTIC` vs `UNKNOWN`) build far more engineering trust than opaque scores.

## What's next
- Optional Rovo Readiness Agent (`rovo:agent`) backed by the same deterministic engine.
- Per-project configurable scoring weights persisted in Forge Storage.
- Release readiness trend history across versions.

## Technologies used
Atlassian Forge, Forge UI Kit (`@forge/react`), `@forge/bridge`, `@forge/api`, `@forge/resolver`, Jira Cloud REST API v3, Node.js, React, JavaScript.

## Installation Instructions
1. Click the judge installation link below.
2. Select your Jira Cloud site and authorize the read-only `read:jira-work` scope.
3. Open any Jira project and select **ReleaseGuard AI** in the left project sidebar.

## Links (To Be Filled After Production Deployment & Recording)
- **Forge Judge Installation Link:** `[PENDING PRODUCTION DEPLOYMENT]`
- **Demo Video (YouTube, <5 min):** `[PENDING RECORDING]`
- **Source Repository:** https://github.com/tsar0705/ReleaseGuard-AI
