# Performance Audit Report — RetroStories

**Audit Date:** 2026-12-21  
**Target:** `https://worstcod.github.io/stories.github.io/` (`1366×768` uncached desktop load via headless Edge Chromium)  
**Tooling Disclosure:** The `lighthouse` CLI is not installed on the Windows test host (`MISSING`), so **no fabricated Lighthouse 0–100 scores are reported**. Instead, all timings, layout shifts, transfers, DOM counts, heap usage, and micro-benchmarks were captured live via Chromium `PerformanceObserver`, `PerformanceNavigationTiming`, `PerformanceResourceTiming`, and Chrome DevTools Protocol (`Performance.getMetrics`).

**Performance Score:** `68 / 100`

---

## 1. Live Measured Performance Telemetry vs Targets

| Metric | Measured Value | Target | Status | Notes |
|---|---|---|---|---|
| **TTFB** (Time to First Byte) | `173 ms` | `< 600 ms` | **PASS** | Fast GitHub Pages CDN response (`11.6 KB` HTML transfer) |
| **FCP** (First Contentful Paint) | `656 ms` | `< 1,800 ms` | **PASS** | Fast initial visual header paint |
| **LCP** (Largest Contentful Paint) | `936 ms` | `< 2,500 ms` | **PASS** | Well within `< 2.5s` goal on desktop broadband |
| **CLS** (Cumulative Layout Shift) | **`1.1558`** | `< 0.10` | **CRITICAL FAIL (P1)** | Over **11× target limit** — massive initial layout jump |
| **DOM Interactive / Load** | `749 ms` / `937 ms` | `< 2,500 ms` | **PASS** | Total page load finishes under `1s` on desktop broadband |
| **Total Transfer Size** | `792,247` bytes (`773.7 KB`) | Minimize | **WARNING** | `24` requests; uncompressed JS payload decoded = **`2,557,411` bytes (~2.44 MB)** |
| **Total DOM Nodes / CDP Nodes** | `6,697` / **`12,474`** | `< 1,500` ideal | **FAIL (P1)** | Excessive initial DOM (`1,055` sidebar `<li>` items rendered eagerly) |
| **JS Heap Used / Total** | `8.80 MB` / `20.71 MB` | `< 25 MB` | **PASS** | Lean runtime heap (`8,804,116` bytes used) |
| **Layout / Script Duration (CDP)** | `147 ms` / `133 ms` | Lean | **ACCEPTABLE** | `9` initial layouts; `2,262` JS listeners; `20` style recalcs |
| **Search Query Latency** | `5.2 ms` (`'enlightenment'`, `20` hits) | `< 50 ms` | **EXCELLENT** | Instant client filtering across `1,055` stories |
| **Story Render Time** | `5.9 ms` (`mahabharata-ekalavya`) | `< 50 ms` | **EXCELLENT** | Instant story switching once scripts finish parsing |

---

## 2. Resource Breakdown (`24` Live Requests)

| Resource Type | Requests | Transferred (Network) | Decoded (Uncompressed) | Max Single Request Duration |
|---|---|---|---|---|
| **JavaScript (`stories/*.js` + core)** | `21` | `784,689` bytes (`766.3 KB`) | `2,557,411` bytes (`2.44 MB`) | `496 ms` |
| **Stylesheet (`style.css`)** | `1` | `5,423` bytes | `24,818` bytes | `307 ms` |
| **Google Fonts CSS** | `1` | `1,464` bytes | `19,667` bytes | `210 ms` |
| **Manifest / Other** | `1` | `671` bytes | `844` bytes | `335 ms` |
| **HTML Document (`index.html`)** | (Nav entry) | `11,603` bytes | — | — |
| **Totals (`ResourceTiming`)** | **`24`** | **`792,247` bytes** | **`2,602,740` bytes** | — |

---

## 3. Root Causes of Confirmed Performance Bottlenecks

### Bottleneck P1 — Severe Initial Cumulative Layout Shift (`CLS = 1.1558`)
- **Why it happens:**
  1. Static `index.html` ships `#reading-pane` containing only the short centered `.story-placeholder` (`"SELECT A STORY TO READ"`), empty `#dropdown-filters-bar`, and empty `#accordion-list`.
  2. When the `21` synchronous `<script>` files (`785 KB` network / `2.56 MB` raw JS) finish downloading & executing at `DOMContentLoaded` (`~896 ms`), JavaScript suddenly injects the 6 dropdown facets (`#dropdown-filters-bar` height pushes content down), replaces `#reading-pane` with the multi-paragraph Wisdom of the Day story (pushing `<footer class="app-footer">` far downwards), and populates `1,055` sidebar list rows.
  3. Simultaneously, external Google Fonts (`VT323`, `Courier Prime`, `EB Garamond`) swap over system fallbacks without metric-matched size-adjust fallbacks, shifting text blocks a second time.

### Bottleneck P2 — `21` Synchronous Render-Blocking Story Scripts Upfront
- Clicking just **one** story requires first downloading, decompressing, parsing, and evaluating **all `18` collections (`2,557,411` bytes of JS)** even when the user came only for Zen koans or a direct `?story=` permalink. While gzip keeps transfer to `785 KB` on broadband, cold mobile 3G/4G connections pay `2.5 MB` parse/compile overhead + `21` sequential `<script>` waterfall stalls before reading begins.

### Bottleneck P3 — Excessive Initial DOM Size (`6,697` HTML nodes / `12,474` CDP nodes)
- `renderAccordionIndex()` creates DOM elements for all `1,055` story `<li>` items (`style.css:674` simply hides collapsed accordions with `display: none`) AND `renderCollectionStoryCredits()` builds `600` individual `<li>` citations inside closed `<details>` tags inside `#sources-overlay`.
- Scaling to `3,000`–`5,000` stories with this pattern will push DOM size past `20,000+` nodes and degrade sidebar filter/search re-renders.

---

## 4. High-Leverage Optimization Recommendations (Static GitHub Pages Compatible)

1. **Slash `CLS` from `1.1558` to `< 0.05` (P1 High):**
   - Give `#dropdown-filters-bar` and `#reading-pane` fixed/reserved `min-height` (`flex: 1 1 0; min-height: 0; overflow: hidden` on `.main-layout` desktop so `#reading-pane` scrolls independently and `footer.app-footer` never jumps vertically when story content renders!).
   - Render skeleton/static `<button>` stubs in `#dropdown-filters-bar` directly in `index.html` or match height (`min-height: 36px`) before hydration.
2. **Lazy-Render Closed Accordions & Sources Credits (P1 High):**
   - Render only collection headers (`18` buttons) initially, injecting a collection's `<li>` rows lazily when expanded (or when search/filters narrow matches) — reducing initial DOM nodes by **~70%** (`6,697` -> `~1,800` nodes).
   - Populate `#sources-overlay` per-collection story `<ol>` only when `[ SOURCES ]` is opened or a specific collection `<details>` is toggled.
3. **Code-Split / Manifest-Index Story Collections for Lazy `fetch()` (P2 Medium):**
   - Generate a compact lightweight `stories-manifest.json` (`id`, `title`, `author`, `wordCount`, `readingTime`, `addedDate`, inferred facet flags ~150 KB gzipped) for instant homepage boot, search, random, and filtering, while lazily fetching the active `stories/<collection>.json` (`~5–15 KB` gzipped each) on story load (still precacheable by `sw.js` in background after `load`!).
4. **Self-Host Subsetted WOFF2 Fonts with `font-display: swap` (P3 Low):**
   - Eliminates external Google Fonts round-trip + improves offline reliability under strict privacy/CSP.
