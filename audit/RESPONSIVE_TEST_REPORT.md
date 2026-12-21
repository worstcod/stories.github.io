# Responsive & Cross-Device Test Report — RetroStories

**Audit Date:** 2026-12-21  
**Test Environment:** Headless Microsoft Edge Chromium (`https://worstcod.github.io/stories.github.io/`)  
**Viewports Tested (`8/8`):** `320×568`, `375×812`, `390×844`, `430×932`, `768×1024`, `1024×768`, `1366×768`, `1920×1080` + `200%` Browser Zoom  
**Untested Browsers / Devices (Not Installed on Windows Test Host):** Google Chrome, Mozilla Firefox, macOS Safari, Android Chrome, iOS Safari (explicitly flagged as untested; Edge Chromium verifies Blink rendering engine behavior).

---

## 1. 8-Viewport Automated Measurement Matrix

| Viewport | Device Class | Layout Mode | Horizontal Overflow | Group Cards Clipped? | Story Title `Y` (`storyStartY`) | Targets `< 24px` | Targets `< 44px` | Screenshot Evidence |
|---|---|---|---|---|---|---|---|---|
| `320×568` | iPhone SE (1st Gen) | Mobile (`<=768px`) | **`0` px** (`sw=320`) | No (`false`) | **`754px`** *(Off-screen!)* | `86` | `354` | [`10_mobile_320_small.png`](screenshots/10_mobile_320_small.png) |
| `375×812` | iPhone 13 Mini / SE 3 | Mobile (`<=768px`) | **`0` px** (`sw=375`) | No (`false`) | **`691px`** *(Bottom 15%)* | `131` | `408` | [`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png), [`09_mobile_375_sidebar_open.png`](screenshots/09_mobile_375_sidebar_open.png) |
| `390×844` | iPhone 14 / 15 | Mobile (`<=768px`) | **`0` px** (`sw=390`) | No (`false`) | **`661px`** | `129` | `449` | — |
| `430×932` | iPhone 15 Pro Max | Mobile (`<=768px`) | **`0` px** (`sw=430`) | No (`false`) | **`587px`** | `137` | `488` | — |
| `768×1024` | iPad Portrait | Breakpoint (`<=768px`) | **`0` px** (`sw=768`) | No (`false`) | **`413px`** | `477` | `239` | [`11_tablet_768.png`](screenshots/11_tablet_768.png) |
| `1024×768` | iPad Landscape / Small Laptop | Desktop (`>768px`) | **`0` px** (`sw=1009`) | No (`false`) | **`424px`** | `540` | `176` | — |
| `1366×768` | Standard Laptop | Desktop (`>768px`) | **`0` px** (`sw=1351`) | No (`false`) | **`392px`** | `540` | `176` | [`01`–`07` desktop captures](screenshots/01_desktop_1366_light.png) |
| `1920×1080` | Full HD Desktop | Desktop (`>768px`) | **`0` px** (`sw=1905`) | No (`false`) | **`392px`** | `540` | `176` | — |
| **200% Zoom** (`1366` -> `683 CSS px`) | Low-Vision Magnification | Responsive Zoom | **`0` px** (`sw=668`) | No | Responsive | Pass | — | Verified live |

---

## 2. Confirmed Mobile & Responsive Defects

### Defect R1 (P1 High) — `.dropdown-filters-bar` Cuts Across Open Mobile Sidebar Drawer
- **Observed At:** `375×812` ([`09_mobile_375_sidebar_open.png`](screenshots/09_mobile_375_sidebar_open.png)), applies to all `<=768px` widths.
- **Detail:** Opening the bottom `.sidebar` drawer raises its `translateY(0)` panel cleanly from the bottom edge, **but** `.dropdown-filters-bar` (`z-index: 40`, `style.css:209`) paints right over the drawer (`z-index: 15`, `style.css:980`), slicing cleanly through `STORY INDEX` and the search field!

### Defect R2 (P1 High) — Above-the-Fold Story Erasure on Small Phones (`320px`–`390px`)
- **Observed At:** `320×568` ([`10_mobile_320_small.png`](screenshots/10_mobile_320_small.png)) & `375×812` ([`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png)).
- **Detail:** Stacking the header, 4 collection cards, length row, filter dropdowns, and discovery pills consumes `587px`–`754px` vertically before reaching the story title. At `320×568`, the story itself is completely off-screen on initial render.

### Defect R3 (P2 Medium) — High Count of Undersized Touch Targets on Touch Viewports
- **Observed Counts:** `86` (`320px`), `131` (`375px`), `129` (`390px`), `137` (`430px`), `477` (`768px`) interactive elements measure `< 24px` in at least one dimension (primarily `.story-tag-pill` at `20px` tall, `.modal-close` at `11×20px`, and inline attribution links). Across mobile widths (`320`–`430px`), `354`–`488` controls fall under Apple HIG / WCAG AAA `44px` comfortable touch size.

### Defect R4 (P2 Medium) — Toast Banner Overlays Story Metadata on Mobile
- **Observed At:** [`08_mobile_375_light.png`](screenshots/08_mobile_375_light.png) & [`10_mobile_320_small.png`](screenshots/10_mobile_320_small.png).
- **Detail:** Although `.toast-msg.show` raises to `bottom: 68px` on mobile to clear the `[ OPEN INDEX ]` FAB (`style.css:1004`), on short viewports it lands directly over the active story heading/subtitle (`10_mobile_320_small.png`).

### Defect R5 (P3 Low) — Tablet Breakpoint Gap (`768×1024`)
- **Observed At:** [`11_tablet_768.png`](screenshots/11_tablet_768.png).
- **Detail:** `768px` is wide enough for a comfortable reading column plus compact sidebar (`220px`), or compact horizontal filter rows, yet hitting `@media (max-width: 768px)` collapses the sidebar to a bottom sheet immediately while keeping the 2×2 group cards stacked tall.

---

## 3. Summary of Untested Platform Browsers
Because headless Edge (Windows Blink) was the only browser runtime available locally, real-device validation remains **required in Phase F** on:
1. **iOS Safari (`375px`/`390px`)** — test `100dvh` bottom-drawer bounce, safe-area inset around `[ OPEN INDEX ]` FAB and home indicator bar, `-webkit-overflow-scrolling`, and `EB Garamond` / `VT323` font weight rendering.
2. **Android Chrome (`360px`/`412px`)** — test PWA install prompt banner, pull-to-refresh conflict with reading scroll, and Android Web Notification tray behavior.
3. **Mozilla Firefox Desktop** — verify scrollbar width calculations inside `#reading-pane` / `.sidebar` / `#sources-overlay`.
