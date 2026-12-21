# RetroStories — E-Ink Monochrome Archive

A quiet, distraction-free digital archive of **1,055 short stories and wisdom tales** across **18 spiritual, philosophical, and world folklore traditions**, designed with a minimalist monochrome e-ink aesthetic.

Because stories load as local JavaScript data modules via `stories-index.js`, you can run the archive locally simply by opening `index.html` in any browser, host it directly on GitHub Pages, or install it as an **offline-capable Progressive Web App (PWA)**.

---

## Collections (1,055 Stories Across 18 Traditions)

- **Original Archive (455 stories):** Zen (`110`), Mulla Nasruddin (`150`), Osho (`83`), Aesop (`82`), Sadhguru (`28`), J. Krishnamurti (`2`)
- **World Traditions & Ancient Texts (600 stories — 50 per collection):**
  Jataka Tales, Panchatantra, Vikram and Betal, Sufi Stories, Taoist Stories, African Folktales, Japanese Wisdom Stories, Hasidic Tales, Bible & Torah Stories, Mahabharata Stories, Ramayana Stories, and Upanishad Stories — each with per-story historical edition citations and copyright/license records in the built-in **[ SOURCES ]** directory.

---

## Key Features

- **Offline-First PWA & E-Ink Reader:** Installable on desktop and mobile (`manifest.webmanifest` + Service Worker caching all `1,055` stories for full offline reading), three contrast themes (**Light paper**, **Yellow ambient**, and **Dark contrast**), **Full-Screen reading mode (`F`)**, Serif / Sans / Mono typography cycling, multi-select Category Groups (`Indian Wisdom`, `Zen & Taoism`, `World Folklore`, `Ancient Scriptures`), length filters (`<1m` / `mid` / `deep` with live word-count sorting `[ SORT ]`), compact **Dropdown Filters** (Tradition, Region, Time, Theme, Mood, Author) synced with interactive **Bottom Story Tags**, Discovery Views (`Recently Added`, `Unread`, `Recently Read`, `Wisdom of the Day`, `Surprise Me`), Balanced Tradition Discovery (`[ BALANCE: ON/OFF ]`), manual & threshold-based reading history (`Mark as Read/Unread`, `Clear History`), Copy Story Link & Share controls, and distraction-free `@media print` output.
- **Instant Search & Navigation:** Full-text search across titles, traditions, and bodies, keyboard navigation (`ArrowLeft` / `ArrowRight` for stories, `F` for full screen, `Esc` to close modals/search/full screen), URL persistence (`?story=<id>`), and non-repeating random unread selection.
- **Source Transparency:** Every curated tale links to its historical edition, translator/compiler, and public-domain or Creative Commons license terms.

---

## Adding a New Story

Stories live as JSON arrays inside `stories/*.js` and are aggregated by `stories-index.js`.

```javascript
{
  "id": "unique-story-slug",
  "title": "Story Title",
  "author": "Collection Name",
  "category": "flash", // "flash" (<150 words), "mid" (150–500 words), or "deep" (>500 words)
  "content": "First paragraph.\n\nSecond paragraph.",
  "source": {
    "tradition": "Tradition Name",
    "book": "Book or Scripture Title",
    "authorOrCompiler": "Author or Compiler",
    "translator": "Translator (if applicable)",
    "publication": "Publisher & Year",
    "library": "Archive / Repository",
    "url": "https://...",
    "storyRef": "Book / Chapter / Section",
    "copyright": "Public domain / CC license status",
    "attributionNote": "Brief provenance note"
  }
}
```

Readers can also click **`[ ADD STORY ]`** in the app header to generate a preformatted entry and submit via GitHub Issues or Web3Forms.
