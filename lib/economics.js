// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// AUTO-GENERATED single-request browser + Node + Worker bundle from /src/economics/*.
// Edit modular sources under /src/economics/ and run: python3 scripts/bundle_economics.py

(function (root) {
  if (typeof module === 'object' && module.exports) {
    module.exports = require('../src/economics/index.js');
    return;
  }
  // --- BEGIN src/economics/validation/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Economic Validation, Unit Conversion & Stoichiometry Utilities.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BalerEconomicsValidation = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LB_PER_METRIC_TONNE = 2204.62262;
  const KG_PER_METRIC_TONNE = 1000;
  const LB_PER_KG = 2.20462262;
  const SHORT_TON_TO_METRIC_TONNE = 1.10231131;
  // Standard IUPAC stoichiometric oxide-to-element conversion factors
  const P2O5_TO_ELEMENTAL_P = 0.4364; // 2*30.974 / (2*30.974 + 5*15.999)
  const K2O_TO_ELEMENTAL_K = 0.8301;  // 2*39.098 / (2*39.098 + 15.999)

  function num(val, fallback = 0) {
    if (val === '' || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function nonNeg(val, fallback = 0) {
    return Math.max(0, num(val, fallback));
  }

  function round2(v) {
    return Math.round((num(v, 0) + Number.EPSILON) * 100) / 100;
  }

  function round3(v) {
    return Math.round((num(v, 0) + Number.EPSILON) * 1000) / 1000;
  }

  function round4(v) {
    return Math.round((num(v, 0) + Number.EPSILON) * 10000) / 10000;
  }

  function usdShortTonToCadTonne(usdShortTon, fxUsdCad = 1.4426) {
    const u = nonNeg(usdShortTon, 0);
    const fx = Math.max(0.01, num(fxUsdCad, 1.4426));
    return round2(u * fx * SHORT_TON_TO_METRIC_TONNE);
  }

  function lbToKg(lb) {
    return round4(num(lb, 0) / LB_PER_KG);
  }

  function kgToLb(kg) {
    return round4(num(kg, 0) * LB_PER_KG);
  }

  function validateNumericFields(raw = {}, rules = []) {
    const errors = [];
    const warnings = [];
    for (const r of rules) {
      const hasVal = raw[r.field] !== undefined && raw[r.field] !== null && raw[r.field] !== '';
      if (!hasVal) {
        if (r.required) errors.push(`${r.label || r.field} is required.`);
        continue;
      }
      const v = Number(raw[r.field]);
      if (!Number.isFinite(v)) {
        errors.push(`${r.label || r.field} must be a valid finite number.`);
        continue;
      }
      if (r.min !== undefined && v < r.min) {
        if (r.hardMin) errors.push(`${r.label || r.field} cannot be less than ${r.min}.`);
        else warnings.push(`${r.label || r.field} (${v}) was clamped to minimum ${r.min}.`);
      }
      if (r.max !== undefined && v > r.max) {
        warnings.push(`${r.label || r.field} (${v}) exceeds typical range (${r.max}); verify input.`);
      }
    }
    return { valid: errors.length === 0, errors, warnings };
  }

  function detectDuplicateCostWarnings(raw = {}) {
    const warnings = [];
    const landRent = nonNeg(raw.landRentPerAc, 0);
    const ownedOpp = nonNeg(raw.ownedLandOppCostPerAc, 0);
    const ownedPct = raw.ownedPct !== undefined ? Math.min(100, Math.max(0, num(raw.ownedPct, 0))) : null;
    if (landRent > 0 && ownedOpp > 0 && (ownedPct === null || ownedPct === 0 || ownedPct === 100)) {
      warnings.push('Both cash land rent and owned-land opportunity cost are entered on 100% of acres — verify land split (ownedPct) to avoid double-counting land.');
    }
    const mach = nonNeg(raw.machineryPerAc, 0);
    const customApp = nonNeg(raw.customApplicationPerAc, 0);
    if (mach > 120 && customApp > 60) {
      warnings.push('High owned machinery cost and high custom application cost entered together — verify machinery expenses are not double-counted.');
    }
    const financing = nonNeg(raw.interestPerAc, 0);
    if (financing > 80) {
      warnings.push('Operating/capital interest exceeds $80/ac — verify loan principal is not included as an operating interest expense.');
    }
    return warnings;
  }

  return {
    LB_PER_METRIC_TONNE,
    KG_PER_METRIC_TONNE,
    LB_PER_KG,
    SHORT_TON_TO_METRIC_TONNE,
    P2O5_TO_ELEMENTAL_P,
    K2O_TO_ELEMENTAL_K,
    num,
    nonNeg,
    round2,
    round3,
    round4,
    usdShortTonToCadTonne,
    lbToKg,
    kgToLb,
    validateNumericFields,
    detectDuplicateCostWarnings,
  };
});

  // --- END src/economics/validation/index.js ---
  // --- BEGIN src/economics/crop-profitability/index.js ---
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

  // --- END src/economics/crop-profitability/index.js ---
  // --- BEGIN src/economics/fertilizer/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Fertilizer Economics Intelligence & Separate Marginal ROI Response Model.
// Distinguishes P2O5 vs elemental P (x 0.4364) and K2O vs elemental K (x 0.8301).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsFertilizer = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const {
    LB_PER_METRIC_TONNE,
    KG_PER_METRIC_TONNE,
    LB_PER_KG,
    P2O5_TO_ELEMENTAL_P,
    K2O_TO_ELEMENTAL_K,
    nonNeg,
    round2,
    round3,
    round4,
  } = V;

  // Guaranteed nutrient analyses (% by weight, standard North American fertilizer grade N-P2O5-K2O-S)
  const FERTILIZER_CATALOG = {
    urea: { code: 'urea', name: 'Urea (46-0-0)', nPct: 46, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 1013, form: 'Granular solid' },
    nh3: { code: 'nh3', name: 'Anhydrous Ammonia (82-0-0)', nPct: 82, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 1611, form: 'Pressurized gas' },
    uan: { code: 'uan', name: 'UAN 28% (28-0-0)', nPct: 28, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 685, form: 'Liquid' },
    esn: { code: 'esn', name: 'ESN Controlled-Release (44-0-0)', nPct: 44, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 1210, form: 'Polymer-coated granular' },
    map: { code: 'map', name: 'MAP (11-52-0)', nPct: 11, pPct: 52, kPct: 0, sPct: 0, primary: 'P2O5', defaultCadTonne: 1598, form: 'Granular solid' },
    dap: { code: 'dap', name: 'DAP (18-46-0)', nPct: 18, pPct: 46, kPct: 0, sPct: 0, primary: 'P2O5', defaultCadTonne: 1499, form: 'Granular solid' },
    ams: { code: 'ams', name: 'Ammonium Sulphate (21-0-0-24)', nPct: 21, pPct: 0, kPct: 0, sPct: 24, primary: 'S', defaultCadTonne: 860, form: 'Granular crystalline' },
    potash: { code: 'potash', name: 'Potash / MOP (0-0-60)', nPct: 0, pPct: 0, kPct: 60, sPct: 0, primary: 'K2O', defaultCadTonne: 808, form: 'Granular solid' },
    mesz: { code: 'mesz', name: 'MESZ (12-40-0-10S-1Zn)', nPct: 12, pPct: 40, kPct: 0, sPct: 10, primary: 'P2O5', defaultCadTonne: 1690, form: 'Granular co-granulated' },
    elemental_s: { code: 'elemental_s', name: 'Elemental Sulphur (0-0-0-90)', nPct: 0, pPct: 0, kPct: 0, sPct: 90, primary: 'S', defaultCadTonne: 920, form: 'Pastille / bentonite' },
    custom: { code: 'custom', name: 'Custom Blend', nPct: 0, pPct: 0, kPct: 0, sPct: 0, primary: 'Total', defaultCadTonne: 1013, form: 'Custom blend' },
  };

  /**
   * Calculate full nutrient-cost intelligence for a single product or custom grade.
   * Supports transport, handling, blending ($/t) and application ($/ac) costs, plus
   * exact metric ($/kg) and imperial ($/lb) oxide & elemental P/K metrics.
   */
  function calculateFertilizerEconomics(raw = {}) {
    const code = String(raw.productCode || 'urea').toLowerCase();
    const base = FERTILIZER_CATALOG[code] || FERTILIZER_CATALOG.custom;
    const isCustom = code === 'custom' || !FERTILIZER_CATALOG[code];

    const warnings = [];
    const errors = [];

    const nPct = Math.min(100, nonNeg(isCustom ? raw.nPct : (raw.nPct !== undefined ? raw.nPct : base.nPct), base.nPct));
    const pPct = Math.min(100, nonNeg(isCustom ? raw.pPct : (raw.pPct !== undefined ? raw.pPct : base.pPct), base.pPct));
    const kPct = Math.min(100, nonNeg(isCustom ? raw.kPct : (raw.kPct !== undefined ? raw.kPct : base.kPct), base.kPct));
    const sPct = Math.min(100, nonNeg(isCustom ? raw.sPct : (raw.sPct !== undefined ? raw.sPct : base.sPct), base.sPct));

    const totalNutrientPct = round2(nPct + pPct + kPct + sPct);
    if (totalNutrientPct > 100) {
      errors.push(`Invalid fertilizer formulation: N+P2O5+K2O+S (${totalNutrientPct}%) cannot exceed 100%.`);
    }
    if (totalNutrientPct === 0) {
      warnings.push('Zero nutrient concentration entered; nutrient unit costs are undefined.');
    }

    const baseCostPerTonne = nonNeg(raw.costPerTonne, base.defaultCadTonne || 1013);
    const transportHandlingPerTonne = nonNeg(raw.transportHandlingPerTonne, 0);
    const blendingPerTonne = nonNeg(raw.blendingPerTonne, 0);
    const applicationCostPerAc = nonNeg(raw.applicationCostPerAc, 0);
    const deliveredCostPerTonne = round2(baseCostPerTonne + transportHandlingPerTonne + blendingPerTonne);

    const applicationRateLbAc = nonNeg(raw.applicationRateLbAc, 180);
    const applicationRateKgAc = round2(applicationRateLbAc / LB_PER_KG);
    const acres = nonNeg(raw.acres, 0);

    // Nutrient weights per metric tonne (1,000 kg = 2,204.62262 lb)
    const nKgPerTonne = round2(KG_PER_METRIC_TONNE * (nPct / 100));
    const p2o5KgPerTonne = round2(KG_PER_METRIC_TONNE * (pPct / 100));
    const elementalPKgPerTonne = round2(p2o5KgPerTonne * P2O5_TO_ELEMENTAL_P);
    const k2oKgPerTonne = round2(KG_PER_METRIC_TONNE * (kPct / 100));
    const elementalKKgPerTonne = round2(k2oKgPerTonne * K2O_TO_ELEMENTAL_K);
    const sKgPerTonne = round2(KG_PER_METRIC_TONNE * (sPct / 100));
    const totalNutrientKgPerTonne = round2(nKgPerTonne + p2o5KgPerTonne + k2oKgPerTonne + sKgPerTonne);

    const nLbPerTonne = round2(LB_PER_METRIC_TONNE * (nPct / 100));
    const pLbPerTonne = round2(LB_PER_METRIC_TONNE * (pPct / 100)); // P2O5 lb/t
    const elementalPLbPerTonne = round2(pLbPerTonne * P2O5_TO_ELEMENTAL_P);
    const kLbPerTonne = round2(LB_PER_METRIC_TONNE * (kPct / 100)); // K2O lb/t
    const elementalKLbPerTonne = round2(kLbPerTonne * K2O_TO_ELEMENTAL_K);
    const sLbPerTonne = round2(LB_PER_METRIC_TONNE * (sPct / 100));
    const totalNutrientLbPerTonne = round2(nLbPerTonne + pLbPerTonne + kLbPerTonne + sLbPerTonne);

    // Metric costs ($/kg)
    const costPerKgProduct = round4(deliveredCostPerTonne / KG_PER_METRIC_TONNE);
    const costPerKgTotalNutrient = totalNutrientKgPerTonne > 0 ? round3(deliveredCostPerTonne / totalNutrientKgPerTonne) : null;
    const costPerKgN = nKgPerTonne > 0 ? round3(deliveredCostPerTonne / nKgPerTonne) : null;
    const costPerKgP2O5 = p2o5KgPerTonne > 0 ? round3(deliveredCostPerTonne / p2o5KgPerTonne) : null;
    const costPerKgElementalP = elementalPKgPerTonne > 0 ? round3(deliveredCostPerTonne / elementalPKgPerTonne) : null;
    const costPerKgK2O = k2oKgPerTonne > 0 ? round3(deliveredCostPerTonne / k2oKgPerTonne) : null;
    const costPerKgElementalK = elementalKKgPerTonne > 0 ? round3(deliveredCostPerTonne / elementalKKgPerTonne) : null;
    const costPerKgS = sKgPerTonne > 0 ? round3(deliveredCostPerTonne / sKgPerTonne) : null;

    // Imperial costs ($/lb — backward compatible with legacy callers)
    const costPerLbProduct = round3(deliveredCostPerTonne / LB_PER_METRIC_TONNE);
    const costPerLbTotalNutrient = totalNutrientLbPerTonne > 0 ? round3(deliveredCostPerTonne / totalNutrientLbPerTonne) : null;
    const costPerLbN = nLbPerTonne > 0 ? round3(deliveredCostPerTonne / nLbPerTonne) : null;
    const costPerLbP = pLbPerTonne > 0 ? round3(deliveredCostPerTonne / pLbPerTonne) : null; // $/lb P2O5
    const costPerLbElementalP = elementalPLbPerTonne > 0 ? round3(deliveredCostPerTonne / elementalPLbPerTonne) : null;
    const costPerLbK = kLbPerTonne > 0 ? round3(deliveredCostPerTonne / kLbPerTonne) : null; // $/lb K2O
    const costPerLbElementalK = elementalKLbPerTonne > 0 ? round3(deliveredCostPerTonne / elementalKLbPerTonne) : null;
    const costPerLbS = sLbPerTonne > 0 ? round3(deliveredCostPerTonne / sLbPerTonne) : null;

    // Per-acre applied nutrients & expenditure
    const appliedNLbAc = round2(applicationRateLbAc * (nPct / 100));
    const appliedPLbAc = round2(applicationRateLbAc * (pPct / 100)); // lb P2O5/ac
    const appliedElementalPLbAc = round2(appliedPLbAc * P2O5_TO_ELEMENTAL_P);
    const appliedKLbAc = round2(applicationRateLbAc * (kPct / 100)); // lb K2O/ac
    const appliedElementalKLbAc = round2(appliedKLbAc * K2O_TO_ELEMENTAL_K);
    const appliedSLbAc = round2(applicationRateLbAc * (sPct / 100));

    const productCostPerAcre = round2(applicationRateLbAc * (deliveredCostPerTonne / LB_PER_METRIC_TONNE));
    const costPerAcre = round2(productCostPerAcre + applicationCostPerAc);
    const totalExpenditure = acres > 0 ? round2(costPerAcre * acres) : null;

    return {
      productCode: base.code,
      productName: raw.productName ? String(raw.productName) : (isCustom ? `Custom (${nPct}-${pPct}-${kPct}-${sPct})` : base.name),
      form: base.form || 'Granular',
      analysis: `${nPct}-${pPct}-${kPct}-${sPct}`,
      nPct,
      pPct,
      p2o5Pct: pPct,
      elementalPPct: round2(pPct * P2O5_TO_ELEMENTAL_P),
      kPct,
      k2oPct: kPct,
      elementalKPct: round2(kPct * K2O_TO_ELEMENTAL_K),
      sPct,
      totalNutrientPct,
      costPerTonne: round2(baseCostPerTonne),
      transportHandlingPerTonne: round2(transportHandlingPerTonne),
      blendingPerTonne: round2(blendingPerTonne),
      deliveredCostPerTonne,
      applicationCostPerAc: round2(applicationCostPerAc),
      applicationRateLbAc: round2(applicationRateLbAc),
      applicationRateKgAc,
      nKgPerTonne,
      p2o5KgPerTonne,
      elementalPKgPerTonne,
      k2oKgPerTonne,
      elementalKKgPerTonne,
      sKgPerTonne,
      totalNutrientKgPerTonne,
      nLbPerTonne,
      pLbPerTonne,
      elementalPLbPerTonne,
      kLbPerTonne,
      elementalKLbPerTonne,
      sLbPerTonne,
      totalNutrientLbPerTonne,
      costPerKgProduct,
      costPerKgTotalNutrient,
      costPerKgN,
      costPerKgP2O5,
      costPerKgElementalP,
      costPerKgK2O,
      costPerKgElementalK,
      costPerKgS,
      costPerLbProduct,
      costPerLbTotalNutrient,
      costPerLbN,
      costPerLbP,
      costPerLbElementalP,
      costPerLbK,
      costPerLbElementalK,
      costPerLbS,
      appliedNLbAc,
      appliedPLbAc,
      appliedElementalPLbAc,
      appliedKLbAc,
      appliedElementalKLbAc,
      appliedSLbAc,
      productCostPerAcre,
      costPerAcre,
      totalExpenditure,
      validation: { valid: errors.length === 0, errors, warnings },
      agronomicCaveat:
        'Equal nutrient pounds do NOT guarantee identical agronomic performance: volatilization risk (broadcast urea vs side-banded/NH3), seed-placed toxicity limits, soil pH/moisture, and sulphur form (sulphate vs elemental S) require soil-test verification with a licensed P.Ag.',
    };
  }

  /**
   * Validate and evaluate a multi-product custom blend (either % shares or exact lb/ac per product).
   */
  function evaluateCustomBlend(items = [], opts = {}) {
    const mode = opts.mode === 'dropdown' ? 'dropdown' : 'exact_lb';
    const totalBlendRateLbAc = nonNeg(opts.totalBlendRateLbAc, 0);
    const errors = [];
    const warnings = [];
    let pctSum = 0;
    let totalProductLbAc = 0;
    let nLbAc = 0;
    let p2o5LbAc = 0;
    let k2oLbAc = 0;
    let sLbAc = 0;
    let costPerAc = 0;

    const evaluated = (Array.isArray(items) ? items : []).map((item) => {
      const cat = FERTILIZER_CATALOG[String(item.productCode || 'custom').toLowerCase()] || FERTILIZER_CATALOG.custom;
      const nPct = item.nPct !== undefined ? nonNeg(item.nPct, cat.nPct) : cat.nPct;
      const pPct = item.pPct !== undefined ? nonNeg(item.pPct, cat.pPct) : cat.pPct;
      const kPct = item.kPct !== undefined ? nonNeg(item.kPct, cat.kPct) : cat.kPct;
      const sPct = item.sPct !== undefined ? nonNeg(item.sPct, cat.sPct) : cat.sPct;
      if (nPct + pPct + kPct + sPct > 100) {
        errors.push(`Component ${cat.name} analysis exceeds 100%.`);
      }
      const cadT = nonNeg(item.costPerTonne, cat.defaultCadTonne || 1013);
      let rateLbAc = 0;
      let pct = nonNeg(item.pct, 0);
      if (mode === 'dropdown') {
        pctSum += pct;
        rateLbAc = round2(totalBlendRateLbAc * (pct / 100));
      } else {
        rateLbAc = nonNeg(item.rateLbAc, 0);
      }
      totalProductLbAc += rateLbAc;
      const cN = rateLbAc * (nPct / 100);
      const cP = rateLbAc * (pPct / 100);
      const cK = rateLbAc * (kPct / 100);
      const cS = rateLbAc * (sPct / 100);
      const cCost = rateLbAc * (cadT / LB_PER_METRIC_TONNE);
      nLbAc += cN;
      p2o5LbAc += cP;
      k2oLbAc += cK;
      sLbAc += cS;
      costPerAc += cCost;
      return {
        productCode: cat.code,
        productName: cat.name,
        rateLbAc: round2(rateLbAc),
        pct: round2(pct),
        costPerTonne: round2(cadT),
        costPerAc: round2(cCost),
      };
    });

    if (mode === 'dropdown' && evaluated.length > 0 && Math.abs(pctSum - 100) > 0.5) {
      errors.push(`Blend percentages sum to ${round2(pctSum)}% (must total 100% for an internally consistent blend).`);
    }
    if (mode === 'exact_lb' && totalProductLbAc > 0) {
      for (const row of evaluated) {
        row.pct = round2((row.rateLbAc / totalProductLbAc) * 100);
      }
    }

    return {
      mode,
      items: evaluated,
      pctSum: round2(mode === 'dropdown' ? pctSum : (totalProductLbAc > 0 ? 100 : 0)),
      totalProductLbAc: round2(totalProductLbAc),
      appliedNLbAc: round2(nLbAc),
      appliedP2O5LbAc: round2(p2o5LbAc),
      appliedElementalPLbAc: round2(p2o5LbAc * P2O5_TO_ELEMENTAL_P),
      appliedK2OLbAc: round2(k2oLbAc),
      appliedElementalKLbAc: round2(k2oLbAc * K2O_TO_ELEMENTAL_K),
      appliedSLbAc: round2(sLbAc),
      costPerAc: round2(costPerAc),
      validation: { valid: errors.length === 0, errors, warnings },
    };
  }

  function compareFertilizerBlends(blendAInput, blendBInput) {
    const a = calculateFertilizerEconomics(blendAInput);
    const b = calculateFertilizerEconomics(blendBInput);
    const diffCostPerAc = round2(b.costPerAcre - a.costPerAcre);
    const diffCostPerLbNutrient =
      a.costPerLbTotalNutrient !== null && b.costPerLbTotalNutrient !== null
        ? round3(b.costPerLbTotalNutrient - a.costPerLbTotalNutrient)
        : null;
    const cheaperPerAcre = a.costPerAcre <= b.costPerAcre ? a.productName : b.productName;
    return {
      blendA: a,
      blendB: b,
      diffCostPerAc,
      diffCostPerLbNutrient,
      cheaperPerAcre,
      savingsPerAcre: round2(Math.abs(diffCostPerAc)),
    };
  }

  /**
   * Compare two fertilizer products normalized to an IDENTICAL nutrient target (e.g., 85 lb N/ac).
   */
  function compareAtEqualNutrientTarget(productAInput, productBInput, targetNutrient = 'N', targetLbAc = 85) {
    const nut = String(targetNutrient || 'N').toUpperCase();
    const target = Math.max(0.1, nonNeg(targetLbAc, 85));
    const calcRate = (inp) => {
      const code = String(inp.productCode || 'urea').toLowerCase();
      const base = FERTILIZER_CATALOG[code] || FERTILIZER_CATALOG.custom;
      const pct =
        nut === 'P' || nut === 'P2O5' ? nonNeg(inp.pPct !== undefined ? inp.pPct : base.pPct, 0) :
        nut === 'K' || nut === 'K2O' ? nonNeg(inp.kPct !== undefined ? inp.kPct : base.kPct, 0) :
        nut === 'S' ? nonNeg(inp.sPct !== undefined ? inp.sPct : base.sPct, 0) :
        nonNeg(inp.nPct !== undefined ? inp.nPct : base.nPct, 0);
      if (pct <= 0) return null;
      const reqRate = round2(target / (pct / 100));
      return calculateFertilizerEconomics({ ...inp, applicationRateLbAc: reqRate });
    };
    const a = calcRate(productAInput);
    const b = calcRate(productBInput);
    return {
      targetNutrient: nut,
      targetLbAc: round2(target),
      optionA: a,
      optionB: b,
      cheaperOption: a && b ? (a.costPerAcre <= b.costPerAcre ? a.productName : b.productName) : null,
      savingsPerAcre: a && b ? round2(Math.abs(b.costPerAcre - a.costPerAcre)) : null,
      agronomicCaveat:
        'Normalized strictly by target nutrient lb/ac. Secondary nutrients (e.g., N in MAP/AMS or S in AMS/MESZ), placement safety, and field soil conditions must be evaluated separately.',
    };
  }

  /**
   * Separate Fertilizer Return-On-Investment (Marginal Economic Response) Model (Directive §4.3).
   * NEVER fabricates local agronomic yield-response curves; evaluates user-defined hypothetical
   * response scenarios and reports exact break-even yield response.
   */
  function calculateFertilizerRoi(raw = {}) {
    const acres = Math.max(0.01, nonNeg(raw.acres, 640));
    const additionalNutrientLbAc = nonNeg(raw.additionalNutrientLbAc, 20);
    const nutrientCostPerLb = nonNeg(raw.nutrientCostPerLb, 1.0); // e.g., $1,013/t urea ≈ $1.00/lb N
    const extraApplicationCostPerAc = nonNeg(raw.extraApplicationCostPerAc, 0);
    const expectedCropPrice = nonNeg(raw.expectedCropPrice, 16.09);
    const expectedYieldResponseBuAc = nonNeg(raw.expectedYieldResponseBuAc, 2.5);

    const marginalFertilizerCostPerAc = round2(additionalNutrientLbAc * nutrientCostPerLb + extraApplicationCostPerAc);
    const additionalCropRevenuePerAc = round2(expectedYieldResponseBuAc * expectedCropPrice);
    const netIncrementalReturnPerAc = round2(additionalCropRevenuePerAc - marginalFertilizerCostPerAc);
    const netIncrementalReturnTotal = round2(netIncrementalReturnPerAc * acres);
    const breakEvenYieldResponseBuAc = expectedCropPrice > 0 ? round2(marginalFertilizerCostPerAc / expectedCropPrice) : null;
    const roiPct = marginalFertilizerCostPerAc > 0 ? round2((netIncrementalReturnPerAc / marginalFertilizerCostPerAc) * 100) : null;

    // Multi-price x multi-yield-response scenario matrix (hypothetical, user-anchored)
    const responseSteps = Array.isArray(raw.responseScenariosBuAc) && raw.responseScenariosBuAc.length
      ? raw.responseScenariosBuAc.map((v) => nonNeg(v, 0))
      : [round2(expectedYieldResponseBuAc * 0.5), round2(expectedYieldResponseBuAc), round2(expectedYieldResponseBuAc * 1.4)];
    const priceSteps = Array.isArray(raw.priceScenarios) && raw.priceScenarios.length
      ? raw.priceScenarios.map((v) => nonNeg(v, 0))
      : [round2(expectedCropPrice * 0.88), round2(expectedCropPrice), round2(expectedCropPrice * 1.12)];

    const scenarios = responseSteps.map((resp) => ({
      yieldResponseBuAc: resp,
      label: `+${resp} bu/ac (Hypothetical)`,
      cells: priceSteps.map((price) => {
        const rev = round2(resp * price);
        const net = round2(rev - marginalFertilizerCostPerAc);
        return {
          price,
          additionalRevenuePerAc: rev,
          netIncrementalReturnPerAc: net,
          netIncrementalReturnTotal: round2(net * acres),
          profitable: net > 0,
        };
      }),
    }));

    return {
      acres: round2(acres),
      additionalNutrientLbAc: round2(additionalNutrientLbAc),
      nutrientCostPerLb: round3(nutrientCostPerLb),
      extraApplicationCostPerAc: round2(extraApplicationCostPerAc),
      expectedCropPrice: round2(expectedCropPrice),
      expectedYieldResponseBuAc: round2(expectedYieldResponseBuAc),
      marginalFertilizerCostPerAc,
      additionalCropRevenuePerAc,
      netIncrementalReturnPerAc,
      netIncrementalReturnTotal,
      breakEvenYieldResponseBuAc,
      roiPct,
      scenarios,
      scenarioLabel: 'HYPOTHETICAL USER-DEFINED RESPONSE SCENARIO',
      disclosure:
        'Yield response to added fertilizer varies sharply by field soil residual nitrate (0–24"), spring moisture, crop genetics, and placement. BALER AI does NOT manufacture local yield-response coefficients — verify response assumptions with soil tests and a licensed P.Ag.',
    };
  }

  return {
    FERTILIZER_CATALOG,
    calculateFertilizerEconomics,
    evaluateCustomBlend,
    compareFertilizerBlends,
    compareAtEqualNutrientTarget,
    calculateFertilizerRoi,
  };
});

  // --- END src/economics/fertilizer/index.js ---
  // --- BEGIN src/economics/crop-rotation/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Multi-Year Crop Rotation Economics Engine (5-Year & 10-Year Horizons + NPV).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsCropRotation = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { nonNeg, round2 } = V;

  /**
   * Backward-compatible single-year / multi-crop weighted rotation summary.
   */
  function calculateCropRotation(cropsInput = []) {
    const rows = (Array.isArray(cropsInput) ? cropsInput : []).map((c, idx) => {
      const acres = Math.max(0, nonNeg(c.acres, 0));
      const expectedYield = nonNeg(c.expectedYield, 0);
      const expectedPrice = nonNeg(c.expectedPrice, 0);
      const variablePerAc = nonNeg(c.variablePerAc, 0);
      const fixedPerAc = nonNeg(c.fixedPerAc, 0);
      const revPerAc = round2(expectedYield * expectedPrice);
      const grossMarginPerAc = round2(revPerAc - variablePerAc);
      const operatingMarginPerAc = round2(revPerAc - variablePerAc - fixedPerAc);
      return {
        order: idx + 1,
        cropType: String(c.cropType || `Crop ${idx + 1}`),
        acres: round2(acres),
        expectedYield: round2(expectedYield),
        expectedPrice: round2(expectedPrice),
        variablePerAc: round2(variablePerAc),
        fixedPerAc: round2(fixedPerAc),
        revenuePerAc: revPerAc,
        grossMarginPerAc,
        operatingMarginPerAc,
        totalRevenue: round2(revPerAc * acres),
        totalVariable: round2(variablePerAc * acres),
        totalFixed: round2(fixedPerAc * acres),
        totalGrossMargin: round2(grossMarginPerAc * acres),
        totalOperatingMargin: round2(operatingMarginPerAc * acres),
        lowYieldMarginPerAc: round2(expectedYield * 0.85 * expectedPrice - variablePerAc - fixedPerAc),
        highYieldMarginPerAc: round2(expectedYield * 1.15 * expectedPrice - variablePerAc - fixedPerAc),
      };
    });

    const totalAcres = round2(rows.reduce((s, r) => s + r.acres, 0));
    const totalRevenue = round2(rows.reduce((s, r) => s + r.totalRevenue, 0));
    const totalVariable = round2(rows.reduce((s, r) => s + r.totalVariable, 0));
    const totalFixed = round2(rows.reduce((s, r) => s + r.totalFixed, 0));
    const totalGrossMargin = round2(totalRevenue - totalVariable);
    const totalOperatingMargin = round2(totalRevenue - totalVariable - totalFixed);

    const avgRevenuePerAc = totalAcres > 0 ? round2(totalRevenue / totalAcres) : 0;
    const avgGrossMarginPerAc = totalAcres > 0 ? round2(totalGrossMargin / totalAcres) : 0;
    const avgOperatingMarginPerAc = totalAcres > 0 ? round2(totalOperatingMargin / totalAcres) : 0;

    return {
      rows,
      totalAcres,
      totalRevenue,
      totalVariable,
      totalFixed,
      totalGrossMargin,
      totalOperatingMargin,
      avgRevenuePerAc,
      avgGrossMarginPerAc,
      avgOperatingMarginPerAc,
      yieldScenarios: [
        {
          label: 'Dry / Below-Normal (-15% Yield)',
          totalOperatingMargin: round2(rows.reduce((s, r) => s + r.lowYieldMarginPerAc * r.acres, 0)),
        },
        {
          label: 'Base Target Yield (100%)',
          totalOperatingMargin,
        },
        {
          label: 'Favourable Moisture (+15% Yield)',
          totalOperatingMargin: round2(rows.reduce((s, r) => s + r.highYieldMarginPerAc * r.acres, 0)),
        },
      ],
      assumptionsDisclosure:
        'Rotation economics assume entered yields, prices, and per-acre expenses independently by crop year. Agronomic rotational benefits (clubroot/disease breaks, pulse nitrogen fixation credits, herbicide group rotation) are not automatically priced unless explicitly configured by the producer.',
    };
  }

  /**
   * Multi-Year Crop Rotation Economics (Directive §4.4: 5-year and 10-year horizons + NPV discounting).
   * Supports transparent user-configured pulse N credit or tight-canola disease risk penalty,
   * defaulting to 0 (no arbitrary magic bonuses).
   */
  function calculateMultiYearRotation(raw = {}) {
    const horizonYears = Math.max(1, Math.min(20, Math.round(nonNeg(raw.horizonYears, 5))));
    const acres = Math.max(0.01, nonNeg(raw.acres, 640));
    const discountRatePct = nonNeg(raw.discountRatePct, 6.0);
    const r = discountRatePct / 100;
    const sequence = Array.isArray(raw.sequence) && raw.sequence.length ? raw.sequence : [];

    // Transparent, user-opt-in agronomic adjustments (default = 0 — never arbitrarily injected)
    const pulseNCreditSavingsPerAc = nonNeg(raw.pulseNCreditSavingsPerAc, 0);
    const tightCanolaPenaltyPct = nonNeg(raw.tightCanolaPenaltyPct, 0);

    const years = [];
    let cumulativeNetPerAc = 0;
    let cumulativeNpvPerAc = 0;
    let totalRevenuePerAc = 0;
    let totalVariablePerAc = 0;
    let totalFixedPerAc = 0;

    for (let yr = 1; yr <= horizonYears; yr++) {
      const slot = sequence[(yr - 1) % sequence.length] || {};
      const prevSlot = yr > 1 ? sequence[(yr - 2) % sequence.length] || {} : null;
      const cropType = String(slot.cropType || `Year ${yr}`);
      const prevCropLow = String((prevSlot && prevSlot.cropType) || '').toLowerCase();
      const curCropLow = cropType.toLowerCase();

      const isFollowingPulse = /pea|lentil|chickpea|faba|soy/.test(prevCropLow) && !/pea|lentil|chickpea|faba|soy/.test(curCropLow);
      const isBackToBackCanola = /canola/.test(prevCropLow) && /canola/.test(curCropLow);

      const baseYield = nonNeg(slot.expectedYield, 40);
      const effectiveYield = isBackToBackCanola && tightCanolaPenaltyPct > 0
        ? round2(baseYield * (1 - tightCanolaPenaltyPct / 100))
        : round2(baseYield);
      const expectedPrice = nonNeg(slot.expectedPrice, 10);
      const baseVar = nonNeg(slot.variablePerAc, 300);
      const effectiveVar = round2(Math.max(0, baseVar - (isFollowingPulse ? pulseNCreditSavingsPerAc : 0)));
      const fixedPerAc = nonNeg(slot.fixedPerAc, 165);

      const grossRevenuePerAc = round2(effectiveYield * expectedPrice);
      const netReturnPerAc = round2(grossRevenuePerAc - effectiveVar - fixedPerAc);
      const discountFactor = Math.pow(1 + r, yr);
      const discountedNetPerAc = round2(netReturnPerAc / discountFactor);

      cumulativeNetPerAc = round2(cumulativeNetPerAc + netReturnPerAc);
      cumulativeNpvPerAc = round2(cumulativeNpvPerAc + discountedNetPerAc);
      totalRevenuePerAc = round2(totalRevenuePerAc + grossRevenuePerAc);
      totalVariablePerAc = round2(totalVariablePerAc + effectiveVar);
      totalFixedPerAc = round2(totalFixedPerAc + fixedPerAc);

      const rotationNotes = [];
      if (isBackToBackCanola) {
        rotationNotes.push(tightCanolaPenaltyPct > 0 ? `Back-to-back canola warning (-${tightCanolaPenaltyPct}% user-set yield risk)` : 'Back-to-back canola warning (clubroot/blackleg risk — SK recommends >= 1-in-3 or 1-in-4 break)');
      }
      if (isFollowingPulse && pulseNCreditSavingsPerAc > 0) {
        rotationNotes.push(`User-configured pulse N credit (-$${pulseNCreditSavingsPerAc}/ac variable fert)`);
      }

      years.push({
        year: yr,
        cropType,
        expectedYield: effectiveYield,
        expectedPrice: round2(expectedPrice),
        grossRevenuePerAc,
        variablePerAc: effectiveVar,
        fixedPerAc: round2(fixedPerAc),
        netReturnPerAc,
        discountedNetPerAc,
        cumulativeNetPerAc,
        cumulativeNpvPerAc,
        wholeFarmNet: round2(netReturnPerAc * acres),
        wholeFarmDiscountedNet: round2(discountedNetPerAc * acres),
        rotationNotes,
      });
    }

    const avgAnnualNetPerAc = round2(cumulativeNetPerAc / horizonYears);
    const avgAnnualNpvPerAc = round2(cumulativeNpvPerAc / horizonYears);
    const cumulativeWholeFarmNet = round2(cumulativeNetPerAc * acres);
    const cumulativeWholeFarmNpv = round2(cumulativeNpvPerAc * acres);

    // Yield (-15% / +15%) and Price (-10% / +10%) cumulative sensitivity
    const calcShock = (yMult, pMult) => {
      let tot = 0;
      for (const y of years) {
        tot += round2(y.expectedYield * yMult * y.expectedPrice * pMult - y.variablePerAc - y.fixedPerAc);
      }
      return {
        cumulativePerAc: round2(tot),
        avgAnnualPerAc: round2(tot / horizonYears),
        cumulativeWholeFarm: round2(tot * acres),
      };
    };

    return {
      name: String(raw.name || `${horizonYears}-Year Rotation`),
      horizonYears,
      acres: round2(acres),
      discountRatePct: round2(discountRatePct),
      years,
      totals: {
        totalRevenuePerAc,
        totalVariablePerAc,
        totalFixedPerAc,
        cumulativeNetPerAc,
        cumulativeNpvPerAc,
        avgAnnualNetPerAc,
        avgAnnualNpvPerAc,
        cumulativeWholeFarmNet,
        cumulativeWholeFarmNpv,
      },
      sensitivity: {
        yieldMinus15: calcShock(0.85, 1.0),
        yieldPlus15: calcShock(1.15, 1.0),
        priceMinus10: calcShock(1.0, 0.9),
        pricePlus10: calcShock(1.0, 1.1),
      },
      assumptionsDisclosure:
        'Multi-year rotation returns use constant entered prices/costs discounted at the specified annual rate. Agronomic rotation adjustments (pulse N credit or tight-canola disease risk) are applied ONLY when explicitly configured by the user.',
    };
  }

  function compareRotationSequences(seqAInput, seqBInput) {
    const a = calculateMultiYearRotation(seqAInput);
    const b = calculateMultiYearRotation(seqBInput);
    const npvDiffPerAc = round2(b.totals.cumulativeNpvPerAc - a.totals.cumulativeNpvPerAc);
    const npvDiffWholeFarm = round2(b.totals.cumulativeWholeFarmNpv - a.totals.cumulativeWholeFarmNpv);
    return {
      sequenceA: a,
      sequenceB: b,
      npvDiffPerAc,
      npvDiffWholeFarm,
      higherNpvSequence: a.totals.cumulativeNpvPerAc >= b.totals.cumulativeNpvPerAc ? a.name : b.name,
    };
  }

  return {
    calculateCropRotation,
    calculateMultiYearRotation,
    compareRotationSequences,
  };
});

  // --- END src/economics/crop-rotation/index.js ---
  // --- BEGIN src/economics/machinery/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Machinery Ownership vs Custom Rental Economics Engine.
// Explicitly separates Cash Loan Principal Payments from Economic Depreciation & Cost of Capital
// so depreciation and loan principal are NEVER double-counted.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsMachinery = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { nonNeg, round2 } = V;

  function calcAnnualLoanPayment(principal, annualRatePct, years) {
    if (principal <= 0 || years <= 0) return 0;
    const r = annualRatePct / 100;
    if (r === 0) return round2(principal / years);
    const pmt = (principal * r) / (1 - Math.pow(1 + r, -years));
    return round2(pmt);
  }

  function calcPresentValueOfAnnuity(annualCashFlow, discountRatePct, years) {
    if (years <= 0) return 0;
    const r = discountRatePct / 100;
    if (r === 0) return round2(annualCashFlow * years);
    return round2(annualCashFlow * ((1 - Math.pow(1 + r, -years)) / r));
  }

  /**
   * Machinery Ownership vs Custom Rental Analysis (Directive §4.5).
   * Preserves full backward compatibility with legacy inputs while adding:
   * - Down payment & loan amortization schedule (separate from economic depreciation!)
   * - Fuel, operator labour & downtime costs
   * - Dual per-acre AND per-operating-hour metrics
   * - Present Value (PV) of ownership vs custom rental & alternative investment opportunity cost
   * - 4-way sensitivity (annual utilization, financing rate, purchase price, custom rate)
   */
  function calculateMachineryOwnVsRent(raw = {}) {
    const purchaseCost = nonNeg(raw.purchaseCost, 420000);
    const salvageValue = Math.min(purchaseCost, nonNeg(raw.salvageValue, 160000));
    const usefulLifeYears = Math.max(1, nonNeg(raw.usefulLifeYears, 8));
    const downPaymentPct = Math.min(100, nonNeg(raw.downPaymentPct, 20));
    const downPayment = raw.downPayment !== undefined
      ? Math.min(purchaseCost, nonNeg(raw.downPayment, 0))
      : round2(purchaseCost * (downPaymentPct / 100));
    const financedPrincipal = round2(Math.max(0, purchaseCost - downPayment));
    const loanTermYears = Math.max(1, nonNeg(raw.loanTermYears, Math.min(5, usefulLifeYears)));
    const interestRatePct = nonNeg(raw.interestRatePct, 6.5);
    const discountRatePct = nonNeg(raw.discountRatePct !== undefined ? raw.discountRatePct : interestRatePct, interestRatePct);

    const annualMaintenance = nonNeg(raw.annualMaintenance, 12500);
    const annualInsurance = nonNeg(raw.annualInsurance, 4200);
    const annualStorage = nonNeg(raw.annualStorage, 2400);
    const annualDowntimeCost = nonNeg(raw.annualDowntimeCost, 0);

    // Operating costs: support either combined legacy operatingCostPerUnit OR explicit fuel + labour
    const fuelPerUnit = raw.fuelPerUnit !== undefined ? nonNeg(raw.fuelPerUnit, 0) : null;
    const labourPerUnit = raw.labourPerUnit !== undefined ? nonNeg(raw.labourPerUnit, 0) : null;
    const operatingCostPerUnit = (fuelPerUnit !== null || labourPerUnit !== null)
      ? round2(nonNeg(fuelPerUnit, 0) + nonNeg(labourPerUnit, 0) + nonNeg(raw.otherOperatingPerUnit, 0))
      : nonNeg(raw.operatingCostPerUnit, 75);

    const annualUsage = Math.max(1, nonNeg(raw.annualUsage, 300));
    const usageUnit = raw.usageUnit === 'acres' ? 'acres' : 'hours';
    const acresPerHour = Math.max(0.1, nonNeg(raw.acresPerHour, 15));
    const annualAcres = usageUnit === 'acres' ? annualUsage : round2(annualUsage * acresPerHour);
    const annualHours = usageUnit === 'hours' ? annualUsage : round2(annualUsage / acresPerHour);

    const rentalRatePerUnit = nonNeg(raw.rentalRatePerUnit, 290);
    const rentalFixedFee = nonNeg(raw.rentalFixedFee, 1500);

    // ECONOMIC OWNERSHIP COST (no double-counting of loan principal!)
    // Capital cost = Straight-Line Depreciation + Average Investment Opportunity/Financing Cost
    const annualDepreciation = round2((purchaseCost - salvageValue) / usefulLifeYears);
    const averageInvestment = (purchaseCost + salvageValue) / 2;
    const annualFinancingCost = round2(averageInvestment * (interestRatePct / 100));
    const totalAnnualFixedOwnership = round2(
      annualDepreciation + annualFinancingCost + annualMaintenance + annualInsurance + annualStorage + annualDowntimeCost
    );
    const totalAnnualOperatingOwnership = round2(operatingCostPerUnit * annualUsage);
    const totalAnnualOwnership = round2(totalAnnualFixedOwnership + totalAnnualOperatingOwnership);
    const ownershipCostPerUnit = round2(totalAnnualOwnership / annualUsage);
    const ownershipCostPerAcre = round2(totalAnnualOwnership / Math.max(1, annualAcres));
    const ownershipCostPerHour = round2(totalAnnualOwnership / Math.max(1, annualHours));

    // CASH-FLOW DEBT SERVICE (reported separately from economic cost!)
    const annualLoanPayment = calcAnnualLoanPayment(financedPrincipal, interestRatePct, loanTermYears);
    const year1LoanInterest = round2(financedPrincipal * (interestRatePct / 100));
    const year1LoanPrincipal = round2(Math.max(0, annualLoanPayment - year1LoanInterest));
    const alternativeInvestmentReturnAnnual = round2(downPayment * (discountRatePct / 100));

    // CUSTOM / RENTAL COST
    const totalAnnualRental = round2(rentalRatePerUnit * annualUsage + rentalFixedFee);
    const rentalCostPerUnit = round2(totalAnnualRental / annualUsage);
    const rentalCostPerAcre = round2(totalAnnualRental / Math.max(1, annualAcres));
    const rentalCostPerHour = round2(totalAnnualRental / Math.max(1, annualHours));

    // PRESENT VALUE (PV) OF OWNERSHIP VS CUSTOM RENTAL OVER USEFUL LIFE
    const annualCashOperatingAndFixed = round2(annualMaintenance + annualInsurance + annualStorage + annualDowntimeCost + totalAnnualOperatingOwnership);
    const pvOperatingAndMaint = calcPresentValueOfAnnuity(annualCashOperatingAndFixed, discountRatePct, usefulLifeYears);
    const pvSalvageInflow = round2(salvageValue / Math.pow(1 + discountRatePct / 100, usefulLifeYears));
    const presentValueOwnership = round2(purchaseCost + pvOperatingAndMaint - pvSalvageInflow);
    const presentValueRental = calcPresentValueOfAnnuity(totalAnnualRental, discountRatePct, usefulLifeYears);
    const pvAdvantageOwn = round2(presentValueRental - presentValueOwnership);

    const annualAdvantageOwn = round2(totalAnnualRental - totalAnnualOwnership);
    const recommendation =
      annualAdvantageOwn > 0
        ? `Ownership saves $${annualAdvantageOwn.toLocaleString('en-CA', { minimumFractionDigits: 2 })}/yr vs rental at ${annualUsage} ${usageUnit}/yr.`
        : annualAdvantageOwn < 0
          ? `Rental / custom work saves $${Math.abs(annualAdvantageOwn).toLocaleString('en-CA', { minimumFractionDigits: 2 })}/yr vs ownership at ${annualUsage} ${usageUnit}/yr.`
          : 'Ownership and rental break even at this annual usage.';

    const netRateSpread = rentalRatePerUnit - operatingCostPerUnit;
    const breakEvenUsage =
      netRateSpread > 0 ? round2(Math.max(0, (totalAnnualFixedOwnership - rentalFixedFee) / netRateSpread)) : null;

    const scenarios = [0.75, 1.0, 1.25].map((mult) => {
      const u = round2(annualUsage * mult);
      const ownTotal = round2(totalAnnualFixedOwnership + operatingCostPerUnit * u);
      const rentTotal = round2(rentalFixedFee + rentalRatePerUnit * u);
      return {
        label: `${Math.round(mult * 100)}% Usage (${u} ${usageUnit})`,
        usage: u,
        ownershipTotal: ownTotal,
        ownershipPerUnit: round2(ownTotal / u),
        rentalTotal: rentTotal,
        rentalPerUnit: round2(rentTotal / u),
        cheaperOption: ownTotal <= rentTotal ? 'Ownership' : 'Rental / Custom',
      };
    });

    // 4-driver sensitivity summary (annual usage, financing rate, purchase price, custom rate)
    const evalDelta = (patch) => {
      const pCost = patch.purchaseCost !== undefined ? patch.purchaseCost : purchaseCost;
      const rRate = patch.interestRatePct !== undefined ? patch.interestRatePct : interestRatePct;
      const cRate = patch.rentalRatePerUnit !== undefined ? patch.rentalRatePerUnit : rentalRatePerUnit;
      const uVal = patch.annualUsage !== undefined ? patch.annualUsage : annualUsage;
      const dep = (pCost - Math.min(pCost, salvageValue)) / usefulLifeYears;
      const fin = ((pCost + Math.min(pCost, salvageValue)) / 2) * (rRate / 100);
      const own = round2(dep + fin + annualMaintenance + annualInsurance + annualStorage + annualDowntimeCost + operatingCostPerUnit * uVal);
      const rent = round2(rentalFixedFee + cRate * uVal);
      return { annualOwnership: own, annualRental: rent, annualAdvantageOwn: round2(rent - own) };
    };

    const driverSensitivity = [
      { driver: 'Annual Utilization (+25%)', ...evalDelta({ annualUsage: round2(annualUsage * 1.25) }) },
      { driver: 'Annual Utilization (-25%)', ...evalDelta({ annualUsage: round2(annualUsage * 0.75) }) },
      { driver: 'Interest Rate (+2.0%)', ...evalDelta({ interestRatePct: round2(interestRatePct + 2.0) }) },
      { driver: 'Purchase Price (+15%)', ...evalDelta({ purchaseCost: round2(purchaseCost * 1.15) }) },
      { driver: 'Custom Rental Rate (+15%)', ...evalDelta({ rentalRatePerUnit: round2(rentalRatePerUnit * 1.15) }) },
    ];

    return {
      usageUnit,
      annualUsage: round2(annualUsage),
      annualAcres,
      annualHours,
      purchaseCost: round2(purchaseCost),
      downPayment,
      financedPrincipal,
      loanTermYears,
      salvageValue: round2(salvageValue),
      usefulLifeYears,
      interestRatePct: round2(interestRatePct),
      annualDepreciation,
      annualFinancingCost,
      annualMaintenance: round2(annualMaintenance),
      annualInsurance: round2(annualInsurance),
      annualStorage: round2(annualStorage),
      annualDowntimeCost: round2(annualDowntimeCost),
      totalAnnualFixedOwnership,
      totalAnnualOperatingOwnership,
      totalAnnualOwnership,
      ownershipCostPerUnit,
      ownershipCostPerAcre,
      ownershipCostPerHour,
      annualLoanPayment,
      year1LoanPrincipal,
      year1LoanInterest,
      alternativeInvestmentReturnAnnual,
      totalAnnualRental,
      rentalCostPerUnit,
      rentalCostPerAcre,
      rentalCostPerHour,
      presentValueOwnership,
      presentValueRental,
      pvAdvantageOwn,
      annualAdvantageOwn,
      breakEvenUsage,
      recommendation,
      scenarios,
      driverSensitivity,
      accountingNote:
        'Economic ownership cost counts straight-line depreciation plus opportunity/interest cost on average investment — loan principal repayments are tracked separately under cash-flow debt service and are NEVER double-counted with depreciation.',
    };
  }

  return {
    calculateMachineryOwnVsRent,
  };
});

  // --- END src/economics/machinery/index.js ---
  // --- BEGIN src/economics/cashflow/index.js ---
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

  // --- END src/economics/cashflow/index.js ---
  // --- BEGIN src/economics/sensitivity/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Farm Financial Risk & Multi-Factor Stress Simulator (Directive Section 5).
// Explicitly presents BASE, OPTIMISTIC, ADVERSE, and USER-DEFINED cases plus Tornado ranking.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('../validation/index.js'),
      require('../crop-profitability/index.js')
    );
  } else {
    root.BalerEconomicsSensitivity = factory(
      root.BalerEconomicsValidation,
      root.BalerEconomicsCropProfitability
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V, CropMod) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  function applyShocksToBase(baseInput, shocks = {}) {
    const pricePct = num(shocks.grainPricePct, 0);
    const priceDelta = num(shocks.grainPriceDelta, 0);
    const yieldPct = num(shocks.yieldPct, 0);
    const fertPct = num(shocks.fertilizerPct, 0);
    const fuelPct = num(shocks.fuelPct, 0);
    const chemPct = num(shocks.cropProtectionPct, 0);
    const landRentPct = num(shocks.landRentPct, 0);
    const machPct = num(shocks.machineryPct, 0);
    const interestDeltaPct = num(shocks.interestRateDeltaPct, 0); // percentage-point shock on operating financing

    const basePrice = nonNeg(baseInput.expectedPrice, 16.09);
    const baseYield = nonNeg(baseInput.expectedYield, 42);
    const baseFert = nonNeg(baseInput.fertilizerPerAc, 132);
    const baseFuel = nonNeg(baseInput.fuelPerAc, 26);
    const baseChem = nonNeg(baseInput.chemicalPerAc, 75);
    const baseRent = nonNeg(baseInput.landRentPerAc, 85);
    const baseMach = nonNeg(baseInput.machineryPerAc, 58);
    const baseInterest = nonNeg(baseInput.interestPerAc, 0);

    // Operating capital proxy ≈ 60% of cash variable costs carried for ~8 months
    const opCapitalPerAc = (nonNeg(baseInput.seedPerAc, 85) + baseFert + baseChem + baseFuel) * 0.6;
    const extraInterestPerAc = round2(opCapitalPerAc * (interestDeltaPct / 100) * (8 / 12));

    const shockedInput = {
      ...baseInput,
      expectedPrice: Math.max(0, round2(basePrice * (1 + pricePct / 100) + priceDelta)),
      expectedYield: Math.max(0.01, round2(baseYield * (1 + yieldPct / 100))),
      fertilizerPerAc: Math.max(0, round2(baseFert * (1 + fertPct / 100))),
      fuelPerAc: Math.max(0, round2(baseFuel * (1 + fuelPct / 100))),
      chemicalPerAc: Math.max(0, round2(baseChem * (1 + chemPct / 100))),
      landRentPerAc: Math.max(0, round2(baseRent * (1 + landRentPct / 100))),
      machineryPerAc: Math.max(0, round2(baseMach * (1 + machPct / 100))),
      interestPerAc: Math.max(0, round2(baseInterest + extraInterestPerAc)),
    };

    const res = CropMod.calculateCropBreakEven(shockedInput);
    const peakWorkingCapitalNeed = round2(res.variableExpensesPerAc * res.acres * 0.72);
    return {
      shocks,
      inputs: shockedInput,
      grossRevenuePerAc: res.expectedGrossRevenuePerAc,
      grossRevenueTotal: res.expectedGrossRevenue,
      productionCostPerAc: res.fullEconomicCostPerAc,
      productionCostTotal: res.totalExpenses,
      netReturnPerAc: res.fullEconomicMarginPerAc,
      wholeFarmProfit: res.fullEconomicMarginTotal,
      breakEvenPrice: res.fullEconomicBreakEvenPrice,
      operatingBreakEvenPrice: res.operatingBreakEvenPrice,
      peakWorkingCapitalNeed,
    };
  }

  /**
   * Run BASE, OPTIMISTIC, ADVERSE, and USER-DEFINED stress scenarios + Tornado ranking.
   */
  function simulateFarmFinancialRisk(baseInput = {}, userShocks = {}) {
    const baseCase = {
      id: 'base',
      label: 'BASE CASE',
      ...applyShocksToBase(baseInput, {}),
    };

    const optimisticCase = {
      id: 'optimistic',
      label: 'OPTIMISTIC CASE',
      description: '+10% grain price, +10% yield, -8% fertilizer, -5% fuel',
      ...applyShocksToBase(baseInput, {
        grainPricePct: 10,
        yieldPct: 10,
        fertilizerPct: -8,
        fuelPct: -5,
        interestRateDeltaPct: -0.5,
      }),
    };

    const adverseCase = {
      id: 'adverse',
      label: 'ADVERSE CASE',
      description: '-12% grain price, -15% yield, +12% fertilizer, +15% fuel, +1.5% interest',
      ...applyShocksToBase(baseInput, {
        grainPricePct: -12,
        yieldPct: -15,
        fertilizerPct: 12,
        fuelPct: 15,
        cropProtectionPct: 8,
        interestRateDeltaPct: 1.5,
      }),
    };

    const userCase = {
      id: 'user',
      label: 'USER-DEFINED CASE',
      description: 'Custom multi-factor stress test',
      ...applyShocksToBase(baseInput, userShocks),
    };

    // Tornado chart drivers: symmetric single-factor stress tests sorted by whole-farm swing
    const driverDefs = [
      { key: 'grainPrice', label: 'Grain Price (±10%)', upside: { grainPricePct: 10 }, downside: { grainPricePct: -10 } },
      { key: 'yield', label: 'Crop Yield (±15%)', upside: { yieldPct: 15 }, downside: { yieldPct: -15 } },
      { key: 'fertilizer', label: 'Fertilizer Cost (±15%)', upside: { fertilizerPct: -15 }, downside: { fertilizerPct: 15 } },
      { key: 'landRent', label: 'Land Rental (±10%)', upside: { landRentPct: -10 }, downside: { landRentPct: 10 } },
      { key: 'cropProtection', label: 'Crop Protection (±12%)', upside: { cropProtectionPct: -12 }, downside: { cropProtectionPct: 12 } },
      { key: 'machinery', label: 'Machinery Expense (±12%)', upside: { machineryPct: -12 }, downside: { machineryPct: 12 } },
      { key: 'fuel', label: 'Fuel Cost (±20%)', upside: { fuelPct: -20 }, downside: { fuelPct: 20 } },
      { key: 'interest', label: 'Interest Rate (±2.0%)', upside: { interestRateDeltaPct: -2.0 }, downside: { interestRateDeltaPct: 2.0 } },
    ];

    const tornado = driverDefs
      .map((d) => {
        const up = applyShocksToBase(baseInput, d.upside);
        const down = applyShocksToBase(baseInput, d.downside);
        const upsideDeltaWholeFarm = round2(up.wholeFarmProfit - baseCase.wholeFarmProfit);
        const downsideDeltaWholeFarm = round2(down.wholeFarmProfit - baseCase.wholeFarmProfit);
        const totalSwingWholeFarm = round2(Math.abs(upsideDeltaWholeFarm - downsideDeltaWholeFarm));
        return {
          key: d.key,
          label: d.label,
          upsideProfit: up.wholeFarmProfit,
          downsideProfit: down.wholeFarmProfit,
          upsideDeltaPerAc: round2(up.netReturnPerAc - baseCase.netReturnPerAc),
          downsideDeltaPerAc: round2(down.netReturnPerAc - baseCase.netReturnPerAc),
          upsideDeltaWholeFarm,
          downsideDeltaWholeFarm,
          totalSwingWholeFarm,
        };
      })
      .sort((a, b) => b.totalSwingWholeFarm - a.totalSwingWholeFarm);

    const deltaVsBase = {
      netReturnPerAc: round2(userCase.netReturnPerAc - baseCase.netReturnPerAc),
      wholeFarmProfit: round2(userCase.wholeFarmProfit - baseCase.wholeFarmProfit),
      breakEvenPrice: round2(userCase.breakEvenPrice - baseCase.breakEvenPrice),
      workingCapitalDelta: round2(userCase.peakWorkingCapitalNeed - baseCase.peakWorkingCapitalNeed),
    };

    return {
      cases: [baseCase, optimisticCase, adverseCase, userCase],
      baseCase,
      optimisticCase,
      adverseCase,
      userCase,
      deltaVsBase,
      tornado,
      methodologyDisclosure:
        'Illustrative deterministic stress scenarios — NOT statistically estimated probabilities. Commodity prices and yields often exhibit regional correlation (e.g., Prairie drought reducing yields while firming local basis); evaluate adverse combinations accordingly.',
    };
  }

  return {
    simulateFarmFinancialRisk,
  };
});

  // --- END src/economics/sensitivity/index.js ---
  // --- BEGIN src/economics/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Unified Modular Farm Economics Engine Entry Point (/src/economics/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./validation/index.js'),
      require('./crop-profitability/index.js'),
      require('./fertilizer/index.js'),
      require('./crop-rotation/index.js'),
      require('./machinery/index.js'),
      require('./cashflow/index.js'),
      require('./sensitivity/index.js')
    );
  } else {
    root.BalerEconomics = factory(
      root.BalerEconomicsValidation,
      root.BalerEconomicsCropProfitability,
      root.BalerEconomicsFertilizer,
      root.BalerEconomicsCropRotation,
      root.BalerEconomicsMachinery,
      root.BalerEconomicsCashFlow,
      root.BalerEconomicsSensitivity
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V, Crop, Fert, Rot, Mach, Cf, Sens) {
  'use strict';

  function calculateGddSeries(dailyTemps = [], baseC = 5) {
    let cumulative = 0;
    const days = (Array.isArray(dailyTemps) ? dailyTemps : []).map((d) => {
      const tMax = V.num(d.highC, 0);
      const tMin = V.num(d.lowC, 0);
      const mean = (tMax + tMin) / 2;
      const gdd = V.round2(Math.max(0, mean - baseC));
      cumulative = V.round2(cumulative + gdd);
      return { date: d.date || '', highC: tMax, lowC: tMin, gdd, cumulativeGdd: cumulative };
    });
    return { baseC, totalGdd: cumulative, days };
  }

  return {
    ...V,
    ...Crop,
    ...Fert,
    ...Rot,
    ...Mach,
    ...Cf,
    ...Sens,
    calculateGddSeries,
  };
});

  // --- END src/economics/index.js ---
})(typeof globalThis !== 'undefined' ? globalThis : this);
