// RetroStories On-Demand Collection Loader (HTTP/HTTPS lazy fetch + file:// script fallback)

const loadedCollectionSlugs = new Set();
const pendingCollectionPromises = Object.create(null);

function readGlobalCollectionByVar(varName) {
  switch (varName) {
    case "STORIES_OSHO": return typeof STORIES_OSHO !== "undefined" ? STORIES_OSHO : null;
    case "STORIES_ZEN": return typeof STORIES_ZEN !== "undefined" ? STORIES_ZEN : null;
    case "STORIES_JK": return typeof STORIES_JK !== "undefined" ? STORIES_JK : null;
    case "STORIES_SADHGURU": return typeof STORIES_SADHGURU !== "undefined" ? STORIES_SADHGURU : null;
    case "STORIES_AESOP": return typeof STORIES_AESOP !== "undefined" ? STORIES_AESOP : null;
    case "STORIES_NASRUDDIN": return typeof STORIES_NASRUDDIN !== "undefined" ? STORIES_NASRUDDIN : null;
    case "STORIES_JATAKA": return typeof STORIES_JATAKA !== "undefined" ? STORIES_JATAKA : null;
    case "STORIES_PANCHATANTRA": return typeof STORIES_PANCHATANTRA !== "undefined" ? STORIES_PANCHATANTRA : null;
    case "STORIES_VIKRAM_BETAL": return typeof STORIES_VIKRAM_BETAL !== "undefined" ? STORIES_VIKRAM_BETAL : null;
    case "STORIES_SUFI": return typeof STORIES_SUFI !== "undefined" ? STORIES_SUFI : null;
    case "STORIES_TAOIST": return typeof STORIES_TAOIST !== "undefined" ? STORIES_TAOIST : null;
    case "STORIES_HASIDIC": return typeof STORIES_HASIDIC !== "undefined" ? STORIES_HASIDIC : null;
    case "STORIES_AFRICAN": return typeof STORIES_AFRICAN !== "undefined" ? STORIES_AFRICAN : null;
    case "STORIES_JAPANESE": return typeof STORIES_JAPANESE !== "undefined" ? STORIES_JAPANESE : null;
    case "STORIES_BIBLE_TORAH": return typeof STORIES_BIBLE_TORAH !== "undefined" ? STORIES_BIBLE_TORAH : null;
    case "STORIES_MAHABHARATA": return typeof STORIES_MAHABHARATA !== "undefined" ? STORIES_MAHABHARATA : null;
    case "STORIES_RAMAYANA": return typeof STORIES_RAMAYANA !== "undefined" ? STORIES_RAMAYANA : null;
    case "STORIES_UPANISHAD": return typeof STORIES_UPANISHAD !== "undefined" ? STORIES_UPANISHAD : null;
    default: return null;
  }
}

function hydrateStoriesFromArray(collectionRows) {
  if (!Array.isArray(collectionRows) || typeof STORIES_INDEX === "undefined") return;
  const byId = Object.create(null);
  collectionRows.forEach(item => {
    if (item && item.id) byId[item.id] = item;
  });

  STORIES_INDEX.forEach(entry => {
    const full = byId[entry.id];
    if (full) {
      entry.content = full.content || "";
      if (full.source) entry.source = full.source;
      if (full.addedDate) entry.addedDate = full.addedDate;
      if (typeof STORY_META !== "undefined" && STORY_META[entry.id]) {
        const meta = STORY_META[entry.id];
        if (entry.content && meta.wordCount === 0) {
          meta.wordCount = entry.content.trim().split(/\s+/).filter(Boolean).length;
        }
      }
    }
  });
}

function resolveCollectionInfo(storyOrAuthor) {
  const author = typeof storyOrAuthor === "string"
    ? storyOrAuthor
    : (storyOrAuthor && storyOrAuthor.author);
  if (typeof COLLECTION_FILE_MAP !== "undefined" && author && COLLECTION_FILE_MAP[author]) {
    return COLLECTION_FILE_MAP[author];
  }
  return null;
}

function loadCollectionChunk(collectionInfo) {
  if (!collectionInfo || !collectionInfo.slug) return Promise.resolve();
  const slug = collectionInfo.slug;
  if (loadedCollectionSlugs.has(slug)) return Promise.resolve();
  if (pendingCollectionPromises[slug]) return pendingCollectionPromises[slug];

  const promise = (async () => {
    if (typeof window !== "undefined" && window.location && window.location.protocol === "file:") {
      await new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = `stories/${collectionInfo.file}`;
        s.onload = () => {
          const arr = readGlobalCollectionByVar(collectionInfo.varName);
          if (arr) hydrateStoriesFromArray(arr);
          loadedCollectionSlugs.add(slug);
          resolve();
        };
        s.onerror = () => resolve();
        document.head.appendChild(s);
      });
      return;
    }

    const basePrefix = (typeof window !== "undefined" && window.RETROSTORIES_BASE_PREFIX) || "./";
    const resp = await fetch(`${basePrefix}data/collections/${slug}.json`);
    if (resp && resp.ok) {
      const rows = await resp.json();
      hydrateStoriesFromArray(rows);
      loadedCollectionSlugs.add(slug);
    }
  })().catch(() => {}).finally(() => {
    delete pendingCollectionPromises[slug];
  });

  pendingCollectionPromises[slug] = promise;
  return promise;
}

async function ensureStoryContentLoaded(storyObj) {
  if (!storyObj) return storyObj;
  if (storyObj.content && storyObj.content.length > 0) return storyObj;
  const info = resolveCollectionInfo(storyObj);
  if (info) {
    await loadCollectionChunk(info);
  }
  return storyObj;
}

async function ensureCollectionLoadedByAuthor(authorName) {
  const info = resolveCollectionInfo(authorName);
  if (info) {
    await loadCollectionChunk(info);
  }
}

let allSearchPromise = null;
function ensureAllCollectionsLoadedForSearch() {
  if (typeof COLLECTION_FILE_MAP === "undefined") return Promise.resolve();
  const entries = Object.values(COLLECTION_FILE_MAP);
  const missing = entries.filter(c => !loadedCollectionSlugs.has(c.slug));
  if (missing.length === 0) return Promise.resolve();
  if (allSearchPromise) return allSearchPromise;
  allSearchPromise = Promise.all(missing.map(c => loadCollectionChunk(c)))
    .finally(() => { allSearchPromise = null; });
  return allSearchPromise;
}
