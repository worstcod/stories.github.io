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
  const availability = computeFacetAvailability();

  document.querySelectorAll(".group-card").forEach(btn => {
    const grp = btn.dataset.group;
    const isActive = state.activeGroups.includes(grp);
    const cnt = availability.groups[grp] || 0;
    btn.classList.toggle("active", isActive);
    btn.disabled = !isActive && cnt === 0;
    btn.setAttribute("aria-pressed", String(isActive));
    btn.setAttribute("aria-disabled", String(btn.disabled));
    btn.title = btn.disabled ? "No stories match this group under current active filters" : `${cnt} matching ${cnt === 1 ? "story" : "stories"}`;
  });

  document.querySelectorAll(".categories-bar .cat-tab").forEach(tab => {
    const cat = tab.dataset.category;
    const isActive = cat === "all"
      ? state.activeLengths.length === 0
      : state.activeLengths.includes(cat);
    const cnt = cat === "all" ? availability.allCount : (availability.lengths[cat] || 0);
    tab.classList.toggle("active", isActive);
    tab.disabled = cat !== "all" && !isActive && cnt === 0;
    tab.setAttribute("aria-pressed", String(isActive));
    tab.setAttribute("aria-disabled", String(tab.disabled));
    tab.title = cat === "all" ? "Show all lengths" : `${cnt} matching ${cnt === 1 ? "story" : "stories"}`;
  });

  document.querySelectorAll("#discovery-pills [data-view]").forEach(btn => {
    const view = btn.dataset.view;
    let isActive = false;
    let cnt = availability.allCount;
    if (view === "all") {
      isActive = state.activeViews.length === 0 && !state.unreadOnly;
    } else if (view === "unread") {
      isActive = state.unreadOnly;
      cnt = availability.unread;
    } else {
      isActive = state.activeViews.includes(view);
      cnt = availability.views[view] || 0;
    }
    btn.classList.toggle("active", isActive);
    // Keep bookmarks pill always clickable so empty-bookmarks guidance remains reachable
    const lockable = view !== "all" && view !== "bookmarks";
    btn.disabled = lockable && !isActive && cnt === 0;
    btn.setAttribute("aria-pressed", String(isActive));
    btn.setAttribute("aria-disabled", String(btn.disabled));
  });

  const facetCountMaps = {
    activeTraditions: availability.traditions,
    activeRegions: availability.regions,
    activeReadTimes: availability.readTimes,
    activeThemes: availability.themes,
    activeMoods: availability.moods,
    activeAuthorTypes: availability.authorTypes
  };

  document.querySelectorAll("#dropdown-filters-bar .filter-dropdown").forEach(dd => {
    const facet = dd.dataset.facet;
    const selected = Array.isArray(state[facet]) ? state[facet] : [];
    const countsMap = facetCountMaps[facet] || Object.create(null);
    const trigger = dd.querySelector(".dropdown-trigger");

    let availableOptionsCount = 0;
    let hiddenOptionsCount = 0;

    dd.querySelectorAll(".dropdown-option").forEach(opt => {
      const val = opt.dataset.value;
      const isSelected = selected.includes(val);
      const cnt = countsMap[val] || 0;
      const isCompatible = cnt > 0;

      // Hide incompatible 0-match choices so selecting Africa makes Jataka/India strictly unselectable
      opt.hidden = !isCompatible && !isSelected;
      opt.disabled = !isCompatible && !isSelected;
      opt.classList.toggle("active", isSelected);
      opt.classList.toggle("is-zero-selected", isSelected && !isCompatible);
      opt.setAttribute("aria-pressed", String(isSelected));

      if (opt.hidden) {
        hiddenOptionsCount++;
      } else {
        availableOptionsCount++;
      }

      const countSpan = opt.querySelector(".dd-count");
      if (countSpan) countSpan.textContent = `(${cnt})`;
      const checkSpan = opt.querySelector(".dd-check");
      if (checkSpan) checkSpan.textContent = isSelected ? "✓" : "";
    });

    const emptyNote = dd.querySelector(".dropdown-empty-note");
    if (emptyNote) {
      if (availableOptionsCount === 0) {
        emptyNote.hidden = false;
        emptyNote.textContent = "No compatible options left";
      } else if (hiddenOptionsCount > 0) {
        emptyNote.hidden = false;
        emptyNote.textContent = `${hiddenOptionsCount} incompatible option${hiddenOptionsCount === 1 ? "" : "s"} hidden`;
      } else {
        emptyNote.hidden = true;
        emptyNote.textContent = "";
      }
    }

    if (trigger) {
      const base = DROPDOWN_BASE_LABELS[facet] || facet;
      trigger.textContent = selected.length > 0 ? `${base} (${selected.length}) ▾` : `${base} ▾`;
      trigger.classList.toggle("has-selection", selected.length > 0);
      trigger.disabled = availableOptionsCount === 0 && selected.length === 0;
    }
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

function pruneConflictingSelections(preserveFacet = null) {
  if (state.searchQuery && state.searchQuery.length > 0) return;

  const filterByMap = (arr, map) => {
    if (!Array.isArray(arr) || arr.length === 0) return arr;
    return arr.filter(v => (map[v] || 0) > 0);
  };

  // Pass 1: if total matches dropped to 0 due to clicking preserveFacet, clear only conflicting OTHER facets first
  if (preserveFacet && getFilteredStories({ skipSort: true }).length === 0) {
    const facets = [
      "activeGroups", "activeLengths", "activeTraditions",
      "activeRegions", "activeReadTimes", "activeThemes",
      "activeMoods", "activeAuthorTypes"
    ];
    for (const f of facets) {
      if (f === preserveFacet || !Array.isArray(state[f]) || state[f].length === 0) continue;
      state[f] = filterByMap(state[f], computeFacetAvailability()[
        f === "activeGroups" ? "groups" :
        f === "activeLengths" ? "lengths" :
        f === "activeTraditions" ? "traditions" :
        f === "activeRegions" ? "regions" :
        f === "activeReadTimes" ? "readTimes" :
        f === "activeThemes" ? "themes" :
        f === "activeMoods" ? "moods" : "authorTypes"
      ]);
      if (getFilteredStories({ skipSort: true }).length > 0) break;
    }
    if (getFilteredStories({ skipSort: true }).length === 0 && state.unreadOnly) {
      state.unreadOnly = false;
    }
  }

  // Pass 2: trim any individual 0-match sub-items inside multi-select arrays while preserving non-empty match sets
  const avail = computeFacetAvailability();
  if (preserveFacet !== "activeGroups") state.activeGroups = filterByMap(state.activeGroups, avail.groups);
  if (preserveFacet !== "activeLengths") state.activeLengths = filterByMap(state.activeLengths, avail.lengths);
  if (preserveFacet !== "activeTraditions") state.activeTraditions = filterByMap(state.activeTraditions, avail.traditions);
  if (preserveFacet !== "activeRegions") state.activeRegions = filterByMap(state.activeRegions, avail.regions);
  if (preserveFacet !== "activeReadTimes") state.activeReadTimes = filterByMap(state.activeReadTimes, avail.readTimes);
  if (preserveFacet !== "activeThemes") state.activeThemes = filterByMap(state.activeThemes, avail.themes);
  if (preserveFacet !== "activeMoods") state.activeMoods = filterByMap(state.activeMoods, avail.moods);
  if (preserveFacet !== "activeAuthorTypes") state.activeAuthorTypes = filterByMap(state.activeAuthorTypes, avail.authorTypes);
}

function applyFiltersAndRefresh(toastMsg, syncReadingPane = false, preserveFacet = null, wasRemoved = false) {
  if (wasRemoved || getFilteredStories({ skipSort: true }).length === 0) {
    pruneConflictingSelections(preserveFacet);
  }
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
      if (card.disabled) return;
      const wasRemoved = state.activeGroups.includes(card.dataset.group);
      toggleArrayFilter(state.activeGroups, card.dataset.group);
      applyFiltersAndRefresh(null, true, "activeGroups", wasRemoved);
    });
  });
}

function initCategoryTabs() {
  const tabs = document.querySelectorAll(".categories-bar .cat-tab");
  const sortBtn = document.getElementById("sort-order-btn");
  const clearFiltersBtn = document.getElementById("clear-filters-btn");

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      if (tab.disabled) return;
      const cat = tab.dataset.category;
      const wasChangedFromActive = state.activeLengths.length > 0;
      if (cat === "all") {
        state.activeLengths = [];
        state.sortOrder = "default";
      } else {
        state.activeLengths = [cat];
        state.sortOrder = cat === "deep" ? "words-desc" : "words-asc";
      }
      const label = state.activeLengths.length === 0 ? "ALL" : state.activeLengths[0].toUpperCase();
      applyFiltersAndRefresh(`Length: ${label}`, true, "activeLengths", wasChangedFromActive);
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
      const metaRight = document.createElement("span");
      metaRight.className = "dropdown-opt-meta";
      const countEl = document.createElement("span");
      countEl.className = "dd-count";
      const checkEl = document.createElement("span");
      checkEl.className = "dd-check";
      metaRight.appendChild(countEl);
      metaRight.appendChild(checkEl);
      opt.appendChild(labelEl);
      opt.appendChild(metaRight);

      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        if (opt.disabled) return;
        const wasRemoved = state[group.facet].includes(item.value);
        toggleArrayFilter(state[group.facet], item.value);
        applyFiltersAndRefresh(null, true, group.facet, wasRemoved);
      });
      menu.appendChild(opt);
    });

    const emptyNote = document.createElement("div");
    emptyNote.className = "dropdown-empty-note";
    emptyNote.hidden = true;
    menu.appendChild(emptyNote);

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

function getFilteredStories(options = {}) {
  const excludeFacet = options.excludeFacet || null;
  const storiesList = options.stories || (typeof STORIES_INDEX !== "undefined" ? STORIES_INDEX : []);
  const metaIndex = options.metaMap || (typeof STORY_META !== "undefined" ? STORY_META : {});
  const curState = options.stateObj || state;
  const groupsList = options.groupsList || (typeof STORY_GROUPS !== "undefined" ? STORY_GROUPS : []);
  const checkRead = options.isReadFn || (typeof isStoryRead === "function" ? isStoryRead : () => false);
  const checkSaved = options.isBookmarkedFn || (typeof isStoryBookmarked === "function" ? isStoryBookmarked : () => false);

  const activeGroupObjects = excludeFacet !== "activeGroups" && curState.activeGroups.length > 0
    ? groupsList.filter(g => curState.activeGroups.includes(g.id))
    : [];

  const results = storiesList.filter(story => {
    const meta = metaIndex[story.id];
    const wordCount = (meta && typeof meta.wordCount === "number")
      ? meta.wordCount
      : getStoryWordCount(story);
    const category = getWordLengthCategory(wordCount);

    if (activeGroupObjects.length > 0) {
      const inAnyGroup = activeGroupObjects.some(g => g.collections.has(story.author));
      if (!inAnyGroup) return false;
    }

    if (excludeFacet !== "activeLengths" && curState.activeLengths.length > 0 && !curState.activeLengths.includes(category)) {
      return false;
    }

    if (excludeFacet !== "activeTraditions" && curState.activeTraditions.length > 0 && !curState.activeTraditions.includes(story.author)) {
      return false;
    }

    if (meta) {
      if (excludeFacet !== "activeRegions" && curState.activeRegions.length > 0 && !curState.activeRegions.includes(meta.region)) {
        return false;
      }
      if (excludeFacet !== "activeReadTimes" && curState.activeReadTimes.length > 0 && !curState.activeReadTimes.includes(meta.readTimeBucket)) {
        return false;
      }
      if (excludeFacet !== "activeThemes" && curState.activeThemes.length > 0 && !curState.activeThemes.some(t => meta.themes.includes(t))) {
        return false;
      }
      if (excludeFacet !== "activeMoods" && curState.activeMoods.length > 0 && !curState.activeMoods.some(m => meta.moods.includes(m))) {
        return false;
      }
      if (excludeFacet !== "activeAuthorTypes" && curState.activeAuthorTypes.length > 0 && !curState.activeAuthorTypes.includes(meta.authorType)) {
        return false;
      }
    }

    if (excludeFacet !== "activeViews" && curState.activeViews.length > 0) {
      const matchesRecent = curState.activeViews.includes("recent") && Boolean(meta && meta.addedDate);
      const matchesReadHistory = curState.activeViews.includes("read-history") && checkRead(story.id);
      const matchesBookmark = curState.activeViews.includes("bookmarks") && checkSaved(story.id);
      if (!matchesRecent && !matchesReadHistory && !matchesBookmark) return false;
    }

    if (excludeFacet !== "unreadOnly" && curState.unreadOnly && checkRead(story.id)) {
      return false;
    }

    if (curState.searchQuery && curState.searchQuery.length > 0) {
      const q = curState.searchQuery;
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

  if (options.skipSort) return results;

  if (curState.activeViews.includes("read-history")) {
    results.sort((a, b) => {
      const ta = (curState.readingHistory[a.id] && curState.readingHistory[a.id].readAt) || "";
      const tb = (curState.readingHistory[b.id] && curState.readingHistory[b.id].readAt) || "";
      return tb.localeCompare(ta);
    });
  } else if (curState.activeViews.includes("recent")) {
    results.sort((a, b) => {
      const da = (metaIndex[a.id] && metaIndex[a.id].addedDate) || "";
      const db = (metaIndex[b.id] && metaIndex[b.id].addedDate) || "";
      return db.localeCompare(da);
    });
  } else if (curState.sortOrder === "words-asc") {
    results.sort((a, b) => getStoryWordCount(a) - getStoryWordCount(b));
  } else if (curState.sortOrder === "words-desc") {
    results.sort((a, b) => getStoryWordCount(b) - getStoryWordCount(a));
  }

  return results;
}

// Compute disjunctive compatible option counts for every filter dimension
function computeFacetAvailability(ctx = {}) {
  const metaIndex = ctx.metaMap || (typeof STORY_META !== "undefined" ? STORY_META : {});
  const groupsList = ctx.groupsList || (typeof STORY_GROUPS !== "undefined" ? STORY_GROUPS : []);
  const checkRead = ctx.isReadFn || (typeof isStoryRead === "function" ? isStoryRead : () => false);
  const checkSaved = ctx.isBookmarkedFn || (typeof isStoryBookmarked === "function" ? isStoryBookmarked : () => false);
  const wordCountOf = (st) => {
    const m = metaIndex[st.id];
    return (m && typeof m.wordCount === "number") ? m.wordCount : (st.content || "").trim().split(/\s+/).filter(Boolean).length;
  };

  const poolAll = getFilteredStories({ ...ctx, skipSort: true });
  const poolGroups = getFilteredStories({ ...ctx, excludeFacet: "activeGroups", skipSort: true });
  const poolLengths = getFilteredStories({ ...ctx, excludeFacet: "activeLengths", skipSort: true });
  const poolTraditions = getFilteredStories({ ...ctx, excludeFacet: "activeTraditions", skipSort: true });
  const poolRegions = getFilteredStories({ ...ctx, excludeFacet: "activeRegions", skipSort: true });
  const poolTimes = getFilteredStories({ ...ctx, excludeFacet: "activeReadTimes", skipSort: true });
  const poolThemes = getFilteredStories({ ...ctx, excludeFacet: "activeThemes", skipSort: true });
  const poolMoods = getFilteredStories({ ...ctx, excludeFacet: "activeMoods", skipSort: true });
  const poolAuthors = getFilteredStories({ ...ctx, excludeFacet: "activeAuthorTypes", skipSort: true });
  const poolViews = getFilteredStories({ ...ctx, excludeFacet: "activeViews", skipSort: true });
  const poolUnread = getFilteredStories({ ...ctx, excludeFacet: "unreadOnly", skipSort: true });

  const groups = Object.create(null);
  groupsList.forEach(g => { groups[g.id] = 0; });
  poolGroups.forEach(st => {
    groupsList.forEach(g => {
      if (g.collections.has(st.author)) groups[g.id]++;
    });
  });

  const lengths = { flash: 0, mid: 0, deep: 0 };
  poolLengths.forEach(st => {
    const cat = getWordLengthCategory(wordCountOf(st));
    lengths[cat]++;
  });

  const traditions = Object.create(null);
  poolTraditions.forEach(st => {
    traditions[st.author] = (traditions[st.author] || 0) + 1;
  });

  const regions = Object.create(null);
  poolRegions.forEach(st => {
    const m = metaIndex[st.id];
    if (m && m.region) regions[m.region] = (regions[m.region] || 0) + 1;
  });

  const readTimes = Object.create(null);
  poolTimes.forEach(st => {
    const m = metaIndex[st.id];
    if (m && m.readTimeBucket) readTimes[m.readTimeBucket] = (readTimes[m.readTimeBucket] || 0) + 1;
  });

  const themes = Object.create(null);
  poolThemes.forEach(st => {
    const m = metaIndex[st.id];
    if (m && Array.isArray(m.themes)) {
      m.themes.forEach(t => { themes[t] = (themes[t] || 0) + 1; });
    }
  });

  const moods = Object.create(null);
  poolMoods.forEach(st => {
    const m = metaIndex[st.id];
    if (m && Array.isArray(m.moods)) {
      m.moods.forEach(md => { moods[md] = (moods[md] || 0) + 1; });
    }
  });

  const authorTypes = Object.create(null);
  poolAuthors.forEach(st => {
    const m = metaIndex[st.id];
    if (m && m.authorType) authorTypes[m.authorType] = (authorTypes[m.authorType] || 0) + 1;
  });

  const views = { recent: 0, "read-history": 0, bookmarks: 0 };
  poolViews.forEach(st => {
    const m = metaIndex[st.id];
    if (m && m.addedDate) views.recent++;
    if (checkRead(st.id)) views["read-history"]++;
    if (checkSaved(st.id)) views.bookmarks++;
  });

  let unread = 0;
  poolUnread.forEach(st => {
    if (!checkRead(st.id)) unread++;
  });

  return {
    allCount: poolAll.length,
    groups,
    lengths,
    traditions,
    regions,
    readTimes,
    themes,
    moods,
    authorTypes,
    views,
    unread
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    getWordLengthCategory,
    formatReadTime,
    getFilteredStories,
    computeFacetAvailability
  };
}
