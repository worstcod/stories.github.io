# Regression Test Report — RetroStories

**Test Date:** 2026-12-21  
**Branch Tested:** `fix/production-optimization`  
**Execution Environment:** Node.js `v24.15.0` (`node:test`) + Headless Microsoft Edge Chromium on Windows (`127.0.0.1` ephemeral HTTP server serving `/stories.github.io/`).

---

## 1. Automated Test Suite Results (`npm test` + `npm run test:e2e`)

### Unit, Data Schema, Rights & SEO Verification (`npm test` — `15 / 15` Passed, `170.5 ms`)

| Suite File | Cases Run | Passed | Failed | Scope Covered |
|---|---:|---:|---:|---|
| `tests/validate-stories.test.mjs` | `4` | `4` | `0` | Unique IDs (`1,055`), categories (`flash`/`mid`/`deep`), `600` curated `source` fields & URLs, 1:1 `manifest` + `18` JSON shard parity, `1,055` `rights-review.json` completeness |
| `tests/logic-unit.test.mjs` | `7` | `7` | `0` | `clampFontScale` (`0.75`–`1.45`), corrupted/legacy `localStorage` fallback parsers, `cssEscapeSafe`, `getWordLengthCategory`, daily date hash determinism, Fisher-Yates uniformity (`N=800`), `story-meta.js` normalization |
| `tests/seo-and-sw.test.mjs` | `4` | `4` | `0` | `sitemap.xml` (`1,074` files verified on disk), `robots.txt`/`404.html`/`.nojekyll`, generated static HTML canonical/CSS/`ShortStory` JSON-LD, `sw.js` `CORE_ASSETS` & `COLLECTION_DATA_ASSETS` file existence |

### End-to-End Live Browser Suite (`npm run test:e2e` — Edge Chromium, `5.19 s`)

| Flow Tested (Section 19 Checklist) | Result | Observed Evidence |
|---|---|---|
| Initial homepage boot, console errors & CSP check | **PASS** | `0` JS runtime errors, `0` CSP security violations |
| `[ A+ ]` / `[ A- ]` Font Size Scaling & persistence | **PASS** | Scaled `--reading-font-scale` `1 -> 1.1` & back cleanly |
| Bookmarks CRUD, counter pill, filter & empty state | **PASS** | Added/verified `BOOKMARKS (1)`, empty message `"No bookmarked stories yet..."`, restored bookmark |
| Browser History (`pushState` & `popstate`) Back/Forward | **PASS** | Navigated `idA -> Next (idB) -> history.back() === idA -> history.forward() === idB` |
| Search lazy hydration & filter engine | **PASS** | Full-text body search (`"butterfly"`) hydrated collections & matched results |
| Visual Reading Progress Bar scroll tracking | **PASS** | Mid-scroll updated `#reading-progress-bar` width `> 10%` smoothly |
| Multi-Tab Cross-Tab Sync (`storage` event) | **PASS** | Tab 2 wrote `retro_theme = "ambient"` -> Tab 1 updated `state.theme` live without reload |
| Accessible Modal Dialogs & Lazy Sources Citations | **PASS** | Expanding Jataka `<details>` mounted `50` items lazily; `[ CLOSE (ESC) ]` restored focus to trigger |
| Mobile Collapsible Filters & Z-Index Drawer Hit Test | **PASS** | `375×812`: folded story title `y = 221px` (`< 320px`), `elementFromPoint` hit inside open `#sidebar` |
| Static Pre-Rendered SEO Collection & Story Pages | **PASS** | Loaded `/stories/jataka/` (`50` links) -> child static story page canonical + body + `[ THEME ]` button |

---

## 2. 8-Viewport Visual & Responsive Regression Verification (`bench_local.js`)

Before-and-after comparison screenshots inspected under `audit/screenshots/baseline/` and `audit/screenshots/after/`:

| Viewport | Overflow | Open Drawer Layering (`elementFromPoint`) | Baseline Story `Y` -> Post-Fix Story `Y` | Visual Regression Inspection Result |
|---|---:|---|---|---|
| `320×568` | `0` | Pass (`H2` in `#sidebar`) | `754px` -> **`251px`** | `after_10_mobile_320.png`: No footer overlap, crisp e-ink prose at top fold |
| `375×812` | `0` | Pass (`H2` in `#sidebar`) | `691px` -> **`221px`** | `after_08_mobile_375.png`, `after_09_mobile_375_sidebar_open.png`: Clean drawer & clean prose |
| `390×844` | `0` | Pass (`H2` in `#sidebar`) | `661px` -> **`221px`** | Verified geometry |
| `430×932` | `0` | Fixed (`dropdown-trigger` -> **`H2`**) | `587px` -> **`191px`** | Verified geometry |
| `768×1024` | `0` | Pass (`H2` in `#sidebar`) | `413px` -> **`191px`** | `after_11_tablet_768.png`: Clean full-width story layout |
| `1024×768` | `0` | Desktop sidebar split | `424px` -> `424px` | Verified geometry |
| `1366×768` | `0` | Desktop sidebar split | `392px` -> `392px` | `after_01`/`02`/`03`/`06`: Identical monochrome aesthetic across all 3 themes & sticky Sources |
| `1920×1080` | `0` | Desktop sidebar split | `392px` -> `392px` | `after_12_desktop_1920.png`: Balanced wide layout (`60ch` centered reader + `280px` sidebar) |

---

## 3. Untested Items Explicitly Disclosed
- **Uninstalled Desktop/Mobile Browsers:** Firefox, standalone Google Chrome, macOS Safari, real Android Chrome, and real iOS Safari were unavailable on Windows and remain untested locally.
- **PWA Live Offline Cycle & Background Sync:** `sw.js` syntax and asset paths are `100%` tested via `seo-and-sw.test.mjs`, whereas live Chrome/Edge offline Airplane-mode Service Worker interception after deploy requires manual verification on HTTPS `https://worstcod.github.io/stories.github.io/`.
- **Live Web3Forms Submission POST:** Intentionally skipped hitting external API during automated tests to avoid spamming the owner inbox.
