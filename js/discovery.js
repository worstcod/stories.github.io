// RetroStories Deterministic Daily Story, Balanced Random Engine & Foreground Notifications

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
  const listAll = typeof STORIES_INDEX !== "undefined" ? STORIES_INDEX : [];
  if (!Array.isArray(listAll) || listAll.length === 0) return null;
  const traditions = [...new Set(listAll.map(s => s.author))].sort();
  const h1 = hashDateString(`retrostories:daily:tradition:${dateKey}`);
  const h2 = hashDateString(`retrostories:daily:story:${dateKey}`);
  const chosenTradition = traditions[h1 % traditions.length];
  const pool = listAll.filter(s => s.author === chosenTradition);
  const list = pool.length > 0 ? pool : listAll;
  return list[h2 % list.length] || listAll[0];
}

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
  const byTradition = Object.create(null);
  tier.forEach(story => {
    const key = story.author || "Unknown";
    if (!byTradition[key]) byTradition[key] = [];
    byTradition[key].push(story);
  });
  const eligibleTraditions = fisherYatesShuffle(Object.keys(byTradition));
  if (eligibleTraditions.length === 0) return null;
  return fisherYatesShuffle(byTradition[eligibleTraditions[0]])[0];
}

function selectRandomEligibleStory(eligiblePool, options = {}) {
  if (!Array.isArray(eligiblePool) || eligiblePool.length === 0) return null;

  const recentSet = new Set(state.recentStoryIds);
  const currentId = state.activeStoryId;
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

  // Tier 2: Unread (not active story when multiple exist)
  const tier2 = pool.filter(s => !isStoryRead(s.id) && (pool.length === 1 || s.id !== currentId));
  if (tier2.length > 0) return { story: pickFromTier(tier2, useBalanced), allReadReset: false };

  // Broaden past meaningful filter if broader unread pool still exists
  if (options.preferMeaningful && pool !== eligiblePool) {
    const broaderUnread = eligiblePool.filter(s => !isStoryRead(s.id) && (eligiblePool.length === 1 || s.id !== currentId));
    if (broaderUnread.length > 0) return { story: pickFromTier(broaderUnread, useBalanced), allReadReset: false };
  }

  // Tier 3: Previously read excluding recent 5 & active story
  const tier3 = pool.filter(s => !recentSet.has(s.id) && (pool.length === 1 || s.id !== currentId));
  if (tier3.length > 0) return { story: pickFromTier(tier3, useBalanced), allReadReset: true };

  // Tier 4: Tiny collections (< 5 items): oldest in recent ring that differs from active story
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

// --- Foreground / Revisit Daily Notifications ---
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
  if (!notifyBtn || !modal || !closeBtn || !testBtn) return;

  notifyBtn.addEventListener("click", () => {
    if (!("Notification" in window)) {
      showToast("Desktop notifications are unsupported in this browser.");
      return;
    }

    if (Notification.permission === "granted") {
      safeStorageSet(STORAGE_KEYS.NOTIFY_ENABLED, "true");
      openAccessibleDialog(modal, notifyBtn);
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          safeStorageSet(STORAGE_KEYS.NOTIFY_ENABLED, "true");
          openAccessibleDialog(modal, notifyBtn);
          showToast("Subscribed to Daily Story Notifications!");
          checkDailyStoryNotification();
        }
      });
    } else {
      showToast("Notifications are blocked in browser settings.");
    }
  });

  if (safeStorageGet(STORAGE_KEYS.NOTIFY_ENABLED) === "true") {
    checkDailyStoryNotification();
    setInterval(checkDailyStoryNotification, 3600000);
  }

  closeBtn.addEventListener("click", () => {
    closeAccessibleDialog(modal);
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeAccessibleDialog(modal);
    }
  });

  testBtn.addEventListener("click", () => {
    triggerSimulatedNotification();
    closeAccessibleDialog(modal);
  });
}

function triggerSimulatedNotification(silent = false) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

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

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    getLocalDateKey,
    hashDateString,
    fisherYatesShuffle
  };
}
