/* © 2026 Bale Twine — Saskatchewan Farm Weekly. All Rights Reserved. */
(function () {
  'use strict';

  const CANONICAL_SITE_URL = 'https://prairie-hub.github.io/sask-farmer-weekly/';
  const CHECKS_PREFIX = 'bale_twine_checks_';
  const CUSTOM_TASKS_PREFIX = 'bale_twine_custom_tasks_';
  const PROFILE_KEY = 'bale_twine_profile_v1';

  // Anti-iframe / clickjacking guard for live web origins (skipped on localhost / standalone embed)
  try {
    const isHttp = window.location.protocol.startsWith('http');
    const host = window.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if (isHttp && !isLocal && !window.__EMBEDDED_EDITIONS__ && window.top !== window.self) {
      try {
        window.top.location = window.self.location;
      } catch (frameErr) {
        document.addEventListener('DOMContentLoaded', () => {
          const banner = document.createElement('div');
          banner.className = 'frame-guard-banner';
          banner.innerHTML = `You are viewing Bale Twine inside an external frame. <a href="${CANONICAL_SITE_URL}" target="_top" rel="noopener noreferrer">Open official Bale Twine site &#8599;</a>`;
          document.body.prepend(banner);
        });
      }
    }
  } catch (err) {}

  if (typeof console !== 'undefined' && typeof console.info === 'function') {
    console.info('© 2026 Bale Twine — Saskatchewan Farm Weekly. All Rights Reserved.');
  }

  document.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest('.brand-logo-img')) {
      e.preventDefault();
    }
  });
  const SK_REGIONS = {
    sw: {
      id: 'sw',
      zone: 'brown',
      label: 'Southwest SK',
      shortLabel: 'SW · Brown Soil',
      zoneTitle: 'Brown Soil Zone',
      towns: 'Swift Current & Maple Creek',
      center: [50.288, -107.794],
      color: '#9F6A1F',
      fillColor: '#C68B3C',
      polygon: [
        [49.00, -110.00],
        [51.62, -110.00],
        [51.52, -109.10],
        [51.35, -108.10],
        [51.20, -107.10],
        [50.82, -106.35],
        [50.20, -106.05],
        [49.65, -105.55],
        [49.00, -104.85]
      ],
      weatherMatch: /Southwest|Swift Current|Maple Creek/i,
      pdqQuadrant: 'sw',
      dealerMatch: /Swift Current|Maple Creek|Shaunavon|Assiniboia|Kyle|Kindersley/i,
      martMatch: /Heartland|Swift Current|Moose Jaw|Johnstone/i
    },
    central: {
      id: 'central',
      zone: 'dark_brown',
      label: 'Central SK',
      shortLabel: 'Central · Dark Brown',
      zoneTitle: 'Dark Brown Soil Zone',
      towns: 'Saskatoon, Rosetown & Outlook',
      center: [52.133, -106.670],
      color: '#7A4E1D',
      fillColor: '#966224',
      polygon: [
        [51.62, -110.00],
        [52.68, -110.00],
        [52.52, -108.45],
        [52.38, -106.60],
        [52.00, -105.25],
        [51.42, -104.65],
        [51.08, -105.60],
        [50.82, -106.35],
        [51.20, -107.10],
        [51.35, -108.10],
        [51.52, -109.10]
      ],
      weatherMatch: /Central.*Saskatoon|Rosetown/i,
      pdqQuadrant: 'nw',
      dealerMatch: /Saskatoon|Rosetown|Biggar|Davidson|Watrous|Rosthern|Outlook|Central Butte|Elrose|Kindersley|Unity|Humboldt/i,
      martMatch: /Saskatoon|SLS|Presort|Moose Jaw/i
    },
    south_central: {
      id: 'south_central',
      zone: 'dark_brown',
      label: 'South-Central & SE SK',
      shortLabel: 'South-Central / SE · Dark Brown',
      zoneTitle: 'Dark Brown Soil Zone',
      towns: 'Regina, Moose Jaw & Weyburn',
      center: [50.445, -104.619],
      color: '#633F16',
      fillColor: '#7A4E1D',
      polygon: [
        [50.82, -106.35],
        [51.08, -105.60],
        [51.42, -104.65],
        [50.70, -103.85],
        [50.05, -102.75],
        [49.65, -102.05],
        [49.35, -101.39],
        [49.00, -101.36],
        [49.00, -104.85],
        [49.65, -105.55],
        [50.20, -106.05]
      ],
      weatherMatch: /South-Central|Regina|Moose Jaw/i,
      pdqQuadrant: 'se',
      dealerMatch: /Regina|Emerald Park|Moose Jaw|Weyburn|Raymore|Southey|Mossbank|Montmartre|Avonlea|Estevan|Oxbow|Radville|Redvers|Carlyle|Windthorst|Chamberlin|Moosomin/i,
      martMatch: /Johnstone|Moose Jaw|Heartland/i
    },
    ne_east: {
      id: 'ne_east',
      zone: 'black',
      label: 'East / NE SK',
      shortLabel: 'East / NE · Black Soil',
      zoneTitle: 'Black Soil Zone',
      towns: 'Yorkton, Melfort & PA',
      center: [51.214, -102.463],
      color: '#1B5235',
      fillColor: '#2B6A45',
      polygon: [
        [52.68, -110.00],
        [54.15, -110.00],
        [54.25, -108.30],
        [53.75, -106.10],
        [53.60, -103.80],
        [52.90, -101.68],
        [51.00, -101.52],
        [49.35, -101.39],
        [49.65, -102.05],
        [50.05, -102.75],
        [50.70, -103.85],
        [51.42, -104.65],
        [52.00, -105.25],
        [52.38, -106.60],
        [52.52, -108.45]
      ],
      weatherMatch: /East|Northeast|Yorkton|Melfort|Black/i,
      pdqQuadrant: 'ne',
      dealerMatch: /Yorkton|Melfort|Prince Albert|Humboldt|Wynyard|Kelvington|Preeceville|Moosomin|N\. Battleford|PA/i,
      martMatch: /Yorkton|Heartland|Prince Albert|PA\b/i
    }
  };
  const DEFAULT_PROFILE = { focus: 'mixed', zone: 'dark_brown', region: 'central', localOnly: true, pinLatLng: null };

  const PAGES = [
    { id: 'summary', label: 'Summary', title: 'Soil Zone Summary' },
    { id: 'this-week', label: 'This Week', title: 'This Week Briefing' },
    { id: 'checklist', label: 'Checklist', title: 'Mon–Fri Farm Checklist' },
    { id: 'weather', label: 'Weather', title: 'Weather & Soil Moisture' },
    { id: 'markets', label: 'Markets', title: 'Grain & Livestock Markets' },
    { id: 'inputs', label: 'Inputs', title: 'Inputs & 2027 Budgets' },
    { id: 'equipment', label: 'Equipment', title: 'Dealership Iron & Rentals' },
    { id: 'grants', label: 'Grants', title: 'Deadlines, Grants & Trade' },
    { id: 'events', label: 'Events', title: '2027 Farm Shows & AGMs' },
    { id: 'websites', label: 'Main Websites', title: 'Main SK Farm Websites' }
  ];
  const SUB_ANCHOR_TO_PAGE = {
    'top-five-wrap': 'this-week',
    'weekly-calls-wrap': 'this-week',
    'carry-calc': 'markets',
    'profit-sim': 'inputs',
    'prepay-calc': 'inputs',
    'dealership-prices-panel': 'equipment',
    'equip-checker': 'equipment'
  };

  let baseEditions = [];
  let allEditions = [];
  let activeEditionId = null;
  let activePageId = 'summary';
  let checklistFilter = 'all';
  let hideDoneTasks = false;
  let eventFilter = 'all';
  let equipFilter = 'all';
  let dealerBrandFilter = 'all';
  let dealerSearchQuery = '';
  let checkerMode = 'equip';
  let profile = { ...DEFAULT_PROFILE };
  let skMap = null;
  let skMapFitted = false;
  let skPolygonLayers = {};
  let skFarmPin = null;
  let farmMapExpanded = false;

  const els = {
    issueSelect: document.getElementById('issue-select'),
    macroWire: document.getElementById('macro-wire'),
    heroIssue: document.getElementById('hero-issue'),
    heroSeason: document.getElementById('hero-season'),
    heroHeadline: document.getElementById('hero-headline'),
    heroDeck: document.getElementById('hero-deck'),
    topFiveWrap: document.getElementById('top-five-wrap'),
    topFiveGrid: document.getElementById('top-five-grid'),
    topFiveBadge: document.getElementById('top-five-badge'),
    structuredBody: document.getElementById('structured-issue-body'),
    checklistItems: document.getElementById('checklist-items'),
    checklistProgressText: document.getElementById('checklist-progress-text'),
    checklistProgressFill: document.getElementById('checklist-progress-fill'),
    statcanNote: document.getElementById('statcan-note'),
    cropsTbody: document.getElementById('crops-tbody'),
    grainPlaybook: document.getElementById('grain-playbook'),
    carryPresets: document.getElementById('carry-presets'),
    carrySpot: document.getElementById('carry-spot'),
    carryDef: document.getElementById('carry-def'),
    carryMonths: document.getElementById('carry-months'),
    carryRate: document.getElementById('carry-rate'),
    carryStorage: document.getElementById('carry-storage'),
    carryOutput: document.getElementById('carry-output'),
    livestockSummaryDate: document.getElementById('livestock-summary-date'),
    slsWeightsTbody: document.getElementById('sls-weights-tbody'),
    livestockBenchmarks: document.getElementById('livestock-benchmarks'),
    upcomingSalesList: document.getElementById('upcoming-sales-list'),
    lpiWinterNote: document.getElementById('lpi-winter-note'),
    lpiClaimWindow: document.getElementById('lpi-claim-window'),
    lpiPurchaseWindow: document.getElementById('lpi-purchase-window'),
    lpiCalfWindow: document.getElementById('lpi-calf-window'),
    inputsPulseGrid: document.getElementById('inputs-pulse-grid'),
    promosTbody: document.getElementById('promos-tbody'),
    prepDisc: document.getElementById('prep-disc'),
    prepMonths: document.getElementById('prep-months'),
    prepRate: document.getElementById('prep-rate'),
    prepayOutput: document.getElementById('prepay-output'),
    deadlinesTbody: document.getElementById('deadlines-tbody'),
    policyAlertsList: document.getElementById('policy-alerts-list'),
    grantsTbody: document.getElementById('grants-tbody'),
    globalNewsGrid: document.getElementById('global-news-grid'),
    eventsGrid: document.getElementById('events-grid'),
    mainWebsitesGrid: document.getElementById('main-websites-grid'),
    mobileDrawer: document.getElementById('mobile-drawer'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn')
  };

  function safeReadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function safeWriteStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (err) {}
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toneBadgeClass(tone) {
    if (tone === 'success') return 'badge-success';
    if (tone === 'warning') return 'badge-warning';
    if (tone === 'error') return 'badge-error';
    if (tone === 'primary') return 'badge-primary';
    return 'badge-neutral';
  }

  function isSafeUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
  }

  function renderSourceLink(url, label, pill = false) {
    if (!isSafeUrl(url)) return '';
    const cls = pill ? 'source-pill' : 'source-link';
    return `<a class="${cls}" href="${escHtml(url.trim())}" target="_blank" rel="noopener noreferrer">${escHtml(label || 'Source')} &#8599;</a>`;
  }

  function credTierClass(tierText, tone) {
    const t = String(tierText || '').toLowerCase();
    if (t.includes('u.s.') || t.includes('est') || tone === 'warning') return 'tier-estimate';
    if (t.includes('commission')) return 'tier-commission';
    if (t.includes('broker') || t.includes('auction') || t.includes('ring')) return 'tier-broker';
    return 'tier-official';
  }

  function renderCredibilityMeta(item) {
    if (!item) return '';
    const tier = item.sourceTier
      ? `<span class="cred-tier ${credTierClass(item.sourceTier, item.sourceTierTone)}">${escHtml(item.sourceTier)}</span>`
      : '';
    const asOf = item.asOf ? `<span class="cred-date">As of ${escHtml(item.asOf)}</span>` : '';
    const src = isSafeUrl(item.sourceUrl) ? renderSourceLink(item.sourceUrl, item.sourceLabel || 'Source') : '';
    if (!tier && !asOf && !src) return '';
    return `<div class="cred-meta">${tier}${asOf}${src}</div>`;
  }

  function upsertLinkRow(parentEl, rowId, linksHtml, extraStyle = 'margin-top:6px;') {
    if (!parentEl) return;
    let row = document.getElementById(rowId);
    if (!linksHtml) {
      if (row) row.remove();
      return;
    }
    if (!row) {
      row = document.createElement('div');
      row.id = rowId;
      row.className = 'preset-row';
      row.style.cssText = extraStyle;
      parentEl.appendChild(row);
    }
    row.innerHTML = linksHtml;
  }

  function getActiveEdition() {
    return allEditions.find((e) => e.meta.id === activeEditionId) || allEditions[0];
  }

  function rebuildArchive() {
    allEditions = baseEditions.filter((ed) => ed && ed.meta && ed.meta.id && ed.meta.type !== 'markdown');
    if (!activeEditionId || !allEditions.some((e) => e.meta.id === activeEditionId)) {
      activeEditionId = allEditions[0]?.meta?.id || null;
    }
    renderIssueSelect();
  }

  function renderIssueSelect() {
    const shortMonths = {
      January: 'Jan',
      February: 'Feb',
      March: 'Mar',
      April: 'Apr',
      May: 'May',
      June: 'Jun',
      July: 'Jul',
      August: 'Aug',
      September: 'Sep',
      October: 'Oct',
      November: 'Nov',
      December: 'Dec'
    };
    const compactWeekLabel = (label) => {
      const s = String(label || '');
      const m = s.match(/^Week of\s+([A-Za-z]+)\s+(.+)$/);
      if (!m) return s;
      const abbr = shortMonths[m[1]] || m[1].slice(0, 3);
      return `${abbr} ${m[2]}`;
    };
    els.issueSelect.innerHTML = '';
    allEditions.forEach((ed) => {
      const opt = document.createElement('option');
      opt.value = ed.meta.id;
      const num = ed.meta.issueNumber ? `#${ed.meta.issueNumber} · ` : '';
      const badge = ed.meta.isCustom ? ' (Custom)' : '';
      opt.textContent = `${num}${compactWeekLabel(ed.meta.weekLabel)}${badge}`;
      if (ed.meta.id === activeEditionId) opt.selected = true;
      els.issueSelect.appendChild(opt);
    });
  }

  function getCoreMetrics(ed) {
    const issueDate = ed?.issue_date || ed?.meta?.id || '';
    const bocObj = ed?.boc_policy_rate || {};
    const primeObj = ed?.prime_rate || {};
    const fxObj = ed?.cad_usd || {};
    const canolaObj = ed?.ice_canola_par || {};
    const dieselObj = ed?.sk_diesel || {};
    const weatherAlertObj = ed?.weather_alerts || {};
    const firstIce = ed?.crops?.iceFutures?.contracts?.[0] || {};
    const bocRate = Number.isFinite(Number(bocObj.rate)) ? Number(bocObj.rate) : 2.75;
    const primeRate = Number.isFinite(Number(primeObj.rate))
      ? Number(primeObj.rate)
      : Number((bocRate + 2.20).toFixed(2));
    const locSpread = Number.isFinite(Number(primeObj.locSpread)) ? Number(primeObj.locSpread) : 0.50;
    const locRate = Number.isFinite(Number(primeObj.locRate))
      ? Number(primeObj.locRate)
      : Number((primeRate + locSpread).toFixed(2));
    const cadPerUsd = Number.isFinite(Number(fxObj.cadPerUsd)) ? Number(fxObj.cadPerUsd) : 1.4378;
    const usdPerCad = Number.isFinite(Number(fxObj.usdPerCad))
      ? Number(fxObj.usdPerCad)
      : Number((1 / cadPerUsd).toFixed(4));
    const futuresCadTonne = Number.isFinite(Number(canolaObj.futuresCadTonne))
      ? Number(canolaObj.futuresCadTonne)
      : Number(firstIce.cadTonne || 783.60);
    const futuresCadBu = Number.isFinite(Number(canolaObj.futuresCadBu))
      ? Number(canolaObj.futuresCadBu)
      : Number(firstIce.cadBu || (futuresCadTonne / 44.09245).toFixed(2));
    return {
      issueDate,
      bocPolicy: {
        rate: bocRate,
        bankRate: Number.isFinite(Number(bocObj.bankRate)) ? Number(bocObj.bankRate) : Number((bocRate + 0.25).toFixed(2)),
        changeBps: Number.isFinite(Number(bocObj.changeBps)) ? Number(bocObj.changeBps) : 25,
        asOf: bocObj.asOf || issueDate,
        nextDecision: bocObj.nextDecision || '',
        sourceLabel: bocObj.sourceLabel || 'Bank of Canada',
        sourceUrl: bocObj.sourceUrl || 'https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/'
      },
      prime: {
        rate: primeRate,
        locSpread,
        locRate,
        asOf: primeObj.asOf || issueDate,
        sourceLabel: primeObj.sourceLabel || 'Bank of Canada Prime',
        sourceUrl: primeObj.sourceUrl || 'https://www.bankofcanada.ca/rates/banking-and-financial-statistics/posted-interest-rates-offered-by-chartered-banks/'
      },
      fx: {
        cadPerUsd,
        usdPerCad,
        asOf: fxObj.asOf || issueDate,
        liveNote: fxObj.liveNote || '',
        sourceLabel: fxObj.sourceLabel || 'Bank of Canada FX',
        sourceUrl: fxObj.sourceUrl || 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/'
      },
      canola: {
        contract: canolaObj.contract || firstIce.contract || "Jan '27",
        futuresCadTonne,
        futuresCadBu,
        changePct: canolaObj.changePct || firstIce.changePct || '',
        skSpotLowBu: Number.isFinite(Number(canolaObj.skSpotLowBu)) ? Number(canolaObj.skSpotLowBu) : 16.40,
        skSpotHighBu: Number.isFinite(Number(canolaObj.skSpotHighBu)) ? Number(canolaObj.skSpotHighBu) : 16.60,
        asOf: canolaObj.asOf || issueDate,
        sourceLabel: canolaObj.sourceLabel || 'ICE Futures',
        sourceUrl: canolaObj.sourceUrl || ed?.crops?.iceUrl || 'https://www.ice.com/products/251/Canola-Futures/data'
      },
      diesel: {
        retailCadLitre: Number.isFinite(Number(dieselObj.retailCadLitre)) ? Number(dieselObj.retailCadLitre) : 2.16,
        guideFarmCadLitre: Number.isFinite(Number(dieselObj.guideFarmCadLitre)) ? Number(dieselObj.guideFarmCadLitre) : 1.257,
        asOf: dieselObj.asOf || issueDate,
        note: dieselObj.note || '',
        sourceLabel: dieselObj.sourceLabel || 'SK Fuel Tax',
        sourceUrl: dieselObj.sourceUrl || 'https://www.saskatchewan.ca/business/taxes-licensing-and-reporting/tax-information/fuel-tax'
      },
      weatherAlerts: {
        active: Boolean(weatherAlertObj.active ?? true),
        badge: weatherAlertObj.badge || 'SK Weather',
        severity: weatherAlertObj.severity || 'warning',
        asOf: weatherAlertObj.asOf || issueDate,
        headline: weatherAlertObj.headline || ed?.weather?.alertTitle || 'Environment Canada Farm Weather Advisory',
        triggerSummary: weatherAlertObj.triggerSummary || '',
        summary: weatherAlertObj.summary || ed?.weather?.alertBody || '',
        sourceLabel: weatherAlertObj.sourceLabel || 'Env. Canada SK',
        sourceUrl: weatherAlertObj.sourceUrl || ed?.weather?.alertUrl || 'https://weather.gc.ca/?alertTableFilterProv=SK'
      }
    };
  }

  function renderMacroWire(ed) {
    const core = getCoreMetrics(ed);
    const items = (ed.macroTicker || []).map((item) => {
      const copy = { ...item };
      if (copy.liveKey === 'boc_policy' || /^BoC Policy/i.test(copy.label || '')) {
        copy.value = `${core.bocPolicy.rate.toFixed(2)}% / ~${core.prime.rate.toFixed(2)}%`;
        if (core.bocPolicy.liveNote) copy.note = core.bocPolicy.liveNote;
      } else if (copy.liveKey === 'boc_fx' || /^CAD \/ USD/i.test(copy.label || '')) {
        copy.label = `CAD / USD (BoC ${core.fx.asOf})`;
        copy.value = `${core.fx.usdPerCad.toFixed(4)} (${core.fx.cadPerUsd.toFixed(4)})`;
        if (core.fx.liveNote) {
          copy.note = core.fx.liveNote;
          copy.tone = core.fx.cadPerUsd >= 1.38 ? 'success' : 'neutral';
        }
      } else if (/^ICE Canola/i.test(copy.label || '')) {
        copy.value = `$${core.canola.futuresCadTonne.toFixed(2)}/t · $${core.canola.skSpotLowBu.toFixed(2)}–$${core.canola.skSpotHighBu.toFixed(2)}/bu`;
      } else if (/^SK Retail Diesel/i.test(copy.label || '')) {
        copy.value = `~$${core.diesel.retailCadLitre.toFixed(2)} / L`;
      }
      return copy;
    });

    els.macroWire.innerHTML = items
      .map((item) => {
        const cls = item.tone ? ` tone-${escHtml(item.tone)}` : '';
        const hasUrl = isSafeUrl(item.sourceUrl);
        const tag = hasUrl ? 'a' : 'div';
        const attrs = hasUrl
          ? ` class="wire-item" href="${escHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="Open ${escHtml(item.sourceLabel || 'source')}"`
          : ' class="wire-item"';
        return `
          <${tag}${attrs}>
            <span class="wire-label">${escHtml(item.label)}${hasUrl ? ' &#8599;' : ''}</span>
            <span class="wire-value">${escHtml(item.value)}</span>
            <span class="wire-note${cls}">${escHtml(item.note)}</span>
          </${tag}>
        `;
      })
      .join('');
  }

  function renderChecklist(ed) {
    const edId = ed.meta.id;
    const checks = safeReadStorage(CHECKS_PREFIX + edId, {});
    const customTasks = safeReadStorage(CUSTOM_TASKS_PREFIX + edId, []);
    const tasks = [...(ed.checklist || []), ...customTasks];

    const doneCount = tasks.filter((t) => !!checks[t.id]).length;
    const total = tasks.length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    els.checklistProgressText.textContent = `${doneCount} / ${total} (${pct}%)`;
    els.checklistProgressFill.style.width = `${pct}%`;

    const visible = tasks.filter((t) => {
      const matchesCategory = checklistFilter === 'all' || t.day === checklistFilter || t.category === checklistFilter;
      if (!matchesCategory) return false;
      if (hideDoneTasks && checks[t.id]) return false;
      return true;
    });

    els.checklistItems.innerHTML = '';
    if (!visible.length) {
      els.checklistItems.innerHTML = hideDoneTasks
        ? '<p class="section-sub">All tasks in this filter are complete. Toggle <strong>Hide Done</strong> off to review checked items.</p>'
        : '<p class="section-sub">No checklist items match this filter.</p>';
      return;
    }

    const catTone = (cat) => {
      if (cat === 'Grain') return 'badge-success';
      if (cat === 'Livestock') return 'badge-warning';
      if (cat === 'Inputs') return 'badge-primary';
      return 'badge-error';
    };

    visible.forEach((task) => {
      const done = !!checks[task.id];
      const row = document.createElement('div');
      row.className = `task-row${done ? ' done' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = `task-${task.id}`;
      cb.checked = done;
      cb.addEventListener('change', () => {
        const current = safeReadStorage(CHECKS_PREFIX + edId, {});
        current[task.id] = cb.checked;
        safeWriteStorage(CHECKS_PREFIX + edId, current);
        renderChecklist(ed);
        renderZoneSummary(ed);
      });

      const label = document.createElement('label');
      label.className = 'task-label';
      label.htmlFor = cb.id;
      label.innerHTML = `
        <div class="task-meta">
          <span class="badge badge-neutral">${escHtml(task.day)}</span>
          <span class="badge ${catTone(task.category)}">${escHtml(task.category)}</span>
        </div>
        <div class="task-title">${escHtml(task.title)}</div>
        ${task.detail ? `<div class="task-detail">${escHtml(task.detail)}</div>` : ''}
      `;

      row.appendChild(cb);
      row.appendChild(label);

      const hasActionLink = isSafeUrl(task.actionUrl);
      const isCustom = String(task.id).startsWith('custom_');
      if (hasActionLink || isCustom) {
        const actions = document.createElement('div');
        actions.className = 'task-actions';
        if (hasActionLink) {
          actions.innerHTML = renderSourceLink(task.actionUrl, task.actionLabel || 'Open Portal', true);
        }
        if (isCustom) {
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'btn btn-ghost';
          del.style.padding = '4px 8px';
          del.style.fontSize = '12px';
          del.textContent = 'Remove';
          del.addEventListener('click', () => {
            const updated = customTasks.filter((c) => c.id !== task.id);
            safeWriteStorage(CUSTOM_TASKS_PREFIX + edId, updated);
            renderChecklist(ed);
            renderZoneSummary(ed);
          });
          actions.appendChild(del);
        }
        row.appendChild(actions);
      }

      els.checklistItems.appendChild(row);
    });
  }

  function updateCarryCalc() {
    const spot = parseFloat(els.carrySpot.value) || 0;
    const def = parseFloat(els.carryDef.value) || 0;
    const months = parseFloat(els.carryMonths.value) || 0;
    const rate = parseFloat(els.carryRate.value) || 0;
    const storage = parseFloat(els.carryStorage.value) || 0;

    const grossCarry = def - spot;
    const interestCost = spot * (rate / 100) * (months / 12);
    const storageCost = storage * months;
    const netPerBu = grossCarry - interestCost - storageCost;
    const net10k = netPerBu * 10000;
    const ok = netPerBu >= 0;

    els.carryOutput.innerHTML = `
      <div class="calc-row"><span>Gross Deferred Carry</span><span class="mono">${grossCarry >= 0 ? '+' : ''}$${grossCarry.toFixed(2)} / bu</span></div>
      <div class="calc-row"><span>Interest Cost (${months} mo @ ${rate.toFixed(2)}%)</span><span class="mono" style="color:var(--error);">-$${interestCost.toFixed(2)} / bu</span></div>
      <div class="calc-row"><span>Bin Storage / Shrink</span><span class="mono" style="color:var(--error);">-$${storageCost.toFixed(2)} / bu</span></div>
      <div class="calc-row calc-total">
        <span>Net Advantage</span>
        <span class="mono" style="color:${ok ? 'var(--success)' : 'var(--error)'};">
          ${ok ? '+' : ''}$${netPerBu.toFixed(2)}/bu (${ok ? '+' : ''}$${Math.round(net10k).toLocaleString()} / 10k bu)
        </span>
      </div>
      <div><span class="badge ${ok ? 'badge-success' : 'badge-error'}">${ok ? 'DEFER / CAPTURE CARRY (Beats Holding Cost)' : 'SELL SPOT (Carry Below Interest + Storage)'}</span></div>
    `;
  }

  function updatePrepayCalc() {
    const disc = parseFloat(els.prepDisc.value) || 0;
    const months = parseFloat(els.prepMonths.value) || 1;
    const rate = parseFloat(els.prepRate.value) || 0;

    const annualized = disc * (12 / months);
    const borrowCostPct = rate * (months / 12);
    const netPct = disc - borrowCostPct;
    const net100k = 100000 * (netPct / 100);
    const ok = netPct > 0;

    els.prepayOutput.innerHTML = `
      <div class="calc-row"><span>Annualized Prepay Yield</span><span class="mono">${annualized.toFixed(2)}% / yr</span></div>
      <div class="calc-row"><span>Financing Cost (${months} mo @ ${rate.toFixed(2)}%)</span><span class="mono" style="color:var(--error);">-${borrowCostPct.toFixed(2)}%</span></div>
      <div class="calc-row calc-total">
        <span>Net Advantage per $100k Inputs</span>
        <span class="mono" style="color:${ok ? 'var(--success)' : 'var(--error)'};">
          ${ok ? '+' : ''}$${Math.round(net100k).toLocaleString()} (${netPct.toFixed(2)}%)
        </span>
      </div>
      <div><span class="badge ${ok ? 'badge-success' : 'badge-warning'}">${ok ? 'LOCK CASH PREPAY (Beats Financing Cost)' : 'SKIP CASH PREPAY (Use 0% APP or 0% Terms)'}</span></div>
    `;
  }

  function renderEvents(ed) {
    const list = (ed.events || []).filter((ev) => eventFilter === 'all' || ev.category === eventFilter);
    els.eventsGrid.innerHTML = list
      .map((ev) => {
        const tone = ev.category === 'Crops' ? 'badge-success' : ev.category === 'Livestock' ? 'badge-warning' : 'badge-primary';
        const srcHtml = renderSourceLink(ev.sourceUrl, ev.sourceLabel || 'Event Site', true);
        return `
          <article class="event-card">
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="event-date">${escHtml(ev.date)}</span>
                <span class="badge ${tone}">${escHtml(ev.category)}</span>
              </div>
              <h3>${escHtml(ev.name)}</h3>
              <div class="event-loc">${escHtml(ev.location)}</div>
              <p class="dispatch-body">${escHtml(ev.note)}</p>
            </div>
            <div class="event-foot" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
              <span>Admission: ${escHtml(ev.cost)}</span>
              ${srcHtml}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function focusLabel(f) {
    if (f === 'grain') return 'Grain & Pulses';
    if (f === 'cattle') return 'Cattle & Forage';
    return 'Mixed Farm';
  }

  function zoneLabel(z) {
    if (z === 'brown') return 'Brown Soil Zone (SW)';
    if (z === 'black') return 'Black Soil Zone (NE/NW)';
    return 'Dark Brown Soil Zone (Central)';
  }

  function pointInPolygon(latlng, poly) {
    const x = Number(latlng.lat);
    const y = Number(latlng.lng);
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function resolveRegionFromLatLng(latlng) {
    const regions = Object.values(SK_REGIONS);
    for (let i = 0; i < regions.length; i++) {
      if (pointInPolygon(latlng, regions[i].polygon)) {
        return regions[i];
      }
    }
    let best = SK_REGIONS.central;
    let bestDist = Infinity;
    regions.forEach((reg) => {
      const dLat = latlng.lat - reg.center[0];
      const dLng = latlng.lng - reg.center[1];
      const dist = dLat * dLat + dLng * dLng;
      if (dist < bestDist) {
        bestDist = dist;
        best = reg;
      }
    });
    return best;
  }

  function refreshMapSize() {
    if (!skMap) return;
    setTimeout(() => {
      try {
        skMap.invalidateSize();
        const mapEl = document.getElementById('sk-real-map');
        if (!skMapFitted && mapEl && mapEl.offsetWidth > 0) {
          skMap.fitBounds(
            [
              [48.95, -110.15],
              [54.25, -101.25]
            ],
            { padding: [6, 6] }
          );
          skMapFitted = true;
        }
      } catch (err) {}
    }, 50);
  }

  function syncRealSkMap() {
    if (!skMap) return;
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    Object.entries(skPolygonLayers).forEach(([id, layer]) => {
      const base = SK_REGIONS[id];
      const active = id === reg.id;
      layer.setStyle({
        color: active ? '#1B5235' : base.color,
        weight: active ? 2.5 : 1.5,
        opacity: active ? 0.95 : 0.72,
        fillColor: base.fillColor,
        fillOpacity: active ? 0.30 : 0.16
      });
      if (active && layer.bringToFront) layer.bringToFront();
    });
    const targetLatLng = Array.isArray(profile.pinLatLng) && profile.pinLatLng.length === 2 ? profile.pinLatLng : reg.center;
    if (skFarmPin && targetLatLng) {
      skFarmPin.setLatLng(targetLatLng);
      if (skFarmPin.bringToFront) skFarmPin.bringToFront();
    }
  }

  function initRealSkMap() {
    if (skMap || typeof window.L === 'undefined') return;
    const mapEl = document.getElementById('sk-real-map');
    if (!mapEl) return;

    skMap = window.L.map(mapEl, {
      zoomControl: true,
      scrollWheelZoom: false,
      minZoom: 4,
      maxZoom: 10,
      attributionControl: true
    });
    if (skMap.attributionControl && skMap.attributionControl.setPrefix) {
      skMap.attributionControl.setPrefix(false);
    }

    const esriStreetTiles = window.L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 18,
        attribution: 'Tiles &copy; Esri'
      }
    ).addTo(skMap);

    let topoFallbackAdded = false;
    esriStreetTiles.on('tileerror', () => {
      if (topoFallbackAdded || !skMap) return;
      topoFallbackAdded = true;
      window.L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          attribution: 'Tiles &copy; Esri'
        }
      ).addTo(skMap);
    });

    [
      ['Swift Current', [50.288, -107.794]],
      ['Saskatoon', [52.133, -106.670]],
      ['Regina', [50.445, -104.619]],
      ['Yorkton', [51.214, -102.463]],
      ['Melfort', [52.860, -104.610]]
    ].forEach(([name, coords]) => {
      window.L.marker(coords, {
        interactive: false,
        keyboard: false,
        icon: window.L.divIcon({
          className: 'sk-city-label',
          html: escHtml(name),
          iconSize: null
        })
      }).addTo(skMap);
    });

    Object.values(SK_REGIONS).forEach((reg) => {
      const poly = window.L.polygon(reg.polygon, {
        color: reg.color,
        weight: 1.5,
        opacity: 0.72,
        fillColor: reg.fillColor,
        fillOpacity: 0.16
      }).addTo(skMap);

      poly.bindTooltip(`${reg.label} · ${reg.zoneTitle} (Click to select)`, {
        sticky: true,
        className: 'sk-map-tooltip',
        direction: 'top',
        opacity: 0.96
      });

      poly.on('click', (e) => {
        window.L.DomEvent.stopPropagation(e);
        const ll = e.latlng;
        profile.region = reg.id;
        profile.zone = reg.zone;
        profile.pinLatLng = ll ? [Number(ll.lat.toFixed(4)), Number(ll.lng.toFixed(4))] : null;
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
      });

      skPolygonLayers[reg.id] = poly;
    });

    const initialReg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const startLatLng = Array.isArray(profile.pinLatLng) && profile.pinLatLng.length === 2 ? profile.pinLatLng : initialReg.center;
    skFarmPin = window.L.circleMarker(startLatLng, {
      radius: 7,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#E46B17',
      fillOpacity: 1,
      interactive: false
    }).addTo(skMap);

    skMap.on('click', (e) => {
      if (!e || !e.latlng) return;
      const picked = resolveRegionFromLatLng(e.latlng);
      profile.region = picked.id;
      profile.zone = picked.zone;
      profile.pinLatLng = [Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4))];
      applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
    });

    if (mapEl.offsetWidth > 0) {
      skMap.fitBounds(
        [
          [48.95, -110.15],
          [54.25, -101.25]
        ],
        { padding: [6, 6] }
      );
      skMapFitted = true;
    } else {
      skMap.setView(initialReg.center, 5);
    }
    syncRealSkMap();
    refreshMapSize();
  }

  function resolvePageId(rawId) {
    const clean = String(rawId || '')
      .replace(/^#/, '')
      .trim();
    if (!clean) return 'summary';
    if (SUB_ANCHOR_TO_PAGE[clean]) return SUB_ANCHOR_TO_PAGE[clean];
    if (PAGES.some((p) => p.id === clean)) return clean;
    return 'summary';
  }

  function updateFarmSelectorShell() {
    const shell = document.getElementById('farm-selector-shell');
    const toggleBtn = document.getElementById('farm-map-toggle-btn');
    if (!shell) return;
    const isSummary = activePageId === 'summary';
    if (isSummary) {
      shell.classList.remove('is-compact', 'is-expanded');
      farmMapExpanded = false;
    } else {
      shell.classList.add('is-compact');
      shell.classList.toggle('is-expanded', farmMapExpanded);
    }
    if (toggleBtn) {
      toggleBtn.textContent = farmMapExpanded ? 'Hide Farm Map' : 'Change Farm Map';
      toggleBtn.setAttribute('aria-expanded', farmMapExpanded ? 'true' : 'false');
    }
  }

  function setActivePage(rawId, options = {}) {
    const targetId = resolvePageId(rawId);
    const idx = Math.max(0, PAGES.findIndex((p) => p.id === targetId));
    const pageMeta = PAGES[idx] || PAGES[0];
    const changed = activePageId !== pageMeta.id;
    activePageId = pageMeta.id;

    if (changed && activePageId !== 'summary') {
      farmMapExpanded = false;
    }

    document.querySelectorAll('.page-view').forEach((sec) => {
      sec.classList.toggle('is-active-page', sec.dataset.page === pageMeta.id);
    });

    document.querySelectorAll('.main-nav a, #mobile-drawer a').forEach((link) => {
      const target = (link.getAttribute('href') || '').replace(/^#/, '');
      const isCurrent = target === pageMeta.id;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    const websitesBtn = document.getElementById('nav-websites-btn');
    if (websitesBtn) {
      const isWebsites = pageMeta.id === 'websites';
      websitesBtn.classList.toggle('active', isWebsites);
      if (isWebsites) {
        websitesBtn.setAttribute('aria-current', 'page');
      } else {
        websitesBtn.removeAttribute('aria-current');
      }
    }

    updateFarmSelectorShell();
    if (pageMeta.id === 'summary') {
      refreshMapSize();
    }

    const prevBtn = document.getElementById('pager-prev');
    const nextBtn = document.getElementById('pager-next');
    const statusEl = document.getElementById('pager-status');
    if (prevBtn) {
      const prevPage = PAGES[idx - 1];
      if (prevPage) {
        prevBtn.href = `#${prevPage.id}`;
        prevBtn.textContent = `\u2190 Previous: ${prevPage.label}`;
        prevBtn.classList.remove('is-hidden');
      } else {
        prevBtn.classList.add('is-hidden');
      }
    }
    if (nextBtn) {
      const nextPage = PAGES[idx + 1];
      if (nextPage) {
        nextBtn.href = `#${nextPage.id}`;
        nextBtn.textContent = `Next: ${nextPage.label} \u2192`;
        nextBtn.classList.remove('is-hidden');
      } else {
        nextBtn.classList.add('is-hidden');
      }
    }
    if (statusEl) {
      statusEl.textContent = `Page ${idx + 1} of ${PAGES.length} · ${pageMeta.label}`;
    }

    document.title = `${pageMeta.title} — Bale Twine`;

    if (options.updateHash !== false) {
      try {
        const nextHash = `#${pageMeta.id}`;
        if (window.location.hash !== nextHash) {
          history.pushState(null, '', nextHash);
        }
      } catch (err) {}
    }

    if (options.scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function renderMarketsBenchmarks(ed) {
    const stripEl = document.getElementById('markets-benchmarks-strip');
    const sourcesEl = document.getElementById('market-sources-grid');
    const crops = (ed && ed.crops) || {};
    const ice = crops.iceFutures || null;
    const pdq = crops.pdqRegional || null;
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const activeQuadKey = reg.pdqQuadrant || 'nw';

    if (stripEl) {
      const iceCard = ice && Array.isArray(ice.contracts)
        ? `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>ICE Canola Futures (#1 RS)</h3>
                ${renderCredibilityMeta(ice)}
              </div>
              <span class="badge badge-success">Exchange Curve</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>Contract</th>
                    <th class="num-col">CAD / t</th>
                    <th class="num-col">CAD / bu</th>
                    <th class="num-col">Chg</th>
                    <th class="num-col">Vol</th>
                  </tr>
                </thead>
                <tbody>
                  ${ice.contracts
                    .map(
                      (c) => `
                      <tr>
                        <td><strong>${escHtml(c.contract)}</strong></td>
                        <td class="mono num-col">$${Number(c.cadTonne).toFixed(2)}</td>
                        <td class="mono num-col">$${Number(c.cadBu).toFixed(2)}</td>
                        <td class="mono num-col" style="color:var(--success);">${escHtml(c.changePct)}</td>
                        <td class="mono num-col">${escHtml(c.volume)}</td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <p class="section-sub" style="margin-top:8px;font-size:12px;">World canola futures benchmark. Subtract your local elevator's basis (typically -$52 to -$66/t across SK) against Spot/Jan to verify cash bids.</p>
          </article>
        `
        : '';

      let pdqCard = '';
      if (pdq && pdq.quadrants) {
        const quadKeys = ['nw', 'sw', 'ne', 'se'];
        const activeQuad = pdq.quadrants[activeQuadKey] || pdq.quadrants.nw;
        const fmtPdqCell = (bu, tonne) => {
          if (bu == null || tonne == null) return '<span class="muted">N/A</span>';
          return `<div><strong>$${Number(bu).toFixed(2)}</strong><span class="pdq-sub">($${Number(tonne).toFixed(0)}/t)</span></div>`;
        };
        const curve = (activeQuad && activeQuad.canolaCurve) || {};
        const curvePairs = [
          ['Spot', curve.spot],
          ['Jan', curve.jan],
          ['Feb', curve.feb],
          ['Mar', curve.mar],
          ['May', curve.may],
          ['Jul', curve.jul],
          ['Sep', curve.sep]
        ].filter((pair) => Number.isFinite(Number(pair[1])));

        pdqCard = `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>PDQ Saskatchewan Regional Cash Index (CAD/bu &amp; $/t)</h3>
                <div class="cred-meta">
                  <span class="cred-tier tier-commission">${escHtml(pdq.sourceTier || 'Producer Commission Index')}</span>
                  <span class="cred-date">As of ${escHtml(pdq.asOf || getCoreMetrics(ed).issueDate)}</span>
                  ${renderSourceLink(pdq.sourceUrl, 'PDQinfo.ca')}
                  ${renderSourceLink(pdq.dailyReportUrl, 'PDQ Grain Table')}
                  ${renderSourceLink(pdq.canolaCurveUrl, 'PDQ Canola Curve')}
                </div>
              </div>
              <span class="badge badge-primary">${escHtml(activeQuad?.label || reg.label)} Focus</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>SK Quadrant</th>
                    <th class="num-col">1 CWRS 13.5</th>
                    <th class="num-col">1 CWAD 13.0</th>
                    <th class="num-col">1 CPSR 11.5</th>
                    <th class="num-col">#1 Canola</th>
                    <th class="num-col">#2 Y. Peas</th>
                  </tr>
                </thead>
                <tbody>
                  ${quadKeys
                    .map((qk) => {
                      const q = pdq.quadrants[qk];
                      if (!q) return '';
                      const isMatch = qk === activeQuadKey;
                      return `
                        <tr class="${isMatch ? 'your-zone-row' : ''}">
                          <td>
                            <div>${escHtml(q.label)}${isMatch ? ' <span class="badge badge-primary" style="margin-left:4px;font-size:10px;padding:1px 6px;">Your Region</span>' : ''}</div>
                            <div class="pdq-sub">${escHtml(q.areas || '')}</div>
                          </td>
                          <td class="mono num-col">${fmtPdqCell(q.cwrsBu, q.cwrsTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.cwadBu, q.cwadTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.cpsrBu, q.cpsrTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.canolaBu, q.canolaTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.peasBu, q.peasTonne)}</td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
            ${
              curvePairs.length
                ? `
              <div class="canola-curve-bar">
                <span class="canola-curve-title">${escHtml(activeQuad.label)} PDQ Canola Deferred Curve:</span>
                <div class="canola-curve-chips">
                  ${curvePairs
                    .map(([mo, val]) => `<span class="curve-chip"><span>${escHtml(mo)}</span> <strong class="mono">$${Number(val).toFixed(2)}</strong></span>`)
                    .join('')}
                </div>
              </div>
            `
                : ''
            }
          </article>
        `;
      }

      stripEl.innerHTML = `${iceCard}${pdqCard}`;
      stripEl.style.display = iceCard || pdqCard ? '' : 'none';
    }

    if (sourcesEl) {
      const guide = Array.isArray(crops.sourceGuide) ? crops.sourceGuide : [];
      sourcesEl.innerHTML = guide
        .map(
          (g) => `
          <div class="source-guide-card">
            <div class="source-guide-top">
              <strong>${escHtml(g.title)}</strong>
              <span class="cred-tier ${credTierClass(g.tier, g.tierTone)}">${escHtml(g.tier)}</span>
            </div>
            <div class="source-guide-cadence">${escHtml(g.cadence)}</div>
            <p class="source-guide-covers">${escHtml(g.covers)}</p>
            ${g.url ? `<div style="margin-top:auto;padding-top:4px;">${renderSourceLink(g.url, g.linkLabel || 'Open Official Feed', true)}</div>` : ''}
          </div>
        `
        )
        .join('');
    }
  }

  function renderZoneSummary(ed) {
    const headingEl = document.getElementById('zone-summary-heading');
    const subEl = document.getElementById('zone-summary-sub');
    const issueBadgeEl = document.getElementById('zone-summary-issue-badge');
    const alertBadgeEl = document.getElementById('zone-summary-alert-badge');
    const kpiEl = document.getElementById('zone-kpi-strip');
    const gridEl = document.getElementById('zone-summary-grid');
    if (!kpiEl || !gridEl || !ed) return;

    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const focusText = focusLabel(profile.focus);
    const core = getCoreMetrics(ed);
    const crownLabel = ed.rentalRates?.crownGrazing ? String(ed.rentalRates.crownGrazing).split('(')[0].trim() : '';

    if (headingEl) {
      headingEl.textContent = `${reg.zoneTitle} Summary — ${reg.label}`;
    }
    if (subEl) {
      subEl.textContent = `${reg.towns} · ${focusText} · ${
        profile.localOnly ? 'Filtered for Your Soil Zone' : 'Comparing All Saskatchewan'
      }`;
    }
    if (issueBadgeEl) {
      issueBadgeEl.textContent = ed.meta?.issueNumber
        ? `Issue #${ed.meta.issueNumber} · ${ed.meta.weekLabel}`
        : ed.meta?.weekLabel || core.issueDate;
    }
    if (alertBadgeEl) {
      alertBadgeEl.textContent = core.weatherAlerts.badge;
      alertBadgeEl.className = `badge ${toneBadgeClass(core.weatherAlerts.severity)}`;
    }

    const wRegions = ed.weather?.regions || [];
    const matchedWeather =
      wRegions.find((r) => reg.weatherMatch.test(r.name || '') || reg.weatherMatch.test(r.zoneLabel || '')) ||
      wRegions.find((r) => r.zone === profile.zone) ||
      wRegions[0] ||
      {};
    const weatherShort = String(matchedWeather.range || 'See regional forecast').split('→').slice(0, 2).join('→').trim();

    const rentalZones = ed.rentalRates?.zones || [];
    const rz = rentalZones.find((z) => z.zone === profile.zone) || rentalZones[0] || {};

    const cb = ed.cropBudgets || {};
    const cropMetrics = (cb.crops || [])
      .map((c) => {
        const zb = (c.zones && (c.zones[profile.zone] || c.zones.dark_brown)) || {};
        const yld = Number(zb.yield) || 0;
        const bid = Number(c.currentBid) || 0;
        const varC = (Number(zb.seed) || 0) + (Number(zb.fert) || 0) + (Number(zb.chem) || 0) + (Number(zb.otherVar) || 0);
        const totC = varC + (Number(zb.fixed) || 0);
        const net = yld * bid - totC;
        const be = yld > 0 ? totC / yld : 0;
        return {
          name: c.name,
          unit: c.unit || 'bu',
          yield: yld,
          bid,
          net,
          beStr: be.toFixed(c.unit === 'lb' ? 3 : 2)
        };
      })
      .sort((a, b) => b.net - a.net);

    const topCrop = cropMetrics[0] || { name: 'Canola', unit: 'bu', yield: 42, bid: core.canola.skSpotMidBu, net: 0, beStr: '13.50' };
    const runnerCrop = cropMetrics[1] || null;
    const topCropSign = topCrop.net >= 0 ? '+' : '-';

    const dealers = ed.equipment?.dealerships || [];
    const localDealers = dealers.filter((d) => reg.dealerMatch.test(d.locations || ''));
    const dealerList = (localDealers.length ? localDealers : dealers).slice(0, 3);

    const sales = ed.livestock?.upcomingSales || [];
    const localSales = sales.filter((s) => {
      const txt = typeof s === 'object' ? `${s.text || ''} ${s.sourceLabel || ''}` : String(s);
      return reg.martMatch.test(txt);
    });
    const topSale = localSales[0] || sales[0];
    const topSaleText = typeof topSale === 'object' ? topSale.text : String(topSale || 'Check livestock calendar');
    const nearestMartName = typeof topSale === 'object' && topSale.sourceLabel ? topSale.sourceLabel : 'SK Marts';

    const edId = ed.meta?.id || 'latest';
    const checks = safeReadStorage(CHECKS_PREFIX + edId, {});
    const customTasks = safeReadStorage(CUSTOM_TASKS_PREFIX + edId, []);
    const allTasks = [...(ed.checklist || []), ...customTasks];
    const doneTasks = allTasks.filter((t) => !!checks[t.id]).length;
    const pctTasks = allTasks.length ? Math.round((doneTasks / allTasks.length) * 100) : 0;

    const topCanola = (ed.crops?.rows || [])[0] || {};
    const topWheat = (ed.crops?.rows || [])[1] || {};
    const quadKey = reg.pdqQuadrant || 'nw';
    const quad = ed.crops?.pdqRegional?.quadrants?.[quadKey] || null;
    const iceJan = ed.crops?.iceFutures?.contracts?.[0] || null;
    const pdqAsOf = ed.crops?.pdqRegional?.asOf || core.issueDate;
    const fedSteer = (ed.livestock?.benchmarks || [])[0] || {};
    const firstDeadline = (ed.deadlines || [])[0] || {};
    const firstGrant = (ed.grants || [])[0] || {};
    const firstEvent = (ed.events || [])[0] || {};
    const ureaLine = (ed.inputBaselines?.fertilizers || [])[0] || {};
    const firstCall = (ed.weeklyCalls || [])[0] || {};

    const marketsCardBody = quad
      ? `
          <li><strong>Canola (${escHtml(quad.label)} PDQ):</strong> $${Number(quad.canolaBu).toFixed(2)}/bu spot ($${Number(quad.canolaTonne).toFixed(0)}/t) · May $${Number(quad.canolaCurve?.may || quad.canolaBu).toFixed(2)}${iceJan ? ` · ICE Jan $${Number(iceJan.cadTonne).toFixed(0)}/t` : ''}</li>
          <li><strong>Wheat &amp; Peas (${escHtml(quad.label)} PDQ):</strong> 1 CWRS $${Number(quad.cwrsBu).toFixed(2)}/bu · ${quad.cwadBu ? `Durum $${Number(quad.cwadBu).toFixed(2)}/bu · ` : ''}Yellow Peas $${Number(quad.peasBu).toFixed(2)}/bu</li>
          <li><strong>Nearest Livestock:</strong> ${escHtml(topSaleText)} (${escHtml(fedSteer.value || 'Canfax active')})</li>
        `
      : `
          <li><strong>Canola:</strong> ${escHtml(topCanola.signal || 'Check Basis')} — ${escHtml(topCanola.bid || '')}</li>
          <li><strong>CWRS Wheat:</strong> ${escHtml(topWheat.signal || '')} — ${escHtml(topWheat.bid || '')}</li>
          <li><strong>Nearest Livestock:</strong> ${escHtml(topSaleText)} (${escHtml(fedSteer.value || 'Canfax active')})</li>
        `;

    kpiEl.innerHTML = `
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Cropland Cash Rent</span>
        <span class="zone-kpi-val">${fmtCad(rz.rentLow)} – ${fmtCad(rz.rentHigh)} / ac</span>
        <span class="zone-kpi-sub">Zone avg ${fmtCad(rz.rentAvg)}/ac · Land ${escHtml(rz.landValue || 'SK Avg')}</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Top 2027 Zone Margin</span>
        <span class="zone-kpi-val" style="color:${topCrop.net >= 0 ? 'var(--success)' : 'var(--warning)'};">${escHtml(topCrop.name)}: ${topCropSign}$${Math.abs(Math.round(topCrop.net))}/ac</span>
        <span class="zone-kpi-sub">Break-even $${escHtml(topCrop.beStr)}/${escHtml(topCrop.unit)} at ${topCrop.yield} ${escHtml(topCrop.unit)}/ac</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">${escHtml(reg.label)} Weather</span>
        <span class="zone-kpi-val" style="font-size:0.92rem;">${escHtml(weatherShort)}</span>
        <span class="zone-kpi-sub">${escHtml(core.weatherAlerts.active ? core.weatherAlerts.badge : reg.towns)}</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Nearby Dealers &amp; Mart</span>
        <span class="zone-kpi-val">${localDealers.length} Local Dealers</span>
        <span class="zone-kpi-sub">Fieldwork ${fmtCad(rz.equipFieldworkLow)}–${fmtCad(rz.equipFieldworkHigh)}/ac · ${escHtml(nearestMartName)}</span>
      </div>
    `;

    gridEl.innerHTML = `
      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Weather &amp; Moisture</span>
          <span class="badge badge-warning">Regional</span>
        </div>
        <h3>${escHtml(matchedWeather.name || reg.label)}</h3>
        <p class="zone-card-body">${escHtml(matchedWeather.range || '')}</p>
        <ul class="zone-card-list">
          <li><strong>Zone Impact:</strong> ${escHtml(matchedWeather.impact || core.weatherAlerts.summary || '')}</li>
          <li><strong>2027 Moisture Carry-In:</strong> ${escHtml(ed.weather?.seasonal?.moistureTitle || 'Check zone moisture Outlook')}</li>
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">${escHtml(reg.zoneTitle)}</span>
          <a href="#weather" class="btn btn-sm btn-primary">Open Weather Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">2027 Soil-Zone Budgets &amp; Inputs</span>
          <span class="badge badge-success">Zone Math</span>
        </div>
        <h3>Best Return: ${escHtml(topCrop.name)}</h3>
        <ul class="zone-card-list">
          <li><strong>#1 Net Margin:</strong> ${topCropSign}$${Math.abs(Math.round(topCrop.net))}/ac (BE $${escHtml(topCrop.beStr)}/${escHtml(topCrop.unit)} at $${topCrop.bid.toFixed(2)})</li>
          ${runnerCrop ? `<li><strong>#2 Zone Crop:</strong> ${escHtml(runnerCrop.name)} (${runnerCrop.net >= 0 ? '+' : '-'}$${Math.abs(Math.round(runnerCrop.net))}/ac · BE $${escHtml(runnerCrop.beStr)})</li>` : ''}
          <li><strong>Fertilizer Baseline:</strong> ${escHtml(ureaLine.nutrient || 'Urea 46-0-0')} at ${escHtml(ureaLine.estCadTonne || `~$${cb.ureaCadTonne || 1032} CAD/t`)} · MAP ~$${Number(cb.mapCadTonne || 1580).toLocaleString()}</li>
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">2027 Simulator Loaded</span>
          <a href="#inputs" class="btn btn-sm btn-primary">Open Inputs Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Markets &amp; Local Auction</span>
          <span class="badge badge-primary">${quad ? `PDQ · ${escHtml(pdqAsOf)}` : 'Verified Bids'}</span>
        </div>
        <h3>Grain Carry &amp; ${escHtml(nearestMartName)}</h3>
        <ul class="zone-card-list">
          ${marketsCardBody}
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">${localSales.length || sales.length} Listed Sales</span>
          <a href="#markets" class="btn btn-sm btn-primary">Open Markets Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Rentals &amp; Dealership Iron</span>
          <span class="badge badge-primary">${localDealers.length} Local Dealers</span>
        </div>
        <h3>Land Rent &amp; Local Dealers</h3>
        <ul class="zone-card-list">
          <li><strong>Cropland Rent:</strong> ${fmtCad(rz.rentLow)}–${fmtCad(rz.rentHigh)}/ac (FCC 2.9% guide ${fmtCad(rz.fccModelRent)}/ac)</li>
          <li><strong>Custom Fieldwork:</strong> ${fmtCad(rz.equipFieldworkLow)}–${fmtCad(rz.equipFieldworkHigh)}/ac${rz.grazing || crownLabel ? ` · Grazing ${escHtml(rz.grazing || crownLabel)}` : ''}</li>
          <li><strong>Nearby Networks:</strong> ${escHtml(dealerList.map((d) => d.name).join(' · ') || 'Full SK Directory')}</li>
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">${escHtml(reg.shortLabel)}</span>
          <a href="#equipment" class="btn btn-sm btn-primary">Open Equipment Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Action &amp; Weekly Brief</span>
          <span class="badge badge-neutral">${doneTasks}/${allTasks.length} Done</span>
        </div>
        <h3>Checklist (${pctTasks}%) &amp; This Week</h3>
        <ul class="zone-card-list">
          <li><strong>Weekly Checklist:</strong> ${doneTasks} of ${allTasks.length} tasks completed (${escHtml(focusText)} filter active)</li>
          <li><strong>Lead Desk Call:</strong> ${escHtml(firstCall.topic || 'Desk Call')} — ${escHtml(firstCall.action || '')} ${escHtml(firstCall.trigger || '')}</li>
          <li><strong>Issue Headline:</strong> ${escHtml(ed.meta?.headline || 'Weekly Briefing')}</li>
        </ul>
        <div class="zone-card-foot">
          <a href="#this-week" class="btn btn-sm">This Week &rarr;</a>
          <a href="#checklist" class="btn btn-sm btn-primary">Open Checklist &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Deadlines, Grants &amp; Shows</span>
          <span class="badge badge-error">${escHtml(firstDeadline.label || 'Upcoming')}</span>
        </div>
        <h3>Compliance &amp; Ag Calendar</h3>
        <ul class="zone-card-list">
          <li><strong>Next Cutoff:</strong> ${escHtml(firstDeadline.program || 'SCIC / Tax Year-End')} (${escHtml(firstDeadline.label || '')})</li>
          <li><strong>Grant Highlight:</strong> ${escHtml(firstGrant.program || 'Sustainable CAP')} — ${escHtml(firstGrant.benefit || '')}</li>
          <li><strong>Next SK Event:</strong> ${escHtml(firstEvent.name || 'Crop Week')} (${escHtml(firstEvent.date || '')} · ${escHtml(firstEvent.location || 'SK')})</li>
        </ul>
        <div class="zone-card-foot">
          <a href="#events" class="btn btn-sm">Events &rarr;</a>
          <a href="#grants" class="btn btn-sm btn-primary">Open Grants &rarr;</a>
        </div>
      </article>
    `;
  }

  function formatColonLead(str) {
    const raw = String(str || '');
    const idx = raw.indexOf(':');
    if (idx > 0 && idx < 40) {
      return `<strong>${escHtml(raw.slice(0, idx + 1))}</strong>${escHtml(raw.slice(idx + 1))}`;
    }
    return escHtml(raw);
  }

  function syncFocusChecklist(focus, ed) {
    const mapped = focus === 'grain' ? 'Grain' : focus === 'cattle' ? 'Livestock' : 'all';
    checklistFilter = mapped;
    document.querySelectorAll('#checklist-filters .pill').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.filter === mapped ? 'true' : 'false');
    });
    if (ed) renderChecklist(ed);
  }

  function renderWeeklyCalls(ed) {
    const wrap = document.getElementById('weekly-calls-wrap');
    const grid = document.getElementById('weekly-calls-grid');
    const badge = document.getElementById('weekly-calls-badge');
    if (!wrap || !grid) return;

    const calls = Array.isArray(ed && ed.weeklyCalls) ? ed.weeklyCalls : [];
    if (!calls.length) {
      wrap.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }

    const core = getCoreMetrics(ed);
    wrap.classList.remove('hidden');
    const focus = profile.focus || 'mixed';
    if (badge) {
      badge.textContent =
        focus === 'grain'
          ? 'Grain & Inputs Priority'
          : focus === 'cattle'
          ? 'Cattle & Forage Priority'
          : 'All Farm Desk Calls';
    }

    const matchesFocus = (c) => {
      const cf = String(c.focus || c.segment || c.audience || c.category || 'mixed').toLowerCase();
      if (focus === 'mixed' || cf === 'all' || cf === 'mixed' || cf === 'both') return true;
      if (focus === 'grain') return cf.includes('grain') || cf.includes('crop') || cf.includes('pulse') || cf.includes('input');
      if (focus === 'cattle') return cf.includes('cattle') || cf.includes('livestock') || cf.includes('forage') || cf.includes('beef');
      return true;
    };

    const ordered =
      focus === 'mixed'
        ? calls.map((c) => ({ c, match: false, dim: false }))
        : [
            ...calls.filter(matchesFocus).map((c) => ({ c, match: true, dim: false })),
            ...calls.filter((c) => !matchesFocus(c)).map((c) => ({ c, match: false, dim: true }))
          ];

    grid.innerHTML = ordered
      .map(({ c, match, dim }) => {
        const cf = String(c.focus || '').toLowerCase();
        const focusBadge =
          cf === 'cattle'
            ? 'Cattle & Forage'
            : cf === 'grain'
            ? 'Grain Market'
            : cf === 'inputs'
            ? 'Inputs & Finance'
            : cf === 'mixed' || cf === 'all'
            ? 'Whole Farm'
            : c.focus || 'This Week';
        const badgeText = c.badge || c.tag || c.focusLabel || c.category || focusBadge;
        const titleText = c.title || c.headline || c.topic || '';
        const callText = c.call || c.action || c.verdict || c.stance || '';
        let triggerText = c.trigger || c.numbers || c.threshold || c.metric || '';
        let whyText = c.why || c.rationale || c.reason || c.detail || c.summary || '';
        if (/^Canola$/i.test(titleText)) {
          triggerText = `ICE Jan $${core.canola.futuresCadTonne.toFixed(2)}/t · PDQ SK $${core.canola.skSpotLowBu.toFixed(2)}–$${core.canola.skSpotHighBu.toFixed(2)}`;
          whyText = String(whyText).replace(/~\d+\.\d+% prime/, `~${core.prime.rate.toFixed(2)}% prime`);
        } else if (/^Weather/i.test(titleText) && core.weatherAlerts.triggerSummary) {
          triggerText = core.weatherAlerts.triggerSummary;
        }
        const srcHtml = renderSourceLink(c.sourceUrl, c.sourceLabel, true);
        return `
          <article class="call-card${match ? ' call-highlight' : ''}${dim ? ' call-dimmed' : ''}">
            <div class="call-top">
              <span class="badge ${toneBadgeClass(c.tone || 'neutral')}">${escHtml(badgeText)}</span>
              ${match ? '<span class="badge badge-primary">Focus Match</span>' : ''}
            </div>
            <h3 class="call-title">${escHtml(titleText)}</h3>
            ${callText ? `<p class="call-verdict">${escHtml(callText)}</p>` : ''}
            ${triggerText ? `<div class="call-trigger">${escHtml(triggerText)}</div>` : ''}
            ${whyText ? `<p class="call-why">${escHtml(whyText)}</p>` : ''}
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
  }

  function renderWeather(ed) {
    const core = getCoreMetrics(ed);
    const w = (ed && ed.weather) || {};
    const titleEl = document.getElementById('weather-alert-title');
    const summaryEl = document.getElementById('weather-alert-summary');
    const badgeEl = document.getElementById('weather-badge');
    const actionsEl = document.getElementById('weather-actions-list');
    const regionsEl = document.getElementById('weather-regions-grid');
    const seasonalEl = document.getElementById('weather-seasonal-grid');
    const alertBox = document.getElementById('weather-alert-box');

    if (titleEl) titleEl.textContent = core.weatherAlerts.headline;
    if (summaryEl) summaryEl.textContent = core.weatherAlerts.summary;
    if (badgeEl) {
      badgeEl.textContent = core.weatherAlerts.badge;
      badgeEl.className = `badge ${toneBadgeClass(core.weatherAlerts.severity)}`;
    }
    if (alertBox) {
      const links = [
        renderSourceLink(core.weatherAlerts.sourceUrl || w.alertUrl, 'Active SK Weather Alerts', true),
        renderSourceLink(w.forecastUrl, 'SK 7-Day Town Forecasts', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(alertBox, 'weather-alert-link-row', links, 'margin-top:2px;');
    }
    if (actionsEl) {
      actionsEl.innerHTML = (w.farmActions || []).map((a) => `<li>${formatColonLead(a)}</li>`).join('');
    }
    if (regionsEl) {
      const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
      const allRegions = w.regions || [];
      let shownRegions = allRegions;
      if (profile.localOnly) {
        const localMatches = allRegions.filter(
          (r) => reg.weatherMatch.test(r.name || '') || reg.weatherMatch.test(r.zoneLabel || '')
        );
        const zoneFallback = allRegions.filter((r) => r.zone === profile.zone);
        shownRegions = localMatches.length ? localMatches : zoneFallback.length ? zoneFallback : allRegions;
      }
      regionsEl.classList.toggle('single-focus', profile.localOnly && shownRegions.length === 1);
      regionsEl.innerHTML = shownRegions
        .map((r) => {
          const isMatch = profile.localOnly || reg.weatherMatch.test(r.name || '') || r.zone === profile.zone;
          const srcHtml = renderSourceLink(r.sourceUrl, r.sourceLabel || 'Forecast', true);
          return `
            <article class="weather-region${isMatch ? ' active-zone' : ''}">
              <div class="call-top">
                <strong style="font-size:14px;">${escHtml(r.name)}</strong>
                <span class="badge ${isMatch ? 'badge-primary' : 'badge-neutral'}">${isMatch ? 'Your Area · ' : ''}${escHtml(r.zoneLabel)}</span>
              </div>
              <div class="weather-range">${escHtml(r.range)}</div>
              <p class="weather-impact">${escHtml(r.impact)}</p>
              ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
            </article>
          `;
        })
        .join('');
    }
    if (seasonalEl) {
      const s = w.seasonal || {};
      const ensoLink = renderSourceLink(s.ensoUrl, s.ensoLabel || 'Env. Canada', true);
      const moistLink = renderSourceLink(s.moistureUrl, s.moistureLabel || 'SK Drought Plan', true);
      seasonalEl.innerHTML = `
        <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
          <div>
            <span class="badge badge-warning" style="margin-bottom:8px;">Winter Pattern</span>
            <h3 style="margin-bottom:6px;">${escHtml(s.ensoTitle || 'Winter Outlook')}</h3>
            <p class="dispatch-body">${escHtml(s.ensoBody || '')}</p>
          </div>
          ${ensoLink ? `<div class="card-foot-link">${ensoLink}</div>` : ''}
        </article>
        <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
          <div>
            <span class="badge badge-success" style="margin-bottom:8px;">Topsoil &amp; Moisture</span>
            <h3 style="margin-bottom:6px;">${escHtml(s.moistureTitle || 'Soil Moisture Carry-In')}</h3>
            <p class="dispatch-body">${escHtml(s.moistureBody || '')}</p>
          </div>
          ${moistLink ? `<div class="card-foot-link">${moistLink}</div>` : ''}
        </article>
      `;
    }
  }

  function renderInputBaselines(ed) {
    const ib = (ed && ed.inputBaselines) || {};
    const noteEl = document.getElementById('input-baselines-note');
    const tbody = document.getElementById('fertilizers-tbody');
    const strip = document.getElementById('per-acre-baselines');

    if (noteEl) {
      noteEl.textContent = ib.note || '';
      const links = [
        renderSourceLink(ib.sourceUrl, 'DTN Retail Fertilizer Trends', true),
        renderSourceLink(ib.skGuideUrl, 'SK Crop Planning Guide', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(noteEl.parentElement, 'input-baselines-links', links, 'margin-top:6px;');
    }
    if (tbody) {
      tbody.innerHTML = (ib.fertilizers || [])
        .map(
          (f) => `
          <tr>
            <td>
              <strong>${escHtml(f.nutrient)}</strong>
              ${renderCredibilityMeta(f)}
            </td>
            <td class="mono">${escHtml(f.usdShortTon)}</td>
            <td class="mono"><strong>${escHtml(f.estCadTonne)}</strong></td>
            <td><span class="badge ${toneBadgeClass(f.tone)}">${escHtml(f.yoy)}</span></td>
            <td>${escHtml(f.expectation)}</td>
          </tr>
        `
        )
        .join('');
    }
    if (strip) {
      strip.innerHTML = (ib.perAcreBaselines || [])
        .map(
          (b) => `
          <div class="baseline-card">
            <span class="baseline-label">${escHtml(b.label)}</span>
            <span class="baseline-val">${escHtml(b.value)}</span>
            <p class="baseline-note">${escHtml(b.note)}</p>
            ${b.sourceUrl ? `<div style="margin-top:auto;padding-top:4px;">${renderSourceLink(b.sourceUrl, b.sourceLabel || 'Source')}</div>` : ''}
          </div>
        `
        )
        .join('');
    }
  }

  function loadSimBaseline(ed, zone, cropId) {
    const cb = (ed && ed.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    const zoneEl = document.getElementById('sim-zone');
    const cropEl = document.getElementById('sim-crop');
    if (!crops.length || !zoneEl || !cropEl) return;

    const targetZone = ['brown', 'dark_brown', 'black'].includes(zone) ? zone : 'dark_brown';
    const crop = crops.find((c) => c.id === cropId) || crops[0];
    const zb = (crop.zones && (crop.zones[targetZone] || crop.zones.dark_brown)) || {};

    zoneEl.value = targetZone;
    cropEl.value = crop.id;

    const yieldLabel = document.getElementById('sim-yield-label');
    const priceLabel = document.getElementById('sim-price-label');
    const yieldInput = document.getElementById('sim-yield');
    const priceInput = document.getElementById('sim-price');

    if (yieldLabel) yieldLabel.textContent = `Target Yield (${crop.unit}/ac)`;
    if (priceLabel) priceLabel.textContent = `Target Price ($/${crop.unit})`;
    if (yieldInput) {
      yieldInput.step = crop.unit === 'lb' ? '25' : '1';
      yieldInput.value = zb.yield ?? 40;
    }
    if (priceInput) {
      priceInput.step = crop.unit === 'lb' ? '0.01' : '0.05';
      priceInput.value = Number(crop.currentBid ?? 10).toFixed(2);
    }

    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v ?? 0;
    };
    setVal('sim-seed', zb.seed);
    setVal('sim-fert', zb.fert);
    setVal('sim-chem', zb.chem);
    setVal('sim-other', zb.otherVar);
    setVal('sim-fixed', zb.fixed);

    updateProfitSim(ed);
  }

  function updateProfitSim(ed) {
    const targetEd = ed || getActiveEdition();
    const cb = (targetEd && targetEd.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    const outEl = document.getElementById('sim-output');
    if (!outEl) return;

    const cropId = document.getElementById('sim-crop')?.value;
    const crop = crops.find((c) => c.id === cropId) || crops[0] || { id: 'canola', name: 'Canola', unit: 'bu', scicBase: 14.06 };
    const unit = crop.unit || 'bu';

    const readNum = (id, fallback = 0) => {
      const n = parseFloat(document.getElementById(id)?.value);
      return Number.isFinite(n) ? n : fallback;
    };

    const acres = Math.max(1, readNum('sim-acres', 640));
    const yieldVal = Math.max(0, readNum('sim-yield', 0));
    const priceVal = Math.max(0, readNum('sim-price', 0));
    const seed = Math.max(0, readNum('sim-seed', 0));
    const fert = Math.max(0, readNum('sim-fert', 0));
    const chem = Math.max(0, readNum('sim-chem', 0));
    const otherVar = Math.max(0, readNum('sim-other', 0));
    const fixed = Math.max(0, readNum('sim-fixed', 0));

    const varCost = seed + fert + chem + otherVar;
    const totalCost = varCost + fixed;
    const grossRev = yieldVal * priceVal;
    const cashMargin = grossRev - varCost;
    const netMargin = grossRev - totalCost;
    const totalFarmNet = netMargin * acres;
    const beTotal = yieldVal > 0 ? totalCost / yieldVal : 0;
    const beVar = yieldVal > 0 ? varCost / yieldVal : 0;

    const fmtUnit = (v, decimals) => `$${v.toFixed(decimals)}/${unit}`;
    const beDecimals = unit === 'lb' ? 3 : 2;
    const signedDollar = (v) => `${v >= 0 ? '+' : '-'}$${Math.abs(Math.round(v)).toLocaleString()}`;

    const scicBase = Number(crop.scicBase) || 0;
    const scicDiff = priceVal - scicBase;
    const scicDiffStr = `${scicDiff >= 0 ? '+' : '-'}$${Math.abs(scicDiff).toFixed(2)}/${unit}`;

    const ureaCad = Number(cb.ureaCadTonne) || 1032;
    const mapCad = Number(cb.mapCadTonne) || 1580;
    const ureaBarter = priceVal > 0 ? `${Math.round(ureaCad / priceVal).toLocaleString()} ${unit}/t` : 'n/a';
    const mapBarter = priceVal > 0 ? `${Math.round(mapCad / priceVal).toLocaleString()} ${unit}/t` : 'n/a';

    const ok = netMargin >= 0;
    const cashOk = cashMargin >= 0;

    outEl.innerHTML = `
      <div class="sim-metrics">
        <div class="sim-kpi">
          <div class="sim-kpi-label">Full Break-Even (${escHtml(crop.name)})</div>
          <div class="sim-kpi-val">${fmtUnit(beTotal, beDecimals)}</div>
          <div class="sim-kpi-sub">Cash var. only: ${fmtUnit(beVar, beDecimals)}</div>
        </div>
        <div class="sim-kpi">
          <div class="sim-kpi-label">Net Margin / Acre</div>
          <div class="sim-kpi-val" style="color:${ok ? 'var(--success)' : 'var(--error)'};">${signedDollar(netMargin)}/ac</div>
          <div class="sim-kpi-sub">Cost $${Math.round(totalCost).toLocaleString()}/ac &middot; Rev $${Math.round(grossRev).toLocaleString()}/ac</div>
        </div>
        <div class="sim-kpi">
          <div class="sim-kpi-label">Total Farm Net (${acres.toLocaleString()} ac)</div>
          <div class="sim-kpi-val" style="color:${ok ? 'var(--success)' : 'var(--error)'};">${signedDollar(totalFarmNet)}</div>
          <div class="sim-kpi-sub">Cash over variable: ${signedDollar(cashMargin)}/ac (${cashOk ? 'covers cash costs' : 'below var. cost'})</div>
        </div>
        <div class="sim-kpi">
          <div class="sim-kpi-label">SCIC 2026 Insured Base</div>
          <div class="sim-kpi-val">${fmtUnit(scicBase, 2)}</div>
          <div class="sim-kpi-sub">Target bid is ${scicDiffStr} vs. SCIC base</div>
        </div>
      </div>
      <div class="sim-barter-box">
        <strong>Fertilizer Barter Cost at $${priceVal.toFixed(2)}/${escHtml(unit)}</strong>
        <div class="calc-row">
          <span>1 metric tonne Urea ($${ureaCad.toLocaleString()} CAD/t)</span>
          <strong class="mono">${ureaBarter}</strong>
        </div>
        <div class="calc-row">
          <span>1 metric tonne MAP ($${mapCad.toLocaleString()} CAD/t)</span>
          <strong class="mono">${mapBarter}</strong>
        </div>
      </div>
      <div>
        <span class="badge ${ok ? 'badge-success' : cashOk ? 'badge-warning' : 'badge-error'}">
          ${ok ? `POSITIVE MARGIN (${signedDollar(netMargin)}/ac after $${Math.round(fixed)}/ac fixed)` : cashOk ? `COVERS VARIABLE ONLY (Short $${Math.abs(Math.round(netMargin))}/ac on full cost)` : `NEGATIVE CASH MARGIN (${signedDollar(cashMargin)}/ac before fixed)`}
        </span>
      </div>
    `;
  }

  function initProfitSimulator(ed, forceZoneSync) {
    const cb = (ed && ed.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    const cropEl = document.getElementById('sim-crop');
    const zoneEl = document.getElementById('sim-zone');
    if (!cropEl || !zoneEl || !crops.length) return;

    const prevCrop = cropEl.value;
    const isNewEdition = cropEl.dataset.editionId !== ed.meta.id;
    if (isNewEdition || !cropEl.options.length) {
      cropEl.innerHTML = crops
        .map((c) => `<option value="${escHtml(c.id)}">${escHtml(c.name)} ($/${escHtml(c.unit)})</option>`)
        .join('');
      cropEl.dataset.editionId = ed.meta.id;
      const chosenCrop = crops.some((c) => c.id === prevCrop) ? prevCrop : 'canola';
      loadSimBaseline(ed, profile.zone, chosenCrop);
    } else if (forceZoneSync) {
      loadSimBaseline(ed, profile.zone, prevCrop || 'canola');
    } else {
      updateProfitSim(ed);
    }
  }

  function renderLivestockSales(ed) {
    if (!els.upcomingSalesList) return;
    const liv = (ed && ed.livestock) || {};
    const sales = liv.upcomingSales || [];
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;

    let shown = sales;
    if (profile.localOnly) {
      const matched = sales.filter((s) => {
        const txt = typeof s === 'object' ? `${s.text || ''} ${s.sourceLabel || ''}` : String(s);
        return reg.martMatch.test(txt);
      });
      if (matched.length) {
        shown = matched;
      }
    }

    els.upcomingSalesList.innerHTML = shown
      .map((s) => {
        if (s && typeof s === 'object') {
          const isLocal = reg.martMatch.test(`${s.text || ''} ${s.sourceLabel || ''}`);
          const tag = isLocal ? ' <span class="badge badge-primary">Nearest Mart</span>' : '';
          return `<li>${escHtml(s.text)}${tag} ${renderSourceLink(s.sourceUrl, s.sourceLabel || 'Mart')}</li>`;
        }
        return `<li>${escHtml(s)}</li>`;
      })
      .join('');
  }

  function applyProfile(ed, options = {}) {
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    profile.region = reg.id;
    profile.zone = reg.zone;
    safeWriteStorage(PROFILE_KEY, profile);

    document.querySelectorAll('#profile-focus-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.focus === profile.focus ? 'true' : 'false');
    });
    document.querySelectorAll('#profile-region-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.region === reg.id ? 'true' : 'false');
    });
    document.querySelectorAll('#profile-scope-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.scope === (profile.localOnly ? 'local' : 'all') ? 'true' : 'false');
    });

    syncRealSkMap();

    const weatherBtn = document.getElementById('weather-scope-btn');
    if (weatherBtn) {
      weatherBtn.textContent = profile.localOnly ? 'Show All 4 SK Regions' : 'My Farm Area Only';
      weatherBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }
    const rentalBtn = document.getElementById('rental-scope-btn');
    if (rentalBtn) {
      rentalBtn.textContent = profile.localOnly ? 'Show All 3 SK Zones' : 'My Farm Area Only';
      rentalBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }
    const dealerBtn = document.getElementById('dealer-scope-btn');
    if (dealerBtn) {
      dealerBtn.textContent = profile.localOnly ? 'Show All 9 SK Dealers' : 'My Farm Area Only';
      dealerBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }

    const summaryEl = document.getElementById('profile-summary');
    if (summaryEl) {
      summaryEl.textContent = `Customized for ${focusLabel(profile.focus)} · ${reg.label} (${reg.zoneTitle} · ${reg.towns}) · ${
        profile.localOnly ? 'Local View' : 'All Saskatchewan'
      }`;
    }

    const compactTextEl = document.getElementById('farm-compact-text');
    if (compactTextEl) {
      compactTextEl.textContent = `${reg.label} · ${reg.zoneTitle} (${reg.towns}) · ${focusLabel(profile.focus)} · ${
        profile.localOnly ? 'Local View' : 'All SK'
      }`;
    }
    const compactScopeBtn = document.getElementById('farm-compact-scope-btn');
    if (compactScopeBtn) {
      compactScopeBtn.textContent = profile.localOnly ? 'Show All SK' : 'My Farm Area Only';
      compactScopeBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }

    if (options.syncChecklist) {
      syncFocusChecklist(profile.focus, ed);
    }
    renderWeeklyCalls(ed);
    renderWeather(ed);
    renderCropsTable(ed);
    renderLivestockSales(ed);
    renderRentalZones(ed);
    renderEquipmentRentals(ed);
    renderEquipmentPrices(ed);
    renderDealershipPrices(ed);
    renderDeadlinesAndGrants(ed);
    if (options.syncSimulator) {
      initProfitSimulator(ed, true);
      const rentZoneEl = document.getElementById('checker-rent-zone');
      if (rentZoneEl) {
        rentZoneEl.value = profile.zone;
        updateEquipChecker(ed);
      }
      syncCalculatorDefaults(ed, false);
    }
    renderMarketsBenchmarks(ed);
    renderZoneSummary(ed);
  }

  function fmtCad(n) {
    const v = Number(n);
    return Number.isFinite(v) ? `$${Math.round(v).toLocaleString()}` : 'n/a';
  }

  function renderRangeBar(low, avg, high) {
    const l = Number(low) || 0;
    const a = Number(avg) || 0;
    const h = Number(high) || l + 1;
    const span = Math.max(1, h - l);
    const pct = Math.max(4, Math.min(96, Math.round(((a - l) / span) * 100)));
    return `
      <div class="range-bar-wrap">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
          <strong class="mono">${fmtCad(a)}</strong>
          <span class="price-sub" style="margin-top:0;">${pct}% up spread</span>
        </div>
        <div class="range-track" title="SK Low ${fmtCad(l)} · SK Avg ${fmtCad(a)} · SK High ${fmtCad(h)}">
          <div class="range-fill" style="width:${pct}%;"></div>
          <span class="range-marker" style="left:${pct}%;"></span>
        </div>
      </div>
    `;
  }

  function renderRentalZones(ed) {
    const rr = (ed && ed.rentalRates) || {};
    const noteEl = document.getElementById('rental-zones-note');
    const gridEl = document.getElementById('rental-zones-grid');
    const crownEl = document.getElementById('crown-grazing-badge');
    if (noteEl) {
      noteEl.textContent = rr.note || '';
      const links = [
        renderSourceLink(rr.extracreUrl, 'ExtrAcre SK Rent', true),
        renderSourceLink(rr.fccUrl, 'FCC Rental Report', true),
        renderSourceLink(rr.skGuideUrl, 'SK 2026–27 Rental Guide', true),
        renderSourceLink(rr.crownUrl, 'Crown Grazing Info', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(noteEl.parentElement, 'rental-zones-links', links, 'margin-top:6px;');
    }
    if (crownEl && rr.crownGrazing) crownEl.textContent = `Crown Grazing: ${rr.crownGrazing}`;
    if (!gridEl) return;

    const allZones = rr.zones || [];
    const shownZones = profile.localOnly ? allZones.filter((z) => z.zone === profile.zone) : allZones;
    const finalZones = shownZones.length ? shownZones : allZones;
    gridEl.classList.toggle('single-focus', profile.localOnly && finalZones.length === 1);

    gridEl.innerHTML = finalZones
      .map((z) => {
        const isMatch = z.zone === profile.zone;
        const srcHtml = [
          renderSourceLink(z.sourceUrl, z.sourceLabel || 'ExtrAcre & FCC', true),
          renderSourceLink(rr.fccUrl, 'FCC Ratio', false)
        ]
          .filter(Boolean)
          .join('');
        return `
          <article class="rental-zone-card${isMatch ? ' active-zone' : ''}">
            <div class="call-top">
              <div>
                <strong style="font-size:14.5px;">${escHtml(z.zoneLabel)}</strong>
                <div style="font-size:12px;color:var(--muted);">${escHtml(z.regions)}</div>
              </div>
              ${isMatch ? '<span class="badge badge-primary">Your Zone</span>' : ''}
            </div>
            <div>
              <div class="baseline-label" style="margin-bottom:4px;">Cropland Cash Rent ($ / Cultivated Acre)</div>
              <div class="rent-trio">
                <div class="rent-stat">
                  <span class="rent-stat-label">SK Low</span>
                  <span class="rent-stat-val">${fmtCad(z.rentLow)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">Avg</span>
                  <span class="rent-stat-val accent">${fmtCad(z.rentAvg)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">High</span>
                  <span class="rent-stat-val">${fmtCad(z.rentHigh)}</span>
                </div>
              </div>
              <div class="price-sub" style="margin-top:5px;">FCC 2.9% model rent: ${fmtCad(z.fccModelRent)}/ac · Land ${escHtml(z.landValue)}</div>
            </div>
            <div>
              <div class="baseline-label" style="margin-bottom:4px;">Full Custom Fieldwork Band ($ / Acre)</div>
              <div class="rent-trio">
                <div class="rent-stat">
                  <span class="rent-stat-label">Low</span>
                  <span class="rent-stat-val">${fmtCad(z.equipFieldworkLow)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">Guide Mid</span>
                  <span class="rent-stat-val accent">${fmtCad(z.equipFieldworkAvg)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">High</span>
                  <span class="rent-stat-val">${fmtCad(z.equipFieldworkHigh)}</span>
                </div>
              </div>
              <p class="weather-impact" style="margin-top:6px;">${escHtml(z.equipNote)}</p>
            </div>
            <div class="kv-row" style="font-size:12px;padding-bottom:0;border-bottom:none;">
              <span>Pasture / Grazing</span>
              <strong class="mono">${escHtml(z.grazing)}</strong>
            </div>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
  }

  function renderEquipmentRentals(ed) {
    const rr = (ed && ed.rentalRates) || {};
    const tbody = document.getElementById('equipment-rentals-tbody');
    if (!tbody) return;
    document.querySelectorAll('th[data-zone-col]').forEach((th) => {
      th.classList.toggle('your-zone-col', th.dataset.zoneCol === profile.zone);
    });
    tbody.innerHTML = (rr.machineryRentals || [])
      .map(
        (m) => `
        <tr>
          <td>
            <strong>${escHtml(m.operation)}</strong>
            ${m.sourceUrl ? `<div style="margin-top:3px;">${renderSourceLink(m.sourceUrl, m.sourceLabel || 'SK Rental Guide')}</div>` : ''}
          </td>
          <td class="mono${profile.zone === 'brown' ? ' your-zone-col' : ''}">${escHtml(m.brownLow)}</td>
          <td class="mono${profile.zone === 'dark_brown' ? ' your-zone-col' : ''}"><strong>${escHtml(m.darkBrownMid)}</strong></td>
          <td class="mono${profile.zone === 'black' ? ' your-zone-col' : ''}">${escHtml(m.blackHigh)}</td>
          <td class="mono" style="white-space:nowrap;">${escHtml(m.hourly)}</td>
          <td>${escHtml(m.note)}</td>
        </tr>
      `
      )
      .join('');
  }

  function renderEquipmentPrices(ed) {
    const eq = (ed && ed.equipment) || {};
    const tbody = document.getElementById('equipment-prices-tbody');
    if (!tbody) return;
    let rows = (eq.rows || []).filter((r) => equipFilter === 'all' || r.category === equipFilter);
    const focus = profile.focus || 'mixed';
    const isEqFocusMatch = (r) => {
      if (focus === 'cattle') return r.category === 'Hay & Cattle';
      if (focus === 'grain') return r.category === 'Harvest' || r.category === 'Seeding & Spray' || r.category === 'Tractors';
      return false;
    };
    if (equipFilter === 'all' && focus !== 'mixed') {
      rows = [...rows.filter(isEqFocusMatch), ...rows.filter((r) => !isEqFocusMatch(r))];
    }
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="section-sub">No machinery price classes available.</td></tr>';
      return;
    }
    tbody.innerHTML = rows
      .map((r) => {
        const matched = focus !== 'mixed' && isEqFocusMatch(r);
        return `
        <tr class="${matched ? 'focus-match-row' : ''}">
          <td>
            <strong>${escHtml(r.name)}</strong>${matched ? ' <span class="badge badge-primary" style="font-size:10px;padding:1px 6px;">Focus Match</span>' : ''}
            <span class="price-sub">${escHtml(r.models)}</span>
          </td>
          <td class="mono" style="white-space:nowrap;">
            <strong>${fmtCad(r.low)}</strong>
            <span class="price-sub">${escHtml(r.lowNote)}</span>
          </td>
          <td>${renderRangeBar(r.low, r.avg, r.high)}</td>
          <td class="mono" style="white-space:nowrap;">
            <strong>${fmtCad(r.high)}</strong>
            <span class="price-sub">${escHtml(r.highNote)}</span>
          </td>
          <td>
            <span class="badge ${toneBadgeClass(r.tone)}" style="margin-bottom:4px;">${escHtml(r.trend)}</span>
            <div>${escHtml(r.advice)}</div>
            ${r.sourceUrl ? `<div style="margin-top:4px;">${renderSourceLink(r.sourceUrl, r.sourceLabel || 'Live SK Listings')}</div>` : ''}
          </td>
        </tr>
      `;
      })
      .join('');
  }

  function renderDealershipPrices(ed) {
    const eq = (ed && ed.equipment) || {};
    const dealers = Array.isArray(eq.dealerships) ? eq.dealerships : [];
    const tbody = document.getElementById('dealership-prices-tbody');
    const regBadge = document.getElementById('dealer-region-badge');
    if (!tbody) return;

    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const q = dealerSearchQuery.trim().toLowerCase();
    const applyLocalScope = profile.localOnly && !q;

    let filtered = dealers.filter((d) => {
      const brandMatch = dealerBrandFilter === 'all' || d.brandGroup === dealerBrandFilter;
      if (!brandMatch) return false;
      if (applyLocalScope && !reg.dealerMatch.test(d.locations || '')) {
        return false;
      }
      if (!q) return true;
      const haystack = `${d.name} ${d.brands} ${d.locations} ${d.combinesNote} ${d.tractorsNote} ${d.otherNote}`.toLowerCase();
      return haystack.includes(q);
    });

    if (regBadge) {
      regBadge.textContent = applyLocalScope
        ? `${filtered.length} dealer${filtered.length === 1 ? '' : 's'} in ${reg.label}`
        : `All ${dealers.length} SK dealer networks`;
    }

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="section-sub">No Saskatchewan dealerships match this filter/search. Clear search, switch brand filter, or click Show All 9 SK Dealers.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (d) => `
        <tr>
          <td>
            <strong>${escHtml(d.name)}</strong>
            <div style="margin-top:3px;"><span class="badge badge-neutral">${escHtml(d.brands)}</span></div>
            <span class="price-sub">${escHtml(d.locations)}</span>
          </td>
          <td>
            <strong class="mono">${escHtml(d.combinesRange)}</strong>
            <span class="price-sub">${escHtml(d.combinesNote)}</span>
          </td>
          <td>
            <strong class="mono">${escHtml(d.tractorsRange)}</strong>
            <span class="price-sub">${escHtml(d.tractorsNote)}</span>
          </td>
          <td>${escHtml(d.otherNote)}</td>
          <td>
            <div class="dealer-links">
              ${renderSourceLink(d.websiteUrl, 'Dealer Site', true)}
              ${renderSourceLink(d.listingsUrl, 'SK Inventory', true)}
            </div>
          </td>
        </tr>
      `
      )
      .join('');
  }

  function updateEquipChecker(ed) {
    const targetEd = ed || getActiveEdition();
    const outEl = document.getElementById('checker-output');
    if (!outEl || !targetEd) return;

    if (checkerMode === 'rent') {
      const rr = targetEd.rentalRates || {};
      const zones = rr.zones || [];
      const zId = document.getElementById('checker-rent-zone')?.value || profile.zone;
      const z = zones.find((x) => x.zone === zId) || zones[0];
      if (!z) return;
      const asked = Math.max(0, parseFloat(document.getElementById('checker-rent-quote')?.value) || 0);
      const diff = asked - z.rentAvg;
      const pct = z.rentAvg > 0 ? (diff / z.rentAvg) * 100 : 0;
      const sign = diff >= 0 ? '+' : '-';

      let badgeCls = 'badge-success';
      let verdict = `BELOW ${z.zoneLabel.toUpperCase()} AVG (${fmtCad(z.rentAvg)}/ac)`;
      if (asked > z.rentHigh) {
        badgeCls = 'badge-error';
        verdict = `ABOVE SK HIGH FOR ZONE (${fmtCad(z.rentHigh)}/ac)`;
      } else if (asked > z.rentAvg) {
        badgeCls = 'badge-warning';
        verdict = `ABOVE ZONE BENCHMARK AVG (${fmtCad(z.rentAvg)}/ac)`;
      } else if (asked < z.rentLow) {
        badgeCls = 'badge-success';
        verdict = `BELOW TYPICAL ZONE LOW (${fmtCad(z.rentLow)}/ac)`;
      }

      const srcPill = renderSourceLink(z.sourceUrl || rr.extracreUrl, 'Verify ExtrAcre & FCC Rent', true);
      outEl.innerHTML = `
        <div class="calc-row"><span>Zone Cash Rent Range (Low / Avg / High)</span><strong class="mono">${fmtCad(z.rentLow)} / ${fmtCad(z.rentAvg)} / ${fmtCad(z.rentHigh)} / ac</strong></div>
        <div class="calc-row"><span>FCC 2.9% Land-Value Guide</span><strong class="mono">${fmtCad(z.fccModelRent)} / ac</strong></div>
        <div class="calc-row calc-total">
          <span>Your Ask vs. Zone Avg</span>
          <strong class="mono" style="color:${diff <= 0 ? 'var(--success)' : 'var(--warning)'};">${sign}${fmtCad(Math.abs(diff))}/ac (${diff >= 0 ? '+' : ''}${pct.toFixed(1)}%)</strong>
        </div>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
          <span class="badge ${badgeCls}">${escHtml(verdict)}</span>
          ${srcPill}
        </div>
      `;
      return;
    }

    const eq = targetEd.equipment || {};
    const rows = eq.rows || [];
    const clsId = document.getElementById('checker-equip-class')?.value;
    const item = rows.find((r) => r.id === clsId) || rows[0];
    if (!item) return;

    const quote = Math.max(0, parseFloat(document.getElementById('checker-equip-quote')?.value) || 0);
    const diff = quote - item.avg;
    const pct = item.avg > 0 ? (diff / item.avg) * 100 : 0;
    const sign = diff >= 0 ? '+' : '-';

    let badgeCls = 'badge-success';
    let verdict = `BELOW SK AVG (${fmtCad(item.avg)}) — Competitive Deal`;
    if (quote > item.high) {
      badgeCls = 'badge-error';
      verdict = `ABOVE SK HIGH (${fmtCad(item.high)})`;
    } else if (quote > item.avg) {
      badgeCls = 'badge-warning';
      verdict = `ABOVE SK AVG (${fmtCad(item.avg)}) — Upper-Tier / Low Hours`;
    } else if (quote < item.low) {
      badgeCls = 'badge-success';
      verdict = `BELOW SK LISTED LOW (${fmtCad(item.low)}) — Inspect Hours/Wear`;
    }

    const srcPill = renderSourceLink(item.sourceUrl || eq.agdealerUrl, `Browse ${item.name} in SK`, true);
    outEl.innerHTML = `
      <div class="calc-row"><span>SK Listed Spread (Low / Avg / High)</span><strong class="mono">${fmtCad(item.low)} / ${fmtCad(item.avg)} / ${fmtCad(item.high)}</strong></div>
      <div class="calc-row calc-total">
        <span>Your Quote vs. SK Province Avg</span>
        <strong class="mono" style="color:${diff <= 0 ? 'var(--success)' : 'var(--warning)'};">${sign}${fmtCad(Math.abs(diff))} (${diff >= 0 ? '+' : ''}${pct.toFixed(1)}%)</strong>
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
        <span class="badge ${badgeCls}">${escHtml(verdict)}</span>
        ${srcPill}
      </div>
    `;
  }

  function initEquipChecker(ed) {
    const eq = (ed && ed.equipment) || {};
    const rows = eq.rows || [];
    const clsEl = document.getElementById('checker-equip-class');
    const quoteEl = document.getElementById('checker-equip-quote');
    const rentZoneEl = document.getElementById('checker-rent-zone');
    const rentQuoteEl = document.getElementById('checker-rent-quote');
    if (clsEl && rows.length && clsEl.dataset.editionId !== ed.meta.id) {
      const prev = clsEl.value;
      clsEl.innerHTML = rows.map((r) => `<option value="${escHtml(r.id)}">${escHtml(r.name)}</option>`).join('');
      clsEl.dataset.editionId = ed.meta.id;
      clsEl.value = rows.some((r) => r.id === prev) ? prev : (rows.some((r) => r.id === 'combines') ? 'combines' : rows[0].id);
      if (quoteEl) {
        const sel = rows.find((r) => r.id === clsEl.value);
        if (sel) quoteEl.value = Math.round(sel.avg * 0.85);
      }
    }
    if (rentZoneEl && rentZoneEl.dataset.editionId !== ed.meta.id) {
      rentZoneEl.dataset.editionId = ed.meta.id;
      rentZoneEl.value = profile.zone || 'dark_brown';
      const zones = (ed.rentalRates && ed.rentalRates.zones) || [];
      const zb = zones.find((z) => z.zone === rentZoneEl.value);
      if (zb && rentQuoteEl) rentQuoteEl.value = zb.rentAvg;
    }
    updateEquipChecker(ed);
  }

  function renderEquipmentSection(ed) {
    const eq = (ed && ed.equipment) || {};
    const pulseEl = document.getElementById('equip-pulse-grid');
    const noteEl = document.getElementById('equipment-note');
    const auctionsEl = document.getElementById('equipment-auctions-list');

    if (pulseEl) {
      pulseEl.innerHTML = (eq.pulseCards || [])
        .map((c) => {
          const srcHtml = renderSourceLink(c.sourceUrl, c.sourceLabel, true);
          return `
            <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <h3>${escHtml(c.title)}</h3>
                  <span class="badge ${toneBadgeClass(c.tone)}">${escHtml(c.badge)}</span>
                </div>
                <p class="dispatch-body" style="margin-bottom:8px;">${escHtml(c.body)}</p>
                <p style="font-size:13px;font-weight:600;margin:0;">${escHtml(c.advice)}</p>
              </div>
              ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
            </article>
          `;
        })
        .join('');
    }
    if (noteEl) {
      noteEl.textContent = eq.note || '';
      const links = [
        renderSourceLink(eq.agdealerUrl, 'AgDealer SK Inventory', true),
        renderSourceLink(eq.fccUrl, 'FCC Reports', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(noteEl.parentElement, 'equipment-note-links', links, 'margin-top:6px;');
    }
    if (auctionsEl) {
      auctionsEl.innerHTML = (eq.auctions || [])
        .map((a) => {
          if (a && typeof a === 'object') {
            return `<li>${escHtml(a.text)} ${renderSourceLink(a.sourceUrl, a.sourceLabel || 'Auction')}</li>`;
          }
          return `<li>${escHtml(a)}</li>`;
        })
        .join('');
    }

    renderRentalZones(ed);
    renderEquipmentRentals(ed);
    renderEquipmentPrices(ed);
    renderDealershipPrices(ed);
    initEquipChecker(ed);
  }

  function renderMainWebsites(ed) {
    if (!els.mainWebsitesGrid) return;
    const cats = (ed && ed.mainWebsites) || [];
    els.mainWebsitesGrid.innerHTML = cats
      .map(
        (cat) => `
        <article class="website-cat-card">
          <div class="call-top">
            <h3>${escHtml(cat.category)}</h3>
            <span class="badge ${toneBadgeClass(cat.tone || 'neutral')}">${escHtml(cat.badge || 'Links')}</span>
          </div>
          <div class="website-link-list">
            ${(cat.links || [])
              .map((lnk) => {
                if (!isSafeUrl(lnk.url)) return '';
                return `
                  <a class="website-link-row" href="${escHtml(lnk.url)}" target="_blank" rel="noopener noreferrer">
                    <span class="website-link-title">
                      <span>${escHtml(lnk.name)}</span>
                      <span aria-hidden="true">&#8599;</span>
                    </span>
                    <span class="website-link-desc">${escHtml(lnk.desc)}</span>
                  </a>
                `;
              })
              .join('')}
          </div>
        </article>
      `
      )
      .join('');
  }

  function syncCalculatorDefaults(ed, forceReset = false) {
    const core = getCoreMetrics(ed);
    const primeVal = core.prime.rate;
    const locVal = core.prime.locRate;
    const spreadVal = core.prime.locSpread;

    const carrySubEl = document.getElementById('carry-calc-sub');
    if (carrySubEl) {
      carrySubEl.textContent = `Test whether deferred delivery beats selling spot against current ~${primeVal.toFixed(2)}% prime interest (BoC ${core.bocPolicy.rate.toFixed(2)}%).`;
    }
    if (els.carryRate && (forceReset || els.carryRate.dataset.userEdited !== 'true')) {
      els.carryRate.value = primeVal.toFixed(2);
    }

    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const quad = ed?.crops?.pdqRegional?.quadrants?.[reg.pdqQuadrant || 'nw'] || null;
    const firstPreset = (ed?.crops?.carryPresets || [])[0] || {};
    const defaultSpot = quad?.canolaCurve?.spot ?? firstPreset.spot ?? core.canola.skSpotMidBu;
    const defaultDef = quad?.canolaCurve?.may ?? firstPreset.deferred ?? Number((defaultSpot + 0.50).toFixed(2));
    const defaultMonths = firstPreset.months ?? 5;

    if (els.carrySpot && (forceReset || els.carrySpot.dataset.userEdited !== 'true')) {
      els.carrySpot.value = Number(defaultSpot).toFixed(2);
    }
    if (els.carryDef && (forceReset || els.carryDef.dataset.userEdited !== 'true')) {
      els.carryDef.value = Number(defaultDef).toFixed(2);
    }
    if (els.carryMonths && (forceReset || els.carryMonths.dataset.userEdited !== 'true')) {
      els.carryMonths.value = String(defaultMonths);
    }

    const prepLabelEl = document.getElementById('prep-rate-label');
    if (prepLabelEl) {
      prepLabelEl.textContent = `Financing Rate (%) — Prime ~${primeVal.toFixed(2)}%`;
    }
    const prepPresetEl = document.getElementById('prep-loc-preset');
    if (prepPresetEl) {
      prepPresetEl.dataset.rate = locVal.toFixed(2);
      prepPresetEl.textContent = `LOC (Prime+${spreadVal.toFixed(2)}% = ${locVal.toFixed(2)}%)`;
    }
    if (els.prepRate && (forceReset || els.prepRate.dataset.userEdited !== 'true')) {
      els.prepRate.value = locVal.toFixed(2);
    }

    updateCarryCalc();
    updatePrepayCalc();
  }

  function renderCropsTable(ed) {
    if (!els.cropsTbody) return;
    const crops = (ed && ed.crops) || {};
    const rows = Array.isArray(crops.rows) ? crops.rows : [];
    const focus = profile.focus || 'mixed';
    const isCattleCrop = (r) => /barley|feed|oats/i.test(r.crop || '');
    const ordered =
      focus === 'cattle'
        ? [...rows.filter(isCattleCrop), ...rows.filter((r) => !isCattleCrop(r))]
        : rows;

    els.cropsTbody.innerHTML = ordered
      .map((r) => {
        const matched = focus === 'cattle' && isCattleCrop(r);
        return `
        <tr class="${matched ? 'focus-match-row' : ''}">
          <td><strong>${escHtml(r.crop)}</strong>${matched ? ' <span class="badge badge-warning" style="font-size:10px;padding:1px 6px;">Feed Match</span>' : ''}</td>
          <td class="mono">
            <div>${escHtml(r.bid)}</div>
            ${renderCredibilityMeta(r)}
          </td>
          <td>
            <div>${escHtml(r.basisNote)}</div>
            ${r.officialRef ? `<div class="official-ref-line"><strong>Official ref:</strong> ${escHtml(r.officialRef)}</div>` : ''}
          </td>
          <td>
            <span class="badge ${toneBadgeClass(r.tone)}" style="margin-bottom:4px;">${escHtml(r.signal)}</span>
            <div>${escHtml(r.advice)}</div>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  function renderDeadlinesAndGrants(ed) {
    const core = getCoreMetrics(ed);
    const focus = profile.focus || 'mixed';
    const baseIso = core.issueDate || ed?.meta?.id || '2026-12-10';
    const refBase = new Date(`${baseIso}T00:00:00`);
    const now = new Date();
    const refDate = now > refBase ? now : refBase;

    const isDeadlineFocusMatch = (d) => {
      const txt = `${d.program || ''} ${d.action || ''}`;
      if (focus === 'cattle') return /LPI|Cattle|Livestock|Forage|FRWIP|RALP|Animal/i.test(txt);
      if (focus === 'grain') return /SCIC Crop|Crops|BrettYoung|Bayer|BASF|Corteva|SWEAP|4R|Seed/i.test(txt);
      return false;
    };

    if (els.deadlinesTbody) {
      els.deadlinesTbody.innerHTML = (ed.deadlines || [])
        .map((d) => {
          const target = new Date(`${d.date}T00:00:00`);
          const diff = Math.ceil((target - refDate) / (1000 * 60 * 60 * 24));
          const badgeCls = diff <= 30 ? 'badge-error' : diff <= 90 ? 'badge-warning' : 'badge-neutral';
          const diffLabel = diff < 0 ? 'Passed' : `${diff} days`;
          const matched = focus !== 'mixed' && isDeadlineFocusMatch(d);
          return `
          <tr class="${matched ? 'focus-match-row' : ''}">
            <td class="mono" style="white-space:nowrap;">${escHtml(d.label)}</td>
            <td style="white-space:nowrap;"><span class="badge ${badgeCls}">${diffLabel}</span></td>
            <td>
              <strong>${escHtml(d.program)}</strong>${matched ? ' <span class="badge badge-primary" style="font-size:10px;padding:1px 6px;">Focus Match</span>' : ''}
              ${d.sourceUrl ? `<div style="margin-top:3px;">${renderSourceLink(d.sourceUrl, d.sourceLabel || 'Program Portal')}</div>` : ''}
            </td>
            <td>${escHtml(d.action)}</td>
          </tr>
        `;
        })
        .join('');
    }

    const isGrantFocusMatch = (g) => {
      const txt = `${g.program || ''} ${g.benefit || ''} ${g.rules || ''}`;
      if (focus === 'cattle') return /FRWIP|RALP|Animal|Livestock|Water|LPI/i.test(txt);
      if (focus === 'grain') return /SWEAP|OFCAF|4R|AgriInvest|APP|SCIC/i.test(txt);
      return false;
    };

    if (els.grantsTbody) {
      els.grantsTbody.innerHTML = (ed.grants || [])
        .map((g) => {
          const matched = focus !== 'mixed' && isGrantFocusMatch(g);
          return `
          <tr class="${matched ? 'focus-match-row' : ''}">
            <td>
              <strong>${escHtml(g.program)}</strong>${matched ? ' <span class="badge badge-primary" style="font-size:10px;padding:1px 6px;">Focus Match</span>' : ''}
              ${g.sourceUrl ? `<div style="margin-top:4px;">${renderSourceLink(g.sourceUrl, g.sourceLabel || 'Apply / Rules')}</div>` : ''}
            </td>
            <td><span class="badge ${toneBadgeClass(g.tone)}">${escHtml(g.status)}</span></td>
            <td>${escHtml(g.benefit)}</td>
            <td>${escHtml(g.rules)}</td>
          </tr>
        `;
        })
        .join('');
    }
  }

  function renderStructuredIssue(ed) {
    els.topFiveWrap.classList.remove('hidden');
    els.structuredBody.classList.remove('hidden');

    // Reset calculator manual-edit guards when switching editions
    ['carry-spot', 'carry-def', 'carry-months', 'carry-rate', 'prep-rate'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) delete el.dataset.userEdited;
    });

    renderInputBaselines(ed);
    initProfitSimulator(ed, false);
    renderEquipmentSection(ed);

    // Top 5
    els.topFiveGrid.innerHTML = (ed.topFive || [])
      .map((d) => {
        const srcHtml = renderSourceLink(d.sourceUrl, d.sourceLabel, true);
        return `
          <article class="dispatch-item">
            <div class="dispatch-top">
              <span class="dispatch-num">${escHtml(d.num)}</span>
              <span class="dispatch-tag">${escHtml(d.tag)}</span>
            </div>
            <h3 class="dispatch-title">${escHtml(d.title)}</h3>
            <p class="dispatch-body">${escHtml(d.summary)}</p>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');

    // Checklist
    renderChecklist(ed);

    // Crops
    const crops = ed.crops || {};
    els.statcanNote.textContent = crops.statcanNote || '';
    if (els.statcanNote) {
      const cropHeaderLinks = [
        renderSourceLink(crops.iceUrl || 'https://www.ice.com/products/251/Canola-Futures/data', 'ICE Canola Futures', true),
        renderSourceLink('https://www.pdqinfo.ca/', 'PDQinfo Cash Index', true),
        renderSourceLink(crops.aafcUrl || 'https://agriculture.canada.ca/en/sector/crops/reports-statistics/canada-outlook-principal-field-crops-2026-11-19', 'AAFC Field Crop Outlook', true),
        renderSourceLink(crops.statcanUrl, 'StatCan Table 32-10-0077', true),
        renderSourceLink('https://www.rayglen.com/rayglen-market-comments-december-9-2026/', 'Rayglen Pulses', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(els.statcanNote.parentElement, 'statcan-note-links', cropHeaderLinks, 'margin-top:6px;');
    }

    renderCropsTable(ed);
    els.grainPlaybook.innerHTML = (crops.playbook || []).map((p) => `<li>${escHtml(p)}</li>`).join('');

    els.carryPresets.innerHTML = '';
    (crops.carryPresets || []).forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill';
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        els.carrySpot.value = Number(p.spot).toFixed(2);
        els.carryDef.value = Number(p.deferred).toFixed(2);
        els.carryMonths.value = p.months;
        els.carrySpot.dataset.userEdited = 'true';
        els.carryDef.dataset.userEdited = 'true';
        els.carryMonths.dataset.userEdited = 'true';
        updateCarryCalc();
      });
      els.carryPresets.appendChild(btn);
    });

    // Livestock
    const liv = ed.livestock || {};
    els.livestockSummaryDate.textContent = liv.summaryDate || '';
    if (els.livestockSummaryDate) {
      const livLinks = [
        renderSourceLink(liv.slsUrl, 'SLS Market Report', true),
        renderSourceLink(liv.canfaxUrl, 'Canfax Weekly Report', true),
        renderSourceLink('https://www.hls.ca/Yorkton/Yorkton.html', 'Heartland Yorkton', true),
        renderSourceLink('https://www.hls.ca/SwiftCurrent/SwiftCurrent.html', 'Heartland Swift Current', true),
        renderSourceLink(liv.lpiUrl || 'https://www.scic.ca/livestock-price-insurance', 'SCIC LPI Connect', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(els.livestockSummaryDate.parentElement, 'livestock-source-links', livLinks, 'margin-top:6px;');
    }
    els.slsWeightsTbody.innerHTML = (liv.slsWeights || [])
      .map(
        (w) => `
        <tr>
          <td><strong>${escHtml(w.weight)}</strong></td>
          <td class="mono">${escHtml(w.steers)}</td>
          <td class="mono">${escHtml(w.heifers)}</td>
        </tr>
      `
      )
      .join('');
    els.livestockBenchmarks.innerHTML = (liv.benchmarks || [])
      .map(
        (b) => `
        <div class="kv-row">
          <div>
            <div>${escHtml(b.label)}</div>
            ${renderCredibilityMeta(b)}
          </div>
          <strong class="mono" style="text-align:right;">${escHtml(b.value)}</strong>
        </div>
      `
      )
      .join('');
    renderLivestockSales(ed);
    if (liv.lpi) {
      els.lpiWinterNote.textContent = liv.lpi.winterNote || '';
      els.lpiClaimWindow.textContent = liv.lpi.claimWindow || '';
      els.lpiPurchaseWindow.textContent = liv.lpi.purchaseWindow || '';
      els.lpiCalfWindow.textContent = liv.lpi.calfWindow || '';
      const lpiBox = document.querySelector('.lpi-box');
      if (lpiBox) {
        const lpiUrl = liv.lpiUrl || 'https://www.scic.ca/livestock-price-insurance';
        upsertLinkRow(
          lpiBox,
          'lpi-portal-link-row',
          `<a class="btn btn-primary" href="${escHtml(lpiUrl)}" target="_blank" rel="noopener noreferrer">Open SCIC LPI Connect Portal &#8599;</a>`,
          'margin-top:6px;'
        );
      }
    }

    // Inputs
    const inp = ed.inputs || {};
    els.inputsPulseGrid.innerHTML = (inp.pulseCards || [])
      .map((c) => {
        const srcHtml = renderSourceLink(c.sourceUrl, c.sourceLabel, true);
        return `
          <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <h3>${escHtml(c.title)}</h3>
                <span class="badge ${toneBadgeClass(c.tone)}">${escHtml(c.badge)}</span>
              </div>
              <p class="dispatch-body" style="margin-bottom:8px;">${escHtml(c.body)}</p>
              <p style="font-size:13px;font-weight:600;margin:0;">${escHtml(c.advice)}</p>
            </div>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
    els.promosTbody.innerHTML = (inp.promos || [])
      .map(
        (p) => `
        <tr>
          <td>
            <strong>${escHtml(p.program)}</strong>
            ${p.sourceUrl ? `<div style="margin-top:4px;">${renderSourceLink(p.sourceUrl, p.sourceLabel || 'Official Program')}</div>` : ''}
          </td>
          <td class="mono">${escHtml(p.window)}</td>
          <td>${escHtml(p.offer)}</td>
          <td>${escHtml(p.tip)}</td>
        </tr>
      `
      )
      .join('');

    // Policy Alerts
    els.policyAlertsList.innerHTML = (ed.policyAlerts || [])
      .map(
        (a) => `
        <div class="callout-box">
          <strong>${escHtml(a.title)}</strong>
          <span>${escHtml(a.body)}</span>
          ${a.sourceUrl ? `<div style="margin-top:6px;">${renderSourceLink(a.sourceUrl, a.sourceLabel || 'Official Notice', true)}</div>` : ''}
        </div>
      `
      )
      .join('');

    // Global News
    els.globalNewsGrid.innerHTML = (ed.globalNews || [])
      .map((n) => {
        const srcHtml = renderSourceLink(n.sourceUrl, n.sourceLabel, true);
        return `
          <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
            <div>
              <h3 style="margin-bottom:6px;">${escHtml(n.title)}</h3>
              <p class="dispatch-body">${escHtml(n.body)}</p>
            </div>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');

    // Sync single-source calculators, profile filters, events & links
    syncCalculatorDefaults(ed, true);
    renderEvents(ed);
    renderMainWebsites(ed);
    applyProfile(ed, { syncChecklist: false, syncSimulator: false });
  }

  function renderActiveEdition() {
    const ed = getActiveEdition();
    if (!ed) return;

    const issueText = ed.meta.issueNumber
      ? `Issue #${ed.meta.issueNumber} · ${ed.meta.weekLabel}`
      : ed.meta.weekLabel;
    els.heroIssue.textContent = issueText;
    els.heroSeason.textContent = ed.meta.seasonLabel || 'Saskatchewan Mixed Farm';
    els.heroHeadline.textContent = ed.meta.headline || 'Saskatchewan Weekly Farm Briefing';
    els.heroDeck.textContent = ed.meta.deck || '';

    renderMacroWire(ed);
    renderStructuredIssue(ed);
  }

  // Event Wiring
  function bindEvents() {
    els.issueSelect.addEventListener('change', () => {
      activeEditionId = els.issueSelect.value;
      renderActiveEdition();
    });

    // Equipment Category Filters
    document.querySelectorAll('#equipment-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        equipFilter = btn.dataset.eqfilter || 'all';
        document.querySelectorAll('#equipment-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderEquipmentPrices(getActiveEdition());
      });
    });

    // Dealership Brand Filters & Search
    document.querySelectorAll('#dealer-brand-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        dealerBrandFilter = btn.dataset.brand || 'all';
        document.querySelectorAll('#dealer-brand-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderDealershipPrices(getActiveEdition());
      });
    });
    const dealerSearchEl = document.getElementById('dealer-search-input');
    if (dealerSearchEl) {
      dealerSearchEl.addEventListener('input', () => {
        dealerSearchQuery = dealerSearchEl.value || '';
        renderDealershipPrices(getActiveEdition());
      });
    }

    // Equipment & Land Rent Deal Checker
    const tabEquip = document.getElementById('checker-tab-equip');
    const tabRent = document.getElementById('checker-tab-rent');
    const equipInputs = document.getElementById('checker-equip-inputs');
    const rentInputs = document.getElementById('checker-rent-inputs');
    const setCheckerMode = (mode) => {
      checkerMode = mode;
      if (tabEquip) tabEquip.setAttribute('aria-pressed', mode === 'equip' ? 'true' : 'false');
      if (tabRent) tabRent.setAttribute('aria-pressed', mode === 'rent' ? 'true' : 'false');
      if (equipInputs) equipInputs.classList.toggle('hidden', mode !== 'equip');
      if (rentInputs) rentInputs.classList.toggle('hidden', mode !== 'rent');
      updateEquipChecker(getActiveEdition());
    };
    if (tabEquip && tabRent) {
      tabEquip.addEventListener('click', () => setCheckerMode('equip'));
      tabRent.addEventListener('click', () => setCheckerMode('rent'));
    }
    const checkerEquipCls = document.getElementById('checker-equip-class');
    const checkerEquipQuote = document.getElementById('checker-equip-quote');
    if (checkerEquipCls) {
      checkerEquipCls.addEventListener('change', () => {
        const ed = getActiveEdition();
        const item = (ed?.equipment?.rows || []).find((r) => r.id === checkerEquipCls.value);
        if (item && checkerEquipQuote) checkerEquipQuote.value = Math.round(item.avg * 0.85);
        updateEquipChecker(ed);
      });
    }
    if (checkerEquipQuote) {
      checkerEquipQuote.addEventListener('input', () => updateEquipChecker(getActiveEdition()));
    }
    const checkerRentZone = document.getElementById('checker-rent-zone');
    const checkerRentQuote = document.getElementById('checker-rent-quote');
    if (checkerRentZone) {
      checkerRentZone.addEventListener('change', () => {
        const ed = getActiveEdition();
        const zb = (ed?.rentalRates?.zones || []).find((z) => z.zone === checkerRentZone.value);
        if (zb && checkerRentQuote) checkerRentQuote.value = zb.rentAvg;
        updateEquipChecker(ed);
      });
    }
    if (checkerRentQuote) {
      checkerRentQuote.addEventListener('input', () => updateEquipChecker(getActiveEdition()));
    }

    els.mobileMenuBtn.addEventListener('click', () => {
      const open = els.mobileDrawer.classList.toggle('open');
      els.mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Global Multi-Page Tab & Internal Link Router
    document.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (href.length < 2) return;
      const rawTarget = href.slice(1);
      const resolvedPage = resolvePageId(rawTarget);
      if (!PAGES.some((p) => p.id === resolvedPage)) return;
      e.preventDefault();
      setActivePage(resolvedPage, { updateHash: true, scrollTop: true });
      if (SUB_ANCHOR_TO_PAGE[rawTarget]) {
        setTimeout(() => {
          const subEl = document.getElementById(rawTarget);
          if (subEl) subEl.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 20);
      }
      if (els.mobileDrawer.classList.contains('open')) {
        els.mobileDrawer.classList.remove('open');
        els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    window.addEventListener('hashchange', () => {
      const rawHash = window.location.hash.replace(/^#/, '');
      setActivePage(resolvePageId(rawHash), { updateHash: false, scrollTop: true });
    });

    window.addEventListener('popstate', () => {
      const rawHash = window.location.hash.replace(/^#/, '');
      setActivePage(resolvePageId(rawHash), { updateHash: false, scrollTop: true });
    });

    // Farm Location Map Toggle on Sub-Pages
    const mapToggleBtn = document.getElementById('farm-map-toggle-btn');
    if (mapToggleBtn) {
      mapToggleBtn.addEventListener('click', () => {
        farmMapExpanded = !farmMapExpanded;
        updateFarmSelectorShell();
        if (farmMapExpanded) refreshMapSize();
      });
    }

    // Profile Farm Location, Operation Focus & Local/All Scope
    const selectRegion = (regionId) => {
      const reg = SK_REGIONS[regionId];
      if (!reg) return;
      profile.region = reg.id;
      profile.zone = reg.zone;
      profile.pinLatLng = null;
      applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
    };

    document.querySelectorAll('#profile-focus-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.focus = btn.dataset.focus || 'mixed';
        applyProfile(getActiveEdition(), { syncChecklist: true, syncSimulator: false });
      });
    });

    document.querySelectorAll('#profile-region-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => selectRegion(btn.dataset.region));
    });

    document.querySelectorAll('#profile-scope-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.localOnly = btn.dataset.scope !== 'all';
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: false });
      });
    });

    document.querySelectorAll('[data-toggle-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.localOnly = !profile.localOnly;
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: false });
      });
    });

    // 2027 Profit & Fertilizer Barter Simulator
    const simZoneEl = document.getElementById('sim-zone');
    const simCropEl = document.getElementById('sim-crop');
    const simResetBtn = document.getElementById('sim-reset-btn');
    if (simZoneEl && simCropEl) {
      simZoneEl.addEventListener('change', () => {
        loadSimBaseline(getActiveEdition(), simZoneEl.value, simCropEl.value);
      });
      simCropEl.addEventListener('change', () => {
        loadSimBaseline(getActiveEdition(), simZoneEl.value, simCropEl.value);
      });
    }
    if (simResetBtn && simZoneEl && simCropEl) {
      simResetBtn.addEventListener('click', () => {
        loadSimBaseline(getActiveEdition(), simZoneEl.value, simCropEl.value);
      });
    }
    ['sim-acres', 'sim-yield', 'sim-price', 'sim-seed', 'sim-fert', 'sim-chem', 'sim-other', 'sim-fixed'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => updateProfitSim(getActiveEdition()));
    });

    // Checklist Filters & Hide Done Toggle
    document.querySelectorAll('#checklist-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        checklistFilter = btn.dataset.filter;
        document.querySelectorAll('#checklist-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderChecklist(getActiveEdition());
      });
    });

    const hideDoneBtn = document.getElementById('toggle-hide-done-btn');
    if (hideDoneBtn) {
      hideDoneBtn.addEventListener('click', () => {
        hideDoneTasks = !hideDoneTasks;
        hideDoneBtn.setAttribute('aria-pressed', hideDoneTasks ? 'true' : 'false');
        renderChecklist(getActiveEdition());
      });
    }

    document.getElementById('reset-checklist-btn').addEventListener('click', () => {
      const ed = getActiveEdition();
      safeWriteStorage(CHECKS_PREFIX + ed.meta.id, {});
      renderChecklist(ed);
      renderZoneSummary(ed);
    });

    document.getElementById('custom-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('custom-task-input');
      const title = input.value.trim();
      if (!title) return;
      const day = document.getElementById('custom-task-day').value;
      const category = document.getElementById('custom-task-cat').value;
      const ed = getActiveEdition();
      const customTasks = safeReadStorage(CUSTOM_TASKS_PREFIX + ed.meta.id, []);
      customTasks.push({ id: `custom_${Date.now()}`, day, category, title, detail: 'Custom farm task' });
      safeWriteStorage(CUSTOM_TASKS_PREFIX + ed.meta.id, customTasks);
      input.value = '';
      renderChecklist(ed);
      renderZoneSummary(ed);
    });

    // Calculators
    ['carry-spot', 'carry-def', 'carry-months', 'carry-rate', 'carry-storage'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          el.dataset.userEdited = 'true';
          updateCarryCalc();
        });
      }
    });
    ['prep-disc', 'prep-months', 'prep-rate'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          el.dataset.userEdited = 'true';
          updatePrepayCalc();
        });
      }
    });
    document.querySelectorAll('.prep-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.prepRate.value = btn.dataset.rate;
        els.prepRate.dataset.userEdited = 'true';
        updatePrepayCalc();
      });
    });

    // Event Filters
    document.querySelectorAll('#event-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        eventFilter = btn.dataset.evfilter;
        document.querySelectorAll('#event-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderEvents(getActiveEdition());
      });
    });
  }

  async function hydrateLiveBoCRates(ed) {
    if (!ed || !Array.isArray(ed.macroTicker)) return;
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') return;
    if (typeof fetch !== 'function' || typeof AbortController !== 'function') return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let changed = false;
    try {
      const fxResp = await fetch('https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1', {
        signal: controller.signal
      });
      if (fxResp.ok) {
        const fxJson = await fxResp.json();
        const obsList = Array.isArray(fxJson.observations) ? fxJson.observations : [];
        const obs = obsList.reduce((best, cur) => (!best || (cur.d && cur.d > best.d) ? cur : best), null);
        const rawVal = obs && obs.FXUSDCAD && Number(obs.FXUSDCAD.v);
        const obsDate = obs && obs.d;
        if (obsDate && Number.isFinite(rawVal) && rawVal > 0.5 && rawVal < 2.5) {
          const cadUsd = Number((1 / rawVal).toFixed(4));
          const usdCad = Number(rawVal.toFixed(4));
          ed.cad_usd = {
            ...(ed.cad_usd || {}),
            usdPerCad: cadUsd,
            cadPerUsd: usdCad,
            asOf: obsDate,
            liveNote: 'Live Bank of Canada Valet API · supports export cash bids'
          };
          changed = true;
        }
      }

      const polResp = await fetch('https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1', {
        signal: controller.signal
      });
      if (polResp.ok) {
        const polJson = await polResp.json();
        const polList = Array.isArray(polJson.observations) ? polJson.observations : [];
        const pObs = polList.reduce((best, cur) => (!best || (cur.d && cur.d > best.d) ? cur : best), null);
        const polRate = pObs && pObs.V39079 && Number(pObs.V39079.v);
        const pDate = pObs && pObs.d;
        // Dec 9 press release set 2.75%; V39079 effective series lags until > 2026-12-09
        if (pDate && pDate > '2026-12-09' && Number.isFinite(polRate)) {
          const estPrime = Number((polRate + 2.20).toFixed(2));
          const spread = Number(ed.prime_rate?.locSpread ?? 0.50);
          ed.boc_policy_rate = {
            ...(ed.boc_policy_rate || {}),
            rate: polRate,
            asOf: pDate,
            liveNote: `Live BoC Valet (${pDate}) · overnight target / est. prime`
          };
          ed.prime_rate = {
            ...(ed.prime_rate || {}),
            rate: estPrime,
            locSpread: spread,
            locRate: Number((estPrime + spread).toFixed(2)),
            asOf: pDate
          };
          changed = true;
        }
      }
    } catch (err) {
      // Fail silently if offline, CORS-blocked, or timed out
    } finally {
      clearTimeout(timer);
    }

    if (changed && getActiveEdition()?.meta?.id === ed.meta?.id) {
      renderMacroWire(ed);
      renderWeeklyCalls(ed);
      syncCalculatorDefaults(ed, false);
    }
  }

  async function init() {
    const savedProfile = safeReadStorage(PROFILE_KEY, null);
    if (savedProfile && typeof savedProfile === 'object') {
      if (['mixed', 'grain', 'cattle'].includes(savedProfile.focus)) profile.focus = savedProfile.focus;
      if (savedProfile.region && SK_REGIONS[savedProfile.region]) {
        profile.region = savedProfile.region;
      } else if (savedProfile.zone === 'brown') {
        profile.region = 'sw';
      } else if (savedProfile.zone === 'black') {
        profile.region = 'ne_east';
      } else {
        profile.region = 'central';
      }
      profile.zone = (SK_REGIONS[profile.region] || SK_REGIONS.central).zone;
      if (typeof savedProfile.localOnly === 'boolean') {
        profile.localOnly = savedProfile.localOnly;
      }
      if (
        Array.isArray(savedProfile.pinLatLng) &&
        savedProfile.pinLatLng.length === 2 &&
        Number.isFinite(Number(savedProfile.pinLatLng[0])) &&
        Number.isFinite(Number(savedProfile.pinLatLng[1]))
      ) {
        profile.pinLatLng = [Number(savedProfile.pinLatLng[0]), Number(savedProfile.pinLatLng[1])];
      }
    }
    syncFocusChecklist(profile.focus, null);

    if (Array.isArray(window.__EMBEDDED_EDITIONS__) && window.__EMBEDDED_EDITIONS__.length) {
      baseEditions = window.__EMBEDDED_EDITIONS__;
    } else {
      try {
        const resp = await fetch(`./data/editions.json?v=${Date.now()}`, { cache: 'no-store' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const loaded = await resp.json();
        baseEditions = Array.isArray(loaded) ? loaded : (loaded.editions || []);
      } catch (err) {
        els.heroDeck.textContent = 'Unable to load ./data/editions.json. Ensure the page is served over HTTP.';
      }
    }

    const rawHash = window.location.hash.replace(/^#/, '');
    const initialPage = resolvePageId(rawHash);
    setActivePage(initialPage, { updateHash: false, scrollTop: false });

    bindEvents();
    rebuildArchive();
    renderActiveEdition();
    initRealSkMap();
    if (allEditions[0]) {
      hydrateLiveBoCRates(allEditions[0]);
    }

    if (initialPage && SUB_ANCHOR_TO_PAGE[rawHash]) {
      setTimeout(() => {
        const subEl = document.getElementById(rawHash);
        if (subEl) subEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 60);
    } else if (rawHash) {
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'auto' }), 80);
    }
  }

  init();
})();

