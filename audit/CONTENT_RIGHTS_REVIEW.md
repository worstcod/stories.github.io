# Content Quality & Copyright Review Ledger — RetroStories

**Audit & Script Date:** 2026-12-21  
**Generated Registry:** `data/rights-review.json` (`scripts/analyze-content-rights.cjs`)  
**Policy Followed:** Per Section 14, **zero original stories were deleted, altered, or rewritten to obscure origin**. All `1,055` records are preserved intact and categorized transparently into verified vs. review-required provenance tiers.

---

## 1. Archive-Wide Rights Breakdown (`1,055` Stories)

| Rights-Review Classification | Story Count | Share | Collections Covered | Governing Condition / Action Required |
|---|---:|---:|---|---|
| **`verified-public-domain`** | **`430`** | `40.8%` | Jataka (`50`), Panchatantra (`50`), Vikram & Betal (`50`), Sufi (`50`), Taoist (`50`), African (`46`), Japanese (`50`), Hasidic (`38`), Bible & Torah (`50`), Upanishad (`45`), Ramayana (`11` PG/out-of-copyright refs) *(note overlap breakdown below)* | Historical translations/compilations verified public domain in US & India (`life+60` expired). Cleared for static non-commercial archive. |
| **`verified-cc-by-sa-4.0`** | **`110`** | `10.4%` | Panchatantra, Ramayana, Taoist, Hasidic (Wikisource transcriptions/editions) | Retain Wikisource Contributors attribution & CC BY-SA 4.0 ShareAlike notices (already present in Sources & story footers). |
| **`verified-noncommercial-pd`** | **`50`** | `4.7%` | Mahabharata Stories (`50`) | Kisari Mohan Ganguli (d. `1908`) translation; preserve Internet Sacred Text Archive non-commercial attribution terms intact. |
| **`verified-cc0`** | **`6`** | `0.6%` | Hasidic (`Shivchei HaBesht`, `Chayei Moharan`, `Keter Shem Tov` via Sefaria CC0) | Public domain dedication preserved with provenance metadata. |
| **`verified-original-retelling`** | **`4`** | `0.4%` | African Folktales (`4` Akan Anansi plots based on Barker & Sinclair where Sinclair's death date is unverified for India) | Original RetroStories adaptations clearly labeled as retellings to avoid uncertain modern translation claims. |
| **`review-required-contemporary-author`** | **`113`** | `10.7%` | **Osho** (`83`), **Sadhguru** (`28`), **J. Krishnamurti** (`2`) | **Legal Review Needed:** Missing individual provenance objects; Osho (d. `1990`), Krishnamurti (d. `1986`), and Sadhguru (living) remain under copyright in India (`life+60`). Historical blog URLs (`oshostories.wordpress.com`, `oshonews.com`, `isha.sadhguru.org`) lack explicit republishing licenses. **Do not redistribute as PD; seek permission, link externally, or replace with licensed/summary texts.** |
| **`review-required-modern-translation`** | **`192`** | `18.2%` | **Zen** (`110`), **Aesop** (`82`) | **Translation Clearance Needed:** Underlying Zen koans & Aesopic plots are ancient, **but** existing wording originated from modern websites (`ashidakim.com`, `sotozen.com`, `aesopfables.com`, `americanliterature.com`) without verified PD translator citations. Recommend auditing/swapping text to documented PD editions (e.g., Nyogen Senzaki / Paul Reps public-domain editions or Thomas James / George Fyler Townsend / V. S. Vernon Jones Aesop translations). |
| **`review-required-editorial-quality`** | **`150`** | `14.2%` | **Mulla Nasruddin** (`150`) | **Editorial Quality & Provenance Review Needed:** Every single story is strictly **`100` or `101` words** (`min: 100, max: 101`), lacking individual source citations and containing templated narrative openings (`"Nasruddin and his friends were"` `×3`). Recommend replacing templated entries incrementally with varied authentic historical folklore editions (such as George Borrow's *The Turkish Jester*, 1884, PG `#16244`). |
| **Total Audited** | **`1,055`** | **`100%`** | **18 Collections** | **600 Verified (56.9%) / 455 Flagged for Manual Review (43.1%)** |

---

## 2. Duplicate, Overlap & Pattern Inspection (`analyze-content-rights.cjs`)

1. **Normalized Title Overlap Scan (`1,055` entries):** **`0` exact normalized title duplicates** detected across all 18 files.
2. **Pairwise Full-Text 3-Shingle Similarity Scan (`~556,000` pairs):** **`0` high text overlaps** at Jaccard similarity threshold `>= 0.30` (confirming prior manual curation avoided copying verbatim passages across new and legacy collections).
3. **`nasruddin.js` Uniformity Confirmation:** Confirmed `total = 150`, `minWords = 100`, `maxWords = 101`, demonstrating artificial fixed-length normalization requiring gradual authentic restoration.
4. **Legacy Title / Hygiene Items Logged Preserved (For Future Cleanup PR):**
   - `osho-scraped-you-have-stolen-my-heart`: contains modern emoji `💓` out of place in e-ink typography.
   - `osho-scraped-begging-from-a-begger`: spelling typo `begger` (`beggar`).
   - `jk.js` extreme small size (`2` stories vs `28`–`150` elsewhere).

---

## 3. Automated Content Validation Gate Enforced
- `tests/validate-stories.test.mjs` enforces on every CI run (`npm test`):
  - Unique non-empty `id` across all `1,055` stories (`0` regressions permitted).
  - Mandatory `source.book`, `source.copyright`, and `^https?://` URL validation across all `600` curated tradition records.
  - Complete `1,055`-record tracking inside `data/rights-review.json`.
- **Verification Status:** **FIXED AND VERIFIED** *(Rights ledger complete and automated validator active; manual replacement/permission clearance of the `455` legacy items is cleanly **DEFERRED** pending owner content curation per Section 14's non-destructive directive)*.
