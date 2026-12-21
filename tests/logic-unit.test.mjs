import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");

const {
  clampFontScale,
  parseReadingHistoryPayload,
  parseBookmarksPayload,
  cssEscapeSafe
} = require(path.join(root, "js", "storage.js"));

const {
  getWordLengthCategory,
  formatReadTime,
  getFilteredStories,
  computeFacetAvailability
} = require(path.join(root, "js", "filters.js"));

const {
  getLocalDateKey,
  hashDateString,
  fisherYatesShuffle
} = require(path.join(root, "js", "discovery.js"));

test("Font scale clamping stays within accessible e-ink bounds [0.75..1.45]", () => {
  assert.equal(clampFontScale(0.2), 0.75);
  assert.equal(clampFontScale(3.5), 1.45);
  assert.equal(clampFontScale("abc"), 1.0);
  assert.equal(clampFontScale(1.1), 1.1);
});

test("Reading history & bookmarks parsers survive missing or corrupted localStorage JSON", () => {
  assert.deepEqual(parseReadingHistoryPayload("{corrupt json", null), {});
  assert.deepEqual(parseReadingHistoryPayload("[]", null), {});
  const migrated = parseReadingHistoryPayload(null, '["id-1","id-2","",123]');
  assert.ok(migrated["id-1"] && migrated["id-2"]);
  assert.equal(Object.keys(migrated).length, 2);

  assert.deepEqual(parseBookmarksPayload("{bad"), []);
  assert.deepEqual(parseBookmarksPayload('{"not":"array"}'), []);
  assert.deepEqual(parseBookmarksPayload('["a","b","a","",42]'), ["a", "b"]);
});

test("CSS selector escaping neutralizes special characters safely", () => {
  const escaped = cssEscapeSafe('foo"bar]baz');
  assert.ok(!escaped.includes('"') || escaped.includes('\\"'));
});

test("Word-count bucket classification matches length tabs cleanly", () => {
  assert.equal(getWordLengthCategory(100), "flash");
  assert.equal(getWordLengthCategory(149), "flash");
  assert.equal(getWordLengthCategory(150), "mid");
  assert.equal(getWordLengthCategory(500), "mid");
  assert.equal(getWordLengthCategory(501), "deep");
  assert.equal(formatReadTime(80, false), "< 1 min read");
  assert.equal(formatReadTime(400, true), "2m");
});

test("Deterministic daily story hashing stays constant for a date and shifts across dates", () => {
  const k1 = getLocalDateKey(new Date(2026, 11, 21));
  const k2 = getLocalDateKey(new Date(2026, 11, 22));
  assert.equal(k1, "2026-12-21");
  assert.equal(hashDateString(k1), hashDateString(k1));
  assert.notEqual(hashDateString(k1), hashDateString(k2));
});

test("Fisher-Yates shuffle preserves elements and spreads uniformly without Osho bias", () => {
  const arr = ["a", "b", "c", "d"];
  const firstCounts = { a: 0, b: 0, c: 0, d: 0 };
  for (let i = 0; i < 800; i++) {
    const out = fisherYatesShuffle(arr);
    assert.equal(out.length, 4);
    firstCounts[out[0]]++;
  }
  for (const k of arr) {
    assert.ok(firstCounts[k] > 120 && firstCounts[k] < 280, `Uniform expectation failed for ${k}: ${firstCounts[k]}`);
  }
});

test("story-meta metadata engine normalizes manifest items cleanly", () => {
  const metaCode = fs.readFileSync(path.join(root, "story-meta.js"), "utf8");
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(metaCode + "\nthis.__B = buildStoryMetadataIndex;", ctx);
  const idx = ctx.__B([
    { id: "s1", title: "Tea Cup", author: "Zen", wordCount: 95, content: "" },
    { id: "s2", title: "Ekalavya", author: "Mahabharata Stories", wordCount: 240, addedDate: "2026-12-21T02:29:12+05:30", content: "" }
  ]);
  assert.equal(idx.s1.region, "Japan");
  assert.equal(idx.s1.lengthCategory, "flash");
  assert.equal(idx.s1.addedDate, null);
  assert.equal(idx.s2.region, "India");
  assert.equal(idx.s2.readTimeBucket, "3");
});

test("Faceted filter soundness: mutually exclusive across disjoint domains, mutually inclusive within compatible options", () => {
  const manifestCode = fs.readFileSync(path.join(root, "data", "stories-manifest.js"), "utf8");
  const metaCode = fs.readFileSync(path.join(root, "story-meta.js"), "utf8");
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(
    manifestCode + "\n" + metaCode + "\nthis.__D = { STORIES_INDEX, STORY_GROUPS, meta: buildStoryMetadataIndex(STORIES_INDEX) };",
    ctx
  );
  const { STORIES_INDEX, STORY_GROUPS, meta } = ctx.__D;

  const baseState = () => ({
    activeGroups: [],
    activeLengths: [],
    activeTraditions: [],
    activeRegions: [],
    activeReadTimes: [],
    activeThemes: [],
    activeMoods: [],
    activeAuthorTypes: [],
    activeViews: [],
    unreadOnly: false,
    sortOrder: "default",
    readingHistory: {},
    searchQuery: ""
  });

  // 1. Selecting Region = Africa must make Indian stories/traditions (e.g. Jataka Tales, Indian Wisdom) unavailable (count = 0)
  const stAfrica = baseState();
  stAfrica.activeRegions = ["Africa"];
  const avAfrica = computeFacetAvailability({
    stories: STORIES_INDEX,
    metaMap: meta,
    stateObj: stAfrica,
    groupsList: STORY_GROUPS
  });
  assert.equal(avAfrica.allCount, 50);
  assert.equal(avAfrica.traditions["African Folktales"], 50);
  assert.equal(avAfrica.traditions["Jataka Tales"] || 0, 0);
  assert.equal(avAfrica.traditions["Mahabharata Stories"] || 0, 0);
  assert.equal(avAfrica.groups["indian-wisdom"], 0);
  assert.equal(avAfrica.groups["zen-taoism"], 0);
  assert.equal(avAfrica.groups["ancient-scriptures"], 0);
  assert.equal(avAfrica.groups["world-folklore"], 50);

  // Within Region itself (disjunctive), India remains selectable so user can do Africa OR India cleanly
  assert.ok(avAfrica.regions["India"] > 0);
  const stAfricaOrIndia = baseState();
  stAfricaOrIndia.activeRegions = ["Africa", "India"];
  const avBoth = computeFacetAvailability({
    stories: STORIES_INDEX,
    metaMap: meta,
    stateObj: stAfricaOrIndia,
    groupsList: STORY_GROUPS
  });
  assert.equal(avBoth.traditions["African Folktales"], 50);
  assert.equal(avBoth.traditions["Jataka Tales"], 50);

  // 2. Selecting Tradition = African Folktales excludes India/Japan/China & Indian Wisdom group
  const stAfTrad = baseState();
  stAfTrad.activeTraditions = ["African Folktales"];
  const avAfTrad = computeFacetAvailability({
    stories: STORIES_INDEX,
    metaMap: meta,
    stateObj: stAfTrad,
    groupsList: STORY_GROUPS
  });
  assert.equal(avAfTrad.regions["Africa"], 50);
  assert.equal(avAfTrad.regions["India"] || 0, 0);
  assert.equal(avAfTrad.groups["indian-wisdom"], 0);

  // 3. Selecting Mulla Nasruddin (all 100-101w undated) locks out MID, DEEP, and RECENTLY ADDED
  const stNasruddin = baseState();
  stNasruddin.activeTraditions = ["Mulla Nasruddin"];
  const avNas = computeFacetAvailability({
    stories: STORIES_INDEX,
    metaMap: meta,
    stateObj: stNasruddin,
    groupsList: STORY_GROUPS
  });
  assert.equal(avNas.lengths.flash, 150);
  assert.equal(avNas.lengths.mid, 0);
  assert.equal(avNas.lengths.deep, 0);
  assert.equal(avNas.views.recent, 0);
});
