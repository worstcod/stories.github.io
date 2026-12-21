# Functional Test Report — RetroStories

**Audit Date:** 2026-12-21  
**Target:** `https://worstcod.github.io/stories.github.io/` (Live headless Microsoft Edge Chromium automation + full code inspection of `app.js`, `story-meta.js`, `sw.js`, `index.html`)  
**Browser Scope Note:** Live interactive execution ran in **Edge Chromium**. Interactive UI in Firefox, Safari, Chrome, Android Chrome, and iOS Safari was **not executed** (not installed on test host).

**Functionality Score:** `79 / 100`

---

## 1. Test Execution Summary Matrix

| Feature Area | Test Case | Status | Evidence / Observed Result |
|---|---|---|---|
| **3.1 Homepage** | Initial cold load & console/network check | **PASS (with CLS warning)** | Rendered cleanly; `consoleErrors: []`; `1` harmless `ERR_ABORTED` on reload navigation; initial CLS `1.1558`. |
| **3.1 Homepage** | Default story diversity / Osho bug check | **PASS** | Root cause fix verified: deterministic `Wisdom of the Day` (`Why the Lizard Continually Nods His Head`, African Folktales) loaded initially cleanly — not repeating Osho. |
| **3.1 Homepage** | Word-count sorting (`ALL` / `FLASH` / `MID` / `DEEP` + `[ SORT ]`) | **PASS** | Dynamically filters `< 150` (`314`), `150–450` (`605`), `> 450` (`136`) words via `getReadingCategory()` (`story-meta.js`) and sorts ascending/descending. |
| **3.2 Discovery** | 4-Group Cards & 6 Multi-Select Dropdowns | **PASS** | `groupCardsClipped: false` across all viewports; dropdown multi-select applies OR within facet & AND across facets; clicking `Theme -> Patience` filtered cleanly and rendered matching options (`04_desktop_dropdown_and_tags.png`). |
| **3.2 Discovery** | Search by title/content + timing | **PASS** | Query `'enlightenment'` returned `20` matches in **`5.2 ms`**. Case-insensitive matching works across title, body prose, and inferred metadata. |
| **3.2 Discovery** | Balanced & Fisher-Yates Random / Surprise Me | **PASS** | Tracks up to `5` `recentStoryIds` (`MAX_RECENT_DISPLAYED = 5`), avoids immediate repeat, balances across collections when `BALANCE: ON`, respects active filter pools, shows message if pool empty. |
| **3.2 Discovery** | Featured Stories / Editor's Picks removed | **PASS** | Confirmed absent per user request (`33d0a92`); only real metadata views (`ALL STORIES`, `RECENTLY ADDED`, `UNREAD`, `RECENTLY READ`) remain. |
| **3.3 Reading** | Story open, prev/next, URL sync (`?story=`) | **PASS** | Selecting a story renders in `5.9 ms`, updates URL query (`?story=taoist-butterfly-dream`), and prev/next buttons wrap properly across filtered results. |
| **3.3 Reading** | Copy Link & Native Share | **PASS (Edge clipboard/fallback)** | Present in `.story-navigation`; copies `?story=<id>` permalink cleanly. |
| **3.3 Reading** | Full-Screen Reading Mode | **PASS** | Hides chrome, displays `[ EXIT FULL SCREEN ]` (`05_desktop_fullscreen.png`), exits via click or `Escape`. |
| **3.3 Reading** | Theme switcher (Light -> Ambient -> Dark) | **PASS** | Verified in `01`, `02`, `03` screenshots on desktop & mobile (`body.ambient-mode`, `body.inverted-mode`). |
| **3.3 Reading** | Font switcher (Serif -> Mono -> Sans) | **PASS** | Cycles `body.font-mode-serif/mono/sans`, updating `--font-active-reading`. |
| **3.3 Reading** | Keyboard navigation (`ArrowLeft`, `ArrowRight`, `F`, `Esc`) | **PASS** | Verified in `app.js:1895-1960` (`Escape` closes dropdowns, fullscreen, modals, overlay, or mobile drawer sequentially). |
| **3.3 Reading** | Browser Back/Forward (`popstate`) | **UNTESTED / PARTIAL** | `app.js` updates query string via `window.history.replaceState` rather than `pushState`; clicking different stories does not push separate history entries, so browser Back exits the app instead of returning to the previous story! *(Confirmed design limitation)* |
| **3.3 Reading** | Bookmarks / Favorites | **MISSING (FAIL vs Wishlist)** | `hasBookmarksFeature: false` — no bookmark button or saved favorites storage exists. |
| **3.3 Reading** | Font Size Controls (`A-` / `A+`) | **MISSING (FAIL vs Reader Expectation)** | `hasFontSizeControl: false` — users can only change font family, not scale size. |
| **3.3 Reading** | Visual Reading Progress Bar | **MISSING** | `hasReadingProgressBar: false` — scroll depth marks read status silently at `60%` (`app.js:1508`) without UI indicator. |
| **3.4 Personalization** | Unread tracking, Read toggle, Clear History | **PASS** | Records `{ readAt, method }` only via `[ MARK AS READ ]`, `60%` scroll, or `max(2.5s, min(8s, words*12))` dwell (`app.js:1500-1511`), NOT mere random preview. Cleanly updates sidebar counters (`READ: 0 / 1055`). |
| **3.4 Personalization** | Corrupted / unavailable `localStorage` resilience | **PASS** | Wrapped in `try/catch` (`safeStorageGet/Set/Remove`, `app.js:26-48`); corrupted JSON clears malformed entries safely instead of throwing on boot. |
| **3.4 Personalization** | Multi-tab real-time state sync (`storage` event) | **MISSING** | `hasStorageEventSync: false` — no `window.addEventListener("storage", ...)` listener; state changes in Tab A can be overwritten by stale Tab B writes. |
| **3.5 Submission** | Required HTML5 validation & form modal | **PASS (with UX gap)** | `html5RequiredValid: true`; `#story-title`, `#story-author`, `#story-content` require non-empty values (`07_desktop_submit_modal.png`). Web3Forms submission & GitHub prefilled issue URL work without exposing GitHub tokens. Gap: modal lacks focus trap & has `11×20px` close `X`. |
| **3.6 Notifications** | Permission handling & daily schedule behavior | **PASS (Scope Clarification Needed)** | `notifySupport: true`, checks `"Notification" in window` (`default`/`granted`/`denied`), deduplicates per calendar date via `LAST_DAILY_NOTIFY`, supports test button. **Important Limitation:** True OS background push requires a Push server + VAPID keys; RetroStories triggers notifications only when the user opens or focuses the app/PWA window while browser is running. |
| **PWA / Offline** | Service Worker & Manifest registration | **PASS** | `sw.js` (`retrostories-pwa-v5`) precaches all `29` relative assets cleanly; `manifest.webmanifest` passes icon/display schema. |

---

## 2. Notable Behavioral Bugs & Edge Cases Confirmed

1. **`window.history.replaceState` Prevents Browser Back Navigation Between Stories:** Reading Story A -> clicking Story B replaces URL in place (`?story=B`) so pressing Browser Back exits RetroStories instead of navigating back to Story A.
2. **Dropdown Menu Overlaps Reading Pane Header & Controls (`04_desktop_dropdown_and_tags.png`):** Filtering on a short story obscures metadata and buttons until closed.
3. **Sources Directory Close Action Missing Above the Fold (`06_desktop_sources_overlay.png`):** Clicking `[ SOURCES ]` requires scrolling past `600` attribution entries to click `[ CLOSE ]` (or knowing `Escape` / outer click works).
4. **Swipe Gesture Sensitivity on Mobile (`app.js:1981-2025`):** A `50px` horizontal delta switches prev/next stories if `|diffX| > |diffY|`, which can trigger accidentally during brisk diagonal one-handed thumb scrolling on phones (minimum `75-90px` + `|diffX| > 1.5 * |diffY|` recommended).
5. **Cross-Tab Overwrite Risk:** Reading stories concurrently in two tabs drops the other tab's `localStorage` additions on write.
