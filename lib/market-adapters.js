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
      tier: 'verified_official',
      requiresKey: false,
      extract(edition) {
        const rows = (edition && edition.crops && edition.crops.rows) || [];
        const asOf = (edition && edition.meta && edition.meta.id) || '';
        return rows.map((r) => {
          const text = String(r.skCash || r.cashBid || '');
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
            tier: 'verified_official',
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

  return {
    ADAPTER_REGISTRY,
    collectHistoricalSeries,
  };
});
