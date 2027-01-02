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

  function shiftSalesWeights(weights, delayMonths = 0) {
    const d = Math.max(0, Math.min(6, Math.round(nonNeg(delayMonths, 0))));
    if (d === 0) return weights.map((w) => w.sales);
    const out = new Array(12).fill(0);
    for (let i = 0; i < 12; i++) {
      const target = Math.min(11, i + d);
      out[target] = round2(out[target] + weights[i].sales);
    }
    return out;
  }

  function isArr12(v) {
    return Array.isArray(v) && v.length === 12;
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
    const salesWeights = shiftSalesWeights(SK_MONTH_WEIGHTS, grainDeliveryDelayMonths);

    let runningCash = openingCash;
    let lowestBalance = openingCash;
    let peakLocUsed = 0;
    let totalLocInterest = 0;
    let activeAppInterestSaved = 0;
    const shortfallMonths = [];

    const months = SK_MONTH_WEIGHTS.map((m, idx) => {
      const grainSales = round2(expectedGrainSales * salesWeights[idx]);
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
    OFF_FARM_TEMPLATES,
    createOffFarmIncome,
    calculateOffFarmIncomePortfolio,
    formatOffFarmSummary,
    calculateMonthlyCashFlow,
    calculateFarmCashFlow: calculateMonthlyCashFlow,
    calculateCashFlowScenarios,
    cashFlowToCsv,
  };
});
