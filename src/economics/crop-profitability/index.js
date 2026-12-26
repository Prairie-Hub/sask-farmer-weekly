// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Crop Profitability & Full Economic Break-Even Engine.
// Explicitly distinguishes Cash Operating Margin, Accounting Profit, and Full Economic Margin.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsCropProfitability = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { nonNeg, num, round2, validateNumericFields, detectDuplicateCostWarnings } = V;

  /**
   * Calculate Crop Profitability & Multi-Tier Break-Even Analysis.
   * Preserves full backward compatibility with legacy 9-field calls while supporting
   * full 16-item economic cost accounting (owned-land opportunity cost, unpaid labour,
   * repairs, custom application, interest, drying/storage, transport, marketing, ROIC).
   */
  function calculateCropBreakEven(raw = {}) {
    const validation = validateNumericFields(raw, [
      { field: 'acres', label: 'Acres', min: 0.01, max: 100000 },
      { field: 'expectedYield', label: 'Expected yield (bu/ac)', min: 0.01, max: 400 },
      { field: 'expectedPrice', label: 'Expected grain price ($/bu)', min: 0, max: 200 },
      { field: 'seedPerAc', label: 'Seed ($/ac)', min: 0, max: 500 },
      { field: 'fertilizerPerAc', label: 'Fertilizer ($/ac)', min: 0, max: 600 },
      { field: 'chemicalPerAc', label: 'Crop protection ($/ac)', min: 0, max: 400 },
      { field: 'fuelPerAc', label: 'Fuel ($/ac)', min: 0, max: 250 },
      { field: 'repairsPerAc', label: 'Repairs ($/ac)', min: 0, max: 250 },
      { field: 'customApplicationPerAc', label: 'Custom application ($/ac)', min: 0, max: 250 },
      { field: 'insurancePerAc', label: 'Crop insurance ($/ac)', min: 0, max: 200 },
      { field: 'interestPerAc', label: 'Operating interest ($/ac)', min: 0, max: 200 },
      { field: 'dryingStoragePerAc', label: 'Drying & storage ($/ac)', min: 0, max: 150 },
      { field: 'transportationPerAc', label: 'Transportation ($/ac)', min: 0, max: 150 },
      { field: 'marketingPerAc', label: 'Marketing ($/ac)', min: 0, max: 100 },
      { field: 'otherPerAc', label: 'Other variable expenses ($/ac)', min: 0, max: 400 },
      { field: 'machineryPerAc', label: 'Machinery ownership ($/ac)', min: 0, max: 400 },
      { field: 'labourPerAc', label: 'Paid labour ($/ac)', min: 0, max: 250 },
      { field: 'landRentPerAc', label: 'Cash land rental ($/ac)', min: 0, max: 400 },
      { field: 'ownedLandOppCostPerAc', label: 'Owned-land opportunity cost ($/ac)', min: 0, max: 400 },
      { field: 'unpaidLabourPerAc', label: 'Unpaid family/operator labour ($/ac)', min: 0, max: 250 },
    ]);

    const duplicateWarnings = detectDuplicateCostWarnings(raw);
    const warnings = [...validation.warnings, ...duplicateWarnings];

    const cropType = String(raw.cropType || 'Canola').trim() || 'Canola';
    const acres = Math.max(0.01, nonNeg(raw.acres, 640));
    const expectedYield = Math.max(0.01, nonNeg(raw.expectedYield, 42));
    const expectedPrice = nonNeg(raw.expectedPrice, 16.09);

    // Variable production expenses ($/ac)
    const seedPerAc = nonNeg(raw.seedPerAc, 78);
    const fertilizerPerAc = nonNeg(raw.fertilizerPerAc, 138);
    const chemicalPerAc = nonNeg(raw.chemicalPerAc, 62);
    const fuelPerAc = nonNeg(raw.fuelPerAc, 26);
    const repairsPerAc = nonNeg(raw.repairsPerAc, 0);
    const customApplicationPerAc = nonNeg(raw.customApplicationPerAc, 0);
    const insurancePerAc = nonNeg(raw.insurancePerAc, 28);
    const interestPerAc = nonNeg(raw.interestPerAc, 0);
    const dryingStoragePerAc = nonNeg(raw.dryingStoragePerAc, 0);
    const transportationPerAc = nonNeg(raw.transportationPerAc, 0);
    const marketingPerAc = nonNeg(raw.marketingPerAc, 0);
    const otherPerAc = nonNeg(raw.otherPerAc, 18);

    // Cash fixed expenses ($/ac)
    const machineryPerAc = nonNeg(raw.machineryPerAc, 58);
    const labourPerAc = nonNeg(raw.labourPerAc, 22);
    const rawLandRentPerAc = nonNeg(raw.landRentPerAc, 85);

    // Optional owned-vs-rented land split + imputed economic costs (default 0 for legacy parity)
    const ownedPct = raw.ownedPct !== undefined ? Math.min(100, Math.max(0, num(raw.ownedPct, 0))) : null;
    const rawOwnedOppPerAc = nonNeg(raw.ownedLandOppCostPerAc, 0);
    const unpaidLabourPerAc = nonNeg(raw.unpaidLabourPerAc, 0);

    // When both ownedPct and ownedLandOppCostPerAc are explicitly used together on mixed tenure,
    // weight rented cash rent and owned opportunity cost cleanly to prevent double-counting.
    let effectiveCashLandRentPerAc = rawLandRentPerAc;
    let effectiveOwnedLandOppPerAc = rawOwnedOppPerAc;
    if (raw.applyTenureSplit && ownedPct !== null) {
      const ownFrac = ownedPct / 100;
      const rentFrac = 1 - ownFrac;
      effectiveCashLandRentPerAc = round2(rawLandRentPerAc * rentFrac);
      effectiveOwnedLandOppPerAc = round2(rawOwnedOppPerAc * ownFrac);
    }

    const variableExpensesPerAc = round2(
      seedPerAc +
      fertilizerPerAc +
      chemicalPerAc +
      fuelPerAc +
      repairsPerAc +
      customApplicationPerAc +
      insurancePerAc +
      interestPerAc +
      dryingStoragePerAc +
      transportationPerAc +
      marketingPerAc +
      otherPerAc
    );

    const cashFixedExpensesPerAc = round2(machineryPerAc + labourPerAc + effectiveCashLandRentPerAc);
    const imputedEconomicCostsPerAc = round2(effectiveOwnedLandOppPerAc + unpaidLabourPerAc);
    const fixedExpensesPerAc = round2(cashFixedExpensesPerAc + imputedEconomicCostsPerAc);

    const cashTotalCostPerAc = round2(variableExpensesPerAc + cashFixedExpensesPerAc);
    const fullEconomicCostPerAc = round2(cashTotalCostPerAc + imputedEconomicCostsPerAc);

    // Backward-compatible alias: expensePerAcre equals fullEconomicCostPerAc
    // (identical to cashTotalCostPerAc when optional imputed costs are 0).
    const expensePerAcre = fullEconomicCostPerAc;
    const totalExpenses = round2(expensePerAcre * acres);
    const totalVariableExpenses = round2(variableExpensesPerAc * acres);
    const totalFixedExpenses = round2(fixedExpensesPerAc * acres);

    const totalBushels = round2(expectedYield * acres);
    const expectedGrossRevenuePerAc = round2(expectedYield * expectedPrice);
    const expectedGrossRevenue = round2(expectedGrossRevenuePerAc * acres);

    // Three distinct margin & break-even layers (Directive §4.1)
    const cashOperatingMarginPerAc = round2(expectedGrossRevenuePerAc - variableExpensesPerAc);
    const cashOperatingMarginTotal = round2(cashOperatingMarginPerAc * acres);
    const accountingProfitPerAc = round2(expectedGrossRevenuePerAc - cashTotalCostPerAc);
    const accountingProfitTotal = round2(accountingProfitPerAc * acres);
    const fullEconomicMarginPerAc = round2(expectedGrossRevenuePerAc - fullEconomicCostPerAc);
    const fullEconomicMarginTotal = round2(fullEconomicMarginPerAc * acres);

    const operatingBreakEvenPrice = round2(variableExpensesPerAc / expectedYield);
    const accountingBreakEvenPrice = round2(cashTotalCostPerAc / expectedYield);
    const fullEconomicBreakEvenPrice = round2(fullEconomicCostPerAc / expectedYield);

    const operatingBreakEvenYield = expectedPrice > 0 ? round2(variableExpensesPerAc / expectedPrice) : null;
    const fullEconomicBreakEvenYield = expectedPrice > 0 ? round2(fullEconomicCostPerAc / expectedPrice) : null;

    // Return on invested capital (optional investedCapitalPerAc; defaults to total working + machinery capital proxy if supplied)
    const investedCapitalPerAc = nonNeg(raw.investedCapitalPerAc, 0);
    const roicPct = investedCapitalPerAc > 0 ? round2((fullEconomicMarginPerAc / investedCapitalPerAc) * 100) : null;

    // Backward-compatible fields preserved verbatim
    const expensePerBushel = fullEconomicBreakEvenPrice;
    const breakEvenPrice = fullEconomicBreakEvenPrice;
    const breakEvenYield = fullEconomicBreakEvenYield;
    const operatingMarginPerAc = fullEconomicMarginPerAc;
    const operatingMarginTotal = fullEconomicMarginTotal;
    const operatingMarginPerBu = round2(expectedPrice - fullEconomicBreakEvenPrice);

    // 3x3 Yield x Price sensitivity matrix (-15%, Base, +15% yield; -10%, Base, +10% price)
    const yieldFactors = [0.85, 1.0, 1.15];
    const priceFactors = [0.9, 1.0, 1.1];
    const sensitivity = yieldFactors.map((yf) => {
      const y = round2(expectedYield * yf);
      return {
        yieldLabel: `${Math.round(yf * 100)}% (${y} bu/ac)`,
        yieldBuAc: y,
        cells: priceFactors.map((pf) => {
          const p = round2(expectedPrice * pf);
          const revAc = round2(y * p);
          const marginAc = round2(revAc - fullEconomicCostPerAc);
          return {
            priceLabel: `$${p.toFixed(2)}`,
            price: p,
            revenuePerAc: revAc,
            operatingMarginPerAc: marginAc,
            operatingMarginTotal: round2(marginAc * acres),
          };
        }),
      };
    });

    const rawBreakdown = [
      { key: 'seed', label: 'Seed', category: 'variable', perAc: seedPerAc },
      { key: 'fertilizer', label: 'Fertilizer', category: 'variable', perAc: fertilizerPerAc },
      { key: 'chemical', label: 'Crop Protection', category: 'variable', perAc: chemicalPerAc },
      { key: 'fuel', label: 'Fuel', category: 'variable', perAc: fuelPerAc },
      { key: 'repairs', label: 'Repairs', category: 'variable', perAc: repairsPerAc },
      { key: 'customApplication', label: 'Custom Application', category: 'variable', perAc: customApplicationPerAc },
      { key: 'insurance', label: 'Crop Insurance', category: 'variable', perAc: insurancePerAc },
      { key: 'interest', label: 'Operating Interest', category: 'variable', perAc: interestPerAc },
      { key: 'dryingStorage', label: 'Drying & Storage', category: 'variable', perAc: dryingStoragePerAc },
      { key: 'transportation', label: 'Transportation', category: 'variable', perAc: transportationPerAc },
      { key: 'marketing', label: 'Marketing', category: 'variable', perAc: marketingPerAc },
      { key: 'other', label: 'Other Operating', category: 'variable', perAc: otherPerAc },
      { key: 'machinery', label: 'Machinery Ownership', category: 'fixed_cash', perAc: machineryPerAc },
      { key: 'labour', label: 'Paid Labour', category: 'fixed_cash', perAc: labourPerAc },
      { key: 'landRent', label: 'Cash Land Rental', category: 'fixed_cash', perAc: effectiveCashLandRentPerAc },
      { key: 'ownedLandOppCost', label: 'Owned-Land Opportunity Cost', category: 'imputed', perAc: effectiveOwnedLandOppPerAc },
      { key: 'unpaidLabour', label: 'Unpaid Family / Operator Labour', category: 'imputed', perAc: unpaidLabourPerAc },
    ];

    const expenseBreakdown = rawBreakdown
      .filter((i) => i.perAc > 0 || ['seed', 'fertilizer', 'chemical', 'fuel', 'machinery', 'labour', 'landRent', 'insurance', 'other'].includes(i.key))
      .map((item) => ({
        ...item,
        total: round2(item.perAc * acres),
        sharePct: fullEconomicCostPerAc > 0 ? round2((item.perAc / fullEconomicCostPerAc) * 100) : 0,
      }));

    const omittedEconomicCosts = [];
    if (effectiveOwnedLandOppPerAc === 0 && effectiveCashLandRentPerAc === 0) omittedEconomicCosts.push('land cost / owned-land opportunity cost');
    if (unpaidLabourPerAc === 0) omittedEconomicCosts.push('unpaid operator/family labour');
    if (repairsPerAc === 0) omittedEconomicCosts.push('machinery repairs (if not bundled in machinery)');
    if (dryingStoragePerAc === 0 && transportationPerAc === 0) omittedEconomicCosts.push('post-harvest drying, storage & freight');

    return {
      cropType,
      acres: round2(acres),
      expectedYield: round2(expectedYield),
      expectedPrice: round2(expectedPrice),
      totalBushels,
      variableExpensesPerAc,
      cashFixedExpensesPerAc,
      imputedEconomicCostsPerAc,
      fixedExpensesPerAc,
      cashTotalCostPerAc,
      fullEconomicCostPerAc,
      expensePerAcre,
      totalVariableExpenses,
      totalFixedExpenses,
      totalExpenses,
      expensePerBushel,
      operatingBreakEvenPrice,
      accountingBreakEvenPrice,
      fullEconomicBreakEvenPrice,
      breakEvenPrice,
      operatingBreakEvenYield,
      fullEconomicBreakEvenYield,
      breakEvenYield,
      expectedGrossRevenuePerAc,
      expectedGrossRevenue,
      cashOperatingMarginPerAc,
      cashOperatingMarginTotal,
      accountingProfitPerAc,
      accountingProfitTotal,
      fullEconomicMarginPerAc,
      fullEconomicMarginTotal,
      operatingMarginPerAc,
      operatingMarginTotal,
      operatingMarginPerBu,
      roicPct,
      expenseBreakdown,
      sensitivity,
      validation: { valid: validation.valid, errors: validation.errors, warnings },
      omittedEconomicCosts,
      disclosure:
        'BALER AI distinguishes Cash Operating Margin (Revenue - Cash Variable Costs), Accounting Net Cash Return (minus Cash Fixed Costs), and Full Economic Margin (also deducting imputed owned-land opportunity cost & unpaid operator labour). It does NOT represent net farm income (debt principal repayments and corporate income taxes are cash-flow items, not production expenses).',
    };
  }

  return {
    calculateCropBreakEven,
  };
});
