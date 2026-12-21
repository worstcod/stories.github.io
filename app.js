// RetroStories Application Orchestrator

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
  activeViews: [], // "recent", "read-history", "bookmarks"
  unreadOnly: false,
  balancedRandom: true,
  sortOrder: "default", // "default", "words-asc", "words-desc"
  fullscreen: false,
  mobileFiltersOpen: false,
  searchQuery: "",
  readingHistory: {}, // { [storyId]: { readAt, method } }
  readStories: [],    // Synchronized array of read IDs
  bookmarks: [],      // Synchronized array of bookmarked IDs
  recentStoryIds: [], // Last 5 displayed random/discovery IDs
  theme: "light",     // "light", "ambient", "inverted"
  fontStyle: "serif", // "serif", "sans", "mono"
  fontScale: 1.0,
  expandedAuthors: {} // Tracks which accordions are open
};

function resolveInitialStoryIdFromUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  const queryId = urlParams.get("story");
  if (queryId && STORIES_INDEX.some(s => s.id === queryId)) {
    return queryId;
  }
  return null;
}

document.addEventListener("DOMContentLoaded", () => {
  STORY_META = typeof buildStoryMetadataIndex === "function"
    ? buildStoryMetadataIndex(STORIES_INDEX)
    : {};

  loadStateFromLocalStorage();
  initThemeAndFont();
  initFontCycle();
  initFontScaleControls();
  initExploreGroups();
  initMobileChrome();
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
  initCrossTabSync();
  initServiceWorker();

  syncFilterUI();
  updateHistoryUI();
  updateBookmarkCountUI();

  const initialId = resolveInitialStoryIdFromUrl();
  const initialStory = initialId
    ? STORIES_INDEX.find(s => s.id === initialId)
    : getDailyWisdomStory();
  if (initialStory && initialStory.author) {
    state.expandedAuthors[initialStory.author] = true;
  }

  renderAccordionIndex();

  window.addEventListener("popstate", (e) => {
    const id = (e.state && e.state.storyId) || resolveInitialStoryIdFromUrl();
    if (id && STORIES_INDEX.some(s => s.id === id)) {
      loadStory(id, { skipHistory: true, restoreScroll: true });
    } else {
      const daily = getDailyWisdomStory();
      if (daily) {
        loadStory(daily.id, { skipHistory: true, autoPreview: true, restoreScroll: true });
      }
    }
  });

  if (initialId) {
    loadStory(initialId, { skipHistory: true, restoreScroll: true });
  } else if (initialStory) {
    loadStory(initialStory.id, { skipHistory: true, autoPreview: true });
  } else {
    showPlaceholder();
  }
});

// --- Sidebar Drawer, Search & Lazy Accordion Rendering ---
function setMobileSidebarOpen(isOpen) {
  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("mobile-sidebar-toggle");
  const backdrop = document.getElementById("sidebar-backdrop");
  if (!sidebar || !sidebarToggle) return;

  sidebar.classList.toggle("mobile-open", Boolean(isOpen));
  document.body.classList.toggle("sidebar-open", Boolean(isOpen));
  sidebarToggle.textContent = isOpen ? "[ CLOSE INDEX ]" : "[ OPEN INDEX ]";
  sidebarToggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
  if (backdrop) {
    backdrop.hidden = !isOpen;
  }
}

function initSidebar() {
  const searchBox = document.getElementById("search-box");
  const sidebarToggle = document.getElementById("mobile-sidebar-toggle");
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  let debounceTimer;

  if (searchBox) {
    searchBox.addEventListener("input", (e) => {
      clearTimeout(debounceTimer);
      const val = e.target.value;
      debounceTimer = setTimeout(() => {
        const triggerSearch = () => {
          state.searchQuery = val.toLowerCase();
          applyFiltersAndRefresh();
        };
        // Wait for lazy full-text search index hydration if collections split in Phase C
        if (val.trim().length > 1 && typeof ensureAllCollectionsLoadedForSearch === "function") {
          ensureAllCollectionsLoadedForSearch().then(triggerSearch);
        } else {
          triggerSearch();
        }
      }, 220);
    });
    searchBox.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && searchBox.value) {
        e.stopPropagation();
        searchBox.value = "";
        state.searchQuery = "";
        applyFiltersAndRefresh();
      }
    });
  }

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", () => {
      const willOpen = !sidebar.classList.contains("mobile-open");
      setMobileSidebarOpen(willOpen);
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", () => {
      setMobileSidebarOpen(false);
    });
  }
}

function mountAuthorStoryList(contentUl, authorStories) {
  if (!contentUl || contentUl.dataset.rendered === "true") return;
  const frag = document.createDocumentFragment();
  authorStories.forEach(story => {
    const isRead = isStoryRead(story.id);
    const isSaved = isStoryBookmarked(story.id);
    const isActive = story.id === state.activeStoryId;

    const wordCount = getStoryWordCount(story);
    const readTime = formatReadTime(wordCount, true);

    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `accordion-story-link ${isActive ? "active" : ""}`;
    btn.dataset.storyId = story.id;
    btn.setAttribute("data-story-id", story.id);

    const liLeft = document.createElement("span");
    liLeft.textContent = story.title;
    const rtSpan = document.createElement("span");
    rtSpan.className = "sidebar-read-time";
    rtSpan.textContent = state.sortOrder !== "default" ? `(${wordCount}w · ${readTime})` : `(${readTime})`;
    liLeft.appendChild(rtSpan);

    const markSpan = document.createElement("span");
    markSpan.className = "story-read-mark";
    markSpan.textContent = `${isSaved ? "★ " : ""}${isRead ? "✓" : ""}`.trim();

    btn.appendChild(liLeft);
    btn.appendChild(markSpan);
    btn.addEventListener("click", () => {
      loadStory(story.id);
      setMobileSidebarOpen(false);
    });

    li.appendChild(btn);
    frag.appendChild(li);
  });
  contentUl.appendChild(frag);
  contentUl.dataset.rendered = "true";
}

const currentFilteredGroupsMap = Object.create(null);

function renderAccordionIndex() {
  const container = document.getElementById("accordion-list");
  if (!container) return;
  container.textContent = "";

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

  Object.keys(currentFilteredGroupsMap).forEach(k => delete currentFilteredGroupsMap[k]);
  filteredStories.forEach(story => {
    if (!currentFilteredGroupsMap[story.author]) {
      currentFilteredGroupsMap[story.author] = [];
    }
    currentFilteredGroupsMap[story.author].push(story);
  });

  const authors = Object.keys(currentFilteredGroupsMap).sort();

  if (authors.length === 0) {
    const emptyWrap = document.createElement("div");
    emptyWrap.className = "empty-filter-msg";
    const emptyP = document.createElement("p");
    if (state.activeViews.includes("bookmarks") && state.bookmarks.length === 0) {
      emptyP.textContent = "No bookmarked stories yet. Click [ BOOKMARK ] in any story to save it here.";
    } else {
      emptyP.textContent = "No stories match current search & filters.";
    }
    emptyWrap.appendChild(emptyP);
    if (hasActiveFilters()) {
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "pixel-btn small empty-reset-btn";
      resetBtn.textContent = "[ CLEAR FILTERS ]";
      resetBtn.addEventListener("click", clearAllFilters);
      emptyWrap.appendChild(resetBtn);
    }
    container.appendChild(emptyWrap);
    return;
  }

  const frag = document.createDocumentFragment();
  const isSearching = state.searchQuery.length > 0;
  const expandFilteredSingle = authors.length <= 2 && hasActiveFilters();

  authors.forEach(author => {
    const authorStories = currentFilteredGroupsMap[author];
    if (state.sortOrder === "words-asc") {
      authorStories.sort((a, b) => getStoryWordCount(a) - getStoryWordCount(b));
    } else if (state.sortOrder === "words-desc") {
      authorStories.sort((a, b) => getStoryWordCount(b) - getStoryWordCount(a));
    }

    const itemDiv = document.createElement("div");
    itemDiv.className = "accordion-item";
    itemDiv.dataset.author = author;

    const isExpanded = Boolean(isSearching || expandFilteredSingle || state.expandedAuthors[author]);
    if (isExpanded) {
      itemDiv.classList.add("active");
    }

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

    const contentUl = document.createElement("ul");
    contentUl.className = "accordion-content";

    // Lazy mount rows ONLY when accordion is expanded (cuts initial DOM by ~70%!)
    if (isExpanded) {
      mountAuthorStoryList(contentUl, authorStories);
    }

    headerBtn.addEventListener("click", () => {
      const isOpen = itemDiv.classList.toggle("active");
      state.expandedAuthors[author] = isOpen;
      headerBtn.setAttribute("aria-expanded", String(isOpen));
      headerBtn.querySelector(".accordion-icon").textContent = isOpen ? "−" : "+";
      if (isOpen) {
        mountAuthorStoryList(contentUl, authorStories);
      }
    });

    itemDiv.appendChild(headerBtn);
    itemDiv.appendChild(contentUl);
    frag.appendChild(itemDiv);
  });

  container.appendChild(frag);
}

function updateSidebarActiveState(storyId, authorName) {
  const container = document.getElementById("accordion-list");
  if (!container) return;

  container.querySelectorAll(".accordion-item").forEach(item => {
    const isTargetAuthor = item.dataset.author === authorName;
    if (isTargetAuthor) {
      const contentUl = item.querySelector(".accordion-content");
      if (contentUl && contentUl.dataset.rendered !== "true" && currentFilteredGroupsMap[authorName]) {
        mountAuthorStoryList(contentUl, currentFilteredGroupsMap[authorName]);
      }
      if (!item.classList.contains("active")) {
        item.classList.add("active");
        const hdr = item.querySelector(".accordion-header");
        if (hdr) {
          hdr.setAttribute("aria-expanded", "true");
          const ico = hdr.querySelector(".accordion-icon");
          if (ico) ico.textContent = "−";
        }
      }
    }
  });

  container.querySelectorAll(".accordion-story-link").forEach(btn => {
    const id = btn.getAttribute("data-story-id") || btn.dataset.storyId;
    if (id === storyId) {
      btn.classList.add("active");
      const mark = btn.querySelector(".story-read-mark");
      if (mark) {
        const saved = isStoryBookmarked(id);
        const read = isStoryRead(id);
        mark.textContent = `${saved ? "★ " : ""}${read ? "✓" : ""}`.trim();
      }
    } else {
      btn.classList.remove("active");
    }
  });
}

// --- Reading History Controls ---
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

  const btn = document.querySelector(`.accordion-story-link[data-story-id="${cssEscapeSafe(storyId)}"]`);
  if (btn) {
    const mark = btn.querySelector(".story-read-mark");
    if (mark) mark.textContent = isStoryBookmarked(storyId) ? "★" : "";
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

// --- Offline PWA Service Worker Registration ---
function initServiceWorker() {
  if (!("serviceWorker" in navigator) || window.location.protocol === "file:") return;

  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data && event.data.type === "LOAD_STORY" && event.data.storyId) {
      loadStory(event.data.storyId);
    }
  });

  const regSw = () => navigator.serviceWorker.register("./sw.js").catch(() => {});
  if (document.readyState === "complete") {
    regSw();
  } else {
    window.addEventListener("load", regSw);
  }
}

// --- Keyboard Shortcuts (Esc for Dropdowns/Modals/Overlay/Drawer, Arrows for Stories, F for Fullscreen) ---
function initKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    const submitModal = document.getElementById("submit-modal");
    const notifyModal = document.getElementById("notify-modal");
    const sourcesOverlay = document.getElementById("sources-overlay");
    const sidebar = document.getElementById("sidebar");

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
        closeAccessibleDialog(submitModal);
        return;
      }
      if (notifyModal && notifyModal.classList.contains("active")) {
        closeAccessibleDialog(notifyModal);
        return;
      }
      if (sourcesOverlay && sourcesOverlay.classList.contains("active")) {
        closeAccessibleDialog(sourcesOverlay);
        return;
      }
      if (sidebar && sidebar.classList.contains("mobile-open")) {
        setMobileSidebarOpen(false);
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
