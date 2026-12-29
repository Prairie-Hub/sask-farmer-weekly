/* © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
 * Unified SCIC / Canadian Grain Commission (CGC) Official Crop Unit Converter
 * and Single Canonical Benchmark Resolver.
 *
 * Official test-weight sources:
 * - Saskatchewan Crop Insurance Corporation (SCIC): https://www.scic.ca/
 * - Canadian Grain Commission (CGC) Imperial Bushel Table: https://www.grainscanada.gc.ca/
 * Note: Canadian Oats use the Imperial 34 lb/bu standard (NOT US 32 lb/bu).
 */
(function (root) {
  'use strict';

  const LB_PER_TONNE = 2204.62262;
  const KG_PER_LB = 0.45359237;
  const STORAGE_KEY = 'balertwine_global_unit_v1';

  function makeSpec(id, label, lbPerBu, nativeUnit, opts) {
    const o = opts || {};
    const isLivestock = Boolean(o.isLivestock);
    const buPerTonne = !isLivestock && lbPerBu > 0 ? LB_PER_TONNE / lbPerBu : null;
    const kgPerBu = !isLivestock && lbPerBu > 0 ? lbPerBu * KG_PER_LB : null;
    return {
      id,
      label,
      lbPerBu: isLivestock ? null : lbPerBu,
      buPerTonne: buPerTonne != null ? Number(buPerTonne.toFixed(4)) : null,
      kgPerBu: kgPerBu != null ? Number(kgPerBu.toFixed(4)) : null,
      lbPerTonne: LB_PER_TONNE,
      nativeUnit: nativeUnit || 'bu',
      isLivestock,
      sourceNote: o.sourceNote || (isLivestock ? 'Live cattle weight basis (cwt = 100 lb)' : 'SCIC / CGC standard bushel weight'),
    };
  }

  const CROP_SPECS = {
    canola: makeSpec('canola', 'Canola (#1 Canada)', 50, 'bu'),
    cwrs: makeSpec('cwrs', 'CWRS Spring Wheat (13.5%)', 60, 'bu'),
    wheat: makeSpec('wheat', 'Spring Wheat (CWRS)', 60, 'bu'),
    cwrs_wheat: makeSpec('cwrs_wheat', 'CWRS Spring Wheat (13.5%)', 60, 'bu'),
    cpsr: makeSpec('cpsr', 'CPSR Wheat (11.5%)', 60, 'bu'),
    winter_wheat: makeSpec('winter_wheat', 'Winter Wheat', 60, 'bu'),
    durum: makeSpec('durum', 'CWAD Durum (#1)', 60, 'bu'),
    cwad: makeSpec('cwad', 'CWAD Durum (#1)', 60, 'bu'),
    barley: makeSpec('barley', 'Feed / Malt Barley', 48, 'bu'),
    oats: makeSpec('oats', 'Milling Oats (#2)', 34, 'bu', {
      sourceNote: 'Official Canadian Imperial bushel (34 lb/bu — NOT US 32 lb/bu)',
    }),
    peas: makeSpec('peas', 'Yellow / Dry Peas (#2)', 60, 'bu'),
    yellow_peas: makeSpec('yellow_peas', 'Yellow Peas (#2)', 60, 'bu'),
    green_peas: makeSpec('green_peas', 'Green Peas (#2)', 60, 'bu'),
    lentils: makeSpec('lentils', 'Red Lentils', 60, 'lb'),
    red_lentils: makeSpec('red_lentils', 'Red Lentils', 60, 'lb'),
    green_lentils: makeSpec('green_lentils', 'Large Green Lentils', 60, 'lb'),
    chickpeas: makeSpec('chickpeas', 'Chickpeas', 60, 'lb'),
    soybeans: makeSpec('soybeans', 'Soybeans', 60, 'bu'),
    fababeans: makeSpec('fababeans', 'Fababeans', 60, 'bu'),
    flax: makeSpec('flax', 'Brown Flax (#1 CW)', 56, 'bu'),
    flaxseed: makeSpec('flaxseed', 'Flaxseed (#1 CW)', 56, 'bu'),
    rye: makeSpec('rye', 'Fall Rye', 56, 'bu'),
    corn: makeSpec('corn', 'Grain Corn', 56, 'bu'),
    mustard: makeSpec('mustard', 'Yellow / Brown Mustard', 50, 'lb'),
    canaryseed: makeSpec('canaryseed', 'Canary Seed', 50, 'lb'),
    hemp: makeSpec('hemp', 'Hemp Seed', 44, 'lb'),
    feeder_steers: makeSpec('feeder_steers', 'Feeder Steers (SK)', null, 'cwt', { isLivestock: true }),
    feeder_calves: makeSpec('feeder_calves', 'Feeder Calves (SK)', null, 'cwt', { isLivestock: true }),
    fed_steers: makeSpec('fed_steers', 'Fed Slaughter Steers (SK)', null, 'cwt', { isLivestock: true }),
  };

  // Canonical deduplicated display list for SCIC / CGC reference tables & popovers
  const REFERENCE_TABLE = [
    CROP_SPECS.canola,
    CROP_SPECS.cwrs,
    CROP_SPECS.durum,
    CROP_SPECS.barley,
    CROP_SPECS.oats,
    CROP_SPECS.yellow_peas,
    CROP_SPECS.red_lentils,
    CROP_SPECS.chickpeas,
    CROP_SPECS.flax,
    CROP_SPECS.mustard,
    CROP_SPECS.canaryseed,
    CROP_SPECS.rye,
    CROP_SPECS.corn,
    CROP_SPECS.soybeans,
    CROP_SPECS.hemp,
  ];

  function resolveCropKey(nameOrId) {
    const raw = String(nameOrId || '').trim().toLowerCase();
    if (!raw) return 'canola';
    if (CROP_SPECS[raw]) return raw;
    if (/feeder\s*steer/i.test(raw)) return 'feeder_steers';
    if (/feeder\s*cal/i.test(raw)) return 'feeder_calves';
    if (/fed\s*(slaughter\s*)?steer/i.test(raw)) return 'fed_steers';
    if (/canola/i.test(raw)) return 'canola';
    if (/durum|cwad/i.test(raw)) return 'durum';
    if (/cpsr/i.test(raw)) return 'cpsr';
    if (/winter\s*wheat/i.test(raw)) return 'winter_wheat';
    if (/cwrs|spring\s*wheat|wheat/i.test(raw)) return 'cwrs';
    if (/barley/i.test(raw)) return 'barley';
    if (/\boats?\b/i.test(raw)) return 'oats';
    if (/green\s*pea/i.test(raw)) return 'green_peas';
    if (/pea/i.test(raw)) return 'yellow_peas';
    if (/green\s*lentil|lgl/i.test(raw)) return 'green_lentils';
    if (/lentil/i.test(raw)) return 'red_lentils';
    if (/chickpea/i.test(raw)) return 'chickpeas';
    if (/flax/i.test(raw)) return 'flax';
    if (/mustard/i.test(raw)) return 'mustard';
    if (/canary/i.test(raw)) return 'canaryseed';
    if (/soy/i.test(raw)) return 'soybeans';
    if (/faba/i.test(raw)) return 'fababeans';
    if (/rye/i.test(raw)) return 'rye';
    if (/corn/i.test(raw)) return 'corn';
    if (/hemp/i.test(raw)) return 'hemp';
    return 'canola';
  }

  function normalizeUnit(u) {
    const raw = String(u || '').trim().toLowerCase().replace(/^(cad|\$|usd)\s*\/\s*/, '').replace(/\s*\/\s*ac(re)?s?$/, '').trim();
    if (raw === 't' || raw === 'tonne' || raw === 'tonnes' || raw === 'mt' || raw === 'metric tonne' || raw === 'metric tonnes') return 't';
    if (raw === 'lb' || raw === 'lbs' || raw === 'pound' || raw === 'pounds') return 'lb';
    if (raw === 'cwt' || raw === 'hundredweight') return 'cwt';
    return 'bu';
  }

  function getSpec(cropKey) {
    return CROP_SPECS[resolveCropKey(cropKey)] || CROP_SPECS.canola;
  }

  function safeNum(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  /**
   * Convert commodity PRICE (e.g. $/bu, $/t, $/lb, $/cwt) using official SCIC/CGC crop weights.
   * For price: $/t = $/bu * buPerTonne; $/lb = $/bu / lbPerBu; $/cwt = $/lb * 100.
   */
  function convertPrice(value, fromUnit, toUnit, cropKey) {
    const num = safeNum(value);
    if (num == null) return null;
    const spec = getSpec(cropKey);
    const from = normalizeUnit(fromUnit);
    const to = normalizeUnit(toUnit);
    if (from === to) return num;

    if (spec.isLivestock) {
      // Livestock stays in $/cwt or $/lb (never converted to bushels/tonnes)
      if (from === 'cwt' && to === 'lb') return num / 100;
      if (from === 'lb' && to === 'cwt') return num * 100;
      return num;
    }

    const lbPerBu = spec.lbPerBu || 60;
    // Normalize to $/lb first for exact lossless round-trips
    let pricePerLb;
    if (from === 'lb') pricePerLb = num;
    else if (from === 'bu') pricePerLb = num / lbPerBu;
    else if (from === 't') pricePerLb = num / LB_PER_TONNE;
    else if (from === 'cwt') pricePerLb = num / 100;
    else pricePerLb = num / lbPerBu;

    if (to === 'lb') return pricePerLb;
    if (to === 'bu') return pricePerLb * lbPerBu;
    if (to === 't') return pricePerLb * LB_PER_TONNE;
    if (to === 'cwt') return pricePerLb * 100;
    return pricePerLb * lbPerBu;
  }

  /**
   * Convert crop YIELD / QUANTITY (e.g. bu/ac, t/ac, lb/ac) using official SCIC/CGC crop weights.
   * For yield: t/ac = bu/ac / buPerTonne; lb/ac = bu/ac * lbPerBu.
   */
  function convertYield(value, fromUnit, toUnit, cropKey) {
    const num = safeNum(value);
    if (num == null) return null;
    const spec = getSpec(cropKey);
    const from = normalizeUnit(fromUnit);
    const to = normalizeUnit(toUnit);
    if (from === to) return num;
    if (spec.isLivestock) return num;

    const lbPerBu = spec.lbPerBu || 60;
    let lbs;
    if (from === 'lb') lbs = num;
    else if (from === 'bu') lbs = num * lbPerBu;
    else if (from === 't') lbs = num * LB_PER_TONNE;
    else if (from === 'cwt') lbs = num * 100;
    else lbs = num * lbPerBu;

    if (to === 'lb') return lbs;
    if (to === 'bu') return lbs / lbPerBu;
    if (to === 't') return lbs / LB_PER_TONNE;
    if (to === 'cwt') return lbs / 100;
    return lbs / lbPerBu;
  }

  function effectivePriceUnit(unit, cropKey) {
    const spec = getSpec(cropKey);
    const u = normalizeUnit(unit);
    if (spec.isLivestock) return u === 'lb' ? 'lb' : 'cwt';
    return (u === 't' || u === 'lb' || u === 'bu') ? u : 'bu';
  }

  function unitLabel(unit, cropKey, prefix) {
    const u = effectivePriceUnit(unit, cropKey);
    if (prefix === 'CAD/') return `CAD/${u}`;
    if (prefix === '$/') return `$/${u}`;
    if (prefix === '/ac') return `${u}/ac`;
    return u;
  }

  function formatPrice(value, unit, cropKey, opts) {
    const num = safeNum(value);
    if (num == null) return 'N/A';
    const o = opts || {};
    const u = effectivePriceUnit(unit, cropKey);
    const dec = typeof o.decimals === 'number' ? o.decimals : (u === 'lb' ? 3 : 2);
    const neg = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString('en-CA', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
    const suffix = o.withUnit ? `/${u}` : '';
    return `${neg}$${formatted}${suffix}`;
  }

  function formatYield(value, unit, cropKey, opts) {
    const num = safeNum(value);
    if (num == null) return 'N/A';
    const o = opts || {};
    const u = effectivePriceUnit(unit, cropKey);
    const dec = typeof o.decimals === 'number' ? o.decimals : (u === 't' ? 2 : (u === 'lb' ? 0 : 1));
    const formatted = num.toLocaleString('en-CA', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
    const suffix = o.withUnit ? ` ${u}/ac` : '';
    return `${formatted}${suffix}`;
  }

  let _memUnit = 'bu';
  function getUnit() {
    try {
      if (root && root.localStorage) {
        const stored = root.localStorage.getItem(STORAGE_KEY);
        if (stored === 'bu' || stored === 't' || stored === 'lb') {
          _memUnit = stored;
          return stored;
        }
      }
    } catch { /* ignore storage errors */ }
    return _memUnit;
  }

  function setUnit(unit, opts) {
    const u = normalizeUnit(unit);
    const safeU = (u === 't' || u === 'lb' || u === 'bu') ? u : 'bu';
    const prev = _memUnit;
    _memUnit = safeU;
    try {
      if (root && root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, safeU);
      }
    } catch { /* ignore storage errors */ }
    const shouldEmit = !opts || opts.silent !== true;
    if (shouldEmit && typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
      try {
        root.dispatchEvent(new root.CustomEvent('baler:unitchange', { detail: { unit: safeU, previous: prev } }));
      } catch { /* ignore */ }
    }
    return safeU;
  }

  function parseDollarRange(text, fallbackLow, fallbackHigh) {
    const str = String(text || '');
    const m = str.match(/\$(\d+(?:\.\d+)?)\s*[–\-]\s*\$?(\d+(?:\.\d+)?)/);
    if (m) return [Number(m[1]), Number(m[2])];
    return [fallbackLow, fallbackHigh];
  }

  function avgNonNull(arr) {
    const vals = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }

  function parseFirstDollar(text, fallback) {
    const m = String(text || '').match(/\$([0-9]+(?:\.[0-9]+)?)/);
    return m ? Number(m[1]) : fallback;
  }

  /**
   * Single Canonical Benchmark Resolver reading directly from data/editions.json index 0.
   * Eliminates hardcoded drift across app.js, lib/baler-ai.js, equipment_npv.js, and /api/ai-chat.
   */
  function getCanonicalBenchmarks(edition) {
    const ed = edition || {};
    const cb = ed.cropBudgets || {};
    const cbList = Array.isArray(cb.crops) ? cb.crops : [];
    const byBudgetId = {};
    cbList.forEach((c) => {
      if (c && c.id) byBudgetId[String(c.id).toLowerCase()] = c;
    });

    const pdqQ = (ed.crops && ed.crops.pdqRegional && ed.crops.pdqRegional.quadrants) || {};
    const qKeys = ['nw', 'sw', 'ne', 'se'];
    const pdqRange = (field) => {
      const vals = qKeys.map((k) => pdqQ[k] && pdqQ[k][field]).filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return null;
      return { low: Math.min(...vals), high: Math.max(...vals), avg: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) };
    };

    const canolaR = pdqRange('canolaBu') || { low: 16.25, high: 16.48, avg: 16.36 };
    const cwrsR = pdqRange('cwrsBu') || { low: 8.04, high: 8.66, avg: 8.37 };
    const cwadR = pdqRange('cwadBu') || { low: 7.82, high: 7.91, avg: 7.85 };
    const peasR = pdqRange('peasBu') || { low: 10.20, high: 10.51, avg: 10.39 };

    const canolaBudget = (byBudgetId.canola && byBudgetId.canola.zones && byBudgetId.canola.zones.dark_brown) || { yield: 42, seed: 85, fert: 132, chem: 75, otherVar: 98, fixed: 165 };
    const cwrsBudget = (byBudgetId.cwrs && byBudgetId.cwrs.zones && byBudgetId.cwrs.zones.dark_brown) || { yield: 50, seed: 24, fert: 104, chem: 64, otherVar: 90, fixed: 165 };
    const peasBudget = (byBudgetId.peas && byBudgetId.peas.zones && byBudgetId.peas.zones.dark_brown) || { yield: 42, seed: 35, fert: 40, chem: 68, otherVar: 86, fixed: 165 };
    const barleyBudget = (byBudgetId.barley && byBudgetId.barley.zones && byBudgetId.barley.zones.dark_brown) || { yield: 70, seed: 20, fert: 92, chem: 55, otherVar: 88, fixed: 165 };
    const flaxBudget = (byBudgetId.flax && byBudgetId.flax.zones && byBudgetId.flax.zones.dark_brown) || { yield: 27, seed: 28, fert: 80, chem: 60, otherVar: 85, fixed: 165 };
    const lentilBudget = (byBudgetId.lentils && byBudgetId.lentils.zones && byBudgetId.lentils.zones.dark_brown) || { yield: 1650, seed: 32, fert: 36, chem: 78, otherVar: 86, fixed: 165 };

    const cropSpot = (id, fb) => {
      const item = byBudgetId[id];
      return item && typeof item.currentBid === 'number' && Number.isFinite(item.currentBid) ? item.currentBid : fb;
    };

    const canolaSpotBu = cropSpot('canola', canolaR.avg);
    const cwrsSpotBu = cropSpot('cwrs', cwrsR.avg);
    const peasSpotBu = cropSpot('peas', peasR.avg);
    const barleySpotBu = cropSpot('barley', 5.00);
    const flaxSpotBu = cropSpot('flax', 16.50);
    const redLentilSpotLb = cropSpot('lentils', 0.22);
    const durumSpotBu = cwadR.avg;
    const oatsSpotBu = 4.75;

    const rrZones = (ed.rentalRates && Array.isArray(ed.rentalRates.zones)) ? ed.rentalRates.zones : [];
    const zoneRent = {};
    rrZones.forEach((z) => {
      if (z && z.zone) {
        zoneRent[z.zone] = {
          low: Number(z.rentLow) || 0,
          avg: Number(z.rentAvg) || 0,
          high: Number(z.rentHigh) || 0,
        };
      }
    });
    if (!zoneRent.brown) zoneRent.brown = { low: 55, avg: 65, high: 75 };
    if (!zoneRent.dark_brown) zoneRent.dark_brown = { low: 75, avg: 90, high: 105 };
    if (!zoneRent.black) zoneRent.black = { low: 95, avg: 115, high: 135 };

    // Extract SK Guide 2026-27 custom fieldwork rates by soil zone from rentalRates.machineryRentals
    const machList = (ed.rentalRates && Array.isArray(ed.rentalRates.machineryRentals)) ? ed.rentalRates.machineryRentals : [];
    const findMach = (pat) => machList.find((m) => pat.test(String(m.operation || '')));
    const combRow = findMach(/rotary combining/i);
    const drillRow = findMach(/independent openers/i) || findMach(/air drill/i);
    const sprayRow = findMach(/high-clearance spraying/i);
    const swathRow = findMach(/draper swathing/i);

    const parseZoneRates = (row, fbBrown, fbDb, fbBlack) => ({
      brown: row ? parseFirstDollar(row.brownLow, fbBrown) : fbBrown,
      dark_brown: row ? parseFirstDollar(row.darkBrownMid, fbDb) : fbDb,
      black: row ? parseFirstDollar(row.blackHigh, fbBlack) : fbBlack,
    });

    const customRates = {
      combine: parseZoneRates(combRow, 44.79, 48.48, 54.83),
      air_drill: parseZoneRates(drillRow, 33.84, 37.31, 43.82),
      sprayer: parseZoneRates(sprayRow, 9.34, 9.56, 9.78),
      swather: parseZoneRates(swathRow, 12.62, 13.27, 15.84),
      baler: { brown: 24.00, dark_brown: 26.00, black: 28.00 }, // Large square bale custom ref (~$22/bale)
    };

    const primeRate = (ed.prime_rate && typeof ed.prime_rate.rate === 'number') ? ed.prime_rate.rate : 4.95;
    const locRate = (ed.prime_rate && typeof ed.prime_rate.locRate === 'number') ? ed.prime_rate.locRate : 5.45;
    const equipmentLoanApr = 6.45; // Canonical SK equipment financing benchmark
    const skGuideInterest = 6.25; // SK 2026-27 Custom & Rental Guide printed rate

    const retailDiesel = (ed.sk_diesel && typeof ed.sk_diesel.retailCadLitre === 'number') ? ed.sk_diesel.retailCadLitre : 1.91;
    const markedFarmDiesel = (ed.sk_diesel && typeof ed.sk_diesel.markedFarmEst === 'number')
      ? ed.sk_diesel.markedFarmEst
      : Number(Math.max(1.10, retailDiesel - 0.15).toFixed(2));
    const skGuideDieselRef = 1.257; // SK 2026-27 Guide printed diesel reference (clearly labeled separate from live pump)

    const iceMarTonne = (ed.ice_canola_par && typeof ed.ice_canola_par.futuresCadTonne === 'number')
      ? ed.ice_canola_par.futuresCadTonne
      : 789.10;
    const cadPerUsd = (ed.cad_usd && typeof ed.cad_usd.cadPerUsd === 'number') ? ed.cad_usd.cadPerUsd : 1.4339;
    const ureaCadTonne = Number(cb.ureaCadTonne) || 1005;
    const mapCadTonne = Number(cb.mapCadTonne) || 1589;

    const crops = {
      Canola: {
        id: 'canola',
        yield: canolaBudget.yield,
        price: canolaSpotBu,
        rangeLow: canolaR.low,
        rangeHigh: canolaR.high,
        seed: canolaBudget.seed,
        fert: canolaBudget.fert,
        chem: canolaBudget.chem,
        fuel: 28,
        ins: 22,
        other: canolaBudget.otherVar - 50 > 0 ? canolaBudget.otherVar - 50 : 48,
        mach: 58,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 50,
      },
      'CWRS Wheat': {
        id: 'cwrs',
        yield: cwrsBudget.yield,
        price: cwrsSpotBu,
        rangeLow: cwrsR.low,
        rangeHigh: cwrsR.high,
        seed: cwrsBudget.seed,
        fert: cwrsBudget.fert,
        chem: cwrsBudget.chem,
        fuel: 25,
        ins: 19,
        other: 46,
        mach: 54,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 60,
      },
      'CWAD Durum': {
        id: 'durum',
        yield: 46,
        price: durumSpotBu,
        rangeLow: cwadR.low,
        rangeHigh: cwadR.high,
        summerDeferredBid: 9.00,
        seed: 28,
        fert: 98,
        chem: 60,
        fuel: 25,
        ins: 20,
        other: 45,
        mach: 54,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 60,
      },
      'Yellow Peas': {
        id: 'peas',
        yield: peasBudget.yield,
        price: peasSpotBu,
        rangeLow: peasR.low,
        rangeHigh: peasR.high,
        seed: peasBudget.seed,
        fert: peasBudget.fert,
        chem: peasBudget.chem,
        fuel: 24,
        ins: 18,
        other: 44,
        mach: 52,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 60,
      },
      'Red Lentils': {
        id: 'lentils',
        yield: lentilBudget.yield, // lb/ac
        price: redLentilSpotLb, // $/lb ($13.20/bu @ 60 lb/bu)
        rangeLow: 0.22,
        rangeHigh: 0.24,
        lglNote: 'Large Green Lentils #2 $0.30/lb (#1 $0.32/lb)',
        seed: lentilBudget.seed,
        fert: lentilBudget.fert,
        chem: lentilBudget.chem,
        fuel: 23,
        ins: 18,
        other: 45,
        mach: 50,
        labour: 17,
        unit: 'lb',
        nativeUnit: 'lb',
        lbPerBu: 60,
      },
      'Feed Barley': {
        id: 'barley',
        yield: barleyBudget.yield,
        price: barleySpotBu,
        rangeLow: 5.00,
        rangeHigh: 5.25,
        seed: barleyBudget.seed,
        fert: barleyBudget.fert,
        chem: barleyBudget.chem,
        fuel: 24,
        ins: 16,
        other: 48,
        mach: 50,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 48,
      },
      'Milling Oats': {
        id: 'oats',
        yield: 95,
        price: oatsSpotBu,
        rangeLow: 4.50,
        rangeHigh: 5.00,
        seed: 21,
        fert: 82,
        chem: 42,
        fuel: 23,
        ins: 15,
        other: 40,
        mach: 49,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 34,
      },
      Flaxseed: {
        id: 'flax',
        yield: flaxBudget.yield,
        price: flaxSpotBu,
        rangeLow: 16.00,
        rangeHigh: 17.00,
        seed: flaxBudget.seed,
        fert: flaxBudget.fert,
        chem: flaxBudget.chem,
        fuel: 22,
        ins: 16,
        other: 47,
        mach: 48,
        labour: 17,
        unit: 'bu',
        nativeUnit: 'bu',
        lbPerBu: 56,
      },
    };

    const pdqSummary = {
      nw: pdqQ.nw || {},
      sw: pdqQ.sw || {},
      ne: pdqQ.ne || {},
      se: pdqQ.se || {},
    };

    const cropById = {
      canola: { spot: canolaSpotBu, low: canolaR.low, high: canolaR.high, unit: 'bu', label: 'Canola (#1 Canada)' },
      cwrs: { spot: cwrsSpotBu, low: cwrsR.low, high: cwrsR.high, unit: 'bu', label: 'CWRS Spring Wheat (13.5%)' },
      durum: { spot: durumSpotBu, low: cwadR.low, high: cwadR.high, unit: 'bu', label: 'CWAD Durum (#1 Spot)', summerBid: 9.00 },
      peas: { spot: peasSpotBu, low: peasR.low, high: peasR.high, unit: 'bu', label: 'Yellow Peas (#2)' },
      lentils: { spot: redLentilSpotLb, low: 0.22, high: 0.24, unit: 'lb', label: 'Red Lentils (Spot)' },
      barley: { spot: barleySpotBu, low: 5.00, high: 5.25, unit: 'bu', label: 'Feed Barley' },
      oats: { spot: oatsSpotBu, low: 4.50, high: 5.00, unit: 'bu', label: 'Milling Oats (#2)' },
      flax: { spot: flaxSpotBu, low: 16.00, high: 17.00, unit: 'bu', label: 'Brown Flax (#1 CW)' },
    };

    return {
      asOf: (ed.crops && ed.crops.pdqRegional && ed.crops.pdqRegional.asOf) || (ed.meta && ed.meta.id) || '2026-12-23',
      issueDate: (ed.meta && ed.meta.id) || '2026-12-28',
      crops,
      cropById,
      pdqSummary,
      zoneRent,
      customRates,
      rates: {
        primeRate,
        locRate,
        equipmentLoanApr,
        skGuideInterest,
        operatorWageGuide: 28.00,
      },
      fuel: {
        clearRetailDiesel: retailDiesel,
        markedFarmDiesel,
        skGuideDieselRef,
      },
      fertilizer: {
        ureaCadTonne,
        mapCadTonne,
        nh3CadTonne: 1596,
        uanCadTonne: 678,
      },
      fx: {
        cadPerUsd,
      },
      iceMarTonne,
      avgNonNull,
      parseDollarRange,
    };
  }

  const API = {
    LB_PER_TONNE,
    KG_PER_LB,
    STORAGE_KEY,
    CROP_SPECS,
    REFERENCE_TABLE,
    resolveCropKey,
    normalizeUnit,
    getSpec,
    convertPrice,
    convertYield,
    effectivePriceUnit,
    unitLabel,
    formatPrice,
    formatYield,
    getUnit,
    setUnit,
    getCanonicalBenchmarks,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = API;
  }
  root.BalerUnits = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
