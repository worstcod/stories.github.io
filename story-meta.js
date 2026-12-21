// RetroStories Metadata Enrichment, Category Groups & Curated Discovery Lists

const STORY_GROUPS = [
  {
    id: "indian-wisdom",
    label: "Indian Wisdom",
    subtitle: "Jataka · Panchatantra · Epics",
    collections: new Set([
      "Jataka Tales",
      "Panchatantra",
      "Vikram and Betal",
      "Mahabharata Stories",
      "Ramayana Stories",
      "Osho",
      "Sadhguru",
      "J. Krishnamurti"
    ])
  },
  {
    id: "zen-taoism",
    label: "Zen & Taoism",
    subtitle: "Koans · Parables · Philosophy",
    collections: new Set([
      "Zen",
      "Taoist Stories"
    ])
  },
  {
    id: "world-folklore",
    label: "World Folklore",
    subtitle: "African · Japanese · Sufi",
    collections: new Set([
      "African Folktales",
      "Japanese Wisdom Stories",
      "Sufi Stories",
      "Mulla Nasruddin",
      "Aesop",
      "Hasidic Tales"
    ])
  },
  {
    id: "ancient-scriptures",
    label: "Ancient Scriptures",
    subtitle: "Upanishads · Bible · Torah",
    collections: new Set([
      "Upanishad Stories",
      "Bible & Torah Stories",
      "Mahabharata Stories",
      "Ramayana Stories"
    ])
  }
];

const FACET_OPTIONS = {
  regions: ["India", "Japan", "China", "Africa", "Middle East", "Greece", "Europe"],
  readTimes: [
    { id: "1", label: "1 MIN", hint: "Up to 1 min read (< 200 words)" },
    { id: "3", label: "3 MINS", hint: "2–3 min read (200–600 words)" },
    { id: "5", label: "5 MINS", hint: "4–5 min read (601–1,000 words)" },
    { id: "10", label: "10+ MINS", hint: "Long read (6–15 mins, 1,000+ words)" }
  ],
  themes: [
    "Wisdom",
    "Kindness",
    "Ego",
    "Compassion",
    "Cleverness",
    "Non-Attachment",
    "Courage & Duty",
    "Truth & Justice"
  ],
  moods: [
    "Peaceful",
    "Inspiring",
    "Thought-provoking",
    "Humorous",
    "Reflective",
    "Cautionary"
  ],
  authorTypes: ["Traditional", "Named author"]
};

// Timeless, widely beloved classics across all 18 collections
const MOST_POPULAR_IDS = new Set([
  "osho-empty-boat",
  "osho-this-too-shall-pass",
  "osho-lost-key",
  "zen-ashida-a-cup-of-tea",
  "zen-muddy-road",
  "zen-is-that-so",
  "zen-ashida-the-moon-cannot-be-stolen",
  "jk-the-cage",
  "sadhguru-bull-and-pheasant",
  "sadhguru-scraped-buddha-10",
  "aesop-wind-and-sun",
  "aesop-crow-pitcher",
  "aesop-scraped-the-hare-and-the-tortoise",
  "nasruddin-tale-1",
  "nasruddin-tale-4",
  "nasruddin-tale-5",
  "jataka-the-hare-that-was-not-afraid-to-die",
  "jataka-the-banyan-deer",
  "jataka-the-parrot-that-fed-his-parents",
  "panchatantra-the-monkey-and-the-crocodile",
  "panchatantra-the-blue-jackal",
  "panchatantra-right-mind-and-wrong-mind",
  "vikram-king-vikrama-and-the-betal",
  "vikram-king-rupsen-and-virvar",
  "sufi-moses-and-shepherd",
  "sufi-chinese-and-greek-artists",
  "sufi-merchant-and-parrot",
  "taoist-butterfly-dream",
  "taoist-cook-ting",
  "taoist-hui-tzu-great-tree",
  "taoist-three-in-the-morning",
  "hasidic-if-not-higher",
  "hasidic-bontzye-shweig",
  "african-anansi-pot-wisdom",
  "african-efik-sun-moon-sky",
  "african-efik-tortoise-elephant-hippo",
  "japanese-urashima-taro",
  "japanese-tongue-cut-sparrow",
  "japanese-withered-trees-blossom",
  "japanese-mirror-matsuyama",
  "bible-torah-good-samaritan",
  "bible-torah-prodigal-son",
  "bible-torah-david-and-goliath",
  "bible-torah-joseph-forgives-brothers",
  "bible-torah-solomons-judgment",
  "mahabharata-ekalavya",
  "mahabharata-savitri-and-satyavan",
  "mahabharata-yaksha-questions",
  "mahabharata-king-shibi-and-dove",
  "ramayana-rama-accepts-exile",
  "ramayana-shabari-devotion",
  "ramayana-jatayus-sacrifice",
  "ramayana-bharata-ramas-sandals",
  "upanishad-nachiketa-door-of-death",
  "upanishad-two-birds-same-tree",
  "upanishad-satyakama-truth"
]);

// Curated editorial highlights emphasizing literary craft & philosophical depth
const EDITORS_PICK_IDS = new Set([
  "osho-empty-boat",
  "zen-ashida-the-moon-cannot-be-stolen",
  "zen-ashida-no-water-no-moon",
  "zen-ashida-the-last-poem-of-hoshin",
  "jk-devil-and-friend",
  "sadhguru-the-fruit-of-silence",
  "aesop-wind-and-sun",
  "nasruddin-tale-61",
  "jataka-the-banyan-deer",
  "jataka-the-king-who-saw-the-truth",
  "jataka-fish-king-prays-for-rain",
  "panchatantra-shell-neck-slim-and-grim",
  "panchatantra-right-mind-and-wrong-mind",
  "panchatantra-slow-the-weaver",
  "vikram-madhumaloti-and-her-suitors",
  "vikram-suravarman-conquered-wrath",
  "sufi-chinese-and-greek-artists",
  "sufi-moses-and-shepherd",
  "sufi-luqman-and-master",
  "taoist-cook-ting",
  "taoist-carpenter-shih-oak",
  "taoist-hun-tun-chaos",
  "taoist-swimmer-luliang",
  "hasidic-if-not-higher",
  "hasidic-bontzye-shweig",
  "hasidic-seventh-candle",
  "african-anansi-pot-wisdom",
  "african-sa-lion-wiser-mother",
  "japanese-priest-halfway-iwashimizu",
  "japanese-master-tree-climber",
  "japanese-mirror-matsuyama",
  "bible-torah-ruth-and-naomi",
  "bible-torah-david-spares-saul",
  "bible-torah-persistent-widow",
  "mahabharata-mudgala-refuses-heaven",
  "mahabharata-ashtavakra-janaka",
  "mahabharata-yaksha-questions",
  "ramayana-hatred-ends-with-death",
  "ramayana-guha-ferryman-king",
  "upanishad-yajnavalkya-and-maitreyi",
  "upanishad-janashruti-and-raikva",
  "upanishad-aruni-yajnavalkya-inner-controller"
]);

const CURATED_NEW_COLLECTIONS = new Set([
  "Jataka Tales",
  "Panchatantra",
  "Vikram and Betal",
  "Sufi Stories",
  "Taoist Stories",
  "Hasidic Tales",
  "African Folktales",
  "Japanese Wisdom Stories",
  "Bible & Torah Stories",
  "Mahabharata Stories",
  "Ramayana Stories",
  "Upanishad Stories"
]);

const THEME_PATTERNS = {
  "Wisdom": /\b(wisdom|wise|sage|master|teacher|truth|insight|knowledge|disciple|enlighten|understanding|learn|teach|philosoph|silent|silence|mind|self|immortal)\b/i,
  "Kindness": /\b(kindness|kind|generous|charity|help|gift|alms|give|gave|mercy|forgive|gentle|neighbor|friend|guest|hospitality|share|bless)\b/i,
  "Ego": /\b(ego|pride|proud|arrogant|boast|vain|vanity|foolish|conceit|humble|humility|status|fame|king|palace|conquer|envy|jealous)\b/i,
  "Compassion": /\b(compassion|pity|mercy|love|sympathy|care|sacrifice|shelter|save|protect|suffering|heal|tears|sorrow|mother|child)\b/i,
  "Cleverness": /\b(clever|wit|trick|outwit|cunning|riddle|puzzle|solution|scheme|stratagem|crafty|deceive|fox|monkey|anansi|donkey|jackal|question)\b/i,
  "Non-Attachment": /\b(attach|desire|greed|wealth|gold|treasure|possess|let go|renounce|contentment|simple|simplicity|peace|quiet|detach|earthly|freedom)\b/i,
  "Courage & Duty": /\b(courage|brave|fear|fearless|duty|dharma|vow|honor|honour|loyalty|stand|sacrifice|battle|warrior|hero|exile|promise)\b/i,
  "Truth & Justice": /\b(truth|honest|justice|judge|fair|lie|cheat|punish|right|moral|conscience|court|law|verdict|virtue|wicked)\b/i
};

const MOOD_PATTERNS = {
  "Peaceful": /\b(peace|quiet|still|calm|gentle|moon|river|forest|garden|tea|hermitage|meditat|breathe|tranquil|serenity|lotus)\b/i,
  "Inspiring": /\b(courage|devotion|sacrifice|forgive|hope|generous|bless|immortal|grace|love|faithful|miracle|triumph|compassion)\b/i,
  "Thought-provoking": /\b(question|paradox|why|dream|real|illusion|self|answer|meaning|judge|dilemma|betal|puzzle|wise|truth|enlighten)\b/i,
  "Humorous": /\b(laugh|laughed|joke|fool|mulla|nasruddin|donkey|ridiculous|absurd|trick|outwit|snore|beard|turban|silly|amused)\b/i,
  "Reflective": /\b(memory|old|age|impermanen|death|sorrow|shadow|silence|solitude|autumn|seasons|journey|year|loss)\b/i,
  "Cautionary": /\b(greed|beware|pride|warning|vain|punish|disaster|ruin|trap|jealous|envy|lesson|foolish|destroyed|curse)\b/i
};

const CHINESE_ZEN_RX = /\b(China|Chinese|Tang|T'ang|Joshu|Chao-chou|Nansen|Nan-ch'uan|Rinzai|Lin-chi|Bodhidharma|Hyakujo|Pai-chang|Ummon|Yun-men|Huang-po|Hui-neng|Tozan|Tung-shan|Tokusan|Chuang|Emperor Wu)\b/i;

function inferRegion(story) {
  switch (story.author) {
    case "Jataka Tales":
    case "Panchatantra":
    case "Vikram and Betal":
    case "Mahabharata Stories":
    case "Ramayana Stories":
    case "Upanishad Stories":
    case "Osho":
    case "Sadhguru":
    case "J. Krishnamurti":
      return "India";
    case "Japanese Wisdom Stories":
      return "Japan";
    case "Zen":
      return CHINESE_ZEN_RX.test(`${story.title} ${story.content}`) ? "China" : "Japan";
    case "Taoist Stories":
      return "China";
    case "African Folktales":
      return "Africa";
    case "Sufi Stories":
    case "Mulla Nasruddin":
    case "Bible & Torah Stories":
      return "Middle East";
    case "Aesop":
      return "Greece";
    case "Hasidic Tales":
      return "Europe";
    default:
      return "India";
  }
}

function inferAuthorType(story) {
  if (story.author === "Osho" || story.author === "Sadhguru" || story.author === "J. Krishnamurti") {
    return "Named author";
  }
  if (story.author === "Aesop" || story.author === "Panchatantra" || story.author === "Ramayana Stories" || story.author === "Mahabharata Stories" || story.author === "Taoist Stories") {
    return "Named author";
  }
  if (story.author === "Zen" || story.author === "Mulla Nasruddin" || story.author === "Jataka Tales" || story.author === "African Folktales" || story.author === "Bible & Torah Stories" || story.author === "Upanishad Stories") {
    return "Traditional";
  }
  const srcAuthor = (story.source && story.source.authorOrCompiler) ? story.source.authorOrCompiler : "";
  if (/^Traditional\b/i.test(srcAuthor) || /\b(Marathi Vetal|Adapted from Sadashiv|Classical Sanskrit|Pali Jataka)\b/i.test(srcAuthor)) {
    return "Traditional";
  }
  if (srcAuthor) {
    return "Named author";
  }
  return "Traditional";
}

function inferThemes(story) {
  const txt = `${story.title} ${story.content}`;
  const matched = [];
  for (const [theme, rx] of Object.entries(THEME_PATTERNS)) {
    if (rx.test(txt)) matched.push(theme);
  }
  if (matched.length === 0) {
    if (story.author === "Mulla Nasruddin" || story.author === "Aesop" || story.author === "Panchatantra") {
      matched.push("Cleverness");
    } else if (story.author === "Zen" || story.author === "Taoist Stories" || story.author === "Osho" || story.author === "Sadhguru") {
      matched.push("Wisdom");
    } else {
      matched.push("Compassion");
    }
  }
  return matched;
}

function inferMoods(story) {
  const txt = `${story.title} ${story.content}`;
  const matched = [];
  for (const [mood, rx] of Object.entries(MOOD_PATTERNS)) {
    if (rx.test(txt)) matched.push(mood);
  }
  if (story.author === "Mulla Nasruddin" && !matched.includes("Humorous")) {
    matched.unshift("Humorous");
  }
  if (matched.length === 0) {
    if (story.author === "Zen" || story.author === "Taoist Stories" || story.author === "Upanishad Stories") {
      matched.push("Peaceful");
    } else if (story.author === "Aesop" || story.author === "Panchatantra") {
      matched.push("Cautionary");
    } else {
      matched.push("Reflective");
    }
  }
  return matched;
}

function inferReadTimeBucket(wordCount) {
  if (wordCount < 200) return "1";
  if (wordCount <= 600) return "3";
  if (wordCount <= 1000) return "5";
  return "10";
}

const RECENT_COLLECTION_INDEX_CUTOFF = {};

function buildStoryMetadataIndex(stories) {
  const map = Object.create(null);
  const perCollectionTail = Object.create(null);

  stories.forEach(st => {
    if (!perCollectionTail[st.author]) perCollectionTail[st.author] = [];
    perCollectionTail[st.author].push(st.id);
  });

  // Last 10 entries of each of the 12 curated traditions represent the latest expansion batch
  const recentIds = new Set();
  for (const [col, ids] of Object.entries(perCollectionTail)) {
    if (CURATED_NEW_COLLECTIONS.has(col)) {
      ids.slice(-10).forEach(id => recentIds.add(id));
    }
  }

  stories.forEach(st => {
    const wordCount = st.content.trim().split(/\s+/).filter(Boolean).length;
    const lengthCategory = st.category || (wordCount < 150 ? "flash" : wordCount <= 500 ? "mid" : "deep");
    map[st.id] = {
      wordCount,
      lengthCategory: lengthCategory.toLowerCase(),
      region: inferRegion(st),
      readTimeBucket: inferReadTimeBucket(wordCount),
      themes: inferThemes(st),
      moods: inferMoods(st),
      authorType: inferAuthorType(st),
      isPopular: MOST_POPULAR_IDS.has(st.id),
      isEditorsPick: EDITORS_PICK_IDS.has(st.id),
      isRecent: recentIds.has(st.id)
    };
  });

  return map;
}
