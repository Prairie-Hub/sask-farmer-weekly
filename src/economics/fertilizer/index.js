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
