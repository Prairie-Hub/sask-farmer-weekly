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
