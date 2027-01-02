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
