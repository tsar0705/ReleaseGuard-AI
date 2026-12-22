# ReleaseGuard AI — Demo Script & Reproducible Reset Guide

**Target Duration:** 4 minutes 15 seconds (fits cleanly inside the 5-minute Devpost limit)

---

## Pre-Recording: Reproducible Demo Reset Procedure (Restore Scenario A)

To reset the **ReleaseGuard Demo (`RG`)** project back to **Scenario A (`NOT READY`)** without touching any other Jira project:

1. Open `https://one-atlas-e0y0c.atlassian.net/jira/software/projects/RG/list`.
2. Keep `RG-1` and `RG-2` in **Done**.
3. Transition the 6 demo risk issues back to their Scenario A states:
   - `RG-3` (*Database migration script for v1.0*) → **In Progress**
   - `RG-4` (*Finalize webhook retry handler*, linked *is blocked by* `RG-3`) → **In Progress**
   - `RG-5` (*Update API rate-limit documentation*, due `2026-12-15`) → **To Do**
   - `RG-6` (*Run regression and E2E verification suite*) → **To Do**
   - `RG-7` (*Configure production alerting thresholds*, Assignee: **Unassigned**) → **To Do**
   - `RG-8` (*Critical payment checkout failure on mobile*, Priority: **Highest**) → **To Do**
4. Open **ReleaseGuard AI** in the `RG` project sidebar and confirm it shows **Verdict: `NOT READY — Score 19/100`** with 5 Risk Evidence rows.
5. Keep this tab open for recording! (When resolving issues during the demo, open issue links in a new tab so clicking **Reassess Release** in the original tab displays the live **Changes Since Previous Assessment** delta banner.)

---

## Timed Narration & Screen-Recording Sequence (4:15)

### 0:00 – 0:30 | Hook & Problem (30s)
- **Screen:** Jira project `RG` List view showing `RG-1` through `RG-8` and `ReleaseGuard Demo v1.0`.
- **Narration:** "Engineering teams often make release go/no-go calls by scanning fragmented Jira boards and trusting gut feel. One missed blocker, overdue task, or skipped QA check can turn a release into an outage. This is **ReleaseGuard AI**—*ship with evidence, not assumptions*."

### 0:30 – 1:45 | Live Scenario A — NOT READY & Traceable Evidence (1m 15s)
- **Screen:** Click **ReleaseGuard AI** in the `RG` project sidebar.
- **Narration & Clicks:**
  - Point to the **Live Jira Cloud** badge, detected project `RG`, and auto-selected **Version: ReleaseGuard Demo v1.0**.
  - Point to **Verdict: `NOT READY — Score 19/100`** and the **2 triggered Release Gates** (`RG-4` blocked by `RG-3`, and Highest-priority bug `RG-8`).
  - Highlight the 6 metric cards (`8` analyzed: `2 done / 6 open`, `1` blocker, `1` high priority, `1` overdue, `1` unassigned, `1` incomplete testing).
  - Scroll through the **Risk Evidence** table: show `CRITICAL`, `HIGH`, `MEDIUM` lozenges, `VERIFIED` vs `HEURISTIC` tags, observed evidence, and recommended next actions.
  - Filter by `CRITICAL` severity, then reset filter.
  - Click **Decision Summary** tab (show copyable report) and **Scoring Methodology** tab (show transparent deduction table).

### 1:45 – 2:45 | Live Scenario B — Resolve Risks & Reassess -> READY (1m 00s)
- **Screen:** Click the `RG-3` issue link (opens in new tab) or switch to your pre-opened `RG` List tab, transition `RG-3`–`RG-8` to **Done**, then return to the **ReleaseGuard AI** tab and click **Reassess Release**.
- **Narration:** "Now let's resolve the underlying Jira evidence—clearing the `RG-3` blocker, fixing `RG-8`, and completing the remaining tasks. Back in ReleaseGuard AI, we click **Reassess Release**. Immediately, the **Changes Since Previous Assessment** banner appears: `NOT READY → READY`, score jumps `19 → 100 (+81)`, and blockers drop `1 → 0`."

### 2:45 – 3:40 | Bonus: Live Rovo Release Readiness Agent (55s)
- **Screen:** Click **Ask Rovo** in the top Jira navigation bar -> select **ReleaseGuard Readiness Agent** -> ask: `"Is project RG release ReleaseGuard Demo v1.0 ready to ship? Show the deterministic assessment results and supporting evidence."`
- **Narration:** "ReleaseGuard AI also includes a **Rovo Release Readiness Agent** built with Forge `rovo:agent` and `action` modules. Instead of guessing, Rovo invokes our exact deterministic rules engine against live Jira data and clearly separates **Deterministic Assessment Results** from the **AI Summary**."

### 3:40 – 4:15 | Architecture, Security & Closing (35s)
- **Screen:** Show `manifest.yml` (`read:jira-work`, `nodejs22.x`, `Runs on Atlassian` eligible) and `npm test` (`18/18` passing).
- **Narration:** "Built 100% on Atlassian Forge with UI Kit, `@forge/api` (`api.asUser()`), and Jira REST API v3 cursor pagination. Zero external servers, read-only permissions, and 18 automated tests. **ReleaseGuard AI: Ship with evidence, not assumptions.**"
