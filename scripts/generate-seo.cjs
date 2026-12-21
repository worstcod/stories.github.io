// Generates static SEO HTML pages (/stories/<col>/ & /stories/<col>/<slug>/), sitemap.xml, robots.txt, and 404.html
// Also syncs canonical static seoUrl into data/stories-manifest.js so SPAs & static URLs align without duplicate indexing.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const SITE_ORIGIN = "https://worstcod.github.io/stories.github.io";

const COLLECTION_FILES = [
  { file: "osho.js", varName: "STORIES_OSHO", slug: "osho", author: "Osho", desc: "Talks, parables, and teaching stories narrated by Osho in the monochrome archive." },
  { file: "zen.js", varName: "STORIES_ZEN", slug: "zen", author: "Zen", desc: "Classical Zen koans, monastery encounters, and brief epiphanies." },
  { file: "jk.js", varName: "STORIES_JK", slug: "jk", author: "J. Krishnamurti", desc: "Reflections and philosophical dialogues attributed to J. Krishnamurti." },
  { file: "sadhguru.js", varName: "STORIES_SADHGURU", slug: "sadhguru", author: "Sadhguru", desc: "Traditional yogic anecdotes and Zen retellings curated in the original archive." },
  { file: "aesop.js", varName: "STORIES_AESOP", slug: "aesop", author: "Aesop", desc: "Classical fables of animals, human nature, and practical morals." },
  { file: "nasruddin.js", varName: "STORIES_NASRUDDIN", slug: "nasruddin", author: "Mulla Nasruddin", desc: "Humorous Middle Eastern wise-fool teaching tales featuring Mulla Nasruddin." },
  { file: "jataka.js", varName: "STORIES_JATAKA", slug: "jataka", author: "Jataka Tales", desc: "Buddhist birth stories illustrating compassion, sacrifice, forgiveness, and wisdom." },
  { file: "panchatantra.js", varName: "STORIES_PANCHATANTRA", slug: "panchatantra", author: "Panchatantra", desc: "Ancient Sanskrit animal fables on strategy, loyalty, wit, and consequences." },
  { file: "vikram-betal.js", varName: "STORIES_VIKRAM_BETAL", slug: "vikram-betal", author: "Vikram and Betal", desc: "Classical Indian riddle tales between King Vikramaditya and the Betal." },
  { file: "sufi.js", varName: "STORIES_SUFI", slug: "sufi", author: "Sufi Stories", desc: "Historical Sufi teaching parables from Rumi, Saadi, Attar, and classical sources." },
  { file: "taoist.js", varName: "STORIES_TAOIST", slug: "taoist", author: "Taoist Stories", desc: "Classical Taoist parables from Zhuangzi and Liezi on harmony and perspective." },
  { file: "hasidic.js", varName: "STORIES_HASIDIC", slug: "hasidic", author: "Hasidic Tales", desc: "Historical Hasidic Jewish stories of humility, kindness, faith, and insight." },
  { file: "african.js", varName: "STORIES_AFRICAN", slug: "african", author: "African Folktales", desc: "Documented traditional tales from Akan, Efik, Swahili, Xhosa, Khoikhoi, Hausa, and Angola traditions." },
  { file: "japanese.js", varName: "STORIES_JAPANESE", slug: "japanese", author: "Japanese Wisdom Stories", desc: "Classical Kamakura priest essays, kaidan legends, and traditional Japanese wisdom tales." },
  { file: "bible-torah.js", varName: "STORIES_BIBLE_TORAH", slug: "bible-torah", author: "Bible & Torah Stories", desc: "Self-contained narratives from the Torah, Hebrew Scriptures, and New Testament." },
  { file: "mahabharata.js", varName: "STORIES_MAHABHARATA", slug: "mahabharata", author: "Mahabharata Stories", desc: "Concise episodes from Kisari Mohan Ganguli's classical Mahabharata translation." },
  { file: "ramayana.js", varName: "STORIES_RAMAYANA", slug: "ramayana", author: "Ramayana Stories", desc: "Concise episodes from Ralph T. H. Griffith's Valmiki Ramayana translation." },
  { file: "upanishad.js", varName: "STORIES_UPANISHAD", slug: "upanishad", author: "Upanishad Stories", desc: "Short teaching dialogues from the classical Upanishads translated by Paramananda and Max Muller." }
];

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function makeSlug(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "story";
}

function deriveStorySlug(story, colSlug, usedSlugs) {
  let base = makeSlug(story.id);
  const prefixes = [colSlug + "-", colSlug.split("-")[0] + "-"];
  for (const p of prefixes) {
    if (base.startsWith(p) && base.length > p.length) {
      base = base.slice(p.length);
      break;
    }
  }
  base = base.replace(/^scraped-/, "") || makeSlug(story.title);
  let candidate = base;
  let n = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${n++}`;
  }
  usedSlugs.add(candidate);
  return candidate;
}

const ctx = { console };
vm.createContext(ctx);
for (const c of COLLECTION_FILES) {
  const code = fs.readFileSync(path.join(root, "stories", c.file), "utf8");
  vm.runInContext(code, ctx);
}
const storiesIndexCode = fs.readFileSync(path.join(root, "stories-index.js"), "utf8");
const storyMetaCode = fs.readFileSync(path.join(root, "story-meta.js"), "utf8");
vm.runInContext(storiesIndexCode + "\n" + storyMetaCode + "\nthis.__OUT = { STORIES_INDEX, buildStoryMetadataIndex };", ctx);

const allStories = ctx.__OUT.STORIES_INDEX;
const metaMap = ctx.__OUT.buildStoryMetadataIndex(allStories);
const colByAuthor = Object.fromEntries(COLLECTION_FILES.map(c => [c.author, c]));

const storiesByCol = {};
for (const c of COLLECTION_FILES) storiesByCol[c.slug] = [];
const usedSlugsByCol = {};
for (const c of COLLECTION_FILES) usedSlugsByCol[c.slug] = new Set();

const seoEntries = [];
for (const st of allStories) {
  const col = colByAuthor[st.author];
  const storySlug = deriveStorySlug(st, col.slug, usedSlugsByCol[col.slug]);
  const relPath = `stories/${col.slug}/${storySlug}/`;
  const canonicalUrl = `${SITE_ORIGIN}/${relPath}`;
  const entry = { st, col, storySlug, relPath, canonicalUrl, meta: metaMap[st.id] };
  storiesByCol[col.slug].push(entry);
  seoEntries.push(entry);
}

const seoUrlById = Object.fromEntries(seoEntries.map(e => [e.st.id, e.canonicalUrl]));

function renderStaticShell({ title, description, canonicalUrl, depthPrefix, ogType, jsonLd, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; base-uri 'self'; object-src 'none';">
  <meta name="theme-color" content="#faf8f5">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="${esc(ogType || "article")}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta property="og:site_name" content="RetroStories">
  <meta property="og:image" content="${SITE_ORIGIN}/icons/icon-512.png">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${SITE_ORIGIN}/icons/icon-512.png">
  <link rel="stylesheet" href="${depthPrefix}fonts.css">
  <link rel="stylesheet" href="${depthPrefix}style.css">
  <script defer src="${depthPrefix}js/static-page.js"></script>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body class="static-seo-page">
  <a href="#static-main" class="skip-link">[ SKIP TO CONTENT ]</a>
  <header class="app-header">
    <div class="logo-group">
      <h1><a href="${depthPrefix}index.html" style="color:inherit;text-decoration:none;">RETROSTORIES</a></h1>
      <p>ELDER WISDOM ARCHIVE // B&amp;W EDITION</p>
    </div>
    <div class="header-controls">
      <button class="pixel-btn small" type="button" id="static-theme-btn">[ THEME: LIGHT ]</button>
      <a class="pixel-btn small" href="${depthPrefix}index.html">[ FULL ARCHIVE READER ]</a>
    </div>
  </header>
  <main id="static-main" class="reading-panel">
    <div class="reading-content-wrapper">
      ${bodyHtml}
    </div>
  </main>
  <footer class="app-footer">
    <p>RETROSTORIES © 2026 // MINIMALIST E-INK DIGITAL LIBRARY // STATIC ARCHIVE EDITION</p>
  </footer>
</body>
</html>
`;
}

// Wait: strip that inline style="color:inherit;text-decoration:none;" on h1 link so CSP 'style-src self' stays pure with zero inline attributes!
function cleanShell(opts) {
  return renderStaticShell(opts).replace(
    `style="color:inherit;text-decoration:none;"`,
    `class="logo-home-link"`
  );
}

const sitemapUrls = [{ loc: `${SITE_ORIGIN}/`, priority: "1.0" }];
let generatedFilesCount = 0;

for (const c of COLLECTION_FILES) {
  const entries = storiesByCol[c.slug];
  const colDir = path.join(root, "stories", c.slug);
  fs.mkdirSync(colDir, { recursive: true });
  const colCanonical = `${SITE_ORIGIN}/stories/${c.slug}/`;
  sitemapUrls.push({ loc: colCanonical, priority: "0.8" });

  const listItemsHtml = entries.map(e => {
    const wc = e.meta.wordCount;
    const mins = wc < 150 ? "< 1 min" : `${Math.ceil(wc / 200)} min`;
    return `<li><a class="accordion-story-link" href="${esc(e.storySlug)}/"><span>${esc(e.st.title)}</span><span class="sidebar-read-time">${wc}w · ${mins}</span></a></li>`;
  }).join("\n");

  const colJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${c.author} — RetroStories`,
    description: c.desc,
    url: colCanonical,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", name: "RetroStories", url: `${SITE_ORIGIN}/` },
    numberOfItems: entries.length
  };

  const colBody = `
    <div class="story-meta">
      <p><a href="../../index.html">[ &larr; BACK TO ALL TRADITIONS ]</a></p>
      <h2>${esc(c.author)} (${entries.length} STORIES)</h2>
      <div class="story-details"><span>${esc(c.desc)}</span></div>
    </div>
    <ul class="accordion-content static-collection-list">
      ${listItemsHtml}
    </ul>
  `;

  fs.writeFileSync(
    path.join(colDir, "index.html"),
    cleanShell({
      title: `${c.author} Short Stories (${entries.length}) | RetroStories`,
      description: `${c.desc} Read ${entries.length} curated stories cleanly formatted for e-ink reading.`,
      canonicalUrl: colCanonical,
      depthPrefix: "../../",
      ogType: "website",
      jsonLd: colJsonLd,
      bodyHtml: colBody
    })
  );
  generatedFilesCount++;

  for (let idx = 0; idx < entries.length; idx++) {
    const cur = entries[idx];
    const prev = entries[(idx - 1 + entries.length) % entries.length];
    const next = entries[(idx + 1) % entries.length];
    const stDir = path.join(colDir, cur.storySlug);
    fs.mkdirSync(stDir, { recursive: true });

    const paras = (cur.st.content || "").trim().split(/\n\s*\n/).filter(Boolean);
    const bodyParasHtml = paras.map(p => `<p>${esc(p.trim())}</p>`).join("\n");
    const excerptRaw = (cur.st.content || "").replace(/\s+/g, " ").trim().slice(0, 155);
    const wc = cur.meta.wordCount;
    const readLabel = wc < 150 ? "< 1 min read" : `${Math.ceil(wc / 200)} min read`;

    let srcBlock = "";
    if (cur.st.source && cur.st.source.book) {
      const s = cur.st.source;
      const safeHref = s.url && /^https?:\/\//i.test(s.url) ? esc(s.url) : "";
      const bookPart = safeHref
        ? `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${esc(s.book)}</a>`
        : esc(s.book);
      const det = [s.storyRef, s.translator || s.authorOrCompiler, s.copyright].filter(Boolean).map(esc).join(" • ");
      srcBlock = `<div class="story-source-credit"><strong>Source:</strong> ${bookPart}${det ? " — " + det : ""}</div>`;
    } else {
      srcBlock = `<div class="story-source-credit"><strong>Archive Note:</strong> Part of the original RetroStories collection (${esc(c.author)}). See the Source &amp; Rights Registry in the full reader for clearance status.</div>`;
    }

    const stJsonLd = {
      "@context": "https://schema.org",
      "@type": "ShortStory",
      headline: cur.st.title,
      genre: c.author,
      inLanguage: "en",
      wordCount: wc,
      url: cur.canonicalUrl,
      isAccessibleForFree: true,
      isPartOf: { "@type": "CollectionPage", name: c.author, url: colCanonical },
      ...(cur.meta.addedDate ? { datePublished: cur.meta.addedDate } : {})
    };

    const stBody = `
      <nav aria-label="Breadcrumb" class="static-breadcrumb">
        <a href="../../../index.html">Archive</a> / <a href="../">${esc(c.author)}</a> / <span>${esc(cur.st.title)}</span>
      </nav>
      <article>
        <div class="story-meta">
          <h2>${esc(cur.st.title)}</h2>
          <div class="story-details">
            <span>By: ${esc(c.author)}</span>
            <span>•</span>
            <span>${readLabel}</span>
            <span>•</span>
            <span>${wc} words</span>
          </div>
        </div>
        <div class="story-body">
          ${bodyParasHtml}
        </div>
        ${srcBlock}
        <nav class="story-navigation" aria-label="Story navigation">
          <a class="pixel-btn" href="../${esc(prev.storySlug)}/">[ PREVIOUS STORY ]</a>
          <a class="pixel-btn small" href="../../../index.html?story=${encodeURIComponent(cur.st.id)}">[ OPEN IN INTERACTIVE READER ]</a>
          <a class="pixel-btn" href="../${esc(next.storySlug)}/">[ NEXT STORY ]</a>
        </nav>
      </article>
    `;

    fs.writeFileSync(
      path.join(stDir, "index.html"),
      cleanShell({
        title: `${cur.st.title} — ${c.author} | RetroStories`,
        description: `${cur.st.title} (${c.author}, ${wc} words): ${excerptRaw}...`,
        canonicalUrl: cur.canonicalUrl,
        depthPrefix: "../../../",
        ogType: "article",
        jsonLd: stJsonLd,
        bodyHtml: stBody
      })
    );
    sitemapUrls.push({ loc: cur.canonicalUrl, priority: "0.7" });
    generatedFilesCount++;
  }
}

// Update data/stories-manifest.js to embed canonical seoUrl cleanly per story
const manifestPath = path.join(root, "data", "stories-manifest.js");
if (fs.existsSync(manifestPath)) {
  const mCtx = { console };
  vm.createContext(mCtx);
  vm.runInContext(fs.readFileSync(manifestPath, "utf8") + "\nthis.__M = { COLLECTION_FILE_MAP, STORIES_INDEX };", mCtx);
  const { COLLECTION_FILE_MAP, STORIES_INDEX } = mCtx.__M;
  STORIES_INDEX.forEach(item => {
    if (seoUrlById[item.id]) item.seoUrl = seoUrlById[item.id];
  });
  const updatedJs = `// Auto-generated lightweight story index manifest (bodies load lazily per collection)\nconst COLLECTION_FILE_MAP = ${JSON.stringify(COLLECTION_FILE_MAP)};\nconst STORIES_INDEX = ${JSON.stringify(STORIES_INDEX)};\n`;
  fs.writeFileSync(manifestPath, updatedJs);
}

// Write sitemap.xml (deterministic output without volatile clock timestamps)
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map(u => `  <url><loc>${esc(u.loc)}</loc><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(root, "sitemap.xml"), sitemapXml);

// Write robots.txt
const robotsTxt = `User-agent: *
Allow: /
Disallow: /tools/
Disallow: /audit/

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
fs.writeFileSync(path.join(root, "robots.txt"), robotsTxt);

// Write .nojekyll
fs.writeFileSync(path.join(root, ".nojekyll"), "");

// Write custom e-ink 404.html
const html404 = cleanShell({
  title: "Page Not Found | RetroStories",
  description: "The requested archive page could not be found. Browse 1,055 short stories on RetroStories.",
  canonicalUrl: `${SITE_ORIGIN}/`,
  depthPrefix: "/stories.github.io/",
  ogType: "website",
  jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "404 Not Found" },
  bodyHtml: `
    <div class="story-placeholder">
      <h2>404 // PAGE NOT FOUND</h2>
      <p>The page or story address you requested is unavailable in this archive.</p>
      <p><a class="pixel-btn" href="/stories.github.io/index.html">[ RETURN TO RETROSTORIES ]</a></p>
    </div>
  `
});
fs.writeFileSync(path.join(root, "404.html"), html404);

console.log(`Generated ${generatedFilesCount} static SEO pages, sitemap.xml (${sitemapUrls.length} URLs), robots.txt, .nojekyll, and 404.html.`);
