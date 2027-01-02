// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Pluggable Market Data Source Adapter Registry.
// Ensures new market data providers can be added cleanly without rewriting the market UI.
// Never fabricates cash bids or futures; always displays last verified observation & date.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BalerMarketAdapters = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ADAPTER_REGISTRY = [
    {
      id: 'ice_canola',
      name: 'ICE Futures Canada (Canola)',
      commodities: ['canola'],
      url: 'https://www.ice.com/products/251/Canola-Futures/data',
      tier: 'verified_official',
      requiresKey: false,
      extract(edition) {
        const ice = edition && edition.ice_canola_par;
        if (!ice || !ice.futuresCadTonne) return [];
        return [
          {
            commodity: 'canola',
            label: 'Canola (ICE Futures)',
            location: 'ICE Futures Canada',
            quadrant: 'ALL',
            date: ice.asOf || (edition.meta && edition.meta.id) || '',
            priceCad: Number(ice.futuresCadTonne),
            unit: 'CAD/t',
            spotRange: ice.skSpotLowBu && ice.skSpotHighBu ? `$${ice.skSpotLowBu}–$${ice.skSpotHighBu}/bu SK spot` : '',
            sourceName: ice.sourceLabel || 'ICE Futures Canada',
            sourceUrl: ice.sourceUrl || 'https://www.ice.com/products/251/Canola-Futures/data',
            tier: 'verified_official',
          },
        ];
      },
    },
    {
      id: 'pdq_sk_cash',
      name: 'PDQinfo / Western Producer SK Cash Bids',
      commodities: ['canola', 'cwrs_wheat', 'durum', 'barley', 'oats', 'peas', 'lentils', 'flax'],
      url: 'https://www.pdqinfo.ca/',
      tier: 'industry_reported',
      requiresKey: false,
      extract(edition) {
        const rows = (edition && edition.crops && edition.crops.rows) || [];
        const asOf = (edition && edition.meta && edition.meta.id) || '';
        return rows.map((r) => {
          const text = String(r.bid || r.skCash || r.cashBid || '');
          const nums = (text.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
          const mid = nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100 : null;
          const cname = String(r.crop || '').toLowerCase();
          const key =
            cname.includes('canola') ? 'canola' :
            cname.includes('cwrs') || cname.includes('spring wheat') ? 'cwrs_wheat' :
            cname.includes('durum') ? 'durum' :
            cname.includes('barley') ? 'barley' :
            cname.includes('oat') ? 'oats' :
            cname.includes('pea') ? 'peas' :
            cname.includes('lentil') ? 'lentils' :
            cname.includes('flax') ? 'flax' : 'other';
          return {
            commodity: key,
            label: r.crop || 'Commodity',
            location: r.region || 'Saskatchewan',
            quadrant: r.quadrant || 'ALL',
            date: r.asOf || asOf,
            priceCad: mid,
            rawDisplay: text || 'Unavailable',
            trend: r.trend || r.wow || '',
            note: r.note || r.action || '',
            unit: r.unit || (text.includes('/t') ? 'CAD/t' : 'CAD/bu'),
            sourceName: r.sourceLabel || 'PDQinfo / Rayglen SK',
            sourceUrl: r.sourceUrl || 'https://www.pdqinfo.ca/',
            tier: 'industry_reported',
          };
        });
      },
    },
    {
      id: 'boc_valet_fx',
      name: 'Bank of Canada Valet Daily FX',
      commodities: ['fx_cad_usd'],
      url: 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/',
      tier: 'verified_official',
      requiresKey: false,
      extract(edition) {
        const fx = edition && edition.cad_usd;
        if (!fx || !fx.usdPerCad) return [];
        return [
          {
            commodity: 'fx_cad_usd',
            label: 'CAD / USD Exchange Rate',
            location: 'Bank of Canada',
            quadrant: 'ALL',
            date: fx.asOf || (edition.meta && edition.meta.id) || '',
            priceCad: Number(fx.usdPerCad),
            unit: 'USD/CAD',
            sourceName: fx.sourceLabel || 'Bank of Canada',
            sourceUrl: fx.sourceUrl || 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/',
            tier: 'verified_official',
          },
        ];
      },
    },
  ];

  function collectHistoricalSeries(editions = [], commodityKey = 'canola') {
    const pts = [];
    const sorted = [...(Array.isArray(editions) ? editions : [])].sort((a, b) =>
      String((a.meta && a.meta.id) || '').localeCompare(String((b.meta && b.meta.id) || ''))
    );
    for (const ed of sorted) {
      const date = (ed.meta && ed.meta.id) || '';
      if (commodityKey === 'canola' && ed.ice_canola_par && ed.ice_canola_par.futuresCadTonne) {
        pts.push({
          date: ed.ice_canola_par.asOf || date,
          value: Number(ed.ice_canola_par.futuresCadTonne),
          spotMid: ed.ice_canola_par.skSpotMidBu ? Number(ed.ice_canola_par.skSpotMidBu) : null,
          unit: 'CAD/t',
          source: ed.ice_canola_par.sourceLabel || 'ICE Futures Canada',
        });
        continue;
      }
      const pdqAdapter = ADAPTER_REGISTRY.find((a) => a.id === 'pdq_sk_cash');
      const obs = pdqAdapter ? pdqAdapter.extract(ed).find((o) => o.commodity === commodityKey && o.priceCad !== null) : null;
      if (obs) {
        pts.push({
          date: obs.date || date,
          value: obs.priceCad,
          unit: obs.unit,
          source: obs.sourceName,
        });
      }
    }
    return pts;
  }

  const FRESHNESS_LABELS = {
    CURRENT: { code: 'CURRENT', label: 'CURRENT', tone: 'success', description: 'Observed within <= 2 calendar days from official/verified source.' },
    RECENT: { code: 'RECENT', label: 'RECENT', tone: 'info', description: 'Market or weekly report observation within <= 10 calendar days.' },
    HISTORICAL: { code: 'HISTORICAL', label: 'HISTORICAL', tone: 'neutral', description: 'Historical benchmark (>10 days old) or annual government planning baseline.' },
    ESTIMATED: { code: 'ESTIMATED', label: 'ESTIMATED', tone: 'warning', description: 'FX-converted index or modelled estimate; confirm local SK dealer cash quote.' },
    FORECAST: { code: 'FORECAST', label: 'FORECAST', tone: 'info', description: 'Forward-looking forecast or outlook — not a guaranteed outcome.' },
    UNVERIFIED: { code: 'UNVERIFIED', label: 'UNVERIFIED', tone: 'danger', description: 'User-submitted or unverified quote; independently verify before acting.' },
  };

  const SHORT_TON_TO_METRIC_TONNE = 1.10231;

  /**
   * Single shared FX conversion for DTN U.S. retail fertilizer surveys (USD/short ton -> Est. SK CAD/metric tonne).
   */
  function dtnUsdStToCadTonne(usdShortTon, fxUsdCad = 1.4394) {
    const usd = Number(usdShortTon);
    const fx = Number(fxUsdCad);
    if (!Number.isFinite(usd) || usd <= 0 || !Number.isFinite(fx) || fx <= 0) return null;
    return Math.round(usd * fx * SHORT_TON_TO_METRIC_TONNE);
  }

  /**
   * Reconciled Centralized Saskatchewan Fertilizer Benchmarks (Dec 21–25, 2026 DTN (pub. Dec 30) @ Dec 29 BoC FX 1.4394).
   * Single source of truth shared across calculators, Inputs explorer, and AI grounding.
   */
  const ACTIVE_BOC_FX_USDCAD = 1.4394;
  const CENTRAL_FERTILIZER_BENCHMARKS = {
    asOf: '2026-12-25',
    fxDate: '2026-12-29',
    fxUsdCad: ACTIVE_BOC_FX_USDCAD,
    shortTonFactor: SHORT_TON_TO_METRIC_TONNE,
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    classification: 'ESTIMATED',
    caveat: 'FX-converted U.S. retail survey (USD/short ton × FX × 1.10231). Local SK dealer freight/basis typically varies ±$50–$100/t (SK potash lower due to local mines).',
    products: {
      urea: { name: 'Urea (46-0-0)', priceCadTonne: dtnUsdStToCadTonne(634, ACTIVE_BOC_FX_USDCAD), usdShortTon: 634, asOf: '2026-12-25', classification: 'ESTIMATED' },
      nh3: { name: 'Anhydrous Ammonia (82-0-0)', priceCadTonne: dtnUsdStToCadTonne(1003, ACTIVE_BOC_FX_USDCAD), usdShortTon: 1003, asOf: '2026-12-25', classification: 'ESTIMATED' },
      map: { name: 'MAP (11-52-0)', priceCadTonne: dtnUsdStToCadTonne(1003, ACTIVE_BOC_FX_USDCAD), usdShortTon: 1003, asOf: '2026-12-25', classification: 'ESTIMATED' },
      dap: { name: 'DAP (18-46-0)', priceCadTonne: dtnUsdStToCadTonne(937, ACTIVE_BOC_FX_USDCAD), usdShortTon: 937, asOf: '2026-12-25', classification: 'ESTIMATED' },
      potash: { name: 'Potash / MOP (0-0-60)', priceCadTonne: dtnUsdStToCadTonne(507, ACTIVE_BOC_FX_USDCAD), usdShortTon: 507, asOf: '2026-12-25', classification: 'ESTIMATED' },
      uan: { name: 'UAN 28% (28-0-0)', priceCadTonne: dtnUsdStToCadTonne(429, ACTIVE_BOC_FX_USDCAD), usdShortTon: 429, asOf: '2026-12-25', classification: 'ESTIMATED' },
      ams: { name: 'Ammonium Sulphate (21-0-0-24)', priceCadTonne: 860, usdShortTon: null, asOf: '2026-12-25', classification: 'ESTIMATED' },
      esn: { name: 'ESN Controlled-Release (44-0-0)', priceCadTonne: 1210, usdShortTon: null, asOf: '2026-12-25', classification: 'ESTIMATED' },
      mesz: { name: 'MESZ (12-40-0-10S-1Zn)', priceCadTonne: 1690, usdShortTon: null, asOf: '2026-12-25', classification: 'ESTIMATED' },
      elemental_s: { name: 'Elemental Sulphur (0-0-0-90)', priceCadTonne: 920, usdShortTon: null, asOf: '2026-12-25', classification: 'ESTIMATED' },
    },
  };

  function parseObservationDate(dateStr) {
    if (!dateStr) return null;
    const s = String(dateStr).trim();
    const iso = s.match(/(\d{4}-\d{2}-\d{2})/);
    if (iso) {
      const d = new Date(`${iso[1]}T12:00:00Z`);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const parsed = new Date(s);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  /**
   * Classify data freshness using centralized rules.
   * Returns { status, label, tone, ageDays, isStale, observedDate, tooltip }.
   */
  function classifyFreshness(opts = {}) {
    const explicit = String(opts.classification || opts.freshnessStatus || '').toUpperCase();
    const now = opts.referenceDate ? parseObservationDate(opts.referenceDate) || new Date() : new Date();
    const obsDate = parseObservationDate(opts.observedDate || opts.date || opts.asOf);
    const ageDays = obsDate ? Math.max(0, Math.floor((now.getTime() - obsDate.getTime()) / 86400000)) : null;

    let code = 'HISTORICAL';
    if (explicit && FRESHNESS_LABELS[explicit]) {
      code = explicit;
    } else if (opts.isForecast) {
      code = 'FORECAST';
    } else if (opts.isUnverified || opts.verificationTier === 'user_submitted') {
      code = 'UNVERIFIED';
    } else if (opts.isEstimated || opts.verificationTier === 'estimated_index') {
      code = 'ESTIMATED';
    } else if (ageDays !== null) {
      if (ageDays <= 2) code = 'CURRENT';
      else if (ageDays <= 10) code = 'RECENT';
      else code = 'HISTORICAL';
    }

    const meta = FRESHNESS_LABELS[code] || FRESHNESS_LABELS.HISTORICAL;
    const staleThreshold = Number.isFinite(opts.staleAfterDays) ? opts.staleAfterDays : 14;
    const isStale = ageDays !== null && ageDays > staleThreshold && code !== 'FORECAST';
    return {
      status: meta.code,
      label: meta.label,
      tone: meta.tone,
      ageDays,
      isStale,
      observedDate: obsDate ? obsDate.toISOString().slice(0, 10) : String(opts.observedDate || opts.date || 'Unknown'),
      tooltip: `${meta.description}${ageDays !== null ? ` Observed ${ageDays}d ago.` : ''}`,
    };
  }

  function formatUnavailableObservation(lastVerifiedDate) {
    const dt = lastVerifiedDate ? String(lastVerifiedDate).trim() : 'not recorded';
    return `Data temporarily unavailable. Last verified observation: ${dt}.`;
  }

  function renderFreshnessBadgeHtml(opts = {}) {
    const info = classifyFreshness(opts);
    const toneClass =
      info.tone === 'success' ? 'bai-fresh-current' :
      info.tone === 'warning' ? 'bai-fresh-estimated' :
      info.tone === 'danger' ? 'bai-fresh-unverified' :
      info.tone === 'info' ? 'bai-fresh-recent' : 'bai-fresh-historical';
    const safeTitle = String(info.tooltip || '').replace(/"/g, '&quot;');
    const staleTag = info.isStale ? ' · STALE' : '';
    return `<span class="bai-fresh-badge ${toneClass}" title="${safeTitle}">${info.label}${staleTag}</span>`;
  }

  const PROVENANCE_BADGES = {
    official: { label: 'Official Gov / Exchange', cls: 'bai-prov-official', title: 'Published by an official Canadian government agency, Crown corporation, or regulated commodity exchange.' },
    industry: { label: 'Industry / Reported', cls: 'bai-prov-industry', title: 'Reported industry survey or market summary (e.g., Canfax, ABP, Western Producer, Kalibrate, PDQinfo) — confirm local SK cash quote.' },
    live: { label: 'Live Feed', cls: 'bai-prov-live', title: 'Fetched live from an authoritative public API (Bank of Canada Valet, ECCC/Open-Meteo, or RainViewer).' },
    fx_estimate: { label: 'U.S. Index (FX Est.)', cls: 'bai-prov-fx', title: 'Converted from a U.S. retail survey (DTN USD/short ton × active BoC FX × 1.10231). Local SK dealer basis varies.' },
    calculated: { label: 'Calculated Benchmark', cls: 'bai-prov-calc', title: 'Deterministically calculated from Saskatchewan Crop Planning Guide / StatCan inputs and active farm assumptions.' },
    community: { label: 'Farmer-Shared', cls: 'bai-prov-community', title: 'User-submitted local Saskatchewan observation — verify directly with the supplier.' },
  };

  function renderProvenanceBadgeHtml(tier = 'official', asOf = '') {
    const meta = PROVENANCE_BADGES[tier] || PROVENANCE_BADGES.official;
    const datePart = asOf ? ` <span class="bai-prov-date">· ${String(asOf).replace(/</g, '&lt;')}</span>` : '';
    return `<span class="bai-prov-badge ${meta.cls}" title="${meta.title}">${meta.label}${datePart}</span>`;
  }

  return {
    ADAPTER_REGISTRY,
    FRESHNESS_LABELS,
    PROVENANCE_BADGES,
    SHORT_TON_TO_METRIC_TONNE,
    dtnUsdStToCadTonne,
    CENTRAL_FERTILIZER_BENCHMARKS,
    collectHistoricalSeries,
    classifyFreshness,
    formatUnavailableObservation,
    renderFreshnessBadgeHtml,
    renderProvenanceBadgeHtml,
  };
});

