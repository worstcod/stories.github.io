// RetroStories Accessible Modals, Sources Directory & Submission Workflow

let dialogTriggerElement = null;

function getBackgroundRegions() {
  return [
    document.querySelector("header.app-header"),
    document.getElementById("archive-controls"),
    document.querySelector("main.main-layout"),
    document.getElementById("mobile-sidebar-toggle"),
    document.querySelector("footer.app-footer")
  ].filter(Boolean);
}

function getFocusableElements(container) {
  if (!container) return [];
  const candidates = container.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
  );
  return [...candidates].filter(el => !el.hasAttribute("inert") && !el.closest("[hidden]") && el.offsetParent !== null);
}

function handleDialogKeydown(e) {
  if (e.key !== "Tab") return;
  const activeModal = document.querySelector(".modal-overlay.active, .sources-overlay.active");
  if (!activeModal) return;
  const focusables = getFocusableElements(activeModal);
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || !activeModal.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !activeModal.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
  }
}

function openAccessibleDialog(overlayEl, triggerEl) {
  if (!overlayEl) return;
  dialogTriggerElement = triggerEl || document.activeElement;
  overlayEl.classList.add("active");
  overlayEl.removeAttribute("aria-hidden");
  overlayEl.removeAttribute("inert");
  document.body.classList.add("dialog-open");
  getBackgroundRegions().forEach(region => {
    region.setAttribute("aria-hidden", "true");
    region.setAttribute("inert", "");
  });
  document.addEventListener("keydown", handleDialogKeydown, true);

  const preferred = overlayEl.querySelector("input:not([type='hidden']):not(.visually-hidden), .modal-close, .sources-top-close-btn, button");
  if (preferred && typeof preferred.focus === "function") {
    preferred.focus({ preventScroll: true });
  }
}

function closeAccessibleDialog(overlayEl) {
  if (!overlayEl) return;
  overlayEl.classList.remove("active");
  overlayEl.setAttribute("aria-hidden", "true");
  overlayEl.setAttribute("inert", "");
  document.body.classList.remove("dialog-open");
  getBackgroundRegions().forEach(region => {
    region.removeAttribute("aria-hidden");
    region.removeAttribute("inert");
  });
  document.removeEventListener("keydown", handleDialogKeydown, true);
  if (dialogTriggerElement && typeof dialogTriggerElement.focus === "function") {
    dialogTriggerElement.focus();
  }
  dialogTriggerElement = null;
}

// --- Story Submission Form ---
function initSubmissionForm() {
  const modal = document.getElementById("submit-modal");
  const openBtn = document.getElementById("open-submit-btn");
  const closeBtn = document.getElementById("close-submit-btn");
  const form = document.getElementById("story-submit-form");
  const copyPreview = document.getElementById("copy-preview");
  if (!modal || !openBtn || !closeBtn || !form) return;

  openBtn.addEventListener("click", () => {
    form.reset();
    if (copyPreview) copyPreview.style.display = "none";
    openAccessibleDialog(modal, openBtn);
  });

  closeBtn.addEventListener("click", () => {
    closeAccessibleDialog(modal);
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeAccessibleDialog(modal);
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const botcheckEl = document.getElementById("story-botcheck");
    if (botcheckEl && botcheckEl.checked) {
      return;
    }

    const title = document.getElementById("story-title").value.trim();
    const author = document.getElementById("story-author").value;
    const customAuthor = document.getElementById("story-author-custom").value.trim();
    const content = document.getElementById("story-content").value.trim();

    const finalAuthor = author === "Other" ? customAuthor : author;

    if (!title || !finalAuthor || !content) {
      showToast("Please fill all required fields.");
      return;
    }

    const wordCount = content.split(/\s+/).filter(Boolean).length;
    let autoCategory = "mid";
    if (wordCount < 150) {
      autoCategory = "flash";
    } else if (wordCount > 500) {
      autoCategory = "deep";
    }

    const storyId = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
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

    if (copyPreview) {
      copyPreview.textContent = formattedCode;
      copyPreview.style.display = "block";
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(formattedCode)
        .then(() => showToast("Story block copied to clipboard!"))
        .catch(() => {});
    }

    const triggerBtnId = e.submitter ? e.submitter.id : "submit-btn-direct";
    if (triggerBtnId === "submit-btn-github") {
      const issueTitle = encodeURIComponent(`New Story: ${title} by ${finalAuthor}`);
      const issueBody = encodeURIComponent(
        `### New Story Submission\n\n- **Title**: ${title}\n- **Author**: ${finalAuthor}\n- **Category**: ${autoCategory}\n- **Story ID**: ${storyId}\n\n#### Story Text\n\`\`\`text\n${content}\n\`\`\`\n\n#### Config Entry (Paste into stories/${filename})\n\`\`\`javascript\n${formattedCode}\n\`\`\``
      );
      const githubUrl = `https://github.com/${GITHUB_CONFIG.username}/${GITHUB_CONFIG.repo}/issues/new?title=${issueTitle}&body=${issueBody}`;
      window.open(githubUrl, "_blank", "noopener,noreferrer");
      showToast("Redirecting to GitHub Issues...");
    } else if (WEB3FORMS_ACCESS_KEY && WEB3FORMS_ACCESS_KEY !== "YOUR_ACCESS_KEY_HERE") {
      const submitBtn = e.submitter;
      const originalText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.textContent = "[ SUBMITTING... ]";
        submitBtn.disabled = true;
      }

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
        const json = await response.json();
        if (response.status === 200) {
          showToast("Story submitted successfully!");
          closeAccessibleDialog(modal);
          form.reset();
        } else {
          const errMsg = json.message || "";
          if (errMsg.toLowerCase().includes("limit") || errMsg.toLowerCase().includes("exceeded") || errMsg.toLowerCase().includes("quota") || response.status === 429) {
            showToast("Direct submission limit reached — try Submit on GitHub.");
          } else {
            showToast("Submission failed: " + (errMsg || "Unknown error"));
          }
        }
      })
      .catch(() => {
        showToast("Network error occurred during submission.");
      })
      .finally(() => {
        if (submitBtn) {
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
        }
      });
    } else {
      const emailTo = atob("dG9iaXJhbWF0c29jaWFsbWVkaWFAZ21haWwuY29t");
      const emailSubject = encodeURIComponent(`RetroStories Submission: ${title} by ${finalAuthor}`);
      const emailBody = encodeURIComponent(
        `Hello!\n\nI would like to submit a new story to RetroStories.\n\n--- STORY DETAILS ---\nTitle: ${title}\nAuthor: ${finalAuthor}\nCategory: ${autoCategory}\n\n--- STORIES CONFIG ENTRY ---\n${formattedCode}`
      );
      window.location.href = `mailto:${emailTo}?subject=${emailSubject}&body=${emailBody}`;
      showToast("Email template opened. Send it to submit!");
    }
  });

  const authorSelect = document.getElementById("story-author");
  const customAuthorGroup = document.getElementById("custom-author-group");
  if (authorSelect && customAuthorGroup) {
    authorSelect.addEventListener("change", (e) => {
      const isOther = e.target.value === "Other";
      customAuthorGroup.style.display = isOther ? "block" : "none";
      const customInput = document.getElementById("story-author-custom");
      if (customInput) customInput.required = isOther;
    });
  }
}

// --- Lazy-Mounted Sources Overlay Credits & Toggle ---
let sourcesCreditsPopulated = false;

function renderSingleCollectionCreditList(detailsEl, collectionName) {
  if (!detailsEl || detailsEl.dataset.loaded === "true") return;
  const listEl = detailsEl.querySelector(".story-credits-list");
  if (!listEl) return;
  const items = (typeof STORIES_INDEX !== "undefined" ? STORIES_INDEX : []).filter(
    s => s.author === collectionName && s.source
  );
  const frag = document.createDocumentFragment();
  items.forEach(item => {
    const s = item.source;
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = item.title;
    li.appendChild(strong);
    li.appendChild(document.createTextNode(" — "));
    if (s.url && /^https?:\/\//i.test(s.url)) {
      const a = document.createElement("a");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = s.book || s.url;
      li.appendChild(a);
    } else if (s.book) {
      li.appendChild(document.createTextNode(s.book));
    }
    const metaParts = [];
    if (s.storyRef) metaParts.push(`(${s.storyRef})`);
    const who = [s.authorOrCompiler, s.translator].filter(Boolean).join("; trans./ed.: ");
    if (who) metaParts.push(`• ${who}`);
    if (s.attributionNote) metaParts.push(`— ${s.attributionNote}`);
    if (metaParts.length > 0) {
      li.appendChild(document.createTextNode(" " + metaParts.join(" ")));
    }
    frag.appendChild(li);
  });
  listEl.appendChild(frag);
  detailsEl.dataset.loaded = "true";
}

function renderCollectionStoryCredits() {
  if (sourcesCreditsPopulated) return;
  sourcesCreditsPopulated = true;
  const containers = document.querySelectorAll(".collection-story-credits[data-collection]");
  containers.forEach(container => {
    const collectionName = container.getAttribute("data-collection");
    const items = (typeof STORIES_INDEX !== "undefined" ? STORIES_INDEX : []).filter(
      s => s.author === collectionName && (s.source || s.hasSource)
    );
    if (!items.length) return;

    const details = document.createElement("details");
    details.className = "story-credits-details";
    const summary = document.createElement("summary");
    summary.textContent = `VIEW INDIVIDUAL STORY CREDITS (${items.length} STORIES)`;
    const ol = document.createElement("ol");
    ol.className = "story-credits-list";
    details.appendChild(summary);
    details.appendChild(ol);

    details.addEventListener("toggle", () => {
      if (details.open) {
        if (typeof ensureCollectionLoadedByAuthor === "function") {
          ensureCollectionLoadedByAuthor(collectionName).then(() => {
            renderSingleCollectionCreditList(details, collectionName);
          });
        } else {
          renderSingleCollectionCreditList(details, collectionName);
        }
      }
    });

    container.textContent = "";
    container.appendChild(details);
  });
}

function initSourcesOverlay() {
  const overlay = document.getElementById("sources-overlay");
  const openBtn = document.getElementById("open-sources-btn");
  const closeBtn = document.getElementById("close-sources-btn");
  const topCloseBtn = document.getElementById("close-sources-top-btn");

  if (openBtn && overlay && closeBtn) {
    openBtn.addEventListener("click", () => {
      renderCollectionStoryCredits();
      openAccessibleDialog(overlay, openBtn);
      showToast("Viewing Sources");
    });

    closeBtn.addEventListener("click", () => {
      closeAccessibleDialog(overlay);
    });

    if (topCloseBtn) {
      topCloseBtn.addEventListener("click", () => {
        closeAccessibleDialog(overlay);
      });
    }

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        closeAccessibleDialog(overlay);
      }
    });
  }
}
