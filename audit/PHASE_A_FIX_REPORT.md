# Phase A Fix Report — Critical Layout, Mobile, Accessibility & Security Fixes

**Target Baseline:** `audit/screenshots/baseline/` & `local_baseline.json` (`CLS 1.1558`)  
**Verification Method:** Headless Microsoft Edge Chromium CDP telemetry + computed DOM inspection across 8 viewports (`320`–`1920px`) + visual screenshot verification (`audit/screenshots/after/`).

---

## Issue A1 — Mobile Filter Bar Overlaps Open Sidebar Drawer
- **Original Finding:** `.dropdown-filters-bar` (`z-index: 40`) bled horizontally across the open mobile `.sidebar` (`z-index: 15`) and cut off search/headers ([`baseline/09_mobile_375_sidebar_open.png`](screenshots/baseline/09_mobile_375_sidebar_open.png); `hitInsideSidebar: false` at `430×932` returning `dropdown-trigger`).
- **Root Cause:** Desktop stacking context placed `.dropdown-filters-bar` (`z-index: 40`) above `.sidebar` (`z-index: 15`) with no mobile drawer override or backdrop lock.
- **Files Changed:** `index.html`, `style.css`, `app.js` (`setMobileSidebarOpen`).
- **Solution Implemented:** Established a disciplined z-index hierarchy (`.dropdown-filters-bar: 40`, `.dropdown-menu: 45`, `#sidebar-backdrop: 85`, mobile `.sidebar: 90`, `.mobile-sidebar-toggle: 100`, modals `200`, sources `300`, toast `350`) + `body.sidebar-open { overflow: hidden; }` + tap-to-close backdrop.
- **Tests Performed:** Automated `document.elementFromPoint` hit-test on open `.sidebar-header` across `320`, `375`, `390`, `430`, `768px`; visual inspection of [`after_09_mobile_375_sidebar_open.png`](screenshots/after/after_09_mobile_375_sidebar_open.png).
- **Before Measurement:** `430×932` drawer hit test returned `"dropdown-trigger"` (`hitInsideSidebar: false`).
- **After Measurement:** All 5 mobile/tablet viewports (`320`–`768px`) returned `hitInsideSidebar: true` (`H2` inside `#sidebar`).
- **Verification Status:** **FIXED AND VERIFIED** (Edge Chromium; iOS/Android real devices deferred to manual QA).
- **Remaining Limitations:** Real iOS Safari rubber-band scrolling behind `position: fixed` sheets untested locally.

---

## Issue A2 — Severe Cumulative Layout Shift (`CLS = 1.1558`)
- **Original Finding:** Initial page render scored `CLS = 1.1558` (11× above `0.10` budget) in two large shifts (`0.4213` and `0.7345`).
- **Root Cause:** (1) Unbounded desktop `body { min-height: 100dvh }` allowed placeholder replacement to push `footer.app-footer` down by ~800px; (2) empty `#dropdown-filters-bar` expanded dynamically after JS load; (3) async external Google Fonts swapped over `Courier New` resizing header pills & shifting `main.main-layout`.
- **Files Changed:** `index.html`, `style.css`, `fonts.css`, `fonts/*.woff2`, `app.js`.
- **Solution Implemented:** Locked desktop `html, body { height: 100dvh; overflow: hidden }` with internal panel scrolling (plus mobile `.main-layout { flex: 1 0 auto }` & `.reading-panel { min-height: calc(100dvh - 140px) }` so footer never shifts), pre-seeded static `#dropdown-filters-bar` buttons in `index.html`, pre-expanded active initial collection before initial render, and self-hosted SIL-OFL WOFF2 fonts with `<link rel="preload" as="font">` and `font-display: fallback`.
- **Tests Performed:** Chromium `PerformanceObserver` `layout-shift` measurement (`hadRecentInput === false`) across cold uncached HTTP loads.
- **Before Measurement:** Local baseline `CLS = 1.1558` (`[0.4213, 0.7345]`), live GH Pages `CLS = 1.1558`.
- **After Measurement:** **`CLS = 0.0012`** (single minor `0.0012` internal accordion adjustment).
- **Verification Status:** **FIXED AND VERIFIED**.
- **Remaining Limitations:** On uncached mobile 3G connections exceeding `100ms` font preload window before WOFF2 finishes, minor `fallback` display transition could occur if cache is cold (mitigated once `sw.js` caches local fonts).

---

## Issue A3 — Mobile Chrome Pushes Story Content Off Above-the-Fold Screen
- **Original Finding:** Story titles began at `y = 754px` on `320×568` (completely offscreen) and `y = 691px` on `375×812`.
- **Root Cause:** All 4 collection cards, length buttons, 6 facet dropdowns, and 8 discovery buttons stacked expanded above `<main>`.
- **Files Changed:** `index.html`, `style.css`, `js/filters.js`.
- **Solution Implemented:** Added `#mobile-browse-bar` (`[ + BROWSE & FILTERS ]` expandable toggle displaying active count `(N)` + `[ RANDOM STORY ]` quick action) hidden on desktop and defaulting filters to collapsed on `<=768px`.
- **Tests Performed:** Live geometry check & screenshot inspection on `320×568` ([`after_10_mobile_320.png`](screenshots/after/after_10_mobile_320.png)), `375×812` ([`after_08_mobile_375.png`](screenshots/after/after_08_mobile_375.png)), and `768×1024` ([`after_11_tablet_768.png`](screenshots/after/after_11_tablet_768.png)).
- **Before Measurement:** `storyStartY`: `754px` (`320px`), `691px` (`375px`), `661px` (`390px`), `587px` (`430px`), `413px` (`768px`).
- **After Measurement:** `storyStartY`: **`251px`** (`320px`), **`221px`** (`375px`, `390px`), **`191px`** (`430px`, `768px`).
- **Verification Status:** **FIXED AND VERIFIED**.
- **Remaining Limitations:** Header action wrapping still takes ~160px on `320px` because 8 header buttons (`THEME`, `SOURCES`, `FONT`, `A-`, `A+`, `FULL SCREEN`, `ADD STORY`, `DAILY`) wrap onto 4 compact rows at `320px`.

---

## Issue A4 — Modal Accessibility, Focus Trapping, Target Sizes & Read-Time Contrast
- **Original Finding:** Inactive dialogs remained in DOM without `inert`/`aria-hidden`; focus stayed on opener (`BODY`/`open-submit-btn`) when opened; `.modal-close` was `11×20px`; `.story-tag-pill` height was `20px`; `.sidebar-read-time` (`opacity: 0.6`) failed AA contrast (`4.46:1` Light, `4.17:1` Ambient); skip link & `<nav>` landmarks were missing; sidebar story rows used `<li role="button">` instead of `<button>`; toast lacked `aria-live` and blocked prose center.
- **Root Cause:** Modals toggled `opacity` only; styles omitted `min-height`/`padding` on tag pills and close buttons and muted sidebar times too aggressively.
- **Files Changed:** `index.html`, `style.css`, `js/modals.js`, `js/reader.js`, `app.js`.
- **Solution Implemented:** Added `openAccessibleDialog`/`closeAccessibleDialog` with background `inert`+`aria-hidden`, synchronous initial focus move, `Tab`/`Shift+Tab` trap, and focus return; added Skip Link, `role="status"` toast positioned bottom-left, `<nav>` landmarks, native `<button class="accordion-story-link">` rows; styled close buttons as bordered `[ X ]` (`52×30px`), tag pills `>=26px` height, and `.sidebar-read-time` at `opacity: 0.84`.
- **Tests Performed:** Automated focus check on submit & Sources dialogs, rect checks (`bench_local.js`), contrast computation, and keyboard E2E test.
- **Before Measurement:** `activeDuringSubmit: "BODY"`, `closeBtnSize: 11×20`, `pillMinHeight: 20`, `hasSkipLink: false`, `navLandmarks: 0`, ambient read-time contrast `4.17:1`.
- **After Measurement:** `activeDuringSubmit: "close-submit-btn"`, `activeAfterSubmitClose: "open-submit-btn"`, `closeBtnSize: 52×30`, `pillMinHeight: 26`, `hasSkipLink: true`, `navLandmarks: 3`, contrast `10.10:1` Light / `8.91:1` Ambient / `11.32:1` Dark.
- **Verification Status:** **FIXED AND VERIFIED** (in Edge DOM/keyboard checks; external screen reader software NVDA/VoiceOver not run on host).
- **Remaining Limitations:** Dedicated Axe CLI (`@axe-core/playwright`) wasn't installed offline (kept dependency-free Node assertions instead).

---

## Issue A5 — Sources Overlay Scrollbar & Missing Top Close Control
- **Original Finding:** Dual right-side scrollbars rendered simultaneously and `#close-sources-btn` sat buried past `600` attribution entries ([`baseline/06_desktop_sources_overlay.png`](screenshots/baseline/06_desktop_sources_overlay.png)).
- **Root Cause:** `#sources-overlay` didn't lock `body` overflow, placed close control only at the bottom, and truncated flex URLs with `white-space: nowrap`.
- **Files Changed:** `index.html`, `style.css`, `js/modals.js`.
- **Solution Implemented:** Added `.sources-sticky-header` (`position: sticky; top: 0`) housing `[ CLOSE (ESC) ]` right at the top, locked `body.dialog-open { overflow: hidden }`, enabled word-wrapping `.source-link`, and lazy-loaded story credit lists cleanly on `<details>` toggle.
- **Tests Performed:** Interactive E2E click & visual inspection of [`after_06_desktop_sources_overlay.png`](screenshots/after/after_06_desktop_sources_overlay.png).
- **Before Measurement:** `sourcesHasTopClose: false`, `sourcesLocksBodyScroll: false`, `sourcesRenderedItems: 600` eagerly.
- **After Measurement:** `sourcesHasTopClose: true`, `sourcesLocksBodyScroll: true`, `sourcesRenderedItems: 0` upfront (`50` mounted cleanly upon expanding collection `<details>`).
- **Verification Status:** **FIXED AND VERIFIED**.
- **Remaining Limitations:** None observed.

---

## Issue A6 — Security Hardening
- **Original Finding:** `window.open(githubUrl, "_blank")` omitted `"noopener,noreferrer"` (`app.js:1689`); CSP `<meta>` missing; `style="..."` inline attributes present; `querySelector` lacked `CSS.escape`; `scrape_all.py` exposed on public root; Web3Forms lacked honeypot.
- **Root Cause:** Static convenience shortcuts accumulated across early commits.
- **Files Changed:** `index.html`, `style.css`, `js/storage.js`, `js/modals.js`, `js/reader.js`, `tools/scrape_all.py` (relocated via `git mv`), `robots.txt`.
- **Solution Implemented:** Added `"noopener,noreferrer"`, strict CSP (`default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://api.web3forms.com; ...`) enabled by eliminating all inline styles and self-hosting WOFF2 fonts, replaced innerHTML story/credits templates cleanly with `createElement`/`textContent`, applied `cssEscapeSafe()`, added hidden `botcheck` checkbox, and relocated `scrape_all.py` into `tools/`.
- **Tests Performed:** `Log.enable` security listener inside headless Edge E2E suite verifying `0` CSP violations; unit test checking `cssEscapeSafe`; `git mv` verification.
- **Before Measurement:** 1 tabnabbing `window.open`, no CSP, 11 inline style attrs, unescaped ID selector, public root `scrape_all.py`.
- **After Measurement:** Zero CSP violations in live Chromium, zero inline style attributes in `index.html`, zero `innerHTML` HTML-interpolation sinks in reader/modals/accordion, clean `tools/scrape_all.py` blocked by `robots.txt`.
- **Verification Status:** **FIXED AND VERIFIED** *(Note: GitHub Pages does not expose HTTP `Content-Security-Policy` headers without custom proxy/Cloudflare, so `<meta http-equiv="Content-Security-Policy">` provides enforcement cleanly on GitHub Pages without external servers; `WEB3FORMS_ACCESS_KEY` remains a public client-side form ID per Web3Forms static architecture)*.
