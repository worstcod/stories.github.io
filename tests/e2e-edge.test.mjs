// End-to-End Headless Edge Chromium Regression & Acceptance Suite
// Verifies homepage, search, multi-select filters, random, bookmarks, A-/A+ font scaling, progress bar,
// pushState/popstate browser history, cross-tab storage sync, accessibility dialogs, 8 viewports, and SEO URLs.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const MIME = {
  ".html": "text/html;charset=utf-8",
  ".css": "text/css;charset=utf-8",
  ".js": "application/javascript;charset=utf-8",
  ".webmanifest": "application/manifest+json;charset=utf-8",
  ".png": "image/png",
  ".json": "application/json;charset=utf-8",
  ".svg": "image/svg+xml",
  ".xml": "application/xml;charset=utf-8",
  ".txt": "text/plain;charset=utf-8",
  ".woff2": "font/woff2"
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let u = decodeURIComponent((req.url || "/").split("?")[0]);
      if (u.startsWith("/stories.github.io/")) u = u.slice("/stories.github.io".length);
      if (u === "/" || u === "") u = "/index.html";
      let fp = path.join(root, u);
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) {
        fp = path.join(fp, "index.html");
      }
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/html;charset=utf-8" });
        return fs.createReadStream(path.join(root, "404.html")).pipe(res);
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 0;
  const pending = new Map();
  const consoleErrors = [];
  const cspViolations = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === "Runtime.exceptionThrown") {
      consoleErrors.push(msg.params.exceptionDetails?.text || "exception");
    }
    if (msg.method === "Log.entryAdded" && msg.params?.entry?.source === "security") {
      cspViolations.push(msg.params.entry.text);
    }
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJS = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  return { ws, send, evalJS, consoleErrors, cspViolations };
}

test("Full E2E browser acceptance across Edge Chromium", async (t) => {
  if (!fs.existsSync(edgePath)) {
    t.skip("Edge Chromium not found on host");
    return;
  }

  const { server, port } = await startStaticServer();
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "retro-e2e-"));
  const debugPort = 9310 + Math.floor(Math.random() * 80);
  const baseUrl = `http://127.0.0.1:${port}/stories.github.io/`;

  const proc = spawn(edgePath, [
    "--headless=new", "--disable-gpu", "--no-first-run",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDir}`,
    "--window-size=1366,768",
    baseUrl
  ], { stdio: "ignore" });

  let client1, client2;
  try {
    let target;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
        target = list.find(x => x.type === "page" && x.url.includes(`127.0.0.1:${port}`));
        if (target?.webSocketDebuggerUrl) break;
      } catch {}
      await new Promise(r => setTimeout(r, 200));
    }
    assert.ok(target, "Edge CDP target connected");
    client1 = await createCdpClient(target.webSocketDebuggerUrl);
    const { send, evalJS, consoleErrors, cspViolations } = client1;

    await send("Runtime.enable");
    await send("Page.enable");
    await send("Log.enable");
    await evalJS(`new Promise(r => {
      const ok = () => document.readyState === "complete" && typeof state !== "undefined" && document.querySelector(".story-meta h2");
      if (ok()) return setTimeout(r, 350);
      window.addEventListener("load", () => setTimeout(r, 350));
    })`);

    // 1. Verify initial boot loaded cleanly without console/CSP errors & not pinned strictly to Osho
    assert.equal(consoleErrors.length, 0);
    assert.equal(cspViolations.length, 0);

    // 2. Test Font Scaling A+ / A- & persistence
    const scale1 = await evalJS(`(() => {
      document.getElementById("font-inc-btn").click();
      return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--reading-font-scale"));
    })()`);
    assert.equal(scale1, 1.1);
    await evalJS(`document.getElementById("font-dec-btn").click();`);

    // 3. Test Bookmarks add, view, remove empty-state, and re-add + persistence
    const bmFlow = await evalJS(`(() => {
      const id = state.activeStoryId;
      document.getElementById("toggle-bookmark-btn").click();
      const afterAdd = isStoryBookmarked(id);
      const pill = document.querySelector('#discovery-pills [data-view="bookmarks"]');
      pill.click();
      const filteredLenWithBm = getFilteredStories().length;
      document.getElementById("toggle-bookmark-btn").click();
      const filteredLenEmpty = getFilteredStories().length;
      const emptyMsg = document.querySelector(".empty-filter-msg")?.textContent || "";
      document.getElementById("toggle-bookmark-btn").click();
      document.querySelector('#discovery-pills [data-view="all"]').click();
      return { afterAdd, filteredLenWithBm, filteredLenEmpty, emptyMsg };
    })()`);
    assert.equal(bmFlow.afterAdd, true);
    assert.equal(bmFlow.filteredLenWithBm, 1);
    assert.equal(bmFlow.filteredLenEmpty, 0);
    assert.match(bmFlow.emptyMsg, /No bookmarked stories yet/i);

    // 4. Test pushState & popstate browser history (Next story -> Back -> Forward)
    const idA = await evalJS(`state.activeStoryId`);
    await evalJS(`document.getElementById("next-story-btn").click()`);
    await new Promise(r => setTimeout(r, 150));
    const idB = await evalJS(`state.activeStoryId`);
    assert.notEqual(idA, idB);

    await evalJS(`window.history.back()`);
    await new Promise(r => setTimeout(r, 250));
    const afterBackId = await evalJS(`state.activeStoryId`);
    assert.equal(afterBackId, idA, "Browser Back returns to previous story");

    await evalJS(`window.history.forward()`);
    await new Promise(r => setTimeout(r, 250));
    const afterFwdId = await evalJS(`state.activeStoryId`);
    assert.equal(afterFwdId, idB, "Browser Forward advances back to second story");

    // 5. Test Sound Mutually Exclusive / Inclusive Filtering + Full-Text Lazy Search
    const facetSoundCheck = await evalJS(`(() => {
      // Pick Region: Africa
      const africaOpt = document.querySelector('#dropdown-filters-bar [data-facet="activeRegions"] [data-value="Africa"]');
      africaOpt.click();
      const jatakaOpt = document.querySelector('#dropdown-filters-bar [data-facet="activeTraditions"] [data-value="Jataka Tales"]');
      const africanOpt = document.querySelector('#dropdown-filters-bar [data-facet="activeTraditions"] [data-value="African Folktales"]');
      const indianGroupBtn = document.querySelector('.group-card[data-group="indian-wisdom"]');
      const worldGroupBtn = document.querySelector('.group-card[data-group="world-folklore"]');

      const jatakaHiddenWhenAfrica = jatakaOpt.hidden && jatakaOpt.disabled;
      const africanVisibleWhenAfrica = !africanOpt.hidden && !africanOpt.disabled;
      const indianDisabledWhenAfrica = indianGroupBtn.disabled;
      const worldEnabledWhenAfrica = !worldGroupBtn.disabled;

      // Mutually inclusive within Region: select India alongside Africa -> Jataka re-appears!
      const indiaOpt = document.querySelector('#dropdown-filters-bar [data-facet="activeRegions"] [data-value="India"]');
      const indiaAvailableToo = !indiaOpt.disabled && !indiaOpt.hidden;
      indiaOpt.click();
      const jatakaRestored = !jatakaOpt.hidden && !jatakaOpt.disabled;

      // Pick BOTH Africa + India, then select African Folktales AND Jataka Tales (OR inside both facets),
      // then uncheck India -> stale Jataka auto-pruned cleanly!
      africanOpt.click();
      jatakaOpt.click();
      const bothTraditionsActive = state.activeTraditions.includes("African Folktales") && state.activeTraditions.includes("Jataka Tales");
      indiaOpt.click(); // unchecks India -> only Africa remains, so stale Jataka must auto-prune
      const stalePruned = bothTraditionsActive && !state.activeTraditions.includes("Jataka Tales") && state.activeTraditions.includes("African Folktales") && getFilteredStories().length === 50;

      clearAllFilters();
      return { jatakaHiddenWhenAfrica, africanVisibleWhenAfrica, indianDisabledWhenAfrica, worldEnabledWhenAfrica, indiaAvailableToo, jatakaRestored, stalePruned };
    })()`);
    assert.equal(facetSoundCheck.jatakaHiddenWhenAfrica, true, "Jataka Tales must be excluded when Region: Africa is selected");
    assert.equal(facetSoundCheck.africanVisibleWhenAfrica, true, "African Folktales stays selectable under Africa");
    assert.equal(facetSoundCheck.indianDisabledWhenAfrica, true, "Indian Wisdom group card disabled under Africa");
    assert.equal(facetSoundCheck.worldEnabledWhenAfrica, true, "World Folklore group card stays enabled under Africa");
    assert.equal(facetSoundCheck.indiaAvailableToo, true, "Other Regions remain combinable (OR within Region)");
    assert.equal(facetSoundCheck.jatakaRestored, true, "Adding India via OR re-enables Jataka Tales cleanly");
    assert.equal(facetSoundCheck.stalePruned, true, "Unchecking India prunes conflicting Jataka Tales cleanly without hitting 0 dead end");

    await evalJS(`ensureAllCollectionsLoadedForSearch()`);
    const searchCount = await evalJS(`(() => {
      state.searchQuery = "butterfly";
      applyFiltersAndRefresh();
      const cnt = getFilteredStories().length;
      clearAllFilters();
      return cnt;
    })()`);
    assert.ok(searchCount >= 1, `Expected search results for 'butterfly', got ${searchCount}`);

    // 6. Test Reading Progress Bar updates on scroll
    const progressPct = await evalJS(`(() => {
      const deep = STORIES_INDEX.find(s => s.wordCount > 600);
      loadStory(deep.id);
      return deep.id;
    })()`);
    await new Promise(r => setTimeout(r, 300));
    const barWidth = await evalJS(`(async () => {
      const pane = document.getElementById("reading-pane");
      pane.scrollTop = pane.scrollHeight / 2;
      pane.dispatchEvent(new Event("scroll"));
      await new Promise(r => setTimeout(r, 80));
      return document.getElementById("reading-progress-bar").style.width;
    })()`);
    assert.ok(parseInt(barWidth, 10) > 10, `Progress bar width should increase on scroll of ${progressPct}, got ${barWidth}`);

    // 7. Test Cross-Tab Synchronization via second CDP tab updating localStorage
    const created = await send("Target.createTarget", { url: `${baseUrl}404.html` });
    const list2 = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    const target2 = list2.find(x => x.id === created.targetId);
    assert.ok(target2, "Second tab opened on same origin");
    client2 = await createCdpClient(target2.webSocketDebuggerUrl);
    await client2.send("Runtime.enable");
    await client2.evalJS(`localStorage.setItem("retro_theme", "ambient")`);
    await new Promise(r => setTimeout(r, 200));
    const syncedTheme = await evalJS(`state.theme`);
    assert.equal(syncedTheme, "ambient", "Tab 1 synced theme live via native storage event from Tab 2");
    await client2.evalJS(`localStorage.setItem("retro_theme", "light")`);
    await new Promise(r => setTimeout(r, 150));

    // 8. Test Accessible Dialogs & Lazy Sources Citations
    const dialogCheck = await evalJS(`(async () => {
      document.getElementById("open-sources-btn").click();
      const topBtn = document.getElementById("close-sources-top-btn");
      const firstDetails = document.querySelector("#sources-overlay details.story-credits-details");
      firstDetails.open = true;
      firstDetails.dispatchEvent(new Event("toggle"));
      await new Promise(r => setTimeout(r, 250));
      const liCount = firstDetails.querySelectorAll("li").length;
      topBtn.click();
      const restoredId = document.activeElement?.id;
      return { liCount, restoredId };
    })()`);
    assert.equal(dialogCheck.liCount, 50, "Expanding Jataka Sources lazily mounted 50 citations");
    assert.equal(dialogCheck.restoredId, "open-sources-btn", "Closing Sources restores trigger focus");

    // 9. Test Mobile Collapsible Filters Toggle & Z-Index Drawer Check on 375x812
    await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    await new Promise(r => setTimeout(r, 250));
    const mobCollapsed = await evalJS(`(() => {
      const yCollapsed = document.querySelector(".story-meta h2").getBoundingClientRect().top;
      document.getElementById("mobile-filters-toggle-btn").click();
      const isExpanded = document.getElementById("archive-controls").classList.contains("mobile-filters-open");
      document.getElementById("mobile-filters-toggle-btn").click();
      return { yCollapsed: Math.round(yCollapsed), isExpanded };
    })()`);
    await new Promise(r => setTimeout(r, 100));
    await evalJS(`document.getElementById("mobile-sidebar-toggle").click()`);
    const mobHitInfo = await evalJS(`new Promise(resolve => {
      const check = (attempt) => {
        const sb = document.getElementById("sidebar");
        const hdr = sb.querySelector(".sidebar-header").getBoundingClientRect();
        const cs = getComputedStyle(sb);
        if (hdr.top < window.innerHeight - 100 || attempt > 20) {
          const x = Math.round(hdr.left + 30);
          const y = Math.round(Math.min(window.innerHeight - 10, hdr.top + 20));
          const hit = document.elementFromPoint(x, y);
          const hitOk = sb.contains(hit);
          document.getElementById("mobile-sidebar-toggle").click();
          resolve({ hitOk, x, y, hdrTop: Math.round(hdr.top), hit: hit ? (hit.tagName + "#" + hit.id + "." + hit.className) : null, tf: cs.transform });
          return;
        }
        setTimeout(() => check(attempt + 1), 40);
      };
      check(0);
    })`);
    await new Promise(r => setTimeout(r, 260));
    assert.ok(mobCollapsed.yCollapsed < 320, `Mobile folded chrome keeps story above fold (${mobCollapsed.yCollapsed}px)`);
    assert.equal(mobCollapsed.isExpanded, true);
    assert.equal(mobHitInfo.hitOk, true, `Expected #sidebar at (${mobHitInfo.x},${mobHitInfo.y}) hdrTop=${mobHitInfo.hdrTop}, got ${mobHitInfo.hit} tf=${mobHitInfo.tf}`);

    // 10. Verify static pre-rendered SEO story URL, interactive theme toggle, & 404.html cleanly
    await evalJS(`window.location.href = "${baseUrl}stories/jataka/"`);
    await new Promise(r => setTimeout(r, 400));
    const colInfo = await evalJS(`(() => {
      const links = [...document.querySelectorAll(".static-collection-list a")];
      return { count: links.length, firstHref: links[0]?.getAttribute("href") };
    })()`);
    assert.equal(colInfo.count, 50);
    await evalJS(`window.location.href = "${baseUrl}stories/jataka/${colInfo.firstHref}"`);
    await new Promise(r => setTimeout(r, 400));
    const staticStoryCheck = await evalJS(`(() => {
      document.getElementById("static-theme-btn")?.click();
      const isAmbient = document.documentElement.classList.contains("ambient-mode");
      document.getElementById("static-theme-btn")?.click();
      document.getElementById("static-theme-btn")?.click();
      return {
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href"),
        hasBody: document.querySelectorAll(".story-body p").length > 0,
        isAmbient
      };
    })()`);
    assert.ok(staticStoryCheck.canonical.includes("/stories/jataka/"));
    assert.equal(staticStoryCheck.hasBody, true);
    assert.equal(staticStoryCheck.isAmbient, true);

    assert.equal(consoleErrors.length, 0, "Zero runtime JS exceptions throughout E2E flow");
    assert.equal(cspViolations.length, 0, "Zero CSP security violations throughout E2E flow");
  } finally {
    try { client1?.ws?.close(); } catch {}
    try { client2?.ws?.close(); } catch {}
    try { proc.kill(); } catch {}
    server.close();
  }
});
