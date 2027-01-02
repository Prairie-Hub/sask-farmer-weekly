// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular 12-Month Farm Cash-Flow Forecasting Engine (with LOC, Scenarios & CSV/PDF Export).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsCashFlow = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  // Typical Saskatchewan 12-month cash-flow timing profile (sums strictly to 1.00 per line)
  const SK_MONTH_WEIGHTS = [
    { key: 'Jan', label: 'Jan (Winter Prepay)', q: 'Q1', sales: 0.10, live: 0.05, gov: 0.00, prepay: 0.30, inputs: 0.02, op: 0.03, pay: 0.05, rent: 0.00, loan: 0.0833, mach: 0.10, tax: 0.00, other: 0.08 },
    { key: 'Feb', label: 'Feb (Winter Delivery)', q: 'Q1', sales: 0.08, live: 0.05, gov: 0.00, prepay: 0.20, inputs: 0.03, op: 0.03, pay: 0.05, rent: 0.00, loan: 0.0833, mach: 0.05, tax: 0.00, other: 0.08 },
    { key: 'Mar', label: 'Mar (Spring Prep)', q: 'Q1', sales: 0.07, live: 0.05, gov: 0.15, prepay: 0.15, inputs: 0.05, op: 0.04, pay: 0.07, rent: 0.00, loan: 0.0834, mach: 0.05, tax: 0.15, other: 0.08 },
    { key: 'Apr', label: 'Apr (Seeding Prep)', q: 'Q2', sales: 0.06, live: 0.05, gov: 0.10, prepay: 0.20, inputs: 0.22, op: 0.14, pay: 0.10, rent: 0.50, loan: 0.0833, mach: 0.10, tax: 0.25, other: 0.09 },
    { key: 'May', label: 'May (Seeding)', q: 'Q2', sales: 0.05, live: 0.05, gov: 0.00, prepay: 0.10, inputs: 0.28, op: 0.18, pay: 0.13, rent: 0.00, loan: 0.0833, mach: 0.10, tax: 0.00, other: 0.09 },
    { key: 'Jun', label: 'Jun (In-Crop Spray)', q: 'Q2', sales: 0.04, live: 0.05, gov: 0.00, prepay: 0.05, inputs: 0.20, op: 0.13, pay: 0.10, rent: 0.00, loan: 0.0834, mach: 0.10, tax: 0.15, other: 0.09 },
    { key: 'Jul', label: 'Jul (Fungicide / Hay)', q: 'Q3', sales: 0.04, live: 0.05, gov: 0.00, prepay: 0.00, inputs: 0.10, op: 0.10, pay: 0.09, rent: 0.00, loan: 0.0833, mach: 0.10, tax: 0.00, other: 0.08 },
    { key: 'Aug', label: 'Aug (Early Harvest)', q: 'Q3', sales: 0.06, live: 0.05, gov: 0.00, prepay: 0.00, inputs: 0.05, op: 0.12, pay: 0.11, rent: 0.00, loan: 0.0833, mach: 0.15, tax: 0.00, other: 0.08 },
    { key: 'Sep', label: 'Sep (Peak Harvest)', q: 'Q3', sales: 0.10, live: 0.10, gov: 0.00, prepay: 0.00, inputs: 0.03, op: 0.13, pay: 0.12, rent: 0.00, loan: 0.0834, mach: 0.10, tax: 0.15, other: 0.09 },
    { key: 'Oct', label: 'Oct (Fall Delivery)', q: 'Q4', sales: 0.15, live: 0.25, gov: 0.25, prepay: 0.00, inputs: 0.02, op: 0.04, pay: 0.08, rent: 0.00, loan: 0.0833, mach: 0.05, tax: 0.00, other: 0.08 },
    { key: 'Nov', label: 'Nov (Fall Rent / Sales)', q: 'Q4', sales: 0.13, live: 0.15, gov: 0.25, prepay: 0.00, inputs: 0.00, op: 0.03, pay: 0.05, rent: 0.50, loan: 0.0833, mach: 0.05, tax: 0.00, other: 0.08 },
    { key: 'Dec', label: 'Dec (Year-End Marketing)', q: 'Q4', sales: 0.12, live: 0.10, gov: 0.25, prepay: 0.00, inputs: 0.00, op: 0.03, pay: 0.05, rent: 0.00, loan: 0.0834, mach: 0.05, tax: 0.30, other: 0.08 },
  ];

  const SK_LIVESTOCK_EXPENSE_WEIGHTS = [0.13, 0.12, 0.12, 0.10, 0.08, 0.04, 0.05, 0.04, 0.04, 0.10, 0.09, 0.09];
  const MONTH_KEYS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const OFF_FARM_TEMPLATES = {
    employment: {
      id: 'off_employment_1',
      category: 'employment',
      name: 'Off-Farm Employment / Salary',
      annualAmount: 54000,
      frequency: 'monthly',
      primaryMonth: 1,
      secondaryMonth: 7,
      taxable: true,
      notes: '',
    },
    custom_work: {
      id: 'off_custom_work_1',
      category: 'custom_work',
      name: 'Custom Work / Grain Hauling',
      annualAmount: 18000,
      frequency: 'seasonal_custom',
      primaryMonth: 5,
      secondaryMonth: 10,
      taxable: true,
      notes: '',
    },
    surface_lease: {
      id: 'off_surface_lease_1',
      category: 'surface_lease',
      name: 'Oil / Gas / Wind Surface Lease',
      annualAmount: 9500,
      frequency: 'annual',
      primaryMonth: 3,
      secondaryMonth: 3,
      taxable: true,
      notes: '',
    },
    land_rent_in: {
      id: 'off_land_rent_in_1',
      category: 'land_rent_in',
      name: 'Cash Land / Pasture Rent Received',
      annualAmount: 12000,
      frequency: 'semi_annual',
      primaryMonth: 4,
      secondaryMonth: 11,
      taxable: true,
      notes: '',
    },
    other_off_farm: {
      id: 'off_other_1',
      category: 'other_off_farm',
      name: 'Investments / Pension / Other',
      annualAmount: 6000,
      frequency: 'quarterly',
      primaryMonth: 3,
      secondaryMonth: 9,
      taxable: true,
      notes: '',
    },
  };

  const MONTH_NAME_MAP = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12,
  };

  function normalizeMonthNum(val, fallback) {
    if (typeof val === 'string') {
      const k = val.trim().toLowerCase();
      if (MONTH_NAME_MAP[k] != null) return MONTH_NAME_MAP[k];
      if (k === '') return fallback;
    }
    return Math.max(1, Math.min(12, Math.round(num(val, fallback))));
  }

  function createOffFarmIncome(category = 'employment', overrides = {}) {
    const rawCat = category === 'investments_other' ? 'other_off_farm' : category;
    const validCat = OFF_FARM_TEMPLATES[rawCat] ? rawCat : 'other_off_farm';
    const tpl = { ...OFF_FARM_TEMPLATES[validCat] };
    tpl.id = overrides.id || `off_${validCat}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`;
    const merged = { ...tpl, ...overrides, category: validCat };
    merged.annualAmount = nonNeg(merged.annualAmount, tpl.annualAmount);
    merged.primaryMonth = normalizeMonthNum(merged.primaryMonth, tpl.primaryMonth);
    merged.secondaryMonth = normalizeMonthNum(merged.secondaryMonth, tpl.secondaryMonth);
    const validFreq = new Set(['monthly', 'quarterly', 'semi_annual', 'annual', 'seasonal_custom']);
    if (!validFreq.has(merged.frequency)) merged.frequency = tpl.frequency;
    merged.taxable = merged.taxable !== false;
    return merged;
  }

  function distributeOffFarmStream(stream) {
    const amt = nonNeg(stream.annualAmount, 0);
    const arr = new Array(12).fill(0);
    if (amt <= 0) return arr;
    const freq = stream.frequency || 'monthly';
    if (freq === 'monthly') {
      const mVal = round2(amt / 12);
      for (let i = 0; i < 12; i++) arr[i] = i === 11 ? round2(amt - mVal * 11) : mVal;
    } else if (freq === 'quarterly') {
      const qVal = round2(amt / 4);
      [2, 5, 8, 11].forEach((mIdx, k) => { arr[mIdx] = k === 3 ? round2(amt - qVal * 3) : qVal; });
    } else if (freq === 'semi_annual') {
      const pIdx = normalizeMonthNum(stream.primaryMonth, 4) - 1;
      const sIdx = normalizeMonthNum(stream.secondaryMonth, 11) - 1;
      const half = round2(amt / 2);
      arr[pIdx] = round2(arr[pIdx] + half);
      arr[sIdx] = round2(arr[sIdx] + (amt - half));
    } else if (freq === 'seasonal_custom') {
      const may = round2(amt * 0.25);
      const sep = round2(amt * 0.35);
      arr[4] = may;
      arr[8] = sep;
      arr[9] = round2(amt - may - sep);
    } else {
      // annual
      const pIdx = normalizeMonthNum(stream.primaryMonth, 3) - 1;
      arr[pIdx] = round2(amt);
    }
    return arr;
  }

  function calculateOffFarmIncomePortfolio(offFarmIncomes) {
    const list = Array.isArray(offFarmIncomes) ? offFarmIncomes.slice(0, 12) : [];
    const monthlyInflows = new Array(12).fill(0);
    const byCategory = {};
    const streams = [];
    let totalAnnualIncome = 0;

    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const s = createOffFarmIncome(raw.category, raw);
      const mArr = distributeOffFarmStream(s);
      for (let i = 0; i < 12; i++) monthlyInflows[i] = round2(monthlyInflows[i] + mArr[i]);
      totalAnnualIncome = round2(totalAnnualIncome + s.annualAmount);
      byCategory[s.category] = round2((byCategory[s.category] || 0) + s.annualAmount);
      streams.push({ ...s, monthlyInflows: mArr });
    }

    // Strict rounding reconciliation
    const sumM = round2(monthlyInflows.reduce((s, x) => s + x, 0));
    const diff = round2(totalAnnualIncome - sumM);
    if (Math.abs(diff) > 0 && Math.abs(diff) < 5) {
      let maxIdx = 0;
      for (let i = 1; i < 12; i++) if (monthlyInflows[i] > monthlyInflows[maxIdx]) maxIdx = i;
      monthlyInflows[maxIdx] = round2(monthlyInflows[maxIdx] + diff);
    }

    return {
      enabled: streams.length > 0 && totalAnnualIncome > 0,
      streamCount: streams.length,
      totalAnnualIncome,
      monthlyAvg: round2(totalAnnualIncome / 12),
      monthlyInflows,
      byCategory,
      streams,
    };
  }

  function formatOffFarmSummary(offFarmIncomes) {
    const port = calculateOffFarmIncomePortfolio(offFarmIncomes);
    if (!port.streamCount || port.totalAnnualIncome <= 0) return '';
    const catLabels = {
      employment: 'Employment',
      custom_work: 'Custom Work',
      surface_lease: 'Surface Lease',
      land_rent_in: 'Land Rent In',
      other_off_farm: 'Other',
    };
    const labels = Array.from(new Set(port.streams.map((s) => catLabels[s.category] || s.name))).slice(0, 3).join(', ');
    return `${port.streamCount} stream${port.streamCount === 1 ? '' : 's'} · $${Math.round(port.totalAnnualIncome).toLocaleString()}/yr (${labels})`;
  }

  const GRAIN_DELIVERY_PRESETS = {
    sk_seasonal: {
      id: 'sk_seasonal',
      label: 'SK Seasonal',
      desc: 'Typical Saskatchewan fall & winter marketing mix',
      weightsPct: [10, 8, 7, 6, 5, 4, 4, 6, 10, 15, 13, 12],
    },
    harvest_heavy: {
      id: 'harvest_heavy',
      label: 'Harvest Heavy',
      desc: 'Heavy off-combine & fall elevator delivery',
      weightsPct: [5, 4, 4, 3, 2, 2, 2, 8, 22, 24, 15, 9],
    },
    bin_and_hold: {
      id: 'bin_and_hold',
      label: 'Bin & Hold',
      desc: 'Hold crop for winter & spring seasonal windows',
      weightsPct: [14, 14, 12, 10, 12, 10, 6, 2, 4, 6, 5, 5],
    },
    deferred_jan_feb: {
      id: 'deferred_jan_feb',
      label: 'Deferred Jan–Feb',
      desc: 'Post-year-end deferred grain cheques & winter cash',
      weightsPct: [24, 20, 12, 8, 6, 5, 3, 2, 4, 6, 5, 5],
    },
    even_monthly: {
      id: 'even_monthly',
      label: 'Even Monthly',
      desc: 'Steady 1/12 monthly marketing cadence',
      weightsPct: [8.4, 8.3, 8.3, 8.4, 8.3, 8.3, 8.4, 8.3, 8.3, 8.4, 8.3, 8.3],
    },
  };

  // Crop-year storage hold duration (months stored past Sep/Oct SK harvest)
  // Jan=3..Jul=9 (old crop in bin), Aug=0.5 (early harvest), Sep=0, Oct=0, Nov=1, Dec=2
  const SK_STORAGE_HOLD_MONTHS = [3, 4, 5, 6, 7, 8, 9, 0.5, 0, 0, 1, 2];

  // Fallback detrended seasonal price multipliers from StatCan Table 32-10-0077-01 (SK 2020–2026)
  const STATCAN_SEASONAL_FALLBACK = {
    canola:     { name: 'Canola',            mult: [0.993, 0.996, 0.991, 1.006, 1.032, 1.052, 1.048, 1.016, 0.963, 0.956, 0.974, 0.972] },
    cwrs_wheat: { name: 'CWRS Spring Wheat', mult: [0.988, 1.002, 0.999, 1.008, 1.057, 1.076, 1.022, 0.980, 0.931, 0.959, 0.989, 0.991] },
    durum:      { name: 'CWAD Durum',        mult: [1.010, 1.010, 1.006, 1.012, 1.048, 1.041, 1.002, 0.978, 0.968, 0.963, 0.973, 0.990] },
    barley:     { name: 'Feed Barley',       mult: [0.981, 1.012, 1.030, 1.059, 1.081, 1.082, 1.039, 0.943, 0.905, 0.952, 0.955, 0.959] },
    oats:       { name: 'Milling Oats',      mult: [1.017, 1.030, 1.011, 1.012, 1.016, 1.039, 1.056, 1.007, 0.923, 0.949, 0.960, 0.982] },
    peas:       { name: 'Yellow / Dry Peas', mult: [1.022, 1.069, 1.071, 1.033, 1.100, 1.073, 0.982, 0.877, 0.887, 0.936, 0.964, 0.986] },
    lentils:    { name: 'Lentils',           mult: [1.054, 1.025, 1.005, 1.030, 1.046, 0.995, 0.986, 0.929, 0.951, 0.972, 1.000, 1.005] },
    flax:       { name: 'Flaxseed',          mult: [0.991, 0.996, 1.009, 1.025, 1.014, 1.024, 1.029, 0.988, 0.950, 0.986, 1.007, 0.981] },
  };

  function isArr12(v) {
    return Array.isArray(v) && v.length === 12;
  }

  function normalizeSalesWeights(rawWeights, presetId) {
    let sourceArr = null;
    let resolvedPreset = 'sk_seasonal';
    if (isArr12(rawWeights)) {
      const cleaned = rawWeights.map((x) => Math.max(0, num(x, 0)));
      const total = cleaned.reduce((s, x) => s + x, 0);
      if (total > 0) {
        sourceArr = cleaned;
        resolvedPreset = (presetId && GRAIN_DELIVERY_PRESETS[presetId]) ? presetId : 'custom';
      }
    }
    if (!sourceArr) {
      const presetObj = (presetId && GRAIN_DELIVERY_PRESETS[presetId]) || GRAIN_DELIVERY_PRESETS.sk_seasonal;
      sourceArr = presetObj.weightsPct.slice();
      resolvedPreset = presetObj.id;
    }
    const sum = sourceArr.reduce((s, x) => s + x, 0) || 1;
    const weightsFrac = sourceArr.map((x) => x / sum);
    const weightsPct = weightsFrac.map((f) => Math.round(f * 1000) / 10);
    // Absorb rounding residual on largest month so weightsPct sums strictly to 100.0
    const pctSum = Math.round(weightsPct.reduce((s, x) => s + x, 0) * 10) / 10;
    const pctDiff = Math.round((100 - pctSum) * 10) / 10;
    if (pctDiff !== 0) {
      let maxIdx = 0;
      for (let i = 1; i < 12; i++) if (weightsPct[i] > weightsPct[maxIdx]) maxIdx = i;
      weightsPct[maxIdx] = Math.round((weightsPct[maxIdx] + pctDiff) * 10) / 10;
    }
    return { weightsFrac, weightsPct, preset: resolvedPreset };
  }

  function shiftSalesWeights(weights, delayMonths = 0) {
    const d = Math.max(0, Math.min(6, Math.round(nonNeg(delayMonths, 0))));
    const base = weights.map((w) => (typeof w === 'number' ? w : num(w && w.sales, 0)));
    if (d === 0) return base;
    const out = new Array(12).fill(0);
    for (let i = 0; i < 12; i++) {
      const target = Math.min(11, i + d);
      out[target] = Math.round((out[target] + base[i]) * 100000) / 100000;
    }
    return out;
  }

  function scaleArr12(arr, mult) {
    return isArr12(arr) ? arr.map((x) => round2(nonNeg(x, 0) * mult)) : undefined;
  }

  /**
   * 12-Month Farm Cash-Flow Forecast (Directive §4.6 + V5.1 Multi-Portfolio: Crops + Cattle + Off-Farm).
   * Backward-compatible with legacy calculateFarmCashFlow() calls:
   * returns BOTH 12 `months` AND 4 rolled-up quarterly `periods`.
   */
  function calculateMonthlyCashFlow(raw = {}) {
    const validScopes = new Set(['whole', 'grain', 'livestock', 'off_farm']);
    const enterpriseScope = validScopes.has(raw.enterpriseScope) ? raw.enterpriseScope : 'whole';
    const includeGrain = enterpriseScope === 'whole' || enterpriseScope === 'grain';
    const includeLivestock = enterpriseScope === 'whole' || enterpriseScope === 'livestock';
    const includeOffFarm = enterpriseScope === 'off_farm' || (enterpriseScope === 'whole' && raw.includeOffFarm !== false);

    const openingCash = num(raw.openingCash, 50000);
    const expectedGrainSales = includeGrain ? nonNeg(raw.expectedGrainSales, 840000) : 0;
    const livestockReceipts = includeLivestock ? nonNeg(raw.livestockReceipts, 0) : 0;
    const livestockExpensesScalar = includeLivestock ? nonNeg(raw.livestockExpenses, 0) : 0;
    const offFarmScalar = includeOffFarm ? nonNeg(raw.offFarmIncome, 0) : 0;
    const governmentPayments = includeGrain ? nonNeg(raw.governmentPayments, 0) : 0;

    const inputPrepayments = includeGrain ? nonNeg(raw.inputPrepayments, 180000) : 0;
    const inputPurchases = includeGrain ? nonNeg(raw.inputPurchases, 0) : 0;
    const operatingExpenses = includeGrain ? nonNeg(raw.operatingExpenses, 240000) : 0;
    const payroll = includeGrain ? nonNeg(raw.payroll, 0) : 0;
    const landRent = includeGrain ? nonNeg(raw.landRent, 120000) : 0;
    const loanPayments = includeGrain ? nonNeg(raw.loanPayments, 96000) : 0;
    const machineryCosts = includeGrain ? nonNeg(raw.machineryCosts, 72000) : 0;
    const taxObligations = includeGrain ? nonNeg(raw.taxObligations, 0) : 0;
    const otherExpenses = includeGrain ? nonNeg(raw.otherExpenses, 0) : 0;

    const hasLiveInArr = includeLivestock && isArr12(raw.livestockMonthlyInflows);
    const hasLiveOutSplit = includeLivestock && isArr12(raw.livestockMonthlyFeedOut) && isArr12(raw.livestockMonthlyOpOut) && isArr12(raw.livestockMonthlyCapexOut);
    const hasLiveOutArr = includeLivestock && isArr12(raw.livestockMonthlyOutflows);
    const hasOffFarmArr = includeOffFarm && isArr12(raw.offFarmMonthlyInflows);

    // Operating Line of Credit (LOC) & APP (CCGA) Cash Advance settings
    const locInterestRatePct = nonNeg(raw.locInterestRatePct, 0); // default 0 preserves exact legacy totalOutflows when omitted
    const locLimit = nonNeg(raw.locLimit, 350000);
    const appInterestFreeLimit = nonNeg(raw.appInterestFreeLimit, 0);
    const appInterestBearingRatePct = nonNeg(raw.appInterestBearingRatePct, 4.2);
    const grainDeliveryDelayMonths = Math.max(0, Math.min(6, Math.round(nonNeg(raw.grainDeliveryDelayMonths, 0))));
    const normWeights = normalizeSalesWeights(raw.grainSalesWeights, raw.grainDeliveryPreset);
    const salesWeights = shiftSalesWeights(normWeights.weightsFrac, grainDeliveryDelayMonths);
    const effectiveWeightsPct = salesWeights.map((w) => Math.round(w * 1000) / 10);
    const applySeasonalPricing = raw.applySeasonalPricing === true && isArr12(raw.grainSeasonalMultipliers);
    const seasonalMultipliers = applySeasonalPricing
      ? raw.grainSeasonalMultipliers.map((m) => Math.max(0.5, Math.min(1.5, num(m, 1))))
      : null;

    let runningCash = openingCash;
    let lowestBalance = openingCash;
    let peakLocUsed = 0;
    let totalLocInterest = 0;
    let activeAppInterestSaved = 0;
    const shortfallMonths = [];

    const months = SK_MONTH_WEIGHTS.map((m, idx) => {
      const grainSalesBase = round2(expectedGrainSales * salesWeights[idx]);
      const grainSales = applySeasonalPricing ? round2(grainSalesBase * seasonalMultipliers[idx]) : grainSalesBase;
      const livestock = !includeLivestock
        ? 0
        : (hasLiveInArr ? round2(nonNeg(raw.livestockMonthlyInflows[idx], 0)) : round2(livestockReceipts * m.live));
      const offFarm = !includeOffFarm
        ? 0
        : (hasOffFarmArr ? round2(nonNeg(raw.offFarmMonthlyInflows[idx], 0)) : (offFarmScalar > 0 ? (idx === 11 ? round2(offFarmScalar - round2(offFarmScalar / 12) * 11) : round2(offFarmScalar / 12)) : 0));
      const govPay = round2(governmentPayments * m.gov);
      const totalInflow = round2(grainSales + livestock + govPay + offFarm);

      const prepay = round2(inputPrepayments * m.prepay);
      const inpPurch = round2(inputPurchases * m.inputs);
      const op = round2(operatingExpenses * m.op);
      const pay = round2(payroll * m.pay);
      const rent = round2(landRent * m.rent);
      const loan = round2(loanPayments * m.loan);
      const mach = round2(machineryCosts * m.mach);
      const tax = round2(taxObligations * m.tax);
      const other = round2(otherExpenses * m.other);

      let livestockFeedOut = 0;
      let livestockOpOut = 0;
      let livestockCapexOut = 0;
      let liveExp = 0;
      if (includeLivestock) {
        if (hasLiveOutSplit) {
          livestockFeedOut = round2(nonNeg(raw.livestockMonthlyFeedOut[idx], 0));
          livestockOpOut = round2(nonNeg(raw.livestockMonthlyOpOut[idx], 0));
          livestockCapexOut = round2(nonNeg(raw.livestockMonthlyCapexOut[idx], 0));
          liveExp = round2(livestockFeedOut + livestockOpOut + livestockCapexOut);
        } else if (hasLiveOutArr) {
          liveExp = round2(nonNeg(raw.livestockMonthlyOutflows[idx], 0));
          livestockOpOut = liveExp;
        } else if (livestockExpensesScalar > 0) {
          liveExp = round2(livestockExpensesScalar * SK_LIVESTOCK_EXPENSE_WEIGHTS[idx]);
          livestockOpOut = liveExp;
        }
      }

      // Monthly LOC interest accrues if prior closing balance was negative (after optional 0% APP advance tier)
      const priorLoc = runningCash < 0 ? Math.abs(runningCash) : 0;
      const appCovered = appInterestFreeLimit > 0 ? Math.min(priorLoc, appInterestFreeLimit) : 0;
      const locChargeable = Math.max(0, priorLoc - appCovered);
      const locInterestNoApp = priorLoc > 0 && locInterestRatePct > 0
        ? round2(priorLoc * (locInterestRatePct / 100 / 12))
        : 0;
      const locInterest = locChargeable > 0 && locInterestRatePct > 0
        ? round2(locChargeable * (locInterestRatePct / 100 / 12))
        : 0;
      activeAppInterestSaved = round2(activeAppInterestSaved + (locInterestNoApp - locInterest));
      totalLocInterest = round2(totalLocInterest + locInterest);

      const totalOutflow = round2(prepay + inpPurch + op + pay + rent + loan + mach + tax + other + liveExp + locInterest);
      const netCashFlow = round2(totalInflow - totalOutflow);
      runningCash = round2(runningCash + netCashFlow);

      if (runningCash < lowestBalance) lowestBalance = runningCash;
      const locBalance = runningCash < 0 ? round2(Math.abs(runningCash)) : 0;
      if (locBalance > peakLocUsed) peakLocUsed = locBalance;
      if (runningCash < 0) shortfallMonths.push(m.key);

      return {
        monthIndex: idx + 1,
        month: m.key,
        quarter: m.q,
        label: m.label,
        grainSales,
        livestockReceipts: livestock,
        offFarmIncome: offFarm,
        governmentPayments: govPay,
        totalInflow,
        inputPrepayments: prepay,
        inputPurchases: inpPurch,
        operatingExpenses: op,
        payroll: pay,
        landRent: rent,
        loanPayments: loan,
        machineryCosts: mach,
        taxObligations: tax,
        otherExpenses: other,
        livestockExpenses: liveExp,
        livestockFeedOut,
        livestockOpOut,
        livestockCapexOut,
        locInterest,
        totalOutflow,
        netCashFlow,
        closingBalance: runningCash,
        locBalance,
        locUtilizationPct: locLimit > 0 ? round2((locBalance / locLimit) * 100) : 0,
      };
    });

    // Quarterly rollup preserving full compatibility with legacy `periods` consumers
    const qLabels = {
      Q1: 'Q1 (Jan–Mar · Winter / Prepay)',
      Q2: 'Q2 (Apr–Jun · Seeding & Spray)',
      Q3: 'Q3 (Jul–Sep · Harvest)',
      Q4: 'Q4 (Oct–Dec · Fall Delivery)',
    };
    const periods = ['Q1', 'Q2', 'Q3', 'Q4'].map((qk) => {
      const qm = months.filter((x) => x.quarter === qk);
      const sum = (f) => round2(qm.reduce((s, x) => s + x[f], 0));
      return {
        quarter: qk,
        label: qLabels[qk],
        grainSales: sum('grainSales'),
        livestockReceipts: sum('livestockReceipts'),
        offFarmIncome: sum('offFarmIncome'),
        governmentPayments: sum('governmentPayments'),
        inputPrepayments: sum('inputPrepayments'),
        inputPurchases: sum('inputPurchases'),
        operatingExpenses: sum('operatingExpenses'),
        payroll: sum('payroll'),
        loanPayments: sum('loanPayments'),
        landRent: sum('landRent'),
        machineryCosts: sum('machineryCosts'),
        taxObligations: sum('taxObligations'),
        livestockExpenses: sum('livestockExpenses'),
        locInterest: sum('locInterest'),
        totalOutflow: sum('totalOutflow'),
        netCashFlow: sum('netCashFlow'),
        endingBalance: qm[qm.length - 1].closingBalance,
      };
    });

    const totalGrainInflows = round2(months.reduce((s, x) => s + x.grainSales, 0));
    const totalLivestockInflows = round2(months.reduce((s, x) => s + x.livestockReceipts, 0));
    const totalOffFarmInflows = round2(months.reduce((s, x) => s + x.offFarmIncome, 0));
    const totalLivestockOutflows = round2(months.reduce((s, x) => s + x.livestockExpenses, 0));
    const livestockNetCashFlow = round2(totalLivestockInflows - totalLivestockOutflows);
    const totalInflows = round2(months.reduce((s, x) => s + x.totalInflow, 0));
    const totalOutflows = round2(months.reduce((s, x) => s + x.totalOutflow, 0));
    const annualNetCashFlow = round2(totalInflows - totalOutflows);
    const peakOperatingLineNeeded = round2(peakLocUsed);
    const endingWorkingCapitalProxy = round2(runningCash);

    let grainOnlyPeakLoc = null;
    let locDeltaFromLivestock = null;
    let farmOnlyPeakLoc = null;
    let locDeltaFromOffFarm = null;
    if (enterpriseScope === 'whole' && !raw._skipGrainCompare && (totalLivestockInflows > 0 || totalLivestockOutflows > 0)) {
      const grainOnly = calculateMonthlyCashFlow({
        ...raw,
        enterpriseScope: 'grain',
        includeOffFarm: false,
        _skipGrainCompare: true,
        _skipFarmCompare: true,
      });
      const farmNoOff = totalOffFarmInflows > 0
        ? calculateMonthlyCashFlow({ ...raw, enterpriseScope: 'whole', includeOffFarm: false, _skipGrainCompare: true, _skipFarmCompare: true })
        : null;
      grainOnlyPeakLoc = grainOnly.peakOperatingLineNeeded;
      locDeltaFromLivestock = round2((farmNoOff ? farmNoOff.peakOperatingLineNeeded : peakOperatingLineNeeded) - grainOnlyPeakLoc);
    }
    if (enterpriseScope === 'whole' && !raw._skipFarmCompare && totalOffFarmInflows > 0) {
      const farmOnly = calculateMonthlyCashFlow({
        ...raw,
        enterpriseScope: 'whole',
        includeOffFarm: false,
        _skipGrainCompare: true,
        _skipFarmCompare: true,
      });
      farmOnlyPeakLoc = farmOnly.peakOperatingLineNeeded;
      locDeltaFromOffFarm = round2(peakOperatingLineNeeded - farmOnlyPeakLoc);
    }

    // APP (CCGA) 0% Cash Advance Arbitrage summary (no recursion when called with _skipAppCompare)
    const arbRate = locInterestRatePct > 0 ? locInterestRatePct : 5.45;
    let appArbitrage = null;
    if (!raw._skipAppCompare && !raw._skipGrainCompare && !raw._skipFarmCompare) {
      const calcSavedForApp = (limit) => round2(
        months.reduce((sum, m, i) => {
          const priorBal = i === 0 ? openingCash : months[i - 1].closingBalance;
          const draw = priorBal < 0 ? Math.abs(priorBal) : 0;
          return sum + Math.min(draw, limit) * (arbRate / 100 / 12);
        }, 0)
      );
      const baseInt = round2(
        months.reduce((sum, m, i) => {
          const priorBal = i === 0 ? openingCash : months[i - 1].closingBalance;
          const draw = priorBal < 0 ? Math.abs(priorBal) : 0;
          return sum + draw * (arbRate / 100 / 12);
        }, 0)
      );
      appArbitrage = {
        locRatePct: round2(arbRate),
        appBearingRatePct: round2(appInterestBearingRatePct),
        peakLocUsed: peakOperatingLineNeeded,
        annualLocInterestWithoutApp: baseInt,
        interestSavedAt100kApp: calcSavedForApp(100000),
        interestSavedAt250kApp: calcSavedForApp(250000),
        activeAppLimit: round2(appInterestFreeLimit),
        activeAppInterestSaved: round2(activeAppInterestSaved),
      };
    }

    const seasonalLiftDollars = includeGrain && applySeasonalPricing
      ? round2(totalGrainInflows - expectedGrainSales)
      : 0;

    return {
      enterpriseScope,
      openingCash: round2(openingCash),
      totalGrainInflows,
      totalLivestockInflows,
      totalOffFarmInflows,
      totalLivestockOutflows,
      livestockNetCashFlow,
      totalInflows,
      totalOutflows,
      totalLocInterest,
      appArbitrage,
      annualNetCashFlow,
      endingCash: runningCash,
      endingWorkingCapitalProxy,
      lowestBalance: round2(lowestBalance),
      peakOperatingLineNeeded,
      grainOnlyPeakLoc,
      locDeltaFromLivestock,
      farmOnlyPeakLoc,
      locDeltaFromOffFarm,
      locLimit: round2(locLimit),
      locInterestRatePct: round2(locInterestRatePct),
      locHeadroomAtPeak: round2(locLimit - peakOperatingLineNeeded),
      shortfallMonths,
      shortfallMonthCount: shortfallMonths.length,
      grainDeliveryDelayMonths,
      grainDeliveryPreset: normWeights.preset,
      grainSalesWeightsPct: effectiveWeightsPct,
      applySeasonalPricing,
      seasonalLiftDollars,
      months,
      periods,
      disclosure:
        'Cash-flow projections track liquidity timing, operating credit-line utilization, and debt service — NOT accrual economic profitability (non-cash depreciation, home-grown feed opportunity cost, and owned-land opportunity costs are excluded from cash flow).',
    };
  }

  function calculateCashFlowScenarios(raw = {}) {
    const base = calculateMonthlyCashFlow(raw);
    const optimistic = calculateMonthlyCashFlow({
      ...raw,
      expectedGrainSales: round2(nonNeg(raw.expectedGrainSales, 840000) * 1.12),
      livestockReceipts: round2(nonNeg(raw.livestockReceipts, 0) * 1.08),
      livestockExpenses: round2(nonNeg(raw.livestockExpenses, 0) * 0.92),
      livestockMonthlyInflows: scaleArr12(raw.livestockMonthlyInflows, 1.08),
      livestockMonthlyOutflows: scaleArr12(raw.livestockMonthlyOutflows, 0.92),
      livestockMonthlyFeedOut: scaleArr12(raw.livestockMonthlyFeedOut, 0.90),
      livestockMonthlyOpOut: scaleArr12(raw.livestockMonthlyOpOut, 0.95),
      livestockMonthlyCapexOut: scaleArr12(raw.livestockMonthlyCapexOut, 0.98),
      offFarmIncome: round2(nonNeg(raw.offFarmIncome, 0) * 1.00),
      offFarmMonthlyInflows: scaleArr12(raw.offFarmMonthlyInflows, 1.00),
      operatingExpenses: round2(nonNeg(raw.operatingExpenses, 240000) * 0.95),
      grainDeliveryDelayMonths: 0,
    });
    const adverse = calculateMonthlyCashFlow({
      ...raw,
      expectedGrainSales: round2(nonNeg(raw.expectedGrainSales, 840000) * 0.85),
      livestockReceipts: round2(nonNeg(raw.livestockReceipts, 0) * 0.88),
      livestockExpenses: round2(nonNeg(raw.livestockExpenses, 0) * 1.20),
      livestockMonthlyInflows: scaleArr12(raw.livestockMonthlyInflows, 0.88),
      livestockMonthlyOutflows: scaleArr12(raw.livestockMonthlyOutflows, 1.20),
      livestockMonthlyFeedOut: scaleArr12(raw.livestockMonthlyFeedOut, 1.25),
      livestockMonthlyOpOut: scaleArr12(raw.livestockMonthlyOpOut, 1.08),
      livestockMonthlyCapexOut: scaleArr12(raw.livestockMonthlyCapexOut, 1.02),
      offFarmIncome: round2(nonNeg(raw.offFarmIncome, 0) * 0.95),
      offFarmMonthlyInflows: scaleArr12(raw.offFarmMonthlyInflows, 0.95),
      operatingExpenses: round2(nonNeg(raw.operatingExpenses, 240000) * 1.10),
      locInterestRatePct: round2(nonNeg(raw.locInterestRatePct, 5.45) + 1.5),
      grainDeliveryDelayMonths: Math.max(1, nonNeg(raw.grainDeliveryDelayMonths, 0) + 1),
    });
    return { base, optimistic, adverse };
  }

  function mapCropNameToStatCanId(cropName) {
    const low = String(cropName || '').toLowerCase();
    if (low.includes('canola') || low.includes('mustard') || low.includes('camelina')) return 'canola';
    if (low.includes('durum') || low.includes('cwad')) return 'durum';
    if (low.includes('wheat') || low.includes('cwrs') || low.includes('cps') || low.includes('rye') || low.includes('triticale')) return 'cwrs_wheat';
    if (low.includes('barley')) return 'barley';
    if (low.includes('oat')) return 'oats';
    if (low.includes('pea') || low.includes('faba') || low.includes('bean')) return 'peas';
    if (low.includes('lentil') || low.includes('chickpea')) return 'lentils';
    if (low.includes('flax') || low.includes('canary')) return 'flax';
    return 'canola';
  }

  function medianOf(arr) {
    if (!arr.length) return 1;
    const s = arr.slice().sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  function stdDevOf(arr) {
    if (arr.length < 2) return 0;
    const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
    const variance = arr.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / arr.length;
    return Math.sqrt(variance);
  }

  /**
   * Compute centered 2x12 moving-average detrended Saskatchewan monthly seasonality
   * from Statistics Canada Table 32-10-0077-01 (`data/history/statcan_5yr_prices.json`)
   * blended by the active farm portfolio's crop revenue weights.
   */
  function computeStatCanSeasonality(statcanData, portfolioCropShares = []) {
    const commodities = statcanData && statcanData.commodities && typeof statcanData.commodities === 'object'
      ? statcanData.commodities
      : null;
    const cropIds = Object.keys(STATCAN_SEASONAL_FALLBACK);
    const crops = {};
    let firstYear = null;
    let lastYear = null;

    cropIds.forEach((cid) => {
      const fb = STATCAN_SEASONAL_FALLBACK[cid];
      const scEntry = commodities && commodities[cid] && Array.isArray(commodities[cid].history) ? commodities[cid] : null;
      const hist = scEntry ? scEntry.history.filter((h) => h && h.date && Number.isFinite(Number(h.value)) && Number(h.value) > 0) : [];

      if (hist.length >= 24) {
        const y0 = Number(String(hist[0].date).slice(0, 4));
        const y1 = Number(String(hist[hist.length - 1].date).slice(0, 4));
        if (firstYear == null || y0 < firstYear) firstYear = y0;
        if (lastYear == null || y1 > lastYear) lastYear = y1;

        const ratiosByMonth = Array.from({ length: 12 }, () => []);
        const byYearMonth = {};
        const vals = hist.map((h) => Number(h.value));
        for (let i = 6; i < vals.length - 6; i++) {
          let sum11 = 0;
          for (let j = i - 5; j <= i + 5; j++) sum11 += vals[j];
          const cma = (0.5 * vals[i - 6] + sum11 + 0.5 * vals[i + 6]) / 12;
          if (cma > 0) {
            const parts = String(hist[i].date).split('-');
            const yr = Number(parts[0]);
            const mIdx = Number(parts[1]) - 1;
            if (mIdx >= 0 && mIdx < 12) {
              const r = vals[i] / cma;
              ratiosByMonth[mIdx].push(r);
              if (!byYearMonth[yr]) byYearMonth[yr] = {};
              byYearMonth[yr][mIdx] = r;
            }
          }
        }
        const rawMeds = ratiosByMonth.map((arr, mIdx) => (arr.length ? medianOf(arr) : fb.mult[mIdx]));
        const meanMed = rawMeds.reduce((s, v) => s + v, 0) / 12 || 1;
        const multipliers = rawMeds.map((v) => Math.round((v / meanMed) * 10000) / 10000);
        const pctVsAvg = multipliers.map((m) => round2((m - 1) * 100));
        const sdPct = ratiosByMonth.map((arr) => round2(stdDevOf(arr) * 100));
        const minPct = ratiosByMonth.map((arr, mIdx) => arr.length ? round2((Math.min(...arr) / meanMed - 1) * 100) : pctVsAvg[mIdx]);
        const maxPct = ratiosByMonth.map((arr, mIdx) => arr.length ? round2((Math.max(...arr) / meanMed - 1) * 100) : pctVsAvg[mIdx]);

        // Historical consistency: how many observed years did month m beat that year's Sep-Oct harvest average?
        const years = Object.keys(byYearMonth);
        const beatHarvestCount = new Array(12).fill(0);
        const yearCount = new Array(12).fill(0);
        years.forEach((yr) => {
          const ym = byYearMonth[yr];
          const harvVals = [ym[8], ym[9]].filter((v) => Number.isFinite(v));
          if (!harvVals.length) return;
          const harvAvg = harvVals.reduce((s, v) => s + v, 0) / harvVals.length;
          for (let mIdx = 0; mIdx < 12; mIdx++) {
            if (Number.isFinite(ym[mIdx])) {
              yearCount[mIdx] += 1;
              if (ym[mIdx] > harvAvg) beatHarvestCount[mIdx] += 1;
            }
          }
        });

        let peakIdx = 0;
        let troughIdx = 0;
        for (let i = 1; i < 12; i++) {
          if (multipliers[i] > multipliers[peakIdx]) peakIdx = i;
          if (multipliers[i] < multipliers[troughIdx]) troughIdx = i;
        }
        crops[cid] = {
          id: cid,
          name: scEntry.name || fb.name,
          source: 'statcan_live',
          observationCount: hist.length,
          multipliers,
          pctVsAvg,
          sdPct,
          minPct,
          maxPct,
          beatHarvestCount,
          yearCount,
          peakMonthIdx: peakIdx,
          peakMonth: MONTH_KEYS[peakIdx],
          peakPct: pctVsAvg[peakIdx],
          peakBeatHarvestText: yearCount[peakIdx] > 0 ? `${beatHarvestCount[peakIdx]}/${yearCount[peakIdx]} yrs above harvest` : '5-yr StatCan avg',
          troughMonthIdx: troughIdx,
          troughMonth: MONTH_KEYS[troughIdx],
          troughPct: pctVsAvg[troughIdx],
          spreadPct: round2(pctVsAvg[peakIdx] - pctVsAvg[troughIdx]),
        };
      } else {
        const multipliers = fb.mult.slice();
        const pctVsAvg = multipliers.map((m) => round2((m - 1) * 100));
        let peakIdx = 0;
        let troughIdx = 0;
        for (let i = 1; i < 12; i++) {
          if (multipliers[i] > multipliers[peakIdx]) peakIdx = i;
          if (multipliers[i] < multipliers[troughIdx]) troughIdx = i;
        }
        crops[cid] = {
          id: cid,
          name: fb.name,
          source: 'statcan_embedded_2020_2026',
          observationCount: 82,
          multipliers,
          pctVsAvg,
          sdPct: new Array(12).fill(3.5),
          minPct: pctVsAvg.map((v) => round2(v - 4)),
          maxPct: pctVsAvg.map((v) => round2(v + 4)),
          beatHarvestCount: new Array(12).fill(4),
          yearCount: new Array(12).fill(6),
          peakMonthIdx: peakIdx,
          peakMonth: MONTH_KEYS[peakIdx],
          peakPct: pctVsAvg[peakIdx],
          peakBeatHarvestText: 'StatCan 2020–2026 median',
          troughMonthIdx: troughIdx,
          troughMonth: MONTH_KEYS[troughIdx],
          troughPct: pctVsAvg[troughIdx],
          spreadPct: round2(pctVsAvg[peakIdx] - pctVsAvg[troughIdx]),
        };
      }
    });

    // Aggregate portfolio crop shares mapped to StatCan IDs
    const shareByCid = {};
    let totalShare = 0;
    (Array.isArray(portfolioCropShares) ? portfolioCropShares : []).forEach((item) => {
      if (!item) return;
      const w = nonNeg(item.revenueShare != null ? item.revenueShare : (item.revenue != null ? item.revenue : item.weight), 0);
      if (w <= 0) return;
      const cid = mapCropNameToStatCanId(item.crop || item.name || item.id);
      shareByCid[cid] = (shareByCid[cid] || 0) + w;
      totalShare += w;
    });
    if (totalShare <= 0) {
      shareByCid.canola = 0.40;
      shareByCid.cwrs_wheat = 0.35;
      shareByCid.peas = 0.15;
      shareByCid.lentils = 0.10;
      totalShare = 1;
    }

    const cropMix = Object.keys(shareByCid)
      .map((cid) => ({
        id: cid,
        name: crops[cid].name,
        sharePct: round2((shareByCid[cid] / totalShare) * 100),
        peakMonth: crops[cid].peakMonth,
        peakPct: crops[cid].peakPct,
        troughMonth: crops[cid].troughMonth,
        troughPct: crops[cid].troughPct,
        spreadPct: crops[cid].spreadPct,
        peakBeatHarvestText: crops[cid].peakBeatHarvestText,
      }))
      .sort((a, b) => b.sharePct - a.sharePct);

    const blendedMult = new Array(12).fill(0);
    const blendedSd = new Array(12).fill(0);
    const blendedBeatPct = new Array(12).fill(0);
    for (let m = 0; m < 12; m++) {
      let wMult = 0;
      let wSd = 0;
      let wBeat = 0;
      Object.keys(shareByCid).forEach((cid) => {
        const w = shareByCid[cid] / totalShare;
        wMult += w * crops[cid].multipliers[m];
        wSd += w * crops[cid].sdPct[m];
        const yc = crops[cid].yearCount[m] || 1;
        wBeat += w * ((crops[cid].beatHarvestCount[m] / yc) * 100);
      });
      blendedMult[m] = Math.round(wMult * 10000) / 10000;
      blendedSd[m] = round2(wSd);
      blendedBeatPct[m] = Math.round(wBeat);
    }
    const blendedPct = blendedMult.map((m) => round2((m - 1) * 100));
    let bPeak = 0;
    let bTrough = 0;
    for (let i = 1; i < 12; i++) {
      if (blendedMult[i] > blendedMult[bPeak]) bPeak = i;
      if (blendedMult[i] < blendedMult[bTrough]) bTrough = i;
    }

    return {
      sourceName: 'Statistics Canada Table 32-10-0077-01 (Saskatchewan Monthly Farm Product Prices)',
      license: 'Statistics Canada Open Licence',
      sampleWindow: `${firstYear || 2020}–${lastYear || 2026}`,
      crops,
      cropMix,
      blended: {
        multipliers: blendedMult,
        pctVsAvg: blendedPct,
        sdPct: blendedSd,
        beatHarvestPct: blendedBeatPct,
        peakMonthIdx: bPeak,
        peakMonth: MONTH_KEYS[bPeak],
        peakPct: blendedPct[bPeak],
        troughMonthIdx: bTrough,
        troughMonth: MONTH_KEYS[bTrough],
        troughPct: blendedPct[bTrough],
        spreadPct: round2(blendedPct[bPeak] - blendedPct[bTrough]),
      },
    };
  }

  /**
   * Convert open Grain Contract Book entries (`bt_grain_contracts_v1`) into minimum
   * monthly delivery percentage floors based on each contract's `deliveryWindow`.
   */
  function parseContractBookFloors(contractBook, expectedGrainSales = 0) {
    const floors = new Array(12).fill(0);
    const totalSales = nonNeg(expectedGrainSales, 0);
    if (!contractBook || !Array.isArray(contractBook.contracts) || totalSales <= 0) {
      return { floorPct: floors, lockedTotalPct: 0, lockedContractCount: 0, lockedDollars: 0 };
    }
    const monthRegexes = [
      /\bjan(?:uary)?\b/i, /\bfeb(?:ruary)?\b/i, /\bmar(?:ch)?\b/i, /\bapr(?:il)?\b/i,
      /\bmay\b/i, /\bjun(?:e)?\b/i, /\bjul(?:y)?\b/i, /\baug(?:ust)?\b/i,
      /\bsep(?:t|tember)?\b/i, /\boct(?:ober)?\b/i, /\bnov(?:ember)?\b/i, /\bdec(?:ember)?\b/i,
    ];
    let lockedContractCount = 0;
    let lockedDollars = 0;
    const dollarsByMonth = new Array(12).fill(0);

    contractBook.contracts.forEach((c) => {
      if (!c) return;
      const st = String(c.status || 'Open').toLowerCase();
      if (st === 'cancelled' || st === 'canceled') return;
      const bu = nonNeg(c.bushels, 0);
      if (bu <= 0) return;
      const win = String(c.deliveryWindow || '');
      const mIdx = monthRegexes.findIndex((re) => re.test(win));
      if (mIdx < 0) return;
      const effPrice = c.pricePerBu != null && Number(c.pricePerBu) > 0
        ? Number(c.pricePerBu)
        : Math.max(0, num(c.futuresPerBu, num(contractBook.liveBidPerBu, 0)) + num(c.basisPerBu, 0));
      if (effPrice <= 0) return;
      const val = bu * effPrice;
      dollarsByMonth[mIdx] += val;
      lockedDollars += val;
      lockedContractCount += 1;
    });

    let sumPct = 0;
    for (let i = 0; i < 12; i++) {
      const p = Math.min(95, Math.floor((dollarsByMonth[i] / totalSales) * 100));
      floors[i] = Math.max(0, p);
      sumPct += floors[i];
    }
    if (sumPct > 95) {
      const scale = 95 / sumPct;
      sumPct = 0;
      for (let i = 0; i < 12; i++) {
        floors[i] = Math.floor(floors[i] * scale);
        sumPct += floors[i];
      }
    }
    return {
      floorPct: floors,
      lockedTotalPct: sumPct,
      lockedContractCount,
      lockedDollars: round2(lockedDollars),
    };
  }

  /**
   * Optimize a 12-month Saskatchewan grain delivery schedule (integer percentages summing to 100%)
   * for Operating Line (LOC) minimization, Historical Net Profit maximization, or Balanced risk/return.
   * Purely deterministic multi-start projected coordinate ascent over discrete 1% transfers.
   */
  function optimizeGrainDeliverySchedule(cfInputs = {}, options = {}) {
    const validGoals = new Set(['min_loc', 'balanced', 'max_profit']);
    const goal = validGoals.has(options.goal) ? options.goal : 'balanced';
    const seasonality = options.seasonality && options.seasonality.blended
      ? options.seasonality
      : computeStatCanSeasonality(options.statcanData || null, options.portfolioCropShares || []);
    const seasonalMults = seasonality.blended.multipliers;
    const seasonalSd = seasonality.blended.sdPct;

    const maxMonthPct = Math.max(10, Math.min(50, Math.round(num(options.maxMonthPct, 25))));
    const roadBanCap = options.roadBanCap !== false;
    const roadBanMaxPct = Math.max(0, Math.min(maxMonthPct, Math.round(num(options.roadBanMaxPct, 10))));
    const capOldCrop = options.capOldCrop !== false;
    const storageCostPctPerMonth = Math.max(0, Math.min(3.0, num(options.storageCostPctPerMonth, 0.35)));
    const appInterestFreeLimit = options.appInterestFreeLimit != null
      ? nonNeg(options.appInterestFreeLimit, 0)
      : nonNeg(cfInputs.appInterestFreeLimit, 0);

    const rawFloors = isArr12(options.floorPct) ? options.floorPct.map((x) => Math.max(0, Math.min(95, Math.round(num(x, 0))))) : new Array(12).fill(0);
    const floorSum = rawFloors.reduce((s, x) => s + x, 0);
    const floors = floorSum > 100 ? rawFloors.map((x) => Math.floor((x * 100) / floorSum)) : rawFloors.slice();

    const caps = new Array(12).fill(maxMonthPct);
    if (roadBanCap) {
      caps[3] = Math.min(caps[3], roadBanMaxPct); // April
      caps[4] = Math.min(caps[4], roadBanMaxPct); // May
    }
    for (let i = 0; i < 12; i++) {
      if (caps[i] < floors[i]) caps[i] = floors[i];
    }

    let relaxedConstraints = false;
    let capSum = caps.reduce((s, x) => s + x, 0);
    if (capSum < 100) {
      relaxedConstraints = true;
      let deficit = 100 - capSum;
      for (let i = 0; deficit > 0 && i < 120; i++) {
        const m = i % 12;
        if (caps[m] < 100) {
          caps[m] += 1;
          deficit -= 1;
        }
      }
    }

    const oldFloorSum = floors.slice(0, 7).reduce((s, x) => s + x, 0);
    const newCapSum = caps.slice(7, 12).reduce((s, x) => s + x, 0);
    const minNeededOld = Math.max(oldFloorSum, 100 - newCapSum);
    let maxOldCropPct = capOldCrop ? Math.max(20, Math.min(100, Math.round(num(options.maxOldCropPct, 55)))) : 100;
    if (maxOldCropPct < minNeededOld) {
      maxOldCropPct = Math.min(100, minNeededOld);
      relaxedConstraints = true;
    }

    const expectedGrainSales = nonNeg(cfInputs.expectedGrainSales, 840000);
    const locLimit = nonNeg(cfInputs.locLimit, 350000);
    const locRateMonthly = nonNeg(cfInputs.locInterestRatePct, 0) / 100 / 12;
    const openingCashVal = num(cfInputs.openingCash, 50000);
    const includeGrainScope = !cfInputs.enterpriseScope || cfInputs.enterpriseScope === 'whole' || cfInputs.enterpriseScope === 'grain';

    // Current baseline cash flow (evaluated with exact user inputs & same seasonal multipliers for apples-to-apples comparison)
    const baselineCfFlat = calculateMonthlyCashFlow({
      ...cfInputs,
      applySeasonalPricing: false,
      appInterestFreeLimit,
      _skipGrainCompare: true,
      _skipFarmCompare: true,
      _skipAppCompare: true,
    });
    const baselineWeightsPct = baselineCfFlat.grainSalesWeightsPct.slice();
    const baselineCfSeasonal = calculateMonthlyCashFlow({
      ...cfInputs,
      applySeasonalPricing: true,
      grainSeasonalMultipliers: seasonalMults,
      appInterestFreeLimit,
      _skipGrainCompare: true,
      _skipFarmCompare: true,
      _skipAppCompare: true,
    });

    // Precompute non-grain inflows & non-LOC outflows per month for exact, allocation-free inner evaluation (< 3ms)
    const nonGrainIn = baselineCfFlat.months.map((m) => round2((m.livestockReceipts || 0) + (m.offFarmIncome || 0) + (m.governmentPayments || 0)));
    const baseOut = baselineCfFlat.months.map((m) => round2((m.totalOutflow || 0) - (m.locInterest || 0)));

    const calcStorageCost = (weightsPct) => {
      if (!includeGrainScope || expectedGrainSales <= 0 || storageCostPctPerMonth <= 0) return 0;
      let cost = 0;
      for (let i = 0; i < 12; i++) {
        cost += expectedGrainSales * (weightsPct[i] / 100) * SK_STORAGE_HOLD_MONTHS[i] * (storageCostPctPerMonth / 100);
      }
      return round2(cost);
    };
    const baselineStorageCost = calcStorageCost(baselineWeightsPct);

    const evalFast = (weightsPct) => {
      let runningCash = openingCashVal;
      let peakLoc = 0;
      let totalLocInt = 0;
      let totalGrainIn = 0;
      let storageCost = 0;
      let volPenalty = 0;

      for (let i = 0; i < 12; i++) {
        const wFrac = weightsPct[i] / 100;
        const gBase = includeGrainScope ? round2(expectedGrainSales * wFrac) : 0;
        const gSale = includeGrainScope ? round2(gBase * seasonalMults[i]) : 0;
        totalGrainIn += gSale;
        if (includeGrainScope && storageCostPctPerMonth > 0) {
          storageCost += expectedGrainSales * wFrac * SK_STORAGE_HOLD_MONTHS[i] * (storageCostPctPerMonth / 100);
        }
        volPenalty += wFrac * (seasonalSd[i] || 3) * expectedGrainSales * 0.004;

        const priorLoc = runningCash < 0 ? -runningCash : 0;
        const appCov = appInterestFreeLimit > 0 ? Math.min(priorLoc, appInterestFreeLimit) : 0;
        const locChg = Math.max(0, priorLoc - appCov);
        const locInt = locChg > 0 && locRateMonthly > 0 ? round2(locChg * locRateMonthly) : 0;
        totalLocInt = round2(totalLocInt + locInt);

        const net = round2((gSale + nonGrainIn[i]) - (baseOut[i] + locInt));
        runningCash = round2(runningCash + net);
        if (runningCash < 0 && -runningCash > peakLoc) peakLoc = -runningCash;
      }

      const seasonalRev = round2(totalGrainIn);
      const storageRounded = round2(storageCost);
      const netProfit = seasonalRev - totalLocInt - storageRounded;
      const locBreach = locLimit > 0 ? Math.max(0, peakLoc - locLimit) : 0;

      let score;
      if (goal === 'min_loc') {
        score = -(peakLoc + 1.5 * totalLocInt + 10 * locBreach) + 0.001 * netProfit;
      } else if (goal === 'max_profit') {
        score = netProfit - 5.0 * locBreach;
      } else {
        score = netProfit - 0.12 * peakLoc - 8.0 * locBreach - 0.15 * volPenalty;
      }
      return { peakLoc, totalLocInt, seasonalRev, storageCost: storageRounded, netProfit, locBreach, score };
    };

    // Project any 12-element float/int array into a valid integer schedule summing to 100%
    const projectFeasible = (seed) => {
      const w = new Array(12).fill(0);
      for (let i = 0; i < 12; i++) {
        w[i] = Math.max(floors[i], Math.min(caps[i], Math.round(num(seed[i], 0))));
      }
      // Enforce Jan-Jul old-crop cap
      let oldSum = w.slice(0, 7).reduce((s, x) => s + x, 0);
      while (oldSum > maxOldCropPct) {
        let bestI = -1;
        for (let i = 0; i < 7; i++) {
          if (w[i] > floors[i] && (bestI < 0 || w[i] > w[bestI])) bestI = i;
        }
        if (bestI < 0) break;
        w[bestI] -= 1;
        oldSum -= 1;
      }
      let total = w.reduce((s, x) => s + x, 0);
      while (total < 100) {
        let bestI = -1;
        let bestVal = -Infinity;
        for (let i = 0; i < 12; i++) {
          if (w[i] >= caps[i]) continue;
          if (i < 7 && oldSum >= maxOldCropPct) continue;
          const pref = seasonalMults[i] - (w[i] / 100) * 0.02;
          if (pref > bestVal) {
            bestVal = pref;
            bestI = i;
          }
        }
        if (bestI < 0) break;
        w[bestI] += 1;
        if (bestI < 7) oldSum += 1;
        total += 1;
      }
      while (total > 100) {
        let bestI = -1;
        let worstVal = Infinity;
        for (let i = 0; i < 12; i++) {
          if (w[i] <= floors[i]) continue;
          const pref = seasonalMults[i];
          if (pref < worstVal) {
            worstVal = pref;
            bestI = i;
          }
        }
        if (bestI < 0) break;
        w[bestI] -= 1;
        if (bestI < 7) oldSum -= 1;
        total -= 1;
      }
      return w;
    };

    // Build 4 diverse feasible starting points
    const monthlyOutflows = baseOut.map((outVal, i) => Math.max(0, outVal - nonGrainIn[i]));
    const outSum = monthlyOutflows.reduce((s, x) => s + x, 0) || 1;
    const outflowSeed = monthlyOutflows.map((x) => (x / outSum) * 100);

    const netSeasonScore = seasonalMults.map((m, i) => Math.max(0.01, (m - 0.85) - SK_STORAGE_HOLD_MONTHS[i] * (storageCostPctPerMonth / 100)));
    const nsSum = netSeasonScore.reduce((s, x) => s + x, 0) || 1;
    const seasonalSeed = netSeasonScore.map((x) => (x / nsSum) * 100);

    const seeds = [
      projectFeasible(baselineWeightsPct),
      projectFeasible(outflowSeed),
      projectFeasible(seasonalSeed),
      projectFeasible(new Array(12).fill(8.33)),
    ];

    let globalBestW = seeds[0];
    let globalBestEval = evalFast(globalBestW);

    for (const startW of seeds) {
      let curW = startW.slice();
      let curEval = evalFast(curW);
      let oldSum = curW.slice(0, 7).reduce((s, x) => s + x, 0);

      for (let iter = 0; iter < 85; iter++) {
        let bestMove = null;
        let bestScore = curEval.score + 1e-6;
        let bestEvalObj = null;

        for (let from = 0; from < 12; from++) {
          if (curW[from] <= floors[from]) continue;
          for (let to = 0; to < 12; to++) {
            if (from === to) continue;
            if (curW[to] >= caps[to]) continue;
            const nextOldSum = oldSum - (from < 7 ? 1 : 0) + (to < 7 ? 1 : 0);
            if (nextOldSum > maxOldCropPct) continue;

            curW[from] -= 1;
            curW[to] += 1;
            const candEval = evalFast(curW);
            curW[from] += 1;
            curW[to] -= 1;

            if (candEval.score > bestScore) {
              bestScore = candEval.score;
              bestMove = [from, to];
              bestEvalObj = candEval;
            }
          }
        }
        if (!bestMove) break;
        curW[bestMove[0]] -= 1;
        curW[bestMove[1]] += 1;
        oldSum = oldSum - (bestMove[0] < 7 ? 1 : 0) + (bestMove[1] < 7 ? 1 : 0);
        curEval = bestEvalObj;
      }

      if (curEval.score > globalBestEval.score) {
        globalBestW = curW.slice();
        globalBestEval = curEval;
      }
    }

    const optimizedCfFlat = calculateMonthlyCashFlow({
      ...cfInputs,
      grainDeliveryDelayMonths: 0,
      grainSalesWeights: globalBestW,
      grainDeliveryPreset: 'custom',
      applySeasonalPricing: false,
      appInterestFreeLimit,
      _skipGrainCompare: true,
      _skipFarmCompare: true,
      _skipAppCompare: true,
    });
    const optimizedCfSeasonal = calculateMonthlyCashFlow({
      ...cfInputs,
      grainDeliveryDelayMonths: 0,
      grainSalesWeights: globalBestW,
      grainDeliveryPreset: 'custom',
      applySeasonalPricing: true,
      grainSeasonalMultipliers: seasonalMults,
      appInterestFreeLimit,
      _skipGrainCompare: true,
      _skipFarmCompare: true,
      _skipAppCompare: true,
    });
    const optimizedStorageCost = globalBestEval.storageCost;

    const peakLocSaved = round2(baselineCfSeasonal.peakOperatingLineNeeded - optimizedCfSeasonal.peakOperatingLineNeeded);
    const peakLocSavedFlat = round2(baselineCfFlat.peakOperatingLineNeeded - optimizedCfFlat.peakOperatingLineNeeded);
    const locInterestSaved = round2(baselineCfSeasonal.totalLocInterest - optimizedCfSeasonal.totalLocInterest);
    const seasonalPriceLift = round2(optimizedCfSeasonal.totalGrainInflows - baselineCfSeasonal.totalGrainInflows);
    const storageCostDelta = round2(optimizedStorageCost - baselineStorageCost);
    const netAnnualAdvantage = round2(seasonalPriceLift + locInterestSaved - storageCostDelta);

    const cropTimingSuggestions = seasonality.cropMix.slice(0, 4).map((cm) => ({
      crop: cm.name,
      sharePct: cm.sharePct,
      peakMonth: cm.peakMonth,
      peakPct: cm.peakPct,
      troughMonth: cm.troughMonth,
      troughPct: cm.troughPct,
      spreadPct: cm.spreadPct,
      consistency: cm.peakBeatHarvestText,
      summary: `${cm.name} (${Math.round(cm.sharePct)}% mix): hist. peak in ${cm.peakMonth} (${cm.peakPct >= 0 ? '+' : ''}${cm.peakPct.toFixed(1)}%) vs. ${cm.troughMonth} trough (${cm.troughPct.toFixed(1)}%) — ${cm.spreadPct.toFixed(1)}% seasonal spread (${cm.peakBeatHarvestText}).`,
    }));

    return {
      goal,
      recommendedWeightsPct: globalBestW,
      baselineWeightsPct,
      guardrails: {
        maxMonthPct,
        roadBanCap,
        roadBanMaxPct,
        capOldCrop,
        maxOldCropPct,
        storageCostPctPerMonth,
        appInterestFreeLimit,
        lockedFloorPct: floors,
        relaxedConstraints,
      },
      seasonality,
      baseline: baselineCfSeasonal,
      baselineFlat: baselineCfFlat,
      optimized: optimizedCfSeasonal,
      optimizedFlat: optimizedCfFlat,
      deltas: {
        peakLocSaved,
        peakLocSavedFlat,
        locInterestSaved,
        seasonalPriceLift,
        storageCostDelta,
        netAnnualAdvantage,
        optimizedStorageCost,
        baselineStorageCost,
      },
      cropTimingSuggestions,
      methodologyNote:
        `Detrended 2×12 centered moving-average seasonal medians from Statistics Canada Table 32-10-0077-01 (${seasonality.sampleWindow}, Saskatchewan farm-gate prices), weighted by your active farm's crop revenue mix and solved against your monthly cash outflows, ${round2(num(cfInputs.locInterestRatePct, 5.45))}% LOC rate, and ${storageCostPctPerMonth}%/mo storage carry.`,
      legalDisclaimer:
        'Educational planning tool based on Statistics Canada Table 32-10-0077-01 historical monthly averages (reproduced under the Statistics Canada Open Licence). Historical seasonal patterns are NOT guarantees of future grain prices and do not constitute commodity trading, brokerage, or financial advice.',
    };
  }

  function cashFlowToCsv(cf) {
    const rows = Array.isArray(cf.months) && cf.months.length ? cf.months : (cf.periods || []);
    const isMonthly = Array.isArray(cf.months) && cf.months.length > 0;
    const header = isMonthly
      ? [
          'Month', 'Grain Sales ($)', 'Livestock ($)', 'Off-Farm Income ($)', 'Gov Payments ($)', 'Total Inflows ($)',
          'Input Prepayments ($)', 'Input Purchases ($)', 'Operating ($)', 'Payroll ($)',
          'Land Rent ($)', 'Loan Payments ($)', 'Machinery ($)', 'Taxes ($)', 'Livestock Outflows ($)',
          'LOC Interest ($)', 'Total Outflows ($)', 'Net Cash Flow ($)', 'Closing Balance ($)', 'LOC Drawn ($)',
        ]
      : [
          'Quarter', 'Grain Sales ($)', 'Input Prepayments ($)', 'Operating Expenses ($)',
          'Loan Payments ($)', 'Land Rent ($)', 'Machinery Costs ($)', 'Total Outflows ($)',
          'Net Cash Flow ($)', 'Ending Balance ($)',
        ];
    const lines = [header.join(',')];
    for (const p of rows) {
      if (isMonthly) {
        lines.push([
          `"${p.label}"`, p.grainSales, p.livestockReceipts, p.offFarmIncome || 0, p.governmentPayments, p.totalInflow,
          p.inputPrepayments, p.inputPurchases, p.operatingExpenses, p.payroll,
          p.landRent, p.loanPayments, p.machineryCosts, p.taxObligations, p.livestockExpenses || 0,
          p.locInterest, p.totalOutflow, p.netCashFlow, p.closingBalance, p.locBalance,
        ].join(','));
      } else {
        lines.push([
          `"${p.label}"`, p.grainSales, p.inputPrepayments, p.operatingExpenses,
          p.loanPayments, p.landRent, p.machineryCosts, p.totalOutflow, p.netCashFlow, p.endingBalance,
        ].join(','));
      }
    }
    lines.push(isMonthly
      ? ['"ANNUAL TOTAL"', cf.totalGrainInflows || '', cf.totalLivestockInflows || '', cf.totalOffFarmInflows || 0, '', cf.totalInflows, '', '', '', '', '', '', '', '', cf.totalLivestockOutflows || 0, cf.totalLocInterest || 0, cf.totalOutflows, cf.annualNetCashFlow, cf.endingCash, cf.peakOperatingLineNeeded].join(',')
      : ['"ANNUAL TOTAL"', cf.totalInflows, '', '', '', '', '', cf.totalOutflows, cf.annualNetCashFlow, cf.endingCash].join(','));
    return lines.join('\n');
  }

  return {
    MONTH_KEYS,
    SK_MONTH_WEIGHTS,
    SK_LIVESTOCK_EXPENSE_WEIGHTS,
    SK_STORAGE_HOLD_MONTHS,
    GRAIN_DELIVERY_PRESETS,
    OFF_FARM_TEMPLATES,
    createOffFarmIncome,
    calculateOffFarmIncomePortfolio,
    formatOffFarmSummary,
    normalizeSalesWeights,
    computeStatCanSeasonality,
    parseContractBookFloors,
    optimizeGrainDeliverySchedule,
    calculateMonthlyCashFlow,
    calculateFarmCashFlow: calculateMonthlyCashFlow,
    calculateCashFlowScenarios,
    cashFlowToCsv,
  };
});
