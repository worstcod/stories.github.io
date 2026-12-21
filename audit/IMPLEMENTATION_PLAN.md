# Future Phased Implementation Plan — RetroStories

**Execution Rule:** RetroStories must evolve **incrementally without interrupting its free GitHub Pages hosting or losing its calm monochrome e-ink soul**. Do not execute edits during this initial audit; follow Phases A through F sequentially once approved.

---

## Phase A — Foundation & Stability (`P1` Urgent Fixes)
1. **Security & Repo Hygiene (`P2-01`):**
   - Update `app.js:1689` to `window.open(githubUrl, "_blank", "noopener,noreferrer")`.
   - Move `scrape_all.py` out of public web root (`tools/scrape_all.py`) and exclude `tools/` from deployed Pages build.
   - Add `.nojekyll` and monochrome `404.html`, plus a strict `<meta http-equiv="Content-Security-Policy">` header and Web3Forms anti-bot `botcheck` honeypot field.
2. **Dataset Validation & Legacy Copyright Triage (`P1-08`):**
   - Stand up zero-dependency Node schema validator checking unique IDs, required provenance fields, and duplicate similarity across `1,055` entries.
   - Clean formatting defects (`osho-scraped-you-have-stolen-my-heart` emoji, `begger` typo alias) and resolve copyright clearance / organic authentic curation for the `455` legacy records (`osho.js`, `sadhguru.js`, `jk.js`, `zen.js`, `aesop.js`, `nasruddin.js`).
3. **Browser History & Multi-Tab Reliability (`P2-03`, `P2-04` slice):**
   - Switch interactive story navigation from `replaceState` to `pushState` paired with a `popstate` handler so Browser Back returns to the prior story cleanly.
   - Add `window.addEventListener("storage", ...)` synchronization to prevent concurrent tabs from overwriting `retro_reading_history_v2`.

---

## Phase B — Design & Accessibility Refinement (Preserving E-Ink Soul)
1. **Fix Mobile `z-index` Drawer Overlap (`P1-01`):** Elevate `.sidebar.mobile-open` (`z-index: 900`) and backdrop cleanly above `#dropdown-filters-bar` (`z-index: 40`).
2. **Reclaim Mobile Above-the-Fold Reading Space (`P1-03`):** Below `768px`, tuck the 4-group grid, length filters, and 6 dropdowns inside a clean monochrome collapsible `[ + FILTERS ]` drawer toggle so the opening story headline & prose load cleanly above the fold at `320px` and `375px`.
3. **Refine Overlays, Modals & Toasts (`P1-04`, `P1-05`, `P1-06`, `P2-07`):**
   - Add sticky top bar with `[ CLOSE (ESC) ]` in `#sources-overlay`, lock underlying `body` scroll, and wrap long `.source-link` lines cleanly.
   - Replace `11×20px` `.modal-close` `X` with `[ X ]` (`>= 44×36px` box); boost `.story-tag-pill` vertical hit box (`>= 26px`); boost `.sidebar-read-time` opacity (`>= 0.78`) to clear WCAG AA `>= 4.5:1` across Light Paper and Yellow Ambient themes.
   - Implement genuine ARIA dialog focus management (`inert` / `aria-hidden` toggling on inactive modals, initial focus inside modal, `Tab` focus trap, focus restoration on close) + skip link + `<nav>` landmarks + `role="status"` toast positioned cleanly in bottom-left/top-right corner out of prose flow.
   - Convert clickable `<li class="accordion-story-link">` rows to semantic `<button>` / `<a href="?story=...">` elements.

---

## Phase C — Reader Functionality Upgrades
1. **Font Scale Controls (`P2-02`):** Add subtle monochrome `[ A- ] [ A+ ]` buttons next to `[ FONT: ... ]` persisted via `retro_font_scale`.
2. **Minimal Scroll Progress Bar (`P2-02`):** Add `2px` pure-ink hairline progress bar inside top of `#reading-pane` matching existing `60%` read-completion tracking threshold.
3. **Bookmarks / Saved Collection (`P2-04`):** Add `[ SAVE ]` toggle next to `[ MARK AS READ ]` and matching `SAVED` discovery pill persisted safely in `localStorage`.
4. **Calibrated Touch Swipes (`P3-01`):** Tighten horizontal swipe deadzone (`|diffX| > 80` and `|diffX| > 1.6 * |diffY|`) to prevent diagonal thumb scrolling from changing stories unexpectedly.

---

## Phase D — Performance & Technical SEO
1. **Fix `CLS 1.1558` -> `< 0.05` (`P1-02`):** Lock `.main-layout` flex viewport cleanly (`height: calc(...)` scrolling `#reading-pane` internally rather than expanding page height & pushing footer), pre-reserve `#dropdown-filters-bar` height in static HTML, and self-host OFL WOFF2 fonts (`P3-03`) with `font-display: swap`.
2. **Two-Tier Static Data Loading & Lazy DOM Mounting (`P1-09`):**
   - Split story payloads into lightweight index manifest + lazy per-collection `.json` chunks loaded on demand and precached asynchronously by `sw.js`.
   - Render sidebar accordion `<li>` rows and `#sources-overlay` per-story `<ol>` entries lazily when expanded (`< 1,200` initial DOM nodes instead of `6,697+`).
3. **Static Story Pre-Rendering for Search Engines (`P1-07`):**
   - Write a small zero-runtime static site generator (`scripts/build-static.mjs`) run during GitHub Actions deploy to emit clean HTML landing pages at `dist/stories/<id>/index.html` (complete with `canonical`, `<meta description>`, `og:image`, `ShortStory` JSON-LD, semantic `<article>`, internal prev/next links, and SPA progressive enhancement), alongside `sitemap.xml` and `robots.txt` anchored to `https://worstcod.github.io/stories.github.io/`.

---

## Phase E — Maintainability & Automated CI Pipeline
1. **Modularize `app.js` (`P2-06`):** Split `2,080` lines cleanly into cohesive ES modules (or clean bundled modules if preserving zero-build debug parity): `storage.js`, `filters.js`, `random.js`, `reader.js`, `modals.js`, `notifications.js`, `sw-register.js`.
2. **Establish `package.json` (Dev-Only) & GitHub Actions (`.github/workflows/ci-pages.yml`):**
   - Automate `eslint`, `html-validate`, schema/duplicate checks, `node:test`, auto-synced `sw.js` precache manifest generation, Playwright E2E + Axe A11y + CLS telemetry tests, and static Pages artifact publishing (`actions/deploy-pages`) pinned cleanly by action commit SHA.
3. **Add `CONTRIBUTING.md` & Story PR Template:** Document the strict copyright-clearance, 10-field `source` metadata, word-count, and duplicate checks required before merging new tales.

---

## Phase F — Final Multi-Browser Verification & Release Gate
1. Execute full automated Playwright test suite across Chromium, Firefox, and WebKit at all `8` target viewports (`320`–`1920px`) plus `200%` zoom.
2. Perform manual cross-device QA on real iOS Safari and Android Chrome devices (untested during initial audit) verifying bottom drawer `100dvh`, touch comfort, PWA installability, and light/ambient/dark rendering.
3. Capture post-fix before/after comparison screenshots mapped `C1`–`C5` against `audit/screenshots/` baseline, verify `CLS < 0.05`, `0` Axe serious/critical issues, and valid Google Search Console `sitemap.xml` before publishing live to GitHub Pages.
