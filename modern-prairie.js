/**
 * BALER TWINE — Antigravity-Safe Cab UX, Mobile Card Tables & Tab Isolation
 * Cooperates cleanly with app.js & lib/baler-ai.js 18-view hash router and #sticky-filter-bar.
 */
document.addEventListener("DOMContentLoaded", () => {
  initResponsiveTables();
  observeDynamicTables();
  initSingleTabView();
  initStickyProfileBadge();
});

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
  const headers = Array.from(table.querySelectorAll("thead th")).map((th) =>
    th.textContent.replace(/\s+/g, " ").trim()
  );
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
    pendingTables.forEach((tbl) => applyTableLabels(tbl));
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
    });

    document.querySelectorAll('nav a[href^="#"], .tab-btn[data-target]').forEach((link) => {
      const targetId = link.getAttribute("href")?.replace("#", "") || link.dataset.target;
      if (!targetId) return;
      const isMatch = targetId === activeId;
      link.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
  }

  // Cooperate with app.js native hash router instead of blocking hashchange
  window.addEventListener("hashchange", () => setTimeout(syncTabState, 0));
  document.addEventListener("click", (e) => {
    const link = e.target.closest('nav a[href^="#"], .tab-btn[data-target]');
    if (!link) return;
    setTimeout(syncTabState, 20);
  });

  syncTabState();
}

function initStickyProfileBadge() {
  if (document.getElementById("bt-active-profile")) return;

  const badge = document.createElement("div");
  badge.className = "bt-profile-pill";
  badge.id = "bt-active-profile";
  badge.setAttribute("aria-live", "polite");

  // Mount cleanly inside the consolidated #sticky-filter-bar (avoiding duplicate sticky bars)
  const stickyMeta = document.querySelector("#sticky-filter-bar .sticky-filter-meta");
  if (stickyMeta) {
    stickyMeta.insertBefore(badge, stickyMeta.firstChild);
  } else {
    const existingNav = document.querySelector("header nav, nav");
    if (!existingNav) return;
    const bar = document.createElement("div");
    bar.className = "bt-sticky-bar";
    existingNav.parentNode.insertBefore(bar, existingNav);
    bar.appendChild(badge);
    bar.appendChild(existingNav);
  }

  function refreshBadge() {
    const zoneSel = document.getElementById("sticky-zone-select");
    const opSel = document.getElementById("sticky-focus-select");

    const activeZoneBtn = document.querySelector(
      "[data-zone].active, [data-zone][aria-pressed='true']"
    );
    const activeOpBtn = document.querySelector(
      "[data-operation].active, [data-operation][aria-pressed='true']"
    );

    const activeZone =
      (zoneSel && zoneSel.options[zoneSel.selectedIndex]?.textContent.trim()) ||
      activeZoneBtn?.dataset.zone ||
      activeZoneBtn?.textContent.trim() ||
      "Dark Brown (Central)";

    const activeOp =
      (opSel && opSel.options[opSel.selectedIndex]?.textContent.trim()) ||
      activeOpBtn?.dataset.operation ||
      activeOpBtn?.textContent.trim() ||
      "Mixed Farm";

    badge.textContent = `\uD83C\uDF3E ${activeZone} \u00B7 ${activeOp}`;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("button, [data-zone], [data-operation]")) {
      setTimeout(refreshBadge, 50);
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches("#sticky-zone-select, #sticky-focus-select")) {
      setTimeout(refreshBadge, 30);
    }
  });

  refreshBadge();
}
