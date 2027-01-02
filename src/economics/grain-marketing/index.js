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
