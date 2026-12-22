# Install ReleaseGuard AI (Atlassian Codegeist 2026)

**Ship with evidence, not assumptions.**

> **Direct Installation Link:**  
> [**Install ReleaseGuard AI on Jira Cloud**](https://developer.atlassian.com/console/install/86e6daf5-a687-4939-926b-a4d6ad25d401?signature=AYABeOHHg9NwGmYxivc09e4VBVgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBBM5xx7OeiEDl4q0KBqGSAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMA8XlJbrUDFz5NF6wIBEIA7uEmc%2F8kR%2FBbkmboy%2BUT22gJDEB98p3NzmnQeVRVUjO9mUYAOMyTgZkpZDpdcZwT8Tp4%2B%2F9RUVXsHTOAAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGhkWQS7z2rLUUTVgcT%2B31jAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMlQrUg%2BPQ53SJ5OS5AgEQgDuLxzlGHXg5t%2BJGEn4k%2Bnl%2BIrnQwanxSm0KHcoBruvZhSKjuH1Sog3QykO%2BLW%2BGCsFJimeKP5Oz9JoStQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAb5rkczE3p1uR5tDggzFOIAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAx3tgWcF%2FDHNHLhv0MCARCAO1yfBf3eLQleN%2BuI3KJFTIXqLxgPakSDGuoRIsSp6fqIe6K9gU2YhntK2Spjh2hYP7njQvUdzkqu2vyrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAFm8NRuHSCORASgnUe0pnE3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJUXqmp55IOqGrlcZzEvkILr4uIBh5prF8sRUEPECgPlKs76UEeWmE255WJzOKMHN4KdHwNsjdcXNMHq%2F2GNjlufTc%3D&product=jira)

---

## 1. Prerequisites & Permissions

- **Target Product:** A Jira Cloud site where you have **Site Admin** (or app installation) permissions.
- **Permission Scope:** `read:jira-work` (read-only).
- **User Context:** All Jira REST API v3 requests run via `api.asUser().requestJira(...)`, respecting the signed-in user's Jira project and issue permissions. ReleaseGuard AI never modifies Jira issues, versions, or settings.
- **Hosting:** Runs 100% on Atlassian Forge (`nodejs22.x`, `Runs on Atlassian` eligible) with no external app backend or database.

---

## 2. Step-by-Step Judge Installation

1. Click [**Install ReleaseGuard AI on Jira Cloud**](https://developer.atlassian.com/console/install/86e6daf5-a687-4939-926b-a4d6ad25d401?signature=AYABeOHHg9NwGmYxivc09e4VBVgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBBM5xx7OeiEDl4q0KBqGSAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMA8XlJbrUDFz5NF6wIBEIA7uEmc%2F8kR%2FBbkmboy%2BUT22gJDEB98p3NzmnQeVRVUjO9mUYAOMyTgZkpZDpdcZwT8Tp4%2B%2F9RUVXsHTOAAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGhkWQS7z2rLUUTVgcT%2B31jAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMlQrUg%2BPQ53SJ5OS5AgEQgDuLxzlGHXg5t%2BJGEn4k%2Bnl%2BIrnQwanxSm0KHcoBruvZhSKjuH1Sog3QykO%2BLW%2BGCsFJimeKP5Oz9JoStQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAb5rkczE3p1uR5tDggzFOIAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAx3tgWcF%2FDHNHLhv0MCARCAO1yfBf3eLQleN%2BuI3KJFTIXqLxgPakSDGuoRIsSp6fqIe6K9gU2YhntK2Spjh2hYP7njQvUdzkqu2vyrAgAAAAAMAAAQAAAAAAAAAAAAAAAAAFm8NRuHSCORASgnUe0pnE3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJUXqmp55IOqGrlcZzEvkILr4uIBh5prF8sRUEPECgPlKs76UEeWmE255WJzOKMHN4KdHwNsjdcXNMHq%2F2GNjlufTc%3D&product=jira).
2. Sign in to your Atlassian account if prompted.
3. Select your target **Jira Cloud site** from the dropdown.
4. Review the single read-only permission (`read:jira-work`) and click **Accept & Install** (or **Get app**).
5. Wait for Atlassian to confirm installation on your Jira site.

---

## 3. Accessing ReleaseGuard AI in Jira

### A. Project Page (`jira:projectPage`)
1. Open any Jira project on your site.
2. In the project navigation bar (or **More** menu), click **ReleaseGuard AI**.
3. Select a release version from **Release Scope** (or **Recent Issues (up to 200)** if your project has no `fixVersions`) to inspect:
   - Overall **Readiness Score (`0–100`)**, **Verdict** (`READY`, `AT RISK`, `NOT READY`, `INSUFFICIENT EVIDENCE`), and active **Release Gates**.
   - **Risk Evidence** table with severity lozenges, `VERIFIED` / `HEURISTIC` / `UNKNOWN` provenance, clickable issue links, and recommended next actions.
   - **Decision Summary** (copyable report) and **Scoring Methodology** breakdown.
4. Update an issue in Jira and click **Reassess Release** to see the **Changes Since Previous Assessment** delta banner.

### B. Rovo Readiness Agent (`rovo:agent`, on Rovo-enabled sites)
1. Click **Ask Rovo** in the top Jira navigation bar.
2. Click **Change agent** and select **ReleaseGuard Readiness Agent**.
3. Ask a question such as:
   - *"Is project `<PROJECT_KEY>` release `<VERSION_NAME>` ready to ship? Show the deterministic assessment results and supporting evidence."*
   - *"What are the critical release blockers in project `<PROJECT_KEY>`?"*
4. Rovo invokes the `assess-release-readiness` Forge action and returns the deterministic engine results alongside an AI-generated summary.
