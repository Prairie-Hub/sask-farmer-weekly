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
