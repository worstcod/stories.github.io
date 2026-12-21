# Master Professional Project Audit — RetroStories

**Audit Date:** 2026-12-21  
**Project Name:** RetroStories (`https://worstcod.github.io/stories.github.io/`)  
**GitHub Repository:** `https://github.com/worstcod/stories.github.io/` (Commit `9255afd`)  
**Audit Nature:** Strictly read-only inspection, live browser telemetry, visual UI review, and engineering evaluation (zero project files altered).

---

## 1. Executive Summary & Honest Overall Score

RetroStories is a genuinely distinctive, calm monochrome e-ink short-story archive containing **`1,055` stories (`308,808` words)** across **`18` traditions**, delivered for free via GitHub Pages as an installable offline PWA. Its core visual atmosphere (`VT323` display headings, `EB Garamond` `60ch` serif prose, `Light Paper`/`Yellow Ambient`/`Dark Contrast` themes), careful recent fixes to randomized story discovery (`Wisdom of the Day`, unbiased Fisher-Yates & balanced selection), and thorough provenance documentation across the `600` newly curated public-domain stories represent substantial strengths.

At the same time, production-grade testing reveals **important structural, performance, SEO, accessibility, mobile UI, and legacy-content gaps** that prevent RetroStories from reaching production maturity: a severe **`CLS 1.1558`** layout jump, a **`z-index` collision on mobile** where the filter bar cuts through the open sidebar drawer, mobile chrome pushing short stories completely off the initial `320px` fold (`storyStartY = 754px`), **zero crawlable story HTML pages** (`?story=<id>` SPA opacity, missing `sitemap.xml`/`robots.txt`), missing modal focus management & sub-`24px` touch controls, zero automated tests/CI, and unresolved copyright/synthetic-copy debt across `455` legacy stories (`Osho`, `Zen`, `Sadhguru`, `J. Krishnamurti`, `Aesop`, `150` uniform-length `100–101` word `Mulla Nasruddin` entries).

### Overall Weighted Readiness Score: **`69 / 100`**

| Audit Pillar | Score (/100) | Summary Evidence |
|---|---:|---|
| **1. Free-Hosting Compatibility** | **95** | 100% static relative-path execution, PWA offline SW, $0 backend cost (`< 0.3%` of GitHub Pages `1 GB` cap); only minor polish (`404.html`, `.nojekyll`, `scrape_all.py` cleanup) |
| **2. Design Quality** | **82** | Crisp authentic 1-bit/e-ink aesthetic, `60ch` line width, 3 high-contrast reading themes (`14.03–16.42:1`), clean fullscreen & print CSS; minor toast/modal/scroll polish needed |
| **3. Functionality** | **79** | Working search (`5.2 ms`), AND/OR multi-select filters, word-count buckets, balanced random & unread tracking; lacks bookmarks, `A-/A+` scale, `pushState` Back history, multi-tab sync |
| **4. Security & Privacy** | **74** | Zero XSS/eval defects (`escapeHtml` + URL regex checks), zero tracking cookies; flagged for missing `noopener,noreferrer` on `app.js:1689`, missing CSP header, public root `scrape_all.py` |
| **5. Content Quality** | **74** | `600` new stories have clean 10-field provenance & verified git `addedDate`; `455` legacy entries lack metadata, rely on unverified blog transcriptions, and include `150` templated 100–101w Nasruddin items |
| **6. Architecture** | **72** | Dependency-free static PWA + cleanly isolated `story-meta.js` + `sw.js`; held back by monolithic `2,080`-line `app.js`, global-script waterfall, and tight multi-file manual registration |
| **7. UI / UX** | **69** | Calm desktop reading flow; hurt by P1 mobile `.dropdown-filters-bar` (`z-index: 40`) overlapping open drawer (`z-index: 15`), `storyStartY=754px` (`320px`), and missing top `[ CLOSE ]` in `#sources-overlay` |
| **8. Code Quality** | **68** | Good `safeStorage*` error handling and sanitization; held back by long `app.js`, inline styles in `index.html`, string `innerHTML` blocks, and unescaped `querySelector` ID interpolation |
| **9. Performance** | **68** | Fast desktop FCP (`656 ms`), LCP (`936 ms`), TTFB (`173 ms`), search (`5.2 ms`); critically pulled down by **`CLS 1.1558`**, `21` blocking JS scripts (`2.56 MB` decoded), and `6,697` eager DOM nodes |
| **10. Accessibility** | **62** | Strong primary text contrast + `prefers-reduced-motion` + `200%` zoom reflow; fails WCAG AA for modal focus traps, `11×20px` close `X` / `20px` pills, `.sidebar-read-time` (`4.17:1` ambient), missing skip-link/`<nav>` |
| **11. Scalability** | **61** | Fast at `1,055` entries; upfront `<script>` bundle & eager `1,055`-row sidebar/`600`-row Sources DOM hit serious CPU/DOM walls above `5,000` entries |
| **12. Maintainability** | **58** | Clear readable JS/CSS conventions; zero `package.json`, zero unit/E2E tests, zero schema validators, zero CI checks, manual `sw.js` precache sync |
| **13. SEO** | **38** | Basic `<title>`/`og:title`/`og:description` only; **critical gap**: all `1,055` stories invisible behind `?story=` JS routing, missing `sitemap.xml`, `robots.txt`, canonicals, `JSON-LD`, `og:image`, and `404.html` |
| **Composite Mean (`900 / 13`)** | **69** | Solid visual identity & core reader MVP requiring foundation engineering (CLS, mobile drawer z-index, A11y, SEO static generation, CI tests) before large-scale expansion |

---

## 2. Top Confirmed Defects vs Potential Risks vs Untested Areas

### Confirmed Defects (Directly Observed)
1. **CLS `1.1558`** (`11×` over `0.10` budget) from synchronous JS hydration & font swap shifting reader/footer on load.
2. **Mobile Drawer Z-Index Overlap** (`style.css:209` `z-index: 40` vs `style.css:980` `z-index: 15`) visible in [`09_mobile_375_sidebar_open.png`](screenshots/09_mobile_375_sidebar_open.png).
3. **Mobile Above-the-Fold Chrome Crush** pushing story titles to `y = 754px` (`320×568`) and `691px` (`375×812`).
4. **Sources Directory UX Defects:** Dual scrollbars + `[ CLOSE ]` buried below `600` attribution items ([`06_desktop_sources_overlay.png`](screenshots/06_desktop_sources_overlay.png)).
5. **Accessibility Failures:** Missing dialog focus traps & `aria-hidden`/`inert` when closed; `.modal-close` (`11×20px`) & `.story-tag-pill` (`20px`) under `24×24px`; `.sidebar-read-time` at `4.46:1` light / `4.17:1` ambient; missing `<nav>` & skip link; clickable `<li>` accordion rows instead of `<button>`/`<a>`.
6. **Zero Search Engine Indexability for `1,055` Stories:** Client-only `?story=<id>` routing + no `sitemap.xml` / `robots.txt` / canonicals / `404.html`.
7. **Security Hardening Gaps:** `window.open(..., "_blank")` missing `"noopener,noreferrer"` (`app.js:1689`); missing CSP; `scrape_all.py` exposed at web root.
8. **Legacy Content & Attribution Debt:** `455` legacy stories (`Osho`, `Sadhguru`, `JK`, `Zen`, `Aesop`, `Nasruddin`) lack per-story `source` records/`addedDate`, mix in contemporary copyrighted authors, and contain `150` uniform `100–101` word Nasruddin entries, `1` title emoji (`💓`), and `1` spelling typo (`begger`).
9. **Reader Navigation Gaps:** `replaceState` stops Browser Back button from returning between read stories; missing font scale (`A-/A+`), bookmarks, visual reading progress bar, and multi-tab `localStorage` sync.

### Potential Risks
- Adding `1,000+` more stories cleanly into the current monolithic `21`-script `<script>` pipeline will push cold mobile load times past `3–4s` and trigger severe DOM lag inside the accordion list.
- Updating `index.html` or adding stories without updating `sw.js`'s hardcoded `CORE_ASSETS` & cache tag risks stale offline caches.

### Explicitly Documented Untested Tools & Environments
- **Browsers NOT installed/tested locally:** Mozilla Firefox, Google Chrome standalone, macOS Safari, real Android Chrome, real iOS Safari (all live checks executed cleanly in Microsoft Edge Chromium on Windows).
- **Tools NOT installed locally:** Official `lighthouse` CLI (`MISSING` — real Chromium `PerformanceObserver`, `NavigationTiming`, `ResourceTiming`, and CDP metrics measured instead without fabricating Lighthouse scores).
- **External Side Effects Untested:** Real live email delivery through third-party Web3Forms API (avoided sending spam to owner inbox during read-only audit; form DOM validation and JS dispatch branch audited statically).

---

## 3. Suite of Audit Deliverables (`audit/`)

- [REPOSITORY_ARCHITECTURE_REPORT.md](file:///D:/project/audit/REPOSITORY_ARCHITECTURE_REPORT.md)
- [DESIGN_SYSTEM.md](file:///D:/project/audit/DESIGN_SYSTEM.md)
- [DESIGN_AUDIT.md](file:///D:/project/audit/DESIGN_AUDIT.md)
- [DESIGN_IMPROVEMENT_PLAN.md](file:///D:/project/audit/DESIGN_IMPROVEMENT_PLAN.md)
- [FUNCTIONAL_TEST_REPORT.md](file:///D:/project/audit/FUNCTIONAL_TEST_REPORT.md)
- [RESPONSIVE_TEST_REPORT.md](file:///D:/project/audit/RESPONSIVE_TEST_REPORT.md)
- [ACCESSIBILITY_REPORT.md](file:///D:/project/audit/ACCESSIBILITY_REPORT.md)
- [SECURITY_PRIVACY_REPORT.md](file:///D:/project/audit/SECURITY_PRIVACY_REPORT.md)
- [PERFORMANCE_REPORT.md](file:///D:/project/audit/PERFORMANCE_REPORT.md)
- [SEO_AUDIT_REPORT.md](file:///D:/project/audit/SEO_AUDIT_REPORT.md)
- [CONTENT_QUALITY_REPORT.md](file:///D:/project/audit/CONTENT_QUALITY_REPORT.md)
- [GITHUB_PAGES_COMPATIBILITY_REPORT.md](file:///D:/project/audit/GITHUB_PAGES_COMPATIBILITY_REPORT.md)
- [AUTOMATION_TEST_PLAN.md](file:///D:/project/audit/AUTOMATION_TEST_PLAN.md)
- [SCALABILITY_REPORT.md](file:///D:/project/audit/SCALABILITY_REPORT.md)
- [IMPROVEMENT_ROADMAP.md](file:///D:/project/audit/IMPROVEMENT_ROADMAP.md)
- [IMPLEMENTATION_PLAN.md](file:///D:/project/audit/IMPLEMENTATION_PLAN.md)
