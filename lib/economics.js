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
    if (landRent > 0 && ownedOpp > 0 && !raw.applyTenureSplit && (ownedPct === null || ownedPct >= 0)) {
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

  /**
   * Basis-Adjusted Elevator Netback & Freight Optimizer (Item #11).
   * Ranks delivery bids after farm/custom freight, wait time, and elevation fees.
   */
  function calculateElevatorNetback(raw = {}) {
    const bushels = Math.max(0, nonNeg(raw.bushels, 10000));
    const defaultFreightPer100Km = nonNeg(raw.freightPerBuPer100Km, 0.22);
    const quotes = Array.isArray(raw.quotes) && raw.quotes.length ? raw.quotes : [];
    const ranked = quotes
      .map((q, idx) => {
        const label = String(q.label || `Elevator ${idx + 1}`).trim();
        const bidPerBu = round2(nonNeg(q.bidPerBu, 0));
        const distanceKm = Math.max(0, nonNeg(q.distanceKm, 0));
        const ratePer100 = q.freightRatePerBu100Km != null ? nonNeg(q.freightRatePerBu100Km, defaultFreightPer100Km) : defaultFreightPer100Km;
        const freightPerBu = round2((distanceKm / 100) * ratePer100);
        const waitCostPerBu = round2(nonNeg(q.waitCostPerBu, 0));
        const elevationFeePerBu = round2(nonNeg(q.elevationFeePerBu, 0));
        const netFarmGatePerBu = round2(bidPerBu - freightPerBu - waitCostPerBu - elevationFeePerBu);
        return {
          label,
          grossBidPerBu: bidPerBu,
          distanceKm: round2(distanceKm),
          freightPerBu,
          waitCostPerBu,
          elevationFeePerBu,
          netFarmGatePerBu,
          netTotalValue: round2(netFarmGatePerBu * bushels),
        };
      })
      .sort((a, b) => b.netFarmGatePerBu - a.netFarmGatePerBu);
    const bestOption = ranked[0] || null;
    const worstOption = ranked[ranked.length - 1] || null;
    const spreadVsWorstPerBu = bestOption && worstOption ? round2(bestOption.netFarmGatePerBu - worstOption.netFarmGatePerBu) : 0;
    return {
      bushels: round2(bushels),
      freightPerBuPer100Km: round2(defaultFreightPer100Km),
      ranked,
      bestOption,
      spreadVsWorstPerBu,
      totalHaulGainVsWorst: round2(spreadVsWorstPerBu * bushels),
    };
  }

  /**
   * Grade, Dockage, Moisture Shrink & Bin-Drying Netback Calculator (Item #12).
   * Compares drying on-farm to target moisture vs. selling tough straight off the combine.
   */
  function calculateGradeDryingNetback(raw = {}) {
    const bushels = Math.max(0, nonNeg(raw.bushels, 5000));
    const baseBidPerBu = nonNeg(raw.baseBidPerBu, 16.36);
    const gradeDiscountPerBu = nonNeg(raw.gradeDiscountPerBu, 0);
    const dockagePct = Math.min(50, Math.max(0, nonNeg(raw.dockagePct, 0)));
    const wetMoisturePct = Math.min(40, Math.max(5, nonNeg(raw.wetMoisturePct, 12.0)));
    const targetMoisturePct = Math.min(25, Math.max(5, nonNeg(raw.targetMoisturePct, 10.0)));
    const dryingCostPerBuPerPt = nonNeg(raw.dryingCostPerBuPerPt, 0.08);
    const toughDiscountPerBu = nonNeg(raw.toughDiscountPerBu, 0.45);

    const pointsOver = Math.max(0, wetMoisturePct - targetMoisturePct);
    const shrinkPct = pointsOver > 0
      ? round2(((wetMoisturePct - targetMoisturePct) / (100 - targetMoisturePct)) * 100)
      : 0;
    const cleanBu = bushels * (1 - dockagePct / 100);
    const dryBu = round2(cleanBu * (1 - shrinkPct / 100));
    const dryingCostPerBu = round2(pointsOver * dryingCostPerBuPerPt);
    const totalDryingCost = round2(cleanBu * dryingCostPerBu);
    const gradeAdjBid = Math.max(0, baseBidPerBu - gradeDiscountPerBu);

    const dryRevenue = round2(dryBu * gradeAdjBid - totalDryingCost);
    const dryNetPerBu = bushels > 0 ? round2(dryRevenue / bushels) : 0;

    const toughAdjBid = Math.max(0, gradeAdjBid - toughDiscountPerBu);
    const toughRevenue = round2(cleanBu * toughAdjBid);
    const toughNetPerBu = bushels > 0 ? round2(toughRevenue / bushels) : 0;

    const netAdvantagePerBu = round2(dryNetPerBu - toughNetPerBu);
    return {
      bushels: round2(bushels),
      baseBidPerBu: round2(baseBidPerBu),
      gradeDiscountPerBu: round2(gradeDiscountPerBu),
      dockagePct: round2(dockagePct),
      wetMoisturePct: round2(wetMoisturePct),
      targetMoisturePct: round2(targetMoisturePct),
      pointsOver: round2(pointsOver),
      shrinkPct,
      cleanBushels: round2(cleanBu),
      dryBushels: dryBu,
      dryingCostPerBu,
      totalDryingCost,
      dryNetRevenue: dryRevenue,
      dryNetPerBu,
      toughDiscountPerBu: round2(toughDiscountPerBu),
      toughNetRevenue: toughRevenue,
      toughNetPerBu,
      netAdvantagePerBu,
      totalAdvantage: round2(dryRevenue - toughRevenue),
      betterOption: pointsOver === 0 ? 'already_dry' : (dryNetPerBu >= toughNetPerBu ? 'dry_on_farm' : 'sell_tough'),
    };
  }

  /**
   * Calculate SCIC Multi-Peril Crop Insurance Coverage Tiers (50/60/70/80%) with Contract Price & Hail overlays (Item #20).
   */
  function calculateScicCoverageOptions(raw = {}) {
    const crop = String(raw.crop || 'Canola').trim() || 'Canola';
    const acres = Math.max(0.01, nonNeg(raw.acres, 640));
    const longTermAvgYield = Math.max(0, nonNeg(raw.longTermAvgYield, 42));
    const basePrice = Math.max(0, nonNeg(raw.basePrice, 16.5));
    const contractPrice = Math.max(0, raw.contractPrice !== undefined ? nonNeg(raw.contractPrice, 17.2) : 17.2);
    const variableCostPerAc = Math.max(0, nonNeg(raw.variableCostPerAc, 310));
    const totalCostPerAc = Math.max(0, nonNeg(raw.totalCostPerAc, 465));
    const hailCoveragePerAc = Math.max(0, nonNeg(raw.hailCoveragePerAc, 0));
    const hailRatePct = Math.max(0, nonNeg(raw.hailRatePct, 3.5));

    // Illustrative SK SCIC producer-share (40% share after federal/provincial subsidy) rates
    const tierPremiumRates = { 50: 0.013, 60: 0.020, 70: 0.032, 80: 0.050 };
    const hailPremiumPerAc = round2(hailCoveragePerAc * (hailRatePct / 100));

    const tiers = [50, 60, 70, 80].map((coveragePct) => {
      const insuredYield = round2(longTermAvgYield * (coveragePct / 100));
      const revenueFloorPerAc = round2(insuredYield * basePrice);
      const contractPriceFloorPerAc = round2(insuredYield * contractPrice);
      const estProducerPremiumPerAc = round2(revenueFloorPerAc * tierPremiumRates[coveragePct]);
      const netDownsideProtectedPerAc = round2(revenueFloorPerAc - estProducerPremiumPerAc - hailPremiumPerAc);
      const gapToTotalCostPerAc = round2(totalCostPerAc - netDownsideProtectedPerAc);
      return {
        coveragePct,
        insuredYield,
        estProducerPremiumPerAc,
        revenueFloorPerAc,
        contractPriceFloorPerAc,
        hailPremiumPerAc,
        netDownsideProtectedPerAc,
        gapToTotalCostPerAc,
      };
    });

    return {
      crop,
      acres: round2(acres),
      longTermAvgYield: round2(longTermAvgYield),
      basePrice: round2(basePrice),
      contractPrice: round2(contractPrice),
      variableCostPerAc: round2(variableCostPerAc),
      totalCostPerAc: round2(totalCostPerAc),
      hailCoveragePerAc: round2(hailCoveragePerAc),
      hailRatePct: round2(hailRatePct),
      tiers,
    };
  }

  return {
    calculateCropBreakEven,
    calculateElevatorNetback,
    calculateGradeDryingNetback,
    calculateScicCoverageOptions,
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
  // Default CAD/t synced to Dec 21–25 DTN survey (pub. Dec 30) @ Dec 29 BoC FX (1.4394 × 1.10231)
  const FERTILIZER_CATALOG = {
    urea: { code: 'urea', name: 'Urea (46-0-0)', nPct: 46, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 1006, form: 'Granular solid' },
    nh3: { code: 'nh3', name: 'Anhydrous Ammonia (82-0-0)', nPct: 82, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 1591, form: 'Pressurized gas' },
    uan: { code: 'uan', name: 'UAN 28% (28-0-0)', nPct: 28, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 681, form: 'Liquid' },
    esn: { code: 'esn', name: 'ESN Controlled-Release (44-0-0)', nPct: 44, pPct: 0, kPct: 0, sPct: 0, primary: 'N', defaultCadTonne: 1210, form: 'Polymer-coated granular' },
    map: { code: 'map', name: 'MAP (11-52-0)', nPct: 11, pPct: 52, kPct: 0, sPct: 0, primary: 'P2O5', defaultCadTonne: 1591, form: 'Granular solid' },
    dap: { code: 'dap', name: 'DAP (18-46-0)', nPct: 18, pPct: 46, kPct: 0, sPct: 0, primary: 'P2O5', defaultCadTonne: 1487, form: 'Granular solid' },
    ams: { code: 'ams', name: 'Ammonium Sulphate (21-0-0-24)', nPct: 21, pPct: 0, kPct: 0, sPct: 24, primary: 'S', defaultCadTonne: 860, form: 'Granular crystalline' },
    potash: { code: 'potash', name: 'Potash / MOP (0-0-60)', nPct: 0, pPct: 0, kPct: 60, sPct: 0, primary: 'K2O', defaultCadTonne: 804, form: 'Granular solid' },
    mesz: { code: 'mesz', name: 'MESZ (12-40-0-10S-1Zn)', nPct: 12, pPct: 40, kPct: 0, sPct: 10, primary: 'P2O5', defaultCadTonne: 1690, form: 'Granular co-granulated' },
    elemental_s: { code: 'elemental_s', name: 'Elemental Sulphur (0-0-0-90)', nPct: 0, pPct: 0, kPct: 0, sPct: 90, primary: 'S', defaultCadTonne: 920, form: 'Pastille / bentonite' },
    custom: { code: 'custom', name: 'Custom Blend', nPct: 0, pPct: 0, kPct: 0, sPct: 0, primary: 'Total', defaultCadTonne: 1006, form: 'Custom blend' },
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

    const baseCostPerTonne = nonNeg(raw.costPerTonne, base.defaultCadTonne || 1006);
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
      const cadT = nonNeg(item.costPerTonne, cat.defaultCadTonne || 1006);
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
        nut === 'P' ? nonNeg(inp.pPct !== undefined ? inp.pPct : base.pPct, 0) * P2O5_TO_ELEMENTAL_P :
        nut === 'P2O5' ? nonNeg(inp.pPct !== undefined ? inp.pPct : base.pPct, 0) :
        nut === 'K' ? nonNeg(inp.kPct !== undefined ? inp.kPct : base.kPct, 0) * K2O_TO_ELEMENTAL_K :
        nut === 'K2O' ? nonNeg(inp.kPct !== undefined ? inp.kPct : base.kPct, 0) :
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
    const tightCanolaPenaltyPct = Math.min(100, nonNeg(raw.tightCanolaPenaltyPct, 0));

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
    const interestRatePct = nonNeg(raw.interestRatePct, 6.45);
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

    // OPTIONAL AFTER-TAX CCA / AIIP ANALYSIS (backward-compatible; default marginalTaxRatePct = 0)
    const CCA_CLASS_RATES = { 10: 30, 8: 20, 16: 40 };
    const marginalTaxRatePct = Math.min(60, Math.max(0, V.num(raw.marginalTaxRatePct, 0)));
    const rawCcaClass = Number(raw.ccaClass);
    const ccaClass = CCA_CLASS_RATES[rawCcaClass] !== undefined ? rawCcaClass : 10;
    const ccaRatePct = CCA_CLASS_RATES[ccaClass];
    const ccaRate = ccaRatePct / 100;
    const aiipFirstYear = raw.aiipFirstYear === true;
    const taxRate = marginalTaxRatePct / 100;
    const discR = discountRatePct / 100;

    const ccaSchedule = [];
    let ucc = purchaseCost;
    let totalCcaTaxShieldPvRaw = 0;
    for (let yr = 1; yr <= usefulLifeYears; yr++) {
      const openingUcc = ucc;
      const mult = yr === 1 ? (aiipFirstYear ? 1.5 : 0.5) : 1.0;
      const ccaDeduction = Math.min(openingUcc, openingUcc * ccaRate * mult);
      const closingUcc = Math.max(0, openingUcc - ccaDeduction);
      const taxShield = ccaDeduction * taxRate;
      const taxShieldPv = taxShield / Math.pow(1 + discR, yr);
      totalCcaTaxShieldPvRaw += taxShieldPv;
      ccaSchedule.push({
        year: yr,
        openingUcc: round2(openingUcc),
        ccaDeduction: round2(ccaDeduction),
        closingUcc: round2(closingUcc),
        taxShield: round2(taxShield),
        taxShieldPv: round2(taxShieldPv),
      });
      ucc = closingUcc;
    }

    const closingUccEnd = ucc;
    const terminalRecaptureOrLoss = round2(salvageValue - closingUccEnd);
    const terminalTaxAdjPv = (-(salvageValue - closingUccEnd) * taxRate) / Math.pow(1 + discR, usefulLifeYears);
    totalCcaTaxShieldPvRaw += terminalTaxAdjPv;

    const totalCcaTaxShieldPv = round2(totalCcaTaxShieldPvRaw);
    const afterTaxOwnPv = round2(purchaseCost + pvOperatingAndMaint * (1 - taxRate) - pvSalvageInflow - totalCcaTaxShieldPvRaw);
    const afterTaxRentPv = round2(presentValueRental * (1 - taxRate));
    const afterTaxSavings = round2(Math.abs(afterTaxRentPv - afterTaxOwnPv));
    const afterTaxRecommendation = afterTaxOwnPv < afterTaxRentPv
      ? 'Ownership'
      : (afterTaxRentPv < afterTaxOwnPv ? 'Rental / Custom' : 'Break Even');

    const afterTax = {
      marginalTaxRatePct: round2(marginalTaxRatePct),
      ccaClass,
      ccaRatePct,
      aiipFirstYear,
      ccaSchedule,
      closingUccEnd: round2(closingUccEnd),
      terminalRecaptureOrLoss,
      terminalTaxAdjPv: round2(terminalTaxAdjPv),
      totalCcaTaxShieldPv,
      afterTaxOwnPv,
      afterTaxRentPv,
      afterTaxRecommendation,
      afterTaxSavings,
    };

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
      afterTax,
      accountingNote:
        'Economic ownership cost counts straight-line depreciation plus opportunity/interest cost on average investment — loan principal repayments are tracked separately under cash-flow debt service and are NEVER double-counted with depreciation.',
    };
  }

  return {
    calculateMachineryOwnVsRent,
  };
});

  // --- END src/economics/machinery/index.js ---
  // --- BEGIN src/economics/livestock/index.js ---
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
    const fedLiveBm = findBm(/Canfax Avg/i);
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

  // --- END src/economics/livestock/index.js ---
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

  function resolveScicOverlay(baseInput, userShocks, opts) {
    const overlay = (opts && opts.scicFloorOverlay) || (userShocks && userShocks.scicFloorOverlay) || (baseInput && baseInput.scicFloorOverlay) || null;
    if (!overlay || overlay.enabled === false) return null;
    const coveragePct = nonNeg(overlay.coveragePct, 70);
    const ltYield = overlay.longTermAvgYield !== undefined ? nonNeg(overlay.longTermAvgYield, nonNeg(baseInput.expectedYield, 42)) : nonNeg(baseInput.expectedYield, 42);
    const basePx = overlay.basePrice !== undefined ? nonNeg(overlay.basePrice, nonNeg(baseInput.expectedPrice, 16.09)) : nonNeg(baseInput.expectedPrice, 16.09);
    const revenueFloorPerAc = overlay.revenueFloorPerAc !== undefined
      ? nonNeg(overlay.revenueFloorPerAc, 0)
      : round2(ltYield * (coveragePct / 100) * basePx);
    const premiumPerAc = nonNeg(overlay.premiumPerAc, 0);
    return { coveragePct, revenueFloorPerAc, premiumPerAc };
  }

  function applyScicOverlayToCase(scenario, overlay, acres) {
    if (!overlay) return scenario;
    const scicIndemnityPerAc = round2(Math.max(0, overlay.revenueFloorPerAc - scenario.grossRevenuePerAc));
    const scicIndemnityTotal = round2(scicIndemnityPerAc * acres);
    const scicPremiumTotal = round2(overlay.premiumPerAc * acres);
    return {
      ...scenario,
      scicIndemnityPerAc,
      scicIndemnityTotal,
      scicNetReturnPerAc: round2(scenario.netReturnPerAc + scicIndemnityPerAc - overlay.premiumPerAc),
      scicWholeFarmProfit: round2(scenario.wholeFarmProfit + scicIndemnityTotal - scicPremiumTotal),
    };
  }

  /**
   * Run BASE, OPTIMISTIC, ADVERSE, and USER-DEFINED stress scenarios + Tornado ranking.
   * Supports optional `scicFloorOverlay` (in baseInput, userShocks, or 3rd opts arg).
   */
  function simulateFarmFinancialRisk(baseInput = {}, userShocks = {}, opts = {}) {
    const overlay = resolveScicOverlay(baseInput, userShocks, opts);
    const acres = Math.max(0.01, nonNeg(baseInput.acres, 640));

    const baseCase = applyScicOverlayToCase({
      id: 'base',
      label: 'BASE CASE',
      ...applyShocksToBase(baseInput, {}),
    }, overlay, acres);

    const optimisticCase = applyScicOverlayToCase({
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
    }, overlay, acres);

    const adverseCase = applyScicOverlayToCase({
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
    }, overlay, acres);

    const userCase = applyScicOverlayToCase({
      id: 'user',
      label: 'USER-DEFINED CASE',
      description: 'Custom multi-factor stress test',
      ...applyShocksToBase(baseInput, userShocks),
    }, overlay, acres);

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

    const result = {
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
    if (overlay) {
      result.scicFloorOverlay = overlay;
    }
    return result;
  }

  return {
    simulateFarmFinancialRisk,
  };
});

  // --- END src/economics/sensitivity/index.js ---
  // --- BEGIN src/economics/grain-marketing/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Grain Marketing & Contract Book Engine (/src/economics/grain-marketing/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsGrainMarketing = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  const VALID_TYPES = ['Flat Cash', 'Basis', 'HTA', 'Target', 'DDC'];

  function hasNumericValue(v) {
    return v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v));
  }

  /**
   * Calculate Grain Contract Book, mark-to-market delta, and blended portfolio price.
   */
  function calculateGrainContractBook(raw = {}) {
    const crop = String(raw.crop || 'Canola').trim() || 'Canola';
    const totalExpectedBu = nonNeg(raw.totalExpectedBu, 0);
    const liveBidPerBu = nonNeg(raw.liveBidPerBu, 0);
    const contracts = Array.isArray(raw.contracts) ? raw.contracts : [];

    const warnings = [];
    let pricedBuRaw = 0;
    let totalPricedValueRaw = 0;
    let totalMtmDeltaRaw = 0;

    const contractRows = contracts.map((c, idx) => {
      const id = c && c.id != null ? String(c.id) : `c_${idx + 1}`;
      const rawType = String((c && c.type) || 'Flat Cash').trim();
      const type = VALID_TYPES.find((t) => t.toLowerCase() === rawType.toLowerCase()) || rawType;
      const status = String((c && c.status) || 'Open').trim();
      const isCancelled = status.toLowerCase() === 'cancelled' || status.toLowerCase() === 'canceled';
      const bushels = nonNeg(c && c.bushels, 0);

      const hasPrice = hasNumericValue(c && c.pricePerBu);
      const hasFutures = hasNumericValue(c && c.futuresPerBu);
      const hasBasis = hasNumericValue(c && c.basisPerBu);

      const isBasisOrHta = type.toLowerCase() === 'basis' || type.toLowerCase() === 'hta';
      let effectivePricePerBu = 0;
      if (isBasisOrHta && (hasFutures || hasBasis) && !hasPrice) {
        effectivePricePerBu = round2(num(c.futuresPerBu, 0) + num(c.basisPerBu, 0));
      } else if (isBasisOrHta && hasFutures && hasBasis) {
        effectivePricePerBu = round2(num(c.futuresPerBu, 0) + num(c.basisPerBu, 0));
      } else if (hasPrice) {
        effectivePricePerBu = round2(num(c.pricePerBu, 0));
      } else if (hasFutures || hasBasis) {
        effectivePricePerBu = round2(num(c.futuresPerBu, 0) + num(c.basisPerBu, 0));
      }

      const mtmDeltaPerBu = round2(effectivePricePerBu - liveBidPerBu);
      const mtmDeltaTotal = round2((effectivePricePerBu - liveBidPerBu) * bushels);
      const grossValue = round2(effectivePricePerBu * bushels);

      if (!isCancelled && bushels > 0) {
        pricedBuRaw += bushels;
        totalPricedValueRaw += effectivePricePerBu * bushels;
        totalMtmDeltaRaw += (effectivePricePerBu - liveBidPerBu) * bushels;
      }

      return {
        id,
        type,
        bushels: round2(bushels),
        pricePerBu: hasPrice ? round2(num(c.pricePerBu, 0)) : null,
        basisPerBu: hasBasis ? round2(num(c.basisPerBu, 0)) : null,
        futuresPerBu: hasFutures ? round2(num(c.futuresPerBu, 0)) : null,
        effectivePricePerBu,
        mtmDeltaPerBu,
        mtmDeltaTotal,
        grossValue,
        deliveryWindow: String((c && c.deliveryWindow) || '').trim(),
        buyer: String((c && c.buyer) || '').trim(),
        status,
      };
    });

    const pricedBu = round2(pricedBuRaw);
    const unpricedBu = round2(Math.max(0, totalExpectedBu - pricedBuRaw));
    const pctPriced = totalExpectedBu > 0 ? round2((pricedBuRaw / totalExpectedBu) * 100) : 0;
    const weightedAvgPricedPerBu = pricedBuRaw > 0 ? round2(totalPricedValueRaw / pricedBuRaw) : 0;
    const projectedGrossRevenue = round2(totalPricedValueRaw + unpricedBu * liveBidPerBu);
    const portfolioBuDenom = pricedBuRaw > totalExpectedBu ? pricedBuRaw : totalExpectedBu;
    const blendedPortfolioPerBu = portfolioBuDenom > 0 ? round2(projectedGrossRevenue / portfolioBuDenom) : 0;
    const markToMarketDeltaTotal = round2(totalMtmDeltaRaw);
    const markToMarketDeltaPerBu = pricedBuRaw > 0 ? round2(totalMtmDeltaRaw / pricedBuRaw) : 0;

    if (totalExpectedBu > 0 && pricedBuRaw > totalExpectedBu) {
      warnings.push(
        `Over-contracted: ${pctPriced}% of expected production committed (${pricedBu.toLocaleString()} bu contracted vs ${round2(totalExpectedBu).toLocaleString()} bu expected).`
      );
    }

    return {
      crop,
      totalExpectedBu: round2(totalExpectedBu),
      liveBidPerBu: round2(liveBidPerBu),
      pricedBu,
      unpricedBu,
      pctPriced,
      weightedAvgPricedPerBu,
      blendedPortfolioPerBu,
      markToMarketDeltaTotal,
      markToMarketDeltaPerBu,
      projectedGrossRevenue,
      contractRows,
      warnings,
    };
  }

  return {
    calculateGrainContractBook,
  };
});

  // --- END src/economics/grain-marketing/index.js ---
  // --- BEGIN src/economics/harvest/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Harvest, CGC Moisture Shrink, Blending & Bin Probe Safety Engine (/src/economics/harvest/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsHarvest = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  function resolveCgcDryThreshold(crop) {
    const low = String(crop || '').toLowerCase();
    if (low.includes('canola') || low.includes('rapeseed')) {
      return { dryThresholdPct: 8.5, riskThresholdPct: 10.0, cropLabel: 'Canola' };
    }
    if (low.includes('durum')) {
      return { dryThresholdPct: 14.5, riskThresholdPct: 16.0, cropLabel: 'Durum' };
    }
    if (low.includes('wheat') || low.includes('cwrs') || low.includes('cwad')) {
      return { dryThresholdPct: 14.5, riskThresholdPct: 16.0, cropLabel: 'Wheat' };
    }
    if (low.includes('barley')) {
      return { dryThresholdPct: 14.8, riskThresholdPct: 16.3, cropLabel: 'Barley' };
    }
    if (low.includes('oat')) {
      return { dryThresholdPct: 13.5, riskThresholdPct: 15.0, cropLabel: 'Oats' };
    }
    if (low.includes('pea')) {
      return { dryThresholdPct: 16.0, riskThresholdPct: 17.5, cropLabel: 'Peas' };
    }
    if (low.includes('lentil')) {
      return { dryThresholdPct: 14.0, riskThresholdPct: 15.5, cropLabel: 'Lentils' };
    }
    if (low.includes('flax')) {
      return { dryThresholdPct: 10.0, riskThresholdPct: 11.5, cropLabel: 'Flax' };
    }
    if (low.includes('mustard')) {
      return { dryThresholdPct: 9.5, riskThresholdPct: 11.0, cropLabel: 'Mustard' };
    }
    return { dryThresholdPct: 14.5, riskThresholdPct: 16.0, cropLabel: String(crop || 'Grain').trim() || 'Grain' };
  }

  /**
   * Calculate CGC moisture shrink, water loss, handling loss, drying cost, and dry net value.
   */
  function calculateCgcMoistureShrink(raw = {}) {
    const crop = String(raw.crop || 'Canola').trim() || 'Canola';
    const wetBushels = nonNeg(raw.wetBushels, 0);
    const startMoisturePct = Math.max(0, Math.min(45, num(raw.startMoisturePct, 12)));
    const targetMoisturePct = Math.max(0, Math.min(35, num(raw.targetMoisturePct, 10)));
    const handlingLossPct = Math.max(0, Math.min(10, raw.handlingLossPct !== undefined ? num(raw.handlingLossPct, 0.5) : 0.5));
    const dryingCostPerPtPerBu = nonNeg(raw.dryingCostPerPtPerBu, 0.04);
    const grainPricePerBu = nonNeg(raw.grainPricePerBu, 16.5);

    const pointsRemoved = startMoisturePct > targetMoisturePct ? startMoisturePct - targetMoisturePct : 0;
    const moistureShrinkPctRaw = startMoisturePct > targetMoisturePct
      ? ((startMoisturePct - targetMoisturePct) / (100 - targetMoisturePct)) * 100
      : 0;
    const totalShrinkPctRaw = Math.min(99.9, moistureShrinkPctRaw + handlingLossPct);

    const waterLossBushelsRaw = wetBushels * (moistureShrinkPctRaw / 100);
    const handlingLossBushelsRaw = wetBushels * (handlingLossPct / 100);
    const dryBushelsRaw = Math.max(0, wetBushels * (1 - totalShrinkPctRaw / 100));
    const dryingCostTotalRaw = wetBushels * pointsRemoved * dryingCostPerPtPerBu;
    const dryNetValueRaw = dryBushelsRaw * grainPricePerBu - dryingCostTotalRaw;

    return {
      crop,
      wetBushels: round2(wetBushels),
      startMoisturePct: round2(startMoisturePct),
      targetMoisturePct: round2(targetMoisturePct),
      pointsRemoved: round2(pointsRemoved),
      moistureShrinkPct: round2(moistureShrinkPctRaw),
      handlingLossPct: round2(handlingLossPct),
      totalShrinkPct: round2(totalShrinkPctRaw),
      waterLossBushels: round2(waterLossBushelsRaw),
      handlingLossBushels: round2(handlingLossBushelsRaw),
      dryBushels: round2(dryBushelsRaw),
      dryingCostPerPtPerBu: round2(dryingCostPerPtPerBu),
      dryingCostTotal: round2(dryingCostTotalRaw),
      grainPricePerBu: round2(grainPricePerBu),
      dryNetValue: round2(dryNetValueRaw),
    };
  }

  /**
   * Calculate wet/dry grain blend moisture and exact dryBushelsNeeded when dryBushels is omitted/null/0.
   */
  function calculateWetDryBlend(raw = {}) {
    const wetBushels = nonNeg(raw.wetBushels, 0);
    const wetMoisturePct = Math.max(0, Math.min(45, num(raw.wetMoisturePct, 0)));
    const dryMoisturePct = Math.max(0, Math.min(45, num(raw.dryMoisturePct, 0)));
    const hasDryBushels = raw.dryBushels !== undefined && raw.dryBushels !== null && raw.dryBushels !== '' && Number(raw.dryBushels) > 0;
    const providedDryBu = hasDryBushels ? nonNeg(raw.dryBushels, 0) : 0;
    const hasTarget = raw.targetMoisturePct !== undefined && raw.targetMoisturePct !== null && raw.targetMoisturePct !== '';
    const targetMoisturePct = hasTarget ? Math.max(0, Math.min(45, num(raw.targetMoisturePct, 0))) : null;

    let dryBushelsNeeded = null;
    let effectiveDryBu = providedDryBu;

    if (!hasDryBushels && targetMoisturePct !== null) {
      if (wetMoisturePct <= targetMoisturePct) {
        dryBushelsNeeded = 0;
      } else if (targetMoisturePct > dryMoisturePct) {
        dryBushelsNeeded = round2((wetBushels * (wetMoisturePct - targetMoisturePct)) / (targetMoisturePct - dryMoisturePct));
        effectiveDryBu = dryBushelsNeeded;
      } else {
        dryBushelsNeeded = null;
        effectiveDryBu = 0;
      }
    }

    const blendedTotalBushelsRaw = wetBushels + effectiveDryBu;
    const blendedMoisturePctRaw = blendedTotalBushelsRaw > 0
      ? (wetBushels * wetMoisturePct + effectiveDryBu * dryMoisturePct) / blendedTotalBushelsRaw
      : 0;

    return {
      wetBushels: round2(wetBushels),
      wetMoisturePct: round2(wetMoisturePct),
      dryBushels: round2(effectiveDryBu),
      dryMoisturePct: round2(dryMoisturePct),
      targetMoisturePct: targetMoisturePct !== null ? round2(targetMoisturePct) : null,
      dryBushelsNeeded,
      blendedTotalBushels: round2(blendedTotalBushelsRaw),
      blendedMoisturePct: round2(blendedMoisturePctRaw),
    };
  }

  /**
   * Evaluate Saskatchewan CGC bin probe safety using dry thresholds and grain temperature.
   */
  function evaluateBinProbeSafety(raw = {}) {
    const crop = String(raw.crop || 'Canola').trim() || 'Canola';
    const moisturePct = Math.max(0, Math.min(45, num(raw.moisturePct, 0)));
    const grainTempC = Math.max(-40, Math.min(60, num(raw.grainTempC, 15)));
    const bushels = nonNeg(raw.bushels, 0);

    const { dryThresholdPct, riskThresholdPct, cropLabel } = resolveCgcDryThreshold(crop);
    const excessPts = moisturePct - dryThresholdPct;

    // Temperature multiplier: >15C cuts safe storage days sharply
    let tempFactor;
    if (grainTempC <= 0) tempFactor = 2.0;
    else if (grainTempC <= 5) tempFactor = 1.6;
    else if (grainTempC <= 10) tempFactor = 1.25;
    else if (grainTempC <= 15) tempFactor = 1.0;
    else if (grainTempC <= 20) tempFactor = 0.45;
    else if (grainTempC <= 25) tempFactor = 0.22;
    else if (grainTempC <= 30) tempFactor = 0.11;
    else tempFactor = 0.05;

    const baseDays = 180;
    const isOilseed = cropLabel === 'Canola' || cropLabel === 'Flax' || cropLabel === 'Mustard';
    const moistureDecayRate = isOilseed ? 0.32 : 0.42;
    const moistureFactor = excessPts > 0 ? Math.pow(moistureDecayRate, excessPts) : 1.0;

    const safeDaysEstimate = Math.max(1, Math.min(365, Math.round(baseDays * tempFactor * moistureFactor)));

    let status = 'safe';
    if (moisturePct > riskThresholdPct || (excessPts > 0.5 && grainTempC >= 20) || safeDaysEstimate <= 14) {
      status = 'spoil_risk';
    } else if (moisturePct > dryThresholdPct || grainTempC > 20 || safeDaysEstimate <= 45) {
      status = 'watch';
    }

    let recommendedAction = '';
    if (status === 'spoil_risk') {
      recommendedAction = `Immediate action: ${cropLabel} at ${round2(moisturePct)}% / ${round2(grainTempC)}°C faces high heating/mould risk. Run aeration or heated drying immediately and monitor core probe daily.`;
    } else if (status === 'watch') {
      recommendedAction = `Active monitoring: Turn on aeration fans to cool grain below 15°C and target ≤${dryThresholdPct}% dry moisture. Re-probe bin core every 3–5 days.`;
    } else {
      recommendedAction = `Safe storage conditions: ${cropLabel} is within CGC dry threshold (≤${dryThresholdPct}%). Maintain temperature below 15°C and check probes bi-weekly.`;
    }

    return {
      crop: cropLabel,
      bushels: round2(bushels),
      moisturePct: round2(moisturePct),
      grainTempC: round2(grainTempC),
      dryThresholdPct,
      status,
      safeDaysEstimate,
      recommendedAction,
    };
  }

  return {
    calculateCgcMoistureShrink,
    calculateWetDryBlend,
    evaluateBinProbeSafety,
  };
});

  // --- END src/economics/harvest/index.js ---
  // --- BEGIN src/economics/brrm/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Business Risk Management (BRM / AgriStability) Engine (/src/economics/brrm/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsBrrm = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, round2 } = V;
  const MAX_PAYOUT_CAP = 3000000;

  /**
   * Calculate AgriStability 5-year Olympic Average Reference Margin,
   * 70% trigger margin, 80% compensation rate, and $3M annual cap.
   */
  function calculateAgriStability(raw = {}) {
    const rawMargins = Array.isArray(raw.historicalMargins)
      ? raw.historicalMargins.map((v) => Number(v)).filter((n) => Number.isFinite(n))
      : [];
    const currentProgramMargin = num(raw.currentProgramMargin, 0);
    const referenceExpenseAdjustment = num(raw.referenceExpenseAdjustment, 0);

    const windowMargins = rawMargins.length > 5 ? rawMargins.slice(-5) : rawMargins.slice();
    let method = 'none';
    let rawOlympicAvg = 0;

    if (windowMargins.length >= 3) {
      const sorted = windowMargins.slice().sort((a, b) => a - b);
      const trimmed = sorted.slice(1, sorted.length - 1);
      rawOlympicAvg = trimmed.reduce((s, v) => s + v, 0) / trimmed.length;
      method = windowMargins.length === 5 ? 'olympic_5yr' : `olympic_${windowMargins.length}yr`;
    } else if (windowMargins.length > 0) {
      rawOlympicAvg = windowMargins.reduce((s, v) => s + v, 0) / windowMargins.length;
      method = `simple_avg_${windowMargins.length}yr`;
    }

    const olympicRefMargin = round2(Math.max(0, rawOlympicAvg + referenceExpenseAdjustment));
    const triggerMargin = round2(0.70 * olympicRefMargin);
    const marginShortfall = round2(Math.max(0, triggerMargin - currentProgramMargin));
    const uncappedPayout = round2(marginShortfall * 0.80);
    const estimatedPayout = Math.min(MAX_PAYOUT_CAP, uncappedPayout);
    const paymentTriggered = estimatedPayout > 0;
    const revenueDropToTrigger = round2(Math.max(0, currentProgramMargin - triggerMargin));

    return {
      historicalMargins: windowMargins.map((v) => round2(v)),
      method,
      referenceExpenseAdjustment: round2(referenceExpenseAdjustment),
      rawOlympicRefMargin: round2(rawOlympicAvg),
      olympicRefMargin,
      currentProgramMargin: round2(currentProgramMargin),
      triggerMargin,
      marginShortfall,
      payoutRatePct: 80,
      payoutCap: MAX_PAYOUT_CAP,
      capped: uncappedPayout > MAX_PAYOUT_CAP,
      estimatedPayout,
      paymentTriggered,
      revenueDropToTrigger,
    };
  }

  return {
    calculateAgriStability,
  };
});

  // --- END src/economics/brrm/index.js ---
  // --- BEGIN src/economics/land/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Farmland Buy vs Rent & DSCR Stress Test Engine (/src/economics/land/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsLand = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  function calcAnnualDebtPayment(principal, annualRatePct, years) {
    if (principal <= 0 || years <= 0) return 0;
    const r = Math.max(0, annualRatePct) / 100;
    if (r === 0) return principal / years;
    return (principal * r) / (1 - Math.pow(1 + r, -years));
  }

  /**
   * Calculate farmland purchase vs cash rent economics, DSCR, and renewal rate stress covenant.
   */
  function calculateFarmlandBuyVsRent(raw = {}) {
    const acres = Math.max(0.01, nonNeg(raw.acres, 160));
    const pricePerAcre = nonNeg(raw.pricePerAcre, 3200);
    const downPaymentPct = Math.min(100, Math.max(0, num(raw.downPaymentPct, 20)));
    const mortgageRatePct = nonNeg(raw.mortgageRatePct, 5.25);
    const amortYears = Math.max(1, num(raw.amortYears, 25));
    const cashRentPerAcre = nonNeg(raw.cashRentPerAcre, 85);
    const propertyTaxPerAcre = nonNeg(raw.propertyTaxPerAcre, 12);
    const netOperatingIncomePerAcre = num(raw.netOperatingIncomePerAcre, 135);
    const renewalRateShockPct = num(raw.renewalRateShockPct, 2.0);
    const expectedLandAppreciationPct = num(raw.expectedLandAppreciationPct, 3.0);

    const totalPurchasePrice = round2(acres * pricePerAcre);
    const downPayment = round2(totalPurchasePrice * (downPaymentPct / 100));
    const loanPrincipal = round2(Math.max(0, totalPurchasePrice - downPayment));

    const annualDebtServiceRaw = calcAnnualDebtPayment(loanPrincipal, mortgageRatePct, amortYears);
    const annualDebtService = round2(annualDebtServiceRaw);
    const annualDebtServicePerAcre = round2(annualDebtServiceRaw / acres);
    const totalAnnualOwnershipCostPerAcre = round2(annualDebtServicePerAcre + propertyTaxPerAcre);
    const annualCashDiffVsRentPerAcre = round2(totalAnnualOwnershipCostPerAcre - cashRentPerAcre);

    const totalNoi = netOperatingIncomePerAcre * acres;
    const baseDscr = annualDebtServiceRaw > 0 ? round2(totalNoi / annualDebtServiceRaw) : null;

    const stressedRatePct = round2(Math.max(0, mortgageRatePct + renewalRateShockPct));
    const stressedAnnualDebtServiceRaw = calcAnnualDebtPayment(loanPrincipal, stressedRatePct, amortYears);
    const stressedAnnualDebtService = round2(stressedAnnualDebtServiceRaw);
    const stressedAnnualDebtServicePerAcre = round2(stressedAnnualDebtServiceRaw / acres);
    const stressedDscr = stressedAnnualDebtServiceRaw > 0 ? round2(totalNoi / stressedAnnualDebtServiceRaw) : null;

    const passesBaseCovenant = baseDscr === null ? true : baseDscr >= 1.25;
    const passesStressCovenant = stressedDscr === null ? true : stressedDscr >= 1.25;

    const impliedAppreciationBreakevenPct = pricePerAcre > 0
      ? round2((annualCashDiffVsRentPerAcre / pricePerAcre) * 100)
      : 0;

    return {
      acres: round2(acres),
      pricePerAcre: round2(pricePerAcre),
      downPaymentPct: round2(downPaymentPct),
      mortgageRatePct: round2(mortgageRatePct),
      amortYears: round2(amortYears),
      cashRentPerAcre: round2(cashRentPerAcre),
      propertyTaxPerAcre: round2(propertyTaxPerAcre),
      netOperatingIncomePerAcre: round2(netOperatingIncomePerAcre),
      renewalRateShockPct: round2(renewalRateShockPct),
      expectedLandAppreciationPct: round2(expectedLandAppreciationPct),
      totalPurchasePrice,
      downPayment,
      loanPrincipal,
      annualDebtService,
      annualDebtServicePerAcre,
      totalAnnualOwnershipCostPerAcre,
      annualCashDiffVsRentPerAcre,
      baseDscr,
      stressedRatePct,
      stressedAnnualDebtService,
      stressedAnnualDebtServicePerAcre,
      stressedDscr,
      passesBaseCovenant,
      passesStressCovenant,
      impliedAppreciationBreakevenPct,
    };
  }

  return {
    calculateFarmlandBuyVsRent,
  };
});

  // --- END src/economics/land/index.js ---
  // --- BEGIN src/economics/tax/index.js ---
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Cash-Basis Farm Tax Planner Engine (/src/economics/tax/index.js).
// Supports 2026/2027 Saskatchewan Sole Proprietorship & Corporate SBD tax bracket estimation.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsTax = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { nonNeg, round2 } = V;

  const FED_BRACKETS = [
    { limit: 57375, rate: 0.15 },
    { limit: 114750, rate: 0.205 },
    { limit: 177882, rate: 0.26 },
    { limit: 253414, rate: 0.29 },
    { limit: Infinity, rate: 0.33 },
  ];

  const SK_BRACKETS = [
    { limit: 53463, rate: 0.105 },
    { limit: 152750, rate: 0.125 },
    { limit: Infinity, rate: 0.145 },
  ];

  const BPA_CREDIT_BASE = 16000;

  function calcProgressiveTax(income, brackets) {
    let remaining = Math.max(0, income);
    let prevLimit = 0;
    let tax = 0;
    for (const b of brackets) {
      if (remaining <= 0) break;
      const bandWidth = b.limit - prevLimit;
      const taxableInBand = Math.min(remaining, bandWidth);
      tax += taxableInBand * b.rate;
      remaining -= taxableInBand;
      prevLimit = b.limit;
    }
    return tax;
  }

  function getMarginalRate(income, brackets) {
    const val = Math.max(0, income);
    for (const b of brackets) {
      if (val <= b.limit) return b.rate;
    }
    return brackets[brackets.length - 1].rate;
  }

  function calcSolePropTax(income) {
    if (income <= 0) {
      return { tax: 0, marginalRatePct: 0 };
    }
    const fedTax = Math.max(0, calcProgressiveTax(income, FED_BRACKETS) - BPA_CREDIT_BASE * 0.15);
    const skTax = Math.max(0, calcProgressiveTax(income, SK_BRACKETS) - BPA_CREDIT_BASE * 0.105);
    const marginalRatePct = round2((getMarginalRate(income, FED_BRACKETS) + getMarginalRate(income, SK_BRACKETS)) * 100);
    return { tax: round2(fedTax + skTax), marginalRatePct };
  }

  function calcCorpTax(income, sbdLimit) {
    const val = Math.max(0, income);
    if (val <= 0) {
      return { tax: 0, marginalRatePct: 0 };
    }
    const limit = Math.max(0, sbdLimit);
    const phaseOutTop = limit + 100000;
    let tax = 0;
    let marginalRate = 0.10;

    if (val <= limit) {
      tax = val * 0.10;
      marginalRate = 0.10;
    } else if (val <= phaseOutTop) {
      tax = limit * 0.10 + (val - limit) * 0.16;
      marginalRate = 0.16;
    } else {
      tax = limit * 0.10 + (phaseOutTop - limit) * 0.16 + (val - phaseOutTop) * 0.27;
      marginalRate = 0.27;
    }
    return { tax: round2(tax), marginalRatePct: round2(marginalRate * 100) };
  }

  /**
   * Calculate cash-basis farm tax plan comparing baseline vs smoothed taxable income
   * for Saskatchewan sole proprietorships and farming corporations.
   */
  function calculateCashBasisTaxPlan(raw = {}) {
    const entityType = String(raw.entityType || 'sole_prop').toLowerCase() === 'corp' ? 'corp' : 'sole_prop';
    const projectedNetFarmIncome = nonNeg(raw.projectedNetFarmIncome, 240000);
    const deferredGrainTickets = nonNeg(raw.deferredGrainTickets, 40000);
    const priorYearDeferredTickets = nonNeg(raw.priorYearDeferredTickets, 0);
    const inputPrepayAmount = nonNeg(raw.inputPrepayAmount, 35000);
    const optionalInventoryAdjustment = nonNeg(raw.optionalInventoryAdjustment, 0);
    const mandatoryInventoryAdjustment = nonNeg(raw.mandatoryInventoryAdjustment, 0);
    const rrspContribution = nonNeg(raw.rrspContribution, 0);
    const corpSmallBusinessLimit = nonNeg(raw.corpSmallBusinessLimit, 500000);

    // Optional Inventory Adjustment (ITA s. 28(1)(b)) is a current-year income inclusion that reverses as a deduction next year;
    // Mandatory Inventory Adjustment (ITA s. 28(1)(c)) restricts farm losses while holding purchased inventory.
    const baselineTaxableIncome = round2(Math.max(0, projectedNetFarmIncome + priorYearDeferredTickets + mandatoryInventoryAdjustment));
    const effectiveRrsp = entityType === 'corp' ? 0 : rrspContribution;
    const totalDeductions = deferredGrainTickets + inputPrepayAmount + effectiveRrsp;
    const adjustedTaxableIncome = round2(Math.max(0, baselineTaxableIncome - totalDeductions + optionalInventoryAdjustment));

    const baseRes = entityType === 'corp'
      ? calcCorpTax(baselineTaxableIncome, corpSmallBusinessLimit)
      : calcSolePropTax(baselineTaxableIncome);
    const adjRes = entityType === 'corp'
      ? calcCorpTax(adjustedTaxableIncome, corpSmallBusinessLimit)
      : calcSolePropTax(adjustedTaxableIncome);

    const baselineTax = baseRes.tax;
    const adjustedTax = adjRes.tax;
    const estimatedTaxDeferredOrSaved = round2(Math.max(0, baselineTax - adjustedTax));
    const baselineMarginalRatePct = baseRes.marginalRatePct;
    const adjustedMarginalRatePct = adjRes.marginalRatePct;
    const effectiveRateBeforePct = baselineTaxableIncome > 0 ? round2((baselineTax / baselineTaxableIncome) * 100) : 0;
    const effectiveRateAfterPct = adjustedTaxableIncome > 0 ? round2((adjustedTax / adjustedTaxableIncome) * 100) : 0;
    const sbdHeadroomRemaining = entityType === 'corp'
      ? round2(Math.max(0, corpSmallBusinessLimit - adjustedTaxableIncome))
      : null;

    const reversalAmount = round2(deferredGrainTickets + inputPrepayAmount);
    const oiaReversalDeduction = round2(optionalInventoryAdjustment);
    let nextYearTaxReversalNote;
    if (reversalAmount > 0 && oiaReversalDeduction > 0) {
      nextYearTaxReversalNote = `Note: $${reversalAmount.toLocaleString('en-CA', { minimumFractionDigits: 2 })} in cash-basis timing deferrals (grain tickets and/or input prepays) will reverse into next year's taxable farm income; $${oiaReversalDeduction.toLocaleString('en-CA', { minimumFractionDigits: 2 })} optional inventory adjustment (ITA s. 28(1)(b)) will reverse as a deduction next year.`;
    } else if (reversalAmount > 0) {
      nextYearTaxReversalNote = `Note: $${reversalAmount.toLocaleString('en-CA', { minimumFractionDigits: 2 })} in cash-basis timing deferrals (grain tickets and/or input prepays) will reverse into next year's taxable farm income.`;
    } else if (oiaReversalDeduction > 0) {
      nextYearTaxReversalNote = `Note: $${oiaReversalDeduction.toLocaleString('en-CA', { minimumFractionDigits: 2 })} optional inventory adjustment (ITA s. 28(1)(b)) added to current-year income will reverse as a deduction next year.`;
    } else {
      nextYearTaxReversalNote = 'No timing deferrals scheduled to reverse into next year.';
    }

    const strategiesSummary = [];
    if (deferredGrainTickets > 0) {
      strategiesSummary.push(`Deferred grain tickets: $${round2(deferredGrainTickets).toLocaleString('en-CA')} shifted to next tax year.`);
    }
    if (inputPrepayAmount > 0) {
      strategiesSummary.push(`Input prepayment: $${round2(inputPrepayAmount).toLocaleString('en-CA')} deducted in current year (ensure CRA qualifying supply agreement under ITA s. 18(9) — general-stock deposits may be disallowed).`);
    }
    if (optionalInventoryAdjustment > 0) {
      strategiesSummary.push(`Optional inventory adjustment (ITA s. 28(1)(b) income inclusion): +$${round2(optionalInventoryAdjustment).toLocaleString('en-CA')} added to current-year taxable income and reverses as a deduction next year (note: ITA s. 28(1)(c) mandatory inventory adjustment farm loss restriction cap applies if farm shows a cash loss while holding inventory).`);
    }
    if (rrspContribution > 0) {
      if (entityType === 'corp') {
        strategiesSummary.push(`RRSP contribution ($${round2(rrspContribution).toLocaleString('en-CA')}) not applied: personal RRSP contributions are not deductible by a corporation.`);
      } else {
        strategiesSummary.push(`RRSP contribution: $${round2(rrspContribution).toLocaleString('en-CA')} permanent tax-bracket reduction (sole prop / personal).`);
      }
    }
    if (entityType === 'corp') {
      strategiesSummary.push(`Corporate SBD headroom remaining: $${sbdHeadroomRemaining.toLocaleString('en-CA')} before crossing the $${round2(corpSmallBusinessLimit).toLocaleString('en-CA')} threshold.`);
    }

    return {
      entityType,
      baselineTaxableIncome,
      adjustedTaxableIncome,
      baselineTax,
      adjustedTax,
      estimatedTaxDeferredOrSaved,
      baselineMarginalRatePct,
      adjustedMarginalRatePct,
      effectiveRateBeforePct,
      effectiveRateAfterPct,
      sbdHeadroomRemaining,
      nextYearTaxReversalNote,
      strategiesSummary,
      disclaimer:
        'Educational estimate only — NOT tax advice. Uses illustrative 2026/2027 Federal & Saskatchewan cash-basis tax brackets and simplified basic personal amount credits. Verify eligibility for deferred cash purchase tickets, input prepayments (ITA s. 18(9)), optional inventory adjustment inclusions (ITA s. 28(1)(b)), mandatory inventory adjustment farm loss restriction caps (ITA s. 28(1)(c)), and corporate SBD rules with a qualified CPA before filing with CRA.',
    };
  }

  return {
    calculateCashBasisTaxPlan,
  };
});

  // --- END src/economics/tax/index.js ---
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
      require('./livestock/index.js'),
      require('./cashflow/index.js'),
      require('./sensitivity/index.js'),
      require('./grain-marketing/index.js'),
      require('./harvest/index.js'),
      require('./brrm/index.js'),
      require('./land/index.js'),
      require('./tax/index.js')
    );
  } else {
    root.BalerEconomics = factory(
      root.BalerEconomicsValidation,
      root.BalerEconomicsCropProfitability,
      root.BalerEconomicsFertilizer,
      root.BalerEconomicsCropRotation,
      root.BalerEconomicsMachinery,
      root.BalerEconomicsLivestock,
      root.BalerEconomicsCashFlow,
      root.BalerEconomicsSensitivity,
      root.BalerEconomicsGrainMarketing,
      root.BalerEconomicsHarvest,
      root.BalerEconomicsBrrm,
      root.BalerEconomicsLand,
      root.BalerEconomicsTax
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V, Crop, Fert, Rot, Mach, Live, Cf, Sens, Gm, Harv, Brrm, Land, Tax) {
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

  const SEEDING_CROP_DEFAULTS = {
    'Canola': { crop: 'Canola', targetPlantsSqFt: 6.5, tkwG: 5.5, germPct: 92, mortPct: 35, lbPerBu: 50, bagLb: 50, targetRange: '5–8 plants/ft²', defaultSeedPricePerLb: 14.5 },
    'CWRS Spring Wheat': { crop: 'CWRS Spring Wheat', targetPlantsSqFt: 26, tkwG: 36, germPct: 94, mortPct: 12, lbPerBu: 60, bagLb: 50, targetRange: '24–28 plants/ft²', defaultSeedPricePerLb: 0.28 },
    'CWAD Durum': { crop: 'CWAD Durum', targetPlantsSqFt: 24, tkwG: 42, germPct: 92, mortPct: 15, lbPerBu: 60, bagLb: 50, targetRange: '22–26 plants/ft²', defaultSeedPricePerLb: 0.34 },
    'Yellow Peas': { crop: 'Yellow Peas', targetPlantsSqFt: 8, tkwG: 230, germPct: 90, mortPct: 12, lbPerBu: 60, bagLb: 50, targetRange: '7–9 plants/ft²', defaultSeedPricePerLb: 0.32 },
    'Lentils': { crop: 'Lentils', targetPlantsSqFt: 12, tkwG: 40, germPct: 90, mortPct: 15, lbPerBu: 60, bagLb: 50, targetRange: '11–13 plants/ft²', defaultSeedPricePerLb: 0.65 },
    'Feed Barley': { crop: 'Feed Barley', targetPlantsSqFt: 23, tkwG: 42, germPct: 93, mortPct: 12, lbPerBu: 48, bagLb: 50, targetRange: '22–25 plants/ft²', defaultSeedPricePerLb: 0.24 },
    'Milling Oats': { crop: 'Milling Oats', targetPlantsSqFt: 25, tkwG: 34, germPct: 92, mortPct: 12, lbPerBu: 34, bagLb: 50, targetRange: '22–28 plants/ft²', defaultSeedPricePerLb: 0.22 },
    'Flaxseed': { crop: 'Flaxseed', targetPlantsSqFt: 32, tkwG: 6.0, germPct: 90, mortPct: 25, lbPerBu: 56, bagLb: 50, targetRange: '30–40 plants/ft²', defaultSeedPricePerLb: 0.60 },
    'Potatoes (Seed)': { crop: 'Potatoes (Seed)', targetPlantsSqFt: 0.45, tkwG: 57000, germPct: 95, mortPct: 5, lbPerBu: 100, bagLb: 100, targetRange: '18–24 cwt/ac (cut seed)', defaultSeedPricePerLb: 0.22 },
    'Soybeans': { crop: 'Soybeans', targetPlantsSqFt: 4.5, tkwG: 175, germPct: 90, mortPct: 12, lbPerBu: 60, bagLb: 50, targetRange: '180k–210k seeds/ac', defaultSeedPricePerLb: 0.95 },
    'Corn (Grain/Silage)': { crop: 'Corn (Grain/Silage)', targetPlantsSqFt: 0.75, tkwG: 290, germPct: 95, mortPct: 6, lbPerBu: 56, bagLb: 50, targetRange: '30k–34k plants/ac', defaultSeedPricePerLb: 5.5 },
    'Sunflowers': { crop: 'Sunflowers', targetPlantsSqFt: 0.5, tkwG: 65, germPct: 92, mortPct: 10, lbPerBu: 30, bagLb: 50, targetRange: '20k–24k plants/ac', defaultSeedPricePerLb: 11.0 },
    'Perennial Forages': { crop: 'Perennial Forages', targetPlantsSqFt: 25, tkwG: 2.2, germPct: 88, mortPct: 30, lbPerBu: 60, bagLb: 50, targetRange: '8–12 lb/ac blend', defaultSeedPricePerLb: 5.2 },
    'Industrial Hemp': { crop: 'Industrial Hemp', targetPlantsSqFt: 12, tkwG: 17, germPct: 88, mortPct: 20, lbPerBu: 44, bagLb: 50, targetRange: '10–14 plants/ft²', defaultSeedPricePerLb: 2.4 },
  };

  function resolveSeedingPreset(name) {
    const low = String(name || '').toLowerCase();
    if (SEEDING_CROP_DEFAULTS[name]) return SEEDING_CROP_DEFAULTS[name];
    if (low.includes('potato')) return SEEDING_CROP_DEFAULTS['Potatoes (Seed)'];
    if (low.includes('soy')) return SEEDING_CROP_DEFAULTS['Soybeans'];
    if (low.includes('corn')) return SEEDING_CROP_DEFAULTS['Corn (Grain/Silage)'];
    if (low.includes('sunflower')) return SEEDING_CROP_DEFAULTS['Sunflowers'];
    if (low.includes('forage') || low.includes('alfalfa') || low.includes('brome') || low.includes('sainfoin') || low.includes('milkvetch') || low.includes('wheatgrass')) return SEEDING_CROP_DEFAULTS['Perennial Forages'];
    if (low.includes('hemp')) return SEEDING_CROP_DEFAULTS['Industrial Hemp'];
    if (low.includes('canola') || low.includes('mustard') || low.includes('camelina')) return SEEDING_CROP_DEFAULTS['Canola'];
    if (low.includes('durum')) return SEEDING_CROP_DEFAULTS['CWAD Durum'];
    if (low.includes('wheat') || low.includes('cwrs') || low.includes('rye') || low.includes('triticale')) return SEEDING_CROP_DEFAULTS['CWRS Spring Wheat'];
    if (low.includes('pea') || low.includes('faba') || low.includes('bean')) return SEEDING_CROP_DEFAULTS['Yellow Peas'];
    if (low.includes('lentil') || low.includes('chickpea')) return SEEDING_CROP_DEFAULTS['Lentils'];
    if (low.includes('barley')) return SEEDING_CROP_DEFAULTS['Feed Barley'];
    if (low.includes('oat')) return SEEDING_CROP_DEFAULTS['Milling Oats'];
    if (low.includes('flax') || low.includes('buckwheat') || low.includes('coriander')) return SEEDING_CROP_DEFAULTS['Flaxseed'];
    return SEEDING_CROP_DEFAULTS['Canola'];
  }

  function calculateSeedingRate(raw = {}) {
    const preset = resolveSeedingPreset(raw.crop || 'Canola');
    const acres = Math.max(0, V.num(raw.acres, 640));
    const targetPlantsSqFt = Math.max(0.1, V.num(raw.targetPlantsSqFt, preset.targetPlantsSqFt));
    const tkwG = Math.max(0.5, V.num(raw.tkwG, preset.tkwG));
    const germPct = Math.max(10, Math.min(100, V.num(raw.germPct, preset.germPct)));
    const mortPct = Math.max(0, Math.min(80, V.num(raw.mortPct, preset.mortPct)));
    const lbPerBu = Math.max(0, V.num(raw.lbPerBu, preset.lbPerBu));
    const seedPricePerLb = Math.max(0, V.num(raw.seedPricePerLb, preset.defaultSeedPricePerLb));

    const survFrac = Math.max(0.05, (germPct / 100) * (1 - mortPct / 100));
    const rateLbAc = (targetPlantsSqFt * tkwG * 9.603336) / (survFrac * 100);
    const rateKgHa = rateLbAc * 1.12085;
    const rateBuAc = lbPerBu > 0 ? rateLbAc / lbPerBu : null;
    const totalLb = rateLbAc * acres;
    const totalBu = rateBuAc != null ? rateBuAc * acres : null;
    const totalTonnes = totalLb / 2204.62;
    const bags50Lb = totalLb > 0 ? Math.ceil(totalLb / 50) : 0;
    const totes2000Lb = Number((totalLb / 2000).toFixed(2));
    const seedCostPerAc = rateLbAc * seedPricePerLb;
    const totalSeedCost = seedCostPerAc * acres;

    return {
      crop: raw.crop || preset.crop,
      targetRange: preset.targetRange,
      acres: V.round2(acres),
      targetPlantsSqFt: V.round2(targetPlantsSqFt),
      tkwG: V.round2(tkwG),
      germPct: V.round2(germPct),
      mortPct: V.round2(mortPct),
      effectiveSurvivalPct: V.round2(survFrac * 100),
      rateLbAc: V.round2(rateLbAc),
      rateKgHa: V.round2(rateKgHa),
      rateBuAc: rateBuAc != null ? V.round2(rateBuAc) : null,
      totalLb: V.round2(totalLb),
      totalBu: totalBu != null ? V.round2(totalBu) : null,
      totalTonnes: V.round2(totalTonnes),
      bags50Lb,
      totes2000Lb,
      seedPricePerLb: Number(seedPricePerLb.toFixed(3)),
      seedCostPerAc: V.round2(seedCostPerAc),
      totalSeedCost: V.round2(totalSeedCost),
    };
  }

  function classifyRotationFamily(cropName) {
    const low = String(cropName || '').toLowerCase();
    if (/canola|mustard|rapeseed/.test(low)) return 'brassica';
    if (/\bpea\b|peas|lentil|chickpea|faba/.test(low)) return 'pulse';
    if (/durum|wheat|cwrs|cwad|cwrw/.test(low)) return 'wheat';
    if (/flax/.test(low)) return 'flax';
    if (/barley|oat|rye|triticale|canary/.test(low)) return 'cereal';
    if (/soy/.test(low)) return 'soy';
    if (/hay|alfalfa|pasture|forage|grass/.test(low)) return 'forage';
    return 'other';
  }

  function minGapInSequence(seqFamilies, targetFam) {
    const idxs = [];
    for (let i = 0; i < seqFamilies.length; i += 1) {
      if (seqFamilies[i] === targetFam) idxs.push(i);
    }
    if (idxs.length <= 1) return idxs.length === 1 ? seqFamilies.length : 99;
    let minGap = seqFamilies.length;
    for (let i = 0; i < idxs.length; i += 1) {
      const a = idxs[i];
      const b = idxs[(i + 1) % idxs.length];
      const gap = b > a ? (b - a) : (seqFamilies.length - a + b);
      if (gap < minGap) minGap = gap;
    }
    return minGap;
  }

  function auditRotationDiseaseBreaks(plots = [], archiveYears = [], soilZone = 'dark_brown') {
    const cropPlots = (Array.isArray(plots) ? plots : []).filter(
      (p) => p && p.landType !== 'pasture' && p.landType !== 'hay' && Number(p.acres) > 0
    );
    const totalAc = cropPlots.reduce((s, p) => s + (Number(p.acres) || 0), 0) || 0;
    const zLow = String(soilZone || '').toLowerCase();
    const isWetZone = zLow === 'black' || zLow === 'gray' || zLow === 'grey';

    let canolaAc = 0;
    let pulseAc = 0;
    let cerealAc = 0;
    const plotFindings = [];
    let highCount = 0;
    let watchCount = 0;

    cropPlots.forEach((p, idx) => {
      const ac = Number(p.acres) || 0;
      const curFam = classifyRotationFamily(p.crop);
      if (curFam === 'brassica') canolaAc += ac;
      if (curFam === 'pulse' || curFam === 'soy') pulseAc += ac;
      if (curFam === 'wheat' || curFam === 'cereal') cerealAc += ac;

      const rawSeq = Array.isArray(p.rotation) && p.rotation.filter(Boolean).length
        ? p.rotation.filter(Boolean).map((x) => String(x).trim())
        : String(p.cropRotation || p.crop || '')
            .split(/\s*(?:->|→|,|\/)\s*/)
            .map((x) => x.trim())
            .filter(Boolean);
      const seq = rawSeq.length ? rawSeq : [String(p.crop || 'Crop')];
      const fams = seq.map(classifyRotationFamily);

      const flags = [];
      let status = 'ok';
      const raise = (lvl, msg) => {
        flags.push({ level: lvl, message: msg });
        if (lvl === 'high') status = 'high';
        else if (lvl === 'watch' && status !== 'high') status = 'watch';
      };

      const brCount = fams.filter((f) => f === 'brassica').length;
      if (brCount > 0 && fams.length >= 2) {
        const gap = minGapInSequence(fams, 'brassica');
        if (gap === 1) raise('high', 'Back-to-back Canola/Mustard — severe clubroot & blackleg risk (use ≥1-in-3 break)');
        else if (gap === 2) raise('watch', '1-in-2 Canola rotation — tight clubroot/blackleg interval (SK recommends 1-in-3 or 1-in-4)');
      }
      const plCount = fams.filter((f) => f === 'pulse').length;
      if (plCount > 0 && fams.length >= 2) {
        const gap = minGapInSequence(fams, 'pulse');
        if (gap <= 3) raise('high', `Pea/Lentil repeated every ${gap} yr — high Aphanomyces root rot risk (target ≥1-in-6)`);
        else if (gap <= 5) raise('watch', `1-in-${gap} Pulse rotation — monitor for Aphanomyces (SK recommends ≥1-in-6)`);
      }
      const whCount = fams.filter((f) => f === 'wheat').length;
      if (whCount > 1 && fams.length >= 2 && minGapInSequence(fams, 'wheat') === 1) {
        raise('watch', 'Back-to-back Wheat/Durum — elevated FHB & leaf spot residue carryover');
      }
      const fxCount = fams.filter((f) => f === 'flax').length;
      if (fxCount > 0 && fams.length >= 2 && minGapInSequence(fams, 'flax') < 3) {
        raise('watch', 'Tight Flax rotation — pasmo & Fusarium wilt risk (target ≥1-in-3)');
      }

      if (status === 'high') highCount += 1;
      else if (status === 'watch') watchCount += 1;

      plotFindings.push({
        id: p.id || `plot_${idx + 1}`,
        plotName: p.plotName || `Plot ${idx + 1}`,
        crop: p.crop || seq[0],
        acres: ac,
        sequence: seq,
        status,
        flags: flags.length ? flags : [{ level: 'ok', message: 'Healthy disease-break interval logged' }],
      });
    });

    const canolaSharePct = totalAc > 0 ? V.round2((canolaAc / totalAc) * 100) : 0;
    const pulseSharePct = totalAc > 0 ? V.round2((pulseAc / totalAc) * 100) : 0;
    const cerealSharePct = totalAc > 0 ? V.round2((cerealAc / totalAc) * 100) : 0;

    const warnings = [];
    if (canolaSharePct > 40) {
      warnings.push(`Canola/Mustard is ${canolaSharePct}% of active crop acres (>40% tightens clubroot/blackleg rotation).`);
      highCount += 1;
    } else if (canolaSharePct > 33.4) {
      warnings.push(`Canola/Mustard is ${canolaSharePct}% of active crop acres (above 1-in-3 benchmark).`);
      watchCount += 1;
    }
    if (isWetZone && pulseSharePct > 30) {
      warnings.push(`Pulses are ${pulseSharePct}% of acres in a Black/Gray soil zone (higher Aphanomyces risk).`);
      watchCount += 1;
    }

    const archiveTimeline = (Array.isArray(archiveYears) ? archiveYears : [])
      .filter((e) => e && !e.deletedAt && e.cropYear)
      .sort((a, b) => Number(b.cropYear) - Number(a.cropYear))
      .slice(0, 6)
      .map((e) => {
        const yTotal = Number(e.totalAcres) || (e.crops || []).reduce((s, c) => s + (Number(c.acres) || 0), 0) || 1;
        let yBr = 0;
        let yPl = 0;
        let yCer = 0;
        (e.crops || []).forEach((c) => {
          const fam = classifyRotationFamily(c.crop);
          const cac = Number(c.acres) || 0;
          if (fam === 'brassica') yBr += cac;
          else if (fam === 'pulse' || fam === 'soy') yPl += cac;
          else if (fam === 'wheat' || fam === 'cereal') yCer += cac;
        });
        return {
          cropYear: Number(e.cropYear),
          totalAcres: Math.round(yTotal),
          canolaSharePct: V.round2((yBr / yTotal) * 100),
          pulseSharePct: V.round2((yPl / yTotal) * 100),
          cerealSharePct: V.round2((yCer / yTotal) * 100),
          cropNames: (e.crops || []).map((c) => c.crop).filter(Boolean).slice(0, 5),
        };
      });

    const overallStatus = highCount > 0 ? 'high' : (watchCount > 0 ? 'watch' : 'ok');
    const score = Math.max(25, Math.min(100, 100 - highCount * 22 - watchCount * 10));

    return {
      overallStatus,
      score,
      plotFindings,
      farmSummary: {
        totalAcres: Math.round(totalAc),
        canolaSharePct,
        pulseSharePct,
        cerealSharePct,
        warnings,
      },
      archiveTimeline,
    };
  }

  return {
    ...V,
    ...Crop,
    ...Fert,
    ...Rot,
    ...Mach,
    ...Live,
    ...Cf,
    ...Sens,
    ...Gm,
    ...Harv,
    ...Brrm,
    ...Land,
    ...Tax,
    calculateGddSeries,
    SEEDING_CROP_DEFAULTS,
    calculateSeedingRate,
    auditRotationDiseaseBreaks,
  };
});

  // --- END src/economics/index.js ---
})(typeof globalThis !== 'undefined' ? globalThis : this);
