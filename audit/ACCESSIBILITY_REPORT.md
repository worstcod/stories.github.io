# Accessibility Audit Report (WCAG 2.2 AA) — RetroStories

**Audit Date:** 2026-12-21  
**Standard:** WCAG 2.2 Level A / AA  
**Methods:** Computed DOM/focus inspection on live site in Edge Chromium (`1366×768` & `320`–`430px` mobile viewports) + contrast verification across Light Paper, Yellow Ambient, Dark Contrast, and Sources Overlay palettes + full keyboard walkthrough.

**Accessibility Score:** `62 / 100`

---

## 1. Passing Accessibility Controls

1. **Primary Reading Contrast (AAA):**
   - Light paper main text (`#1a1a1a` on `#faf8f5`): **16.42:1** (`activeBg`: `14.46:1`)
   - Yellow ambient main text (`#231d15` on `#f5ebd0`): **14.03:1** (`activeBg`: `11.92:1`)
   - Dark contrast main text (`#eae6df` on `#121212`): **15.71:1** (`activeBg`: `12.43:1`)
   - Sources overlay (`#ffffff` on `#000000`): **21.00:1** (`#bbbbbb`: `10.94:1`, `#b0b0b0`: `9.68:1`, `#888888` hover: `5.92:1`)
2. **Heading Hierarchy & Language:** Valid `<html lang="en">` and clean `H1` -> `H2` -> `H3` structure without skipped heading levels.
3. **Reduced Motion Support:** `style.css:1265-1270` honors `@media (prefers-reduced-motion: reduce)` by reducing transitions/animations to `0.01ms`.
4. **Zoom Reflow (SC 1.4.10):** Verified at **200% zoom** (`683 CSS px` effective width -> `scrollW: 668`, `noHorizOverflow: true`).
5. **Images Alt Text (SC 1.1.1):** `imgsMissingAlt: 0`.
6. **Pressed States:** Category tabs, theme/toggle buttons, and `[ MARK AS READ ]` set `aria-pressed` appropriately (`app.js:1519`).

---

## 2. Confirmed Accessibility Failures

| Finding ID | WCAG 2.2 SC | Severity | Measured / Code Evidence | Impact & Remediation |
|---|---|---|---|---|
| **A11Y-01** | **2.4.3 Focus Order** / **2.1.2 Keyboard Trap** / ARIA Authoring Practices | **P1 High** | Opening `#submit-modal` leaves `document.activeElement` outside modal (`activeDuringModal: "open-submit-btn"`). `#submit-modal`, `#notify-modal`, and `#sources-overlay` (`index.html:136-215`) have **no focus move**, **no Tab focus trap**, and **do not return focus** on close. Inactive modals use only `opacity: 0; pointer-events: none` (`style.css:733-746`) without `hidden` or `inert`/`aria-hidden="true"`, leaving `H2` headings and form controls reachable by keyboard Tab/screen-reader virtual cursor while invisible! | Screen-reader & keyboard users interact with hidden dialogs or Tab out behind open modal backdrops. Set `inert` / `aria-hidden="true"` when inactive, move focus into dialog on open, trap Tab/Shift+Tab inside active dialog, and restore focus to trigger button on close. |
| **A11Y-02** | **2.5.8 Target Size (Minimum)** (`>=24×24px` AA) | **P1 High** | Measured live: `#close-submit-btn` (`11×20px`), `#close-notify-btn` (`11×20px`), every bottom `.story-tag-pill` (`h = 20px`), inline attribution `<a>` (`h = 16px`), `.source-link` (`h = 23px`), total **`537` sub-24px elements on desktop (`131` on `375px` mobile)**. | Fine-motor and touch users miss small close buttons (`11×20px`) and bottom tag pills. Increase `.modal-close` button box to `min-width: 44px; min-height: 36px` (`[ X ]`), pad `.story-tag-pill` to `>= 26px` height (`>= 32px` on touch), and increase `.source-link` vertical hit padding. |
| **A11Y-03** | **1.4.3 Contrast (Minimum)** (`>=4.5:1` AA) | **P1 High** | `.sidebar-read-time` (`0.75rem`, `opacity: 0.6`, `style.css:714-720`): Light mode = **`4.46:1`**, Yellow Ambient = **`4.17:1`** (Dark mode passes at `6.34:1`). Also search count opacity `0.72` passes at `6.70:1` light, marginally lower in ambient. | Fails WCAG AA 4.5:1 threshold for `12px` normal text in Light and Ambient reading modes. Raise `.sidebar-read-time` opacity to `>= 0.78` (`~6:1+`) across Light and Ambient themes. |
| **A11Y-04** | **2.4.1 Bypass Blocks** & **1.3.1 Info and Relationships** | **P2 Medium** | `landmarks: { header: 1, nav: 0, main: 1, aside: 1, footer: 1, skipLink: false }`. Missing `"Skip to story"` link before repetitive top filter bars; toolbar groups lack `<nav aria-label="...">` landmarks. | Keyboard users must Tab through 20+ header, group, length, dropdown, and discovery buttons before reaching the story pane or sidebar. Add a visually-hidden-until-focused `[ SKIP TO STORY ]` link + wrap primary filter bands / sidebar index in labeled `<nav>` regions. |
| **A11Y-05** | **4.1.2 Name, Role, Value** | **P2 Medium** | Story rows inside sidebar accordions render as clickable `<li class="accordion-story-link" data-story-id="...">` elements (`app.js:1554`) rather than native `<button>` or `<a href="?story=...">` elements; 4 group cards and accordion headers need full keyboard/ARIA audit if non-button elements handle clicks; `#toast-container` (`app.js:1964`) lacks `role="status"` / `aria-live="polite"`. | Non-interactive `<li>` click handlers are skipped by `Tab` navigation and unannounced as interactive links/buttons by screen readers; status changes (Theme/Random/Mark Read) are silent to screen readers. Replace clickable `<li>` items with `<li><a href="?story=...">` or `<button type="button">` and add `aria-live="polite"` to `.toast-msg`. |
| **A11Y-06** | **2.5.1 Pointer Gestures** | **P3 Low** | `initSwipeGestures()` (`app.js:1981-2025`) triggers story switching on `50px` horizontal touch delta with no toggle to disable swipe gestures. | Users with tremors or diagonal thumb scrolling may accidentally change stories. Increase threshold / axis lock ratio and allow disabling or confirming. |

---

## 3. Summary Checklist for Remediations
- **Immediate (P1):** Modal focus management + `inert`/`aria-hidden` toggling; bump `.modal-close` & `.story-tag-pill` target boxes past `24×24px`; increase `.sidebar-read-time` opacity to clear `4.5:1`.
- **Follow-up (P2):** Add skip link, `<nav>` landmarks, `role="status" aria-live="polite"` toast region, and semantic `<button>` / `<a>` controls inside `.accordion-content`.
