# ReleaseGuard AI — Demo Video Script (Under 5 Minutes)

**Target Duration:** ~3 minutes 30 seconds (well under the 5-minute Devpost limit)

---

### 1. Hook & Problem (0:00 – 0:30)
- **Visual:** Show a Jira project with multiple open issues, linked blockers, and a release version.
- **Narration:** "Release decisions often happen by guesswork across scattered Jira issues, hidden blockers, and unverified QA tasks. Meet **ReleaseGuard AI**—*ship with evidence, not assumptions*."

### 2. Live Jira Integration & Scenario A — NOT READY (0:30 – 1:45)
- **Visual:** Open **ReleaseGuard AI** from the Jira project sidebar (`jira:projectPage`).
- **Point out:**
  - `Live Jira Cloud` badge and detected project key.
  - Release selector showing real Jira `fixVersions`.
  - Overall Readiness Score, `NOT READY` verdict banner, and triggered **Release Gate**.
  - Metric cards (Issues Analyzed, Unresolved Blockers, High Priority, Overdue, Unassigned, Incomplete Testing).
  - Risk Evidence table: show severity lozenges, `VERIFIED` vs `HEURISTIC` tags, clickable Jira issue links, observed evidence, and recommended next actions.
  - Filter by Severity (`CRITICAL`) and Risk Type.
  - Switch to **Decision Summary** tab and show the deterministic report and **Scoring Methodology** tab.

### 3. Live Reassessment & Scenario B — Resolving Blockers -> READY (1:45 – 2:45)
- **Visual:** Click a blocker issue link directly from ReleaseGuard AI, transition the blocking issue and remaining release tasks to **Done** in Jira.
- **Visual:** Return to ReleaseGuard AI and click **Reassess Release**.
- **Narration:** "Watch what happens when we resolve the underlying Jira evidence and click Reassess—the hard release gate clears, the score updates transparently, and the verdict transitions to **READY**."

### 4. Architecture, Reliability & Closing (2:45 – 3:30)
- **Visual:** Briefly show `npm test` passing in terminal and `manifest.yml` (`read:jira-work`, `nodejs22.x`).
- **Narration:** "Built 100% on Atlassian Forge with UI Kit, `@forge/api` (`api.asUser()`), and Jira REST API v3 cursor pagination. Read-only, deterministic, and evidence-backed. **ReleaseGuard AI: Ship with evidence, not assumptions.**"
