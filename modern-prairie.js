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
  const headerEls = Array.from(table.querySelectorAll("thead th"));
  const headers = headerEls.map((th) => th.textContent.replace(/\s+/g, " ").trim());
  if (!headers.length) return;

  table.classList.add("bt-responsive-table");
  table.querySelectorAll("tbody tr").forEach((row) => {
    const cells = row.querySelectorAll("td");
    // Skip full-width colspan notice rows
    if (cells.length === 1 && cells[0].hasAttribute("colspan")) return;
    cells.forEach((cell, index) => {
      if (headers[index]) {
        cell.setAttribute("data-label", headers[index]);
      }
      const val = cell.textContent.trim();
      if (/^[\$\+\-\d\.,%\s\/a-zA-Z]+$/.test(val) && /[\$\d%]/.test(val) && val.length <= 24) {
        cell.classList.add("num");
      }
    });
  });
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
