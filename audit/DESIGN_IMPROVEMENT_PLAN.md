# Design Improvement Plan — RetroStories

**Design Golden Rule:** *Preserve RetroStories's exact monochrome e-ink aesthetic, square 2px borders, `VT323`/`Courier Prime`/`EB Garamond` identity, and distraction-free atmosphere. Refine layout engineering, hierarchy, and mobile ergonomics without introducing SaaS cards, gradients, colors, or redesigns.*

---

## 1. Visual Fixes (Preserving Original Identity)

### 1.1 Fix Mobile Drawer & Header/Filter `z-index` Layering (`P1 High`)
- **Current Defect:** `.dropdown-filters-bar` (`z-index: 40`) overlaps above `.sidebar.mobile-open` (`z-index: 15`) in [`09_mobile_375_sidebar_open.png`](screenshots/09_mobile_375_sidebar_open.png).
- **Refinement:**
  - Put `.sidebar.mobile-open` at `z-index: 900` inside `@media (max-width: 768px)`, paired with an optional subtle monochrome backdrop scrim (`z-index: 890`) so tapping outside closes the index sheet naturally.
  - Keep `.mobile-sidebar-toggle` (`z-index: 1000`), `.modal-overlay` (`z-index: 1100`), `.sources-overlay` (`z-index: 2000`), and `.toast-msg` (`z-index: 2100`) cleanly layered above.

### 1.2 Collapsible Filter Chrome on Mobile (`P1 High`)
- **Current Defect:** On `320px` and `375px` viewports, 5 header/filter bars push story titles to `y = 754px` (`320px`) / `691px` (`375px`), hiding the opening story completely above the fold ([`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png), [`10_mobile_320_small.png`](screenshots/10_mobile_320_small.png)).
- **Refinement (Zero Aesthetic Shift):**
  - On `@media (max-width: 768px)`, add a lightweight monochrome toggle button `[ + BROWSE & FILTERS ]` (showing active filter count when collapsed, e.g. `[ + FILTERS (2) ]`) right below the compact single-row header/quick actions (`[ THEME ]`, `[ FONT ]`, `[ RANDOM ]`, `[ FULL SCREEN ]`).
  - Default the secondary filter panels (`explore-groups-bar`, length row, dropdown facets) to collapsed on mobile so the **story title, metadata, and opening paragraph appear cleanly at `y ≈ 130px–180px` above the fold** on first load.

### 1.3 Upgrade `#sources-overlay` UX & Scroll Hygiene (`P1 High`)
- **Current Defect:** Dual scrollbars + `[ CLOSE ]` buried below 600 source links ([`06_desktop_sources_overlay.png`](screenshots/06_desktop_sources_overlay.png)).
- **Refinement:**
  - Lock background page scroll cleanly when `#sources-overlay` or any modal is open (`body.overlay-open { overflow: hidden; }` without changing desktop reading scrollbar stability).
  - Add a **sticky monochrome top header bar** inside `.sources-content` displaying `STORY SOURCE DIRECTORY` alongside `[ CLOSE (ESC) ]`, while preserving the bottom `[ CLOSE ]` button.
  - Set `.source-link` to wrap gracefully (`white-space: normal; word-break: break-word; max-width: 58%`) on desktop flex rows so names and URLs never touch or truncate awkwardly.

### 1.4 Bracketed Modal Close Controls & Touch-Safe Targets (`P1 High`)
- **Current Defect:** `.modal-close` (`X`) measures `11×20px` and looks unstyled vs bracketed `[ ... ]` controls ([`07_desktop_submit_modal.png`](screenshots/07_desktop_submit_modal.png)); bottom story `.story-tag-pill` height is `20px`.
- **Refinement:**
  - Style `#close-submit-btn` and `#close-notify-btn` as `[ X ]` with minimum hit area `min-width: 44px; min-height: 32px` (or `44×44px` on touch screens via `@media (pointer: coarse)`), matching the retro bracket aesthetic.
  - Increase `.story-tag-pill` vertical padding (`padding: 0.25rem 0.55rem; min-height: 26px`) and sidebar link spacing slightly (`padding: 0.65rem 1.25rem`) so every interactive element clears WCAG 2.2 SC 2.5.8 (`>= 24×24px`).

### 1.5 Non-Intrusive Toast Placement (`P2 Medium`)
- **Current Defect:** Centered bottom `.toast-msg` sits directly across body prose ([`02_desktop_1366_ambient.png`](screenshots/02_desktop_1366_ambient.png), [`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png)).
- **Refinement:**
  - Position `.toast-msg` at bottom-left (`left: 20px; transform: translateX(0)`) above the footer on desktop (or top-right below `.app-header`), keeping central `60ch` prose unobstructed while preserving the square inverted banner look.

### 1.6 Subtle Reading Ergonomics Additions (`P2 Medium`)
- **Typography Scale Controls:** Add compact `[ A- ] [ A+ ]` buttons next to `[ FONT: SERIF ]` (adjusting `--reading-font-scale`, clamped `0.85rem`–`1.65rem`, persisted in `localStorage`) — critical for mobile & low-vision e-ink reading.
- **Minimal Reading Progress Rule:** Add a razor-thin `2px` monochrome hairline bar along the top of `#reading-pane` reflecting scroll progress (`width: X%` in `var(--text-color)`), purely black/ink on paper with zero visual clutter.
- **Contrast Polish:** Raise `.sidebar-read-time` opacity from `0.6` to `0.78` (`>= 6.0:1` across all three themes) so time estimates pass WCAG AA effortlessly without breaking muted hierarchy.

---

## 2. Before-and-After Screenshot Recommendations

After implementing Phase B refinements, capture paired comparison screenshots against the current baseline in `audit/screenshots/`:

| Pair ID | Baseline Screenshot | Post-Fix Comparison Goal |
|---|---|---|
| `C1` | `09_mobile_375_sidebar_open.png` | Verify `#dropdown-filters-bar` no longer cuts across open `.sidebar` header |
| `C2` | `08_mobile_375_light.png` & `10_mobile_320_small.png` | Verify collapsed mobile filter drawer brings story `H2` & opening paragraph cleanly into top 40% of viewport |
| `C3` | `06_desktop_sources_overlay.png` | Verify single scrollbar + sticky top `[ CLOSE (ESC) ]` + non-colliding `.source-link` rows |
| `C4` | `07_desktop_submit_modal.png` | Verify larger `[ X ]` button (`>=24px`) and visible `:focus-visible` ring inside modal |
| `C5` | `02_desktop_1366_ambient.png` | Verify darker `.sidebar-read-time` contrast (`>=4.5:1`) & non-obscuring toast corner position |
