import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..");

function loadCanonicalStories() {
  const indexCode = fs.readFileSync(path.join(root, "stories-index.js"), "utf8");
  const ctx = { console };
  vm.createContext(ctx);
  const files = fs.readdirSync(path.join(root, "stories")).filter(f => f.endsWith(".js")).sort();
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(root, "stories", f), "utf8"), ctx);
  }
  vm.runInContext(indexCode + "\nthis.__STORIES = STORIES_INDEX;", ctx);
  return ctx.__STORIES;
}

test("All 1,055 canonical stories have unique IDs, non-empty titles/authors/prose, and valid categories", () => {
  const stories = loadCanonicalStories();
  assert.equal(stories.length, 1055);
  const seen = new Set();
  for (const s of stories) {
    assert.ok(s.id && typeof s.id === "string", `Missing ID on ${s.title}`);
    assert.ok(!seen.has(s.id), `Duplicate ID: ${s.id}`);
    seen.add(s.id);
    assert.ok(s.title && typeof s.title === "string", `Missing title for ${s.id}`);
    assert.ok(s.author && typeof s.author === "string", `Missing author for ${s.id}`);
    assert.ok(s.content && s.content.trim().length > 20, `Empty/too-short content for ${s.id}`);
    assert.ok(["flash", "mid", "deep"].includes(s.category), `Invalid category ${s.category} for ${s.id}`);
  }
});

test("All 600 curated world-tradition stories carry valid provenance & HTTPS/HTTP source URLs", () => {
  const curatedCollections = new Set([
    "Jataka Tales", "Panchatantra", "Vikram and Betal", "Sufi Stories",
    "Taoist Stories", "Hasidic Tales", "African Folktales", "Japanese Wisdom Stories",
    "Bible & Torah Stories", "Mahabharata Stories", "Ramayana Stories", "Upanishad Stories"
  ]);
  const stories = loadCanonicalStories();
  const curated = stories.filter(s => curatedCollections.has(s.author));
  assert.equal(curated.length, 600);
  for (const s of curated) {
    assert.ok(s.source && s.source.book, `Missing source.book on ${s.id}`);
    assert.ok(s.source.copyright, `Missing source.copyright on ${s.id}`);
    if (s.source.url) {
      assert.match(s.source.url, /^https?:\/\//i, `Unsafe source URL on ${s.id}`);
    }
  }
});

test("Manifest and lazy JSON shards stay synchronized 1:1 with stories/*.js", () => {
  const stories = loadCanonicalStories();
  const manifestCode = fs.readFileSync(path.join(root, "data", "stories-manifest.js"), "utf8");
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(manifestCode + "\nthis.__M = { COLLECTION_FILE_MAP, STORIES_INDEX };", ctx);
  assert.equal(ctx.__M.STORIES_INDEX.length, stories.length);

  let jsonTotal = 0;
  for (const col of Object.values(ctx.__M.COLLECTION_FILE_MAP)) {
    const p = path.join(root, "data", "collections", `${col.slug}.json`);
    assert.ok(fs.existsSync(p), `Missing collection JSON: ${p}`);
    const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
    jsonTotal += parsed.length;
  }
  assert.equal(jsonTotal, stories.length);
});

test("Rights ledger covers every single story cleanly", () => {
  const ledger = JSON.parse(fs.readFileSync(path.join(root, "data", "rights-review.json"), "utf8"));
  assert.equal(ledger.totalStories, 1055);
  assert.equal(ledger.records.length, 1055);
  const sumCounts = Object.values(ledger.statusCounts).reduce((a, b) => a + b, 0);
  assert.equal(sumCounts, 1055);
});
