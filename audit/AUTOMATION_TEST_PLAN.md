# Automation Test Plan & QA Strategy — RetroStories

**Audit Date:** 2026-12-21  
**Current Test Coverage:** `0%` automated coverage (`package.json`, `.github/workflows`, unit tests, linters, schema validators, and end-to-end tests are completely absent).

---

## 1. Zero-Cost Tooling Stack (Free Local + GitHub Actions)

All recommended QA tools are open-source and run cleanly inside GitHub's free public-repo CI minutes using Node.js (`>=20` built-in `node:test`) with zero paid SaaS dependencies:

| Verification Layer | Free Tooling | Purpose | Trigger |
|---|---|---|---|
| **HTML & Accessibility Lint** | `html-validate` + `@axe-core/playwright` | Catch invalid HTML nesting, missing dialog attributes, missing `aria-label` / focus landmarks | Every PR & `main` push |
| **JavaScript Linting** | `eslint` (flat config, browser + SW globals) | Enforce `no-unused-vars`, disallow `eval`/`document.write`, flag unsafe `window.open` without `noopener` | Every PR |
| **Dataset & Schema Validation** | Custom zero-dep Node validator (`tests/validate-stories.mjs`) | Validate all stories against schema (`id`, `title`, `author`, `content`, non-empty paragraphs, unique `id`, valid `sourceUrl`, word count bounds, zero HTML/emoji artifacts) | Every PR modifying `stories/` |
| **SW Manifest Sync Check** | Custom Node test | Assert `CORE_ASSETS` in `sw.js` matches every `.js` script in `index.html` and `stories-index.js` | Every PR |
| **Duplicate Story Detector** | Jaccard 3-shingle / normalized title+text similarity checker | Flag exact duplicates (`>=0.85` similarity) & cross-collection overlaps automatically before merge | Content PRs |
| **Unit Tests (`node:test`)** | Node built-in `node:test` + `node:assert` + `vm` sandbox | Test `story-meta.js` (`getReadingCategory`, `inferRegion`, `inferAuthorType`, `sortStories`), filter AND/OR logic, Fisher-Yates uniformity (`N=1000` chi-square sanity), corrupted `localStorage` fallback | Every PR |
| **End-to-End & Responsive QA** | **Playwright** (Chromium + Firefox + WebKit engines on GitHub Ubuntu runners) | Execute real functional flows, `320×568`–`1920×1080` overflow checks, drawer `z-index` overlap geometry checks, CLS/LCP budgets, and broken link scanning | Every PR & release |
| **Link & Build Integrity Check** | Static build check (`dist/` generation check) | Verify all relative links resolve, `sitemap.xml` includes every story ID, `404.html` renders offline | Pre-deploy CI gate |

---

## 2. Core Automated Test Cases to Implement

### 2.1 Data Integrity Suite (`tests/validate-stories.mjs`)
1. **Unique Non-Empty IDs:** Fail if `new Set(ids).size !== totalStories` or any `id` matches unsafe selector chars without whitelist `[a-z0-9-]`.
2. **Minimum Provenance Rule:** Reject new story additions to Traditions #7–#18 (or future curated sets) missing `source.bookTitle`, `source.sourceUrl` (`^https?:\/\/`), and `source.licenseStatus`.
3. **Word Count vs Category Parity:** Verify `flash` (`<150w`), `mid` (`150–450w`), `deep` (`>450w`) stay aligned and warn if multiple stories share unnatural uniform word counts (`100–101` warning threshold as detected in `nasruddin.js`).

### 2.2 Discovery & Random Engine Unit Tests (`tests/random-and-filter.test.mjs`)
1. Run `1,000` `selectRandomEligibleStory()` trials with `balancedRandom = false` across active collections — assert standard deviation prevents one tradition (`Osho`) from taking `>15%` unintended share.
2. Repeat with `balancedRandom = true` across all `18` collections — verify roughly balanced uniform distribution (`~5%` per tradition, minimum representation check across all non-empty collections).
3. Verify `(Zen OR Sufi) AND India` combined multi-select facet filtering returns only matching intersection stories and handles zero-match queries without mutating UI crashes or silently falling back to unrelated defaults.
4. Simulate `localStorage.getItem` throwing `SecurityError` (private mode) and returning `"{bad json"` (corrupted payload) — verify safe fallback with `0` uncaught exceptions.

### 2.3 Playwright E2E, Visual & A11y Regression Suite (`tests/e2e.spec.mjs`)
1. **Overlap Geometry Assertion:** On `375×812`, click `#mobile-sidebar-toggle`, compute `getBoundingClientRect()` and `document.elementFromPoint()` over the open `#sidebar` header/search box — assert `.sidebar` receives pointer hit-testing rather than `#dropdown-filters-bar` (`P1` guard against `09_mobile_375_sidebar_open.png` regression).
2. **Above-the-Fold Story Metric:** On `320×568` & `375×812`, assert `storyTitle.getBoundingClientRect().top < viewportHeight * 0.55` after Phase B collapsible mobile filter fix.
3. **Modal Focus Trap & Restoration:** Click `#open-submit-btn` -> assert `document.activeElement` moves inside `#submit-modal`, `Tab` stays inside modal, `Escape` closes modal AND returns focus to `#open-submit-btn`.
4. **CLS Threshold Guard:** Measure `PerformanceObserver` layout-shift score across initial render — fail build if `CLS > 0.10`.
5. **Axe Accessibility Gate:** Run `@axe-core/playwright` on Desktop Light, Desktop Ambient, Desktop Dark, Open Sources Overlay, and Mobile `375px` — fail on any critical/serious contrast or ARIA violations.

---

## 3. Repeatable CI Pipeline Workflow (`.github/workflows/ci-pages.yml`)
1. Checkout repo -> Setup Node 20.
2. `npm ci` (devDependencies only — zero runtime impact on deployed static site!).
3. Run static lint + story schema validator + `node:test` suite (`~5 seconds`).
4. Build static `dist/` bundle (excluding `scrape_all.py` and `tests/`, generating `sitemap.xml` & pre-rendered `/stories/<id>/index.html`).
5. Serve `dist/` locally on ephemeral port and run Playwright Chromium + Firefox + WebKit smoke/A11y/viewport tests.
6. Upload artifact and deploy to GitHub Pages (`actions/deploy-pages`) **only on `main` when all checks pass**.
