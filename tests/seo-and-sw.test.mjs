import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..");

test("Required GitHub Pages SEO & deployment files exist and are populated", () => {
  for (const f of ["sitemap.xml", "robots.txt", "404.html", ".nojekyll"]) {
    assert.ok(fs.existsSync(path.join(root, f)), `Missing ${f}`);
  }
  const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
  assert.match(robots, /Sitemap:\s+https:\/\/worstcod\.github\.io\/stories\.github\.io\/sitemap\.xml/);
  assert.match(robots, /Disallow:\s+\/tools\//);
});

test("sitemap.xml contains homepage, 18 collection pages, and all 1,055 story URLs pointing to existing HTML files", () => {
  const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>(https:\/\/worstcod\.github\.io\/stories\.github\.io\/[^<]*)<\/loc>/g)].map(m => m[1]);
  assert.equal(locs.length, 1074);

  for (const loc of locs) {
    const rel = loc.replace("https://worstcod.github.io/stories.github.io/", "");
    const targetPath = rel ? path.join(root, rel, "index.html") : path.join(root, "index.html");
    assert.ok(fs.existsSync(targetPath), `Missing static HTML file for sitemap URL: ${loc}`);
  }
});

test("Generated static story and collection HTML pages include canonical links, JSON-LD, and relative CSS paths", () => {
  const zenColHtml = fs.readFileSync(path.join(root, "stories", "zen", "index.html"), "utf8");
  assert.match(zenColHtml, /<link rel="canonical" href="https:\/\/worstcod\.github\.io\/stories\.github\.io\/stories\/zen\/">/);
  assert.match(zenColHtml, /href="\.\.\/\.\.\/style\.css"/);

  const zenStorySlug = fs.readdirSync(path.join(root, "stories", "zen"), { withFileTypes: true })
    .find(d => d.isDirectory())?.name;
  assert.ok(zenStorySlug, "Expected at least one story folder under stories/zen");

  const sampleHtml = fs.readFileSync(path.join(root, "stories", "zen", zenStorySlug, "index.html"), "utf8");
  assert.match(sampleHtml, new RegExp(`<link rel="canonical" href="https://worstcod\\.github\\.io/stories\\.github\\.io/stories/zen/${zenStorySlug}/">`));
  assert.match(sampleHtml, /href="\.\.\/\.\.\/\.\.\/style\.css"/);
  const ld = sampleHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ld, "Missing JSON-LD block");
  const parsed = JSON.parse(ld[1]);
  assert.equal(parsed["@type"], "ShortStory");
  assert.ok(parsed.wordCount > 10);
});

test("Service Worker precache asset lists reference only existing files on disk", () => {
  const swCode = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const ctx = {
    self: { addEventListener: () => {} },
    caches: {},
    URL,
    Response: class {}
  };
  vm.createContext(ctx);
  vm.runInContext(swCode + "\nthis.__ASSETS = { CORE_ASSETS, COLLECTION_DATA_ASSETS };", ctx);
  const allAssets = [...ctx.__ASSETS.CORE_ASSETS, ...ctx.__ASSETS.COLLECTION_DATA_ASSETS];
  for (const asset of allAssets) {
    const clean = asset.replace(/^\.\//, "");
    const fp = clean ? path.join(root, clean) : path.join(root, "index.html");
    assert.ok(fs.existsSync(fp), `SW precache references missing file: ${asset}`);
  }
});
