# Scalability & Data Architecture Report — RetroStories

**Audit Date:** 2026-12-21  
**Current Scale:** `1,055` stories (`308,808` words) across `18` JS files (`2,451,499` bytes story data / `785 KB` network transfer / `8.80 MB` JS heap).

**Scalability Score:** `61 / 100`

---

## 1. Growth Stress Analysis (1,000 -> 10,000+ Stories)

| Component | Current `1,055` Stories | Projected `5,000` Stories (~12 MB raw JS) | Projected `10,000+` Stories (~24 MB raw JS) | Bottleneck Root Cause |
|---|---|---|---|---|
| **Network Transfer (Initial Boot)** | `785 KB` gzip (`24` requests) | `~3.8 MB` gzip (`50+` `<script>` tags) | `~7.6 MB` gzip (`80+` `<script>` tags) | Upfront synchronous `<script src="stories/*.js">` tags block rendering |
| **JS Parse & Compile Time** | `2.56 MB` decoded (`~133 ms` desktop) | `~12 MB` decoded (`>600 ms` mobile CPU) | `~25 MB` decoded (`>1.5 s` low-end phone freeze) | Full prose text of every unread story parsed synchronously at startup |
| **DOM Node Count** | `6,697` HTML (`12,474` CDP nodes) | **`>26,000` HTML nodes** | **`>50,000` HTML nodes** | Eagerly rendering all `<li>` rows inside collapsed sidebar accordions & `#sources-overlay` `<details>` |
| **Search Filtering (`String.includes`)** | `5.2 ms` | `~25–40 ms` per keystroke | **`~60–120 ms` per keystroke** | Linear substring scan across full body text on un-debounced/lightweight input |
| **`localStorage` Quota (`~5 MB` limit)** | `< 20 KB` (`retro_reading_history_v2`) | `< 150 KB` | `< 350 KB` | Safe (ID + timestamp metadata stays well under `5 MB` cap even at `10,000` read records) |
| **GitHub Pages Repo Limit (`1 GB`)** | `2.55 MB` (`0.25%`) | `~13 MB` (`1.3%`) | `~26 MB` + static HTML pages (`~80 MB` = `8%`) | Well inside GitHub Pages limits without any database |

---

## 2. Static Architecture Recommendations for 10,000+ Scale (No Database Required)

### 2.1 Separate Application Code from Normalized JSON Content (`data/collections/*.json`)
- Currently each file under `stories/*.js` mixes content data with imperative global declarations (`const STORIES_OSHO = ...`).
- Moving story datasets to pure `data/collections/<slug>.json` (strictly schema-validated, supporting optional `language: "en"` / `translations: {}` keys cleanly for multi-language expansion) enables:
  - Machine-readable tooling, contributor editing, and zero JS evaluation overhead.
  - A tiny build script in GitHub Actions compiling backwards-compatible runtime bundles or lazy JSON shards cleanly.

### 2.2 Two-Tier Data Loading: Lightweight `stories-index.min.json` + Lazy Body Fetching
- **Tier 1 (~150 KB gzipped at `5,000` stories):** Download only `{ id, title, author, wordCount, readingTime, addedDate, facets, snippet }` upfront! That powers sidebar counts, length buckets (`Flash`/`Mid`/`Deep`), all 6 multi-select dropdown filters, `Wisdom of the Day`, and unbiased random selection instantaneously!
- **Tier 2 (`~10–30 KB` per chunk):** Fetch `data/collections/<collection>.json` on demand when the user selects a story or expands an accordion collection, caching fetched collections in memory AND inside `sw.js` (`CacheStorage`) for instant offline repeat visits.

### 2.3 Virtualized / Lazy-Mounted Sidebar & Sources DOM
- Render only expanded collection children inside `#accordion-list` and `#sources-overlay`. When collapsed, `18` accordion groups take `~60` DOM nodes total instead of `6,697`, locking initial DOM size cleanly under `< 1,200` nodes regardless of whether the archive holds `1,000` or `20,000` stories.

### 2.4 Search Index Optimization & Debouncing
- Debounce `#story-search` input (`120ms` via `setTimeout`) and pre-build normalized lowercase search blobs (or lightweight tokenized inverted index JSON built in CI) so queries scale cleanly below `15 ms` past `10,000` stories.

### 2.5 Scaling Contributor Workflows & Localization
- Adding a JSON story schema + CLI validator + GitHub Issue Form template (`Issue -> PR` script or manual PR checklist) lets non-coder contributors submit properly attributed folktales across regions (`India`, `Japan`, `West Africa`, `Persia`, `China`) and future language editions (`hi`, `ja`, `ar`) cleanly without touching `app.js` or `index.html`.
