# Repository & Architecture Report — RetroStories

**Audit Date:** 2026-12-21  
**Baseline Git Commit:** `9255afd` (`2026-12-21T18:34:24+05:30`)  
**Audited Live Target:** `https://worstcod.github.io/stories.github.io/`  
**Repository:** `https://github.com/worstcod/stories.github.io/`

---

## 1. Executive Summary

RetroStories is a **zero-dependency, static HTML/CSS/Vanilla JS Progressive Web Application (PWA)** hosted on GitHub Pages. It bundles **1,055 short stories** (`308,808` words) across **18 traditions** (`18` global-scope JavaScript data files totaling `2,451,499` bytes) alongside `187,277` bytes of core application assets and `40,445` bytes of a development-time scraping script (`scrape_all.py`) sitting in the repository root.

The architecture is **well suited for free GitHub Pages hosting** because it requires no build server, runtime backend, or database. However, its synchronous global `<script>` loading pipeline, monolithic `app.js` (`2,080` lines, `65` functions), missing CI/test tooling, and purely client-side `?story=<id>` routing create measurable performance (`CLS 1.1558`), SEO, accessibility, and long-term scaling constraints.

**Architecture Score:** `72 / 100` | **Maintainability Score:** `58 / 100`

---

## 2. Complete Directory Structure

Observed repository size across `32` tracked files: **`2,679,221` bytes (~2.55 MB)**.

```text
stories.github.io/ (D:\project)
├── .gitignore                 (64 bytes, 7 lines)
├── README.md                  (3,513 bytes, 52 lines)
├── index.html                 (41,206 bytes, 477 lines)     [Main SPA entry & Sources directory markup]
├── style.css                  (24,818 bytes, 1,310 lines)   [Design tokens, layout, 3 themes, 3 font stacks, print/responsive CSS]
├── app.js                     (74,106 bytes, 2,080 lines)   [Controller, state, search, filters, reader, modals, notifications, SW]
├── story-meta.js              (31,344 bytes, 845 lines)     [Taxonomy, 4 tradition groups, facet options, inference & sort helpers]
├── stories-index.js           (462 bytes, 22 lines)         [Concatenates all 18 STORIES_* globals into STORIES_INDEX]
├── sw.js                      (4,082 bytes, 146 lines)      [Service Worker cache retrostories-pwa-v5, 29 core assets]
├── manifest.webmanifest       (844 bytes, 34 lines)         [PWA manifest (id "./", standalone display, icons)]
├── scrape_all.py              (40,445 bytes, 720 lines)     [Dev-time scraping utility stored at public web root]
├── icons/                     (6,838 bytes total)
│   ├── apple-touch-icon.png   (533 bytes)
│   ├── icon-192.png           (581 bytes)
│   ├── icon-512.png           (2,993 bytes)
│   └── icon-maskable-512.png  (2,731 bytes)
└── stories/                   (18 files, 2,451,499 bytes total)
    ├── aesop.js               (77,255 bytes, 576 lines)
    ├── african.js             (145,361 bytes, 954 lines)
    ├── bible-torah.js         (114,036 bytes, 955 lines)
    ├── hasidic.js             (239,231 bytes, 954 lines)
    ├── japanese.js            (159,010 bytes, 954 lines)
    ├── jataka.js              (182,312 bytes, 953 lines)
    ├── jk.js                  (2,003 bytes, 17 lines)
    ├── mahabharata.js         (135,784 bytes, 955 lines)
    ├── nasruddin.js           (113,245 bytes, 1,053 lines)
    ├── osho.js                (211,287 bytes, 584 lines)
    ├── panchatantra.js        (170,713 bytes, 953 lines)
    ├── ramayana.js            (124,277 bytes, 955 lines)
    ├── sadhguru.js            (84,767 bytes, 199 lines)
    ├── sufi.js                (104,868 bytes, 954 lines)
    ├── taoist.js              (108,943 bytes, 954 lines)
    ├── upanishad.js           (113,406 bytes, 955 lines)
    ├── vikram-betal.js        (206,309 bytes, 953 lines)
    └── zen.js                 (158,692 bytes, 773 lines)
```

### Missing Standard Web & Engineering Files
Observed via repository audit:
- `.github/` workflows directory: **Missing**
- `package.json` / dev dependency manifest / lockfile: **Missing**
- Automated tests / validation scripts: **Missing**
- `robots.txt` & `sitemap.xml`: **Missing**
- `404.html`: **Missing**
- `CNAME`: **Missing**

---

## 3. Runtime & Data-Loading Architecture

### Script Execution Pipeline (`index.html:455-476`)
1. `index.html` loads Google Fonts synchronously in `<head>` (`index.html:21`) for `VT323`, `Courier Prime`, `EB Garamond`, and `Inter`.
2. At the bottom of `<body>`, `21` blocking classic `<script src="...">` tags execute sequentially in global scope:
   - First `18` dataset scripts (`stories/*.js`), each defining `const STORIES_<COLLECTION> = [...]`.
   - `stories-index.js` (`STORIES_INDEX = [...all 18 arrays]`).
   - `story-meta.js` (`STORY_GROUPS`, `FACET_OPTIONS`, metadata inference, word-count/reading-time normalization, and comparator builders).
   - `app.js` (`DOMContentLoaded` bootstrapper, state store, filter/search engine, DOM renderers, persistence, modals, notifications, SW registration).

### Data Flow & State Management
- **No build bundler / No ES modules:** Everything communicates through `window` globals (`STORIES_INDEX`, `STORY_GROUPS`, `FACET_OPTIONS`, `buildStoryMetadataIndex`, `sortStories`, etc.).
- **Client State (`app.js`):** Centralized in-memory `state` object holding active story ID, reading history map, recent 5 displayed IDs (`MAX_RECENT_DISPLAYED = 5`), search query, active length bucket (`all`/`flash`/`mid`/`deep`), sort mode (`default`/`words-asc`/`words-desc`/`time-asc`/`time-desc`), multi-select `filters` (`group`, `tradition`, `region`, `time`, `theme`, `mood`, `author`), view toggles (`recent`, `unreadOnly`, `activeViews`), `balancedRandom`, theme mode, font mode, and `fullscreen`.
- **Persistence (`localStorage`):** Versioned keys defined in `STORAGE_KEYS` (`app.js:14-23`), wrapped in `try/catch` helpers (`safeStorageGet`, `safeStorageSet`, `safeStorageRemove`, `app.js:26-48`) to survive strict private browsing or corrupted JSON payloads.
- **URL Routing:** Query-parameter sync via `?story=<id>` (`window.history.replaceState` / URL parsing on startup). Note: static `404.html` and path-based clean URLs are absent.
- **Offline Caching (`sw.js`):** Service Worker (`CACHE_NAME = "retrostories-pwa-v5"`) pre-caches `29` relative `CORE_ASSETS` (`./`, `./index.html`, `./style.css`, `./app.js`, `./story-meta.js`, `./stories-index.js`, `./manifest.webmanifest`, `icons/*`, all `18` `stories/*.js`). Uses network-first for HTML/core logic/story arrays (`NETWORK_FIRST_PATHS`, `sw.js:33-38`) and cache-first for external origin assets/fonts (`fetch` handler).

---

## 4. Code Quality & Structural Evaluation

| Dimension | Observation | Assessment |
|---|---|---|
| **Separation of Concerns** | Metadata logic cleanly extracted into `story-meta.js` (`845` lines, `7` cohesive functions); story datasets isolated per collection in `stories/*.js`. However, `app.js` (`2,080` lines, `65` functions) mixes state management, DOM construction, URL state, submission I/O, notifications, and gesture handling in one file. | Mixed (Good data split, monolithic controller) |
| **Modularity & Reuse** | Consistent CSS custom properties (`12` root variables) and shared facet rendering via `FACET_OPTIONS`. Minor duplication across mobile/desktop control sync and inline `<style>` attributes in `index.html` modals/overlays. | Moderate |
| **Error Handling** | `localStorage` access is safely wrapped (`safeStorage*`, JSON `try/catch` parsing with corruption recovery); Web3Forms and Service Worker registration degrade silently or with fallback notices. `sw.js` notification click messaging is clean. | Strong |
| **Naming Conventions** | Clear snake/camel conventions (`STORIES_INDEX`, `buildStoryMetadataIndex`, `safeStorageGet`, `STORAGE_KEYS`, `retro_*` storage keys). | Good |
| **XSS & DOM Hygiene** | Story content renders cleanly into `<p>` via `document.createElement("p")` + `textContent`; dynamic HTML templates (`loadStory`, `renderCollectionStoryCredits`) sanitize via `escapeHtml()` and `^https?:\/\/` protocol guards. Minor risk: `document.querySelector(\`...data-story-id="${storyId}"\`)` (`app.js:1554`) without `CSS.escape()`. | Good, with small hardening opportunities |
| **External Dependencies** | Zero npm/runtime JS packages (`package.json` absent). Only external runtime dependencies are Google Fonts CDN (`index.html:21`), optional Web3Forms endpoint (`app.js:1693`–`1706`) and GitHub Issues URL builder (`app.js:1689`) for submissions. | Minimal & GitHub Pages Safe |

---

## 5. Key Architectural Bottlenecks Identified

1. **Upfront Monolithic Data Loading:** All `18` `stories/*.js` files (`2.45 MB` uncompressed / `785 KB` gzipped JS across `21` requests) parse synchronously before `DOMContentLoaded` renders the first story, delaying initial layout stability (`CLS 1.1558`).
2. **Eager DOM Population:** `renderAccordionIndex()` builds all `1,055` sidebar `<li>` elements even inside collapsed `<details>`/accordion panels, contributing to `6,697` total DOM nodes (`12,474` CDP nodes) and `2,262` JS event listeners (using delegation on headers, though individual rows/links and filter options still inflate node count).
3. **Public Development Script in Deploy Root:** `scrape_all.py` (`40.4 KB`, `720` lines) resides in the root published by GitHub Pages, exposing internal scraping scripts over HTTP (`https://worstcod.github.io/stories.github.io/scrape_all.py`).
4. **Hardcoded Precache Manifest in `sw.js`:** Adding a new story collection requires updating `index.html`, `stories-index.js`, `story-meta.js`, `sw.js` (`CORE_ASSETS`), and the submission `<select>` manually—no single source of truth or automated check verifies sync.
5. **No Automated Build / QA Gate:** Absence of `.github/workflows` and validation tests means broken story IDs, unclosed scripts, cache version mismatches, or mobile `z-index` regressions can ship undetected.

---

## 6. Suitability for GitHub Pages

The architecture is **100% compatible with GitHub Pages**:
- Uses purely relative asset paths (`./`, `stories/...`, `./sw.js`) safe for subpath hosting (`/stories.github.io/`).
- No server-side execution (no PHP, Node runtime, Python backend, or database required).
- Optional offline PWA and submission features fail gracefully without breaking core reading.
