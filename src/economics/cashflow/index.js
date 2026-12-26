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

  /**
   * 12-Month Farm Cash-Flow Forecast (Directive §4.6).
   * Backward-compatible with legacy calculateFarmCashFlow() calls:
   * returns BOTH 12 `months` AND 4 rolled-up quarterly `periods`.
   */
  function calculateMonthlyCashFlow(raw = {}) {
    const openingCash = num(raw.openingCash, 50000);
    const expectedGrainSales = nonNeg(raw.expectedGrainSales, 840000);
    const livestockReceipts = nonNeg(raw.livestockReceipts, 0);
    const governmentPayments = nonNeg(raw.governmentPayments, 0);

    const inputPrepayments = nonNeg(raw.inputPrepayments, 180000);
    const inputPurchases = nonNeg(raw.inputPurchases, 0);
    const operatingExpenses = nonNeg(raw.operatingExpenses, 240000);
    const payroll = nonNeg(raw.payroll, 0);
    const landRent = nonNeg(raw.landRent, 120000);
    const loanPayments = nonNeg(raw.loanPayments, 96000);
    const machineryCosts = nonNeg(raw.machineryCosts, 72000);
    const taxObligations = nonNeg(raw.taxObligations, 0);
    const otherExpenses = nonNeg(raw.otherExpenses, 0);

    // Operating Line of Credit (LOC) settings
    const locInterestRatePct = nonNeg(raw.locInterestRatePct, 0); // default 0 preserves exact legacy totalOutflows when omitted
    const locLimit = nonNeg(raw.locLimit, 350000);
    const grainDeliveryDelayMonths = Math.max(0, Math.min(6, Math.round(nonNeg(raw.grainDeliveryDelayMonths, 0))));
    const salesWeights = shiftSalesWeights(SK_MONTH_WEIGHTS, grainDeliveryDelayMonths);

    let runningCash = openingCash;
    let lowestBalance = openingCash;
    let peakLocUsed = 0;
    let totalLocInterest = 0;
    const shortfallMonths = [];

    const months = SK_MONTH_WEIGHTS.map((m, idx) => {
      const grainSales = round2(expectedGrainSales * salesWeights[idx]);
      const livestock = round2(livestockReceipts * m.live);
      const govPay = round2(governmentPayments * m.gov);
      const totalInflow = round2(grainSales + livestock + govPay);

      const prepay = round2(inputPrepayments * m.prepay);
      const inpPurch = round2(inputPurchases * m.inputs);
      const op = round2(operatingExpenses * m.op);
      const pay = round2(payroll * m.pay);
      const rent = round2(landRent * m.rent);
      const loan = round2(loanPayments * m.loan);
      const mach = round2(machineryCosts * m.mach);
      const tax = round2(taxObligations * m.tax);
      const other = round2(otherExpenses * m.other);

      // Monthly LOC interest accrues if prior closing balance was negative
      const priorLoc = runningCash < 0 ? Math.abs(runningCash) : 0;
      const locInterest = priorLoc > 0 && locInterestRatePct > 0
        ? round2(priorLoc * (locInterestRatePct / 100 / 12))
        : 0;
      totalLocInterest = round2(totalLocInterest + locInterest);

      const totalOutflow = round2(prepay + inpPurch + op + pay + rent + loan + mach + tax + other + locInterest);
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
        governmentPayments: sum('governmentPayments'),
        inputPrepayments: sum('inputPrepayments'),
        inputPurchases: sum('inputPurchases'),
        operatingExpenses: sum('operatingExpenses'),
        payroll: sum('payroll'),
        loanPayments: sum('loanPayments'),
        landRent: sum('landRent'),
        machineryCosts: sum('machineryCosts'),
        taxObligations: sum('taxObligations'),
        locInterest: sum('locInterest'),
        totalOutflow: sum('totalOutflow'),
        netCashFlow: sum('netCashFlow'),
        endingBalance: qm[qm.length - 1].closingBalance,
      };
    });

    const totalInflows = round2(months.reduce((s, x) => s + x.totalInflow, 0));
    const totalOutflows = round2(months.reduce((s, x) => s + x.totalOutflow, 0));
    const annualNetCashFlow = round2(totalInflows - totalOutflows);
    const peakOperatingLineNeeded = round2(peakLocUsed);
    const endingWorkingCapitalProxy = round2(runningCash);

    return {
      openingCash: round2(openingCash),
      totalInflows,
      totalOutflows,
      totalLocInterest,
      annualNetCashFlow,
      endingCash: runningCash,
      endingWorkingCapitalProxy,
      lowestBalance: round2(lowestBalance),
      peakOperatingLineNeeded,
      locLimit: round2(locLimit),
      locInterestRatePct: round2(locInterestRatePct),
      locHeadroomAtPeak: round2(locLimit - peakOperatingLineNeeded),
      shortfallMonths,
      shortfallMonthCount: shortfallMonths.length,
      grainDeliveryDelayMonths,
      months,
      periods,
      disclosure:
        'Cash-flow projections track liquidity timing, operating credit-line utilization, and debt service — NOT accrual economic profitability (non-cash depreciation and owned-land opportunity costs are excluded from cash flow).',
    };
  }

  function calculateCashFlowScenarios(raw = {}) {
    const base = calculateMonthlyCashFlow(raw);
    const optimistic = calculateMonthlyCashFlow({
      ...raw,
      expectedGrainSales: round2(nonNeg(raw.expectedGrainSales, 840000) * 1.12),
      operatingExpenses: round2(nonNeg(raw.operatingExpenses, 240000) * 0.95),
      grainDeliveryDelayMonths: 0,
    });
    const adverse = calculateMonthlyCashFlow({
      ...raw,
      expectedGrainSales: round2(nonNeg(raw.expectedGrainSales, 840000) * 0.85),
      operatingExpenses: round2(nonNeg(raw.operatingExpenses, 240000) * 1.10),
      locInterestRatePct: round2(nonNeg(raw.locInterestRatePct, 6.2) + 1.5),
      grainDeliveryDelayMonths: Math.max(1, nonNeg(raw.grainDeliveryDelayMonths, 0) + 1),
    });
    return { base, optimistic, adverse };
  }

  function cashFlowToCsv(cf) {
    const rows = Array.isArray(cf.months) && cf.months.length ? cf.months : (cf.periods || []);
    const isMonthly = Array.isArray(cf.months) && cf.months.length > 0;
    const header = isMonthly
      ? [
          'Month', 'Grain Sales ($)', 'Livestock ($)', 'Gov Payments ($)', 'Total Inflows ($)',
          'Input Prepayments ($)', 'Input Purchases ($)', 'Operating ($)', 'Payroll ($)',
          'Land Rent ($)', 'Loan Payments ($)', 'Machinery ($)', 'Taxes ($)', 'LOC Interest ($)',
          'Total Outflows ($)', 'Net Cash Flow ($)', 'Closing Balance ($)', 'LOC Drawn ($)',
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
          `"${p.label}"`, p.grainSales, p.livestockReceipts, p.governmentPayments, p.totalInflow,
          p.inputPrepayments, p.inputPurchases, p.operatingExpenses, p.payroll,
          p.landRent, p.loanPayments, p.machineryCosts, p.taxObligations, p.locInterest,
          p.totalOutflow, p.netCashFlow, p.closingBalance, p.locBalance,
        ].join(','));
      } else {
        lines.push([
          `"${p.label}"`, p.grainSales, p.inputPrepayments, p.operatingExpenses,
          p.loanPayments, p.landRent, p.machineryCosts, p.totalOutflow, p.netCashFlow, p.endingBalance,
        ].join(','));
      }
    }
    lines.push(isMonthly
      ? ['"ANNUAL TOTAL"', '', '', '', cf.totalInflows, '', '', '', '', '', '', '', '', cf.totalLocInterest || 0, cf.totalOutflows, cf.annualNetCashFlow, cf.endingCash, cf.peakOperatingLineNeeded].join(',')
      : ['"ANNUAL TOTAL"', cf.totalInflows, '', '', '', '', '', cf.totalOutflows, cf.annualNetCashFlow, cf.endingCash].join(','));
    return lines.join('\n');
  }

  return {
    SK_MONTH_WEIGHTS,
    calculateMonthlyCashFlow,
    calculateFarmCashFlow: calculateMonthlyCashFlow,
    calculateCashFlowScenarios,
    cashFlowToCsv,
  };
});
