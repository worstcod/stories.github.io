// Zero-dependency builder: compiles stories/*.js into compact data/stories-manifest.js + data/collections/*.json
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const storyMetaCode = fs.readFileSync(path.join(root, "story-meta.js"), "utf8");
const storiesIndexCode = fs.readFileSync(path.join(root, "stories-index.js"), "utf8");

const COLLECTION_FILES = [
  { file: "osho.js", varName: "STORIES_OSHO", slug: "osho", author: "Osho" },
  { file: "zen.js", varName: "STORIES_ZEN", slug: "zen", author: "Zen" },
  { file: "jk.js", varName: "STORIES_JK", slug: "jk", author: "J. Krishnamurti" },
  { file: "sadhguru.js", varName: "STORIES_SADHGURU", slug: "sadhguru", author: "Sadhguru" },
  { file: "aesop.js", varName: "STORIES_AESOP", slug: "aesop", author: "Aesop" },
  { file: "nasruddin.js", varName: "STORIES_NASRUDDIN", slug: "nasruddin", author: "Mulla Nasruddin" },
  { file: "jataka.js", varName: "STORIES_JATAKA", slug: "jataka", author: "Jataka Tales" },
  { file: "panchatantra.js", varName: "STORIES_PANCHATANTRA", slug: "panchatantra", author: "Panchatantra" },
  { file: "vikram-betal.js", varName: "STORIES_VIKRAM_BETAL", slug: "vikram-betal", author: "Vikram and Betal" },
  { file: "sufi.js", varName: "STORIES_SUFI", slug: "sufi", author: "Sufi Stories" },
  { file: "taoist.js", varName: "STORIES_TAOIST", slug: "taoist", author: "Taoist Stories" },
  { file: "hasidic.js", varName: "STORIES_HASIDIC", slug: "hasidic", author: "Hasidic Tales" },
  { file: "african.js", varName: "STORIES_AFRICAN", slug: "african", author: "African Folktales" },
  { file: "japanese.js", varName: "STORIES_JAPANESE", slug: "japanese", author: "Japanese Wisdom Stories" },
  { file: "bible-torah.js", varName: "STORIES_BIBLE_TORAH", slug: "bible-torah", author: "Bible & Torah Stories" },
  { file: "mahabharata.js", varName: "STORIES_MAHABHARATA", slug: "mahabharata", author: "Mahabharata Stories" },
  { file: "ramayana.js", varName: "STORIES_RAMAYANA", slug: "ramayana", author: "Ramayana Stories" },
  { file: "upanishad.js", varName: "STORIES_UPANISHAD", slug: "upanishad", author: "Upanishad Stories" }
];

const ctx = { console };
vm.createContext(ctx);
for (const c of COLLECTION_FILES) {
  const code = fs.readFileSync(path.join(root, "stories", c.file), "utf8");
  vm.runInContext(code, ctx);
}
vm.runInContext(
  storiesIndexCode + "\n" + storyMetaCode + "\nthis.__OUT = { STORIES_INDEX, buildStoryMetadataIndex };",
  ctx
);

const allStories = ctx.__OUT.STORIES_INDEX;
const metaIndex = ctx.__OUT.buildStoryMetadataIndex(allStories);

const dataDir = path.join(root, "data");
const colDir = path.join(dataDir, "collections");
fs.mkdirSync(colDir, { recursive: true });

const slugByAuthor = {};
COLLECTION_FILES.forEach(c => { slugByAuthor[c.author] = c; });

const manifestItems = [];
const bySlug = {};

for (const st of allStories) {
  const col = slugByAuthor[st.author];
  if (!col) throw new Error(`Unknown collection for story ${st.id}: ${st.author}`);
  const meta = metaIndex[st.id];
  if (!bySlug[col.slug]) bySlug[col.slug] = [];

  bySlug[col.slug].push({
    id: st.id,
    title: st.title,
    author: st.author,
    category: st.category,
    content: st.content,
    addedDate: meta.addedDate || null,
    source: st.source || null
  });

  manifestItems.push({
    id: st.id,
    title: st.title,
    author: st.author,
    category: meta.lengthCategory,
    wordCount: meta.wordCount,
    region: meta.region,
    readTimeBucket: meta.readTimeBucket,
    themes: meta.themes,
    moods: meta.moods,
    authorType: meta.authorType,
    addedDate: meta.addedDate || null,
    collectionSlug: col.slug,
    hasSource: Boolean(st.source && st.source.book),
    content: ""
  });
}

for (const c of COLLECTION_FILES) {
  const rows = bySlug[c.slug] || [];
  fs.writeFileSync(
    path.join(colDir, `${c.slug}.json`),
    JSON.stringify(rows)
  );
}

const manifestPayload = {
  COLLECTION_MAP: COLLECTION_FILES.reduce((acc, c) => {
    acc[c.author] = { slug: c.slug, varName: c.varName, file: c.file };
    return acc;
  }, {}),
  STORIES_INDEX: manifestItems
};

const manifestJs = `// Auto-generated lightweight story index manifest (bodies load lazily per collection)
const COLLECTION_FILE_MAP = ${JSON.stringify(manifestPayload.COLLECTION_MAP)};
const STORIES_INDEX = ${JSON.stringify(manifestPayload.STORIES_INDEX)};
`;

fs.writeFileSync(path.join(dataDir, "stories-manifest.js"), manifestJs);
console.log(`Built manifest (${manifestItems.length} stories, ${manifestJs.length} bytes) + ${COLLECTION_FILES.length} collection JSON shards.`);
