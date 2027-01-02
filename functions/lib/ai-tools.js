// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// Native Function-Calling Agent Loop + Dual-Mode Cloudflare D1/R2 Adapter.
// UMD/IIFE compatible with both Node unit tests and Cloudflare Pages _worker.js bundling.

(function (root) {
  'use strict';

  const MAX_TOOLS_PER_PLAN = 3;
  const DEFAULT_BOC_FX = 1.4394;
  const SHORT_TON_TO_METRIC_TONNE = 1.10231;

  const SK_BENCHMARKS = [
    { key: 'urea', re: /\b(urea|46-0-0)\b/i, name: 'Granular Urea (46-0-0)', usdSt: 634, cadFallback: 1006, unit: 'CAD/tonne', isFert: true },
    { key: 'nh3', re: /\b(nh3|anhydrous|82-0-0)\b/i, name: 'Anhydrous Ammonia / NH3 (82-0-0)', usdSt: 1003, cadFallback: 1591, unit: 'CAD/tonne', isFert: true },
    { key: 'map', re: /\b(map|11-52-0)\b/i, name: 'MAP Phosphate (11-52-0)', usdSt: 1003, cadFallback: 1591, unit: 'CAD/tonne', isFert: true },
    { key: 'dap', re: /\b(dap|18-46-0)\b/i, name: 'DAP Phosphate (18-46-0)', usdSt: 937, cadFallback: 1487, unit: 'CAD/tonne', isFert: true },
    { key: 'potash', re: /\b(potash|mop|0-0-60)\b/i, name: 'Potash / MOP (0-0-60)', usdSt: 507, cadFallback: 804, unit: 'CAD/tonne', isFert: true },
    { key: 'uan', re: /\b(uan|28-0-0)\b/i, name: 'UAN 28% Liquid (28-0-0)', usdSt: 429, cadFallback: 681, unit: 'CAD/tonne', isFert: true },
    { key: 'diesel', re: /\b(diesel|marked|dyed|fuel)\b/i, name: 'Farm Diesel — Marked Est. (SK)', cadFallback: 1.72, unit: 'CAD/litre', isFert: false },
    { key: 'twine', re: /\b(twine|baler\s*twine)\b/i, name: 'Poly Baler Twine (20,000 ft)', cadFallback: 58.0, unit: 'CAD/bale', isFert: false },
  ];

  const TOOL_DEFINITIONS = [
    {
      name: 'run_breakeven',
      kind: 'read',
      description: 'Deterministic crop break-even price & yield calculation using BalerEconomics.calculateCropBreakEven.',
      parameters: ['crop', 'expectedYield', 'variableCostPerAcre', 'fixedCostPerAcre', 'landRentPerAcre', 'targetPrice'],
    },
    {
      name: 'run_seeding_rate',
      kind: 'read',
      description: 'Deterministic seeding rate (lb/ac & bags/ac) using BalerEconomics.calculateSeedingRate.',
      parameters: ['crop', 'targetPlantsSqFt', 'tkwGrams', 'germinationPct', 'mortalityPct', 'acres'],
    },
    {
      name: 'run_grain_contracts',
      kind: 'read',
      description: 'Deterministic grain contract book & unpriced bin exposure via BalerEconomics.calculateGrainContractBook.',
      parameters: ['contracts', 'totalBushels', 'spotPrice'],
    },
    {
      name: 'run_agristability',
      kind: 'read',
      description: 'Deterministic AgriStability 70% reference margin trigger via BalerEconomics.calculateAgriStability.',
      parameters: ['historicalMargins', 'currentMargin'],
    },
    {
      name: 'run_farmland_dscr',
      kind: 'read',
      description: 'Deterministic farmland buy-vs-rent & debt-service coverage via BalerEconomics.calculateFarmlandBuyVsRent.',
      parameters: ['purchasePricePerAcre', 'downPaymentPct', 'interestRatePct', 'amortYears', 'cashRentPerAcre', 'acres'],
    },
    {
      name: 'run_feedlot_closeout',
      kind: 'read',
      description: 'Deterministic feedlot closeout & cost of gain via BalerEconomics.calculateFeedlotCloseout.',
      parameters: ['headCount', 'purchaseWeightLb', 'purchasePricePerLb', 'targetWeightLb', 'adgLbDay', 'rationCostPerDay'],
    },
    {
      name: 'run_cash_basis_tax',
      kind: 'read',
      description: 'Indicative cash-basis deferred grain ticket / income-smoothing estimate (informational only; verify with CPA).',
      parameters: ['deferredAmountCad', 'marginalTaxRatePct'],
    },
    {
      name: 'run_cgc_shrink',
      kind: 'read',
      description: 'Deterministic CGC moisture shrink & drying weight loss via BalerEconomics.calculateCgcMoistureShrink.',
      parameters: ['crop', 'grossWeight', 'actualMoisturePct', 'targetMoisturePct'],
    },
    {
      name: 'check_herbicide_carryover',
      kind: 'read',
      description: 'Check soil pH / organic matter / dry-season herbicide carryover flags without fabricating PMRA rates.',
      parameters: ['ph', 'omPct', 'previousHerbicideGroup', 'intendedCrop'],
    },
    {
      name: 'lookup_seed_variety',
      kind: 'read',
      description: 'Lookup verified 2026 SaskSeed Guide varieties from loaded static JSON assets when available.',
      parameters: ['query'],
    },
    {
      name: 'lookup_crop_protection',
      kind: 'read',
      description: 'Lookup verified SK crop protection pests/groups without fabricating PMRA label application rates.',
      parameters: ['query'],
    },
    {
      name: 'compare_dealer_quote',
      kind: 'read',
      description: 'Convert USD/st to CAD/t using BoC FX and compare a dealer input quote against SK benchmarks.',
      parameters: ['productName', 'rawPrice', 'unit', 'fxUsdCad'],
    },
  ];

  const WRITE_TOOLS = new Set(['update_farm_profile', 'log_bin_inventory', 'save_soil_test']);

  function num(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function round2(n) {
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }

  function getEconomics() {
    if (root && root.BalerEconomics) return root.BalerEconomics;
    if (typeof require === 'function') {
      try {
        // Only works in local Node unit tests; ignored in Cloudflare Worker bundle
        return require('../../lib/economics.js');
      } catch (_) {}
    }
    return null;
  }

  function firstPlot(farmCtx) {
    const plots = farmCtx && Array.isArray(farmCtx.plots) ? farmCtx.plots : [];
    return plots.find((p) => p && p.landType !== 'pasture' && p.landType !== 'hay') || plots[0] || null;
  }

  async function executeReadTool(name, args, ctx) {
    const toolArgs = args && typeof args === 'object' ? args : {};
    const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};
    const farmCtx = safeCtx.farmCtx || null;
    const assets = safeCtx.assets || null;
    const E = getEconomics();

    // Strict consent gate: write tools NEVER mutate KV/D1/R2 directly
    if (WRITE_TOOLS.has(name)) {
      return {
        ok: true,
        tool: name,
        consentRequired: true,
        summary: `Write action "${name}" is consent-gated — review and confirm before saving to your Farm Portfolio.`,
        proposedProfileUpdate: {
          target: name === 'save_soil_test' ? 'soilTest' : (name === 'log_bin_inventory' ? 'inventory' : 'profile'),
          consentRequired: true,
          summary: `Proposed ${name.replace(/_/g, ' ')} update (awaiting farmer confirmation)`,
          patch: toolArgs,
        },
      };
    }

    if (name === 'run_breakeven') {
      const plot = firstPlot(farmCtx);
      const crop = String(toolArgs.crop || (plot && plot.crop) || 'Canola');
      const expectedYield = num(toolArgs.expectedYield, (plot && num(plot.expectedYield, 42)) || 42);
      const variableCostPerAcre = num(toolArgs.variableCostPerAcre, 365);
      const fixedCostPerAcre = num(toolArgs.fixedCostPerAcre, 95);
      const landRentPerAcre = num(toolArgs.landRentPerAcre, (farmCtx && num(farmCtx.landRentPerAcre, 65)) || 65);
      const targetPrice = num(toolArgs.targetPrice, (plot && num(plot.targetPrice, 16.36)) || 16.36);
      if (E && typeof E.calculateCropBreakEven === 'function') {
        const res = E.calculateCropBreakEven({
          expectedYield,
          variableCostPerAcre,
          fixedCostPerAcre,
          landRentPerAcre,
          targetPrice,
        });
        const cashBe = round2(num(res.cashBreakEvenPrice, variableCostPerAcre / Math.max(1, expectedYield)));
        const fullBe = round2(num(res.fullBreakEvenPrice, (variableCostPerAcre + fixedCostPerAcre + landRentPerAcre) / Math.max(1, expectedYield)));
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateCropBreakEven',
          summary: `${crop} (${expectedYield} bu/ac): Cash BE $${cashBe.toFixed(2)}/bu · Full BE $${fullBe.toFixed(2)}/bu vs target $${targetPrice.toFixed(2)}/bu.`,
          data: res,
        };
      }
      const total = variableCostPerAcre + fixedCostPerAcre + landRentPerAcre;
      const cashBe = round2(variableCostPerAcre / Math.max(1, expectedYield));
      const fullBe = round2(total / Math.max(1, expectedYield));
      return {
        ok: true,
        tool: name,
        engine: 'deterministic_formula',
        summary: `${crop} (${expectedYield} bu/ac): Cash BE $${cashBe.toFixed(2)}/bu · Full BE $${fullBe.toFixed(2)}/bu.`,
        data: { crop, expectedYield, cashBreakEvenPrice: cashBe, fullBreakEvenPrice: fullBe, targetPrice },
      };
    }

    if (name === 'run_seeding_rate') {
      const plot = firstPlot(farmCtx);
      const crop = String(toolArgs.crop || (plot && plot.crop) || 'Canola');
      const targetPlantsSqFt = num(toolArgs.targetPlantsSqFt, 7);
      const tkwGrams = num(toolArgs.tkwGrams, 5.2);
      const germinationPct = num(toolArgs.germinationPct, 95);
      const mortalityPct = num(toolArgs.mortalityPct, 15);
      const acres = num(toolArgs.acres, (plot && num(plot.acres, 640)) || 640);
      if (E && typeof E.calculateSeedingRate === 'function') {
        const res = E.calculateSeedingRate({
          crop,
          targetPlantsSqFt,
          tkwGrams,
          germinationPct,
          mortalityPct,
          acres,
        });
        const lbAc = round2(num(res.seedingRateLbAc, 0));
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateSeedingRate',
          summary: `${crop} seeding rate: ${lbAc || 'computed'} lb/ac (${targetPlantsSqFt} plants/ft², TKW ${tkwGrams} g, ${germinationPct}% germ).`,
          data: res,
        };
      }
      return { ok: false, tool: name, error: 'BalerEconomics.calculateSeedingRate unavailable' };
    }

    if (name === 'run_grain_contracts') {
      const inv = (farmCtx && Array.isArray(farmCtx.inventory) && farmCtx.inventory[0]) || null;
      const totalBushels = num(toolArgs.totalBushels, (inv && num(inv.bushelsInBin, 10000)) || 10000);
      const spotPrice = num(toolArgs.spotPrice, 16.36);
      const contracts = Array.isArray(toolArgs.contracts)
        ? toolArgs.contracts
        : [{ bushels: Math.round(totalBushels * ((inv && num(inv.contractedPct, 30)) || 30) / 100), price: (inv && num(inv.avgContractedPrice, spotPrice)) || spotPrice, type: 'deferred_delivery' }];
      if (E && typeof E.calculateGrainContractBook === 'function') {
        const res = E.calculateGrainContractBook({ contracts, totalBushels, spotPrice });
        const unpriced = num(res.unpricedBushels, Math.max(0, totalBushels - contracts.reduce((s, c) => s + num(c.bushels, 0), 0)));
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateGrainContractBook',
          summary: `Contract book: ${Math.round(totalBushels).toLocaleString()} bu total · ${Math.round(unpriced).toLocaleString()} bu unpriced at $${spotPrice.toFixed(2)}/bu spot.`,
          data: res,
        };
      }
      return { ok: false, tool: name, error: 'BalerEconomics.calculateGrainContractBook unavailable' };
    }

    if (name === 'run_agristability') {
      const historicalMargins = Array.isArray(toolArgs.historicalMargins) ? toolArgs.historicalMargins : [180000, 210000, 195000, 165000, 220000];
      const currentMargin = num(toolArgs.currentMargin, 120000);
      if (E && typeof E.calculateAgriStability === 'function') {
        const res = E.calculateAgriStability({ historicalMargins, currentMargin });
        const ref = round2(num(res.referenceMargin, 0));
        const payout = round2(num(res.estimatedPayout, 0));
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateAgriStability',
          summary: `AgriStability check: ref margin $${ref.toLocaleString()} vs current $${currentMargin.toLocaleString()} · est. payout $${payout.toLocaleString()}.`,
          data: res,
        };
      }
      return { ok: false, tool: name, error: 'BalerEconomics.calculateAgriStability unavailable' };
    }

    if (name === 'run_farmland_dscr') {
      const input = {
        purchasePricePerAcre: num(toolArgs.purchasePricePerAcre, 2800),
        downPaymentPct: num(toolArgs.downPaymentPct, 25),
        interestRatePct: num(toolArgs.interestRatePct, 5.5),
        amortYears: num(toolArgs.amortYears, 25),
        cashRentPerAcre: num(toolArgs.cashRentPerAcre, (farmCtx && num(farmCtx.landRentPerAcre, 75)) || 75),
        acres: num(toolArgs.acres, 160),
      };
      if (E && typeof E.calculateFarmlandBuyVsRent === 'function') {
        const res = E.calculateFarmlandBuyVsRent(input);
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateFarmlandBuyVsRent',
          summary: `Farmland buy-vs-rent (${input.acres} ac @ $${input.purchasePricePerAcre}/ac, ${input.interestRatePct}%): evaluated against $${input.cashRentPerAcre}/ac rent.`,
          data: res,
        };
      }
      return { ok: false, tool: name, error: 'BalerEconomics.calculateFarmlandBuyVsRent unavailable' };
    }

    if (name === 'run_feedlot_closeout') {
      const input = {
        headCount: num(toolArgs.headCount, 100),
        purchaseWeightLb: num(toolArgs.purchaseWeightLb, 650),
        purchasePricePerLb: num(toolArgs.purchasePricePerLb, 3.85),
        targetWeightLb: num(toolArgs.targetWeightLb, 1350),
        adgLbDay: num(toolArgs.adgLbDay, 3.2),
        rationCostPerDay: num(toolArgs.rationCostPerDay, 4.15),
      };
      if (E && typeof E.calculateFeedlotCloseout === 'function') {
        const res = E.calculateFeedlotCloseout(input);
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateFeedlotCloseout',
          summary: `Feedlot closeout (${input.headCount} hd, ${input.purchaseWeightLb}→${input.targetWeightLb} lb @ ${input.adgLbDay} lb/d ADG) calculated deterministically.`,
          data: res,
        };
      }
      return { ok: false, tool: name, error: 'BalerEconomics.calculateFeedlotCloseout unavailable' };
    }

    if (name === 'run_cash_basis_tax') {
      const deferredAmountCad = Math.max(0, num(toolArgs.deferredAmountCad, 50000));
      const marginalTaxRatePct = Math.min(55, Math.max(0, num(toolArgs.marginalTaxRatePct, 29)));
      const estDeferredTaxCad = round2(deferredAmountCad * (marginalTaxRatePct / 100));
      return {
        ok: true,
        tool: name,
        engine: 'deterministic_formula',
        summary: `Cash-basis tax deferral estimate: deferring $${deferredAmountCad.toLocaleString()} at ${marginalTaxRatePct}% shifts ~$${estDeferredTaxCad.toLocaleString()} in tax timing (verify with a CPA).`,
        data: { deferredAmountCad, marginalTaxRatePct, estDeferredTaxCad, advisoryNote: 'Informational only — consult a qualified Saskatchewan agricultural CPA.' },
      };
    }

    if (name === 'run_cgc_shrink') {
      const input = {
        crop: String(toolArgs.crop || 'Canola'),
        grossWeight: num(toolArgs.grossWeight, 40),
        actualMoisturePct: num(toolArgs.actualMoisturePct, 11.5),
        targetMoisturePct: num(toolArgs.targetMoisturePct, 10.0),
      };
      if (E && typeof E.calculateCgcMoistureShrink === 'function') {
        const res = E.calculateCgcMoistureShrink(input);
        return {
          ok: true,
          tool: name,
          engine: 'BalerEconomics.calculateCgcMoistureShrink',
          summary: `CGC moisture shrink (${input.crop}, ${input.actualMoisturePct}%→${input.targetMoisturePct}% on ${input.grossWeight} t) calculated deterministically.`,
          data: res,
        };
      }
      return { ok: false, tool: name, error: 'BalerEconomics.calculateCgcMoistureShrink unavailable' };
    }

    if (name === 'check_herbicide_carryover') {
      const ph = toolArgs.ph != null ? num(toolArgs.ph, null) : (farmCtx && farmCtx.soilTest && farmCtx.soilTest.ph != null ? num(farmCtx.soilTest.ph, null) : null);
      const omPct = toolArgs.omPct != null ? num(toolArgs.omPct, null) : (farmCtx && farmCtx.soilTest && farmCtx.soilTest.omPct != null ? num(farmCtx.soilTest.omPct, null) : null);
      const flags = [];
      if (ph != null && ph >= 7.5) flags.push(`High soil pH (${ph.toFixed(1)} >= 7.5) elevates soil-residual persistence risk across Groups 2, 4, 14, 15, and 27.`);
      if (omPct != null && omPct <= 2.0) flags.push(`Low OM (${omPct.toFixed(1)}% <= 2.0%) increases soil-residual sensitivity across Groups 2, 4, 14, 15, and 27.`);
      if (!flags.length) flags.push('No high-pH/low-OM numeric threshold triggered; still verify dry-summer rainfall & registered PMRA re-cropping intervals.');
      return {
        ok: true,
        tool: name,
        engine: 'deterministic_rules',
        summary: `Carryover check: ${flags.join(' ')} Verify on the official Health Canada PMRA label & with a licensed P.Ag.`,
        data: { ph, omPct, flags },
      };
    }

    if (name === 'lookup_seed_variety') {
      const q = String(toolArgs.query || '').trim().toLowerCase();
      const list = assets && Array.isArray(assets.varieties) ? assets.varieties : [];
      const matches = q ? list.filter((v) => JSON.stringify(v).toLowerCase().includes(q)).slice(0, 5) : list.slice(0, 5);
      return {
        ok: true,
        tool: name,
        engine: 'verified_asset_lookup',
        summary: matches.length
          ? `Found ${matches.length} verified SaskSeed match(es) for "${q || 'top'}".`
          : `No direct SaskSeed match loaded in memory for "${q}".`,
        data: { query: q, matches },
      };
    }

    if (name === 'lookup_crop_protection') {
      const q = String(toolArgs.query || '').trim().toLowerCase();
      const list = assets && Array.isArray(assets.pests) ? assets.pests : [];
      const matches = q ? list.filter((p) => JSON.stringify(p).toLowerCase().includes(q)).slice(0, 5) : list.slice(0, 5);
      return {
        ok: true,
        tool: name,
        engine: 'verified_asset_lookup',
        summary: `Crop protection lookup returned ${matches.length} verified record(s). Never apply rates without verifying the registered Health Canada PMRA label & a licensed P.Ag.`,
        data: { query: q, matches, pmraNote: 'No application rates fabricated — confirm exact rates on the Health Canada PMRA label.' },
      };
    }

    if (name === 'compare_dealer_quote') {
      const productName = String(toolArgs.productName || 'Urea 46-0-0');
      const rawPrice = num(toolArgs.rawPrice, 0);
      const unit = String(toolArgs.unit || 'CAD/tonne');
      const fx = num(toolArgs.fxUsdCad, DEFAULT_BOC_FX);
      const bm = SK_BENCHMARKS.find((b) => b.re.test(productName));
      const isUsdSt = /\busd\b/i.test(unit) && /\b(st|short\s*ton)\b/i.test(unit);
      const cadPrice = isUsdSt
        ? (E && typeof E.usdShortTonToCadTonne === 'function' ? Math.round(E.usdShortTonToCadTonne(rawPrice, fx)) : Math.round(rawPrice * fx * SHORT_TON_TO_METRIC_TONNE))
        : round2(rawPrice);
      if (!bm || rawPrice <= 0) {
        return { ok: true, tool: name, engine: 'deterministic_formula', summary: `Quote ${productName}: $${cadPrice} ${isUsdSt ? 'CAD/t (converted from USD/st)' : unit} — no exact benchmark matched.`, data: { productName, cadPrice, fx } };
      }
      const benchmarkCad = bm.isFert ? Math.round(bm.usdSt * fx * SHORT_TON_TO_METRIC_TONNE) : bm.cadFallback;
      const deltaPct = round2(((cadPrice - benchmarkCad) / benchmarkCad) * 100);
      return {
        ok: true,
        tool: name,
        engine: 'deterministic_fx_benchmark',
        summary: `${bm.name}: quote $${cadPrice} vs SK benchmark $${benchmarkCad} (${deltaPct >= 0 ? '+' : ''}${deltaPct.toFixed(1)}%).`,
        data: { productName, cadPrice, benchmarkCad, deltaPct, fx },
      };
    }

    return { ok: false, tool: name, error: `Unknown tool: ${name}` };
  }

  async function runBoundedToolPlan(message, farmCtx, env, assets) {
    const text = String(message || '').trim();
    if (!text) return { toolsExecuted: [], groundingBlock: '' };

    const plan = [];
    const add = (name, args) => {
      if (plan.length < MAX_TOOLS_PER_PLAN && !plan.some((p) => p.name === name)) {
        plan.push({ name, args: args || {} });
      }
    };

    if (/\b(break[\s-]?even|cost\s+of\s+production|margin\s+per\s+acre|be\s+yield|be\s+price)\b/i.test(text)) {
      add('run_breakeven', {});
    }
    if (/\b(seeding\s+rate|tkw|plants\s*\/?\s*ft|germination|target\s+plant)\b/i.test(text)) {
      add('run_seeding_rate', {});
    }
    if (/\b(contract\s+book|forward\s+contract|unpriced\s+bu|bin\s+exposure|percentage\s+sold|%?\s*sold)\b/i.test(text)) {
      add('run_grain_contracts', {});
    }
    if (/\b(agristability|reference\s+margin|70%\s+trigger|brrm)\b/i.test(text)) {
      add('run_agristability', {});
    }
    if (/\b(buy\s+vs\.?\s*rent|farmland|dscr|mortgage|land\s+purchase|cash\s+rent)\b/i.test(text)) {
      add('run_farmland_dscr', {});
    }
    if (/\b(feedlot|closeout|cost\s+of\s+gain|backgrounding|adg)\b/i.test(text)) {
      add('run_feedlot_closeout', {});
    }
    if (/\b(cash[\s-]?basis|defer(?:red)?\s+grain|tax\s+deferral|income\s+smoothing)\b/i.test(text)) {
      add('run_cash_basis_tax', {});
    }
    if (/\b(moisture\s+shrink|cgc\s+shrink|drying\s+cost|grain\s+dryer|tough\s+grain)\b/i.test(text)) {
      add('run_cgc_shrink', {});
    }
    if (/\b(carryover|re[\s-]?crop(?:ping)?|group\s*2|high\s*ph|residual\s+herbicide)\b/i.test(text)) {
      add('check_herbicide_carryover', {});
    }
    const quoteM = text.match(/\$\s*(\d{2,4}(?:\.\d+)?)\s*(usd\s*\/\s*(?:st|short\s*ton)|cad\s*\/\s*(?:t|tonne|mt))?/i);
    if (quoteM && /\b(urea|map|dap|potash|nh3|anhydrous|uan|dealer\s+quote|fertilizer\s+quote)\b/i.test(text)) {
      add('compare_dealer_quote', {
        productName: text.slice(0, 120),
        rawPrice: Number(quoteM[1]),
        unit: quoteM[2] || 'CAD/tonne',
      });
    }

    if (!plan.length) {
      return { toolsExecuted: [], groundingBlock: '' };
    }

    const toolsExecuted = [];
    for (const step of plan) {
      try {
        const res = await executeReadTool(step.name, step.args, { farmCtx, env, assets });
        if (res && res.ok) toolsExecuted.push(res);
      } catch (_) { /* non-fatal per tool */ }
    }

    if (!toolsExecuted.length) {
      return { toolsExecuted: [], groundingBlock: '' };
    }

    const groundingBlock = [
      'MULTI-STEP DETERMINISTIC AGENT TOOL RESULTS (VERIFIED — NEVER FABRICATE OVER THESE):',
      ...toolsExecuted.map((t) => `- [${t.tool}] (${t.engine || 'deterministic'}) ${t.summary}`),
    ].join('\n');

    return { toolsExecuted, groundingBlock };
  }

  // Dual-mode storage adapter: uses D1 (env.BALER_DB) + R2 (env.BALER_DOCS) when bound,
  // and gracefully falls back to env.SUBSCRIBERS_KV when D1/R2 are not yet provisioned.
  async function storeFarmDocument(env, meta, bytes) {
    const safeMeta = meta && typeof meta === 'object' ? meta : {};
    const userEmail = String(safeMeta.userEmail || safeMeta.user_email || '').trim().toLowerCase();
    if (!userEmail) throw new Error('userEmail is required to store a farm document.');
    const docId = String(safeMeta.id || `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    const docType = String(safeMeta.docType || safeMeta.doc_type || 'general').slice(0, 32);
    const filename = String(safeMeta.filename || 'document').slice(0, 160);
    const mimeType = String(safeMeta.mimeType || safeMeta.mime_type || 'application/octet-stream').slice(0, 80);
    const extractedJson = typeof safeMeta.extractedJson === 'string'
      ? safeMeta.extractedJson
      : JSON.stringify(safeMeta.extracted || safeMeta.extractedJson || {});
    const createdAt = new Date().toISOString();
    const r2Key = `docs/${encodeURIComponent(userEmail)}/${docId}/${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

    let storageBackend = 'memory_only';
    const hasR2 = Boolean(env && env.BALER_DOCS && typeof env.BALER_DOCS.put === 'function');
    const hasD1 = Boolean(env && env.BALER_DB && typeof env.BALER_DB.prepare === 'function');
    const hasKv = Boolean(env && env.SUBSCRIBERS_KV && typeof env.SUBSCRIBERS_KV.get === 'function' && typeof env.SUBSCRIBERS_KV.put === 'function');

    if (hasR2 && bytes != null) {
      await env.BALER_DOCS.put(r2Key, bytes, { httpMetadata: { contentType: mimeType } });
    }

    const record = {
      id: docId,
      user_email: userEmail,
      r2_key: hasR2 ? r2Key : '',
      doc_type: docType,
      filename,
      mime_type: mimeType,
      extracted_json: extractedJson,
      created_at: createdAt,
    };

    if (hasD1) {
      await env.BALER_DB.prepare(
        'INSERT INTO farm_documents (id, user_email, r2_key, doc_type, filename, mime_type, extracted_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        record.id,
        record.user_email,
        record.r2_key,
        record.doc_type,
        record.filename,
        record.mime_type,
        record.extracted_json,
        record.created_at
      ).run();
      storageBackend = hasR2 ? 'd1_r2' : 'd1_only';
    } else if (hasKv) {
      const kvKey = `docs_meta:${userEmail}`;
      const raw = await env.SUBSCRIBERS_KV.get(kvKey);
      let list = [];
      try { list = raw ? JSON.parse(raw) : []; } catch (_) { list = []; }
      if (!Array.isArray(list)) list = [];
      list.unshift(record);
      await env.SUBSCRIBERS_KV.put(kvKey, JSON.stringify(list.slice(0, 100)));
      storageBackend = hasR2 ? 'kv_r2' : 'kv_fallback';
    }

    return { ok: true, backend: storageBackend, document: record };
  }

  async function listFarmDocuments(env, userEmail) {
    const email = String(userEmail || '').trim().toLowerCase();
    if (!email) return { ok: true, backend: 'none', documents: [] };

    const hasD1 = Boolean(env && env.BALER_DB && typeof env.BALER_DB.prepare === 'function');
    const hasKv = Boolean(env && env.SUBSCRIBERS_KV && typeof env.SUBSCRIBERS_KV.get === 'function');

    if (hasD1) {
      const res = await env.BALER_DB.prepare(
        'SELECT id, user_email, r2_key, doc_type, filename, mime_type, extracted_json, created_at FROM farm_documents WHERE user_email = ? ORDER BY created_at DESC LIMIT 100'
      ).bind(email).all();
      return { ok: true, backend: 'd1', documents: (res && Array.isArray(res.results)) ? res.results : [] };
    }

    if (hasKv) {
      const raw = await env.SUBSCRIBERS_KV.get(`docs_meta:${email}`);
      let list = [];
      try { list = raw ? JSON.parse(raw) : []; } catch (_) { list = []; }
      return { ok: true, backend: 'kv_fallback', documents: Array.isArray(list) ? list : [] };
    }

    return { ok: true, backend: 'none', documents: [] };
  }

  const api = {
    TOOL_DEFINITIONS,
    WRITE_TOOLS: Array.from(WRITE_TOOLS),
    executeReadTool,
    runBoundedToolPlan,
    storeFarmDocument,
    listFarmDocuments,
  };

  root.BalerAiTools = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
