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
