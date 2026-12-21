# GitHub Pages & Free Hosting Compatibility Report — RetroStories

**Audit Date:** 2026-12-21  
**Live Deployment:** `https://worstcod.github.io/stories.github.io/`  
**Repository:** `https://github.com/worstcod/stories.github.io/`

**Free-Hosting Compatibility Score:** `95 / 100`

---

## 1. Hosting Architecture Verification

| Requirement | Verified Status | Evidence |
|---|---|---|
| **Static-Only Execution** | **PASS** | HTML + CSS + Vanilla JS (`stories/*.js`). Zero PHP, Node runtime, Python WSGI/CGI, or backend servers needed at runtime. |
| **Zero Mandatory Paid Services** | **PASS** | Hosted completely free on GitHub Pages (`main` branch). Optional Web3Forms email submission & GitHub Issue submission run free tier and degrade gracefully if offline. |
| **Project Subpath Compatibility (`/stories.github.io/`)** | **PASS** | All asset references (`stories/osho.js`, `style.css`, `app.js`, `./sw.js`, `./manifest.webmanifest`, `./icons/...`) use clean **relative paths** (never root-breaking `/app.js` leading slashes). Service Worker scope defaults safely to `/stories.github.io/`. |
| **HTTPS & Service Worker Readiness** | **PASS** | Served cleanly over HTTPS on `worstcod.github.io`; `sw.js` (`retrostories-pwa-v5`) precaches all `29` core files without `404` failures. |
| **No Sensitive Tokens Committed** | **PARTIAL / INFO** | Zero GitHub PATs or private credentials present; public Web3Forms key is exposed client-side (`app.js:11`) which is standard for Web3Forms static endpoints. |

---

## 2. Deployment Hygiene Gaps & GitHub Pages Limits

1. **Missing `404.html` (`has404Html: false`):** Any broken path under `https://worstcod.github.io/stories.github.io/invalid-path` falls back to GitHub's unstyled generic 404 page instead of RetroStories's e-ink layout.
2. **Missing `.nojekyll`:** While static sites with no leading-underscore folders (`_posts`, `_site`) currently deploy without Jekyll collision, explicitly adding `.nojekyll` bypasses legacy Jekyll processing overhead and speeds up GitHub Pages builds cleanly.
3. **`scrape_all.py` Served Publicly:** Because GitHub Pages publishes directly from root (`/`) rather than a `dist/` build artifact, `scrape_all.py` (`40.4 KB`) is publicly readable via HTTP. Moving offline scripts outside the deployed Pages artifact (via GitHub Actions `actions/upload-pages-artifact` from `dist/`) removes dev artifacts cleanly from production hosting.
4. **Static `?story=<id>` Permalinks & Browser History:** Direct shared URLs (`https://worstcod.github.io/stories.github.io/?story=taoist-butterfly-dream`) load cleanly in browsers via JS query parsing, **provided** JS runs. Generating static pre-rendered sub-pages (`/stories/<id>/index.html`) + `sitemap.xml` via free GitHub Actions improves both SEO and non-JS access while fitting comfortably within GitHub Pages' `1 GB` soft repo/site limit (current repo is `~2.55 MB` = `0.25%` of GitHub Pages limit, well under the `100 GB/month` soft bandwidth allowance).
5. **Cache-Busting Risk on Manual Static Edits:** `sw.js` hardcodes `CACHE_NAME = "retrostories-pwa-v5"`. Although `sw.js` rightly uses network-first for `CORE_ASSETS`, adding new assets to `CORE_ASSETS` without bumping `CACHE_NAME` or using query/content hashes risks partial offline states.

---

## 3. Growth Capacity Estimate on Free GitHub Pages
- At `2.68 MB` (`~785 KB` network transfer) for `1,055` stories, the current footprint consumes **`< 0.3%`** of GitHub Pages' `1 GB` published site limit.
- Even growing to **`10,000` stories** (`~25 MB` static JSON/HTML chunks) stays **40× below** GitHub Pages capacity—provided lazy chunked JSON loading replaces upfront `25 MB` `<script>` blocking!
