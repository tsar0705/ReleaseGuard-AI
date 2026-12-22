# Privacy Policy — ReleaseGuard AI

**Effective Date:** December 22, 2026  
**Project Status:** Independent Hackathon Prototype (Atlassian Codegeist 2026)  
**Owner / Developer:** Anantharaman TS  
**Contact Email:** anantharaaman.ts@gmail.com  

> **Notice:** ReleaseGuard AI is an independent hackathon prototype built for Atlassian Codegeist 2026. It is **not** an official Atlassian product and is provided as-is without formal compliance certifications or commercial warranties.

---

## 1. Overview

ReleaseGuard AI is a Jira Cloud application built on **Atlassian Forge** that evaluates release readiness and surfaces evidence-backed risks for a selected Jira project or release version.

## 2. Jira Data Accessed

ReleaseGuard AI requests only the read-only Jira Cloud permission scope **`read:jira-work`**. All Jira REST API v3 requests are executed on behalf of the signed-in user (`api.asUser().requestJira(...)`), meaning the app can only access projects, versions, and issues that the current Jira user is already permitted to view.

Specifically, the app reads:
- **Project Release Versions** (`GET /rest/api/3/project/{projectKey}/versions`): version ID, name, description, release status, archive status, release date, and overdue flag.
- **Project Issues** (`POST /rest/api/3/search/jql`, bounded up to 200 issues per assessment): issue key, `summary`, `status` (name and status category), `priority`, `issuetype`, `assignee` (accountId and displayName), `updated`, `duedate`, `issuelinks`, `fixVersions`, `description`, and `labels`.

ReleaseGuard AI does **not** create, modify, or delete Jira issues, versions, or project settings.

## 3. How Data Is Processed

- **Atlassian Forge Runtime:** All issue normalization, risk detection, scoring, and decision report generation run in-memory within Atlassian's hosted Forge runtime (`nodejs22.x`).
- **No External Servers or Databases:** ReleaseGuard AI does **not** send Jira data to any external backend, third-party analytics service, external database, or external AI API.
- **Atlassian Rovo Integration:** If you invoke the **ReleaseGuard Readiness Agent** (`rovo:agent`) in Atlassian Rovo Chat, the app's Forge action retrieves live Jira versions and issues for the requested project using your Jira permissions and returns the deterministic assessment summary to Atlassian's Rovo platform to generate the chat response. Rovo interactions are governed by Atlassian's platform terms and privacy policies.

## 4. Data Retention & Logging

- **No Persistent App Storage:** ReleaseGuard AI does not persist Jira issue content, user profiles, or assessment snapshots in Forge Storage or any external database. Assessments are computed ephemerally when you open the project page, click **Reassess Release**, or query the Rovo agent.
- **Platform Logs:** Atlassian Forge automatically collects platform-level execution and error logs subject to Atlassian's Forge platform retention policies. ReleaseGuard AI's application code does not intentionally log issue descriptions, credentials, or tokens.

## 5. Security & Limitations

- Because ReleaseGuard AI runs entirely on Atlassian Forge (`Runs on Atlassian` eligible) with read-only `read:jira-work` scope, data remains within Atlassian's cloud boundary.
- However, as an independent hackathon prototype, ReleaseGuard AI holds no independent security or compliance certifications (such as SOC 2, ISO 27001, or HIPAA).

## 6. Contact

For questions, feedback, or support regarding ReleaseGuard AI, please contact: **anantharaaman.ts@gmail.com**.
