// RetroStories Theme, Typography Scaling, Story Reader, Bookmarks, Progress & Gestures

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
  applyFontScale(state.fontScale);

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

function applyFontScale(scale) {
  const clamped = clampFontScale(scale);
  state.fontScale = clamped;
  document.documentElement.style.setProperty("--reading-font-scale", String(clamped));
  const decBtn = document.getElementById("font-dec-btn");
  const incBtn = document.getElementById("font-inc-btn");
  if (decBtn) decBtn.disabled = clamped <= FONT_SCALE_MIN;
  if (incBtn) incBtn.disabled = clamped >= FONT_SCALE_MAX;
}

function initFontScaleControls() {
  const decBtn = document.getElementById("font-dec-btn");
  const incBtn = document.getElementById("font-inc-btn");
  if (decBtn) {
    decBtn.addEventListener("click", () => {
      const next = clampFontScale((state.fontScale || 1.0) - FONT_SCALE_STEP);
      applyFontScale(next);
      safeStorageSet(STORAGE_KEYS.FONT_SCALE, state.fontScale);
      showToast(`Text size: ${Math.round(state.fontScale * 100)}%`);
    });
  }
  if (incBtn) {
    incBtn.addEventListener("click", () => {
      const next = clampFontScale((state.fontScale || 1.0) + FONT_SCALE_STEP);
      applyFontScale(next);
      safeStorageSet(STORAGE_KEYS.FONT_SCALE, state.fontScale);
      showToast(`Text size: ${Math.round(state.fontScale * 100)}%`);
    });
  }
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

function showPlaceholder() {
  const pane = document.getElementById("reading-pane");
  if (!pane) return;
  pane.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "story-placeholder";
  const h2 = document.createElement("h2");
  h2.textContent = "NO STORY LOADED";
  const p = document.createElement("p");
  p.textContent = "Select a story from the index or click the random button above to start reading.";
  wrap.appendChild(h2);
  wrap.appendChild(p);
  pane.appendChild(wrap);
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

function updateReadingProgressBar(ratio) {
  const bar = document.getElementById("reading-progress-bar");
  if (!bar) return;
  const pct = Math.max(0, Math.min(100, Math.round((Number(ratio) || 0) * 100)));
  bar.style.width = `${pct}%`;
}

function computePaneScrollRatio(pane) {
  if (!pane) return 0;
  const maxInner = pane.scrollHeight - pane.clientHeight;
  if (maxInner > 20) {
    return pane.scrollTop / maxInner;
  }
  const docEl = document.documentElement;
  const maxWin = docEl.scrollHeight - window.innerHeight;
  if (maxWin > 20) {
    return window.scrollY / maxWin;
  }
  return 0;
}

function scheduleReadAndProgressTracking(storyId, wordCount, pane, skipAutoDwell) {
  pane.onscroll = null;
  window.__activeStoryScrollHandler && window.removeEventListener("scroll", window.__activeStoryScrollHandler);

  const markOnce = (method) => {
    if (state.activeStoryId !== storyId || isStoryRead(storyId)) return;
    markStoryAsRead(storyId, method);
  };

  if (!skipAutoDwell && !isStoryRead(storyId)) {
    const dwellMs = Math.min(8000, Math.max(2500, wordCount * 12));
    activeReadTimer = setTimeout(() => {
      markOnce("interaction");
    }, dwellMs);
  }

  let progressRaf = false;
  const onScrollUpdate = () => {
    if (state.activeStoryId !== storyId || progressRaf) return;
    progressRaf = true;
    requestAnimationFrame(() => {
      progressRaf = false;
      if (state.activeStoryId !== storyId) return;
      const ratio = computePaneScrollRatio(pane);
      updateReadingProgressBar(ratio);
      saveScrollPosition(storyId, ratio);
      if (!isStoryRead(storyId) && ratio >= 0.6) {
        markOnce("interaction");
      }
    });
  };

  pane.onscroll = onScrollUpdate;
  window.__activeStoryScrollHandler = onScrollUpdate;
  window.addEventListener("scroll", onScrollUpdate, { passive: true });
}

function updateStoryReadButtonState(storyId) {
  const btn = document.getElementById("toggle-read-btn");
  if (!btn || state.activeStoryId !== storyId) return;
  const read = isStoryRead(storyId);
  btn.classList.toggle("active", read);
  btn.setAttribute("aria-pressed", String(read));
  btn.textContent = read ? "[ READ ✓ ]" : "[ MARK AS READ ]";
}

function updateStoryBookmarkButtonState(storyId) {
  const btn = document.getElementById("toggle-bookmark-btn");
  if (!btn || state.activeStoryId !== storyId) return;
  const saved = isStoryBookmarked(storyId);
  btn.classList.toggle("active", saved);
  btn.setAttribute("aria-pressed", String(saved));
  btn.textContent = saved ? "[ BOOKMARKED ★ ]" : "[ BOOKMARK ]";
}

function updateBookmarkCountUI() {
  const pill = document.querySelector('#discovery-pills [data-view="bookmarks"]');
  if (!pill) return;
  const count = Array.isArray(state.bookmarks) ? state.bookmarks.length : 0;
  pill.textContent = count > 0 ? `BOOKMARKS (${count})` : "BOOKMARKS";
}

function updateSidebarBookmarkMarks() {
  const container = document.getElementById("accordion-list");
  if (!container) return;
  container.querySelectorAll(".accordion-story-link").forEach(btn => {
    const id = btn.getAttribute("data-story-id") || btn.dataset.storyId;
    const mark = btn.querySelector(".story-read-mark");
    if (!mark) return;
    const read = isStoryRead(id);
    const saved = isStoryBookmarked(id);
    mark.textContent = `${saved ? "★ " : ""}${read ? "✓" : ""}`.trim();
  });
}

function renderStoryObject(storyObj, options = {}) {
  const storyId = storyObj.id;
  const meta = STORY_META[storyObj.id];
  const wordCount = getStoryWordCount(storyObj);
  const readTimeLabel = formatReadTime(wordCount, false);
  const dailyStory = getDailyWisdomStory();
  const isDailyStory = dailyStory && dailyStory.id === storyObj.id;

  const pane = document.getElementById("reading-pane");
  if (!pane) return;

  const alreadyRead = isStoryRead(storyId);
  const alreadySaved = isStoryBookmarked(storyId);

  const wrapper = document.createElement("div");
  wrapper.className = "reading-content-wrapper";

  // Story Header Meta
  const metaDiv = document.createElement("div");
  metaDiv.className = "story-meta";
  const h2 = document.createElement("h2");
  h2.textContent = storyObj.title;
  metaDiv.appendChild(h2);

  const detailsDiv = document.createElement("div");
  detailsDiv.className = "story-details";
  const spans = [`By: ${storyObj.author}`, "•", readTimeLabel, "•", `${wordCount} words`];
  spans.forEach(txt => {
    const sp = document.createElement("span");
    sp.textContent = txt;
    detailsDiv.appendChild(sp);
  });
  metaDiv.appendChild(detailsDiv);

  if (isDailyStory) {
    const badgeWrap = document.createElement("div");
    badgeWrap.className = "story-tags";
    const badge = document.createElement("span");
    badge.className = "story-tag-pill active";
    badge.textContent = `WISDOM OF THE DAY · ${getLocalDateKey()}`;
    badgeWrap.appendChild(badge);
    metaDiv.appendChild(badgeWrap);
  }
  wrapper.appendChild(metaDiv);

  // Story Body Paragraphs
  const bodyEl = document.createElement("div");
  bodyEl.className = "story-body";
  bodyEl.id = "story-text-body";
  const paragraphs = (storyObj.content || "").trim().split(/\n\s*\n/).filter(Boolean);
  if (paragraphs.length > 0) {
    paragraphs.forEach(p => {
      const pEl = document.createElement("p");
      pEl.textContent = p.trim();
      bodyEl.appendChild(pEl);
    });
  } else {
    bodyEl.textContent = storyObj.content || "";
  }
  wrapper.appendChild(bodyEl);

  // Interactive Bottom Tags
  const bottomTagItems = [{ facet: "activeTraditions", value: storyObj.author, label: storyObj.author }];
  if (meta) {
    bottomTagItems.push({ facet: "activeRegions", value: meta.region, label: meta.region });
    bottomTagItems.push({ facet: "activeReadTimes", value: meta.readTimeBucket, label: readTimeLabel });
    bottomTagItems.push({ facet: "activeAuthorTypes", value: meta.authorType, label: meta.authorType });
    meta.themes.slice(0, 3).forEach(th => bottomTagItems.push({ facet: "activeThemes", value: th, label: th }));
    meta.moods.slice(0, 2).forEach(md => bottomTagItems.push({ facet: "activeMoods", value: md, label: md }));
  }

  const bottomTagsEl = document.createElement("div");
  bottomTagsEl.className = "story-bottom-tags";
  bottomTagsEl.id = "story-bottom-tags";
  const tagsLabel = document.createElement("span");
  tagsLabel.className = "story-tags-label";
  tagsLabel.textContent = "TAGS:";
  bottomTagsEl.appendChild(tagsLabel);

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
      const wasActive = state[tag.facet].includes(tag.value);
      toggleArrayFilter(state[tag.facet], tag.value);
      if (!wasActive && getFilteredStories().length === 0) {
        // Prevent conflicting cross-facet trap (e.g. clicking Jataka pill while Region: Africa is selected)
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
        state[tag.facet] = [tag.value];
        applyFiltersAndRefresh(`Switched filter to: ${tag.label}`);
      } else {
        btn.classList.toggle("active", state[tag.facet].includes(tag.value));
        applyFiltersAndRefresh(`Filter: ${tag.label}`);
      }
    });
    bottomTagsEl.appendChild(btn);
  });
  wrapper.appendChild(bottomTagsEl);

  // Source Attribution Footer
  if (storyObj.source && storyObj.source.book) {
    const s = storyObj.source;
    const srcDiv = document.createElement("div");
    srcDiv.className = "story-source-credit";
    const strong = document.createElement("strong");
    strong.textContent = "Source:";
    srcDiv.appendChild(strong);
    srcDiv.appendChild(document.createTextNode(" "));
    if (s.url && /^https?:\/\//i.test(s.url)) {
      const a = document.createElement("a");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = s.book;
      srcDiv.appendChild(a);
    } else {
      srcDiv.appendChild(document.createTextNode(s.book));
    }
    const details = [s.storyRef, s.translator || s.authorOrCompiler, s.copyright].filter(Boolean).join(" • ");
    if (details) {
      srcDiv.appendChild(document.createTextNode(" — " + details));
    }
    wrapper.appendChild(srcDiv);
  }

  // Story Navigation & Action Controls
  const navDiv = document.createElement("div");
  navDiv.className = "story-navigation";

  const prevBtn = document.createElement("button");
  prevBtn.className = "pixel-btn";
  prevBtn.type = "button";
  prevBtn.id = "prev-story-btn";
  prevBtn.textContent = "[ PREVIOUS STORY ]";

  const actionGroup = document.createElement("div");
  actionGroup.className = "story-action-group";

  const toggleReadBtn = document.createElement("button");
  toggleReadBtn.className = `pixel-btn small ${alreadyRead ? "active" : ""}`;
  toggleReadBtn.type = "button";
  toggleReadBtn.id = "toggle-read-btn";
  toggleReadBtn.setAttribute("aria-pressed", String(alreadyRead));
  toggleReadBtn.textContent = alreadyRead ? "[ READ ✓ ]" : "[ MARK AS READ ]";

  const bookmarkBtn = document.createElement("button");
  bookmarkBtn.className = `pixel-btn small ${alreadySaved ? "active" : ""}`;
  bookmarkBtn.type = "button";
  bookmarkBtn.id = "toggle-bookmark-btn";
  bookmarkBtn.setAttribute("aria-pressed", String(alreadySaved));
  bookmarkBtn.textContent = alreadySaved ? "[ BOOKMARKED ★ ]" : "[ BOOKMARK ]";

  const copyLinkBtn = document.createElement("button");
  copyLinkBtn.className = "pixel-btn small";
  copyLinkBtn.type = "button";
  copyLinkBtn.id = "copy-link-btn";
  copyLinkBtn.textContent = "[ COPY LINK ]";

  const shareBtn = document.createElement("button");
  shareBtn.className = "pixel-btn small";
  shareBtn.type = "button";
  shareBtn.id = "share-story-btn";
  shareBtn.textContent = "[ SHARE ]";

  const storyFsBtn = document.createElement("button");
  storyFsBtn.className = "pixel-btn small";
  storyFsBtn.type = "button";
  storyFsBtn.id = "story-fullscreen-btn";
  storyFsBtn.textContent = state.fullscreen ? "[ EXIT FULL SCREEN ]" : "[ FULL SCREEN ]";

  actionGroup.append(toggleReadBtn, bookmarkBtn, copyLinkBtn, shareBtn, storyFsBtn);

  const nextBtn = document.createElement("button");
  nextBtn.className = "pixel-btn";
  nextBtn.type = "button";
  nextBtn.id = "next-story-btn";
  nextBtn.textContent = "[ NEXT STORY ]";

  navDiv.append(prevBtn, actionGroup, nextBtn);
  wrapper.appendChild(navDiv);

  // Swap pane content atomically (keep progress bar container sibling intact in main or pane!)
  pane.textContent = "";
  pane.appendChild(wrapper);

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

  toggleReadBtn.addEventListener("click", () => {
    if (isStoryRead(storyId)) {
      markStoryAsUnread(storyId);
      showToast("Marked as unread");
    } else {
      markStoryAsRead(storyId, "manual");
      showToast("Marked as read");
    }
  });

  bookmarkBtn.addEventListener("click", () => {
    toggleStoryBookmark(storyId);
  });

  copyLinkBtn.addEventListener("click", () => {
    copyToClipboardText(getCanonicalStoryUrl(storyObj.id), "Story link copied!");
  });

  shareBtn.addEventListener("click", () => {
    shareStory(storyObj);
  });

  storyFsBtn.addEventListener("click", () => {
    toggleFullscreenReading();
  });

  // Restore saved scroll ratio on popstate or revisit if > 0
  const savedRatio = options.restoreScroll ? getSavedScrollPosition(storyId) : 0;
  if (savedRatio > 0) {
    requestAnimationFrame(() => {
      const maxInner = pane.scrollHeight - pane.clientHeight;
      if (maxInner > 20) {
        pane.scrollTop = Math.round(maxInner * savedRatio);
      } else {
        const maxWin = document.documentElement.scrollHeight - window.innerHeight;
        if (maxWin > 20) window.scrollTo(0, Math.round(maxWin * savedRatio));
      }
      updateReadingProgressBar(savedRatio);
    });
  } else {
    pane.scrollTop = 0;
    updateReadingProgressBar(0);
  }

  scheduleReadAndProgressTracking(storyId, wordCount, pane, Boolean(options.autoPreview));
  state.expandedAuthors[storyObj.author] = true;
  updateSidebarActiveState(storyId, storyObj.author);
}

function loadStory(storyId, options = {}) {
  state.activeStoryId = storyId;
  if (activeReadTimer) {
    clearTimeout(activeReadTimer);
    activeReadTimer = null;
  }

  const storyObj = STORIES_INDEX.find(s => s.id === storyId);
  if (!storyObj) {
    showPlaceholder();
    return;
  }

  const canonicalEl = document.querySelector('link[rel="canonical"]');
  if (canonicalEl && window.location && window.location.protocol !== "file:") {
    canonicalEl.setAttribute(
      "href",
      storyObj.seoUrl || `https://worstcod.github.io/stories.github.io/?story=${encodeURIComponent(storyId)}`
    );
  }

  recordRecentStory(storyId);

  if (!options.skipHistory) {
    try {
      if (window.history && window.location && window.location.protocol !== "file:") {
        const url = new URL(window.location.href);
        url.searchParams.set("story", storyId);
        if (typeof window.history.pushState === "function") {
          window.history.pushState({ storyId }, "", url.toString());
        } else if (typeof window.history.replaceState === "function") {
          window.history.replaceState({ storyId }, "", url.toString());
        }
      }
    } catch (e) {}
  }

  if (typeof ensureStoryContentLoaded === "function" && (!storyObj.content || storyObj.content.length === 0)) {
    ensureStoryContentLoaded(storyObj).then(hydratedStory => {
      if (state.activeStoryId === storyId) {
        renderStoryObject(hydratedStory || storyObj, options);
      }
    });
    return;
  }

  renderStoryObject(storyObj, options);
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
    text: `"${storyObj.title}" (${storyObj.author}) — ` + (storyObj.content || "").substring(0, 140) + "...",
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

// --- Calibrated Touch Swipe Navigation ---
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

  // Higher horizontal threshold & 1.6x vertical deadzone prevents accidental jumps during diagonal scrolling
  if (Math.abs(diffX) > 80 && Math.abs(diffX) > Math.abs(diffY) * 1.6) {
    const currentFiltered = getFilteredStories();
    if (currentFiltered.length <= 1) return;

    const currentIndex = currentFiltered.findIndex(s => s.id === state.activeStoryId);
    if (currentIndex === -1) return;

    if (diffX < 0) {
      const nextIdx = (currentIndex + 1) % currentFiltered.length;
      loadStory(currentFiltered[nextIdx].id);
      showToast("Next story");
    } else {
      const prevIdx = (currentIndex - 1 + currentFiltered.length) % currentFiltered.length;
      loadStory(currentFiltered[prevIdx].id);
      showToast("Previous story");
    }
  }
}

function showToast(message) {
  let toast = document.getElementById("toast-container");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast-container";
    toast.className = "toast-msg";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("aria-atomic", "true");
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
