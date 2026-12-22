# Terms of Service — ReleaseGuard AI

**Effective Date:** December 22, 2026  
**Project Status:** Independent Hackathon Prototype (Atlassian Codegeist 2026)  
**Owner / Developer:** Anantharaman TS  
**Contact Email:** anantharaaman.ts@gmail.com  

---

## 1. Acceptance of Terms

By installing or using **ReleaseGuard AI**, you agree to these Terms of Service. If you do not agree, do not install or use the application.

## 2. Independent Hackathon Prototype

ReleaseGuard AI is an independent hackathon prototype developed for **Atlassian Codegeist 2026**. It is **not** an official Atlassian product, is not affiliated with or endorsed by Atlassian Pty Ltd, and is provided solely for evaluation, demonstration, and non-critical informational use.

## 3. Scope of Functionality

ReleaseGuard AI provides:
- A Jira project page (`jira:projectPage`) that analyzes up to 200 Jira issues per assessment using deterministic, rules-based checks.
- A Rovo agent (`rovo:agent`) that invokes the same deterministic assessment engine when queried in Atlassian Rovo Chat.

The application operates with read-only Jira permissions (`read:jira-work`) and does not modify Jira data.

## 4. No Production or Release Guarantees

- **Informational Use Only:** Readiness scores (`0–100`), verdicts (`READY`, `AT RISK`, `NOT READY`, `INSUFFICIENT EVIDENCE`), and risk summaries are deterministic indicators based solely on tracked Jira issue fields and links at the time of assessment.
- **No Guarantee of Stability:** A `READY` verdict or high score does **not** predict production stability, guarantee defect-free software, or replace engineering judgment, code review, security review, or operational release gates.
- **Known Limitations:** Assessments are bounded to 200 issues per query, and testing-task classification relies on issue types and heuristic keyword matching. Missing or permission-restricted Jira data is surfaced as `UNKNOWN` or `INSUFFICIENT EVIDENCE`.

## 5. Disclaimer of Warranties & Limitation of Liability

THE APPLICATION IS PROVIDED **"AS IS"** AND **"AS AVAILABLE"**, WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AVAILABILITY, OR NON-INFRINGEMENT. TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE DEVELOPER SHALL NOT BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, CONSEQUENTIAL, OR PRODUCTION DAMAGES ARISING FROM THE USE OF OR INABILITY TO USE THIS APPLICATION.

## 6. Changes & Termination

The developer may update, suspend, or discontinue ReleaseGuard AI at any time without prior notice.

## 7. Contact

For questions or support inquiries, contact: **anantharaaman.ts@gmail.com**.
