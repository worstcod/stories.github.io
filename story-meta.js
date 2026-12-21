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
    "Patience",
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

// Git-verified commit timestamps for imported stories; older legacy stories retain addedDate: null
const STORY_BATCH_1_DATE = "2026-12-21T02:29:12+05:30";
const STORY_BATCH_2_DATE = "2026-12-21T09:38:51+05:30";
const STORY_BATCH_1_IDS = new Set([
  "african-anansi-ceiling-corners",
  "african-anansi-lizard-head",
  "african-anansi-pot-wisdom",
  "african-anansi-sky-stories",
  "african-angola-elephant-frog",
  "african-efik-bat-night",
  "african-efik-cat-rats",
  "african-efik-dead-buried",
  "african-efik-flies-cows",
  "african-efik-hippo-tortoise",
  "african-efik-moon-waxes-wanes",
  "african-efik-sun-moon-sky",
  "african-efik-tortoise-elephant-hippo",
  "african-hausa-tested-friendship",
  "african-hausa-three-brothers-skill",
  "african-khoikhoi-origin-of-death",
  "african-sa-cloud-eating",
  "african-sa-lioness-ostrich",
  "african-sa-lost-message",
  "african-sa-tink-tinkje",
  "african-swahili-goso-teacher",
  "african-swahili-hare-lion",
  "african-swahili-kites-crows",
  "african-swahili-lion-hyena-rabbit",
  "african-swahili-magician-sultan-son",
  "bible-torah-burning-bush",
  "bible-torah-david-and-goliath",
  "bible-torah-elijah-still-small-voice",
  "bible-torah-good-samaritan",
  "bible-torah-jacobs-ladder",
  "bible-torah-joseph-forgives-brothers",
  "bible-torah-lost-sheep",
  "bible-torah-moses-ark-bulrushes",
  "bible-torah-noah-dove-rainbow",
  "bible-torah-parable-of-sower",
  "bible-torah-parable-of-talents",
  "bible-torah-pharisee-publican",
  "bible-torah-prodigal-son",
  "bible-torah-rich-fool",
  "bible-torah-ruth-and-naomi",
  "bible-torah-solomons-judgment",
  "bible-torah-tower-of-babel",
  "bible-torah-unforgiving-servant",
  "bible-torah-widows-two-coins",
  "bible-torah-workers-vineyard",
  "hasidic-at-the-matzes",
  "hasidic-baal-shem-atonement",
  "hasidic-baal-shem-brody-reception",
  "hasidic-baal-shem-flour-sacks",
  "hasidic-bontzye-shweig",
  "hasidic-domestic-happiness",
  "hasidic-elisha-opportunity",
  "hasidic-fast-for-rain",
  "hasidic-gemstone-prince",
  "hasidic-humble-king",
  "hasidic-if-not-higher",
  "hasidic-israel-childrens-hymns",
  "hasidic-it-is-well",
  "hasidic-kabbalists",
  "hasidic-kings-palace",
  "hasidic-lost-princess",
  "hasidic-only-go",
  "hasidic-rabbi-and-son",
  "hasidic-seventh-candle",
  "hasidic-the-passover-guest",
  "hasidic-the-treasure",
  "hasidic-three-who-ate",
  "hasidic-trust",
  "hasidic-whence-a-proverb",
  "hasidic-zaddik-maidservant",
  "japanese-beginners-two-arrows",
  "japanese-cow-died-in-night",
  "japanese-dead-secret",
  "japanese-diplomacy",
  "japanese-doctor-simple-sign",
  "japanese-elves-envious-neighbour",
  "japanese-first-buddha-question",
  "japanese-jiu-roku-zakura",
  "japanese-lost-feast-mount-narabi",
  "japanese-lucky-tea-kettle",
  "japanese-man-did-not-wish-to-die",
  "japanese-master-tree-climber",
  "japanese-mending-paper-windows",
  "japanese-mountain-of-skulls",
  "japanese-mujina",
  "japanese-novice-three-legged-pot",
  "japanese-oshidori",
  "japanese-priest-halfway-iwashimizu",
  "japanese-stone-lions-izumo",
  "japanese-tajima-shume",
  "japanese-tongue-cut-sparrow",
  "japanese-two-frogs-kyoto-osaka",
  "japanese-ubazakura",
  "japanese-withered-trees-blossom",
  "japanese-yuki-onna",
  "jataka-grandmother-s-golden-dish",
  "jataka-how-the-antelope-was-caught",
  "jataka-the-banyan-deer",
  "jataka-the-bull-that-demanded-fair-treatment",
  "jataka-the-bull-that-proved-his-gratitude",
  "jataka-the-dreamer-in-the-wood",
  "jataka-the-elephant-that-spared-life",
  "jataka-the-elephant-that-was-honored-in-old-age",
  "jataka-the-faithful-friend",
  "jataka-the-hare-that-ran-away",
  "jataka-the-hare-that-was-not-afraid-to-die",
  "jataka-the-horse-that-held-out-to-the-end",
  "jataka-the-judas-tree",
  "jataka-the-king-who-saw-the-truth",
  "jataka-the-man-who-told-a-lie",
  "jataka-the-man-who-worked-to-give-alms",
  "jataka-the-merchant-who-overcame-all-obstacles",
  "jataka-the-monkey-that-saved-the-herd",
  "jataka-the-parrot-that-fed-his-parents",
  "jataka-the-poisonous-trees",
  "jataka-the-pupil-who-taught-his-teacher",
  "jataka-the-rice-measure",
  "jataka-the-river-fish-and-the-money",
  "jataka-the-spirit-that-lived-in-a-tree",
  "jataka-the-well-trained-elephant",
  "mahabharata-ashtavakra-janaka",
  "mahabharata-bird-pujani",
  "mahabharata-cat-and-mouse",
  "mahabharata-chirakarin",
  "mahabharata-dove-and-fowler",
  "mahabharata-durvasa-single-leaf",
  "mahabharata-ekalavya",
  "mahabharata-gautami-and-serpent",
  "mahabharata-half-golden-mongoose",
  "mahabharata-king-shibi-and-dove",
  "mahabharata-man-in-the-well",
  "mahabharata-mudgala-refuses-heaven",
  "mahabharata-nahusha-true-nobility",
  "mahabharata-nala-golden-swan",
  "mahabharata-prahlada-virochana-sudhanwan",
  "mahabharata-savitri-and-satyavan",
  "mahabharata-vow-of-amba",
  "mahabharata-yaksha-questions",
  "mahabharata-yayati-and-puru",
  "mahabharata-yudhishthira-faithful-dog",
  "panchatantra-forethought-readywit-and-fatalist",
  "panchatantra-how-supersmart-ate-the-elephant",
  "panchatantra-hundred-wit-thousand-wit-and-single-wit",
  "panchatantra-right-mind-and-wrong-mind",
  "panchatantra-shell-neck-slim-and-grim",
  "panchatantra-the-bird-with-golden-dung",
  "panchatantra-the-brahman-s-dream",
  "panchatantra-the-brahman-s-goat",
  "panchatantra-the-brahman-the-thief-and-the-ghost",
  "panchatantra-the-dog-who-went-abroad",
  "panchatantra-the-duel-between-elephant-and-sparrow",
  "panchatantra-the-frogs-that-rode-snakeback",
  "panchatantra-the-girl-who-married-a-snake",
  "panchatantra-the-lion-and-the-carpenter",
  "panchatantra-the-lion-makers",
  "panchatantra-the-loyal-mungoose",
  "panchatantra-the-mice-that-ate-iron",
  "panchatantra-the-monk-who-left-his-body-behind",
  "panchatantra-the-pert-hen-sparrow",
  "panchatantra-the-plover-who-fought-the-ocean",
  "panchatantra-the-potter-militant",
  "panchatantra-the-results-of-education",
  "panchatantra-the-shrewd-old-gander",
  "panchatantra-the-snake-who-paid-cash",
  "panchatantra-the-unteachable-monkey",
  "ramayana-ahalya-freed",
  "ramayana-bhagiratha-descent-ganga",
  "ramayana-bharata-ramas-sandals",
  "ramayana-burning-of-lanka",
  "ramayana-dasharatha-blind-hermits",
  "ramayana-guha-ferryman-king",
  "ramayana-hanuman-leap",
  "ramayana-hanuman-mountain-herbs",
  "ramayana-jambavan-hanuman-strength",
  "ramayana-jatayus-sacrifice",
  "ramayana-kabandha-liberation",
  "ramayana-maricha-golden-deer",
  "ramayana-nala-ocean-bridge",
  "ramayana-rama-accepts-exile",
  "ramayana-ramas-ring-ashoka-grove",
  "ramayana-shabari-devotion",
  "ramayana-shivas-bow",
  "ramayana-vali-and-tara",
  "ramayana-vasishtha-sacred-cow",
  "ramayana-vibhishana-seeks-refuge",
  "sufi-attar-clay-pitcher",
  "sufi-attar-dead-criminal",
  "sufi-attar-wandering-dervish",
  "sufi-bayazid-winter-pitcher",
  "sufi-boys-and-teacher",
  "sufi-chinese-and-greek-artists",
  "sufi-fudhayl-the-highwayman",
  "sufi-hasan-basri-sultan-tent",
  "sufi-hatim-tayi-woodcutter",
  "sufi-hodja-new-moon-siouri",
  "sufi-ibrahim-camel-roof",
  "sufi-king-and-hermit-dream",
  "sufi-language-of-animals",
  "sufi-luqman-and-master",
  "sufi-man-and-horse-doctor",
  "sufi-merchant-and-parrot",
  "sufi-merchant-thousand-dinars",
  "sufi-merciful-vizier",
  "sufi-moses-and-shepherd",
  "sufi-pauper-and-prisoners",
  "sufi-sultan-mahmud-dream",
  "sufi-thirsty-man-bricks",
  "sufi-two-dervishes-khorasan",
  "sufi-wise-little-prince",
  "taoist-butterfly-dream",
  "taoist-carpenter-shih-oak",
  "taoist-chiu-fang-kao-horses",
  "taoist-confucius-jung-chi-chi",
  "taoist-confucius-visits-lao-tzu",
  "taoist-cook-ting",
  "taoist-dream-of-a-deer",
  "taoist-exchanging-hearts",
  "taoist-fighting-cock",
  "taoist-hui-tzu-great-tree",
  "taoist-hun-tun-chaos",
  "taoist-jade-mulberry-leaf",
  "taoist-joy-of-fishes",
  "taoist-lieh-tzu-archery",
  "taoist-man-feared-sky-fall",
  "taoist-man-loved-seagulls",
  "taoist-missing-axe",
  "taoist-owl-and-phoenix",
  "taoist-sacred-tortoise",
  "taoist-simpleton-moved-mountains",
  "taoist-swimmer-luliang",
  "taoist-three-in-the-morning",
  "taoist-wheelwright-pien",
  "taoist-wife-dies-drumming",
  "taoist-wise-physician-wen-chih",
  "upanishad-bhrigu-five-steps-to-bliss",
  "upanishad-chariot-of-the-self",
  "upanishad-gargi-questions",
  "upanishad-good-and-pleasant",
  "upanishad-indra-virochana-mirror",
  "upanishad-janaka-thousand-cows",
  "upanishad-janashruti-and-raikva",
  "upanishad-nachiketa-door-of-death",
  "upanishad-narada-and-sanatkumara",
  "upanishad-pippalada-six-seekers",
  "upanishad-prajapati-da-da-da",
  "upanishad-salt-dissolved-in-water",
  "upanishad-satyakama-four-teachers",
  "upanishad-satyakama-truth",
  "upanishad-shvetaketu-five-questions",
  "upanishad-three-gods-and-uma",
  "upanishad-traveller-of-gandhara",
  "upanishad-two-birds-same-tree",
  "upanishad-upakosala-sacred-fires",
  "upanishad-yajnavalkya-and-maitreyi",
  "vikram-gunakar-and-the-anchorite",
  "vikram-king-gunadip-and-viramdeva",
  "vikram-king-gunshekhar-and-the-three-delicate-queens",
  "vikram-king-jimutketu-and-prince-jimutvahan",
  "vikram-king-mahabal-his-queen-and-daughter",
  "vikram-king-rupsen-and-virvar",
  "vikram-king-vallabharam-and-the-sea-maiden",
  "vikram-king-vikrama-and-the-betal",
  "vikram-madanmanjari-kamalakar-and-dhanawati",
  "vikram-madhumaloti-and-her-suitors",
  "vikram-mahadevi-and-the-giant",
  "vikram-parvati-and-the-washerman-s-bride",
  "vikram-princess-chandraprabha",
  "vikram-princess-lavanyavati-and-the-gandharva",
  "vikram-princess-tribhuvansundari",
  "vikram-shobhani-and-the-robber",
  "vikram-somadatta-and-madansena",
  "vikram-the-anchorite-who-entered-a-boy",
  "vikram-the-giant-and-the-brahman-boy",
  "vikram-the-golden-throne-of-king-vikrama",
  "vikram-the-king-and-unmadini",
  "vikram-the-magician-and-the-dead-youth",
  "vikram-the-robber-s-bride",
  "vikram-the-three-sons-of-govind",
  "vikram-vajramukut-and-padmavati"
]);
const STORY_BATCH_2_IDS = new Set([
  "african-angola-builders-haste",
  "african-angola-house-hog-boar",
  "african-angola-lion-wolf",
  "african-angola-past-and-future",
  "african-angola-young-leopard-goat",
  "african-angola-young-man-skull",
  "african-efik-bush-cow-elephant",
  "african-efik-cock-two-towns",
  "african-efik-disobedient-daughter",
  "african-efik-elephant-small-eyes",
  "african-efik-hawk-chickens",
  "african-efik-magic-drum",
  "african-efik-thunder-lightning",
  "african-efik-worms-underground",
  "african-sa-dance-for-water",
  "african-sa-jackal-and-wolf",
  "african-sa-lion-wiser-mother",
  "african-sa-monkeys-fiddle",
  "african-sa-when-lion-could-fly",
  "african-sa-zebra-stallion",
  "african-swahili-cheat-and-porter",
  "african-swahili-hasseebu-snakes",
  "african-swahili-lioness-antelope",
  "african-xhosa-demane-demazana",
  "african-xhosa-five-heads",
  "bible-torah-abraham-mount-moriah",
  "bible-torah-balaam-donkey",
  "bible-torah-blind-bartimaeus",
  "bible-torah-cain-and-abel",
  "bible-torah-centurions-faith",
  "bible-torah-crossing-red-sea",
  "bible-torah-daniel-lions-den",
  "bible-torah-david-spares-saul",
  "bible-torah-elijah-widow-zarephath",
  "bible-torah-esther-courage",
  "bible-torah-friend-at-midnight",
  "bible-torah-great-supper",
  "bible-torah-house-on-rock",
  "bible-torah-jacob-wrestles-peniel",
  "bible-torah-jonah-and-gourd",
  "bible-torah-josephs-dreams",
  "bible-torah-lost-coin",
  "bible-torah-manna-wilderness",
  "bible-torah-martha-and-mary",
  "bible-torah-naaman-river-jordan",
  "bible-torah-nathan-ewe-lamb",
  "bible-torah-persistent-widow",
  "bible-torah-samuel-called-night",
  "bible-torah-sheep-and-goats",
  "bible-torah-ten-virgins",
  "bible-torah-treasure-and-pearl",
  "bible-torah-two-debtors",
  "bible-torah-two-sons-vineyard",
  "bible-torah-wheat-and-tares",
  "bible-torah-zacchaeus-sycamore",
  "hasidic-as-years-roll-on",
  "hasidic-avrohom-orchard",
  "hasidic-awaken-from-sleep",
  "hasidic-besht-candle-fat",
  "hasidic-charitable-loan",
  "hasidic-days-of-messiah-wings",
  "hasidic-easy-fast",
  "hasidic-find-good-point",
  "hasidic-heart-and-spring",
  "hasidic-hole-in-beigel",
  "hasidic-jewess-needs",
  "hasidic-joy-over-scrupulosity",
  "hasidic-peasant-betrothal",
  "hasidic-poor-little-boy",
  "hasidic-shut-in",
  "hasidic-simple-man-every-word",
  "hasidic-simpleton-and-king",
  "hasidic-the-clever-rabbi",
  "hasidic-the-dead-town",
  "hasidic-the-messenger",
  "hasidic-the-widow-scissors",
  "hasidic-two-brothers-postcard",
  "hasidic-two-men-one-pair-eyes",
  "hasidic-two-ways-not-knowing",
  "hasidic-what-is-the-soul",
  "japanese-badgers-money",
  "japanese-bent-third-finger",
  "japanese-bishop-nettle-tree",
  "japanese-carving-the-carp",
  "japanese-grateful-foxes",
  "japanese-honen-sleep",
  "japanese-jikininki",
  "japanese-kyo-yu-gourd",
  "japanese-mimi-nashi-hoichi",
  "japanese-mirror-and-bell",
  "japanese-mirror-matsuyama",
  "japanese-nobutoki-bean-sauce",
  "japanese-old-nun-kusame",
  "japanese-perseverance-youth",
  "japanese-preacher-horseback",
  "japanese-reclaiming-lost-soul",
  "japanese-riki-baka",
  "japanese-shoku-lame-horse",
  "japanese-shosei-beans",
  "japanese-sleeping-priest-tree",
  "japanese-story-o-tei",
  "japanese-toasted-radishes",
  "japanese-two-boro-priests",
  "japanese-uji-water-wheel",
  "japanese-urashima-taro",
  "jataka-baby-quail-act-of-truth",
  "jataka-beauty-and-brownie",
  "jataka-brave-little-bowman",
  "jataka-carpenters-grateful-elephant",
  "jataka-dead-mouse-to-fortune",
  "jataka-drinking-through-hollow-canes",
  "jataka-fish-king-prays-for-rain",
  "jataka-gardener-and-his-blunt-spade",
  "jataka-girl-monkey-string-of-pearls",
  "jataka-grannies-blackie",
  "jataka-hawks-and-their-friends",
  "jataka-makhadeva-grey-hair",
  "jataka-otters-and-the-wolf",
  "jataka-ox-who-envied-the-pig",
  "jataka-partridge-monkey-elephant-honor-age",
  "jataka-peacock-dances-away-bride",
  "jataka-penny-wise-monkey",
  "jataka-pit-of-glowing-coals",
  "jataka-prince-wicked-grateful-animals",
  "jataka-princes-and-water-sprite",
  "jataka-the-quarrel-of-the-quails",
  "jataka-tricky-wolf-and-the-rats",
  "jataka-wise-and-foolish-merchant",
  "jataka-wise-goat-and-the-wolf",
  "jataka-woodpecker-turtle-and-deer",
  "mahabharata-abhimanyu-in-the-chakravyuha",
  "mahabharata-agastya-and-vatapi",
  "mahabharata-arjuna-and-the-hunter",
  "mahabharata-aruni-and-upamanyu",
  "mahabharata-astika-stops-snake-sacrifice",
  "mahabharata-bhima-and-bakasura",
  "mahabharata-bhima-meets-hanuman",
  "mahabharata-bhishma-takes-his-vow",
  "mahabharata-brihannala-and-prince-uttara",
  "mahabharata-chyavana-sukanya-ashvins",
  "mahabharata-dadhichi-gives-his-bones",
  "mahabharata-damayanti-chooses-nala",
  "mahabharata-garuda-brings-amrita",
  "mahabharata-jackal-teaches-contentment",
  "mahabharata-kacha-and-devayani",
  "mahabharata-karna-gives-his-armour",
  "mahabharata-kausika-and-dharma-vyadha",
  "mahabharata-king-nriga-and-the-lizard",
  "mahabharata-king-parikshit-and-takshaka",
  "mahabharata-krishna-final-embassy-peace",
  "mahabharata-manki-loses-two-bulls",
  "mahabharata-nala-karkotaka-bahuka",
  "mahabharata-rajadharman-the-grateful-crane",
  "mahabharata-shakuntala-speaks-truth",
  "mahabharata-suka-visits-king-janaka",
  "mahabharata-swan-and-boastful-crow",
  "mahabharata-trita-in-the-dry-well",
  "mahabharata-utanka-jewelled-earrings",
  "mahabharata-vidula-rouses-her-son",
  "mahabharata-yayati-falls-from-heaven",
  "panchatantra-bharunda-birds",
  "panchatantra-crow-hen-black-snake",
  "panchatantra-flop-ear-and-dusty",
  "panchatantra-four-treasure-seekers",
  "panchatantra-heron-liked-crab-meat",
  "panchatantra-how-birds-picked-a-king",
  "panchatantra-jackal-and-war-drum",
  "panchatantra-merchant-strong-tooth",
  "panchatantra-mother-shandilee-bargain",
  "panchatantra-mouse-maid-made-mouse",
  "panchatantra-numskull-and-the-rabbit",
  "panchatantra-poor-blossom-and-death",
  "panchatantra-rabbit-fooled-the-elephant",
  "panchatantra-remedy-worse-than-disease",
  "panchatantra-sensible-enemy-three-friends",
  "panchatantra-slow-the-weaver",
  "panchatantra-snake-and-the-ants",
  "panchatantra-snake-in-princes-belly",
  "panchatantra-soft-weaver-fates-gift",
  "panchatantra-the-blue-jackal",
  "panchatantra-the-cats-judgment",
  "panchatantra-the-cave-that-talked",
  "panchatantra-the-monkey-and-the-crocodile",
  "panchatantra-the-musical-donkey",
  "panchatantra-wedge-pulling-monkey",
  "ramayana-agastya-hymn-to-the-sun",
  "ramayana-agastya-points-panchavati",
  "ramayana-anasuya-blesses-sita",
  "ramayana-angada-fearless-envoy",
  "ramayana-bharadwaja-wonderful-feast",
  "ramayana-bharata-rebukes-kaikeyi",
  "ramayana-churning-of-the-ocean",
  "ramayana-four-royal-weddings-mithila",
  "ramayana-hanuman-meets-lankini",
  "ramayana-hatred-ends-with-death",
  "ramayana-homecoming-and-consecration",
  "ramayana-king-trishanku-in-heaven",
  "ramayana-kumbhakarna-speaks-honest-truth",
  "ramayana-lakshmana-vow-of-devotion",
  "ramayana-manthara-poisons-kaikeyis-mind",
  "ramayana-parashurama-challenges-rama",
  "ramayana-rama-spares-exhausted-ravana",
  "ramayana-ravana-disguised-as-mendicant",
  "ramayana-sampati-regains-his-wings",
  "ramayana-seven-palm-trees",
  "ramayana-shurpanakha-vanity-and-anger",
  "ramayana-sita-fearless-scorn",
  "ramayana-sita-insists-on-exile",
  "ramayana-sumantra-returns-alone",
  "ramayana-sunahsepha-saved-at-altar",
  "ramayana-tara-pacifies-lakshmana",
  "ramayana-tathaka-wild-wood",
  "ramayana-trijata-prophetic-dream",
  "ramayana-valmiki-and-the-first-verse",
  "ramayana-vishwamitra-conquers-anger",
  "sufi-ali-sheathes-his-sword",
  "sufi-arab-carrier-and-scholar",
  "sufi-bahlol-and-content-dervish",
  "sufi-bayazid-and-hidden-saint",
  "sufi-dervish-who-forgot-inshallah",
  "sufi-elephant-in-dark-room",
  "sufi-faqir-bow-and-hidden-treasure",
  "sufi-feigned-ascetic-and-son",
  "sufi-four-men-spoiled-prayers",
  "sufi-fowler-and-orphans-wheat",
  "sufi-gardener-and-three-friends",
  "sufi-habib-ajami-ten-days-wages",
  "sufi-miser-livestock-and-scripture",
  "sufi-muawiya-awakened-by-iblis",
  "sufi-oilman-and-bald-parrot",
  "sufi-old-harper-in-graveyard",
  "sufi-omar-and-roman-envoy",
  "sufi-persian-physician-medina",
  "sufi-prophet-and-ungainly-guest",
  "sufi-rabia-of-basra-free-at-dawn",
  "sufi-restless-merchant-of-keish",
  "sufi-saadi-patched-cloak",
  "sufi-saadi-sons-of-adam",
  "sufi-shams-tabriz-meets-rumi",
  "sufi-villager-and-city-guest",
  "sufi-zun-nun-blind-nestling",
  "taoist-boy-at-mr-tiens-banquet",
  "taoist-carver-ching-bell-stand",
  "taoist-chuang-tzu-empty-skull",
  "taoist-duke-ching-ox-mountain",
  "taoist-fasting-of-the-heart",
  "taoist-friends-singing-by-sang-hu",
  "taoist-good-thief-kuo",
  "taoist-gourds-and-silk-salve",
  "taoist-hunchback-su-non-conformity",
  "taoist-lady-li-great-awakening",
  "taoist-lieh-tzu-refuses-grain",
  "taoist-park-at-tiao-ling",
  "taoist-penumbra-and-umbra",
  "taoist-plasterer-and-carpenter-shih",
  "taoist-releasing-new-year-pigeons",
  "taoist-seabird-marquis-lu",
  "taoist-shang-chiu-fire-and-stone",
  "taoist-tired-servant-dreamed-king",
  "taoist-tung-men-wu-no-grief",
  "taoist-well-frog-northern-ocean",
  "taoist-yao-and-hsu-yu",
  "taoist-yellow-emperor-hua-hsu",
  "taoist-yen-hui-sitting-forgetfulness",
  "taoist-yen-shih-mechanical-dancer",
  "taoist-yin-sheng-nine-years",
  "upanishad-aruni-yajnavalkya-inner-controller",
  "upanishad-balaki-ajatasatru-sleeping-man",
  "upanishad-bow-arrow-and-target",
  "upanishad-chitra-gangyayani-humbles-aruni",
  "upanishad-contest-of-senses-before-prajapati",
  "upanishad-cosmic-egg-and-rising-sun",
  "upanishad-dadhyach-honey-doctrine",
  "upanishad-dam-where-blind-see",
  "upanishad-devas-asuras-song-of-breath",
  "upanishad-five-deities-and-queen-bee",
  "upanishad-gargi-imperishable-warp-woof",
  "upanishad-golden-lid-over-truth",
  "upanishad-honey-and-rivers-into-sea",
  "upanishad-inverted-ashvattha-and-mirrors",
  "upanishad-janaka-lights-and-caterpillar",
  "upanishad-king-ashvapati-five-seekers",
  "upanishad-king-brihadratha-dry-well",
  "upanishad-ladder-of-bliss-beyond-craving",
  "upanishad-life-as-sacrifice-ghora-krishna",
  "upanishad-mundaka-rivers-and-sparks",
  "upanishad-pratardana-inner-agnihotra-indra",
  "upanishad-shakalya-how-many-gods",
  "upanishad-shaunaka-higher-lower-knowledge",
  "upanishad-shilaka-dalbhya-pravahana",
  "upanishad-shvetaketu-proud-scholar-clay",
  "upanishad-small-lotus-inside-heart",
  "upanishad-sunbeams-sleep-and-om",
  "upanishad-taittiriya-graduation-charge",
  "upanishad-ushasti-beggars-beans",
  "upanishad-white-dog-chant",
  "vikram-anangadeva-golden-deer",
  "vikram-bhadrabahu-clever-mantragupta",
  "vikram-bhartrihari-fruit-immortality",
  "vikram-bhimaparakrama-vetala-bridge",
  "vikram-chandrasvamin-magic-staff",
  "vikram-devasena-foot-ointment",
  "vikram-ekakikesarin-unaging-fruit",
  "vikram-gambler-who-outwitted-yama",
  "vikram-indra-court-and-shalivahana",
  "vikram-kesata-and-rupavati",
  "vikram-krishnasakti-and-khandavataka",
  "vikram-kumudika-and-vikramasinha",
  "vikram-kusumayudha-and-garland-maker",
  "vikram-madanamanjari-and-agnisikha",
  "vikram-maina-and-parrot-debate",
  "vikram-malyavat-born-in-ujjayini",
  "vikram-muladeva-and-warm-mangoes",
  "vikram-muladeva-son-two-riddles",
  "vikram-painter-and-malayavati",
  "vikram-pushkaraksha-swans-manasa",
  "vikram-sentinel-demon-three-births",
  "vikram-shantshil-rubies-and-vow",
  "vikram-srutadhi-cursed-as-dry-tree",
  "vikram-suravarman-conquered-wrath",
  "vikram-thinthakarala-and-kalavati"
]);

const THEME_PATTERNS = {
  "Wisdom": /\b(wisdom|wise|sage|master|teacher|truth|insight|knowledge|disciple|enlighten|understanding|learn|teach|philosoph|silent|silence|mind|self|immortal)\b/i,
  "Kindness": /\b(kindness|kind|generous|charity|help|gift|alms|give|gave|mercy|forgive|gentle|neighbor|friend|guest|hospitality|share|bless)\b/i,
  "Patience": /\b(patience|patient|wait|waited|waiting|endure|endured|forbear|calm|slow|slowly|persist|steady|grace|time|season|forgive)\b/i,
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

function resolveAddedDate(story) {
  if (story.addedDate) return story.addedDate;
  if (STORY_BATCH_2_IDS.has(story.id)) return STORY_BATCH_2_DATE;
  if (STORY_BATCH_1_IDS.has(story.id)) return STORY_BATCH_1_DATE;
  return null;
}

function buildStoryMetadataIndex(stories) {
  const map = Object.create(null);

  stories.forEach(st => {
    const wordCount = typeof st.wordCount === "number"
      ? st.wordCount
      : (st.content || "").trim().split(/\s+/).filter(Boolean).length;
    const lengthCategory = st.category || (wordCount < 150 ? "flash" : wordCount <= 500 ? "mid" : "deep");
    const addedDate = resolveAddedDate(st);

    if (addedDate) st.addedDate = addedDate;

    map[st.id] = {
      wordCount,
      lengthCategory: lengthCategory.toLowerCase(),
      region: st.region || inferRegion(st),
      readTimeBucket: inferReadTimeBucket(wordCount),
      themes: Array.isArray(st.themes) && st.themes.length ? st.themes : inferThemes(st),
      moods: Array.isArray(st.moods) && st.moods.length ? st.moods : inferMoods(st),
      authorType: st.authorType || inferAuthorType(st),
      addedDate
    };
  });

  return map;
}
