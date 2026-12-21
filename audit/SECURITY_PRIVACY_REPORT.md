# Security & Privacy Assessment Report — RetroStories

**Audit Date:** 2026-12-21  
**Scope:** Static source code audit (`index.html`, `app.js`, `story-meta.js`, `stories-index.js`, `sw.js`, `manifest.webmanifest`, `stories/*.js`, `scrape_all.py`), runtime storage, external links, third-party endpoints, and GitHub Pages exposure.  
**Handling Rule:** No sensitive strings or raw access tokens are reproduced in this report.

**Security & Privacy Score:** `74 / 100`

---

## 1. Executive Risk Summary

Because RetroStories is a purely static client-side site with **no user accounts, no session cookies, no server database, and zero analytics trackers**, its exposure to critical server/credential compromise is low. No exploitable Cross-Site Scripting (XSS), `eval()`, or prototype-pollution flaws were found across existing code. However, **two Medium hardening gaps** (`window.open` missing `noopener,noreferrer` and missing CSP header) and **two Low/Informational exposures** (client-side Web3Forms public key spam surface and publicly hosted `scrape_all.py`) should be addressed.

| Severity | Count | Key Findings |
|---|---|---|
| **Critical** | `0` | None found |
| **High** | `0` | None found |
| **Medium** | `2` | `SEC-01` (`window.open` tabnabbing gap), `SEC-02` (Missing Content-Security-Policy & external font hardening) |
| **Low** | `2` | `SEC-03` (Client-side public Web3Forms key abuse surface), `SEC-04` (`innerHTML` sink hygiene & unescaped `querySelector` IDs) |
| **Informational** | `2` | `SEC-05` (`scrape_all.py` exposed on web root), `SEC-06` (`Service Worker` cache & offline storage boundaries) |

---

## 2. Detailed Findings

### [Medium] SEC-01 — `window.open(..., "_blank")` Omits `noopener,noreferrer`
- **Affected File & Line:** `app.js:1689`
- **Evidence:** While static `<a target="_blank">` links in `index.html` and dynamic citation links include `rel="noopener noreferrer"`, the GitHub Issue submission handler executes `window.open(githubUrl, "_blank");` without `"noopener,noreferrer"` window features.
- **Impact:** Older browsers without implicit `noopener` allow the opened tab `window.opener` access to navigate the parent tab (`tabnabbing`), and transmit referrer context unnecessarily.
- **Recommended Fix:** Update `app.js:1689` to `window.open(githubUrl, "_blank", "noopener,noreferrer");`.

### [Medium] SEC-02 — Missing Content Security Policy (CSP) & Third-Party Stylesheet Trust
- **Affected File & Line:** `index.html:1-30` (specifically Google Fonts stylesheet `<link>` at `index.html:21`)
- **Evidence:** Live headers / HTML contain no `<meta http-equiv="Content-Security-Policy">` restricting `script-src`, `object-src`, `base-uri`, or `connect-src`. External fonts load directly from `fonts.googleapis.com` / `fonts.gstatic.com` without CSP allowlisting or local self-hosted fallback.
- **Impact:** Without CSP defense-in-depth (`default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'`), any future DOM injection or compromised font CDN response faces zero browser-level execution restrictions, and Google Fonts requests leak visitor IP/User-Agent metadata to Google servers.
- **Recommended Fix:** Add a strict `<meta http-equiv="Content-Security-Policy" ...>` policy and optionally self-host WOFF2 fonts (`VT323`, `Courier Prime`, `EB Garamond`, `Inter`) inside `fonts/` on GitHub Pages for zero external third-party tracking.

### [Low] SEC-03 — Client-Side Public Form Access Key & Missing Anti-Bot Honeypot
- **Affected File & Lines:** `app.js:11`, `app.js:1693`, `app.js:1706` (`WEB3FORMS_ACCESS_KEY`, value redacted)
- **Evidence:** `WEB3FORMS_ACCESS_KEY` is embedded as a client-side constant and appended to the JSON payload posted to Web3Forms.
- **Impact:** Because Web3Forms keys are public-by-design for static sites, anyone inspecting `app.js` can extract the identifier and script spam submissions against the owner's monthly free quota. Note: **no private GitHub PAT or secret credential is present** (GitHub submissions cleanly use a prefilled `https://github.com/worstcod/stories.github.io/issues/new?...` link).
- **Recommended Fix:** Document clearly that `WEB3FORMS_ACCESS_KEY` is a public form identifier (rotate if spammed), add Web3Forms' built-in hidden `botcheck` honeypot field, and throttle repeated client clicks.

### [Low] SEC-04 — Residual `innerHTML` Template Assignment & Unescaped CSS Attribute Selector
- **Affected File & Lines:** `app.js:534`, `890`, `927`, `1059`, `1143`, `2046`; `app.js:1554`
- **Evidence:**
  - `app.js:1059`, `1143`, `2046` interpolate story/source fields inside HTML template strings (`innerHTML`). Static review verified all dynamic strings pass through `escapeHtml()` (`&`, `<`, `>`, `"`, `'`) and source URLs validate `^https?:\/\/`. No `eval()`, `new Function()`, or `document.write()` calls exist (`evalOrDangerousHits: []`).
  - `app.js:1554` builds `document.querySelector(\`.accordion-story-link[data-story-id="${storyId}"]\`)` directly via string concatenation without `CSS.escape(storyId)`.
- **Impact:** Currently **not exploitable** while story files remain developer-curated JS modules; however, a single missed `escapeHtml()` during a future PR would create stored DOM XSS, and an ID containing `"` or `]` would throw a `SyntaxError` selector crash.
- **Recommended Fix:** Replace HTML string templates cleanly with `document.createElement` + `textContent` helpers and use `CSS.escape(storyId)` (with fallback) inside query selectors.

### [Informational] SEC-05 — Development Scraper Exposed at Public Web Root
- **Affected File:** `scrape_all.py` (`40,445` bytes, `720` lines)
- **Evidence:** Stored in repo root, making `https://worstcod.github.io/stories.github.io/scrape_all.py` publicly downloadable over HTTP.
- **Impact:** No secrets are contained inside `scrape_all.py`, so sensitivity is informational, yet shipping internal scraping tooling alongside production static bundles is poor operational hygiene.
- **Recommended Fix:** Move offline curation tools to `tools/` (and exclude from deployment artifacts if switching to GitHub Actions Pages builds).

### [Informational] SEC-06 — Privacy, Telemetry & Browser Storage Audit
- **Cookies / Tracking:** Zero cookies, zero analytics pixels, zero fingerprinting.
- **`localStorage` Data Stored (`app.js:14-23`):** Only non-PII preferences (`retro_theme`, `retro_font`, `retro_balanced_random_v2`, `retro_notify_enabled`, `retro_last_daily_date`) and reading history IDs (`retro_reading_history_v2`, `retro_read_stories`, `retro_recent_displayed_v2`). Safe in private browsing via `safeStorage*` wrappers (`app.js:26-48`).
- **PWA Permissions (`app.js:1765-1865`):** Notification permission is requested **only on explicit user click** (`[ DAILY STORY ]`), never prompted unrequested on page load.

---

## 3. GitHub Actions Security Review
- Currently **no `.github/workflows/` files exist** (`hasGitHubDir: false`); GitHub Pages publishes directly from the `main` branch. When automation workflows (lint/build/deploy) are added in Phase E, pin actions by full 40-char commit SHA, grant `permissions: contents: read` (and `pages: write`, `id-token: write` only in the dedicated deploy job), and never echo secrets into artifacts.
