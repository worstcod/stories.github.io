# Design & Visual Identity Audit — RetroStories

**Scope:** Visual polish, typographic hierarchy, chrome density, layout consistency, reading comfort, and visual inspection across `11` live screenshots captured at `https://worstcod.github.io/stories.github.io/`.

**Design Quality Score:** `82 / 100` | **UI/UX Score:** `69 / 100`

---

## 1. Visual Strengths Worth Preserving

1. **Cohesive Monochrome E-Ink Personality:** Inspected in [`01_desktop_1366_light.png`](screenshots/01_desktop_1366_light.png), [`02_desktop_1366_ambient.png`](screenshots/02_desktop_1366_ambient.png), and [`03_desktop_1366_dark.png`](screenshots/03_desktop_1366_dark.png), the pairing of `VT323` retro workstation headings with `EB Garamond` serif prose creates an unmistakably original reading atmosphere without gradients, drop-shadow bloat, or generic SaaS cards.
2. **Superior Prose Readability:** Desktop `60ch` line measure (`575.6px` computed), `22.4px` story body font size, and `39.2px` (`1.75`) line height produce effortless vertical rhythm across light paper (`16.42:1`), yellow ambient (`14.03:1`), and dark contrast (`15.71:1`).
3. **Distraction-Free Full-Screen Reader:** In [`05_desktop_fullscreen.png`](screenshots/05_desktop_fullscreen.png), hiding all top bars, sidebar index, and footer behind a single crisp `[ EXIT FULL SCREEN ]` button delivers pure long-form comfort.
4. **Clean Interactive Tags & Source Provenance Footer:** Bottom story metadata tags (`TAGS: TAOIST STORIES | CHINA | < 1 MIN READ...`) and inline scholarly citation footer (`Source: Chuang Tzŭ...`) blend harmoniously via dashed borders (`05_desktop_fullscreen.png`).

---

## 2. Confirmed Visual & UX Defects (Observed in Live Screenshots & Computed DOM)

### Defect V1 (P1 High) — Mobile Filter Bar Slices Through Open Sidebar Drawer
- **Evidence:** [`09_mobile_375_sidebar_open.png`](screenshots/09_mobile_375_sidebar_open.png) and `style.css:209` vs `style.css:980`.
- **What Happens:** `.dropdown-filters-bar` has `z-index: 40`, whereas the slide-up mobile `.sidebar` has `z-index: 15`. When the user taps `[ OPEN INDEX ]` and scrolls or opens the sheet (`55vh` height from bottom), the entire `FILTERS:` bar floats **above** the drawer backdrop, cutting straight across the `STORY INDEX` header and `Search title or text...` input box.
- **Root Cause:** Desktop stacking context override was omitted in `@media (max-width: 768px)` (`sidebar` kept `z-index: 15 < 40`, and `<header>`/`bars` remained above drawer).

### Defect V2 (P1 High) — Excessive Top Chrome Compresses Above-the-Fold Story Content on Mobile
- **Evidence:** Viewport audit + [`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png) & [`10_mobile_320_small.png`](screenshots/10_mobile_320_small.png).
- **Measured Story Title `y`-Offset (`storyStartY`):**
  - `320×568` (`10_mobile_320_small.png`): Title starts at **`754px`** — **completely pushed below the 568px screen!** First visit shows zero lines of prose, only 5 stacked control bands.
  - `375×812` (`08_mobile_375_light.png`): Title starts at **`691px`** — 85% of the initial screen is navigation chrome, leaving only 2 lines of the title and metadata visible.
  - `390×844`: `661px` | `430×932`: `587px` | `768×1024`: `413px` | `1366×768`: `392px`.

### Defect V3 (P1 High) — Sources Directory Lacks Sticky Top Close Button & Shows Dual Scrollbars
- **Evidence:** [`06_desktop_sources_overlay.png`](screenshots/06_desktop_sources_overlay.png), `index.html:445`, and `style.css:1058`.
- **What Happens:**
  1. Two vertical scrollbars appear simultaneously on the right edge (`html`/`body` scrollbar + fixed `.sources-overlay` scrollbar).
  2. `#close-sources-btn` is placed only at the very bottom (`index.html:445`, `margin-top: 2.5rem`) below `18` source blocks (`600` expandable story lists). At the top of [`06_desktop_sources_overlay.png`](screenshots/06_desktop_sources_overlay.png), mouse/touch users see **no close control** without scrolling all the way down (only Escape or backdrop click works).
  3. On `1366px`, long URL strings in `.sources-list` (`SADHGURU BUDDHA STORIES` + URL) nearly collide horizontally (`06_desktop_sources_overlay.png`).

### Defect V4 (P2 Medium) — Open Filter Dropdown Overlaps Story Header / Action Buttons & Clip-Fades Without Clear Scroll Hint
- **Evidence:** [`04_desktop_dropdown_and_tags.png`](screenshots/04_desktop_dropdown_and_tags.png).
- **What Happens:** Opening `Theme ▾` cascades an opaque panel across `[ WISDOM OF THE DAY ]`, `[ BALANCE: ON ]`, `CHUANG TZU'S BUTTERFLY DREAM`, and the first two story lines (`By: Taoist Stories...`), obscuring the very reading text users are filtering for and hiding long option lists behind an unlabelled inner scrollbar.

### Defect V5 (P2 Medium) — Centered Bottom Toast Frequently Obscures Story Body Prose
- **Evidence:** [`02_desktop_1366_ambient.png`](screenshots/02_desktop_1366_ambient.png), [`03_desktop_1366_dark.png`](screenshots/03_desktop_1366_dark.png), [`05_desktop_fullscreen.png`](screenshots/05_desktop_fullscreen.png), [`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png).
- **What Happens:** Because `.toast-msg` pins horizontally centered near the bottom edge (`bottom: 68px` on mobile), it hovers directly over active reading lines (`02`, `03`, `05`) or directly across the story heading/meta on mobile (`08`, `10`) whenever the user toggles theme, font, view, or clicks a story.

### Defect V6 (P2 Medium) — Visual Inconsistency in Submit Modal & Controls
- **Evidence:** [`07_desktop_submit_modal.png`](screenshots/07_desktop_submit_modal.png) and [`11_tablet_768.png`](screenshots/11_tablet_768.png).
- **Findings:**
  1. Modal `.modal-box` (`#submit-modal`) aligns left-justified form text inside an overly tight `0.8rem 1.2rem` header with a tiny raw `X` glyph (`11×20px`, no square border like `.pixel-btn`) instead of a crisp `[ X ]` button consistent with RetroStories's bracketed button language.
  2. Inline styles on modal elements (`index.html:142`, `176`, `199-203`) bypass CSS custom properties, reducing design-system consistency.
  3. On `768×1024` tablet (`11_tablet_768.png`), toggling cleanly into mobile drawer mode works visually, **except** the `768px` width has abundant horizontal room where `[ OPEN INDEX ]` bottom-right FAB leaves the top half packed with multi-row controls while only half of the story displays cleanly.
  4. Sidebar muted time text (`.sidebar-read-time` at `opacity: 0.6`) looks washed out in Light (`4.46:1`) and Ambient (`4.17:1`) themes, slightly dipping below WCAG AA crispness.

### Defect V7 (P3 Low) — Initial Layout Jump (`CLS 1.1558`) Visible on Cold Load
- **Evidence:** Live Edge telemetry (`perfData.cls = 1.1558`).
- **Visual Impact:** Before JS populates the first story and filter state, `#reading-pane` shows only the small centered placeholder box, then suddenly snaps open with story prose and shifts the footer (`<footer class="app-footer">`) downward, followed by `VT323` / `EB Garamond` webfont glyph reflow.

---

## 3. Reading Experience Evaluation

| Dimension | Current State | Assessment |
|---|---|---|
| **Line Width (`max-width`)** | `60ch` default / `64ch` fullscreen | **Optimal** (matches typographic ideal of 55–66 chars) |
| **Paragraph Spacing & Line Height** | `1.15em` bottom margin, `1.75` line-height (`1.4rem` serif) | **Excellent** for extended e-ink reading |
| **Scroll Depth / Distraction** | Clean on desktop after scrolling down or pressing `[ FULL SCREEN ]`; weak initially on mobile (`<=430px`) due to tall stacked toolbar | Needs collapsible mobile toolbar |
| **Reading Progress / Position Memory** | Scroll-based `60%` read trigger exists (`app.js:1508`), **no visual reading progress indicator** and **no font-size stepper (`A-` / `A+`)** | Missing key reader ergonomics |
| **Navigation Between Stories** | `PREV` / `NEXT` + `ArrowLeft`/`ArrowRight` + `50px` mobile swipe | Works, but `50px` horizontal swipe lacks diagonal scroll deadzone |
