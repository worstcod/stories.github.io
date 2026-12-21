# Content Quality & Copyright Compliance Report — RetroStories

**Audit Date:** 2026-12-21  
**Dataset Audited:** `1,055` stories (`308,808` total words, `293` words average) across `18` JavaScript modules in `stories/*.js` + Sources Directory in `index.html`.

**Content Quality Score:** `74 / 100` *(High rigor across 600 newly curated public-domain stories; serious provenance and quality debt across 455 legacy entries)*

---

## 1. Complete 18-Collection Inventory Matrix

| # | Collection | File | Stories | Flash (`<150w`) | Mid (`150–450w`) | Deep (`>450w`) | Min / Max Words | Total Words | `source` Obj | `addedDate` |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Osho** | `osho.js` | `83` | `2` | `60` | `21` | `69` / `2830` | `36,933` | `0 / 83` | `0 / 83` |
| 2 | **Zen** | `zen.js` | `110` | `56` | `43` | `11` | `41` / `1339` | `24,852` | `0 / 110` | `0 / 110` |
| 3 | **J. Krishnamurti** | `jk.js` | `2` | `1` | `1` | `0` | `110` / `199` | `309` | `0 / 2` | `0 / 2` |
| 4 | **Sadhguru** | `sadhguru.js` | `28` | `0` | `16` | `12` | `167` / `1309` | `14,715` | `0 / 28` | `0 / 28` |
| 5 | **Aesop** | `aesop.js` | `82` | `53` | `29` | `0` | `44` / `394` | `11,490` | `0 / 82` | `0 / 82` |
| 6 | **Mulla Nasruddin** | `nasruddin.js` | `150` | **`150`** | `0` | `0` | **`100` / `101`** | `15,002` | `0 / 150` | `0 / 150` |
| 7 | **Jataka Tales** | `jataka.js` | `50` | `0` | `31` | `19` | `194` / `1120` | `22,471` | `50 / 50` | `50 / 50` |
| 8 | **Panchatantra** | `panchatantra.js` | `50` | `0` | `38` | `12` | `185` / `852` | `19,052` | `50 / 50` | `50 / 50` |
| 9 | **Vikram and Betal** | `vikram-betal.js` | `50` | `0` | `31` | `19` | `173` / `1535` | `27,713` | `50 / 50` | `50 / 50` |
| 10 | **Sufi Stories** | `sufi.js` | `50` | `11` | `38` | `1` | `70` / `637` | `9,936` | `50 / 50` | `50 / 50` |
| 11 | **Taoist Stories** | `taoist.js` | `50` | `13` | `34` | `3` | `87` / `583` | `10,507` | `50 / 50` | `50 / 50` |
| 12 | **Hasidic Tales** | `hasidic.js` | `50` | `4` | `28` | `18` | `101` / `2684` | `33,886` | `50 / 50` | `50 / 50` |
| 13 | **African Folktales** | `african.js` | `50` | `1` | `42` | `7` | `131` / `1458` | `16,785` | `50 / 50` | `50 / 50` |
| 14 | **Japanese Wisdom Stories** | `japanese.js` | `50` | `13` | `26` | `11` | `89` / `2602` | `19,551` | `50 / 50` | `50 / 50` |
| 15 | **Bible & Torah Stories** | `bible-torah.js` | `50` | `9` | `39` | `2` | `71` / `509` | `13,143` | `50 / 50` | `50 / 50` |
| 16 | **Mahabharata Stories** | `mahabharata.js` | `50` | `0` | `50` | `0` | `189` / `313` | `12,286` | `50 / 50` | `50 / 50` |
| 17 | **Ramayana Stories** | `ramayana.js` | `50` | `0` | `50` | `0` | `163` / `261` | `10,473` | `50 / 50` | `50 / 50` |
| 18 | **Upanishad Stories** | `upanishad.js` | `50` | `1` | `49` | `0` | `132` / `242` | `9,704` | `50 / 50` | `50 / 50` |
| — | **TOTAL** | **18 Files** | **`1,055`** | **`314`** | **`605`** | **`136`** | **`41` / `2830`** | **`308,808`** | **`600 / 1,055`** | **`600 / 1,055`** |

---

## 2. Structural & Integrity Verification

- **Unique IDs:** `1,055 / 1,055` unique IDs (`0` duplicate IDs, `0` missing IDs).
- **Missing Titles / Empty Content:** `0` across all `1,055` records.
- **Category Sync:** Dynamic word-count classification (`getReadingCategory()`) produces zero category mismatches (`314 + 605 + 136 = 1,055`).

---

## 3. Provenance & Copyright Clearance Audit

### Tier A — Newly Curated Collections (`600` Stories — Collections #7–#18)
- **Full Provenance (`600 / 600`):** Every record includes an explicit `source` object (`bookTitle`, `authorOrCompiler`, `translator`, `publicationYear`, `digitalLibrary`, `sourceUrl`, `licenseStatus`, `storyRef`, `attributionNote`) rendered both inside each reading page footer and inside `#sources-overlay`.
- **Rights Breakdown Verified (`600` curated records):**
  - Public Domain verified (India life+60 & US historical editions): **`596`** stories
  - Wikisource CC BY-SA 4.0 transcription notices preserved: **`110`** stories
  - Smithsonian CC0 metadata preserved: **`6`** stories
  - Internet Sacred Text Archive **Non-Commercial** restriction notice preserved: **`50`** stories (`Mahabharata Stories` — Kisari Mohan Ganguli `1883–1896`, d. `1908`)
  - Modern original retellings cleanly labeled: **`4`** stories
  - Verified git `addedDate` timestamps: **`600 / 600`**
- **Important Legal Note (C1):** Because `50` Mahabharata files reference `sacred-texts.com` transcription conditions (Non-Commercial) and `110` Wikisource transcriptions carry CC BY-SA 4.0 ShareAlike clauses, RetroStories **must remain strictly non-commercial** unless Ganguli/Griffith text is verified directly from plain-PD scans (e.g. Archive.org / Project Gutenberg stripped of non-commercial digital publisher formatting) and CC BY-SA attribution stays intact.

### Tier B — Legacy Collections (`455` Stories — Collections #1–#6) — **CONFIRMED QUALITY & RIGHTS DEBT**
1. **Complete Absence of Per-Story `source` & `addedDate` Metadata (`455 / 455`):**
   - `Osho` (`83`), `Zen` (`110`), `J. Krishnamurti` (`2`), `Sadhguru` (`28`), `Aesop` (`82`), and `Mulla Nasruddin` (`150`) have **zero** story-level `source` records and `addedDate: null` (handled gracefully by omitting unverified dates rather than fabricating dates).
2. **Legacy Web-Scraped Copyright Ambiguity (P1 High Legal Review Required):**
   - `#sources-overlay` (`index.html`) lists modern third-party blogs (`oshostories.wordpress.com`, `oshonews.com`, `ashidakim.com`, `sotozen.com`, `isha.sadhguru.org`, `aesopfables.com`, `americanliterature.com`, `sufism.org`) for the `455` legacy stories **without verifying reproduction permissions** or checking Indian copyright status (Osho d. 1990 — copyright expires `2051` in India; J. Krishnamurti d. 1986 — expires `2047`; Sadhguru — living contemporary author!).
   - These modern proprietary / copyrighted blog transcriptions (`scrape_all.py`) pose actual takedown/copyright risk if published without explicit permission or replacement by verifiable public-domain texts (or brief summary links).
3. **Padded / Synthetic Formulaic Copy in `nasruddin.js` (`150` Stories):**
   - Inspecting word counts shows **every single one of the `150` stories in `Mulla Nasruddin` is `100` or `101` words** (`minW: 100`, `maxW: 101`, `totalWords: 15,002`!), indicating formulaic fixed-length padding or templated rewriting rather than varied authentic folk transcriptions.
4. **Cross-Collection Thematic Echoes:** Manual checks previously flagged `~40` overlapping parable echoes between Osho/Sadhguru legacy anecdotes and classical Zen/Buddhist/Upanishad collections (e.g., Chandogya 6.12 explicitly kept out of Upanishad to avoid duplicating Osho).
5. **Minor Formatting / Title Hygiene Defects:**
   - Modern emoji glyph in strictly retro monochrome archive: `osho-scraped-you-have-stolen-my-heart` (`"You have stolen my heart💓"`).
   - Spelling typo in ID/title: `osho-scraped-begging-from-a-begger` (`begger` -> `beggar`).
   - Imbalance: `J. Krishnamurti` holds only **`2` stories** compared to `50–150` everywhere else.

---

## 4. Recommended Content Governance Process
1. Enforce a JSON/JS schema validator rejecting missing `id`, `title`, `author`, `content`, or missing `source.{bookTitle, digitalLibrary, sourceUrl, licenseStatus}` on new PRs.
2. Perform a legal copyright triage on the `455` legacy stories (`osho.js`, `sadhguru.js`, `jk.js`, `ashidakim`/`sotozen` in `zen.js`, `aesopfables` in `aesop.js`), obtaining permission, linking out instead of reproducing full protected works where required, or migrating to documented public-domain editions (e.g., Townsend/Vernon Jones `Aesop` PD editions).
3. Review & organically replace or trim formulaic `100–101` word templated entries in `nasruddin.js`.
