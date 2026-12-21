// RetroStories Application Logic

// GitHub Repository Configuration (Update this for your site!)
const GITHUB_CONFIG = {
  username: "worstcod", // Replace with your GitHub Username
  repo: "stories.github.io"        // Replace with your repository name
};

// Web3Forms Access Key for direct background email submission
// (Go to https://web3forms.com/ to get a free Access Key for your email address)
const WEB3FORMS_ACCESS_KEY = "67175eb2-6218-4080-94db-64f039419675";

// Storage Keys (Versioned for safe upgrades & corrupted-storage resilience)
const STORAGE_KEYS = {
  THEME: "retro_theme",
  FONT: "retro_font",
  READING_HISTORY: "retro_reading_history_v2",
  LEGACY_READ: "retro_read_stories",
  RECENT_DISPLAYED: "retro_recent_displayed_v2",
  BALANCED_RANDOM: "retro_balanced_random_v2",
  NOTIFY_ENABLED: "retro_notify_enabled",
  LAST_DAILY_NOTIFY: "retro_last_daily_date"
};
const MAX_RECENT_DISPLAYED = 5;

function safeStorageGet(key) {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
  } catch (e) {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, String(value));
    }
  } catch (e) {}
}

function safeStorageRemove(key) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(key);
    }
  } catch (e) {}
}

// State Management
let STORY_META = {};
let activeReadTimer = null;

let state = {
  activeStoryId: null,
  activeCategory: "all", // "all", "flash", "mid", "deep"
  activeGroups: [],
  activeLengths: [],
  activeTraditions: [],
  activeRegions: [],
  activeReadTimes: [],
  activeThemes: [],
  activeMoods: [],
  activeAuthorTypes: [],
  activeViews: [], // "recent", "read-history"
  unreadOnly: false,
  balancedRandom: true,
  sortOrder: "default", // "default", "words-asc", "words-desc"
  fullscreen: false,
  searchQuery: "",
  readingHistory: {}, // { [storyId]: { readAt, method } }
  readStories: [],    // Synchronized array of read IDs
  recentStoryIds: [], // Last 5 displayed random/discovery IDs
  theme: "light",     // "light", "ambient", "inverted"
  fontStyle: "serif", // "serif", "sans", "mono"
  expandedAuthors: {} // Tracks which accordions are open
};

// Initialize the Application
document.addEventListener("DOMContentLoaded", () => {
  STORY_META = typeof buildStoryMetadataIndex === "function"
    ? buildStoryMetadataIndex(STORIES_INDEX)
    : {};

  loadStateFromLocalStorage();
  initThemeAndFont();
  initFontCycle();
  initExploreGroups();
  initCategoryTabs();
  initDropdownFilters();
  initDiscoveryBar();
  initHistoryControls();
  initFullscreenMode();
  initSidebar();
  initSubmissionForm();
  initNotifications();
  initSwipeGestures();
  initKeyboardShortcuts();
  initSourcesOverlay();
  initServiceWorker();
  
  // Set initial layout
  syncFilterUI();
  updateHistoryUI();
  renderAccordionIndex();
  
  // Sync with browser back/forward history
  window.addEventListener("popstate", () => {
    const id = new URLSearchParams(window.location.search).get("story");
    if (id && STORIES_INDEX.some(s => s.id === id)) {
      loadStory(id, { skipHistory: true });
    } else {
      const daily = getDailyWisdomStory();
      if (daily) {
        loadStory(daily.id, { skipHistory: true, autoPreview: true });
      }
    }
  });

  // Load explicit ?story= deep link, otherwise deterministic Wisdom of the Day (never hardcoded Osho!)
  const urlParams = new URLSearchParams(window.location.search);
  const storyIdFromUrl = urlParams.get("story");
  if (storyIdFromUrl && STORIES_INDEX.some(s => s.id === storyIdFromUrl)) {
    loadStory(storyIdFromUrl, { skipHistory: true });
  } else {
    const daily = getDailyWisdomStory();
    if (daily) {
      loadStory(daily.id, { skipHistory: true, autoPreview: true });
    } else {
      showPlaceholder();
    }
  }
});

// --- Theme, Font & Resilient Reading History Persistence ---
function isStoryRead(storyId) {
  return Boolean(storyId && Object.prototype.hasOwnProperty.call(state.readingHistory, storyId));
}

function syncReadStoriesArray() {
  state.readStories = Object.keys(state.readingHistory);
}

function loadStateFromLocalStorage() {
  const savedTheme = safeStorageGet(STORAGE_KEYS.THEME);
  if (savedTheme === "light" || savedTheme === "ambient" || savedTheme === "inverted") {
    state.theme = savedTheme;
  }
  const savedFont = safeStorageGet(STORAGE_KEYS.FONT);
  if (savedFont === "serif" || savedFont === "sans" || savedFont === "mono") {
    state.fontStyle = savedFont;
  }
  const savedBalanced = safeStorageGet(STORAGE_KEYS.BALANCED_RANDOM);
  state.balancedRandom = savedBalanced !== "false";

  let historyMap = {};
  const rawHistory = safeStorageGet(STORAGE_KEYS.READING_HISTORY);
  if (rawHistory) {
    try {
      const parsed = JSON.parse(rawHistory);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        Object.keys(parsed).forEach(id => {
          const entry = parsed[id];
          if (typeof id === "string" && id.trim() && entry && typeof entry === "object") {
            historyMap[id] = {
              readAt: typeof entry.readAt === "string" ? entry.readAt : new Date().toISOString(),
              method: typeof entry.method === "string" ? entry.method : "manual"
            };
          }
        });
      }
    } catch (e) {
      historyMap = {};
    }
  } else {
    const rawLegacy = safeStorageGet(STORAGE_KEYS.LEGACY_READ);
    if (rawLegacy) {
      try {
        const legacyArr = JSON.parse(rawLegacy);
        if (Array.isArray(legacyArr)) {
          const now = new Date().toISOString();
          legacyArr.forEach(id => {
            if (typeof id === "string" && id.trim()) {
              historyMap[id] = { readAt: now, method: "migrated" };
            }
          });
          safeStorageSet(STORAGE_KEYS.READING_HISTORY, JSON.stringify(historyMap));
        }
      } catch (e) {}
    }
  }
  state.readingHistory = historyMap;
  syncReadStoriesArray();

  const rawRecent = safeStorageGet(STORAGE_KEYS.RECENT_DISPLAYED);
  if (rawRecent) {
    try {
      const arr = JSON.parse(rawRecent);
      if (Array.isArray(arr)) {
        state.recentStoryIds = arr
          .filter(id => typeof id === "string" && id.trim())
          .slice(-MAX_RECENT_DISPLAYED);
      }
    } catch (e) {
      state.recentStoryIds = [];
    }
  }
}

function applyThemeMode(themeMode) {
  const root = document.documentElement;
  const body = document.body;
  const themeToggle = document.getElementById("theme-toggle");
  const mode = (themeMode === "ambient" || themeMode === "inverted") ? themeMode : "light";
  state.theme = mode;

  root.classList.remove("ambient-mode", "inverted-mode");
  body.classList.remove("ambient-mode", "inverted-mode");
  if (mode === "ambient") {
    root.classList.add("ambient-mode");
    body.classList.add("ambient-mode");
  } else if (mode === "inverted") {
    root.classList.add("inverted-mode");
    body.classList.add("inverted-mode");
  }

  if (root.style) {
    root.style.colorScheme = mode === "inverted" ? "dark" : "light";
  }

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    const colorMap = { light: "#faf8f5", ambient: "#f5ebd0", inverted: "#1a1a1a" };
    metaThemeColor.setAttribute("content", colorMap[mode]);
  }

  if (themeToggle) {
    const labels = {
      light: "[ THEME: LIGHT ]",
      ambient: "[ THEME: AMBIENT ]",
      inverted: "[ THEME: DARK ]"
    };
    themeToggle.textContent = labels[mode];
  }
}

function initThemeAndFont() {
  const themeToggle = document.getElementById("theme-toggle");
  const themeOrder = ["light", "ambient", "inverted"];

  applyThemeMode(state.theme);
  updateActiveFont();

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const nextTheme = themeOrder[(themeOrder.indexOf(state.theme) + 1) % themeOrder.length];
      applyThemeMode(nextTheme);
      safeStorageSet(STORAGE_KEYS.THEME, state.theme);
      const names = { light: "Light paper", ambient: "Yellow ambient", inverted: "Dark contrast" };
      showToast(`Theme: ${names[state.theme]}`);
    });
  }
}

function initFontCycle() {
  const cycleBtn = document.getElementById("font-cycle-btn");
  if (!cycleBtn) return;

  cycleBtn.textContent = `[ FONT: ${state.fontStyle.toUpperCase()} ]`;

  const fonts = ["serif", "sans", "mono"];
  cycleBtn.addEventListener("click", () => {
    const currentIdx = fonts.indexOf(state.fontStyle);
    const nextIdx = (currentIdx + 1) % fonts.length;
    state.fontStyle = fonts[nextIdx];
    cycleBtn.textContent = `[ FONT: ${state.fontStyle.toUpperCase()} ]`;
    updateActiveFont();
    safeStorageSet(STORAGE_KEYS.FONT, state.fontStyle);
    showToast(`Font: ${state.fontStyle.toUpperCase()}`);
  });
}

function updateActiveFont() {
  const root = document.documentElement;
  const body = document.body;
  root.classList.remove("font-mode-serif", "font-mode-sans", "font-mode-mono");
  body.classList.remove("font-mode-serif", "font-mode-sans", "font-mode-mono");

  if (state.fontStyle === "serif") {
    root.style.setProperty("--font-active-reading", "var(--font-reading-serif)");
    root.classList.add("font-mode-serif");
    body.classList.add("font-mode-serif");
  } else if (state.fontStyle === "sans") {
    root.style.setProperty("--font-active-reading", "var(--font-reading-sans)");
    root.classList.add("font-mode-sans");
    body.classList.add("font-mode-sans");
  } else {
    root.style.setProperty("--font-active-reading", "var(--font-reading-mono)");
    root.classList.add("font-mode-mono");
    body.classList.add("font-mode-mono");
  }
}

// --- Filter State Helpers ---
function toggleArrayFilter(arr, value) {
  const idx = arr.indexOf(value);
  if (idx === -1) {
    arr.push(value);
  } else {
    arr.splice(idx, 1);
  }
}

function countAdvancedFilters() {
  return (
    state.activeTraditions.length +
    state.activeRegions.length +
    state.activeReadTimes.length +
    state.activeThemes.length +
    state.activeMoods.length +
    state.activeAuthorTypes.length
  );
}

function hasActiveFilters() {
  return (
    state.searchQuery.length > 0 ||
    state.activeGroups.length > 0 ||
    state.activeLengths.length > 0 ||
    state.activeViews.length > 0 ||
    state.unreadOnly ||
    state.sortOrder !== "default" ||
    countAdvancedFilters() > 0
  );
}

const DROPDOWN_BASE_LABELS = {
  activeTraditions: "Tradition",
  activeRegions: "Region",
  activeReadTimes: "Time",
  activeThemes: "Theme",
  activeMoods: "Mood",
  activeAuthorTypes: "Author"
};

function syncFilterUI() {
  state.activeCategory = state.activeLengths.length === 0 ? "all" : state.activeLengths[0];

  document.querySelectorAll(".group-card").forEach(btn => {
    const isActive = state.activeGroups.includes(btn.dataset.group);
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });

  document.querySelectorAll(".categories-bar .cat-tab").forEach(tab => {
    const cat = tab.dataset.category;
    const isActive = cat === "all"
      ? state.activeLengths.length === 0
      : state.activeLengths.includes(cat);
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-pressed", String(isActive));
  });

  document.querySelectorAll("#discovery-pills [data-view]").forEach(btn => {
    const view = btn.dataset.view;
    let isActive = false;
    if (view === "all") {
      isActive = state.activeViews.length === 0 && !state.unreadOnly;
    } else if (view === "unread") {
      isActive = state.unreadOnly;
    } else {
      isActive = state.activeViews.includes(view);
    }
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });

  document.querySelectorAll("#dropdown-filters-bar .filter-dropdown").forEach(dd => {
    const facet = dd.dataset.facet;
    const selected = Array.isArray(state[facet]) ? state[facet] : [];
    const trigger = dd.querySelector(".dropdown-trigger");
    if (trigger) {
      const base = DROPDOWN_BASE_LABELS[facet] || facet;
      trigger.textContent = selected.length > 0 ? `${base} (${selected.length}) ▾` : `${base} ▾`;
      trigger.classList.toggle("has-selection", selected.length > 0);
    }
    dd.querySelectorAll(".dropdown-option").forEach(opt => {
      const val = opt.dataset.value;
      const isSelected = selected.includes(val);
      opt.classList.toggle("active", isSelected);
      opt.setAttribute("aria-pressed", String(isSelected));
      const checkSpan = opt.querySelector(".dd-check");
      if (checkSpan) checkSpan.textContent = isSelected ? "✓" : "";
    });
  });

  const sortBtn = document.getElementById("sort-order-btn");
  if (sortBtn) {
    const sortLabels = {
      "default": "[ SORT: DEFAULT ]",
      "words-asc": "[ WORDS: SHORT ↑ ]",
      "words-desc": "[ WORDS: LONG ↓ ]"
    };
    sortBtn.textContent = sortLabels[state.sortOrder] || "[ SORT: DEFAULT ]";
    sortBtn.classList.toggle("active", state.sortOrder !== "default");
  }

  const balBtn = document.getElementById("balanced-toggle-btn");
  if (balBtn) {
    balBtn.classList.toggle("active", state.balancedRandom);
    balBtn.setAttribute("aria-pressed", String(state.balancedRandom));
    balBtn.textContent = state.balancedRandom ? "[ BALANCE: ON ]" : "[ BALANCE: OFF ]";
  }

  const clearBtn = document.getElementById("clear-filters-btn");
  if (clearBtn) {
    clearBtn.hidden = !hasActiveFilters();
  }
}

function closeAllDropdowns(exceptDropdown = null) {
  document.querySelectorAll("#dropdown-filters-bar .filter-dropdown").forEach(dd => {
    if (exceptDropdown && dd === exceptDropdown) return;
    dd.classList.remove("open");
    const menu = dd.querySelector(".dropdown-menu");
    const trig = dd.querySelector(".dropdown-trigger");
    if (menu) menu.hidden = true;
    if (trig) trig.setAttribute("aria-expanded", "false");
  });
}

function applyFiltersAndRefresh(toastMsg, syncReadingPane = false) {
  syncFilterUI();
  renderAccordionIndex();
  if (syncReadingPane) {
    const filtered = getFilteredStories();
    if (filtered.length > 0 && !filtered.some(s => s.id === state.activeStoryId)) {
      loadStory(filtered[0].id, { skipHistory: true, autoPreview: true });
    }
  }
  if (toastMsg) showToast(toastMsg);
}

function clearAllFilters() {
  state.activeGroups = [];
  state.activeLengths = [];
  state.activeTraditions = [];
  state.activeRegions = [];
  state.activeReadTimes = [];
  state.activeThemes = [];
  state.activeMoods = [];
  state.activeAuthorTypes = [];
  state.activeViews = [];
  state.unreadOnly = false;
  state.sortOrder = "default";
  state.searchQuery = "";
  const searchBox = document.getElementById("search-box");
  if (searchBox) searchBox.value = "";
  closeAllDropdowns();
  applyFiltersAndRefresh("All filters cleared");
}

// --- Explore Category Groups (Multi-Select) ---
function initExploreGroups() {
  document.querySelectorAll(".group-card").forEach(card => {
    card.addEventListener("click", () => {
      toggleArrayFilter(state.activeGroups, card.dataset.group);
      applyFiltersAndRefresh(null, true);
    });
  });
}

// --- Length Category Tabs & Word-Count Sorting ---
function initCategoryTabs() {
  const tabs = document.querySelectorAll(".categories-bar .cat-tab");
  const sortBtn = document.getElementById("sort-order-btn");
  const clearFiltersBtn = document.getElementById("clear-filters-btn");

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const cat = tab.dataset.category;
      if (cat === "all") {
        state.activeLengths = [];
        state.sortOrder = "default";
      } else {
        state.activeLengths = [cat];
        state.sortOrder = cat === "deep" ? "words-desc" : "words-asc";
      }
      const label = state.activeLengths.length === 0
        ? "ALL"
        : state.activeLengths[0].toUpperCase();
      applyFiltersAndRefresh(`Length: ${label}`, true);
    });
  });

  if (sortBtn) {
    sortBtn.addEventListener("click", () => {
      const order = ["default", "words-asc", "words-desc"];
      state.sortOrder = order[(order.indexOf(state.sortOrder) + 1) % order.length];
      applyFiltersAndRefresh();
    });
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", () => {
      clearAllFilters();
    });
  }
}

// --- Dropdown Filters Bar (Tradition, Region, Time, Theme, Mood, Author) ---
function initDropdownFilters() {
  const bar = document.getElementById("dropdown-filters-bar");
  if (!bar) return;

  const traditions = [...new Set(STORIES_INDEX.map(s => s.author))].sort();
  const opts = typeof FACET_OPTIONS !== "undefined" ? FACET_OPTIONS : {
    regions: [],
    readTimes: [],
    themes: [],
    moods: [],
    authorTypes: []
  };

  const facets = [
    { label: "Tradition", facet: "activeTraditions", items: traditions.map(t => ({ value: t, label: t })) },
    { label: "Region", facet: "activeRegions", items: opts.regions.map(r => ({ value: r, label: r })) },
    { label: "Time", facet: "activeReadTimes", items: opts.readTimes.map(rt => ({ value: rt.id, label: rt.label, title: rt.hint })) },
    { label: "Theme", facet: "activeThemes", items: opts.themes.map(th => ({ value: th, label: th })) },
    { label: "Mood", facet: "activeMoods", items: opts.moods.map(m => ({ value: m, label: m })) },
    { label: "Author", facet: "activeAuthorTypes", items: opts.authorTypes.map(a => ({ value: a, label: a })) }
  ];

  bar.innerHTML = "";
  const rowDiv = document.createElement("div");
  rowDiv.className = "dropdown-filters-row";

  const titleSpan = document.createElement("span");
  titleSpan.className = "dropdown-filter-label";
  titleSpan.textContent = "FILTERS:";
  rowDiv.appendChild(titleSpan);

  facets.forEach(group => {
    const dd = document.createElement("div");
    dd.className = "filter-dropdown";
    dd.dataset.facet = group.facet;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "dropdown-trigger";
    trigger.setAttribute("aria-expanded", "false");
    trigger.textContent = `${group.label} ▾`;

    const menu = document.createElement("div");
    menu.className = "dropdown-menu";
    menu.hidden = true;

    group.items.forEach(item => {
      const opt = document.createElement("button");
      opt.type = "button";
      opt.className = "dropdown-option";
      opt.dataset.facet = group.facet;
      opt.dataset.value = item.value;
      opt.setAttribute("aria-pressed", "false");
      if (item.title) opt.title = item.title;

      const labelEl = document.createElement("span");
      labelEl.textContent = item.label;
      const checkEl = document.createElement("span");
      checkEl.className = "dd-check";
      opt.appendChild(labelEl);
      opt.appendChild(checkEl);

      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleArrayFilter(state[group.facet], item.value);
        applyFiltersAndRefresh(null, true);
      });
      menu.appendChild(opt);
    });

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAllDropdowns(dd);
      menu.hidden = !willOpen;
      dd.classList.toggle("open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });

    dd.appendChild(trigger);
    dd.appendChild(menu);
    rowDiv.appendChild(dd);
  });

  bar.appendChild(rowDiv);

  document.addEventListener("click", (e) => {
    if (!bar.contains(e.target)) {
      closeAllDropdowns();
    }
  });
}

// --- Discovery Views, Balanced Mode & Daily Wisdom ---
function initDiscoveryBar() {
  const randomBtn = document.getElementById("random-story-btn");
  const surpriseBtn = document.getElementById("surprise-me-btn");
  const dailyBtn = document.getElementById("daily-wisdom-btn");
  const balancedBtn = document.getElementById("balanced-toggle-btn");
  const viewButtons = document.querySelectorAll("#discovery-pills [data-view]");

  if (randomBtn) {
    randomBtn.addEventListener("click", () => {
      readRandomStory();
    });
  }

  if (surpriseBtn) {
    surpriseBtn.addEventListener("click", () => {
      surpriseMeStory();
    });
  }

  if (dailyBtn) {
    dailyBtn.addEventListener("click", () => {
      const daily = getDailyWisdomStory();
      if (daily) {
        loadStory(daily.id);
        showToast(`Wisdom of the Day: ${daily.title}`);
      }
    });
  }

  if (balancedBtn) {
    balancedBtn.addEventListener("click", () => {
      state.balancedRandom = !state.balancedRandom;
      safeStorageSet(STORAGE_KEYS.BALANCED_RANDOM, String(state.balancedRandom));
      syncFilterUI();
      showToast(state.balancedRandom ? "Balanced tradition discovery enabled" : "Uniform archive random enabled");
    });
  }

  viewButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      if (view === "all") {
        state.activeViews = [];
        state.unreadOnly = false;
      } else if (view === "unread") {
        state.unreadOnly = !state.unreadOnly;
      } else {
        toggleArrayFilter(state.activeViews, view);
      }
      applyFiltersAndRefresh();
    });
  });
}

function initHistoryControls() {
  const clearBtn = document.getElementById("clear-history-btn");
  const confirmBtn = document.getElementById("confirm-clear-history-btn");
  const cancelBtn = document.getElementById("cancel-clear-history-btn");
  if (!clearBtn || !confirmBtn || !cancelBtn) return;

  const resetConfirm = () => {
    clearBtn.hidden = false;
    confirmBtn.hidden = true;
    cancelBtn.hidden = true;
  };

  clearBtn.addEventListener("click", () => {
    clearBtn.hidden = true;
    confirmBtn.hidden = false;
    cancelBtn.hidden = false;
  });

  cancelBtn.addEventListener("click", resetConfirm);

  confirmBtn.addEventListener("click", () => {
    clearReadingHistory();
    resetConfirm();
  });
}

// --- Full-Screen Reading Mode ---
function toggleFullscreenReading(forceState) {
  const next = typeof forceState === "boolean" ? forceState : !state.fullscreen;
  state.fullscreen = next;
  document.body.classList.toggle("fullscreen-reading", next);

  const exitBtn = document.getElementById("exit-fullscreen-btn");
  const hdrBtn = document.getElementById("fullscreen-toggle-btn");
  const storyFsBtn = document.getElementById("story-fullscreen-btn");

  if (exitBtn) exitBtn.hidden = !next;
  if (hdrBtn) {
    hdrBtn.setAttribute("aria-pressed", String(next));
    hdrBtn.textContent = next ? "[ EXIT FULL SCREEN ]" : "[ FULL SCREEN ]";
  }
  if (storyFsBtn) {
    storyFsBtn.textContent = next ? "[ EXIT FULL SCREEN ]" : "[ FULL SCREEN ]";
  }
  if (next) {
    window.scrollTo(0, 0);
    const pane = document.getElementById("reading-pane");
    if (pane) pane.scrollTop = 0;
  }

  try {
    if (next && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!next && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch (e) {}
}

function initFullscreenMode() {
  const hdrBtn = document.getElementById("fullscreen-toggle-btn");
  const exitBtn = document.getElementById("exit-fullscreen-btn");

  if (hdrBtn) {
    hdrBtn.addEventListener("click", () => toggleFullscreenReading());
  }
  if (exitBtn) {
    exitBtn.addEventListener("click", () => toggleFullscreenReading(false));
  }

  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && state.fullscreen) {
      toggleFullscreenReading(false);
    }
  });
}

// --- Sidebar Search & Accordion ---
function initSidebar() {
  const searchBox = document.getElementById("search-box");
  const sidebarToggle = document.getElementById("mobile-sidebar-toggle");
  const sidebar = document.getElementById("sidebar");
  let debounceTimer;
  
  // Search box input with debounce & Escape-to-clear
  searchBox.addEventListener("input", (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.searchQuery = e.target.value.toLowerCase();
      applyFiltersAndRefresh();
    }, 250);
  });
  searchBox.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && searchBox.value) {
      e.stopPropagation();
      searchBox.value = "";
      state.searchQuery = "";
      applyFiltersAndRefresh();
    }
  });

  // Mobile drawer toggle
  sidebarToggle.addEventListener("click", () => {
    sidebar.classList.toggle("mobile-open");
    const isOpen = sidebar.classList.contains("mobile-open");
    sidebarToggle.textContent = isOpen ? "[ CLOSE INDEX ]" : "[ OPEN INDEX ]";
    sidebarToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

function getStoryWordCount(story) {
  const meta = STORY_META[story.id];
  if (meta && typeof meta.wordCount === "number") return meta.wordCount;
  return (story.content || "").trim().split(/\s+/).filter(Boolean).length;
}

function getWordLengthCategory(wordCount) {
  if (wordCount < 150) return "flash";
  if (wordCount <= 500) return "mid";
  return "deep";
}

function formatReadTime(wordCount, compact = false) {
  if (wordCount < 150) return compact ? "< 1m" : "< 1 min read";
  if (wordCount <= 500) {
    const mins = Math.min(3, Math.max(1, Math.ceil(wordCount / 200)));
    return compact ? `${mins}m` : `${mins} min read`;
  }
  if (wordCount <= 600) {
    return compact ? "3+m" : "3+ min read";
  }
  const mins = Math.ceil(wordCount / 200);
  return compact ? `${mins}m` : `${mins} min read`;
}

// Multi-Facet Filter Engine + Strict Word-Count Filter & Sorting
function getFilteredStories() {
  const groupsList = typeof STORY_GROUPS !== "undefined" ? STORY_GROUPS : [];
  const activeGroupObjects = state.activeGroups.length > 0
    ? groupsList.filter(g => state.activeGroups.includes(g.id))
    : [];

  const results = STORIES_INDEX.filter(story => {
    const meta = STORY_META[story.id];
    const wordCount = getStoryWordCount(story);
    const category = getWordLengthCategory(wordCount);

    if (activeGroupObjects.length > 0) {
      const inAnyGroup = activeGroupObjects.some(g => g.collections.has(story.author));
      if (!inAnyGroup) return false;
    }

    if (state.activeLengths.length > 0 && !state.activeLengths.includes(category)) {
      return false;
    }

    if (state.activeTraditions.length > 0 && !state.activeTraditions.includes(story.author)) {
      return false;
    }

    if (meta) {
      if (state.activeRegions.length > 0 && !state.activeRegions.includes(meta.region)) {
        return false;
      }
      if (state.activeReadTimes.length > 0 && !state.activeReadTimes.includes(meta.readTimeBucket)) {
        return false;
      }
      if (state.activeThemes.length > 0 && !state.activeThemes.some(t => meta.themes.includes(t))) {
        return false;
      }
      if (state.activeMoods.length > 0 && !state.activeMoods.some(m => meta.moods.includes(m))) {
        return false;
      }
      if (state.activeAuthorTypes.length > 0 && !state.activeAuthorTypes.includes(meta.authorType)) {
        return false;
      }
      if (state.activeViews.length > 0) {
        const matchesView =
          (state.activeViews.includes("recent") && Boolean(meta.addedDate)) ||
          (state.activeViews.includes("read-history") && isStoryRead(story.id));
        if (!matchesView) return false;
      }
    }

    if (state.unreadOnly && isStoryRead(story.id)) {
      return false;
    }

    if (state.searchQuery.length > 0) {
      const q = state.searchQuery;
      const matchesMeta = meta
        ? (meta.region.toLowerCase().includes(q) ||
           meta.themes.some(t => t.toLowerCase().includes(q)) ||
           meta.moods.some(m => m.toLowerCase().includes(q)))
        : false;
      const matchesSearch =
        story.title.toLowerCase().includes(q) ||
        story.author.toLowerCase().includes(q) ||
        story.content.toLowerCase().includes(q) ||
        matchesMeta;
      if (!matchesSearch) return false;
    }

    return true;
  });

  if (state.activeViews.includes("read-history")) {
    results.sort((a, b) => {
      const ta = (state.readingHistory[a.id] && state.readingHistory[a.id].readAt) || "";
      const tb = (state.readingHistory[b.id] && state.readingHistory[b.id].readAt) || "";
      return tb.localeCompare(ta);
    });
  } else if (state.activeViews.includes("recent")) {
    results.sort((a, b) => {
      const da = (STORY_META[a.id] && STORY_META[a.id].addedDate) || "";
      const db = (STORY_META[b.id] && STORY_META[b.id].addedDate) || "";
      return db.localeCompare(da);
    });
  } else if (state.sortOrder === "words-asc") {
    results.sort((a, b) => getStoryWordCount(a) - getStoryWordCount(b));
  } else if (state.sortOrder === "words-desc") {
    results.sort((a, b) => getStoryWordCount(b) - getStoryWordCount(a));
  }

  return results;
}

// Render the sidebar accordion list dynamically
function renderAccordionIndex() {
  const container = document.getElementById("accordion-list");
  container.innerHTML = "";
  
  const filteredStories = getFilteredStories();
  const countEl = document.getElementById("search-count");
  if (countEl) {
    if (hasActiveFilters()) {
      const sortSuffix = state.sortOrder === "words-asc"
        ? " · SHORTEST FIRST"
        : state.sortOrder === "words-desc"
        ? " · LONGEST FIRST"
        : "";
      countEl.textContent = `${filteredStories.length} ${filteredStories.length === 1 ? "STORY" : "STORIES"}${sortSuffix}`;
    } else {
      countEl.textContent = "";
    }
  }

  const prevBtn = document.getElementById("prev-story-btn");
  const nextBtn = document.getElementById("next-story-btn");
  if (prevBtn && nextBtn) {
    const hideNav = filteredStories.length <= 1;
    prevBtn.style.display = hideNav ? "none" : "";
    nextBtn.style.display = hideNav ? "none" : "";
  }
  
  // Group stories by author
  const authorGroups = {};
  filteredStories.forEach(story => {
    if (!authorGroups[story.author]) {
      authorGroups[story.author] = [];
    }
    authorGroups[story.author].push(story);
  });
  
  const authors = Object.keys(authorGroups).sort();
  
  if (authors.length === 0) {
    container.innerHTML = `<p style="padding: 1.5rem; text-align: center; opacity: 0.6; font-size: 0.85rem;">No stories match current filters</p>`;
    return;
  }
  
  authors.forEach(author => {
    const authorStories = authorGroups[author];
    if (state.sortOrder === "words-asc") {
      authorStories.sort((a, b) => getStoryWordCount(a) - getStoryWordCount(b));
    } else if (state.sortOrder === "words-desc") {
      authorStories.sort((a, b) => getStoryWordCount(b) - getStoryWordCount(a));
    }
    const itemDiv = document.createElement("div");
    itemDiv.className = "accordion-item";
    itemDiv.dataset.author = author;
    
    // Auto-expand if searching or actively filtering by word-count/facet
    const isSearching = state.searchQuery.length > 0;
    const isExpanded = Boolean(isSearching || state.expandedAuthors[author]);
    
    if (isExpanded) {
      itemDiv.classList.add("active");
    }
    
    // Header (pure DOM + textContent: XSS-safe & zero innerHTML parsing cost)
    const headerBtn = document.createElement("button");
    headerBtn.className = "accordion-header";
    headerBtn.type = "button";
    headerBtn.setAttribute("aria-expanded", String(isExpanded));
    const hdrTitleSpan = document.createElement("span");
    hdrTitleSpan.textContent = `${author.toUpperCase()} (${authorStories.length})`;
    const hdrIconSpan = document.createElement("span");
    hdrIconSpan.className = "accordion-icon";
    hdrIconSpan.textContent = isExpanded ? "−" : "+";
    headerBtn.appendChild(hdrTitleSpan);
    headerBtn.appendChild(hdrIconSpan);
    
    // Content story list
    const contentUl = document.createElement("ul");
    contentUl.className = "accordion-content";
    
    authorStories.forEach(story => {
      const isRead = state.readStories.includes(story.id);
      const isActive = story.id === state.activeStoryId;
      
      const wordCount = getStoryWordCount(story);
      const readTime = formatReadTime(wordCount, true);

      const li = document.createElement("li");
      li.className = `accordion-story-link ${isActive ? "active" : ""}`;
      li.dataset.storyId = story.id;
      li.setAttribute("data-story-id", story.id);
      li.setAttribute("tabindex", "0");
      li.setAttribute("role", "button");
      const liLeft = document.createElement("span");
      liLeft.textContent = story.title;
      const rtSpan = document.createElement("span");
      rtSpan.className = "sidebar-read-time";
      rtSpan.textContent = state.sortOrder !== "default" ? `(${wordCount}w · ${readTime})` : `(${readTime})`;
      liLeft.appendChild(rtSpan);
      const markSpan = document.createElement("span");
      markSpan.className = "story-read-mark";
      markSpan.textContent = isRead ? "✓" : "";
      li.appendChild(liLeft);
      li.appendChild(markSpan);
      
      const openFromSidebar = () => {
        loadStory(story.id);
        
        // Mobile auto-close drawer
        const sidebar = document.getElementById("sidebar");
        const sidebarToggle = document.getElementById("mobile-sidebar-toggle");
        if (sidebar.classList.contains("mobile-open")) {
          sidebar.classList.remove("mobile-open");
          sidebarToggle.textContent = "[ OPEN INDEX ]";
          sidebarToggle.setAttribute("aria-expanded", "false");
        }
      };
      li.addEventListener("click", openFromSidebar);
      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFromSidebar();
        }
      });
      
      contentUl.appendChild(li);
    });
    
    // Toggle accordion collapse
    headerBtn.addEventListener("click", () => {
      const isOpen = itemDiv.classList.toggle("active");
      state.expandedAuthors[author] = isOpen;
      headerBtn.setAttribute("aria-expanded", String(isOpen));
      headerBtn.querySelector(".accordion-icon").textContent = isOpen ? "−" : "+";
    });
    
    itemDiv.appendChild(headerBtn);
    itemDiv.appendChild(contentUl);
    container.appendChild(itemDiv);
  });
}

// Fast O(N_li) in-place update on story change without rebuilding all 1,055 nodes
function updateSidebarActiveState(storyId, authorName) {
  const container = document.getElementById("accordion-list");
  if (!container) return;
  container.querySelectorAll(".accordion-story-link").forEach(li => {
    const id = li.getAttribute("data-story-id") || li.dataset.storyId;
    if (id === storyId) {
      li.classList.add("active");
      const mark = li.querySelector(".story-read-mark");
      if (mark) mark.textContent = "✓";
    } else {
      li.classList.remove("active");
    }
  });
  container.querySelectorAll(".accordion-item").forEach(item => {
    const hdr = item.querySelector(".accordion-header");
    if ((item.dataset.author === authorName || (hdr && hdr.textContent.toUpperCase().includes(authorName.toUpperCase() + " ("))) && !item.classList.contains("active")) {
      item.classList.add("active");
      if (hdr) {
        hdr.setAttribute("aria-expanded", "true");
        const ico = hdr.querySelector(".accordion-icon");
        if (ico) ico.textContent = "−";
      }
    }
  });
}

// --- Story Reader ---
function showPlaceholder() {
  const pane = document.getElementById("reading-pane");
  pane.innerHTML = `
    <div class="story-placeholder">
      <h2>NO STORY LOADED</h2>
      <p>Select a story from the index or click the random button above to start reading.</p>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSourceBookLink(source) {
  const safeUrl = source && source.url && /^https?:\/\//i.test(source.url) ? escapeHtml(source.url) : "";
  const book = escapeHtml(source && source.book ? source.book : "");
  return safeUrl ? `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${book}</a>` : book;
}

function loadStory(storyId, options = {}) {
  state.activeStoryId = storyId;
  if (activeReadTimer) {
    clearTimeout(activeReadTimer);
    activeReadTimer = null;
  }

  // Retrieve story directly from preloaded STORIES_INDEX array (NO FETCH / CORS errors!)
  const storyObj = STORIES_INDEX.find(s => s.id === storyId);
  if (!storyObj) {
    showPlaceholder();
    return;
  }

  recordRecentStory(storyId);

  if (!options.skipHistory) {
    try {
      if (window.history && typeof window.history.replaceState === "function" && window.location && window.location.protocol !== "file:") {
        const url = new URL(window.location.href);
        url.searchParams.set("story", storyId);
        window.history.replaceState({ storyId }, "", url.toString());
      }
    } catch (e) {}
  }

  const meta = STORY_META[storyObj.id];
  const wordCount = getStoryWordCount(storyObj);
  const readTimeLabel = formatReadTime(wordCount, false);
  const dailyStory = getDailyWisdomStory();
  const isDailyStory = dailyStory && dailyStory.id === storyObj.id;

  // Keep reading header clean & quiet; place full interactive tags cleanly at the bottom
  const dailyBadgeHtml = isDailyStory
    ? `<div class="story-tags"><span class="story-tag-pill active">WISDOM OF THE DAY · ${escapeHtml(getLocalDateKey())}</span></div>`
    : "";

  const bottomTagItems = [{ facet: "activeTraditions", value: storyObj.author, label: storyObj.author }];
  if (meta) {
    bottomTagItems.push({ facet: "activeRegions", value: meta.region, label: meta.region });
    bottomTagItems.push({ facet: "activeReadTimes", value: meta.readTimeBucket, label: readTimeLabel });
    bottomTagItems.push({ facet: "activeAuthorTypes", value: meta.authorType, label: meta.authorType });
    meta.themes.slice(0, 3).forEach(th => bottomTagItems.push({ facet: "activeThemes", value: th, label: th }));
    meta.moods.slice(0, 2).forEach(md => bottomTagItems.push({ facet: "activeMoods", value: md, label: md }));
  }

  let sourceHtml = "";
  if (storyObj.source && storyObj.source.book) {
    const s = storyObj.source;
    const bookLabel = formatSourceBookLink(s);
    const details = [s.storyRef, s.translator || s.authorOrCompiler, s.copyright]
      .filter(Boolean)
      .map(escapeHtml)
      .join(" • ");
    sourceHtml = `<div class="story-source-credit"><strong>Source:</strong> ${bookLabel}${details ? " — " + details : ""}</div>`;
  }

  const alreadyRead = isStoryRead(storyId);

  // Set the reading panel content
  const pane = document.getElementById("reading-pane");
  pane.innerHTML = `
    <div class="reading-content-wrapper">
      <div class="story-meta">
        <h2>${escapeHtml(storyObj.title)}</h2>
        <div class="story-details">
          <span>By: ${escapeHtml(storyObj.author)}</span>
          <span>•</span>
          <span>${readTimeLabel}</span>
          <span>•</span>
          <span>${wordCount} words</span>
        </div>
        ${dailyBadgeHtml}
      </div>
      <div class="story-body" id="story-text-body"></div>
      <div class="story-bottom-tags" id="story-bottom-tags"><span class="story-tags-label">TAGS:</span></div>
      ${sourceHtml}
      
      <!-- Story Navigation & Utility Buttons -->
      <div class="story-navigation">
        <button class="pixel-btn" type="button" id="prev-story-btn">[ PREVIOUS STORY ]</button>
        <div class="story-action-group">
          <button class="pixel-btn small ${alreadyRead ? "active" : ""}" type="button" id="toggle-read-btn" aria-pressed="${alreadyRead}">${alreadyRead ? "[ READ ✓ ]" : "[ MARK AS READ ]"}</button>
          <button class="pixel-btn small" type="button" id="copy-link-btn">[ COPY LINK ]</button>
          <button class="pixel-btn small" type="button" id="share-story-btn">[ SHARE ]</button>
          <button class="pixel-btn small" type="button" id="story-fullscreen-btn">${state.fullscreen ? "[ EXIT FULL SCREEN ]" : "[ FULL SCREEN ]"}</button>
        </div>
        <button class="pixel-btn" type="button" id="next-story-btn">[ NEXT STORY ]</button>
      </div>
    </div>
  `;

  // Render paragraphs safely inside #story-text-body
  const bodyEl = document.getElementById("story-text-body");
  const paragraphs = storyObj.content.trim().split(/\n\s*\n/).filter(Boolean);
  if (paragraphs.length > 0 && typeof document.createElement === "function") {
    paragraphs.forEach(p => {
      const pEl = document.createElement("p");
      pEl.textContent = p.trim();
      bodyEl.appendChild(pEl);
    });
  } else {
    bodyEl.textContent = storyObj.content;
  }

  // Render clickable bottom tags wired directly to the dropdown filter state
  const bottomTagsEl = document.getElementById("story-bottom-tags");
  if (bottomTagsEl && typeof document.createElement === "function") {
    bottomTagItems.forEach(tag => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "story-tag-pill";
      const list = state[tag.facet];
      if (Array.isArray(list) && list.includes(tag.value)) {
        btn.classList.add("active");
      }
      btn.dataset.facet = tag.facet;
      btn.dataset.value = tag.value;
      btn.textContent = tag.label;
      btn.addEventListener("click", () => {
        toggleArrayFilter(state[tag.facet], tag.value);
        btn.classList.toggle("active", state[tag.facet].includes(tag.value));
        applyFiltersAndRefresh(`Filter: ${tag.label}`);
      });
      bottomTagsEl.appendChild(btn);
    });
  }
  
  // Bind navigation, read toggle, copy link, share, and fullscreen buttons
  const prevBtn = document.getElementById("prev-story-btn");
  const nextBtn = document.getElementById("next-story-btn");
  const toggleReadBtn = document.getElementById("toggle-read-btn");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const shareBtn = document.getElementById("share-story-btn");
  const storyFsBtn = document.getElementById("story-fullscreen-btn");

  if (prevBtn && nextBtn) {
    const initialFiltered = getFilteredStories();
    if (initialFiltered.length <= 1) {
      prevBtn.style.display = "none";
      nextBtn.style.display = "none";
    }
    prevBtn.addEventListener("click", () => {
      const liveFiltered = getFilteredStories();
      if (liveFiltered.length === 0) return;
      const idx = liveFiltered.findIndex(s => s.id === storyId);
      const prevIdx = idx > 0 ? (idx - 1 + liveFiltered.length) % liveFiltered.length : liveFiltered.length - 1;
      loadStory(liveFiltered[prevIdx].id);
    });
    nextBtn.addEventListener("click", () => {
      const liveFiltered = getFilteredStories();
      if (liveFiltered.length === 0) return;
      const idx = liveFiltered.findIndex(s => s.id === storyId);
      const nextIdx = idx >= 0 ? (idx + 1) % liveFiltered.length : 0;
      loadStory(liveFiltered[nextIdx].id);
    });
  }

  if (toggleReadBtn) {
    toggleReadBtn.addEventListener("click", () => {
      if (isStoryRead(storyId)) {
        markStoryAsUnread(storyId);
        showToast("Marked as unread");
      } else {
        markStoryAsRead(storyId, "manual");
        showToast("Marked as read");
      }
    });
  }

  if (copyLinkBtn) {
    copyLinkBtn.addEventListener("click", () => {
      copyToClipboardText(getCanonicalStoryUrl(storyObj.id), "Story link copied!");
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", () => {
      shareStory(storyObj);
    });
  }

  if (storyFsBtn) {
    storyFsBtn.addEventListener("click", () => {
      toggleFullscreenReading();
    });
  }

  // Schedule sensible reading-interaction threshold (does not mark blind previews read!)
  scheduleReadTracking(storyId, wordCount, pane, Boolean(options.autoPreview));
  
  // Auto-scroll pane to top
  pane.scrollTop = 0;

  // Keep accordion parent expanded & highlight in-place without destroying 1,055 nodes
  state.expandedAuthors[storyObj.author] = true;
  updateSidebarActiveState(storyId, storyObj.author);
}

function getCanonicalStoryUrl(storyId) {
  if (window.location.protocol === "file:") {
    return `${window.location.href.split("?")[0]}?story=${encodeURIComponent(storyId)}`;
  }
  return `${window.location.origin}${window.location.pathname}?story=${encodeURIComponent(storyId)}`;
}

function copyToClipboardText(text, successMessage = "Copied to clipboard!") {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    navigator.clipboard.writeText(text)
      .then(() => showToast(successMessage))
      .catch(() => fallbackCopyText(text, successMessage));
  } else {
    fallbackCopyText(text, successMessage);
  }
}

function fallbackCopyText(text, successMessage) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand && document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(ok ? successMessage : "Copy link: " + text);
  } catch (e) {
    showToast("Copy to clipboard unavailable");
  }
}

function shareStory(storyObj) {
  const shareUrl = getCanonicalStoryUrl(storyObj.id);
  const shareData = {
    title: `${storyObj.title} — RetroStories`,
    text: `"${storyObj.title}" (${storyObj.author}) — ` + storyObj.content.substring(0, 140) + "...",
    url: shareUrl
  };
  if (navigator.share) {
    navigator.share(shareData).catch(err => {
      if (err && err.name === "AbortError") return;
      copyToClipboardText(shareUrl, "Story link copied!");
    });
  } else {
    copyToClipboardText(shareUrl, "Story link copied to clipboard!");
  }
}

// --- Deterministic Daily Story (Full Multi-Tradition Hash) ---
function getLocalDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function hashDateString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getDailyWisdomStory(dateKey = getLocalDateKey()) {
  if (!Array.isArray(STORIES_INDEX) || STORIES_INDEX.length === 0) return null;
  const traditions = [...new Set(STORIES_INDEX.map(s => s.author))].sort();
  const h1 = hashDateString(`retrostories:daily:tradition:${dateKey}`);
  const h2 = hashDateString(`retrostories:daily:story:${dateKey}`);
  const chosenTradition = traditions[h1 % traditions.length];
  const pool = STORIES_INDEX.filter(s => s.author === chosenTradition);
  const list = pool.length > 0 ? pool : STORIES_INDEX;
  return list[h2 % list.length] || STORIES_INDEX[0];
}

// --- Unbiased Fisher-Yates & Balanced Random Engine ---
function fisherYatesShuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function recordRecentStory(storyId) {
  if (!storyId) return;
  const filtered = state.recentStoryIds.filter(id => id !== storyId);
  filtered.push(storyId);
  state.recentStoryIds = filtered.slice(-MAX_RECENT_DISPLAYED);
  safeStorageSet(STORAGE_KEYS.RECENT_DISPLAYED, JSON.stringify(state.recentStoryIds));
}

function pickFromTier(tier, useBalanced) {
  if (!tier || tier.length === 0) return null;
  if (!useBalanced) {
    return fisherYatesShuffle(tier)[0];
  }
  // Balanced tradition discovery: pick uniformly among traditions represented in tier, then uniformly within that tradition
  const byTradition = Object.create(null);
  tier.forEach(story => {
    const key = story.author || "Unknown";
    if (!byTradition[key]) byTradition[key] = [];
    byTradition[key].push(story);
  });
  const eligibleTraditions = fisherYatesShuffle(Object.keys(byTradition));
  if (eligibleTraditions.length === 0) return null;
  const pickedTradition = eligibleTraditions[0];
  return fisherYatesShuffle(byTradition[pickedTradition])[0];
}

function selectRandomEligibleStory(eligiblePool, options = {}) {
  if (!Array.isArray(eligiblePool) || eligiblePool.length === 0) return null;

  const recentSet = new Set(state.recentStoryIds);
  const currentId = state.activeStoryId;

  // Never force artificial tradition balancing if the visitor filtered to a single tradition
  const singleExplicitTradition = state.activeTraditions.length === 1;
  const useBalanced = Boolean(options.balanced && !singleExplicitTradition);

  let pool = eligiblePool;
  if (options.preferMeaningful) {
    const meaningful = eligiblePool.filter(s => {
      const m = STORY_META[s.id];
      if (!m) return true;
      return (
        m.moods.includes("Thought-provoking") ||
        m.moods.includes("Inspiring") ||
        m.themes.includes("Wisdom") ||
        m.themes.includes("Compassion")
      );
    });
    if (meaningful.length > 0) pool = meaningful;
  }

  // Tier 1: Unread AND not in recent 5 AND not active story
  const tier1 = pool.filter(s => !isStoryRead(s.id) && !recentSet.has(s.id) && s.id !== currentId);
  if (tier1.length > 0) return { story: pickFromTier(tier1, useBalanced), allReadReset: false };

  // Tier 2: Unread (not active story if multiple exist; falls back intelligently when <5 stories exist)
  const tier2 = pool.filter(s => !isStoryRead(s.id) && (pool.length === 1 || s.id !== currentId));
  if (tier2.length > 0) return { story: pickFromTier(tier2, useBalanced), allReadReset: false };

  // If meaningful subset exhausted unread while broader pool still has unread stories, broaden before resetting
  if (options.preferMeaningful && pool !== eligiblePool) {
    const broaderUnread = eligiblePool.filter(s => !isStoryRead(s.id) && (eligiblePool.length === 1 || s.id !== currentId));
    if (broaderUnread.length > 0) return { story: pickFromTier(broaderUnread, useBalanced), allReadReset: false };
  }

  // Tier 3: Previously read eligible stories excluding last 5 recent & active story
  const tier3 = pool.filter(s => !recentSet.has(s.id) && (pool.length === 1 || s.id !== currentId));
  if (tier3.length > 0) return { story: pickFromTier(tier3, useBalanced), allReadReset: true };

  // Tier 4: Tiny collection (<5 items): pick oldest in recent ring that differs from active story
  const nonActive = pool.filter(s => pool.length === 1 || s.id !== currentId);
  if (nonActive.length > 0) {
    const sortedByStaleness = nonActive.slice().sort((a, b) => {
      return state.recentStoryIds.indexOf(a.id) - state.recentStoryIds.indexOf(b.id);
    });
    return { story: sortedByStaleness[0], allReadReset: true };
  }

  return { story: pool[0], allReadReset: true };
}

function readRandomStory() {
  const filtered = getFilteredStories();
  if (filtered.length === 0) {
    showToast("No stories match current filters. Adjust filters to continue.");
    return;
  }

  const pick = selectRandomEligibleStory(filtered, { balanced: state.balancedRandom });
  if (!pick || !pick.story) {
    showToast("No eligible story found.");
    return;
  }

  if (pick.allReadReset && !state.unreadOnly) {
    showToast("All matching stories read — revisiting archive selection");
  }
  loadStory(pick.story.id);
}

function surpriseMeStory() {
  const filtered = getFilteredStories();
  if (filtered.length === 0) {
    showToast("No stories match current filters. Adjust filters to continue.");
    return;
  }

  const pick = selectRandomEligibleStory(filtered, {
    balanced: state.balancedRandom,
    preferMeaningful: true
  });
  if (!pick || !pick.story) return;

  loadStory(pick.story.id);
  showToast(`Surprise pick: ${pick.story.title}`);
}

// --- Reading History System ---
function scheduleReadTracking(storyId, wordCount, pane, skipAutoDwell) {
  pane.onscroll = null;
  if (isStoryRead(storyId)) return;

  const markOnce = (method) => {
    if (state.activeStoryId !== storyId || isStoryRead(storyId)) return;
    markStoryAsRead(storyId, method);
  };

  if (!skipAutoDwell) {
    const dwellMs = Math.min(8000, Math.max(2500, wordCount * 12));
    activeReadTimer = setTimeout(() => {
      markOnce("interaction");
    }, dwellMs);
  }

  pane.onscroll = () => {
    if (!pane.scrollHeight || pane.scrollHeight <= pane.clientHeight) return;
    const progress = (pane.scrollTop + pane.clientHeight) / pane.scrollHeight;
    if (progress >= 0.6) {
      markOnce("interaction");
    }
  };
}

function updateStoryReadButtonState(storyId) {
  const btn = document.getElementById("toggle-read-btn");
  if (!btn || state.activeStoryId !== storyId) return;
  const read = isStoryRead(storyId);
  btn.classList.toggle("active", read);
  btn.setAttribute("aria-pressed", String(read));
  btn.textContent = read ? "[ READ ✓ ]" : "[ MARK AS READ ]";
}

function updateHistoryUI() {
  const countEl = document.getElementById("history-count");
  const rowEl = document.getElementById("history-actions-row");
  const totalRead = state.readStories.length;
  if (countEl) {
    countEl.textContent = `READ: ${totalRead} / ${STORIES_INDEX.length}`;
  }
  if (rowEl) {
    rowEl.hidden = totalRead === 0;
  }
}

function markStoryAsRead(storyId, method = "manual") {
  if (!storyId) return;
  state.readingHistory[storyId] = {
    readAt: new Date().toISOString(),
    method
  };
  syncReadStoriesArray();
  safeStorageSet(STORAGE_KEYS.READING_HISTORY, JSON.stringify(state.readingHistory));
  safeStorageSet(STORAGE_KEYS.LEGACY_READ, JSON.stringify(state.readStories));
  updateSidebarActiveState(state.activeStoryId, (STORIES_INDEX.find(s => s.id === storyId) || {}).author || "");
  updateStoryReadButtonState(storyId);
  updateHistoryUI();
}

function markStoryAsUnread(storyId) {
  if (!storyId || !isStoryRead(storyId)) return;
  delete state.readingHistory[storyId];
  syncReadStoriesArray();
  safeStorageSet(STORAGE_KEYS.READING_HISTORY, JSON.stringify(state.readingHistory));
  safeStorageSet(STORAGE_KEYS.LEGACY_READ, JSON.stringify(state.readStories));

  const li = document.querySelector(`.accordion-story-link[data-story-id="${storyId}"]`);
  if (li) {
    const mark = li.querySelector(".story-read-mark");
    if (mark) mark.textContent = "";
  }
  updateStoryReadButtonState(storyId);
  updateHistoryUI();
  if (state.unreadOnly || state.activeViews.includes("read-history")) {
    renderAccordionIndex();
  }
}

function clearReadingHistory() {
  state.readingHistory = {};
  state.readStories = [];
  state.recentStoryIds = [];
  safeStorageRemove(STORAGE_KEYS.READING_HISTORY);
  safeStorageRemove(STORAGE_KEYS.LEGACY_READ);
  safeStorageRemove(STORAGE_KEYS.RECENT_DISPLAYED);
  updateStoryReadButtonState(state.activeStoryId);
  updateHistoryUI();
  renderAccordionIndex();
  showToast("Reading history cleared");
}

// --- Story Submission ---
function initSubmissionForm() {
  const modal = document.getElementById("submit-modal");
  const openBtn = document.getElementById("open-submit-btn");
  const closeBtn = document.getElementById("close-submit-btn");
  const form = document.getElementById("story-submit-form");
  const copyPreview = document.getElementById("copy-preview");
  
  openBtn.addEventListener("click", () => {
    modal.classList.add("active");
    form.reset();
    copyPreview.style.display = "none";
  });

  closeBtn.addEventListener("click", () => {
    modal.classList.remove("active");
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.remove("active");
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const title = document.getElementById("story-title").value.trim();
    const author = document.getElementById("story-author").value;
    const customAuthor = document.getElementById("story-author-custom").value.trim();
    const content = document.getElementById("story-content").value.trim();
    
    const finalAuthor = author === "Other" ? customAuthor : author;
    
    if (!title || !finalAuthor || !content) {
      alert("Please fill all required fields!");
      return;
    }
    
    // Auto-calculate category based on content word count
    const wordCount = content.split(/\s+/).filter(Boolean).length;
    let autoCategory = "mid";
    if (wordCount < 150) {
      autoCategory = "flash";
    } else if (wordCount > 500) {
      autoCategory = "deep";
    }
    
    // Generate simple ID
    const storyId = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    
    // Format JSON configuration entry
    const jsonEntry = {
      id: storyId,
      title: title,
      author: finalAuthor,
      category: autoCategory,
      content: content
    };
    
    // Target author script file suggestion
    const authorLower = finalAuthor.toLowerCase();
    const filename = authorLower.includes("osho") ? "osho.js" :
                     authorLower.includes("zen") ? "zen.js" :
                     authorLower.includes("sadhguru") ? "sadhguru.js" :
                     authorLower.includes("aesop") ? "aesop.js" :
                     authorLower.includes("nasruddin") ? "nasruddin.js" :
                     authorLower.includes("jataka") ? "jataka.js" :
                     authorLower.includes("panchatantra") ? "panchatantra.js" :
                     authorLower.includes("vikram") ? "vikram-betal.js" :
                     authorLower.includes("sufi") ? "sufi.js" :
                     authorLower.includes("taoist") ? "taoist.js" :
                     authorLower.includes("african") ? "african.js" :
                     authorLower.includes("japanese") ? "japanese.js" :
                     authorLower.includes("hasidic") ? "hasidic.js" :
                     authorLower.includes("bible") || authorLower.includes("torah") ? "bible-torah.js" :
                     authorLower.includes("mahabharata") ? "mahabharata.js" :
                     authorLower.includes("ramayana") ? "ramayana.js" :
                     authorLower.includes("upanishad") ? "upanishad.js" :
                     authorLower.includes("krishnamurti") || authorLower.includes("jk") ? "jk.js" : "custom.js";

    const formattedCode = `// Copy and add this block inside the square brackets [ ... ] of stories/${filename}:\n{\n  "id": "${storyId}",\n  "title": "${title}",\n  "author": "${finalAuthor}",\n  "category": "${autoCategory}",\n  "content": ${JSON.stringify(content)}\n},`;
    
    // Update copy box
    copyPreview.textContent = formattedCode;
    copyPreview.style.display = "block";
    
    // Copy to clipboard
    navigator.clipboard.writeText(formattedCode)
      .then(() => {
        showToast("Story block copied to clipboard!");
      })
      .catch(err => {
        console.error("Clipboard copy failed: ", err);
      });
      
    // Determine which button triggered submission
    const triggerBtnId = e.submitter ? e.submitter.id : "submit-btn-direct";
    
    if (triggerBtnId === "submit-btn-github") {
      // Prefill and open GitHub Issue url
      const issueTitle = encodeURIComponent(`New Story: ${title} by ${finalAuthor}`);
      const issueBody = encodeURIComponent(
        `### New Story Submission\n\n- **Title**: ${title}\n- **Author**: ${finalAuthor}\n- **Category**: ${autoCategory}\n- **Story ID**: ${storyId}\n\n#### Story Text\n\`\`\`text\n${content}\n\`\`\`\n\n#### Config Entry (Paste into stories/${filename})\n\`\`\`javascript\n${formattedCode}\n\`\`\``
      );
      
      const githubUrl = `https://github.com/${GITHUB_CONFIG.username}/${GITHUB_CONFIG.repo}/issues/new?title=${issueTitle}&body=${issueBody}`;
      window.open(githubUrl, "_blank");
      showToast("Redirecting to GitHub Issues...");
    } else {
      // Background POST submission to Web3Forms if Key is configured
      if (WEB3FORMS_ACCESS_KEY && WEB3FORMS_ACCESS_KEY !== "YOUR_ACCESS_KEY_HERE") {
        const submitBtn = e.submitter;
        const originalText = submitBtn.textContent;
        submitBtn.textContent = "[ SUBMITTING... ]";
        submitBtn.disabled = true;

        fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            subject: `New RetroStories Submission: ${title} by ${finalAuthor}`,
            from_name: "RetroStories Portal",
            title: title,
            author: finalAuthor,
            category: autoCategory,
            content: content,
            formatted_code: formattedCode
          })
        })
        .then(async (response) => {
          let json = await response.json();
          if (response.status == 200) {
            showToast("Story submitted successfully!");
            modal.classList.remove("active");
            form.reset();
          } else {
            console.error(json);
            const errMsg = json.message || "";
            if (errMsg.toLowerCase().includes("limit") || errMsg.toLowerCase().includes("exceeded") || errMsg.toLowerCase().includes("quota") || response.status == 429) {
              showToast("Direct submission limit reached!");
              alert("Notice:\nThe direct email submission limit for this month has been reached. Please submit your story directly on GitHub using the '[ SUBMIT ON GITHUB ]' button instead!");
            } else {
              showToast("Submission failed: " + (errMsg || "Unknown error"));
            }
          }
        })
        .catch(error => {
          console.error(error);
          showToast("Network error occurred during submission.");
        })
        .finally(() => {
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
        });
      } else {
        // Fallback: Prefill and open email client (obfuscated in source code to prevent bot scraping)
        const emailTo = atob("dG9iaXJhbWF0c29jaWFsbWVkaWFAZ21haWwuY29t");
        const emailSubject = encodeURIComponent(`RetroStories Submission: ${title} by ${finalAuthor}`);
        const emailBody = encodeURIComponent(
          `Hello!\n\nI would like to submit a new story to RetroStories.\n\n--- STORY DETAILS ---\nTitle: ${title}\nAuthor: ${finalAuthor}\nCategory: ${autoCategory}\n\n--- STORIES CONFIG ENTRY ---\n${formattedCode}\n\n(Note: The structured data has also been copied to your clipboard so you can easily paste it!)`
        );
        
        window.location.href = `mailto:${emailTo}?subject=${emailSubject}&body=${emailBody}`;
        showToast("Email template opened. Send it to submit!");
      }
    }
  });

  // Watch author dropdown to show custom input if 'Other' is picked
  const authorSelect = document.getElementById("story-author");
  const customAuthorGroup = document.getElementById("custom-author-group");
  
  authorSelect.addEventListener("change", (e) => {
    if (e.target.value === "Other") {
      customAuthorGroup.style.display = "block";
      document.getElementById("story-author-custom").required = true;
    } else {
      customAuthorGroup.style.display = "none";
      document.getElementById("story-author-custom").required = false;
    }
  });
}

// --- Push Notifications (Daily Check + Manual Trigger) ---
function checkDailyStoryNotification() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (safeStorageGet(STORAGE_KEYS.NOTIFY_ENABLED) !== "true") return;
  const today = getLocalDateKey();
  if (safeStorageGet(STORAGE_KEYS.LAST_DAILY_NOTIFY) === today) return;
  safeStorageSet(STORAGE_KEYS.LAST_DAILY_NOTIFY, today);
  triggerSimulatedNotification(true);
}

function initNotifications() {
  const notifyBtn = document.getElementById("subscribe-notify-btn");
  const modal = document.getElementById("notify-modal");
  const closeBtn = document.getElementById("close-notify-btn");
  const testBtn = document.getElementById("test-notify-btn");
  
  notifyBtn.addEventListener("click", () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications.");
      return;
    }
    
    if (Notification.permission === "granted") {
      safeStorageSet(STORAGE_KEYS.NOTIFY_ENABLED, "true");
      modal.classList.add("active");
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          safeStorageSet(STORAGE_KEYS.NOTIFY_ENABLED, "true");
          modal.classList.add("active");
          showToast("Subscribed to Daily Story Notifications!");
          checkDailyStoryNotification();
        }
      });
    } else {
      alert("Notification access is blocked. Please enable it in browser settings.");
    }
  });

  if (safeStorageGet(STORAGE_KEYS.NOTIFY_ENABLED) === "true") {
    checkDailyStoryNotification();
    setInterval(checkDailyStoryNotification, 3600000);
  }

  closeBtn.addEventListener("click", () => {
    modal.classList.remove("active");
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.remove("active");
    }
  });

  testBtn.addEventListener("click", () => {
    triggerSimulatedNotification();
    modal.classList.remove("active");
  });
}

function triggerSimulatedNotification(silent = false) {
  if (Notification.permission !== "granted") return;

  const daily = getDailyWisdomStory();
  const pickRes = selectRandomEligibleStory(STORIES_INDEX, { balanced: true });
  const randomStory = (silent && daily) ? daily : (pickRes && pickRes.story) || STORIES_INDEX[0];
  if (!randomStory) return;
  
  const options = {
    body: `Daily Story: "${randomStory.title}" by ${randomStory.author}. Click to open and read!`,
    tag: "daily-story",
    requireInteraction: true
  };

  const showViaWindow = () => {
    const notification = new Notification("RetroStories Daily Story", options);
    notification.onclick = function(event) {
      event.preventDefault();
      window.focus();
      loadStory(randomStory.id);
      notification.close();
    };
  };

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.getRegistration()
      .then(reg => {
        if (reg && reg.active) {
          return reg.showNotification("RetroStories Daily Story", {
            ...options,
            icon: "./icons/icon-192.png",
            data: { storyId: randomStory.id }
          });
        }
        showViaWindow();
      })
      .catch(() => showViaWindow());
  } else {
    showViaWindow();
  }

  if (!silent) {
    showToast("Notification sent!");
  }
}

// --- Offline PWA Service Worker Registration ---
function initServiceWorker() {
  if (!("serviceWorker" in navigator) || window.location.protocol === "file:") return;

  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data && event.data.type === "LOAD_STORY" && event.data.storyId) {
      loadStory(event.data.storyId);
    }
  });

  if (document.readyState === "complete") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  } else {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
}

// --- Keyboard Shortcuts (Esc for Modals/Overlay, Arrow Left/Right for Stories) ---
function initKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    const submitModal = document.getElementById("submit-modal");
    const notifyModal = document.getElementById("notify-modal");
    const sourcesOverlay = document.getElementById("sources-overlay");
    const sidebar = document.getElementById("sidebar");
    const sidebarToggle = document.getElementById("mobile-sidebar-toggle");

    if (e.key === "Escape") {
      if (document.querySelector("#dropdown-filters-bar .filter-dropdown.open")) {
        closeAllDropdowns();
        return;
      }
      if (state.fullscreen) {
        toggleFullscreenReading(false);
        return;
      }
      if (submitModal && submitModal.classList.contains("active")) {
        submitModal.classList.remove("active");
        return;
      }
      if (notifyModal && notifyModal.classList.contains("active")) {
        notifyModal.classList.remove("active");
        return;
      }
      if (sourcesOverlay && sourcesOverlay.classList.contains("active")) {
        sourcesOverlay.classList.remove("active");
        return;
      }
      if (sidebar && sidebar.classList.contains("mobile-open")) {
        sidebar.classList.remove("mobile-open");
        if (sidebarToggle) {
          sidebarToggle.textContent = "[ OPEN INDEX ]";
          sidebarToggle.setAttribute("aria-expanded", "false");
        }
        return;
      }
    }

    const activeTag = document.activeElement ? document.activeElement.tagName : "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(activeTag)) return;
    if ((submitModal && submitModal.classList.contains("active")) ||
        (notifyModal && notifyModal.classList.contains("active")) ||
        (sourcesOverlay && sourcesOverlay.classList.contains("active"))) {
      return;
    }

    if ((e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      toggleFullscreenReading();
      return;
    }

    if (e.key === "ArrowLeft") {
      const prevBtn = document.getElementById("prev-story-btn");
      if (prevBtn && prevBtn.style.display !== "none") prevBtn.click();
    } else if (e.key === "ArrowRight") {
      const nextBtn = document.getElementById("next-story-btn");
      if (nextBtn && nextBtn.style.display !== "none") nextBtn.click();
    }
  });
}

// --- Helper UI Utilities ---
function showToast(message) {
  let toast = document.getElementById("toast-container");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast-container";
    toast.className = "toast-msg";
    document.body.appendChild(toast);
  }
  
  toast.textContent = message;
  toast.classList.add("show");
  
  if (window.toastTimeout) {
    clearTimeout(window.toastTimeout);
  }
  
  window.toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// --- Mobile Swipe Gestures for Story Navigation ---
let touchStartX = 0;
let touchStartY = 0;
let touchEndX = 0;
let touchEndY = 0;

function initSwipeGestures() {
  const pane = document.getElementById("reading-pane");
  if (!pane) return;
  
  pane.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });
  
  pane.addEventListener("touchend", (e) => {
    touchEndX = e.changedTouches[0].screenX;
    touchEndY = e.changedTouches[0].screenY;
    handleSwipeGesture();
  }, { passive: true });
}

function handleSwipeGesture() {
  const diffX = touchEndX - touchStartX;
  const diffY = touchEndY - touchStartY;
  
  // Verify horizontal swipe exceeds threshold (50px) and is larger than vertical swipe
  if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
    const currentFiltered = getFilteredStories();
    if (currentFiltered.length <= 1) return;
    
    const currentIndex = currentFiltered.findIndex(s => s.id === state.activeStoryId);
    if (currentIndex === -1) return;
    
    if (diffX < 0) {
      // Swiped left -> load NEXT story
      const nextIdx = (currentIndex + 1) % currentFiltered.length;
      loadStory(currentFiltered[nextIdx].id);
      showToast("Next story");
    } else {
      // Swiped right -> load PREVIOUS story
      const prevIdx = (currentIndex - 1 + currentFiltered.length) % currentFiltered.length;
      loadStory(currentFiltered[prevIdx].id);
      showToast("Previous story");
    }
  }
}

// --- Render Per-Story Source Credits in Sources Overlay ---
function renderCollectionStoryCredits() {
  const containers = document.querySelectorAll(".collection-story-credits[data-collection]");
  containers.forEach(container => {
    const collectionName = container.getAttribute("data-collection");
    const items = (typeof STORIES_INDEX !== "undefined" ? STORIES_INDEX : []).filter(
      s => s.author === collectionName && s.source
    );
    if (!items.length) return;

    const listItems = items.map(item => {
      const s = item.source;
      const refLink = formatSourceBookLink(s);
      const who = [s.authorOrCompiler, s.translator].filter(Boolean).map(escapeHtml).join("; trans./ed.: ");
      return `<li><strong>${escapeHtml(item.title)}</strong> — ${refLink}${s.storyRef ? ` (${escapeHtml(s.storyRef)})` : ""}${who ? ` • ${who}` : ""}${s.attributionNote ? ` — ${escapeHtml(s.attributionNote)}` : ""}</li>`;
    }).join("");

    container.innerHTML = `
      <details class="story-credits-details">
        <summary>VIEW INDIVIDUAL STORY CREDITS (${items.length} STORIES)</summary>
        <ol class="story-credits-list">${listItems}</ol>
      </details>
    `;
  });
}

// --- Sources Overlay Toggle ---
function initSourcesOverlay() {
  renderCollectionStoryCredits();
  const overlay = document.getElementById("sources-overlay");
  const openBtn = document.getElementById("open-sources-btn");
  const closeBtn = document.getElementById("close-sources-btn");
  
  if (openBtn && overlay && closeBtn) {
    openBtn.addEventListener("click", () => {
      overlay.classList.add("active");
      showToast("Viewing Sources");
    });
    
    closeBtn.addEventListener("click", () => {
      overlay.classList.remove("active");
    });
    
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        overlay.classList.remove("active");
      }
    });
  }
}

