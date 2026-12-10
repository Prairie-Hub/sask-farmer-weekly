(function () {
  'use strict';

  const CUSTOM_EDITIONS_KEY = 'prairie_dispatch_custom_editions_v1';
  const CHECKS_PREFIX = 'prairie_dispatch_checks_';
  const CUSTOM_TASKS_PREFIX = 'prairie_dispatch_custom_tasks_';
  const THEME_KEY = 'prairie_dispatch_theme_v1';
  const PROFILE_KEY = 'prairie_dispatch_profile_v1';
  const DEFAULT_PROFILE = { focus: 'mixed', zone: 'dark_brown' };

  let baseEditions = [];
  let customEditions = [];
  let allEditions = [];
  let activeEditionId = null;
  let checklistFilter = 'all';
  let eventFilter = 'all';
  let profile = { ...DEFAULT_PROFILE };

  const els = {
    issueSelect: document.getElementById('issue-select'),
    macroWire: document.getElementById('macro-wire'),
    heroIssue: document.getElementById('hero-issue'),
    heroSeason: document.getElementById('hero-season'),
    heroHeadline: document.getElementById('hero-headline'),
    heroDeck: document.getElementById('hero-deck'),
    deleteCustomIssueBtn: document.getElementById('delete-custom-issue-btn'),
    topFiveWrap: document.getElementById('top-five-wrap'),
    topFiveGrid: document.getElementById('top-five-grid'),
    topFiveBadge: document.getElementById('top-five-badge'),
    mdReaderSection: document.getElementById('markdown-reader-section'),
    mdReaderTitle: document.getElementById('md-reader-title'),
    mdReaderProgress: document.getElementById('md-reader-progress'),
    mdReaderBody: document.getElementById('markdown-reader-body'),
    mdResetChecksBtn: document.getElementById('md-reset-checks-btn'),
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
    importModal: document.getElementById('import-modal'),
    schedulerModal: document.getElementById('scheduler-modal'),
    schedulerMeta: document.getElementById('scheduler-meta'),
    schedulerPromptBox: document.getElementById('scheduler-prompt-box'),
    importFeedback: document.getElementById('import-feedback'),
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

  // Theme
  function applyTheme(theme) {
    if (theme === 'dark') {
      document.body.setAttribute('data-theme', 'dark');
    } else {
      document.body.removeAttribute('data-theme');
    }
    const label = theme === 'dark' ? 'Paper Mode' : 'Cab Mode';
    document.getElementById('theme-toggle-btn').textContent = label;
    document.getElementById('mobile-theme-btn').textContent = label;
  }

  function toggleTheme() {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    applyTheme(next);
    safeWriteStorage(THEME_KEY, next);
  }

  // XSS-Safe Markdown Renderer with Interactive Checkboxes
  function formatInlineMd(escapedText) {
    let s = escapedText;
    // Links: [text](https://...)
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_m, label, url) {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
    // Inline code
    s = s.replace(/`([^`]+)`/g, '<code class="mono">$1</code>');
    // Bold
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Italic
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  }

  function renderMarkdownSafe(rawMd, issueId) {
    const wc = document.getElementById('weekly-calls-wrap');
    if (wc) wc.classList.add('hidden');
    const lines = String(rawMd || '').replace(/\r\n/g, '\n').split('\n');
    const checks = safeReadStorage(CHECKS_PREFIX + issueId, {});
    const out = [];
    let i = 0;
    let checkIndex = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (trimmed === '---' || trimmed === '***') {
        out.push('<hr style="border:none;border-top:1px solid var(--border);margin:1.2em 0;">');
        i++;
        continue;
      }

      // Headings
      const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const tag = level === 1 ? 'h2' : level === 2 ? 'h2' : 'h3';
        out.push(`<${tag}>${formatInlineMd(escHtml(hMatch[2]))}</${tag}>`);
        i++;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(formatInlineMd(escHtml(lines[i].trim().replace(/^>\s?/, ''))));
          i++;
        }
        out.push(`<blockquote>${quoteLines.join('<br>')}</blockquote>`);
        continue;
      }

      // Pipe table
      if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
        const parseRow = (rowStr) =>
          rowStr.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
        const headers = parseRow(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        let html = '<div class="table-scroll"><table class="data-table"><thead><tr>';
        headers.forEach((h) => { html += `<th>${formatInlineMd(escHtml(h))}</th>`; });
        html += '</tr></thead><tbody>';
        rows.forEach((r) => {
          html += '<tr>';
          headers.forEach((_h, idx) => { html += `<td>${formatInlineMd(escHtml(r[idx] || ''))}</td>`; });
          html += '</tr>';
        });
        html += '</tbody></table></div>';
        out.push(html);
        continue;
      }

      // Task list (- [ ] or - [x])
      if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
        out.push('<ul class="md-checklist">');
        while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
          const itemMatch = lines[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.+)$/);
          const defaultDone = itemMatch[1].toLowerCase() === 'x';
          const key = `md_${checkIndex++}`;
          const isChecked = Object.prototype.hasOwnProperty.call(checks, key) ? !!checks[key] : defaultDone;
          out.push(
            `<li class="md-check-item${isChecked ? ' done' : ''}">` +
            `<input type="checkbox" data-md-check="${key}" id="mdchk-${key}" ${isChecked ? 'checked' : ''}>` +
            `<label for="mdchk-${key}">${formatInlineMd(escHtml(itemMatch[2]))}</label></li>`
          );
          i++;
        }
        out.push('</ul>');
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        out.push('<ul>');
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim()) && !/^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
          out.push(`<li>${formatInlineMd(escHtml(lines[i].trim().replace(/^[-*]\s+/, '')))}</li>`);
          i++;
        }
        out.push('</ul>');
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        out.push('<ol>');
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          out.push(`<li>${formatInlineMd(escHtml(lines[i].trim().replace(/^\d+\.\s+/, '')))}</li>`);
          i++;
        }
        out.push('</ol>');
        continue;
      }

      // Paragraph
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3}\s|>|[-*]\s|\d+\.\s|\||---|___)/.test(lines[i].trim())
      ) {
        pLines.push(formatInlineMd(escHtml(lines[i].trim())));
        i++;
      }
      out.push(`<p>${pLines.join(' ')}</p>`);
    }

    return { html: out.join('\n'), totalChecks: checkIndex };
  }

  function getActiveEdition() {
    return allEditions.find((e) => e.meta.id === activeEditionId) || allEditions[0];
  }

  function rebuildArchive() {
    const customMap = new Map();
    customEditions.forEach((ed) => {
      if (ed && ed.meta && ed.meta.id) customMap.set(ed.meta.id, ed);
    });
    const merged = [...customEditions];
    baseEditions.forEach((ed) => {
      if (ed && ed.meta && !customMap.has(ed.meta.id)) {
        merged.push(ed);
      }
    });
    allEditions = merged;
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

  function renderMacroWire(ed) {
    const items = ed.macroTicker || [];
    els.macroWire.innerHTML = items
      .map((item) => {
        const cls = item.tone ? ` tone-${escHtml(item.tone)}` : '';
        return `
          <div class="wire-item">
            <span class="wire-label">${escHtml(item.label)}</span>
            <span class="wire-value">${escHtml(item.value)}</span>
            <span class="wire-note${cls}">${escHtml(item.note)}</span>
          </div>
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
      if (checklistFilter === 'all') return true;
      return t.day === checklistFilter || t.category === checklistFilter;
    });

    els.checklistItems.innerHTML = '';
    if (!visible.length) {
      els.checklistItems.innerHTML = '<p class="section-sub">No checklist items match this filter.</p>';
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

      if (String(task.id).startsWith('custom_')) {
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
        });
        row.appendChild(del);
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
            <div class="event-foot">Admission: ${escHtml(ev.cost)}</div>
          </article>
        `;
      })
      .join('');
  }

  function renderMarkdownIssue(ed) {
    els.topFiveWrap.classList.add('hidden');
    els.structuredBody.classList.add('hidden');
    els.mdReaderSection.classList.remove('hidden');
    document.getElementById('hero-cta-checklist').classList.add('hidden');
    document.getElementById('hero-cta-calcs').classList.add('hidden');
    document.getElementById('hero-cta-md').classList.remove('hidden');

    els.mdReaderTitle.textContent = `${ed.meta.weekLabel} — ${ed.meta.headline}`;
    const parsed = renderMarkdownSafe(ed.markdown, ed.meta.id);
    els.mdReaderBody.innerHTML = parsed.html;

    const updateMdProgress = () => {
      const inputs = els.mdReaderBody.querySelectorAll('input[data-md-check]');
      const done = Array.from(inputs).filter((c) => c.checked).length;
      els.mdReaderProgress.textContent = inputs.length
        ? `${done} / ${inputs.length} checklist items completed (saved in browser)`
        : 'Imported Markdown Edition';
    };

    els.mdReaderBody.querySelectorAll('input[data-md-check]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const checks = safeReadStorage(CHECKS_PREFIX + ed.meta.id, {});
        checks[cb.dataset.mdCheck] = cb.checked;
        safeWriteStorage(CHECKS_PREFIX + ed.meta.id, checks);
        cb.closest('.md-check-item').classList.toggle('done', cb.checked);
        updateMdProgress();
      });
    });

    els.mdResetChecksBtn.onclick = () => {
      safeWriteStorage(CHECKS_PREFIX + ed.meta.id, {});
      renderMarkdownIssue(ed);
    };

    updateMdProgress();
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
        const triggerText = c.trigger || c.numbers || c.threshold || c.metric || '';
        const whyText = c.why || c.rationale || c.reason || c.detail || c.summary || '';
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
          </article>
        `;
      })
      .join('');
  }

  function renderWeather(ed) {
    const w = (ed && ed.weather) || {};
    const titleEl = document.getElementById('weather-alert-title');
    const summaryEl = document.getElementById('weather-alert-summary');
    const actionsEl = document.getElementById('weather-actions-list');
    const regionsEl = document.getElementById('weather-regions-grid');
    const seasonalEl = document.getElementById('weather-seasonal-grid');

    if (titleEl) titleEl.textContent = w.alertTitle || 'Regional Environment Canada Farm Weather Advisory';
    if (summaryEl) summaryEl.textContent = w.alertBody || '';
    if (actionsEl) {
      actionsEl.innerHTML = (w.farmActions || []).map((a) => `<li>${formatColonLead(a)}</li>`).join('');
    }
    if (regionsEl) {
      regionsEl.innerHTML = (w.regions || [])
        .map((r) => {
          const isMatch = r.zone === profile.zone;
          return `
            <article class="weather-region${isMatch ? ' active-zone' : ''}">
              <div class="call-top">
                <strong style="font-size:14px;">${escHtml(r.name)}</strong>
                <span class="badge ${isMatch ? 'badge-primary' : 'badge-neutral'}">${isMatch ? 'Your Zone · ' : ''}${escHtml(r.zoneLabel)}</span>
              </div>
              <div class="weather-range">${escHtml(r.range)}</div>
              <p class="weather-impact">${escHtml(r.impact)}</p>
            </article>
          `;
        })
        .join('');
    }
    if (seasonalEl) {
      const s = w.seasonal || {};
      seasonalEl.innerHTML = `
        <article class="panel">
          <span class="badge badge-warning" style="margin-bottom:8px;">Winter Pattern</span>
          <h3 style="margin-bottom:6px;">${escHtml(s.ensoTitle || 'Winter Outlook')}</h3>
          <p class="dispatch-body">${escHtml(s.ensoBody || '')}</p>
        </article>
        <article class="panel">
          <span class="badge badge-success" style="margin-bottom:8px;">Topsoil &amp; Moisture</span>
          <h3 style="margin-bottom:6px;">${escHtml(s.moistureTitle || 'Soil Moisture Carry-In')}</h3>
          <p class="dispatch-body">${escHtml(s.moistureBody || '')}</p>
        </article>
      `;
    }
  }

  function renderInputBaselines(ed) {
    const ib = (ed && ed.inputBaselines) || {};
    const noteEl = document.getElementById('input-baselines-note');
    const tbody = document.getElementById('fertilizers-tbody');
    const strip = document.getElementById('per-acre-baselines');

    if (noteEl) noteEl.textContent = ib.note || '';
    if (tbody) {
      tbody.innerHTML = (ib.fertilizers || [])
        .map(
          (f) => `
          <tr>
            <td><strong>${escHtml(f.nutrient)}</strong></td>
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

  function applyProfile(ed, options = {}) {
    safeWriteStorage(PROFILE_KEY, profile);
    document.querySelectorAll('#profile-focus-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.focus === profile.focus ? 'true' : 'false');
    });
    document.querySelectorAll('#profile-zone-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.zone === profile.zone ? 'true' : 'false');
    });
    const summaryEl = document.getElementById('profile-summary');
    if (summaryEl) {
      summaryEl.textContent = `Tailored for ${focusLabel(profile.focus)} · ${zoneLabel(profile.zone)}`;
    }
    if (options.syncChecklist) {
      syncFocusChecklist(profile.focus, ed);
    }
    renderWeeklyCalls(ed);
    renderWeather(ed);
    if (options.syncSimulator) {
      initProfitSimulator(ed, true);
    }
  }

  function renderStructuredIssue(ed) {
    els.mdReaderSection.classList.add('hidden');
    els.topFiveWrap.classList.remove('hidden');
    els.structuredBody.classList.remove('hidden');
    document.getElementById('hero-cta-checklist').classList.remove('hidden');
    document.getElementById('hero-cta-calcs').classList.remove('hidden');
    document.getElementById('hero-cta-md').classList.add('hidden');
    renderWeeklyCalls(ed);
    renderWeather(ed);
    renderInputBaselines(ed);
    initProfitSimulator(ed, false);
    applyProfile(ed, { syncChecklist: false, syncSimulator: false });

    // Top 5
    els.topFiveGrid.innerHTML = (ed.topFive || [])
      .map(
        (d) => `
        <article class="dispatch-item">
          <div class="dispatch-top">
            <span class="dispatch-num">${escHtml(d.num)}</span>
            <span class="dispatch-tag">${escHtml(d.tag)}</span>
          </div>
          <h3 class="dispatch-title">${escHtml(d.title)}</h3>
          <p class="dispatch-body">${escHtml(d.summary)}</p>
        </article>
      `
      )
      .join('');

    // Checklist
    renderChecklist(ed);

    // Crops
    const crops = ed.crops || {};
    els.statcanNote.textContent = crops.statcanNote || '';
    els.cropsTbody.innerHTML = (crops.rows || [])
      .map(
        (r) => `
        <tr>
          <td><strong>${escHtml(r.crop)}</strong></td>
          <td class="mono">${escHtml(r.bid)}</td>
          <td>${escHtml(r.basisNote)}</td>
          <td>
            <span class="badge ${toneBadgeClass(r.tone)}" style="margin-bottom:4px;">${escHtml(r.signal)}</span>
            <div>${escHtml(r.advice)}</div>
          </td>
        </tr>
      `
      )
      .join('');
    els.grainPlaybook.innerHTML = (crops.playbook || []).map((p) => `<li>${escHtml(p)}</li>`).join('');

    els.carryPresets.innerHTML = '';
    (crops.carryPresets || []).forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill';
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        els.carrySpot.value = p.spot;
        els.carryDef.value = p.deferred;
        els.carryMonths.value = p.months;
        updateCarryCalc();
      });
      els.carryPresets.appendChild(btn);
    });
    updateCarryCalc();

    // Livestock
    const liv = ed.livestock || {};
    els.livestockSummaryDate.textContent = liv.summaryDate || '';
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
          <span>${escHtml(b.label)}</span>
          <strong class="mono" style="text-align:right;">${escHtml(b.value)}</strong>
        </div>
      `
      )
      .join('');
    els.upcomingSalesList.innerHTML = (liv.upcomingSales || []).map((s) => `<li>${escHtml(s)}</li>`).join('');
    if (liv.lpi) {
      els.lpiWinterNote.textContent = liv.lpi.winterNote || '';
      els.lpiClaimWindow.textContent = liv.lpi.claimWindow || '';
      els.lpiPurchaseWindow.textContent = liv.lpi.purchaseWindow || '';
      els.lpiCalfWindow.textContent = liv.lpi.calfWindow || '';
    }

    // Inputs
    const inp = ed.inputs || {};
    els.inputsPulseGrid.innerHTML = (inp.pulseCards || [])
      .map(
        (c) => `
        <article class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <h3>${escHtml(c.title)}</h3>
            <span class="badge ${toneBadgeClass(c.tone)}">${escHtml(c.badge)}</span>
          </div>
          <p class="dispatch-body" style="margin-bottom:8px;">${escHtml(c.body)}</p>
          <p style="font-size:13px;font-weight:600;margin:0;">${escHtml(c.advice)}</p>
        </article>
      `
      )
      .join('');
    els.promosTbody.innerHTML = (inp.promos || [])
      .map(
        (p) => `
        <tr>
          <td><strong>${escHtml(p.program)}</strong></td>
          <td class="mono">${escHtml(p.window)}</td>
          <td>${escHtml(p.offer)}</td>
          <td>${escHtml(p.tip)}</td>
        </tr>
      `
      )
      .join('');
    updatePrepayCalc();

    // Deadlines with countdown relative to edition date (or today if later)
    const refBase = new Date(`${ed.meta.id}T00:00:00`);
    const now = new Date();
    const refDate = now > refBase ? now : refBase;
    els.deadlinesTbody.innerHTML = (ed.deadlines || [])
      .map((d) => {
        const target = new Date(`${d.date}T00:00:00`);
        const diff = Math.ceil((target - refDate) / (1000 * 60 * 60 * 24));
        const badgeCls = diff <= 30 ? 'badge-error' : diff <= 90 ? 'badge-warning' : 'badge-neutral';
        const diffLabel = diff < 0 ? 'Passed' : `${diff} days`;
        return `
          <tr>
            <td class="mono" style="white-space:nowrap;">${escHtml(d.label)}</td>
            <td style="white-space:nowrap;"><span class="badge ${badgeCls}">${diffLabel}</span></td>
            <td><strong>${escHtml(d.program)}</strong></td>
            <td>${escHtml(d.action)}</td>
          </tr>
        `;
      })
      .join('');

    // Policy Alerts
    els.policyAlertsList.innerHTML = (ed.policyAlerts || [])
      .map(
        (a) => `
        <div class="callout-box">
          <strong>${escHtml(a.title)}</strong>
          <span>${escHtml(a.body)}</span>
        </div>
      `
      )
      .join('');

    // Grants
    els.grantsTbody.innerHTML = (ed.grants || [])
      .map(
        (g) => `
        <tr>
          <td><strong>${escHtml(g.program)}</strong></td>
          <td><span class="badge ${toneBadgeClass(g.tone)}">${escHtml(g.status)}</span></td>
          <td>${escHtml(g.benefit)}</td>
          <td>${escHtml(g.rules)}</td>
        </tr>
      `
      )
      .join('');

    // Global News
    els.globalNewsGrid.innerHTML = (ed.globalNews || [])
      .map(
        (n) => `
        <article class="panel">
          <h3 style="margin-bottom:6px;">${escHtml(n.title)}</h3>
          <p class="dispatch-body">${escHtml(n.body)}</p>
        </article>
      `
      )
      .join('');

    // Events
    renderEvents(ed);
  }

  function renderSchedulerModal(ed) {
    const sched = ed.scheduler || allEditions.find((x) => x.scheduler)?.scheduler;
    if (!sched) return;
    els.schedulerMeta.innerHTML = `
      <div class="kv-row"><span>Trigger ID</span><strong class="mono">${escHtml(sched.triggerId)}</strong></div>
      <div class="kv-row"><span>Schedule</span><strong class="mono">${escHtml(sched.cron)} (${escHtml(sched.timezone)})</strong></div>
      <div class="kv-row"><span>Publishing Mode</span><strong>${escHtml(sched.mode || 'Automatic Weekly Update (editions.json)')}</strong></div>
      <div class="kv-row"><span>Archived Editions Loaded</span><strong class="mono">${allEditions.length}</strong></div>
    `;
    els.schedulerPromptBox.textContent = sched.prompt || '';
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
    els.deleteCustomIssueBtn.classList.toggle('hidden', !ed.meta.isCustom);

    renderMacroWire(ed);
    renderSchedulerModal(ed);

    if (ed.meta.type === 'markdown') {
      renderMarkdownIssue(ed);
    } else {
      renderStructuredIssue(ed);
    }
  }

  // Event Wiring
  function bindEvents() {
    els.issueSelect.addEventListener('change', () => {
      activeEditionId = els.issueSelect.value;
      renderActiveEdition();
    });

    document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
    document.getElementById('mobile-theme-btn').addEventListener('click', toggleTheme);
    document.getElementById('print-page-btn').addEventListener('click', () => window.print());

    els.mobileMenuBtn.addEventListener('click', () => {
      const open = els.mobileDrawer.classList.toggle('open');
      els.mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    els.mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        els.mobileDrawer.classList.remove('open');
        els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    // Profile Focus & Soil Zone Pills
    document.querySelectorAll('#profile-focus-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.focus = btn.dataset.focus || 'mixed';
        applyProfile(getActiveEdition(), { syncChecklist: true, syncSimulator: false });
      });
    });

    document.querySelectorAll('#profile-zone-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.zone = btn.dataset.zone || 'dark_brown';
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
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

    // Checklist Filters
    document.querySelectorAll('#checklist-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        checklistFilter = btn.dataset.filter;
        document.querySelectorAll('#checklist-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderChecklist(getActiveEdition());
      });
    });

    document.getElementById('reset-checklist-btn').addEventListener('click', () => {
      const ed = getActiveEdition();
      safeWriteStorage(CHECKS_PREFIX + ed.meta.id, {});
      renderChecklist(ed);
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
    });

    // Calculators
    ['carry-spot', 'carry-def', 'carry-months', 'carry-rate', 'carry-storage'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updateCarryCalc);
    });
    ['prep-disc', 'prep-months', 'prep-rate'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updatePrepayCalc);
    });
    document.querySelectorAll('.prep-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.prepRate.value = btn.dataset.rate;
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

    // Delete Custom Issue
    els.deleteCustomIssueBtn.addEventListener('click', () => {
      const ed = getActiveEdition();
      if (!ed || !ed.meta.isCustom) return;
      customEditions = customEditions.filter((c) => c.meta.id !== ed.meta.id);
      safeWriteStorage(CUSTOM_EDITIONS_KEY, customEditions);
      activeEditionId = null;
      rebuildArchive();
      renderActiveEdition();
    });

    // Modals
    const openImport = () => {
      els.importFeedback.textContent = '';
      els.importModal.showModal();
    };
    const openScheduler = () => {
      els.schedulerModal.showModal();
    };

    document.getElementById('open-import-btn').addEventListener('click', openImport);
    document.getElementById('mobile-import-btn').addEventListener('click', openImport);
    document.getElementById('close-import-btn').addEventListener('click', () => els.importModal.close());

    document.getElementById('open-scheduler-btn').addEventListener('click', openScheduler);
    document.getElementById('mobile-scheduler-btn').addEventListener('click', openScheduler);
    document.getElementById('close-scheduler-btn').addEventListener('click', () => els.schedulerModal.close());

    // Import Modal Tabs
    const tabMd = document.getElementById('imp-tab-md');
    const tabJson = document.getElementById('imp-tab-json');
    const paneMd = document.getElementById('imp-pane-md');
    const paneJson = document.getElementById('imp-pane-json');

    tabMd.addEventListener('click', () => {
      tabMd.setAttribute('aria-pressed', 'true');
      tabJson.setAttribute('aria-pressed', 'false');
      paneMd.classList.remove('hidden');
      paneJson.classList.add('hidden');
    });
    tabJson.addEventListener('click', () => {
      tabJson.setAttribute('aria-pressed', 'true');
      tabMd.setAttribute('aria-pressed', 'false');
      paneJson.classList.remove('hidden');
      paneMd.classList.add('hidden');
    });

    // Publish Markdown Edition
    document.getElementById('publish-md-btn').addEventListener('click', () => {
      const md = document.getElementById('md-textarea').value.trim();
      if (!md) {
        els.importFeedback.textContent = 'Paste a Markdown briefing before publishing.';
        return;
      }
      const weekLabel = document.getElementById('md-week-label').value.trim() || `Week of ${new Date().toLocaleDateString('en-CA')}`;
      const headline = document.getElementById('md-headline').value.trim() || 'Saskatchewan Weekly Farm Briefing';
      const id = `md-${Date.now()}`;
      const baseTicker = (allEditions[0] && allEditions[0].macroTicker) || [];

      const newEd = {
        meta: {
          id,
          type: 'markdown',
          isCustom: true,
          weekLabel,
          seasonLabel: 'Imported Weekly Dispatch',
          headline,
          deck: 'Imported Markdown edition with interactive persistent checkboxes.'
        },
        macroTicker: baseTicker,
        markdown: md
      };

      customEditions.unshift(newEd);
      safeWriteStorage(CUSTOM_EDITIONS_KEY, customEditions);
      activeEditionId = id;
      document.getElementById('md-textarea').value = '';
      rebuildArchive();
      renderActiveEdition();
      els.importModal.close();
    });

    // Export & Import JSON
    document.getElementById('export-json-btn').addEventListener('click', () => {
      const cleanArchive = allEditions.filter((e) => e.meta.type !== 'markdown');
      const blob = new Blob([JSON.stringify(cleanArchive, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'editions.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      els.importFeedback.textContent = 'Downloaded editions.json archive.';
    });

    document.getElementById('publish-json-btn').addEventListener('click', () => {
      const raw = document.getElementById('json-textarea').value.trim();
      if (!raw) {
        els.importFeedback.textContent = 'Paste a JSON edition object or array.';
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        list.forEach((item) => {
          if (!item.meta || !item.meta.id) throw new Error('Missing meta.id');
          item.meta.isCustom = true;
          customEditions = customEditions.filter((c) => c.meta.id !== item.meta.id);
          customEditions.unshift(item);
        });
        safeWriteStorage(CUSTOM_EDITIONS_KEY, customEditions);
        activeEditionId = list[0].meta.id;
        rebuildArchive();
        renderActiveEdition();
        els.importModal.close();
      } catch (err) {
        els.importFeedback.textContent = `Invalid JSON: ${err.message}`;
      }
    });

    // Copy Scheduler Prompt
    document.getElementById('copy-prompt-btn').addEventListener('click', async (e) => {
      const txt = els.schedulerPromptBox.textContent;
      try {
        await navigator.clipboard.writeText(txt);
        e.target.textContent = 'Copied!';
        setTimeout(() => { e.target.textContent = 'Copy Prompt'; }, 1600);
      } catch (err) {
        e.target.textContent = 'Copy Manually';
      }
    });
  }

  async function init() {
    applyTheme(safeReadStorage(THEME_KEY, 'light'));
    const savedProfile = safeReadStorage(PROFILE_KEY, null);
    if (savedProfile && typeof savedProfile === 'object') {
      if (['mixed', 'grain', 'cattle'].includes(savedProfile.focus)) profile.focus = savedProfile.focus;
      if (['brown', 'dark_brown', 'black'].includes(savedProfile.zone)) profile.zone = savedProfile.zone;
    }
    syncFocusChecklist(profile.focus, null);
    customEditions = safeReadStorage(CUSTOM_EDITIONS_KEY, []);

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

    bindEvents();
    rebuildArchive();
    renderActiveEdition();
  }

  init();
})();
