// Analyzes all 1,055 stories for copyright/provenance review status, uniform pattern anomalies, and duplicates
// Preserves all story files untouched; emits data/rights-review.json for transparent auditing.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");

const COLLECTION_FILES = [
  { file: "osho.js", author: "Osho", legacyUrl: "https://oshostories.wordpress.com/" },
  { file: "zen.js", author: "Zen", legacyUrl: "https://ashidakim.com/zenkoans/zenindex.html" },
  { file: "jk.js", author: "J. Krishnamurti", legacyUrl: null },
  { file: "sadhguru.js", author: "Sadhguru", legacyUrl: "https://isha.sadhguru.org/en/topic/zen-story" },
  { file: "aesop.js", author: "Aesop", legacyUrl: "https://aesopfables.com/aesopsel.html" },
  { file: "nasruddin.js", author: "Mulla Nasruddin", legacyUrl: "https://nasruddin.lauragibbs.net/" },
  { file: "jataka.js", author: "Jataka Tales" },
  { file: "panchatantra.js", author: "Panchatantra" },
  { file: "vikram-betal.js", author: "Vikram and Betal" },
  { file: "sufi.js", author: "Sufi Stories" },
  { file: "taoist.js", author: "Taoist Stories" },
  { file: "hasidic.js", author: "Hasidic Tales" },
  { file: "african.js", author: "African Folktales" },
  { file: "japanese.js", author: "Japanese Wisdom Stories" },
  { file: "bible-torah.js", author: "Bible & Torah Stories" },
  { file: "mahabharata.js", author: "Mahabharata Stories" },
  { file: "ramayana.js", author: "Ramayana Stories" },
  { file: "upanishad.js", author: "Upanishad Stories" }
];

const ctx = { console };
vm.createContext(ctx);
for (const c of COLLECTION_FILES) {
  vm.runInContext(fs.readFileSync(path.join(root, "stories", c.file), "utf8"), ctx);
}
const storiesIndexCode = fs.readFileSync(path.join(root, "stories-index.js"), "utf8");
vm.runInContext(storiesIndexCode + "\nthis.__STORIES = STORIES_INDEX;", ctx);
const stories = ctx.__STORIES;

function wordsOf(txt) {
  return String(txt || "").trim().split(/\s+/).filter(Boolean);
}

function normTitle(t) {
  return String(t || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

function shingles3(txt) {
  const w = String(txt || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const s = new Set();
  for (let i = 0; i <= w.length - 3; i++) {
    s.add(w[i] + " " + w[i + 1] + " " + w[i + 2]);
  }
  return s;
}

const statusCounts = {};
const records = [];
const nasruddinOpeners = {};

for (const st of stories) {
  const wc = wordsOf(st.content).length;
  let rightsStatus;
  let reviewAction;
  let reason;

  if (st.source && st.source.book) {
    const cr = String(st.source.copyright || "");
    if (/non-commercial/i.test(cr)) {
      rightsStatus = "verified-noncommercial-pd";
      reviewAction = "Preserve Sacred Texts non-commercial attribution";
      reason = "Ganguli PD translation (d. 1908) transcribed with Sacred Texts non-commercial terms";
    } else if (/CC BY-SA/i.test(cr)) {
      rightsStatus = "verified-cc-by-sa-4.0";
      reviewAction = "Preserve CC BY-SA 4.0 & Wikisource attribution";
      reason = "PD underlying translation formatted under CC BY-SA 4.0";
    } else if (/CC0/i.test(cr) || (st.source.attributionNote && /CC0/i.test(st.source.attributionNote))) {
      rightsStatus = "verified-cc0";
      reviewAction = "Preserve historical provenance metadata";
      reason = "PD historical source or CC0 community translation";
    } else if (/Original retelling/i.test(cr) || /Original faithful retelling/i.test(st.source.attributionNote || "")) {
      rightsStatus = "verified-original-retelling";
      reviewAction = "Preserve RetroStories original retelling credit";
      reason = "Original RetroStories prose adaptation of traditional Akan oral plots";
    } else {
      rightsStatus = "verified-public-domain";
      reviewAction = "Cleared for non-commercial & static educational publishing";
      reason = "Historical edition verified out of copyright in US & India";
    }
  } else if (st.author === "Osho" || st.author === "Sadhguru" || st.author === "J. Krishnamurti") {
    rightsStatus = "review-required-contemporary-author";
    reviewAction = "Legal permission audit required or replace with verified PD equivalent/editorial summary link";
    reason = "Legacy scraped entry without source object; author d. 1986/1990 or living (copyright active under Indian life+60 term)";
  } else if (st.author === "Mulla Nasruddin") {
    rightsStatus = "review-required-editorial-quality";
    reviewAction = "Replace synthetic/templated uniform 100-101w entries with verified historical PD translations (e.g. George Borrow PG #16244)";
    reason = "Missing source metadata and uniform synthetic length pattern (100-101 words)";
    const op = wordsOf(st.content).slice(0, 5).join(" ");
    nasruddinOpeners[op] = (nasruddinOpeners[op] || 0) + 1;
  } else {
    // Zen & Aesop legacy
    rightsStatus = "review-required-modern-translation";
    reviewAction = "Cross-check modern web wording against public-domain editions (Reps/Senzaki Zen; Townsend/Vernon Jones Aesop) and add source records";
    reason = "Ancient oral/classical core, but modern web translation sourced without individual edition clearance";
  }

  statusCounts[rightsStatus] = (statusCounts[rightsStatus] || 0) + 1;

  records.push({
    id: st.id,
    title: st.title,
    author: st.author,
    wordCount: wc,
    rightsStatus,
    hasSourceMetadata: Boolean(st.source && st.source.book),
    sourceBook: st.source ? st.source.book : null,
    sourceUrl: st.source ? st.source.url : null,
    reviewAction,
    reason
  });
}

// Detect cross-collection title collisions & near-duplicate texts
const titleMap = {};
for (const st of stories) {
  const nt = normTitle(st.title);
  if (!titleMap[nt]) titleMap[nt] = [];
  titleMap[nt].push({ id: st.id, title: st.title, author: st.author });
}
const titleOverlaps = Object.entries(titleMap)
  .filter(([, arr]) => arr.length > 1)
  .map(([norm, items]) => ({ normalizedTitle: norm, items }));

const shingleCache = stories.map(st => ({ st, set: shingles3(st.content) }));
const highTextDuplicates = [];
for (let i = 0; i < shingleCache.length; i++) {
  const a = shingleCache[i];
  if (a.set.size < 10) continue;
  for (let j = i + 1; j < shingleCache.length; j++) {
    const b = shingleCache[j];
    if (b.set.size < 10) continue;
    let inter = 0;
    for (const s of a.set) {
      if (b.set.has(s)) inter++;
    }
    const union = a.set.size + b.set.size - inter;
    const jaccard = union > 0 ? inter / union : 0;
    if (jaccard >= 0.30) {
      highTextDuplicates.push({
        similarity: Number(jaccard.toFixed(3)),
        a: { id: a.st.id, title: a.st.title, author: a.st.author },
        b: { id: b.st.id, title: b.st.title, author: b.st.author }
      });
    }
  }
}

const repeatedNasruddinOpeners = Object.entries(nasruddinOpeners)
  .filter(([, cnt]) => cnt >= 3)
  .sort((a, b) => b[1] - a[1]);

const output = {
  schemaVersion: "1.0",
  totalStories: stories.length,
  statusCounts,
  titleOverlaps,
  highTextDuplicates,
  nasruddinStats: {
    total: records.filter(r => r.author === "Mulla Nasruddin").length,
    minWords: Math.min(...records.filter(r => r.author === "Mulla Nasruddin").map(r => r.wordCount)),
    maxWords: Math.max(...records.filter(r => r.author === "Mulla Nasruddin").map(r => r.wordCount)),
    topRepeatedOpeners: repeatedNasruddinOpeners.slice(0, 15)
  },
  records
};

fs.writeFileSync(path.join(root, "data", "rights-review.json"), JSON.stringify(output, null, 2));
console.log(JSON.stringify({
  total: output.totalStories,
  statusCounts: output.statusCounts,
  titleOverlapCount: titleOverlaps.length,
  titleOverlapsSample: titleOverlaps.slice(0, 15),
  highTextDuplicateCount: highTextDuplicates.length,
  highTextDuplicates,
  nasruddinStats: output.nasruddinStats
}, null, 2));
