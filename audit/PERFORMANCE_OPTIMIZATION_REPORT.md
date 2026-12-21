# Performance Optimization Report — RetroStories

**Measurement Scope:** Apples-to-apples local HTTP static server benchmark in headless Microsoft Edge Chromium (`1366×768` uncached cold load) before and after Phases A–D, alongside live GitHub Pages baseline (`CLS 1.1558`, `domNodes 6,697`).  
**Tooling Disclosure:** `lighthouse` CLI is not installed on the Windows host (`MISSING`), so Chromium `PerformanceObserver`, `PerformanceNavigationTiming`, `PerformanceResourceTiming`, and CDP `Performance.getMetrics` were captured directly without fabricating Lighthouse scores.

---

## 1. Before vs. After Verified Telemetry

| Metric | Live GH Pages Baseline | Local HTTP Baseline (`9255afd`) | Post-Optimization Local (`fix/production-optimization`) | Improvement | Status |
|---|---:|---:|---:|---:|---|
| **CLS** (`Cumulative Layout Shift`) | `1.1558` | `1.1558` | **`0.0012`** | **-99.9%** (`< 0.10` goal met) | **FIXED AND VERIFIED** |
| **FCP** (`First Contentful Paint`) | `656 ms` | `292 ms` | **`116 ms`** | **-60.3%** (local) | **FIXED AND VERIFIED** |
| **LCP** (`Largest Contentful Paint`) | `936 ms` | `616 ms` | **`204 ms`** | **-66.9%** (local) | **FIXED AND VERIFIED** |
| **DOMContentLoaded / Load** | `896 ms / 937 ms` | `573 ms / 641 ms` | **`156 ms / 167 ms`** | **-72.8% / -73.9%** | **FIXED AND VERIFIED** |
| **Initial JS Requests** | `21` | `21` | **`10`** | **-52.4%** | **FIXED AND VERIFIED** |
| **JS Decoded Payload (Boot)** | `2,557,411 B` | `2,557,411 B` | **`777,423 B`** | **-69.6%** (`-1.78 MB`) | **FIXED AND VERIFIED** |
| **Initial HTML DOM Nodes** | `6,697` | `6,696` | **`905`** | **-86.5%** | **FIXED AND VERIFIED** |
| **Initial Sidebar `<li>` Buttons** | `1,055` | `1,055` | **`50`** | **-95.3%** | **FIXED AND VERIFIED** |
| **CDP Nodes / Listeners / Heap** | `12,474 / 2,262 / 8.40 MB` | `13,459 / 2,246 / 11.05 MB` | **`3,207 / 196 / 2.32 MB`** | **-76% / -91% / -79%** | **FIXED AND VERIFIED** |

---

## 2. Implemented Optimizations & Technical Details

### 2.1 Layout Shift Elimination (`CLS 1.1558` → `0.0012`)
- **Root Causes:** Missing height reservation on `#dropdown-filters-bar`, unpinned desktop `body` height causing footer displacement upon story injection, asynchronous Google Font swapping, and post-fetch sidebar expansion.
- **Solution:** Pre-seeded static dropdown controls inside `#dropdown-filters-bar`, locked desktop `height: 100dvh; overflow: hidden` (internal flex panel scrolling), expanded the initially loaded tradition in `state.expandedAuthors` prior to first render, self-hosted local WOFF2 fonts with `<link rel="preload">` and `font-display: fallback`, and kept mobile `.reading-panel` `min-height: calc(100dvh - 140px)`.

### 2.2 Splitting `2.45 MB` Story Arrays into Lightweight Manifest + Lazy JSON Chunks
- **Files Changed:** Created `scripts/build-collections.cjs`, `data/stories-manifest.js` (`~409 KB` raw metadata/tags/excerpts covering all `1,055` stories — zero prose loaded upfront except active story's collection shard), `data/collections/*.json` (`18` collection files), and `js/loader.js` (`loadCollectionChunk`, `ensureStoryContentLoaded`, `ensureAllCollectionsLoadedForSearch`), updating `index.html` and `story-meta.js`.
- **Fallback Safety:** When opened locally via `file://` without an HTTP server, `js/loader.js` avoids CORS by dynamically appending `stories/<file>.js` and resolving globals cleanly without `eval()`.

### 2.3 Lazy DOM Mounting (Sidebar Accordions & Sources Overlay)
- **Root Cause:** Building `1,055` closed sidebar rows + `600` closed `<ol>` Sources rows upfront bloated initial DOM to `6,696` HTML nodes (`13,459` CDP nodes) and `2,246` listeners.
- **Solution:** `mountAuthorStoryList()` (`app.js`) builds `DocumentFragment` items only for currently expanded collections; `renderSingleCollectionCreditList()` (`js/modals.js`) fetches & populates each collection's citation `<ol>` only when `<details>` is opened. DOM size fell **86.5%** (`6,696` → `905`).

### 2.4 Service Worker PWA Update (`sw.js` `v6`)
- **Solution:** `retrostories-pwa-v6` caches core shell + self-hosted WOFF2 fonts + `data/stories-manifest.js` immediately during `install` (`CORE_ASSETS`), then warms all `18` `data/collections/*.json` files asynchronously (`COLLECTION_DATA_ASSETS`) so full offline search & reading across all `1,055` stories remain intact without slowing initial render.

---

## 3. Remaining Limitations & Scaling Outlook
- Because full-text body search (`state.searchQuery.length > 1`) triggers concurrent hydration of unloaded JSON collections (`~1.8 MB` total text cached cleanly in RAM afterward), mobile users on ultra-slow connections see a brief sub-second delay on their *first* multi-character body keyword search (subsequent searches stay `<10 ms`). If RetroStories scales past `5,000+` entries (`~12+ MB`), prebuilding a static inverted trigram index JSON in CI would avoid fetching all bodies for full-text search.
