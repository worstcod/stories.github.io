// RetroStories Storage, Configuration & Cross-Tab Synchronization

// GitHub Repository Configuration
const GITHUB_CONFIG = {
  username: "worstcod",
  repo: "stories.github.io"
};

// Web3Forms Public Client Form Identifier for direct background email submission
const WEB3FORMS_ACCESS_KEY = "67175eb2-6218-4080-94db-64f039419675";

// Storage Keys (Versioned for safe upgrades & corrupted-storage resilience)
const STORAGE_KEYS = {
  THEME: "retro_theme",
  FONT: "retro_font",
  FONT_SCALE: "retro_font_scale_v1",
  READING_HISTORY: "retro_reading_history_v2",
  LEGACY_READ: "retro_read_stories",
  BOOKMARKS: "retro_bookmarks_v1",
  RECENT_DISPLAYED: "retro_recent_displayed_v2",
  BALANCED_RANDOM: "retro_balanced_random_v2",
  NOTIFY_ENABLED: "retro_notify_enabled",
  LAST_DAILY_NOTIFY: "retro_last_daily_date"
};

const SCROLL_SESSION_KEY = "retro_scroll_positions_v1";
const MAX_RECENT_DISPLAYED = 5;
const FONT_SCALE_MIN = 0.75;
const FONT_SCALE_MAX = 1.45;
const FONT_SCALE_STEP = 0.1;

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

function saveScrollPosition(storyId, ratio) {
  if (!storyId || typeof sessionStorage === "undefined") return;
  try {
    const raw = sessionStorage.getItem(SCROLL_SESSION_KEY);
    const map = raw ? JSON.parse(raw) : {};
    if (map && typeof map === "object") {
      map[storyId] = Math.max(0, Math.min(1, Number(ratio) || 0));
      sessionStorage.setItem(SCROLL_SESSION_KEY, JSON.stringify(map));
    }
  } catch (e) {}
}

function getSavedScrollPosition(storyId) {
  if (!storyId || typeof sessionStorage === "undefined") return 0;
  try {
    const raw = sessionStorage.getItem(SCROLL_SESSION_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const val = map && typeof map === "object" ? Number(map[storyId]) : 0;
    return Number.isFinite(val) && val > 0 && val <= 1 ? val : 0;
  } catch (e) {
    return 0;
  }
}

function cssEscapeSafe(val) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(String(val));
  }
  return String(val).replace(/[^a-zA-Z0-9_-]/g, "\\$&");
}

function clampFontScale(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 1.0;
  const clamped = Math.max(FONT_SCALE_MIN, Math.min(FONT_SCALE_MAX, num));
  return Math.round(clamped * 100) / 100;
}

function parseReadingHistoryPayload(rawHistory, rawLegacy) {
  let historyMap = {};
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
  } else if (rawLegacy) {
    try {
      const legacyArr = JSON.parse(rawLegacy);
      if (Array.isArray(legacyArr)) {
        const now = new Date().toISOString();
        legacyArr.forEach(id => {
          if (typeof id === "string" && id.trim()) {
            historyMap[id] = { readAt: now, method: "migrated" };
          }
        });
      }
    } catch (e) {}
  }
  return historyMap;
}

function parseBookmarksPayload(rawBookmarks) {
  if (!rawBookmarks) return [];
  try {
    const parsed = JSON.parse(rawBookmarks);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    return parsed.filter(id => {
      if (typeof id !== "string" || !id.trim() || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  } catch (e) {
    return [];
  }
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

  const savedScale = safeStorageGet(STORAGE_KEYS.FONT_SCALE);
  if (savedScale !== null) {
    state.fontScale = clampFontScale(savedScale);
  }

  const savedBalanced = safeStorageGet(STORAGE_KEYS.BALANCED_RANDOM);
  state.balancedRandom = savedBalanced !== "false";

  const rawHistory = safeStorageGet(STORAGE_KEYS.READING_HISTORY);
  const rawLegacy = safeStorageGet(STORAGE_KEYS.LEGACY_READ);
  state.readingHistory = parseReadingHistoryPayload(rawHistory, rawLegacy);
  if (!rawHistory && rawLegacy && Object.keys(state.readingHistory).length > 0) {
    safeStorageSet(STORAGE_KEYS.READING_HISTORY, JSON.stringify(state.readingHistory));
  }
  syncReadStoriesArray();

  state.bookmarks = parseBookmarksPayload(safeStorageGet(STORAGE_KEYS.BOOKMARKS));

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

function isStoryRead(storyId) {
  return Boolean(storyId && Object.prototype.hasOwnProperty.call(state.readingHistory, storyId));
}

function syncReadStoriesArray() {
  state.readStories = Object.keys(state.readingHistory);
}

function isStoryBookmarked(storyId) {
  return Boolean(storyId && Array.isArray(state.bookmarks) && state.bookmarks.includes(storyId));
}

function toggleStoryBookmark(storyId) {
  if (!storyId) return false;
  if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
  const idx = state.bookmarks.indexOf(storyId);
  let nowSaved;
  if (idx === -1) {
    state.bookmarks.push(storyId);
    nowSaved = true;
  } else {
    state.bookmarks.splice(idx, 1);
    nowSaved = false;
  }
  safeStorageSet(STORAGE_KEYS.BOOKMARKS, JSON.stringify(state.bookmarks));
  updateStoryBookmarkButtonState(storyId);
  updateBookmarkCountUI();
  updateSidebarBookmarkMarks();
  if (state.activeViews.includes("bookmarks")) {
    renderAccordionIndex();
  }
  showToast(nowSaved ? "Saved to Bookmarks" : "Removed from Bookmarks");
  return nowSaved;
}

function initCrossTabSync() {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  window.addEventListener("storage", (e) => {
    if (!e || !e.key) return;
    switch (e.key) {
      case STORAGE_KEYS.THEME: {
        const next = e.newValue || "light";
        if (next === "light" || next === "ambient" || next === "inverted") {
          applyThemeMode(next);
        }
        break;
      }
      case STORAGE_KEYS.FONT: {
        const next = e.newValue || "serif";
        if (next === "serif" || next === "sans" || next === "mono") {
          state.fontStyle = next;
          const cycleBtn = document.getElementById("font-cycle-btn");
          if (cycleBtn) cycleBtn.textContent = `[ FONT: ${next.toUpperCase()} ]`;
          updateActiveFont();
        }
        break;
      }
      case STORAGE_KEYS.FONT_SCALE: {
        applyFontScale(clampFontScale(e.newValue || 1.0));
        break;
      }
      case STORAGE_KEYS.BALANCED_RANDOM: {
        state.balancedRandom = e.newValue !== "false";
        syncFilterUI();
        break;
      }
      case STORAGE_KEYS.READING_HISTORY: {
        state.readingHistory = parseReadingHistoryPayload(e.newValue, null);
        syncReadStoriesArray();
        updateStoryReadButtonState(state.activeStoryId);
        updateHistoryUI();
        renderAccordionIndex();
        break;
      }
      case STORAGE_KEYS.BOOKMARKS: {
        state.bookmarks = parseBookmarksPayload(e.newValue);
        updateStoryBookmarkButtonState(state.activeStoryId);
        updateBookmarkCountUI();
        renderAccordionIndex();
        break;
      }
      case STORAGE_KEYS.RECENT_DISPLAYED: {
        try {
          const parsed = e.newValue ? JSON.parse(e.newValue) : [];
          state.recentStoryIds = Array.isArray(parsed)
            ? parsed.filter(id => typeof id === "string" && id.trim()).slice(-MAX_RECENT_DISPLAYED)
            : [];
        } catch (err) {
          state.recentStoryIds = [];
        }
        break;
      }
      default:
        break;
    }
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    STORAGE_KEYS,
    clampFontScale,
    parseReadingHistoryPayload,
    parseBookmarksPayload,
    cssEscapeSafe
  };
}
