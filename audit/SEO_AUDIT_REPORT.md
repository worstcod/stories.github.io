# SEO Audit Report — RetroStories

**Audit Date:** 2026-12-21  
**Live Audited URL:** `https://worstcod.github.io/stories.github.io/`  
**Repository Hosting:** GitHub Pages project subpath (`/stories.github.io/`)

**SEO Score:** `38 / 100` *(Weakest engineering pillar in the audit)*

---

## 1. Current SEO Inventory (Observed Live)

| Check | Current State | Status |
|---|---|---|
| `<title>` | `"RetroStories \| An E-Ink Story Archive"` | **PASS** |
| `<meta name="description">` | Present (`18` collections mentioned, good keyword density) | **PASS** |
| `<html lang="en">` | Present | **PASS** |
| Open Graph (`og:title`, `og:description`) | Present (`RetroStories \| An E-Ink Archive of Timeless Short Stories`) | **PARTIAL** |
| `og:url`, `og:image`, `twitter:card` | **Missing (`null`)** | **FAIL** |
| `<link rel="canonical">` | **Missing (`null`)** | **FAIL** |
| `<meta name="robots">` | Implicit default (`null`) | **INFO** |
| `robots.txt` | **Missing** | **FAIL** |
| `sitemap.xml` | **Missing** | **FAIL** |
| Structured Data (`JSON-LD`) | **Zero schemas (`0`)** | **FAIL** |
| Per-Story Indexable HTML Pages | **Missing** (`1,055` stories behind client-side `?story=<id>` query string) | **CRITICAL FAIL** |
| Custom `404.html` | **Missing** | **FAIL** |

---

## 2. Critical Technical SEO Problems

### SEO-01 (P1 High) — Zero Crawlability for `1,055` Individual Stories (`?story=<id>`)
- **Evidence:** Live check confirmed stories route exclusively through JavaScript query parameters (`?story=taoist-butterfly-dream`) updating `<main id="reading-pane">` client-side (`app.js`). A non-JS HTTP crawler or basic search preview bot fetching `https://worstcod.github.io/stories.github.io/?story=taoist-butterfly-dream` receives only the generic placeholder shell `"SELECT A STORY TO READ"` and identical `<title>` / `<meta description>` tags!
- **Impact:** Search engines cannot reliably index or rank individual stories like *"Chuang Tzu's Butterfly Dream"*, *"Ekalavya"*, or *"The Monkey King"*, and shared social links (`WhatsApp`/`X`/`LinkedIn`) show generic site previews instead of the shared story's title and excerpt.

### SEO-02 (P1 High) — Missing `sitemap.xml`, `robots.txt`, and Canonical Tags
- Without a `sitemap.xml` anchored to `https://worstcod.github.io/stories.github.io/`, Google Search Console discovers only the root URL (`1` page out of `1,055+` works). Missing `<link rel="canonical">` invites duplicate-URL fragmentation between `index.html`, `/`, and `?story=...` query parameters.

### SEO-03 (P2 Medium) — Missing Open Graph & Twitter Card Preview Tags + `JSON-LD`
- Sharing RetroStories or individual stories lacks `og:url`, `og:type`, `og:image` (a clean monochrome 1200×630 e-ink preview banner), `twitter:card="summary_large_image"`, and `schema.org` `CollectionPage` / `ShortStory` / `CreativeWork` JSON-LD metadata.

### SEO-04 (P2 Medium) — Unintended Indexing Risk of `scrape_all.py` & Missing `404.html`
- Any mistyped path on `/stories.github.io/...` displays GitHub's generic 404 page instead of a branded monochrome `404.html` linking readers back to the library index. Meanwhile `scrape_all.py` sits publicly at root.

---

## 3. Recommended Static GitHub Pages SEO Architecture (Zero Cost)

Use a free Node build step inside **GitHub Actions** (emitting static HTML to GitHub Pages without changing local manual workflow if desired):
1. **Static Pre-Rendered Story Pages (`/stories/<id>/index.html`):** Generate `1,055` clean, lightweight static HTML pages reusing the exact `style.css` monochrome shell, embedding `<title>Story Title — Collection | RetroStories</title>`, unique meta description (opening sentence), canonical URL `https://worstcod.github.io/stories.github.io/stories/<id>/`, `ShortStory` JSON-LD (`inLanguage`, `wordCount`, `author`, `copyrightHolder`/license citation), full semantic story `<article>`, internal Prev/Next links (`<a href="...">`), plus progressive hydration back into the SPA!
2. **Generate `sitemap.xml` & `robots.txt`:** Include the root archive, category landing views (if generated), and all `1,055` pre-rendered story URLs using the exact base path `/stories.github.io/`.
3. **Preserve Existing `?story=<id>` Compatibility:** Keep `parseUrlState()` redirecting or loading gracefully so **every existing `?story=<id>` link shared by users continues working 100% unchanged**.
4. **Add Monochrome `404.html`:** Matching e-ink border style with link home and quick Random Story launcher.
