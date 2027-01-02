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
