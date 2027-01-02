// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Saskatchewan Livestock & Herd Enterprise Engine (/src/economics/livestock/index.js).
// Supports Cow-Calf, Backgrounding / Stocker, and Feedlot Finishing with live SLS/Canfax
// benchmarks, SCIC LPI price floors, Feeder Assoc. financing, non-double-counted home-grown
// feed tracking, and exact 12-month cash inflow/outflow schedules.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsLivestock = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  const MONTH_KEYS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const LB_PER_TONNE = 2204.62262;
  const LB_PER_BARLEY_BU = 48;

  // Fallback verified Dec 2026 SK SLS / Canfax / SCIC LPI benchmarks
  const DEFAULT_SLS_POINTS = [
    { weightLb: 300, steerLb: 7.20, heiferLb: 7.21 },
    { weightLb: 400, steerLb: 7.45, heiferLb: 6.41 },
    { weightLb: 500, steerLb: 6.47, heiferLb: 5.71 },
    { weightLb: 600, steerLb: 5.64, heiferLb: 4.96 },
    { weightLb: 700, steerLb: 5.21, heiferLb: 4.69 },
    { weightLb: 800, steerLb: 4.46, heiferLb: 4.20 },
    { weightLb: 900, steerLb: 4.13, heiferLb: 4.01 },
    { weightLb: 1000, steerLb: 3.73, heiferLb: 3.89 },
  ];

  function parseRangeMid(str, fallback) {
    if (typeof str === 'number' && Number.isFinite(str)) return str;
    const raw = String(str || '').replace(/,/g, '');
    const nums = (raw.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number).filter(Number.isFinite);
    if (!nums.length) return fallback;
    if (nums.length === 1) return round2(nums[0]);
    return round2((nums[0] + nums[1]) / 2);
  }

  function deriveLiveCattleBenchmarks(edition) {
    const live = edition && edition.livestock && typeof edition.livestock === 'object' ? edition.livestock : {};
    const slsRaw = Array.isArray(live.slsWeights) ? live.slsWeights : [];
    let slsPoints = slsRaw
      .map((row) => {
        const wMatch = String(row.weight || '').match(/([0-9]{3,4})/);
        const weightLb = wMatch ? Number(wMatch[1]) : 0;
        const fb = DEFAULT_SLS_POINTS.find((d) => d.weightLb === weightLb) || DEFAULT_SLS_POINTS[3];
        return {
          weightLb,
          steerLb: parseRangeMid(row.steers, fb.steerLb),
          heiferLb: parseRangeMid(row.heifers, fb.heiferLb),
        };
      })
      .filter((p) => p.weightLb >= 250 && p.weightLb <= 1200)
      .sort((a, b) => a.weightLb - b.weightLb);

    if (slsPoints.length < 2) slsPoints = DEFAULT_SLS_POINTS.map((p) => ({ ...p }));

    const bms = Array.isArray(live.benchmarks) ? live.benchmarks : [];
    const findBm = (re) => bms.find((b) => re.test(String(b.label || '')));

    let fedRailCwt = 485.0;
    let fedLiveCwt = 285.0;
    const fedRailBm = findBm(/AB Direct Fed/i);
    if (fedRailBm) {
      const m = String(fedRailBm.value || '').match(/\$([0-9]{3}(?:\.[0-9]+)?)\s*\/cwt/i);
      if (m) fedRailCwt = round2(Number(m[1]));
    }
    const fedLiveBm = findBm(/Official Canfax Avg/i);
    if (fedLiveBm) {
      const m = String(fedLiveBm.value || '').match(/\$([0-9]{3}(?:\.[0-9]+)?)\s*\/cwt/i);
      if (m) fedLiveCwt = round2(Number(m[1]) + (String(fedLiveBm.value).includes('upper') ? 5 : 0));
    }

    let cullCowLb = 2.05;
    const cullBm = findBm(/Cull Cows/i);
    if (cullBm) {
      const m = String(cullBm.value || '').match(/\$([0-9]\.[0-9]{2})\s*[–-]\s*\$([0-9]\.[0-9]{2})\/lb/i);
      if (m) cullCowLb = round2((Number(m[1]) + Number(m[2])) / 2);
    }

    let lpiFeederCwt = 438.0;
    let lpiFedCwt = 302.0;
    const lpiBm = findBm(/LPI Coverage Index/i);
    if (lpiBm) {
      const v = String(lpiBm.value || '');
      const mf = v.match(/Feeder\s*\$([0-9]{3})/i);
      const md = v.match(/Fed\s*\$([0-9]{3})/i);
      if (mf) lpiFeederCwt = Number(mf[1]);
      if (md) lpiFedCwt = Number(md[1]);
    }
    const lpiCalfCwt = round2(Math.max(lpiFeederCwt * 1.28, 540));

    let feedBarleyBu = 5.00;
    const cropRows = (edition && edition.crops && Array.isArray(edition.crops.rows)) ? edition.crops.rows : [];
    const barleyRow = cropRows.find((r) => /feed\s*barley|barley/i.test(String(r.crop || r.commodity || '')));
    if (barleyRow) {
      const m = String(barleyRow.cashBid || barleyRow.bid || '').match(/\$([0-9]+(?:\.[0-9]+)?)/);
      if (m) {
        const val = Number(m[1]);
        if (val >= 2.5 && val <= 12) feedBarleyBu = round2(val);
      }
    }

    const locRatePct = (edition && edition.prime_rate && Number.isFinite(Number(edition.prime_rate.locRate)))
      ? round2(Number(edition.prime_rate.locRate))
      : 5.45;

    const specialtyBenchmarks = deriveLiveSpecialtyBenchmarks(edition);

    return {
      sourceSummary: String(live.summaryDate || 'Canfax / SLS Dec 2026 Benchmarks'),
      asOf: (edition && edition.meta && edition.meta.id) || '2026-12-28',
      slsPoints,
      cullCowLb,
      fedLiveCwt,
      fedRailCwt,
      lpiCalfCwt,
      lpiFeederCwt,
      lpiFedCwt,
      feedBarleyBu,
      tameHayTonne: 140,
      strawTonne: 60,
      locRatePct,
      specialtyBenchmarks,
    };
  }

  const SPECIALTY_SPECIES_DEFAULTS = {
    goats: { species: 'Goats', hayLbPerDay: 3.8, barleyLbPerDay: 0.8, vetMineralPerHead: 14, yardagePerHead: 12, labourRepairsPerHead: 22, pastureCostPerHead: 12, truckingPerSold: 12, marketLb: 3.45, heavyMarketLb: 3.05, breedingFemaleHd: 310, breedingMaleHd: 420, source: 'Beaver Hill / Johnstone SK', saleDate: 'Dec 21, 2026' },
    sheep: { species: 'Sheep', hayLbPerDay: 4.0, barleyLbPerDay: 0.9, vetMineralPerHead: 14, yardagePerHead: 12, labourRepairsPerHead: 22, pastureCostPerHead: 12, truckingPerSold: 12, marketLb: 3.05, heavyMarketLb: 2.78, breedingFemaleHd: 265, breedingMaleHd: 450, source: 'Beaver Hill / Johnstone SK', saleDate: 'Dec 21, 2026' },
    hogs: { species: 'Hogs', hayLbPerDay: 0, barleyLbPerDay: 5.5, vetMineralPerHead: 12, yardagePerHead: 18, labourRepairsPerHead: 18, pastureCostPerHead: 0, truckingPerSold: 10, marketLb: 0.85, heavyMarketLb: 0.85, breedingFemaleHd: 420, breedingMaleHd: 650, source: 'Sask Pork / AAFC Western', saleDate: 'Dec 2026' },
    bison: { species: 'Bison', hayLbPerDay: 24, barleyLbPerDay: 2.0, vetMineralPerHead: 38, yardagePerHead: 45, labourRepairsPerHead: 75, pastureCostPerHead: 110, truckingPerSold: 55, marketLb: 2.18, heavyMarketLb: 2.18, breedingFemaleHd: 2600, breedingMaleHd: 3800, source: 'Canadian Bison Assoc.', saleDate: 'Dec 2026' },
    ostriches: { species: 'Ostriches', hayLbPerDay: 4.0, barleyLbPerDay: 2.5, vetMineralPerHead: 22, yardagePerHead: 30, labourRepairsPerHead: 35, pastureCostPerHead: 25, truckingPerSold: 35, marketLb: 5.23, heavyMarketLb: 5.23, breedingFemaleHd: 1150, breedingMaleHd: 1250, source: 'SK Direct-Market Ref', saleDate: 'Q4 2026' },
    alpacas: { species: 'Alpacas', hayLbPerDay: 3.5, barleyLbPerDay: 0.5, vetMineralPerHead: 25, yardagePerHead: 22, labourRepairsPerHead: 28, pastureCostPerHead: 20, truckingPerSold: 25, marketLb: 4.64, heavyMarketLb: 4.64, breedingFemaleHd: 650, breedingMaleHd: 750, source: 'SK Exotic / Direct Ref', saleDate: 'Q4 2026' },
    poultry: { species: 'Poultry', hayLbPerDay: 0, barleyLbPerDay: 0.25, vetMineralPerHead: 2, yardagePerHead: 2, labourRepairsPerHead: 3, pastureCostPerHead: 0, truckingPerSold: 2, marketLb: 3.00, heavyMarketLb: 3.00, breedingFemaleHd: 18, breedingMaleHd: 18, source: 'SK Small-Flock Ref', saleDate: 'Q4 2026' },
    horses: { species: 'Horses', hayLbPerDay: 24, barleyLbPerDay: 2.0, vetMineralPerHead: 65, yardagePerHead: 95, labourRepairsPerHead: 120, pastureCostPerHead: 140, truckingPerSold: 65, marketLb: 2.55, heavyMarketLb: 2.55, breedingFemaleHd: 2800, breedingMaleHd: 3200, source: 'Johnstone Horse Ref', saleDate: 'Q4 2026' },
  };

  function resolveSpecialtyKey(species, name = '') {
    const hay = `${String(species || '')} ${String(name || '')}`.toLowerCase();
    if (/goat|doe|buck|wether|kid|doeling|buckling|nann|bill/.test(hay)) return 'goats';
    if (/sheep|lamb|ewe|ram/.test(hay)) return 'sheep';
    if (/hog|pig|sow|gilt|boar|swine/.test(hay)) return 'hogs';
    if (/bison|buffalo/.test(hay)) return 'bison';
    if (/ostrich|emu/.test(hay)) return 'ostriches';
    if (/alpaca|llama/.test(hay)) return 'alpacas';
    if (/poultry|chicken|hen|broiler|turkey|duck|goose/.test(hay)) return 'poultry';
    if (/horse|mare|gelding|stallion|colt|foal|equine/.test(hay)) return 'horses';
    return null;
  }

  function deriveLiveSpecialtyBenchmarks(edition) {
    const raw = (edition && edition.livestock && Array.isArray(edition.livestock.specialtyBenchmarks))
      ? edition.livestock.specialtyBenchmarks
      : [];
    return raw.map((r) => ({ ...r }));
  }

  function lookupSpecialtyLivestockBenchmark(group = {}, benchmarks = null) {
    const spKey = resolveSpecialtyKey(group.species, group.name);
    if (!spKey) return null;
    const def = SPECIALTY_SPECIES_DEFAULTS[spKey];
    const list = Array.isArray(benchmarks)
      ? benchmarks
      : (benchmarks && Array.isArray(benchmarks.specialtyBenchmarks) ? benchmarks.specialtyBenchmarks : []);
    const role = String(group.role || '').toLowerCase() === 'breeding' ? 'breeding' : 'market';
    const sex = String(group.sex || '').toLowerCase();
    const nm = String(group.name || '').toLowerCase();
    const wt = nonNeg(group.weightLb, 120);
    const isMale = sex === 'bull' || /\b(?:buck|ram|boar|stallion|billy|billies)\b/.test(nm);
    const spRows = list.filter((r) => String(r.species || '').toLowerCase() === spKey);

    let matchedRow = null;
    if (role === 'breeding' && (spKey === 'goats' || spKey === 'sheep')) {
      matchedRow = isMale
        ? spRows.find((r) => /buck|ram/i.test(r.category))
        : spRows.find((r) => /doe|ewe/i.test(r.category));
    } else if (role === 'market' && (spKey === 'goats' || spKey === 'sheep')) {
      matchedRow = wt >= 70
        ? spRows.find((r) => /heavy|slaughter/i.test(r.category))
        : spRows.find((r) => /light|feeder|market kid/i.test(r.category));
    } else {
      matchedRow = spRows[0] || null;
    }

    const preferHead = (role === 'breeding' || spKey === 'ostriches' || spKey === 'alpacas' || spKey === 'poultry' || spKey === 'horses' || spKey === 'bison');
    if (matchedRow) {
      const pLb = nonNeg(matchedRow.pricePerLb, preferHead ? 0 : def.marketLb);
      const pHd = nonNeg(matchedRow.pricePerHead, preferHead ? (isMale ? def.breedingMaleHd : def.breedingFemaleHd) : round2(wt * pLb));
      const shortSrc = String(matchedRow.source || def.source).replace(/\s*\(.*?\)/g, '').trim();
      const shortDate = String(matchedRow.saleDate || def.saleDate).replace(/,?\s*20\d{2}/, '').trim();
      return {
        speciesKey: spKey,
        species: def.species,
        unit: preferHead ? 'head' : 'lb',
        pricePerLb: pLb,
        pricePerHead: pHd,
        source: matchedRow.source || def.source,
        saleDate: matchedRow.saleDate || def.saleDate,
        label: preferHead
          ? `${shortSrc} ${shortDate} · $${Math.round(pHd).toLocaleString()}/hd`
          : `${shortSrc} ${shortDate} · $${pLb.toFixed(2)}/lb`,
        feedDefaults: {
          hayLbPerDay: def.hayLbPerDay,
          barleyLbPerDay: def.barleyLbPerDay,
          vetMineralPerHead: def.vetMineralPerHead,
          yardagePerHead: def.yardagePerHead,
          labourRepairsPerHead: def.labourRepairsPerHead,
          pastureCostPerHead: def.pastureCostPerHead,
          truckingPerSold: def.truckingPerSold,
        },
      };
    }

    const fallbackLb = wt >= 70 ? def.heavyMarketLb : def.marketLb;
    const fallbackHd = isMale ? def.breedingMaleHd : def.breedingFemaleHd;
    const shortDate = String(def.saleDate).replace(/,?\s*20\d{2}/, '').trim();
    return {
      speciesKey: spKey,
      species: def.species,
      unit: preferHead ? 'head' : 'lb',
      pricePerLb: fallbackLb,
      pricePerHead: fallbackHd,
      source: def.source,
      saleDate: def.saleDate,
      label: preferHead
        ? `${def.source} ${shortDate} · $${Math.round(fallbackHd).toLocaleString()}/hd`
        : `${def.source} ${shortDate} · $${fallbackLb.toFixed(2)}/lb`,
      feedDefaults: {
        hayLbPerDay: def.hayLbPerDay,
        barleyLbPerDay: def.barleyLbPerDay,
        vetMineralPerHead: def.vetMineralPerHead,
        yardagePerHead: def.yardagePerHead,
        labourRepairsPerHead: def.labourRepairsPerHead,
        pastureCostPerHead: def.pastureCostPerHead,
        truckingPerSold: def.truckingPerSold,
      },
    };
  }

  function lookupSlsPricePerLb(weightLb, sex = 'steer', benchmarks = null) {
    const bm = benchmarks && Array.isArray(benchmarks.slsPoints) && benchmarks.slsPoints.length >= 2
      ? benchmarks
      : deriveLiveCattleBenchmarks(null);
    const pts = bm.slsPoints;
    const w = Math.max(250, Math.min(1200, num(weightLb, 600)));
    const key = String(sex || 'steer').toLowerCase().startsWith('h') ? 'heiferLb' : 'steerLb';

    if (w <= pts[0].weightLb) return round2(pts[0][key]);
    if (w >= pts[pts.length - 1].weightLb) {
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const slope = (last[key] - prev[key]) / Math.max(1, last.weightLb - prev.weightLb);
      return round2(Math.max(1.8, last[key] + slope * (w - last.weightLb)));
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (w >= a.weightLb && w <= b.weightLb) {
        const frac = (w - a.weightLb) / Math.max(1, b.weightLb - a.weightLb);
        return round2(a[key] + frac * (b[key] - a[key]));
      }
    }
    return round2(pts[3][key]);
  }

  const LIVESTOCK_TEMPLATES = {
    cow_calf: {
      id: 'live_cow_calf_1',
      type: 'cow_calf',
      name: 'Cow-Calf Herd',
      headCount: 80,
      calfCropPct: 90,
      steerWeanLb: 575,
      heiferWeanLb: 535,
      replaceRetainPct: 14,
      cullRatePct: 14,
      cullWeightLb: 1350,
      saleMonth: 10,
      splitSaleNextMonth: true,
      steerPriceLb: null,
      heiferPriceLb: null,
      cullPriceLb: null,
      winterFeedDays: 190,
      hayLbPerDay: 32,
      hayPriceTonne: 140,
      homeGrownFeedPct: 70,
      rentedPasturePct: 45,
      pastureAumRate: 38,
      grazingMonths: 5,
      vetPerHead: 48,
      mineralPerHead: 52,
      bullCostPerHead: 75,
      truckingCommPerSold: 42,
      yardageLabourPerHead: 95,
      lpiEnabled: true,
      lpiPremiumPerHead: 28,
      lpiFloorCwt: 560,
      financingPct: 0,
      interestRatePct: 5.45,
      herdDepPerHead: 85,
    },
    backgrounding: {
      id: 'live_background_1',
      type: 'backgrounding',
      name: 'Backgrounding Steers',
      headCount: 120,
      purchaseWeightLb: 560,
      targetSaleWeightLb: 865,
      adgLbDay: 2.1,
      deathLossPct: 1.5,
      placementMonth: 11,
      saleMonth: 4,
      purchasePriceLb: null,
      salePriceLb: null,
      barleyLbPerDay: 7.5,
      hayLbPerDay: 14,
      barleyPriceBu: 5.00,
      hayPriceTonne: 140,
      homeGrownFeedPct: 60,
      yardagePerDay: 0.65,
      vetPerHead: 28,
      truckingCommPerSold: 48,
      lpiEnabled: true,
      lpiPremiumPerHead: 26,
      lpiFloorCwt: 438,
      feederAssocFinanced: true,
      depositPct: 5,
      interestRatePct: 5.45,
    },
    feedlot: {
      id: 'live_feedlot_1',
      type: 'feedlot',
      name: 'Feedlot Finishing',
      headCount: 100,
      purchaseWeightLb: 850,
      targetSaleWeightLb: 1395,
      adgLbDay: 3.2,
      deathLossPct: 1.2,
      placementMonth: 11,
      saleMonth: 5,
      dressPct: 60,
      priceBasis: 'live',
      purchasePriceLb: null,
      salePriceCwt: null,
      barleyLbPerDay: 20,
      hayLbPerDay: 7,
      barleyPriceBu: 5.00,
      hayPriceTonne: 140,
      homeGrownFeedPct: 50,
      yardagePerDay: 0.75,
      vetPerHead: 32,
      truckingCommPerSold: 55,
      lpiEnabled: true,
      lpiPremiumPerHead: 32,
      lpiFloorCwt: 302,
      feederAssocFinanced: true,
      depositPct: 5,
      interestRatePct: 5.45,
    },
  };

  function createLivestockEnterprise(type = 'cow_calf', overrides = {}, benchmarks = null) {
    const validType = LIVESTOCK_TEMPLATES[type] ? type : 'cow_calf';
    const bm = benchmarks || deriveLiveCattleBenchmarks(null);
    const tpl = { ...LIVESTOCK_TEMPLATES[validType] };
    tpl.id = overrides.id || `live_${validType}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`;
    if (tpl.interestRatePct == null) tpl.interestRatePct = bm.locRatePct;
    if (validType === 'cow_calf') {
      tpl.hayPriceTonne = bm.tameHayTonne;
      tpl.lpiFloorCwt = bm.lpiCalfCwt;
    } else if (validType === 'backgrounding') {
      tpl.barleyPriceBu = bm.feedBarleyBu;
      tpl.hayPriceTonne = bm.tameHayTonne;
      tpl.lpiFloorCwt = bm.lpiFeederCwt;
    } else {
      tpl.barleyPriceBu = bm.feedBarleyBu;
      tpl.hayPriceTonne = bm.tameHayTonne;
      tpl.lpiFloorCwt = bm.lpiFedCwt;
    }
    return { ...tpl, ...overrides, type: validType };
  }

  const CATTLE_CLASS_TEMPLATES = {
    cow: {
      animalClass: 'cow',
      name: 'Bred Cows',
      headCount: 80,
      sex: 'cow',
      ageMonths: 48,
      weightLb: 1350,
      role: 'breeding',
      saleMonth: 10,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: false,
      hayLbPerDay: 32,
      barleyLbPerDay: 0,
      vetMineralPerHead: 95,
      yardagePerHead: 90,
      labourRepairsPerHead: 85,
      pastureCostPerHead: 95,
      assetValuePerHead: 3250,
    },
    calf: {
      animalClass: 'calf',
      name: 'Weaned Calves',
      headCount: 62,
      sex: 'mixed',
      ageMonths: 7,
      weightLb: 560,
      role: 'market',
      saleMonth: 10,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: true,
      hayLbPerDay: 0,
      barleyLbPerDay: 0,
      vetMineralPerHead: 22,
      yardagePerHead: 15,
      labourRepairsPerHead: 18,
      pastureCostPerHead: 0,
      assetValuePerHead: null,
    },
    bull: {
      animalClass: 'bull',
      name: 'Herd Bulls',
      headCount: 3,
      sex: 'bull',
      ageMonths: 36,
      weightLb: 2050,
      role: 'breeding',
      saleMonth: 11,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: false,
      hayLbPerDay: 40,
      barleyLbPerDay: 2,
      vetMineralPerHead: 120,
      yardagePerHead: 110,
      labourRepairsPerHead: 95,
      pastureCostPerHead: 115,
      assetValuePerHead: 6800,
    },
    replacement_heifer: {
      animalClass: 'replacement_heifer',
      name: 'Replacement Heifers',
      headCount: 11,
      sex: 'heifer',
      ageMonths: 15,
      weightLb: 925,
      role: 'breeding',
      saleMonth: 10,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: false,
      hayLbPerDay: 24,
      barleyLbPerDay: 4,
      vetMineralPerHead: 65,
      yardagePerHead: 70,
      labourRepairsPerHead: 65,
      pastureCostPerHead: 75,
      assetValuePerHead: 2950,
    },
    backgrounder: {
      animalClass: 'backgrounder',
      name: 'Backgrounding / Yearlings',
      headCount: 100,
      sex: 'steer',
      ageMonths: 11,
      weightLb: 865,
      role: 'market',
      saleMonth: 4,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: true,
      hayLbPerDay: 14,
      barleyLbPerDay: 7.5,
      vetMineralPerHead: 32,
      yardagePerHead: 95,
      labourRepairsPerHead: 55,
      pastureCostPerHead: 0,
      purchaseWeightLb: 560,
      assetValuePerHead: null,
    },
    fed_cattle: {
      animalClass: 'fed_cattle',
      name: 'Fed Cattle (Finish)',
      headCount: 100,
      sex: 'steer',
      ageMonths: 16,
      weightLb: 1395,
      role: 'market',
      saleMonth: 5,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: true,
      hayLbPerDay: 7,
      barleyLbPerDay: 20,
      vetMineralPerHead: 35,
      yardagePerHead: 125,
      labourRepairsPerHead: 65,
      pastureCostPerHead: 0,
      purchaseWeightLb: 850,
      assetValuePerHead: null,
    },
    cull_cow: {
      animalClass: 'cull_cow',
      name: 'Cull Cows (D1/D2)',
      headCount: 11,
      sex: 'cow',
      ageMonths: 78,
      weightLb: 1350,
      role: 'market',
      saleMonth: 11,
      pricePerLb: null,
      registrationNumber: '',
      lpiEnabled: false,
      hayLbPerDay: 0,
      barleyLbPerDay: 0,
      vetMineralPerHead: 15,
      yardagePerHead: 10,
      labourRepairsPerHead: 35,
      pastureCostPerHead: 0,
      assetValuePerHead: null,
    },
    custom: {
      animalClass: 'custom',
      species: 'Custom',
      name: 'Custom Livestock (e.g. Sheep, Goats)',
      headCount: 25,
      sex: 'mixed',
      ageMonths: 12,
      weightLb: 140,
      role: 'market',
      saleMonth: 10,
      priceUnit: 'lb',
      pricePerLb: 2.50,
      pricePerHead: null,
      sexSplits: null,
      registrationNumber: '',
      lpiEnabled: false,
      hayLbPerDay: 4,
      barleyLbPerDay: 1,
      vetMineralPerHead: 12,
      yardagePerHead: 20,
      labourRepairsPerHead: 40,
      pastureCostPerHead: 15,
      assetValuePerHead: null,
    },
  };

  function createHerdGroup(animalClass = 'cow', overrides = {}, benchmarks = null) {
    const validClass = CATTLE_CLASS_TEMPLATES[animalClass] ? animalClass : 'cow';
    const tpl = { ...CATTLE_CLASS_TEMPLATES[validClass] };
    void benchmarks;
    const species = validClass === 'custom'
      ? String((overrides && overrides.species) || tpl.species || 'Custom').trim().slice(0, 40)
      : 'Cattle';
    const FIXED_SEX = { cow: 'cow', cull_cow: 'cow', replacement_heifer: 'heifer', bull: 'bull' };
    return {
      ...tpl,
      ...overrides,
      sex: FIXED_SEX[validClass] || (overrides && overrides.sex) || tpl.sex,
      species,
      id: (overrides && overrides.id) || `grp_${validClass}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`,
      animalClass: validClass,
      registrationNumber: String((overrides && overrides.registrationNumber) || tpl.registrationNumber || '').trim().slice(0, 64),
    };
  }

  function createStarterHerdGroups(preset = 'cow_calf_80', benchmarks = null) {
    if (preset === 'backgrounding_100') {
      return [createHerdGroup('backgrounder', { id: 'grp_bg_1', headCount: 100 }, benchmarks)];
    }
    if (preset === 'feedlot_100') {
      return [createHerdGroup('fed_cattle', { id: 'grp_fl_1', headCount: 100 }, benchmarks)];
    }
    return [
      createHerdGroup('cow', { id: 'grp_cow_default', headCount: 80, ageMonths: 48, weightLb: 1350 }, benchmarks),
      createHerdGroup('calf', { id: 'grp_steer_calf_default', name: 'Steer Calves', sex: 'steer', headCount: 36, ageMonths: 7, weightLb: 575, saleMonth: 10 }, benchmarks),
      createHerdGroup('calf', { id: 'grp_heifer_calf_default', name: 'Heifer Calves', sex: 'heifer', headCount: 26, ageMonths: 7, weightLb: 535, saleMonth: 10 }, benchmarks),
      createHerdGroup('replacement_heifer', { id: 'grp_repl_default', headCount: 11, ageMonths: 15, weightLb: 925 }, benchmarks),
      createHerdGroup('bull', { id: 'grp_bull_default', headCount: 3, ageMonths: 36, weightLb: 2050 }, benchmarks),
      createHerdGroup('cull_cow', { id: 'grp_cull_default', headCount: 11, ageMonths: 78, weightLb: 1350, saleMonth: 11 }, benchmarks),
    ];
  }

  const DEFAULT_LIVESTOCK_PROFILE = {
    enabled: true,
    premisesId: '',
    pastureAcres: 320,
    hayAcres: 160,
    homeGrownFeedPct: 70,
    winterFeedDays: 190,
    notes: 'Mixed grain & cow-calf operation — home-grown hay/barley opportunity cost tracked separately to prevent double counting.',
    herdGroups: [
      { ...CATTLE_CLASS_TEMPLATES.cow, id: 'grp_cow_default' },
      { ...CATTLE_CLASS_TEMPLATES.calf, id: 'grp_calf_default' },
      { ...CATTLE_CLASS_TEMPLATES.replacement_heifer, id: 'grp_repl_default' },
      { ...CATTLE_CLASS_TEMPLATES.bull, id: 'grp_bull_default' },
      { ...CATTLE_CLASS_TEMPLATES.cull_cow, id: 'grp_cull_default' },
    ],
    enterprises: [
      { ...LIVESTOCK_TEMPLATES.cow_calf, id: 'live_cow_calf_default' },
    ],
  };

  function formatLivestockSummary(livestockProfile) {
    if (!livestockProfile || !livestockProfile.enabled) return '';
    const groups = Array.isArray(livestockProfile.herdGroups) && livestockProfile.herdGroups.length
      ? livestockProfile.herdGroups
      : null;
    const parts = [];
    if (groups) {
      groups.slice(0, 5).forEach((g) => {
        const hd = Math.round(nonNeg(g.headCount, 0));
        if (hd <= 0) return;
        const lbl = g.name || (g.animalClass === 'custom' && g.species) || (CATTLE_CLASS_TEMPLATES[g.animalClass] && CATTLE_CLASS_TEMPLATES[g.animalClass].name) || 'Livestock';
        const reg = g.registrationNumber ? ` [${g.registrationNumber}]` : '';
        parts.push(`${hd.toLocaleString()} ${lbl} (${Math.round(nonNeg(g.weightLb, 0))} lb${reg})`);
      });
    } else if (Array.isArray(livestockProfile.enterprises) && livestockProfile.enterprises.length) {
      livestockProfile.enterprises.slice(0, 4).forEach((e) => {
        const mIdx = Math.max(0, Math.min(11, Math.round(num(e.saleMonth, 10)) - 1));
        const mNext = (mIdx + 1) % 12;
        const mLbl = e.type === 'cow_calf' && e.splitSaleNextMonth
          ? `${MONTH_KEYS[mIdx]}/${MONTH_KEYS[mNext]}`
          : MONTH_KEYS[mIdx];
        const unitLbl = e.type === 'cow_calf'
          ? 'Cow-Calf Pairs'
          : (e.type === 'backgrounding' ? 'Backgrounding Hd' : 'Feedlot Hd');
        parts.push(`${Math.round(nonNeg(e.headCount, 0)).toLocaleString()} ${unitLbl} (${mLbl})`);
      });
    }
    if (!parts.length) return '';
    if (livestockProfile.premisesId) parts.unshift(`PID ${livestockProfile.premisesId}`);
    if (nonNeg(livestockProfile.pastureAcres, 0) > 0) {
      parts.push(`${Math.round(nonNeg(livestockProfile.pastureAcres, 0)).toLocaleString()} ac pasture`);
    }
    if (nonNeg(livestockProfile.hayAcres, 0) > 0) {
      parts.push(`${Math.round(nonNeg(livestockProfile.hayAcres, 0)).toLocaleString()} ac hay`);
    }
    return parts.join(' · ');
  }

  function addToMonths(arr, monthIdx1to12, amount) {
    const idx = ((Math.round(monthIdx1to12) - 1) % 12 + 12) % 12;
    arr[idx] = round2(arr[idx] + amount);
  }

  function distributeByWeights(arr, weights, total) {
    if (!total) return;
    let placed = 0;
    let lastActive = 0;
    for (let i = 0; i < 12; i++) {
      if (weights[i] > 0) lastActive = i;
    }
    for (let i = 0; i < 12; i++) {
      if (weights[i] <= 0) continue;
      if (i === lastActive) {
        arr[i] = round2(arr[i] + (total - placed));
      } else {
        const piece = round2(total * weights[i]);
        arr[i] = round2(arr[i] + piece);
        placed = round2(placed + piece);
      }
    }
  }

  function feedWindowWeights(placementMonth1, daysOnFeed) {
    const w = new Array(12).fill(0);
    const months = Math.max(1, Math.min(12, Math.round(daysOnFeed / 30.4)));
    for (let k = 0; k < months; k++) {
      const mIdx = ((Math.round(placementMonth1) - 1 + k) % 12 + 12) % 12;
      w[mIdx] += 1 / months;
    }
    return w;
  }

  function normalizeArraySum(arr, targetTotal) {
    const rounded = arr.map((x) => round2(x));
    const current = round2(rounded.reduce((s, x) => s + x, 0));
    const diff = round2(targetTotal - current);
    if (Math.abs(diff) > 0 && Math.abs(diff) < 5) {
      let maxIdx = 0;
      for (let i = 1; i < 12; i++) {
        if (Math.abs(rounded[i]) > Math.abs(rounded[maxIdx])) maxIdx = i;
      }
      rounded[maxIdx] = round2(rounded[maxIdx] + diff);
    }
    return rounded;
  }

  function calculateLivestockEnterprise(raw = {}, benchmarks = null, opts = {}) {
    const bm = benchmarks || deriveLiveCattleBenchmarks(null);
    const type = LIVESTOCK_TEMPLATES[raw.type] ? raw.type : 'cow_calf';
    const e = createLivestockEnterprise(type, raw, bm);

    const cattlePriceMult = Math.max(0.2, 1 + num(opts.cattlePricePct, 0) / 100);
    const feedCostMult = Math.max(0.2, 1 + num(opts.feedCostPct, 0) / 100);
    const perfPct = num(opts.weaningOrAdgPct, 0);
    const deathLossDeltaPct = num(opts.deathLossDeltaPct, 0);
    const interestDeltaPct = num(opts.interestDeltaPct, 0);
    const applyLpiFloor = Boolean(opts.applyLpiFloor);
    const profileHomeGrownPct = opts.homeGrownFeedPct != null ? num(opts.homeGrownFeedPct, e.homeGrownFeedPct) : e.homeGrownFeedPct;
    const homeGrownFrac = Math.min(1, Math.max(0, nonNeg(raw.homeGrownFeedPct != null ? raw.homeGrownFeedPct : profileHomeGrownPct, 60) / 100));
    const purchasedFrac = 1 - homeGrownFrac;

    const headCount = Math.max(0, Math.round(nonNeg(e.headCount, 0)));
    const monthlyInflows = new Array(12).fill(0);
    const monthlyFeedOut = new Array(12).fill(0);
    const monthlyOpOut = new Array(12).fill(0);
    const monthlyCapexDebtOut = new Array(12).fill(0);

    let headMarketed = 0;
    let totalLbsMarketed = 0;
    let primaryReceipts = 0;
    let cullReceipts = 0;
    let lpiIndemnityPayout = 0;
    let grossFeedValue = 0;
    let cashFeedOutflow = 0;
    let homeGrownFeedOppCost = 0;
    let cashPastureVetOutflow = 0;
    let cashPurchaseAndBullOutflow = 0;
    let cashMarketingAndLpiOutflow = 0;
    let cashYardageLabourOutflow = 0;
    let cashInterestOutflow = 0;
    let herdFacilityDep = 0;
    let daysOnFeed = 0;
    let costOfGainPerLb = null;
    let effPriceSummary = '';
    const expenseBreakdown = [];

    if (headCount === 0) {
      return {
        id: e.id,
        type,
        name: e.name,
        headCount: 0,
        headMarketed: 0,
        totalLbsMarketed: 0,
        totalCwtMarketed: 0,
        daysOnFeed: 0,
        saleMonth: e.saleMonth,
        primaryReceipts: 0,
        cullReceipts: 0,
        lpiIndemnityPayout: 0,
        grossReceipts: 0,
        grossFeedValue: 0,
        cashFeedOutflow: 0,
        homeGrownFeedOppCost: 0,
        cashPastureVetOutflow: 0,
        cashPurchaseAndBullOutflow: 0,
        cashMarketingAndLpiOutflow: 0,
        cashYardageLabourOutflow: 0,
        cashInterestOutflow: 0,
        totalCashOutflows: 0,
        herdFacilityDep: 0,
        totalNonCashCosts: 0,
        totalFullEconomicCost: 0,
        netCashMargin: 0,
        netCashMarginPerHead: 0,
        fullEconomicMargin: 0,
        fullEconomicMarginPerHead: 0,
        cashBreakEvenPerCwt: 0,
        cashBreakEvenPerLb: 0,
        fullEconomicBreakEvenPerCwt: 0,
        fullEconomicBreakEvenPerLb: 0,
        costOfGainPerLb: null,
        priceSummary: '—',
        homeGrownFeedPct: round2(homeGrownFrac * 100),
        lpiEnabled: Boolean(e.lpiEnabled),
        expenseBreakdown: [],
        monthlyInflows,
        monthlyFeedOut,
        monthlyOpOut,
        monthlyCapexDebtOut,
        monthlyTotalOut: new Array(12).fill(0),
        monthlyNet: new Array(12).fill(0),
      };
    }

    if (type === 'cow_calf') {
      const calfCropFrac = Math.min(1, Math.max(0.4, (nonNeg(e.calfCropPct, 90) + perfPct * 0.5) / 100));
      const totalCalves = headCount * calfCropFrac;
      const steerHead = totalCalves * 0.5;
      const heiferCalves = totalCalves * 0.5;
      const retainedHeifers = headCount * Math.min(0.4, nonNeg(e.replaceRetainPct, 14) / 100);
      const heiferSoldHead = Math.max(0, heiferCalves - retainedHeifers);
      const cullSoldHead = headCount * Math.min(0.4, nonNeg(e.cullRatePct, 14) / 100);
      const primaryHead = steerHead + heiferSoldHead;
      headMarketed = round2(primaryHead + cullSoldHead);

      const steerWt = nonNeg(e.steerWeanLb, 575);
      const heiferWt = nonNeg(e.heiferWeanLb, 535);
      const cullWt = nonNeg(e.cullWeightLb, 1350);

      const baseSteerPx = e.steerPriceLb != null && num(e.steerPriceLb, 0) > 0 ? num(e.steerPriceLb, 5.64) : lookupSlsPricePerLb(steerWt, 'steer', bm);
      const baseHeiferPx = e.heiferPriceLb != null && num(e.heiferPriceLb, 0) > 0 ? num(e.heiferPriceLb, 4.96) : lookupSlsPricePerLb(heiferWt, 'heifer', bm);
      const baseCullPx = e.cullPriceLb != null && num(e.cullPriceLb, 0) > 0 ? num(e.cullPriceLb, bm.cullCowLb) : bm.cullCowLb;

      const steerPx = round2(baseSteerPx * cattlePriceMult);
      const heiferPx = round2(baseHeiferPx * cattlePriceMult);
      const cullPx = round2(baseCullPx * cattlePriceMult);

      const steerLbs = steerHead * steerWt;
      const heiferLbs = heiferSoldHead * heiferWt;
      const cullLbs = cullSoldHead * cullWt;
      const primaryLbs = steerLbs + heiferLbs;
      totalLbsMarketed = round2(primaryLbs + cullLbs);

      primaryReceipts = round2(steerLbs * steerPx + heiferLbs * heiferPx);
      cullReceipts = round2(cullLbs * cullPx);

      if (applyLpiFloor && e.lpiEnabled) {
        const floorLb = nonNeg(e.lpiFloorCwt, bm.lpiCalfCwt) / 100;
        const steerShort = Math.max(0, floorLb - steerPx) * steerLbs;
        const heiferShort = Math.max(0, (floorLb * 0.90) - heiferPx) * heiferLbs;
        lpiIndemnityPayout = round2(steerShort + heiferShort);
      }

      effPriceSummary = `Steers $${steerPx.toFixed(2)}/lb · Heifers $${heiferPx.toFixed(2)}/lb · Cull $${cullPx.toFixed(2)}/lb`;

      // Feed: winter hay days (Nov–Apr) + bedding buffer
      const winterDays = Math.max(60, Math.min(280, nonNeg(e.winterFeedDays, 190)));
      daysOnFeed = Math.round(winterDays);
      const hayTonnes = (headCount * winterDays * nonNeg(e.hayLbPerDay, 32)) / LB_PER_TONNE;
      grossFeedValue = round2(hayTonnes * nonNeg(e.hayPriceTonne, bm.tameHayTonne) * feedCostMult);
      cashFeedOutflow = round2(grossFeedValue * purchasedFrac);
      homeGrownFeedOppCost = round2(grossFeedValue * homeGrownFrac);

      const pastureCash = round2(headCount * (nonNeg(e.rentedPasturePct, 45) / 100) * nonNeg(e.grazingMonths, 5) * nonNeg(e.pastureAumRate, 38));
      const vetMineral = round2(headCount * (nonNeg(e.vetPerHead, 48) + nonNeg(e.mineralPerHead, 52)));
      cashPastureVetOutflow = round2(pastureCash + vetMineral);

      cashPurchaseAndBullOutflow = round2(headCount * nonNeg(e.bullCostPerHead, 75));
      const mktFee = round2(headMarketed * nonNeg(e.truckingCommPerSold, 42));
      const lpiPrem = e.lpiEnabled ? round2(headCount * nonNeg(e.lpiPremiumPerHead, 28)) : 0;
      cashMarketingAndLpiOutflow = round2(mktFee + lpiPrem);
      cashYardageLabourOutflow = round2(headCount * nonNeg(e.yardageLabourPerHead, 95));

      const finPct = Math.min(1, Math.max(0, nonNeg(e.financingPct, 0) / 100));
      const intRate = nonNeg(e.interestRatePct, bm.locRatePct) + interestDeltaPct;
      cashInterestOutflow = finPct > 0
        ? round2((cashFeedOutflow + cashPastureVetOutflow + cashPurchaseAndBullOutflow) * finPct * (Math.max(0, intRate) / 100) * 0.5)
        : 0;
      herdFacilityDep = round2(headCount * nonNeg(e.herdDepPerHead, 85));

      // Monthly timing: sales in saleMonth (+ optional split into next month)
      const grossTotal = round2(primaryReceipts + cullReceipts + lpiIndemnityPayout);
      if (e.splitSaleNextMonth) {
        addToMonths(monthlyInflows, e.saleMonth, grossTotal * 0.65);
        addToMonths(monthlyInflows, e.saleMonth + 1, grossTotal * 0.35);
        addToMonths(monthlyCapexDebtOut, e.saleMonth, mktFee * 0.65);
        addToMonths(monthlyCapexDebtOut, e.saleMonth + 1, mktFee * 0.35);
      } else {
        addToMonths(monthlyInflows, e.saleMonth, grossTotal);
        addToMonths(monthlyCapexDebtOut, e.saleMonth, mktFee);
      }

      // Winter feed spread across Jan-Apr & Nov-Dec (and light Oct transition)
      distributeByWeights(monthlyFeedOut, [0.20, 0.19, 0.18, 0.11, 0, 0, 0, 0, 0, 0.04, 0.12, 0.16], cashFeedOutflow);
      // Pasture rent (May/Oct), calving vet (Feb-Apr), mineral year-round
      distributeByWeights(monthlyOpOut, [0.03, 0.10, 0.12, 0.12, 0.25, 0.04, 0.04, 0.04, 0.03, 0.18, 0.03, 0.02], cashPastureVetOutflow);
      // Yardage/fuel/labour weighted slightly heavier in winter & calving
      distributeByWeights(monthlyOpOut, [0.11, 0.11, 0.11, 0.10, 0.07, 0.05, 0.06, 0.06, 0.06, 0.07, 0.10, 0.10], cashYardageLabourOutflow);
      // Bull purchases / breeding spring (Mar-Apr), LPI premium (Apr-May)
      distributeByWeights(monthlyCapexDebtOut, [0, 0, 0.50, 0.50, 0, 0, 0, 0, 0, 0, 0, 0], cashPurchaseAndBullOutflow);
      if (lpiPrem > 0) distributeByWeights(monthlyCapexDebtOut, [0, 0, 0, 0.50, 0.50, 0, 0, 0, 0, 0, 0, 0], lpiPrem);
      if (cashInterestOutflow > 0) addToMonths(monthlyCapexDebtOut, e.saleMonth, cashInterestOutflow);

      expenseBreakdown.push(
        { label: 'Purchased Winter Feed', total: cashFeedOutflow, perHead: round2(cashFeedOutflow / headCount), isCash: true },
        { label: 'Home-Grown Feed (Opp. Cost)', total: homeGrownFeedOppCost, perHead: round2(homeGrownFeedOppCost / headCount), isCash: false },
        { label: 'Pasture Rent, Vet & Mineral', total: cashPastureVetOutflow, perHead: round2(cashPastureVetOutflow / headCount), isCash: true },
        { label: 'Yardage, Fuel & Labour', total: cashYardageLabourOutflow, perHead: round2(cashYardageLabourOutflow / headCount), isCash: true },
        { label: 'Bull / Replacement Allocation', total: cashPurchaseAndBullOutflow, perHead: round2(cashPurchaseAndBullOutflow / headCount), isCash: true },
        { label: 'Trucking, Comm. & LPI', total: cashMarketingAndLpiOutflow, perHead: round2(cashMarketingAndLpiOutflow / headCount), isCash: true },
        { label: 'Interest on Cattle Line', total: cashInterestOutflow, perHead: round2(cashInterestOutflow / headCount), isCash: true },
        { label: 'Herd & Facility Dep. (Non-Cash)', total: herdFacilityDep, perHead: round2(herdFacilityDep / headCount), isCash: false }
      );
    } else {
      // Backgrounding or Feedlot Finishing
      const isFeedlot = type === 'feedlot';
      const inWt = nonNeg(e.purchaseWeightLb, isFeedlot ? 850 : 560);
      const outWt = Math.max(inWt + 50, nonNeg(e.targetSaleWeightLb, isFeedlot ? 1395 : 865));
      const gainLb = outWt - inWt;
      const adg = Math.max(0.8, nonNeg(e.adgLbDay, isFeedlot ? 3.2 : 2.1) * Math.max(0.5, 1 + perfPct / 100));
      daysOnFeed = Math.round(gainLb / adg);
      const deathLossPct = Math.min(15, Math.max(0, nonNeg(e.deathLossPct, isFeedlot ? 1.2 : 1.5) + deathLossDeltaPct));
      headMarketed = round2(headCount * (1 - deathLossPct / 100));
      totalLbsMarketed = round2(headMarketed * outWt);

      const buyPxLb = e.purchasePriceLb != null && num(e.purchasePriceLb, 0) > 0
        ? num(e.purchasePriceLb, lookupSlsPricePerLb(inWt, 'steer', bm))
        : lookupSlsPricePerLb(inWt, 'steer', bm);
      let baseSaleLb = 0;
      if (isFeedlot) {
        if (e.salePriceCwt != null && num(e.salePriceCwt, 0) > 0) {
          const rawCwt = num(e.salePriceCwt, bm.fedLiveCwt);
          baseSaleLb = e.priceBasis === 'rail'
            ? (rawCwt * (nonNeg(e.dressPct, 60) / 100)) / 100
            : rawCwt / 100;
        } else {
          baseSaleLb = bm.fedLiveCwt / 100;
        }
      } else {
        baseSaleLb = e.salePriceLb != null && num(e.salePriceLb, 0) > 0
          ? num(e.salePriceLb, lookupSlsPricePerLb(outWt, 'steer', bm))
          : lookupSlsPricePerLb(outWt, 'steer', bm);
      }
      const salePxLb = round2(baseSaleLb * cattlePriceMult);
      primaryReceipts = round2(totalLbsMarketed * salePxLb);

      if (applyLpiFloor && e.lpiEnabled) {
        const floorLb = nonNeg(e.lpiFloorCwt, isFeedlot ? bm.lpiFedCwt : bm.lpiFeederCwt) / 100;
        lpiIndemnityPayout = round2(Math.max(0, floorLb - salePxLb) * totalLbsMarketed);
      }

      effPriceSummary = isFeedlot
        ? `Buy $${buyPxLb.toFixed(2)}/lb · Sell $${(salePxLb * 100).toFixed(2)}/cwt live`
        : `Buy $${buyPxLb.toFixed(2)}/lb · Sell $${salePxLb.toFixed(2)}/lb ($${(salePxLb * 100).toFixed(0)}/cwt)`;

      const purchaseCost = round2(headCount * inWt * buyPxLb);
      const depositFrac = e.feederAssocFinanced ? Math.min(1, Math.max(0.05, nonNeg(e.depositPct, 5) / 100)) : 1;
      const financedPrincipal = round2(purchaseCost * (1 - depositFrac));
      const intRate = Math.max(0, nonNeg(e.interestRatePct, bm.locRatePct) + interestDeltaPct);
      cashInterestOutflow = financedPrincipal > 0
        ? round2(financedPrincipal * (intRate / 100) * (daysOnFeed / 365))
        : 0;

      // Feed cost over daysOnFeed
      const avgHeadOnFeed = (headCount + headMarketed) / 2;
      const barleyBu = (avgHeadOnFeed * daysOnFeed * nonNeg(e.barleyLbPerDay, isFeedlot ? 20 : 7.5)) / LB_PER_BARLEY_BU;
      const hayTonnes = (avgHeadOnFeed * daysOnFeed * nonNeg(e.hayLbPerDay, isFeedlot ? 7 : 14)) / LB_PER_TONNE;
      grossFeedValue = round2((barleyBu * nonNeg(e.barleyPriceBu, bm.feedBarleyBu) + hayTonnes * nonNeg(e.hayPriceTonne, bm.tameHayTonne)) * feedCostMult);
      cashFeedOutflow = round2(grossFeedValue * purchasedFrac);
      homeGrownFeedOppCost = round2(grossFeedValue * homeGrownFrac);

      const yardageCost = round2(avgHeadOnFeed * daysOnFeed * nonNeg(e.yardagePerDay, isFeedlot ? 0.75 : 0.65));
      const vetCost = round2(headCount * nonNeg(e.vetPerHead, isFeedlot ? 32 : 28));
      const mktFee = round2(headMarketed * nonNeg(e.truckingCommPerSold, isFeedlot ? 55 : 48));
      const lpiPrem = e.lpiEnabled ? round2(headCount * nonNeg(e.lpiPremiumPerHead, isFeedlot ? 32 : 26)) : 0;

      cashPurchaseAndBullOutflow = purchaseCost;
      cashPastureVetOutflow = vetCost;
      cashYardageLabourOutflow = yardageCost;
      cashMarketingAndLpiOutflow = round2(mktFee + lpiPrem);
      herdFacilityDep = 0;

      costOfGainPerLb = gainLb > 0
        ? round2((grossFeedValue + yardageCost + vetCost + cashInterestOutflow) / Math.max(1, headMarketed * gainLb))
        : null;

      // Monthly timing: Feeder Assoc. keeps only 5% cash down at placement & repays principal at sale month!
      const feedW = feedWindowWeights(e.placementMonth || 11, daysOnFeed);
      addToMonths(monthlyInflows, e.saleMonth || (isFeedlot ? 5 : 4), round2(primaryReceipts + lpiIndemnityPayout));
      distributeByWeights(monthlyFeedOut, feedW, cashFeedOutflow);
      distributeByWeights(monthlyOpOut, feedW, yardageCost);
      addToMonths(monthlyOpOut, e.placementMonth || 11, vetCost);
      if (lpiPrem > 0) addToMonths(monthlyCapexDebtOut, e.placementMonth || 11, lpiPrem);
      if (e.feederAssocFinanced) {
        addToMonths(monthlyCapexDebtOut, e.placementMonth || 11, round2(purchaseCost * depositFrac));
        addToMonths(monthlyCapexDebtOut, e.saleMonth || (isFeedlot ? 5 : 4), round2(financedPrincipal + mktFee + cashInterestOutflow));
      } else {
        addToMonths(monthlyCapexDebtOut, e.placementMonth || 11, purchaseCost);
        addToMonths(monthlyCapexDebtOut, e.saleMonth || (isFeedlot ? 5 : 4), round2(mktFee + cashInterestOutflow));
      }

      expenseBreakdown.push(
        { label: 'Feeder Purchase Cost', total: cashPurchaseAndBullOutflow, perHead: round2(cashPurchaseAndBullOutflow / headCount), isCash: true },
        { label: 'Purchased Feed (Barley & Hay)', total: cashFeedOutflow, perHead: round2(cashFeedOutflow / headCount), isCash: true },
        { label: 'Home-Grown Feed (Opp. Cost)', total: homeGrownFeedOppCost, perHead: round2(homeGrownFeedOppCost / headCount), isCash: false },
        { label: 'Yardage & Bedding', total: cashYardageLabourOutflow, perHead: round2(cashYardageLabourOutflow / headCount), isCash: true },
        { label: 'Vet, Processing & Meds', total: cashPastureVetOutflow, perHead: round2(cashPastureVetOutflow / headCount), isCash: true },
        { label: 'Trucking, Comm. & LPI', total: cashMarketingAndLpiOutflow, perHead: round2(cashMarketingAndLpiOutflow / headCount), isCash: true },
        { label: e.feederAssocFinanced ? 'Feeder Assoc. Interest' : 'Operating Interest', total: cashInterestOutflow, perHead: round2(cashInterestOutflow / headCount), isCash: true }
      );
    }

    const grossReceipts = round2(primaryReceipts + cullReceipts + lpiIndemnityPayout);
    const totalCashOutflows = round2(
      cashFeedOutflow + cashPastureVetOutflow + cashPurchaseAndBullOutflow +
      cashMarketingAndLpiOutflow + cashYardageLabourOutflow + cashInterestOutflow
    );
    const totalNonCashCosts = round2(homeGrownFeedOppCost + herdFacilityDep);
    const totalFullEconomicCost = round2(totalCashOutflows + totalNonCashCosts);

    const netCashMargin = round2(grossReceipts - totalCashOutflows);
    const fullEconomicMargin = round2(grossReceipts - totalFullEconomicCost);
    const totalCwtMarketed = round2(totalLbsMarketed / 100);

    const cashBreakEvenPerCwt = totalCwtMarketed > 0 ? round2(totalCashOutflows / totalCwtMarketed) : 0;
    const cashBreakEvenPerLb = round2(cashBreakEvenPerCwt / 100);
    const fullEconomicBreakEvenPerCwt = totalCwtMarketed > 0 ? round2(totalFullEconomicCost / totalCwtMarketed) : 0;
    const fullEconomicBreakEvenPerLb = round2(fullEconomicBreakEvenPerCwt / 100);

    // Strictly normalize monthly arrays to sum cleanly to annual totals
    const normIn = normalizeArraySum(monthlyInflows, grossReceipts);
    const normFeed = normalizeArraySum(monthlyFeedOut, cashFeedOutflow);
    const normOp = normalizeArraySum(monthlyOpOut, round2(cashPastureVetOutflow + cashYardageLabourOutflow));
    const normCap = normalizeArraySum(monthlyCapexDebtOut, round2(cashPurchaseAndBullOutflow + cashMarketingAndLpiOutflow + cashInterestOutflow));
    const monthlyTotalOut = normFeed.map((f, i) => round2(f + normOp[i] + normCap[i]));
    const monthlyNet = normIn.map((inf, i) => round2(inf - monthlyTotalOut[i]));

    return {
      id: e.id,
      type,
      name: e.name,
      headCount,
      headMarketed,
      totalLbsMarketed,
      totalCwtMarketed,
      daysOnFeed,
      saleMonth: e.saleMonth,
      primaryReceipts,
      cullReceipts,
      lpiIndemnityPayout,
      grossReceipts,
      grossFeedValue,
      cashFeedOutflow,
      homeGrownFeedOppCost,
      cashPastureVetOutflow,
      cashPurchaseAndBullOutflow,
      cashMarketingAndLpiOutflow,
      cashYardageLabourOutflow,
      cashInterestOutflow,
      totalCashOutflows,
      herdFacilityDep,
      totalNonCashCosts,
      totalFullEconomicCost,
      netCashMargin,
      netCashMarginPerHead: headCount > 0 ? round2(netCashMargin / headCount) : 0,
      fullEconomicMargin,
      fullEconomicMarginPerHead: headCount > 0 ? round2(fullEconomicMargin / headCount) : 0,
      cashBreakEvenPerCwt,
      cashBreakEvenPerLb,
      fullEconomicBreakEvenPerCwt,
      fullEconomicBreakEvenPerLb,
      costOfGainPerLb,
      priceSummary: effPriceSummary,
      homeGrownFeedPct: round2(homeGrownFrac * 100),
      lpiEnabled: Boolean(e.lpiEnabled),
      expenseBreakdown: expenseBreakdown.filter((x) => x.total > 0),
      monthlyInflows: normIn,
      monthlyFeedOut: normFeed,
      monthlyOpOut: normOp,
      monthlyCapexDebtOut: normCap,
      monthlyTotalOut,
      monthlyNet,
    };
  }

  function calculateHerdGroup(raw = {}, benchmarks = null, opts = {}) {
    const bm = benchmarks || deriveLiveCattleBenchmarks(null);
    const g = createHerdGroup(raw.animalClass || 'cow', raw, bm);
    const hasCustomSplits = Boolean(
      g.animalClass === 'custom' &&
      g.sex === 'mixed' &&
      g.sexSplits &&
      typeof g.sexSplits === 'object'
    );
    const splitFCnt = hasCustomSplits ? Math.round(nonNeg(g.sexSplits.femaleCount, 0)) : 0;
    const splitMCnt = hasCustomSplits ? Math.round(nonNeg(g.sexSplits.maleCount, 0)) : 0;
    const splitFPr = hasCustomSplits ? nonNeg(g.sexSplits.femalePrice, 0) : 0;
    const splitMPr = hasCustomSplits ? nonNeg(g.sexSplits.malePrice, 0) : 0;
    const isPerHeadCustom = g.animalClass === 'custom' && g.priceUnit === 'head';
    const headCount = hasCustomSplits && (splitFCnt + splitMCnt) > 0
      ? (splitFCnt + splitMCnt)
      : Math.round(nonNeg(g.headCount, 0));
    const emptyArr = () => new Array(12).fill(0);
    const weightLb = nonNeg(g.weightLb, CATTLE_CLASS_TEMPLATES[g.animalClass].weightLb);
    const ageMonths = nonNeg(g.ageMonths, CATTLE_CLASS_TEMPLATES[g.animalClass].ageMonths);
    const role = g.role === 'market' ? 'market' : 'breeding';
    const priceShock = 1 + (num(opts.cattlePricePct, 0) / 100);
    const feedShock = 1 + (num(opts.feedCostPct, 0) / 100);
    const applyLpi = Boolean(opts.applyLpiFloor && g.lpiEnabled && role === 'market');
    const homeGrownFrac = Math.min(1, Math.max(0, nonNeg(opts.homeGrownFeedPct != null ? opts.homeGrownFeedPct : 70, 70) / 100));
    const winterDays = Math.max(60, Math.min(300, nonNeg(opts.winterFeedDays != null ? opts.winterFeedDays : 190, 190)));

    // Live Saskatchewan / Prairie benchmark price per lb by animal class & weight (or specialty species lookup)
    const specBm = g.animalClass === 'custom' ? lookupSpecialtyLivestockBenchmark(g, bm) : null;
    const priceBasis = (opts.priceBasis === 'market' || opts.priceBasis === 'expected') ? opts.priceBasis : 'blended';
    let liveMarketLb = 0;
    let liveMarketLabel = 'SK Benchmark';
    if (specBm) {
      liveMarketLb = specBm.unit === 'head' && weightLb > 0 ? round2(specBm.pricePerHead / weightLb) : nonNeg(specBm.pricePerLb, 2.5);
      liveMarketLabel = specBm.label;
    } else if (g.animalClass === 'calf' || g.animalClass === 'backgrounder') {
      if (g.sex === 'heifer') {
        liveMarketLb = lookupSlsPricePerLb(weightLb, 'heifer', bm);
        liveMarketLabel = `SLS ${Math.round(weightLb)}lb Hfr $${liveMarketLb.toFixed(2)}/lb`;
      } else if (g.sex === 'mixed') {
        liveMarketLb = round2((lookupSlsPricePerLb(weightLb, 'steer', bm) + lookupSlsPricePerLb(weightLb, 'heifer', bm)) / 2);
        liveMarketLabel = `SLS ${Math.round(weightLb)}lb Avg $${liveMarketLb.toFixed(2)}/lb`;
      } else {
        liveMarketLb = lookupSlsPricePerLb(weightLb, 'steer', bm);
        liveMarketLabel = `SLS ${Math.round(weightLb)}lb Str $${liveMarketLb.toFixed(2)}/lb`;
      }
    } else if (g.animalClass === 'fed_cattle') {
      liveMarketLb = round2(bm.fedLiveCwt / 100);
      liveMarketLabel = `Canfax Fed $${bm.fedLiveCwt.toFixed(0)}/cwt`;
    } else if (g.animalClass === 'cull_cow') {
      liveMarketLb = bm.cullCowLb;
      liveMarketLabel = `SK D1/D2 Cull $${bm.cullCowLb.toFixed(2)}/lb`;
    } else {
      const hdVal = nonNeg(g.assetValuePerHead, g.animalClass === 'bull' ? 6800 : (g.animalClass === 'replacement_heifer' ? 2950 : 3250));
      liveMarketLb = weightLb > 0 ? round2(hdVal / weightLb) : 2.4;
      liveMarketLabel = `SK Breeding Est. $${Math.round(hdVal).toLocaleString()}/hd`;
    }

    let expectedUnitRaw = null;
    let expectedPriceLb = liveMarketLb;
    if (isPerHeadCustom) {
      const rawHd = (g.expectedPrice != null && Number(g.expectedPrice) > 0)
        ? Number(g.expectedPrice)
        : (nonNeg(g.pricePerHead, 0) > 0 ? nonNeg(g.pricePerHead, 0) : null);
      if (rawHd != null) {
        expectedUnitRaw = rawHd;
        expectedPriceLb = weightLb > 0 ? round2(rawHd / weightLb) : 0;
      } else if (g.pricePerLb != null && Number(g.pricePerLb) > 0) {
        expectedPriceLb = Number(g.pricePerLb);
        expectedUnitRaw = round2(expectedPriceLb * weightLb);
      }
    } else {
      const rawLb = (g.expectedPrice != null && Number(g.expectedPrice) > 0)
        ? Number(g.expectedPrice)
        : (g.pricePerLb != null && Number(g.pricePerLb) > 0 ? Number(g.pricePerLb) : null);
      if (rawLb != null) {
        expectedUnitRaw = rawLb;
        expectedPriceLb = rawLb;
      }
    }
    const realizedUnitRaw = (g.realizedPrice != null && Number(g.realizedPrice) > 0) ? Number(g.realizedPrice) : null;
    const realizedPriceLb = realizedUnitRaw != null
      ? (isPerHeadCustom ? (weightLb > 0 ? round2(realizedUnitRaw / weightLb) : 0) : realizedUnitRaw)
      : null;
    const headSold = realizedPriceLb != null
      ? Math.min(headCount, Math.max(0, Math.round(nonNeg(g.headSold != null ? g.headSold : headCount, headCount))))
      : 0;

    let basePriceLb = expectedPriceLb;
    let priceRef = expectedUnitRaw != null
      ? (isPerHeadCustom ? `$${expectedUnitRaw.toFixed(0)}/hd` : `Target $${expectedPriceLb.toFixed(2)}/lb`)
      : liveMarketLabel;
    let overrideTotalValue = null;

    if (priceBasis === 'market') {
      basePriceLb = liveMarketLb;
      priceRef = liveMarketLabel;
    } else if (hasCustomSplits && (splitFCnt + splitMCnt) > 0) {
      if (isPerHeadCustom) {
        overrideTotalValue = round2((splitFCnt * splitFPr + splitMCnt * splitMPr) * priceShock);
        priceRef = `Split ${splitFCnt}F @ $${splitFPr}/hd · ${splitMCnt}M @ $${splitMPr}/hd`;
      } else {
        overrideTotalValue = round2((splitFCnt * weightLb * splitFPr + splitMCnt * weightLb * splitMPr) * priceShock);
        priceRef = `Split ${splitFCnt}F @ $${splitFPr}/lb · ${splitMCnt}M @ $${splitMPr}/lb`;
      }
      basePriceLb = (headCount > 0 && weightLb > 0) ? round2(overrideTotalValue / (headCount * weightLb * (priceShock || 1))) : 0;
    } else if (priceBasis === 'blended' && realizedPriceLb != null && headSold > 0 && headCount > 0) {
      const unsold = Math.max(0, headCount - headSold);
      basePriceLb = round2(((headSold * realizedPriceLb) + (unsold * expectedPriceLb)) / headCount);
      priceRef = isPerHeadCustom
        ? `Blended ${headSold}/${headCount} sold @ $${realizedUnitRaw.toFixed(0)}/hd`
        : `Blended ${headSold}/${headCount} sold @ $${realizedPriceLb.toFixed(2)}/lb`;
    } else if (isPerHeadCustom && nonNeg(g.pricePerHead, 0) > 0) {
      const pHd = expectedUnitRaw != null ? expectedUnitRaw : nonNeg(g.pricePerHead, 0);
      overrideTotalValue = round2(headCount * pHd * priceShock);
      priceRef = `$${pHd.toFixed(0)}/hd`;
      basePriceLb = weightLb > 0 ? round2(pHd / weightLb) : 0;
    }

    const marketPriceDisplay = isPerHeadCustom ? round2(liveMarketLb * weightLb) : round2(liveMarketLb);
    const expectedPriceDisplay = isPerHeadCustom ? round2(expectedPriceLb * weightLb) : round2(expectedPriceLb);
    const realizedPriceDisplay = realizedUnitRaw != null ? round2(realizedUnitRaw) : null;
    const effectivePriceDisplay = isPerHeadCustom ? round2(basePriceLb * weightLb) : round2(basePriceLb);
    const priceVarianceVsMarket = round2(effectivePriceDisplay - marketPriceDisplay);
    const priceVarianceVsExpected = round2(effectivePriceDisplay - expectedPriceDisplay);

    const effPriceLb = round2(basePriceLb * priceShock);
    const estValuePerHead = overrideTotalValue != null && headCount > 0
      ? round2(overrideTotalValue / headCount)
      : (role === 'breeding' && g.pricePerLb == null && g.assetValuePerHead && !specBm
          ? round2(g.assetValuePerHead * priceShock)
          : round2(weightLb * effPriceLb));
    const herdAssetValue = overrideTotalValue != null ? overrideTotalValue : round2(headCount * estValuePerHead);

    if (headCount <= 0) {
      return {
        id: g.id,
        type: g.animalClass,
        animalClass: g.animalClass,
        name: g.name,
        headCount: 0,
        sex: g.sex,
        ageMonths,
        weightLb,
        role,
        saleMonth: g.saleMonth,
        registrationNumber: g.registrationNumber || '',
        herdAssetValue: 0,
        headMarketed: 0,
        totalCwtMarketed: 0,
        grossReceipts: 0,
        lpiIndemnityPayout: 0,
        grossFeedValue: 0,
        cashFeedOutflow: 0,
        homeGrownFeedOppCost: 0,
        totalCashOutflows: 0,
        totalNonCashCosts: 0,
        totalFullEconomicCost: 0,
        netCashMargin: 0,
        netCashMarginPerHead: 0,
        fullEconomicMargin: 0,
        cashBreakEvenPerCwt: 0,
        cashBreakEvenPerLb: 0,
        fullEconomicBreakEvenPerCwt: 0,
        costOfGainPerLb: null,
        marketPrice: marketPriceDisplay,
        marketSourceLabel: liveMarketLabel,
        expectedPrice: expectedPriceDisplay,
        realizedPrice: realizedPriceDisplay,
        headSold: 0,
        effectivePrice: effectivePriceDisplay,
        priceVarianceVsMarket,
        priceVarianceVsExpected,
        priceSummary: priceRef,
        expenseBreakdown: [],
        monthlyInflows: emptyArr(),
        monthlyFeedOut: emptyArr(),
        monthlyOpOut: emptyArr(),
        monthlyCapexDebtOut: emptyArr(),
        monthlyTotalOut: emptyArr(),
        monthlyNet: emptyArr(),
      };
    }

    // Receipts (only for marketed lots; breeding stock generate asset value & carry maintenance outflows)
    const headMarketed = role === 'market' ? headCount : 0;
    const totalCwtMarketed = role === 'market' ? round2((headMarketed * weightLb) / 100) : 0;
    let grossReceipts = role === 'market'
      ? (overrideTotalValue != null ? overrideTotalValue : round2(headMarketed * weightLb * effPriceLb))
      : 0;
    let lpiIndemnityPayout = 0;
    const isLpiEligibleClass = g.animalClass === 'calf' || g.animalClass === 'backgrounder' || g.animalClass === 'fed_cattle';
    if (applyLpi && totalCwtMarketed > 0 && isLpiEligibleClass) {
      const lpiFloorCwt = g.animalClass === 'fed_cattle'
        ? bm.lpiFedCwt
        : (g.animalClass === 'backgrounder' ? bm.lpiFeederCwt : bm.lpiCalfCwt);
      const effCwt = effPriceLb * 100;
      if (effCwt < lpiFloorCwt) {
        lpiIndemnityPayout = round2((lpiFloorCwt - effCwt) * totalCwtMarketed);
        grossReceipts = round2(grossReceipts + lpiIndemnityPayout);
      }
    }

    // Feed, pasture, vet/mineral, yardage, labour/repairs & marketing outflows
    const spFeed = specBm ? specBm.feedDefaults : null;
    const optNum = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
    const hayPriceOverride = optNum(opts.hayPriceTonne);
    const barleyPriceOverride = optNum(opts.barleyPriceBu);
    const hayPriceTonne = hayPriceOverride != null ? nonNeg(hayPriceOverride, bm.tameHayTonne) : bm.tameHayTonne;
    const barleyPriceBu = barleyPriceOverride != null ? nonNeg(barleyPriceOverride, bm.feedBarleyBu) : bm.feedBarleyBu;
    const feedDays = (g.animalClass === 'backgrounder' || g.animalClass === 'fed_cattle') ? 150 : winterDays;
    const hayLbDay = spFeed && raw.hayLbPerDay == null ? spFeed.hayLbPerDay : nonNeg(g.hayLbPerDay, 0);
    const barleyLbDay = spFeed && raw.barleyLbPerDay == null ? spFeed.barleyLbPerDay : nonNeg(g.barleyLbPerDay, 0);
    const hayTonnes = (headCount * hayLbDay * feedDays) / 2204.62;
    const barleyBu = (headCount * barleyLbDay * feedDays) / 48;
    const grossFeedValue = round2((hayTonnes * hayPriceTonne + barleyBu * barleyPriceBu) * feedShock);
    const cashFeedOutflow = round2(grossFeedValue * (1 - homeGrownFrac));
    const homeGrownFeedOppCost = round2(grossFeedValue * homeGrownFrac);

    const pastureOverride = optNum(opts.pastureOverridePerHead);
    const pasturePerHd = pastureOverride != null ? nonNeg(pastureOverride, 0) : (spFeed && raw.pastureCostPerHead == null ? spFeed.pastureCostPerHead : nonNeg(g.pastureCostPerHead, 0));
    const pastureOut = round2(headCount * pasturePerHd * (pastureOverride != null ? 1 : (opts.rentedPastureFrac != null ? opts.rentedPastureFrac : 0.45)));
    const vetOverride = optNum(opts.vetOverridePerHead);
    const vetPerHd = vetOverride != null ? nonNeg(vetOverride, 0) : (spFeed && raw.vetMineralPerHead == null ? spFeed.vetMineralPerHead : nonNeg(g.vetMineralPerHead, 0));
    const vetMineralOut = round2(headCount * vetPerHd);
    const yardageOverride = optNum(opts.yardageOverridePerHead);
    const yardagePerHd = yardageOverride != null ? nonNeg(yardageOverride, 0) : (spFeed && raw.yardagePerHead == null ? spFeed.yardagePerHead : nonNeg(g.yardagePerHead, 0));
    const yardageOut = round2(headCount * yardagePerHd);
    const labourOverride = optNum(opts.labourRepairsPerHead);
    const labourPerHd = labourOverride != null
      ? nonNeg(labourOverride, 0)
      : (spFeed && raw.labourRepairsPerHead == null
          ? nonNeg(spFeed.labourRepairsPerHead, 22)
          : nonNeg(g.labourRepairsPerHead, 45));
    const labourRepairsOut = round2(headCount * labourPerHd);
    const truckingOverride = optNum(opts.truckingOverridePerSold);
    const truckingPerSold = truckingOverride != null ? nonNeg(truckingOverride, 0) : (spFeed ? spFeed.truckingPerSold : (g.animalClass === 'fed_cattle' ? 55 : 48));
    const mktTruckOut = role === 'market' ? round2(headMarketed * truckingPerSold) : 0;
    const lpiPremOut = (role === 'market' && g.lpiEnabled && isLpiEligibleClass) ? round2(headMarketed * 28) : 0;

    // Feeder purchase cost for backgrounder / feedlot market lots
    let feederPurchaseOut = 0;
    if ((g.animalClass === 'backgrounder' || g.animalClass === 'fed_cattle') && nonNeg(g.purchaseWeightLb, 0) > 0) {
      const buyLb = lookupSlsPricePerLb(g.purchaseWeightLb, g.sex === 'heifer' ? 'heifer' : 'steer', bm);
      feederPurchaseOut = round2(headCount * g.purchaseWeightLb * buyLb);
    }

    const totalCashOutflows = round2(cashFeedOutflow + pastureOut + vetMineralOut + yardageOut + labourRepairsOut + mktTruckOut + lpiPremOut + feederPurchaseOut);
    const herdDep = role === 'breeding' ? round2(headCount * (spFeed ? (spFeed.species === 'Goats' || spFeed.species === 'Sheep' ? 28 : (spFeed.species === 'Bison' || spFeed.species === 'Horses' ? 95 : 40)) : (g.animalClass === 'bull' ? 450 : 85))) : 0;
    const totalNonCashCosts = round2(homeGrownFeedOppCost + herdDep);
    const totalFullEconomicCost = round2(totalCashOutflows + totalNonCashCosts);
    const netCashMargin = round2(grossReceipts - totalCashOutflows);
    const fullEconomicMargin = round2(grossReceipts - totalFullEconomicCost);

    const monthlyInflows = emptyArr();
    const monthlyFeedOut = emptyArr();
    const monthlyOpOut = emptyArr();
    const monthlyCapexDebtOut = emptyArr();
    const saleMo = Math.max(1, Math.min(12, Math.round(num(g.saleMonth, 10))));
    if (grossReceipts > 0) addToMonths(monthlyInflows, saleMo, grossReceipts);

    const winterW = [0.22, 0.20, 0.16, 0.08, 0, 0, 0, 0, 0, 0.04, 0.14, 0.16];
    const summerW = [0, 0, 0, 0, 0.20, 0.20, 0.20, 0.20, 0.20, 0, 0, 0];
    const evenW = new Array(12).fill(1 / 12);
    distributeByWeights(monthlyFeedOut, winterW, cashFeedOutflow);
    distributeByWeights(monthlyOpOut, summerW, pastureOut);
    distributeByWeights(monthlyOpOut, evenW, vetMineralOut + yardageOut + labourRepairsOut);
    if (mktTruckOut + lpiPremOut > 0) addToMonths(monthlyOpOut, saleMo, mktTruckOut + lpiPremOut);
    if (feederPurchaseOut > 0) addToMonths(monthlyCapexDebtOut, 11, feederPurchaseOut);

    const normIn = normalizeArraySum(monthlyInflows, grossReceipts);
    const normFeed = normalizeArraySum(monthlyFeedOut, cashFeedOutflow);
    const normOp = normalizeArraySum(monthlyOpOut, round2(pastureOut + vetMineralOut + yardageOut + labourRepairsOut + mktTruckOut + lpiPremOut));
    const normCap = normalizeArraySum(monthlyCapexDebtOut, feederPurchaseOut);
    const monthlyTotalOut = normFeed.map((f, i) => round2(f + normOp[i] + normCap[i]));
    const monthlyNet = normIn.map((inf, i) => round2(inf - monthlyTotalOut[i]));

    const expenseBreakdown = [
      { label: 'Purchased Feed (Cash)', total: cashFeedOutflow, isCash: true },
      { label: 'Home-Grown Feed (Opp. Cost)', total: homeGrownFeedOppCost, isCash: false },
      { label: 'Feeder Cattle Purchases', total: feederPurchaseOut, isCash: true },
      { label: 'Pasture & Grazing', total: pastureOut, isCash: true },
      { label: 'Vet & Mineral', total: vetMineralOut, isCash: true },
      { label: 'Yardage, Fuel & Bedding', total: yardageOut, isCash: true },
      { label: 'Labour & Repairs', total: labourRepairsOut, isCash: true },
      { label: 'Trucking, Comm. & LPI', total: round2(mktTruckOut + lpiPremOut), isCash: true },
      { label: 'Herd / Facility Dep.', total: herdDep, isCash: false },
    ].filter((x) => x.total > 0);

    return {
      id: g.id,
      type: g.animalClass,
      animalClass: g.animalClass,
      name: g.name,
      headCount,
      sex: g.sex,
      ageMonths,
      weightLb,
      role,
      saleMonth: saleMo,
      registrationNumber: g.registrationNumber || '',
      herdAssetValue,
      headMarketed,
      totalCwtMarketed,
      grossReceipts,
      lpiIndemnityPayout,
      grossFeedValue,
      cashFeedOutflow,
      homeGrownFeedOppCost,
      totalCashOutflows,
      totalNonCashCosts,
      totalFullEconomicCost,
      netCashMargin,
      netCashMarginPerHead: headCount > 0 ? round2(netCashMargin / headCount) : 0,
      fullEconomicMargin,
      cashBreakEvenPerCwt: totalCwtMarketed > 0 ? round2(totalCashOutflows / totalCwtMarketed) : 0,
      cashBreakEvenPerLb: totalCwtMarketed > 0 ? round2(totalCashOutflows / (totalCwtMarketed * 100)) : 0,
      fullEconomicBreakEvenPerCwt: totalCwtMarketed > 0 ? round2(totalFullEconomicCost / totalCwtMarketed) : 0,
      costOfGainPerLb: null,
      marketPrice: marketPriceDisplay,
      marketSourceLabel: liveMarketLabel,
      expectedPrice: expectedPriceDisplay,
      realizedPrice: realizedPriceDisplay,
      headSold,
      effectivePrice: effectivePriceDisplay,
      priceVarianceVsMarket,
      priceVarianceVsExpected,
      priceSummary: priceRef,
      expenseBreakdown,
      monthlyInflows: normIn,
      monthlyFeedOut: normFeed,
      monthlyOpOut: normOp,
      monthlyCapexDebtOut: normCap,
      monthlyTotalOut: normTotalOutFallback(monthlyTotalOut),
      monthlyNet,
    };
  }

  function normTotalOutFallback(arr) { return arr; }

  function calculateLivestockPortfolio(livestockProfile, benchmarks = null, opts = {}) {
    const bm = benchmarks || deriveLiveCattleBenchmarks(null);
    const hasGroups = Boolean(livestockProfile && Array.isArray(livestockProfile.herdGroups) && livestockProfile.herdGroups.length);
    const hasEnts = Boolean(livestockProfile && Array.isArray(livestockProfile.enterprises) && livestockProfile.enterprises.length);
    const enabled = Boolean(livestockProfile && livestockProfile.enabled && (hasGroups || hasEnts));
    const emptyArr = () => new Array(12).fill(0);

    if (!enabled) {
      return {
        enabled: false,
        premisesId: String((livestockProfile && livestockProfile.premisesId) || '').trim(),
        pastureAcres: nonNeg(livestockProfile && livestockProfile.pastureAcres, 0),
        hayAcres: nonNeg(livestockProfile && livestockProfile.hayAcres, 0),
        homeGrownFeedPct: nonNeg(livestockProfile && livestockProfile.homeGrownFeedPct, 70),
        winterFeedDays: nonNeg(livestockProfile && livestockProfile.winterFeedDays, 190),
        totalHead: 0,
        totalBreedingHead: 0,
        totalHeadMarketed: 0,
        totalCwtMarketed: 0,
        totalHerdAssetValue: 0,
        registrationCount: 0,
        totalGrossReceipts: 0,
        totalLpiPayout: 0,
        totalCashFeedOutflow: 0,
        totalHomeGrownFeedOppCost: 0,
        totalCashOutflows: 0,
        totalNonCashCosts: 0,
        totalFullEconomicCost: 0,
        totalNetCashMargin: 0,
        totalFullEconomicMargin: 0,
        weightedCashBreakEvenCwt: 0,
        weightedFullBreakEvenCwt: 0,
        monthlyInflows: emptyArr(),
        monthlyFeedOut: emptyArr(),
        monthlyOpOut: emptyArr(),
        monthlyCapexDebtOut: emptyArr(),
        monthlyTotalOut: emptyArr(),
        monthlyNet: emptyArr(),
        expenseBreakdown: [],
        herdGroups: [],
        enterprises: [],
        benchmarks: bm,
        disclosure:
          'No active livestock herd in this portfolio. Switch to Cattle inside Farm Portfolio Studio or Economics Tab A to add cattle by class, age, weight, and optional CCIA/breed registration #.',
      };
    }

    const profOpts = {
      ...opts,
      homeGrownFeedPct: opts.homeGrownFeedPct != null ? opts.homeGrownFeedPct : livestockProfile.homeGrownFeedPct,
      winterFeedDays: opts.winterFeedDays != null ? opts.winterFeedDays : livestockProfile.winterFeedDays,
    };

    const entResults = hasGroups
      ? livestockProfile.herdGroups.slice(0, 16).map((grp) => calculateHerdGroup(grp, bm, profOpts))
      : livestockProfile.enterprises.slice(0, 8).map((ent) => calculateLivestockEnterprise(ent, bm, profOpts));

    const monthlyInflows = emptyArr();
    const monthlyFeedOut = emptyArr();
    const monthlyOpOut = emptyArr();
    const monthlyCapexDebtOut = emptyArr();
    const monthlyTotalOut = emptyArr();
    const monthlyNet = emptyArr();
    const expMap = {};

    let totalHead = 0;
    let totalBreedingHead = 0;
    let totalHeadMarketed = 0;
    let totalCwtMarketed = 0;
    let totalHerdAssetValue = 0;
    let registrationCount = 0;
    let totalGrossReceipts = 0;
    let totalLpiPayout = 0;
    let totalCashFeedOutflow = 0;
    let totalHomeGrownFeedOppCost = 0;
    let totalCashOutflows = 0;
    let totalNonCashCosts = 0;
    let totalFullEconomicCost = 0;

    for (const r of entResults) {
      totalHead += r.headCount;
      if (r.role === 'breeding') totalBreedingHead += r.headCount;
      totalHeadMarketed = round2(totalHeadMarketed + r.headMarketed);
      totalCwtMarketed = round2(totalCwtMarketed + r.totalCwtMarketed);
      totalHerdAssetValue = round2(totalHerdAssetValue + (r.herdAssetValue != null ? r.herdAssetValue : (r.grossReceipts || 0)));
      if (r.registrationNumber) registrationCount += 1;
      totalGrossReceipts = round2(totalGrossReceipts + r.grossReceipts);
      totalLpiPayout = round2(totalLpiPayout + r.lpiIndemnityPayout);
      totalCashFeedOutflow = round2(totalCashFeedOutflow + r.cashFeedOutflow);
      totalHomeGrownFeedOppCost = round2(totalHomeGrownFeedOppCost + r.homeGrownFeedOppCost);
      totalCashOutflows = round2(totalCashOutflows + r.totalCashOutflows);
      totalNonCashCosts = round2(totalNonCashCosts + r.totalNonCashCosts);
      totalFullEconomicCost = round2(totalFullEconomicCost + r.totalFullEconomicCost);

      for (let i = 0; i < 12; i++) {
        monthlyInflows[i] = round2(monthlyInflows[i] + r.monthlyInflows[i]);
        monthlyFeedOut[i] = round2(monthlyFeedOut[i] + r.monthlyFeedOut[i]);
        monthlyOpOut[i] = round2(monthlyOpOut[i] + r.monthlyOpOut[i]);
        monthlyCapexDebtOut[i] = round2(monthlyCapexDebtOut[i] + r.monthlyCapexDebtOut[i]);
        monthlyTotalOut[i] = round2(monthlyTotalOut[i] + r.monthlyTotalOut[i]);
        monthlyNet[i] = round2(monthlyNet[i] + r.monthlyNet[i]);
      }

      for (const item of r.expenseBreakdown) {
        if (!expMap[item.label]) {
          expMap[item.label] = { label: item.label, total: 0, isCash: item.isCash };
        }
        expMap[item.label].total = round2(expMap[item.label].total + item.total);
      }
    }

    const totalNetCashMargin = round2(totalGrossReceipts - totalCashOutflows);
    const totalFullEconomicMargin = round2(totalGrossReceipts - totalFullEconomicCost);
    const expenseBreakdown = Object.values(expMap)
      .map((x) => ({ ...x, perHead: totalHead > 0 ? round2(x.total / totalHead) : 0 }))
      .sort((a, b) => b.total - a.total);

    return {
      enabled: true,
      mode: hasGroups ? 'herd_groups' : 'enterprises',
      premisesId: String(livestockProfile.premisesId || '').trim(),
      pastureAcres: nonNeg(livestockProfile.pastureAcres, 0),
      hayAcres: nonNeg(livestockProfile.hayAcres, 0),
      homeGrownFeedPct: nonNeg(livestockProfile.homeGrownFeedPct, 70),
      winterFeedDays: nonNeg(livestockProfile.winterFeedDays, 190),
      totalHead,
      totalBreedingHead,
      totalHeadMarketed,
      totalCwtMarketed,
      totalHerdAssetValue,
      registrationCount,
      totalGrossReceipts,
      totalLpiPayout,
      totalCashFeedOutflow,
      totalHomeGrownFeedOppCost,
      totalCashOutflows,
      totalNonCashCosts,
      totalFullEconomicCost,
      totalNetCashMargin,
      totalFullEconomicMargin,
      weightedCashBreakEvenCwt: totalCwtMarketed > 0 ? round2(totalCashOutflows / totalCwtMarketed) : 0,
      weightedFullBreakEvenCwt: totalCwtMarketed > 0 ? round2(totalFullEconomicCost / totalCwtMarketed) : 0,
      monthlyInflows,
      monthlyFeedOut,
      monthlyOpOut,
      monthlyCapexDebtOut,
      monthlyTotalOut,
      monthlyNet,
      expenseBreakdown,
      herdGroups: hasGroups ? entResults : [],
      enterprises: entResults,
      benchmarks: bm,
      disclosure:
        'Non-Double-Counting Rule: Home-grown hay and barley grown on your own farm acres are excluded from cash herd outflows (their seed/fuel/input costs already appear on the grain/forage sleeve) and tracked strictly as an opportunity cost inside Full Economic Margin & Full Break-Even.',
    };
  }

  function simulateLivestockRisk(livestockProfile, benchmarks = null, shocks = {}) {
    const bm = benchmarks || deriveLiveCattleBenchmarks(null);
    const base = calculateLivestockPortfolio(livestockProfile, bm);
    const stressed = calculateLivestockPortfolio(livestockProfile, bm, {
      cattlePricePct: num(shocks.cattlePricePct, -12),
      feedCostPct: num(shocks.feedCostPct, 20),
      weaningOrAdgPct: num(shocks.weaningOrAdgPct, 0),
      deathLossDeltaPct: num(shocks.deathLossDeltaPct, 0),
      interestDeltaPct: num(shocks.interestDeltaPct, 0),
      applyLpiFloor: Boolean(shocks.applyLpiFloor),
    });
    return {
      base,
      stressed,
      deltaCashMargin: round2(stressed.totalNetCashMargin - base.totalNetCashMargin),
      deltaEconomicMargin: round2(stressed.totalFullEconomicMargin - base.totalFullEconomicMargin),
      lpiIndemnityPayout: stressed.totalLpiPayout,
    };
  }

  /**
   * Calculate Feedlot Closeout economics, Cost of Gain, Break-Even sale price, and SCIC LPI strike options (Item #18).
   */
  function calculateFeedlotCloseout(raw = {}) {
    const headCount = Math.max(1, Math.round(nonNeg(raw.headCount, 100)));
    const inWeightLb = Math.max(100, nonNeg(raw.inWeightLb, 650));
    const purchasePricePerCwt = nonNeg(raw.purchasePricePerCwt, 395);
    const targetOutWeightLb = Math.max(inWeightLb, nonNeg(raw.targetOutWeightLb, 1350));
    const adgLbPerDay = Math.max(0.1, nonNeg(raw.adgLbPerDay, 3.2));
    const dmConversionRatio = Math.max(1, nonNeg(raw.dmConversionRatio, 6.5));
    const rationCostPerTonneDm = nonNeg(raw.rationCostPerTonneDm, 310);
    const yardagePerHeadDay = nonNeg(raw.yardagePerHeadDay, 0.65);
    const vetProcessingPerHead = nonNeg(raw.vetProcessingPerHead, 45);
    const deathLossPct = Math.min(50, Math.max(0, num(raw.deathLossPct, 1.5)));
    const shrinkPct = Math.min(25, Math.max(0, num(raw.shrinkPct, 3.0)));
    const interestRatePct = Math.max(0, num(raw.interestRatePct, 5.45));
    const expectedSalePricePerCwt = nonNeg(raw.expectedSalePricePerCwt, 275);
    const lpiWeeks = Math.max(12, Math.min(36, Math.round(num(raw.lpiWeeks, 20))));

    const totalGainLb = round2(Math.max(0, targetOutWeightLb - inWeightLb));
    const daysOnFeed = totalGainLb > 0 ? Math.round(totalGainLb / adgLbPerDay) : 0;

    const purchaseCostPerHead = (inWeightLb / 100) * purchasePricePerCwt;
    const feedDmLbPerHead = totalGainLb * dmConversionRatio;
    const feedCostPerHeadRaw = (feedDmLbPerHead / LB_PER_TONNE) * rationCostPerTonneDm;
    const feedCostPerHead = round2(feedCostPerHeadRaw);
    const yardageTotalPerHeadRaw = daysOnFeed * yardagePerHeadDay;
    const yardageTotalPerHead = round2(yardageTotalPerHeadRaw);

    const avgCapitalAtRisk = purchaseCostPerHead + 0.5 * (feedCostPerHeadRaw + yardageTotalPerHeadRaw + vetProcessingPerHead);
    const interestPerHeadRaw = avgCapitalAtRisk * (interestRatePct / 100) * (daysOnFeed / 365);
    const interestPerHead = round2(interestPerHeadRaw);

    const deathLossFrac = deathLossPct / 100;
    const deathLossCostPerHeadRaw = avgCapitalAtRisk * deathLossFrac;
    const deathLossCostPerHead = round2(deathLossCostPerHeadRaw);

    const feedOnlyCogPerLb = totalGainLb > 0 ? round2(feedCostPerHeadRaw / totalGainLb) : 0;
    const totalNonPurchaseCostPerHead = feedCostPerHeadRaw + yardageTotalPerHeadRaw + vetProcessingPerHead + interestPerHeadRaw + deathLossCostPerHeadRaw;
    const totalCostOfGainPerLb = totalGainLb > 0 ? round2(totalNonPurchaseCostPerHead / totalGainLb) : 0;

    const totalCostPerHead = purchaseCostPerHead + totalNonPurchaseCostPerHead;
    const shrunkOutWeightLb = targetOutWeightLb * (1 - shrinkPct / 100);
    const breakEvenSalePerCwt = shrunkOutWeightLb > 0 ? round2((totalCostPerHead / shrunkOutWeightLb) * 100) : 0;

    const projectedGrossPerHead = round2((shrunkOutWeightLb / 100) * expectedSalePricePerCwt);
    const projectedNetPerHead = round2(projectedGrossPerHead - totalCostPerHead);
    const projectedLotNet = round2(projectedNetPerHead * headCount);

    const lpiConfigs = [
      { weeks: 12, strikeFactor: 0.95, premiumRate: 0.014 },
      { weeks: 16, strikeFactor: 0.955, premiumRate: 0.018 },
      { weeks: 20, strikeFactor: 0.96, premiumRate: 0.022 },
      { weeks: 24, strikeFactor: 0.965, premiumRate: 0.026 },
    ];
    const lpiStrikeOptions = lpiConfigs.map((cfg) => {
      const strikePerCwt = round2(expectedSalePricePerCwt * cfg.strikeFactor);
      const estPremiumPerCwt = round2(strikePerCwt * cfg.premiumRate);
      return {
        weeks: cfg.weeks,
        strikePerCwt,
        estPremiumPerCwt,
        netFloorPerCwt: round2(strikePerCwt - estPremiumPerCwt),
      };
    });

    return {
      headCount,
      inWeightLb: round2(inWeightLb),
      targetOutWeightLb: round2(targetOutWeightLb),
      shrunkOutWeightLb: round2(shrunkOutWeightLb),
      purchasePricePerCwt: round2(purchasePricePerCwt),
      expectedSalePricePerCwt: round2(expectedSalePricePerCwt),
      adgLbPerDay: round2(adgLbPerDay),
      dmConversionRatio: round2(dmConversionRatio),
      lpiWeeks,
      daysOnFeed,
      totalGainLb,
      purchaseCostPerHead: round2(purchaseCostPerHead),
      feedCostPerHead,
      yardageTotalPerHead,
      vetProcessingPerHead: round2(vetProcessingPerHead),
      interestPerHead,
      deathLossCostPerHead,
      totalCostPerHead: round2(totalCostPerHead),
      totalCostOfGainPerLb,
      feedOnlyCogPerLb,
      breakEvenSalePerCwt,
      projectedGrossPerHead,
      projectedNetPerHead,
      projectedLotNet,
      lpiStrikeOptions,
    };
  }

  return {
    MONTH_KEYS,
    LIVESTOCK_TEMPLATES,
    CATTLE_CLASS_TEMPLATES,
    DEFAULT_LIVESTOCK_PROFILE,
    deriveLiveCattleBenchmarks,
    deriveLiveSpecialtyBenchmarks,
    lookupSpecialtyLivestockBenchmark,
    lookupSlsPricePerLb,
    createLivestockEnterprise,
    createHerdGroup,
    createStarterHerdGroups,
    formatLivestockSummary,
    calculateHerdGroup,
    calculateLivestockEnterprise,
    calculateLivestockPortfolio,
    simulateLivestockRisk,
    calculateFeedlotCloseout,
  };
});
