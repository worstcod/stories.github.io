// RetroStories Filter Engine, Word-Count Sorting & Collapsible Mobile Controls

const DROPDOWN_BASE_LABELS = {
  activeTraditions: "Tradition",
  activeRegions: "Region",
  activeReadTimes: "Time",
  activeThemes: "Theme",
  activeMoods: "Mood",
  activeAuthorTypes: "Author"
};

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

  const mobFiltersBtn = document.getElementById("mobile-filters-toggle-btn");
  if (mobFiltersBtn) {
    const activeCount =
      state.activeGroups.length +
      state.activeLengths.length +
      state.activeViews.length +
      (state.unreadOnly ? 1 : 0) +
      (state.sortOrder !== "default" ? 1 : 0) +
      countAdvancedFilters();
    mobFiltersBtn.setAttribute("aria-expanded", String(state.mobileFiltersOpen));
    if (state.mobileFiltersOpen) {
      mobFiltersBtn.textContent = "[ - HIDE FILTERS ]";
    } else {
      mobFiltersBtn.textContent = activeCount > 0 ? `[ + BROWSE & FILTERS (${activeCount}) ]` : "[ + BROWSE & FILTERS ]";
    }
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

function initMobileChrome() {
  const archiveControls = document.getElementById("archive-controls");
  const toggleBtn = document.getElementById("mobile-filters-toggle-btn");
  const quickRandomBtn = document.getElementById("mobile-quick-random-btn");

  if (toggleBtn && archiveControls) {
    toggleBtn.addEventListener("click", () => {
      state.mobileFiltersOpen = !state.mobileFiltersOpen;
      archiveControls.classList.toggle("mobile-filters-open", state.mobileFiltersOpen);
      syncFilterUI();
    });
  }

  if (quickRandomBtn) {
    quickRandomBtn.addEventListener("click", () => {
      readRandomStory();
    });
  }
}

function initExploreGroups() {
  document.querySelectorAll(".group-card").forEach(card => {
    card.addEventListener("click", () => {
      toggleArrayFilter(state.activeGroups, card.dataset.group);
      applyFiltersAndRefresh(null, true);
    });
  });
}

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
      const label = state.activeLengths.length === 0 ? "ALL" : state.activeLengths[0].toUpperCase();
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

  bar.textContent = "";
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
    }

    if (state.activeViews.length > 0) {
      const matchesRecent = state.activeViews.includes("recent") && Boolean(meta && meta.addedDate);
      const matchesReadHistory = state.activeViews.includes("read-history") && isStoryRead(story.id);
      const matchesBookmark = state.activeViews.includes("bookmarks") && isStoryBookmarked(story.id);
      if (!matchesRecent && !matchesReadHistory && !matchesBookmark) return false;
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
        (story.content || "").toLowerCase().includes(q) ||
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

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    getWordLengthCategory,
    formatReadTime
  };
}
