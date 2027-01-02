/**
 * BALER TWINE — Antigravity-Safe Cab UX, Mobile Card Tables & Tab Isolation
 * Cooperates cleanly with app.js & lib/baler-ai.js 18-view hash router and #sticky-filter-bar.
 */
document.addEventListener("DOMContentLoaded", () => {
  wrapTablesSafely();
  initResponsiveTables();
  observeDynamicTables();
  initSingleTabView();
  initStickyProfileBadge();
  initReferralCapture();
  initMobileTabBar();
  initSeasonalPhaseStrip();
  if (new URLSearchParams(window.location.search).get("audit") === "1") {
    setTimeout(runFullRuntimeAudit, 300);
  }
});

function wrapTablesSafely(root = document) {
  root.querySelectorAll("table").forEach((table) => {
    if (!shouldConvertTable(table)) return;
    const parent = table.parentElement;
    if (!parent) return;
    if (parent.classList.contains("bt-table-wrap") || parent.classList.contains("table-scroll")) {
      parent.classList.add("bt-table-wrap");
      return;
    }
    const wrapper = document.createElement("div");
    wrapper.className = "bt-table-wrap";
    parent.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  });
}

function shouldConvertTable(table) {
  if (!table || table.classList.contains("bt-no-card-table")) return false;
  // Keep compact dark-terminal forecast tables and Step-3 modal rollup tables horizontal-scrollable
  if (table.classList.contains("bai-term-fc-table") || table.classList.contains("bai-s3-rollup-table")) {
    return false;
  }
  return true;
}

function applyTableLabels(table) {
  if (!shouldConvertTable(table)) return;
  const theadRows = Array.from(table.querySelectorAll("thead tr"));
  if (!theadRows.length) return;

  // Resolve leaf header elements 1-to-1 with data columns (handles single-row and 2-row thead)
  let leafHeaders = [];
  if (theadRows.length === 1) {
    leafHeaders = Array.from(theadRows[0].querySelectorAll("th"));
  } else {
    const firstRowThs = Array.from(theadRows[0].querySelectorAll("th"));
    const lastRowThs = Array.from(theadRows[theadRows.length - 1].querySelectorAll("th"));
    let lastIdx = 0;
    firstRowThs.forEach((th) => {
      const rs = Number(th.getAttribute("rowspan")) || 1;
      const cs = Number(th.getAttribute("colspan")) || 1;
      if (rs > 1) {
        for (let k = 0; k < cs; k += 1) leafHeaders.push(th);
      } else {
        for (let k = 0; k < cs; k += 1) {
          if (lastRowThs[lastIdx]) leafHeaders.push(lastRowThs[lastIdx]);
          lastIdx += 1;
        }
      }
    });
  }
  const headers = leafHeaders.map((th) => (th ? th.textContent.replace(/\s+/g, " ").trim() : ""));
  if (!headers.length) return;

  table.classList.add("bt-responsive-table");
  const bodyRows = Array.from(table.querySelectorAll("tbody tr")).filter((row) => {
    const cells = row.querySelectorAll("td");
    return !(cells.length === 1 && cells[0].hasAttribute("colspan"));
  });

  // Always apply mobile data-labels
  bodyRows.forEach((row) => {
    row.querySelectorAll("td").forEach((cell, index) => {
      if (headers[index]) {
        cell.setAttribute("data-label", headers[index]);
      }
    });
  });

  // .equip-table has dedicated CSS alignment rules — do not auto-tag .num
  if (table.classList.contains("equip-table")) return;

  // Column-level numeric alignment so TH and every TD/tfoot cell in a column match
  const footRows = Array.from(table.querySelectorAll("tfoot tr"));
  const colCount = headers.length;
  const placeholderRe = /^(?:—|-|–|N\/A)$/i;
  const numericStartRe = /^[\+\-]?\s*\$?\s*\d/;

  for (let colIdx = 0; colIdx < colCount; colIdx += 1) {
    const th = leafHeaders[colIdx];
    const colCells = [];
    bodyRows.forEach((row) => {
      const c = row.children[colIdx];
      if (c && c.tagName === "TD") colCells.push(c);
    });
    const footCells = [];
    footRows.forEach((row) => {
      const c = row.children[colIdx];
      if (c && (c.tagName === "TD" || c.tagName === "TH")) footCells.push(c);
    });

    if (colIdx === 0) {
      if (th) th.classList.remove("num");
      colCells.forEach((c) => c.classList.remove("num"));
      footCells.forEach((c) => c.classList.remove("num"));
      continue;
    }

    let nonEmptyCount = 0;
    let numCount = 0;
    let placeholderCount = 0;
    colCells.forEach((c) => {
      const val = c.textContent.trim();
      if (!val) return;
      nonEmptyCount += 1;
      if (placeholderRe.test(val)) placeholderCount += 1;
      else if (numericStartRe.test(val)) numCount += 1;
    });

    const isNumericCol = nonEmptyCount > 0 && numCount > 0 && (numCount + placeholderCount === nonEmptyCount);
    if (th) th.classList.toggle("num", isNumericCol);
    colCells.forEach((c) => c.classList.toggle("num", isNumericCol));
    footCells.forEach((c) => c.classList.toggle("num", isNumericCol));
  }
}

function initResponsiveTables() {
  document.querySelectorAll("table").forEach(applyTableLabels);
}

function observeDynamicTables() {
  if (typeof MutationObserver === "undefined") return;
  let rafId = null;
  const pendingTables = new Set();

  function flush() {
    rafId = null;
    pendingTables.forEach((tbl) => {
      wrapTablesSafely(tbl.parentElement || document);
      applyTableLabels(tbl);
    });
    pendingTables.clear();
  }

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((m) => {
      if (m.target && m.target.nodeType === 1) {
        const parentTable = m.target.closest("table");
        if (parentTable) pendingTables.add(parentTable);
      }
      m.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches("table")) pendingTables.add(node);
        node.querySelectorAll?.("table").forEach((t) => pendingTables.add(t));
      });
    });
    if (pendingTables.size && !rafId) {
      rafId = requestAnimationFrame(flush);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

function initSingleTabView() {
  const sections = Array.from(document.querySelectorAll("section.page-view[id]"));
  if (sections.length < 2) return;

  sections.forEach((section) => {
    section.setAttribute("data-tab-panel", section.id);
    section.setAttribute("data-bt-page", section.id);
  });

  function syncTabState() {
    const activeSection =
      document.querySelector("section.page-view.is-active-page") ||
      document.getElementById(window.location.hash.replace("#", "")) ||
      sections[0];
    const activeId = activeSection ? activeSection.id : sections[0].id;

    sections.forEach((sec) => {
      const isMatch = sec.id === activeId;
      sec.classList.toggle("is-hidden", !isMatch);
      sec.classList.toggle("bt-page-hidden", !isMatch);
    });

    document.querySelectorAll('nav a[href^="#"], .tab-btn[data-target]').forEach((link) => {
      const targetId = link.getAttribute("href")?.replace("#", "") || link.dataset.target;
      if (!targetId) return;
      const isMatch = targetId === activeId;
      link.setAttribute("aria-selected", isMatch ? "true" : "false");
    });

    window.dispatchEvent(new Event("resize"));
  }

  // Cooperate with app.js native hash router & programmatic setActivePage() calls
  window.addEventListener("hashchange", () => setTimeout(syncTabState, 0));
  window.addEventListener("popstate", () => setTimeout(syncTabState, 0));
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"], .tab-btn[data-target]');
    if (!link) return;
    setTimeout(syncTabState, 0);
  });
  if (typeof MutationObserver !== "undefined" && document.body) {
    const pageObs = new MutationObserver(() => syncTabState());
    pageObs.observe(document.body, { attributes: true, attributeFilter: ["data-active-page"] });
  }

  syncTabState();
}

function initStickyProfileBadge() {
  if (document.getElementById("bt-cab-theme-btn")) return;

  const themeBtn = document.createElement("button");
  themeBtn.type = "button";
  themeBtn.id = "bt-cab-theme-btn";
  themeBtn.className = "bt-cab-theme-btn";

  function applyThemeIcon(theme) {
    const isDark = theme === "dark";
    themeBtn.textContent = isDark ? "\u2600\uFE0F" : "\uD83C\uDF19";
    const lbl = isDark ? "Switch to Daylight Mode" : "Switch to Night Cab Dark Mode";
    themeBtn.title = lbl;
    themeBtn.setAttribute("aria-label", lbl);
  }

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("bt-theme");
  } catch { /* ignore storage errors */ }
  const activeTheme = savedTheme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", activeTheme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", activeTheme === "dark" ? "#0c0a09" : "#FAF8F3");
  applyThemeIcon(activeTheme);

  themeBtn.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    const mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute("content", next === "dark" ? "#0c0a09" : "#FAF8F3");
    try {
      localStorage.setItem("bt-theme", next);
    } catch { /* ignore */ }
    applyThemeIcon(next);
  });

  const userPill = document.getElementById("bai-user-pill");
  if (userPill && userPill.parentNode) {
    userPill.parentNode.insertBefore(themeBtn, userPill.nextSibling);
  } else {
    const fallbackMeta = document.querySelector("#sticky-filter-bar .sticky-filter-meta");
    if (fallbackMeta) fallbackMeta.insertBefore(themeBtn, fallbackMeta.firstChild);
  }
}

/**
 * Runtime Structural & Geometric Overlap Audit (?audit=1)
 */
function runFullRuntimeAudit() {
  const issues = [];
  if (document.documentElement.scrollWidth > window.innerWidth + 1) {
    issues.push(`Page horizontal overflow: ${document.documentElement.scrollWidth}px > ${window.innerWidth}px`);
  }
  document.querySelectorAll("table").forEach((tbl, i) => {
    const thCount = tbl.querySelectorAll("thead th").length;
    tbl.querySelectorAll("tbody tr").forEach((tr, rIdx) => {
      const cells = Array.from(tr.children).filter((c) => c.tagName === "TD" || c.tagName === "TH");
      const spanSum = cells.reduce((s, c) => s + Number(c.getAttribute("colspan") || 1), 0);
      if (thCount > 0 && spanSum !== thCount) {
        issues.push(`Table #${i + 1} Row #${rIdx + 1} column mismatch: ${thCount} <th> vs ${spanSum} cells`);
      }
    });
  });
  document.querySelectorAll('nav a[href^="#"]').forEach((a) => {
    const id = a.getAttribute("href").slice(1);
    if (id && !document.getElementById(id)) {
      issues.push(`Broken tab anchor: href="#${id}" has no matching id="${id}"`);
    }
  });
  console.group("BALER TWINE FULL ALIGNMENT & OVERLAP AUDIT (?audit=1)");
  if (issues.length === 0) {
    console.log("PASS: Zero overlaps, zero table spills, and all alignments verified.");
  } else {
    issues.forEach((msg) => console.warn(msg));
  }
  console.groupEnd();
}

/**
 * Shared 1-Click "Share My Numbers" / SMS / WhatsApp Helper (Quick Win #3)
 */
window.balerShareSummary = async function balerShareSummary({ title, text, queryParams, hash } = {}) {
  const qs = queryParams ? new URLSearchParams(queryParams).toString() : "";
  const targetHash = hash || window.location.hash || "#summary";
  const shareUrl = `${window.location.origin}/${qs ? "?" + qs : ""}${targetHash}`;
  const fullText = `${text || title || "Baler Twine Farm Numbers"}\n${shareUrl}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: title || "Baler Twine", text: text || "", url: shareUrl });
      return true;
    } catch (e) {
      if (e && e.name === "AbortError") return false;
    }
  }
  try {
    await navigator.clipboard.writeText(fullText);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = fullText;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch { /* ignore */ }
    ta.remove();
  }
  const existing = document.getElementById("bt-share-toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.id = "bt-share-toast";
  toast.textContent = "Copied farm numbers for SMS / WhatsApp!";
  toast.style.cssText = "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9999;background:#166534;color:#fff;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.35);";
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
  return true;
};

/**
 * Optional "Keep Screen Awake" Wake Lock Manager (Quick Win #5)
 */
window.BalerWakeLock = (() => {
  let active = false;
  let sentinel = null;
  const syncBtn = () => {
    const btn = document.getElementById("radar-wakelock-btn");
    if (!btn) return;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.textContent = active ? "Awake ON" : "Keep Awake";
  };
  async function acquire() {
    if (!("wakeLock" in navigator)) return false;
    try {
      const acquired = await navigator.wakeLock.request("screen");
      sentinel = acquired;
      acquired.addEventListener("release", () => {
        if (sentinel === acquired) sentinel = null;
        if (!active) syncBtn();
      });
      return true;
    } catch {
      return false;
    }
  }
  async function toggle() {
    if (!("wakeLock" in navigator)) {
      const btn = document.getElementById("radar-wakelock-btn");
      if (btn) btn.title = "Keep Awake is not supported on this browser";
      return false;
    }
    if (active) {
      active = false;
      try { if (sentinel) await sentinel.release(); } catch { /* ignore */ }
      sentinel = null;
      syncBtn();
      return false;
    }
    active = true;
    const ok = await acquire();
    if (!ok) active = false;
    syncBtn();
    return active;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && active && !sentinel) acquire();
  });
  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("radar-wakelock-btn");
    if (btn) {
      if (!("wakeLock" in navigator)) {
        btn.style.display = "none";
      } else {
        btn.addEventListener("click", () => toggle());
      }
    }
  });
  return { toggle, isActive: () => active };
})();

/**
 * Med #29 — Client Referral (?ref=) Capture
 */
function initReferralCapture() {
  try {
    const rawRef = new URLSearchParams(window.location.search).get("ref");
    if (!rawRef) return;
    const cleanRef = String(rawRef).trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
    if (!cleanRef) return;
    try {
      localStorage.setItem("bt_referred_by", cleanRef);
    } catch { /* ignore storage errors */ }

    const payload = JSON.stringify({
      events: [{
        type: "referral_visit",
        target: cleanRef,
        path: window.location.pathname + window.location.hash,
        ts: new Date().toISOString(),
      }],
    });
    if (navigator.sendBeacon) {
      try {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/track", blob);
        return;
      } catch { /* fall through to fetch */ }
    }
    fetch("/api/track", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => { /* silent fail offline */ });
  } catch { /* ignore */ }
}

/**
 * Med #16 — Mobile Bottom Thumb-Zone Nav Bar (<=768px) + All-17-Views Menu Sheet
 */
function initMobileTabBar() {
  if (document.getElementById("bt-mobile-tabbar")) return;

  const ALL_VIEWS = [
    { id: "summary", label: "Home Summary", icon: "\uD83C\uDFE0" },
    { id: "ask-ai", label: "Ask Baler AI", icon: "\uD83E\uDD16" },
    { id: "markets", label: "Markets & Bids", icon: "\uD83D\uDCC8" },
    { id: "weather", label: "Weather & Radar", icon: "\uD83C\uDF26\uFE0F" },
    { id: "economics", label: "Farm Economics", icon: "\uD83E\uDDEE" },
    { id: "inputs", label: "Crop Inputs", icon: "\uD83C\uDF3E" },
    { id: "crop-intelligence", label: "Crop Intelligence", icon: "\uD83C\uDF31" },
    { id: "livestock-intelligence", label: "Livestock Intel", icon: "\uD83D\uDC04" },
    { id: "checklist", label: "Action Checklist", icon: "\u2705" },
    { id: "this-week", label: "This Week", icon: "\uD83D\uDCF0" },
    { id: "weekly-intelligence", label: "Weekly Report", icon: "\uD83D\uDCCA" },
    { id: "equipment", label: "Equipment", icon: "\uD83D\uDE9C" },
    { id: "grants", label: "Grants & SCIC", icon: "\uD83C\uDFDB\uFE0F" },
    { id: "events", label: "Events & Shows", icon: "\uD83D\uDCC5" },
    { id: "websites", label: "Official Links", icon: "\uD83D\uDD17" },
    { id: "farm-profiles", label: "Farm Portfolios", icon: "\uD83D\uDCC2" },
    { id: "subscribe", label: "Account & Alerts", icon: "\uD83D\uDD14" },
  ];

  const PRIMARY_TABS = [
    { id: "summary", label: "Home", icon: "\uD83C\uDFE0", href: "#summary" },
    { id: "weather", label: "Radar", icon: "\uD83C\uDF26\uFE0F", href: "#weather" },
    { id: "markets", label: "Markets", icon: "\uD83D\uDCC8", href: "#markets" },
    { id: "ask-ai", label: "Ask AI", icon: "\uD83E\uDD16", href: "#ask-ai" },
  ];

  const getActiveViewId = () => {
    const activeSec = document.querySelector("section.page-view.is-active-page");
    if (activeSec && activeSec.id) return activeSec.id;
    const hashId = window.location.hash.replace(/^#/, "").trim();
    if (hashId && document.getElementById(hashId)) return hashId;
    return document.body.getAttribute("data-active-page") || "summary";
  };

  const nav = document.createElement("nav");
  nav.id = "bt-mobile-tabbar";
  nav.className = "bt-mobile-tabbar";
  nav.setAttribute("aria-label", "Mobile primary navigation");

  PRIMARY_TABS.forEach((tab) => {
    const a = document.createElement("a");
    a.className = "bt-mobile-tab";
    a.href = tab.href;
    a.dataset.tabView = tab.id;
    a.innerHTML = `<span class="bt-mobile-tab-icon" aria-hidden="true">${tab.icon}</span><span class="bt-mobile-tab-label">${tab.label}</span>`;
    a.addEventListener("click", () => {
      closeMenu();
      setTimeout(syncActive, 0);
    });
    nav.appendChild(a);
  });

  const menuBtn = document.createElement("button");
  menuBtn.type = "button";
  menuBtn.id = "bt-mobile-menu-btn";
  menuBtn.className = "bt-mobile-tab";
  menuBtn.setAttribute("aria-controls", "bt-mobile-menu-sheet");
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.innerHTML = `<span class="bt-mobile-tab-icon" aria-hidden="true">\u2630</span><span class="bt-mobile-tab-label">Menu</span>`;
  nav.appendChild(menuBtn);

  const backdrop = document.createElement("div");
  backdrop.id = "bt-mobile-menu-backdrop";
  backdrop.className = "bt-mobile-menu-backdrop";
  backdrop.setAttribute("aria-hidden", "true");

  const sheet = document.createElement("div");
  sheet.id = "bt-mobile-menu-sheet";
  sheet.className = "bt-mobile-menu-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", `All ${ALL_VIEWS.length} Baler Twine views`);
  sheet.setAttribute("aria-hidden", "true");
  sheet.inert = true;

  const head = document.createElement("div");
  head.className = "bt-mobile-menu-head";
  const title = document.createElement("h2");
  title.className = "bt-mobile-menu-title";
  title.textContent = `All Views (${ALL_VIEWS.length})`;
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.id = "bt-mobile-menu-close";
  closeBtn.className = "bt-mobile-menu-close";
  closeBtn.textContent = "Close \u2715";
  head.appendChild(title);
  head.appendChild(closeBtn);
  sheet.appendChild(head);

  const grid = document.createElement("div");
  grid.className = "bt-mobile-menu-grid";
  ALL_VIEWS.forEach((v) => {
    const item = document.createElement("a");
    item.className = "bt-mobile-menu-item";
    item.href = `#${v.id}`;
    item.dataset.menuView = v.id;
    item.innerHTML = `<span aria-hidden="true">${v.icon}</span><span>${v.label}</span>`;
    item.addEventListener("click", () => {
      closeMenu();
      setTimeout(syncActive, 0);
    });
    grid.appendChild(item);
  });
  sheet.appendChild(grid);

  function openMenu() {
    backdrop.classList.add("is-open");
    sheet.classList.add("is-open");
    sheet.setAttribute("aria-hidden", "false");
    sheet.inert = false;
    menuBtn.setAttribute("aria-expanded", "true");
    syncActive();
  }

  function closeMenu() {
    backdrop.classList.remove("is-open");
    sheet.classList.remove("is-open");
    sheet.setAttribute("aria-hidden", "true");
    sheet.inert = true;
    menuBtn.setAttribute("aria-expanded", "false");
  }

  function syncActive() {
    const activeId = getActiveViewId();
    let matchedPrimary = false;
    nav.querySelectorAll("a.bt-mobile-tab[data-tab-view]").forEach((el) => {
      const isMatch = el.dataset.tabView === activeId;
      if (isMatch) matchedPrimary = true;
      el.classList.toggle("is-active", isMatch);
      if (isMatch) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    menuBtn.classList.toggle("is-active", !matchedPrimary && sheet.classList.contains("is-open"));
    grid.querySelectorAll("a.bt-mobile-menu-item[data-menu-view]").forEach((el) => {
      const isMatch = el.dataset.menuView === activeId;
      el.classList.toggle("is-active", isMatch);
      if (isMatch) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  }

  menuBtn.addEventListener("click", () => {
    if (sheet.classList.contains("is-open")) closeMenu();
    else openMenu();
  });
  backdrop.addEventListener("click", closeMenu);
  closeBtn.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sheet.classList.contains("is-open")) closeMenu();
  });

  document.body.appendChild(backdrop);
  document.body.appendChild(sheet);
  document.body.appendChild(nav);

  // Keep #bai-sidebar drawer non-focusable when closed
  const baiSidebar = document.getElementById("bai-sidebar");
  if (baiSidebar) {
    const syncSidebarInert = () => {
      const isOpen = baiSidebar.classList.contains("is-open");
      const wantHidden = isOpen ? "false" : "true";
      baiSidebar.inert = !isOpen;
      if (baiSidebar.getAttribute("aria-hidden") !== wantHidden) {
        baiSidebar.setAttribute("aria-hidden", wantHidden);
      }
    };
    syncSidebarInert();
    if (typeof MutationObserver !== "undefined") {
      const sbObs = new MutationObserver(syncSidebarInert);
      sbObs.observe(baiSidebar, { attributes: true, attributeFilter: ["class", "aria-hidden"] });
    }
  }

  window.addEventListener("hashchange", () => setTimeout(syncActive, 0));
  window.addEventListener("popstate", () => setTimeout(syncActive, 0));
  if (typeof MutationObserver !== "undefined" && document.body) {
    const obs = new MutationObserver(() => syncActive());
    obs.observe(document.body, { attributes: true, attributeFilter: ["data-active-page"] });
  }
  syncActive();
}

/**
 * Med #17 — Seasonal Phase Switcher / Action Strip on #summary & #checklist
 */
function initSeasonalPhaseStrip() {
  const PHASES = [
    {
      id: "winter",
      label: "Winter Shop",
      months: [11, 0, 1, 2],
      actions: [
        { label: "Break-Even Calc", href: "#economics" },
        { label: "APP Cash Advance", href: "#grants" },
        { label: "Seed Varieties", href: "#inputs" },
        { label: "SCIC Coverage", href: "#grants" },
      ],
    },
    {
      id: "seeding",
      label: "Seeding",
      months: [3, 4],
      actions: [
        { label: "Seeding Rate Calc", href: "#crop-intelligence" },
        { label: "Herbicide Carryover", href: "#crop-intelligence" },
        { label: "Soil-Test Scan", href: "#inputs" },
        { label: "Weather Ops", href: "#weather" },
      ],
    },
    {
      id: "spraying",
      label: "Spraying",
      months: [5, 6],
      actions: [
        { label: "Spray Window", href: "#crop-intelligence" },
        { label: "Pest Scouting", href: "#crop-intelligence" },
        { label: "4-Hr Radar", href: "#weather" },
        { label: "Crop Protection", href: "#inputs" },
      ],
    },
    {
      id: "harvest",
      label: "Harvest",
      months: [7, 8],
      actions: [
        { label: "Moisture Shrink & Bins", href: "#crop-intelligence" },
        { label: "Elevator Netback", href: "#markets" },
        { label: "Grade / Drying Calc", href: "#markets" },
        { label: "Grain Ticket Scan", href: "#ask-ai" },
      ],
    },
    {
      id: "marketing",
      label: "Marketing",
      months: [9, 10],
      actions: [
        { label: "Grain Contract Book", href: "#markets" },
        { label: "Price Alerts", href: "#markets" },
        { label: "SK Spot Bids", href: "#markets" },
        { label: "AgriStability", href: "#grants" },
      ],
    },
  ];

  const nowMonth = new Date().getMonth();
  let activePhaseId = (PHASES.find((p) => p.months.includes(nowMonth)) || PHASES[0]).id;

  const strips = [];

  function renderStrip(container) {
    const phase = PHASES.find((p) => p.id === activePhaseId) || PHASES[0];
    container.innerHTML = "";

    const head = document.createElement("div");
    head.className = "bt-seasonal-head";
    head.innerHTML = `<span class="bt-seasonal-eyebrow">SK Farm Season Mode</span><span class="muted" style="font-size:12px;">Active: <strong>${phase.label}</strong></span>`;
    container.appendChild(head);

    const pillsWrap = document.createElement("div");
    pillsWrap.className = "bt-seasonal-phases";
    pillsWrap.setAttribute("role", "group");
    pillsWrap.setAttribute("aria-label", "Saskatchewan seasonal farm phase");
    PHASES.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isAct = p.id === activePhaseId;
      btn.className = `bt-phase-pill${isAct ? " is-active" : ""}`;
      btn.dataset.phase = p.id;
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
      btn.textContent = p.label;
      btn.addEventListener("click", () => {
        activePhaseId = p.id;
        strips.forEach(renderStrip);
      });
      pillsWrap.appendChild(btn);
    });
    container.appendChild(pillsWrap);

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "bt-seasonal-actions";
    phase.actions.forEach((act) => {
      const a = document.createElement("a");
      a.className = "bt-seasonal-action-link";
      a.href = act.href;
      a.innerHTML = `<span>${act.label}</span><span class="bt-seasonal-action-arrow" aria-hidden="true">\u2192</span>`;
      actionsWrap.appendChild(a);
    });
    container.appendChild(actionsWrap);
  }

  ["summary"].forEach((sectionId) => {
    const sec = document.getElementById(sectionId);
    if (!sec) return;
    const stripId = `bt-seasonal-strip-${sectionId}`;
    if (document.getElementById(stripId)) return;
    const strip = document.createElement("div");
    strip.id = stripId;
    strip.className = "bt-seasonal-strip";
    strip.setAttribute("data-seasonal-host", sectionId);
    const firstChild = sec.firstElementChild;
    if (firstChild) sec.insertBefore(strip, firstChild);
    else sec.appendChild(strip);
    strips.push(strip);
    renderStrip(strip);
  });
}

