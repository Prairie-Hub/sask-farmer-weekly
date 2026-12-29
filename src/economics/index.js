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
      require('./sensitivity/index.js')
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
      root.BalerEconomicsSensitivity
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V, Crop, Fert, Rot, Mach, Live, Cf, Sens) {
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
    ...Live,
    ...Cf,
    ...Sens,
    calculateGddSeries,
  };
});
