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
      const m = String(fedLiveBm.value || '').match(/\$([0-9]{3}(?:\.[0-9]+)?)s?\/cwt/i);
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

  const DEFAULT_LIVESTOCK_PROFILE = {
    enabled: true,
    pastureAcres: 320,
    hayAcres: 160,
    homeGrownFeedPct: 70,
    winterFeedDays: 190,
    notes: 'Mixed grain & cow-calf operation — home-grown hay/barley opportunity cost tracked separately to prevent double counting.',
    enterprises: [
      { ...LIVESTOCK_TEMPLATES.cow_calf, id: 'live_cow_calf_default' },
    ],
  };

  function formatLivestockSummary(livestockProfile) {
    if (!livestockProfile || !livestockProfile.enabled || !Array.isArray(livestockProfile.enterprises) || !livestockProfile.enterprises.length) {
      return '';
    }
    const parts = livestockProfile.enterprises.slice(0, 4).map((e) => {
      const mIdx = Math.max(0, Math.min(11, Math.round(num(e.saleMonth, 10)) - 1));
      const mNext = (mIdx + 1) % 12;
      const mLbl = e.type === 'cow_calf' && e.splitSaleNextMonth
        ? `${MONTH_KEYS[mIdx]}/${MONTH_KEYS[mNext]}`
        : MONTH_KEYS[mIdx];
      const unitLbl = e.type === 'cow_calf'
        ? 'Cow-Calf Pairs'
        : (e.type === 'backgrounding' ? 'Backgrounding Hd' : 'Feedlot Hd');
      return `${Math.round(nonNeg(e.headCount, 0)).toLocaleString()} ${unitLbl} (${mLbl})`;
    });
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

  function calculateLivestockPortfolio(livestockProfile, benchmarks = null, opts = {}) {
    const bm = benchmarks || deriveLiveCattleBenchmarks(null);
    const enabled = Boolean(livestockProfile && livestockProfile.enabled && Array.isArray(livestockProfile.enterprises) && livestockProfile.enterprises.length);
    const emptyArr = () => new Array(12).fill(0);

    if (!enabled) {
      return {
        enabled: false,
        pastureAcres: nonNeg(livestockProfile && livestockProfile.pastureAcres, 0),
        hayAcres: nonNeg(livestockProfile && livestockProfile.hayAcres, 0),
        homeGrownFeedPct: nonNeg(livestockProfile && livestockProfile.homeGrownFeedPct, 70),
        winterFeedDays: nonNeg(livestockProfile && livestockProfile.winterFeedDays, 190),
        totalHead: 0,
        totalHeadMarketed: 0,
        totalCwtMarketed: 0,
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
        enterprises: [],
        benchmarks: bm,
        disclosure:
          'No active livestock enterprise in this portfolio. Enable a Cow-Calf, Backgrounding, or Feedlot sleeve inside Farm Portfolio or Tab G to include cattle cash flows.',
      };
    }

    const profOpts = {
      ...opts,
      homeGrownFeedPct: opts.homeGrownFeedPct != null ? opts.homeGrownFeedPct : livestockProfile.homeGrownFeedPct,
    };

    const entResults = livestockProfile.enterprises.slice(0, 8).map((ent) => calculateLivestockEnterprise(ent, bm, profOpts));
    const monthlyInflows = emptyArr();
    const monthlyFeedOut = emptyArr();
    const monthlyOpOut = emptyArr();
    const monthlyCapexDebtOut = emptyArr();
    const monthlyTotalOut = emptyArr();
    const monthlyNet = emptyArr();
    const expMap = {};

    let totalHead = 0;
    let totalHeadMarketed = 0;
    let totalCwtMarketed = 0;
    let totalGrossReceipts = 0;
    let totalLpiPayout = 0;
    let totalCashFeedOutflow = 0;
    let totalHomeGrownFeedOppCost = 0;
    let totalCashOutflows = 0;
    let totalNonCashCosts = 0;
    let totalFullEconomicCost = 0;

    for (const r of entResults) {
      totalHead += r.headCount;
      totalHeadMarketed = round2(totalHeadMarketed + r.headMarketed);
      totalCwtMarketed = round2(totalCwtMarketed + r.totalCwtMarketed);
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
      pastureAcres: nonNeg(livestockProfile.pastureAcres, 0),
      hayAcres: nonNeg(livestockProfile.hayAcres, 0),
      homeGrownFeedPct: nonNeg(livestockProfile.homeGrownFeedPct, 70),
      winterFeedDays: nonNeg(livestockProfile.winterFeedDays, 190),
      totalHead,
      totalHeadMarketed,
      totalCwtMarketed,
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

  return {
    MONTH_KEYS,
    LIVESTOCK_TEMPLATES,
    DEFAULT_LIVESTOCK_PROFILE,
    deriveLiveCattleBenchmarks,
    lookupSlsPricePerLb,
    createLivestockEnterprise,
    formatLivestockSummary,
    calculateLivestockEnterprise,
    calculateLivestockPortfolio,
    simulateLivestockRisk,
  };
});
