# Design System Documentation — RetroStories

**Source of Truth:** [style.css](file:///D:/project/style.css) (`1,310` lines), [index.html](file:///D:/project/index.html), Live Computed Styles (`1366×768` Edge Chromium)  
**Identity Statement:** Minimalist monochrome e-ink / retro 1-bit workstation aesthetic built for calm, high-contrast, distraction-free reading.

---

## 1. Color Tokens & Themes

RetroStories maintains three strictly controlled reading themes toggled via classes on `<body>`:

| Theme Class | Mode Label | Background (`--bg-color`) | Ink (`--text-color`) | Border (`--border-color`) | Active Bar (`--active-bg`) | Card Surface (`--card-bg`) | Main Text Contrast |
|---|---|---|---|---|---|---|---|
| Default (`:root`) | `Light paper` | `#faf8f5` (`rgb(250, 248, 245)`) | `#1a1a1a` (`rgb(26, 26, 26)`) | `#1a1a1a` | `#ece8df` (soft cream paper) | `#ffffff` (approx. light card) | **16.42:1** (AAA) |
| `body.ambient-mode` | `Yellow ambient` | `#f5ebd0` (warm sepia e-ink) | `#231d15` | `#231d15` | Warm amber tint (`--active-bg`) | Warm parchment tint | **14.03:1** (AAA) |
| `body.inverted-mode` | `Dark contrast` | `#121212` | `#eae6df` | `#eae6df` | `#1e1e1e` | `#1a1a1a` | **15.71:1** (AAA) |

### Dedicated Sources Directory Palette (`style.css:1049-1155`)
Regardless of the active reading theme, `#sources-overlay` uses an inverted high-contrast black sheet:
- Overlay Background: `#000000`
- Primary Ink / Links: `#ffffff` (**21.00:1** contrast)
- Muted Collection Name: `#bbbbbb` (**10.94:1** contrast)
- Secondary Credit Details: `#b0b0b0` (**9.68:1** contrast)
- Hover Link Color: `#888888` (**5.92:1** contrast)
- Dividers: `1px dashed #444444`, heading underline `2px solid #ffffff`

---

## 2. Typography System

### Font Families (`:root` variables, `index.html:21`)
| Token | Stack | Role |
|---|---|---|
| `--font-pixel` | `'VT323', 'Courier New', monospace` | Brand H1, story titles, group titles, filter/nav buttons, sidebar headings, badge pills |
| `--font-ui` | `'Courier Prime', 'Roboto Mono', 'Courier New', monospace` | Base `body` UI text, form inputs, source attributions, search box, accordion story rows |
| `--font-reading-serif` (default `.font-mode-serif`) | `'EB Garamond', 'Noto Serif', Georgia, 'Times New Roman', Times, serif` | Story body prose in Serif mode (`--font-active-reading`) |
| `--font-reading-mono` (`.font-mode-mono`) | `'Courier Prime', 'Roboto Mono', 'Courier New', monospace` | Typewriter story body prose |
| `--font-reading-sans` (`.font-mode-sans`) | `'Inter', -apple-system, BlinkMacSystemFont, sans-serif` | Clean sans-serif reading mode |

### Measured Font Hierarchy (`1366×768` live computed tokens)
| Element | Computed Font Size | Line Height | Font Family |
|---|---|---|---|
| `H1` (`RETROSTORIES`) | `35.2px` (`2.2rem`) | Tight display | `VT323` |
| Story Title (`H2` `.story-meta h2`) | `35.2px` (`2.2rem`; `1.8rem` / `28.8px` on mobile `<=768px`) | `1.15` | `VT323` |
| Story Body Prose (`.story-body`) | `22.4px` (`1.4rem`; `1.2rem` / `19.2px` on `<=768px`) | `39.2px` (`1.75` ratio!) | `EB Garamond` (active serif) |
| Story Metadata Line (`.story-details`) | `1.2rem` (`19.2px`) | Default | `VT323` |
| Sidebar Heading (`STORY INDEX`) | `1.4rem` (`22.4px`) | Default | `VT323` |
| Accordion Header | `1.3rem` (`20.8px`) | Default | `VT323` |
| Search Input & Accordion Story Item | `0.85rem` (`13.6px`) | Default | `Courier Prime` |
| Tag Pills (`.story-tag-pill`) | `0.92rem` (`14.7px`) | Compact pill | `VT323` |
| Sidebar Read Time (`.sidebar-read-time`) | `0.75rem` (`12px`) @ `opacity: 0.6` | Inline | `VT323` |
| Source Attribution Block (`.story-source-credit`) | `0.85rem` (`13.6px`) @ `opacity: 0.82` | `1.6` | `Courier Prime` |

---

## 3. Borders, Shadows, Measure & Layout Geometry

- **Border Language (`--border-width`):** Crisp `2px solid var(--border-color)` hard borders for panels, cards, inputs, header chrome, and buttons (`0px` border radius across all major surfaces — strictly square e-ink aesthetic).
- **Dashed Dividers:** `1px dashed var(--border-color)` separates story metadata, body prose, bottom tags, source credits, story prev/next bar, and sidebar list items.
- **Shadows:** Hard `0px`-blur offset pixel shadows (`box-shadow: 2px 2px 0 var(--border-color)` on open mobile dropdown menus & mobile index FAB; subtle soft drop shadow only on mobile drawer `.sidebar`: `0px -4px 10px rgba(0, 0, 0, 0.15)`). Zero glassmorphism or gradients.
- **Optimal Reading Measure (`.reading-content-wrapper`):** `max-width: 60ch` (`575.625px` computed at `1366×768` with `64ch` in fullscreen mode).
- **Sidebar Geometry (`.sidebar`):** Fixed `280px` right panel on desktop (`>768px`), converting to fixed bottom drawer (`height: 55vh`, `transform: translateY(100%)` -> `translateY(0)`) below `768px`.

---

## 4. Component Inventory & Interactive States

1. **Pixel Buttons (`.pixel-btn`):** Square sharp-bordered action buttons using `--font-pixel`, inverting (`background: var(--text-color); color: var(--bg-color)`) on `.active` and hover (`@media (hover: hover)`).
2. **Collection Group Cards (`.explore-groups-bar`):** 4 equal-column/2x2 bordered cards (`INDIAN WISDOM`, `ZEN & TAOISM`, `WORLD FOLKLORE`, `ANCIENT SCRIPTURES`) highlighting in inverted active ink when selected.
3. **Length Filter Tabs & Sort Button:** `ALL`, `FLASH (< 1 MIN)`, `MID (1-3 MINS)`, `DEEP (3+ MINS)` paired with `[ SORT: DEFAULT / SHORTEST FIRST / LONGEST FIRST ]`.
4. **Multi-Select Facet Dropdowns (`#dropdown-filters-bar`):** Six expandable buttons (`Tradition`, `Region`, `Time`, `Theme`, `Mood`, `Author`) opening checkbox/toggle dropdown menus.
5. **Discovery Bar (`.random-action-bar`):** Left buttons (`[ READ RANDOM STORY ]`, `[ SURPRISE ME ]`, `[ WISDOM OF THE DAY ]`, `[ BALANCE: ON/OFF ]`) + right view pills (`ALL STORIES`, `RECENTLY ADDED`, `UNREAD`, `RECENTLY READ`).
6. **Reading Pane (`#reading-pane`):** Vertically scrollable pane (`flex: 1`) containing metadata header, optional `WISDOM OF THE DAY` pill, multi-paragraph prose, bottom clickable `#tags` pills, source citation block, and navigation bar (`PREV`, `COPY LINK`, `SHARE`, `MARK AS READ`, `NEXT`).
7. **Toast Notification (`.toast-msg`):** Transient bottom-centered inverted banner (`2500ms` auto-dismiss; shifts to `bottom: 68px` on mobile to clear the floating `[ OPEN INDEX ]` FAB).
8. **Modals & Full-Screen Layering (`z-index` Map Observed):**
   - `.sidebar` (mobile drawer, `style.css:980`): `z-index: 15`
   - `.mobile-sidebar-toggle` (desktop base rule `style.css:729`): `z-index: 20` -> overridden at `<=768px` (`style.css:994`): `z-index: 1000`
   - `#dropdown-filters-bar` (`style.css:209`): **`z-index: 40`** *(Conflicts with mobile drawer `z-index: 15`!)*
   - `.modal-overlay` (`style.css:741`): `z-index: 100`
   - `.exit-fullscreen-btn` (`style.css:458`): `z-index: 500`
   - `.sources-overlay` (`style.css:1058`): `z-index: 2000`

---

## 5. Responsive Breakpoints (`style.css`)

| Breakpoint / Query | Line(s) | Behavior |
|---|---|---|
| `@media (hover: hover)` | `143, 194, 270, 367, 450` | Restricts hover inversion to pointer devices to avoid sticky tap states on mobile touchscreens |
| `@media (max-width: 768px)` | `882` | Reflows sidebar to `55vh` bottom sheet, reveals `[ OPEN INDEX ]` FAB, expands open filter dropdowns to `100%`, tightens `.reading-panel` padding (`1.25rem 0.85rem 4.5rem`) and lowers story heading/body scale |
| `@media (max-width: 600px)` | `1138` | Stacks `.sources-list li` vertically and clamps `.source-link` width |
| `@media (max-width: 480px)` | `1031` | Stacks `.story-navigation` vertically and expands prev/next/action buttons to full row width |
| `@media (prefers-reduced-motion: reduce)` | `1265` | Collapses transitions/animations to `0.01ms` |
| `@media print` | `1272` | Strips all nav chrome/modals/sidebars, forces `#ffffff` bg / `#000000` ink, renders clean `12pt` readable document |
