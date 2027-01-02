/* © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
 * Pure client-side & Cloudflare Worker deterministic Farm Equipment Capital Budgeting Engine:
 * - Project vs. Equity Cash Flow Valuation (NPV, IRR with Newton-Raphson + bisection fallback,
 *   MIRR, Profitability Index, Simple & Discounted Payback, Avg ROA & ROE)
 * - Canadian CRA CCA Tax Shield Schedule (Class 10 30%, Class 8 20%, Class 16 40%;
 *   Half-Year 50% vs. Bill C-15 Reaccelerated Investment Incentive / AIIP 1.5x;
 *   Standalone Terminal Recapture/Loss vs. Continuing CCA Pool PV Adjustment)
 * - International Accounting Principles (IFRS IAS 16 / ASPE) selectable depreciation scenarios:
 *   Straight-Line, Declining Balance (Double-Declining to Salvage Floor), Units-of-Production
 * - Saskatchewan Ministry of Agriculture Farm Machinery Custom & Rental Rate Guide (2024–25 / 2026–27)
 *   Optimal Life (decline to 1/3 salvage), Repair % & Economic Capital Recovery Cost Method
 */
(function (root) {
  'use strict';

  function getUnits() {
    if (root && root.BalerUnits) return root.BalerUnits;
    if (typeof require === 'function') {
      try { return require('./crop_units.js'); } catch { return null; }
    }
    return null;
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    if (min != null && n < min) return min;
    if (max != null && n > max) return max;
    return n;
  }

  function safeRound(v, dec) {
    if (!Number.isFinite(v)) return 0;
    const f = Math.pow(10, dec || 0);
    return Math.round(v * f) / f;
  }

  function r2(v) { return safeRound(v, 2); }
  function r0(v) { return safeRound(v, 0); }

  // Canadian CRA Farm Machinery CCA Classes
  const CCA_CLASSES = {
    10: { code: 10, rate: 0.30, label: 'Class 10 (30% DB) — Self-Propelled Combines, Tractors, Swathers, SP Sprayers' },
    8: { code: 8, rate: 0.20, label: 'Class 8 (20% DB) — Pull-Type Balers, Air Drills, Headers, Tillage, Carts' },
    16: { code: 16, rate: 0.40, label: 'Class 16 (40% DB) — Commercial Trucks / Specialized Freight' },
  };

  // Official Saskatchewan Ministry of Agriculture Farm Machinery Custom & Rental Rate Guide (Table 1)
  // Optimal life is defined as years until value declines to 1/3 (~33.3%) of purchase price.
  const SK_DEPRECIATION_GUIDE = {
    sp_combine: { id: 'sp_combine', label: 'Self-Propelled Combine', annualHours: 250, optimalLifeYears: 12, annualDepPct: 5.6, annualRepairPct: 2.63, ccaClass: 10, defaultSalvagePct: 33.3 },
    sp_sprayer: { id: 'sp_sprayer', label: 'SP High-Clearance Sprayer', annualHours: 200, optimalLifeYears: 8, annualDepPct: 8.3, annualRepairPct: 3.68, ccaClass: 10, defaultSalvagePct: 33.3 },
    air_drill: { id: 'air_drill', label: 'Air Drill / Seeding System', annualHours: 200, optimalLifeYears: 15, annualDepPct: 4.4, annualRepairPct: 3.15, ccaClass: 8, defaultSalvagePct: 33.3 },
    large_square_baler: { id: 'large_square_baler', label: 'Large Square Baler', annualHours: 150, optimalLifeYears: 15, annualDepPct: 4.4, annualRepairPct: 1.79, ccaClass: 8, defaultSalvagePct: 33.3 },
    round_baler: { id: 'round_baler', label: 'Large Round Baler', annualHours: 100, optimalLifeYears: 15, annualDepPct: 4.4, annualRepairPct: 1.58, ccaClass: 8, defaultSalvagePct: 33.3 },
    '4wd_tractor': { id: '4wd_tractor', label: '4WD Tractor', annualHours: 450, optimalLifeYears: 15, annualDepPct: 4.4, annualRepairPct: 2.63, ccaClass: 10, defaultSalvagePct: 33.3 },
    fwa_tractor: { id: 'fwa_tractor', label: 'FWA Tractor', annualHours: 450, optimalLifeYears: 15, annualDepPct: 4.4, annualRepairPct: 2.73, ccaClass: 10, defaultSalvagePct: 33.3 },
    grain_header: { id: 'grain_header', label: 'Grain / Flex / Draper Header', annualHours: 250, optimalLifeYears: 15, annualDepPct: 4.4, annualRepairPct: 2.79, ccaClass: 8, defaultSalvagePct: 33.3 },
    grain_cart: { id: 'grain_cart', label: 'Grain Cart', annualHours: 250, optimalLifeYears: 20, annualDepPct: 3.3, annualRepairPct: 2.10, ccaClass: 8, defaultSalvagePct: 33.3 },
    vertical_tillage: { id: 'vertical_tillage', label: 'Vertical Tillage / Disc', annualHours: 100, optimalLifeYears: 20, annualDepPct: 3.3, annualRepairPct: 3.68, ccaClass: 8, defaultSalvagePct: 33.3 },
  };

  function getZoneKey(rawZone) {
    const z = String(rawZone || '').trim().toLowerCase();
    if (z.includes('dark')) return 'dark_brown';
    if (z.includes('black')) return 'black';
    if (z.includes('brown')) return 'brown';
    return 'dark_brown';
  }

  /**
   * 4 1-Click Saskatchewan Equipment Presets enriched live with edition custom rates & Farm Profile.
   */
  function getPresets(context) {
    const ctx = context || {};
    const U = getUnits();
    const bench = U && typeof U.getCanonicalBenchmarks === 'function'
      ? U.getCanonicalBenchmarks(ctx.edition)
      : {
          customRates: {
            combine: { brown: 44.79, dark_brown: 48.48, black: 54.83 },
            air_drill: { brown: 33.84, dark_brown: 37.31, black: 43.82 },
            sprayer: { brown: 9.34, dark_brown: 9.56, black: 9.78 },
            baler: { brown: 24.00, dark_brown: 26.00, black: 28.00 },
          },
          rates: { equipmentLoanApr: 6.45, skGuideInterest: 6.25, operatorWageGuide: 28.00 },
          fuel: { markedFarmDiesel: 1.76, skGuideDieselRef: 1.257 },
        };

    const zone = getZoneKey(ctx.soilZone || (ctx.farm && ctx.farm.soilZone));
    const farmAcres = clampNum(ctx.totalAcres != null ? ctx.totalAcres : (ctx.farm && ctx.farm.totalAcres), 80, 50000, 3200);
    const apr = bench.rates.equipmentLoanApr || 6.45;
    const dieselNote = `$${(bench.fuel.markedFarmDiesel || 1.76).toFixed(2)}/L marked farm diesel (SK Guide printed ref $${(bench.fuel.skGuideDieselRef || 1.257).toFixed(3)}/L)`;

    return {
      baler: {
        id: 'baler',
        name: 'High-Density Large Square Baler',
        shortName: 'Large Square Baler',
        tagline: 'Forage, straw & custom hay baling',
        guideType: 'large_square_baler',
        purchaseCost: 220000,
        salvagePct: 40,
        horizonYears: 8,
        downPaymentPct: 20,
        loanTermYears: 5,
        loanAprPct: apr,
        costOfEquityPct: 9.5,
        taxRatePct: 11,
        ccaClass: 8,
        ccaFirstYearRule: 'half_year',
        terminalTreatment: 'standalone',
        accountingMethod: 'straight_line',
        unitBasis: 'acres',
        annualUnits: Math.min(2500, Math.max(800, Math.round(farmAcres * 0.47))),
        customRatePerUnit: bench.customRates.baler[zone] || 26.00,
        customRateNote: `Est. ~$${(bench.customRates.baler[zone] || 26.00).toFixed(2)}/ac (~$22/bale equivalent)`,
        operatingCostPerUnit: 9.50,
        annualRepairs: Math.round(220000 * 0.0179),
        annualInsurance: Math.round(220000 * 0.007),
        annualStorage: Math.round(220000 * 0.003),
        annualDowntimeCost: 800,
        customEscalationPct: 2.0,
        opexInflationPct: 2.5,
        utilizationGrowthPct: 0,
        sourceNote: `SK Guide Table 1: 15 yr optimal life (4.4%/yr dep, 1.79%/yr repairs) · ${dieselNote}`,
      },
      sprayer: {
        id: 'sprayer',
        name: 'Self-Propelled High-Clearance Sprayer (120 ft)',
        shortName: 'SP Sprayer (120 ft)',
        tagline: '2–3 passes/yr · timeliness protection',
        guideType: 'sp_sprayer',
        purchaseCost: 485000,
        salvagePct: 33.3,
        horizonYears: 8,
        downPaymentPct: 20,
        loanTermYears: 5,
        loanAprPct: apr,
        costOfEquityPct: 9.5,
        taxRatePct: 11,
        ccaClass: 10,
        ccaFirstYearRule: 'half_year',
        terminalTreatment: 'standalone',
        accountingMethod: 'straight_line',
        unitBasis: 'acres',
        annualUnits: Math.round(farmAcres * 2.5),
        customRatePerUnit: 13.50, // Commercial custom application; SK Guide machine+fuel+op is $9.34-$9.78/ac
        customRateNote: `Commercial SK custom ~$13.50/ac (SK Guide bare machine/fuel/op: $${bench.customRates.sprayer[zone].toFixed(2)}/ac)`,
        operatingCostPerUnit: 2.65,
        annualRepairs: Math.round(485000 * 0.0368),
        annualInsurance: Math.round(485000 * 0.007),
        annualStorage: Math.round(485000 * 0.003),
        annualDowntimeCost: 1500,
        customEscalationPct: 2.0,
        opexInflationPct: 2.5,
        utilizationGrowthPct: 0,
        sourceNote: `SK Guide Table 1: 8 yr optimal life (8.3%/yr dep, 3.68%/yr repairs) · ${dieselNote}`,
      },
      combine: {
        id: 'combine',
        name: 'Class 8/9 Combine Harvester (+ Flex Header)',
        shortName: 'Class 8/9 Combine',
        tagline: 'Synced to SK Guide harvesting rate',
        guideType: 'sp_combine',
        purchaseCost: 780000,
        salvagePct: 35,
        horizonYears: 10,
        downPaymentPct: 20,
        loanTermYears: 5,
        loanAprPct: apr,
        costOfEquityPct: 9.5,
        taxRatePct: 11,
        ccaClass: 10,
        ccaFirstYearRule: 'half_year',
        terminalTreatment: 'standalone',
        accountingMethod: 'straight_line',
        unitBasis: 'acres',
        annualUnits: Math.round(farmAcres),
        customRatePerUnit: bench.customRates.combine[zone] || 48.48,
        customRateNote: `Synced to SK 2026–27 Guide (${zone.replace('_', ' ')}): $${(bench.customRates.combine[zone] || 48.48).toFixed(2)}/ac`,
        operatingCostPerUnit: 11.80,
        annualRepairs: Math.round(780000 * 0.0263),
        annualInsurance: Math.round(780000 * 0.007),
        annualStorage: Math.round(780000 * 0.003),
        annualDowntimeCost: 3000,
        customEscalationPct: 2.0,
        opexInflationPct: 2.5,
        utilizationGrowthPct: 0,
        sourceNote: `SK Guide Table 1: 12 yr optimal life (5.6%/yr dep, 2.63%/yr repairs) · ${dieselNote}`,
      },
      air_drill: {
        id: 'air_drill',
        name: '60-ft Air Drill & Cart (Indep. Openers)',
        shortName: '60-ft Air Drill & Cart',
        tagline: 'Seeding system synced to soil zone',
        guideType: 'air_drill',
        purchaseCost: 420000,
        salvagePct: 40,
        horizonYears: 12,
        downPaymentPct: 20,
        loanTermYears: 5,
        loanAprPct: apr,
        costOfEquityPct: 9.5,
        taxRatePct: 11,
        ccaClass: 8,
        ccaFirstYearRule: 'half_year',
        terminalTreatment: 'standalone',
        accountingMethod: 'straight_line',
        unitBasis: 'acres',
        annualUnits: Math.round(farmAcres),
        customRatePerUnit: bench.customRates.air_drill[zone] || 37.31,
        customRateNote: `Synced to SK 2026–27 Guide (${zone.replace('_', ' ')}): $${(bench.customRates.air_drill[zone] || 37.31).toFixed(2)}/ac (incl. tractor ref)`,
        operatingCostPerUnit: 9.40,
        annualRepairs: Math.round(420000 * 0.0315),
        annualInsurance: Math.round(420000 * 0.007),
        annualStorage: Math.round(420000 * 0.003),
        annualDowntimeCost: 1800,
        customEscalationPct: 2.0,
        opexInflationPct: 2.5,
        utilizationGrowthPct: 0,
        sourceNote: `SK Guide Table 1: 15 yr optimal life (4.4%/yr dep, 3.15%/yr repairs) · ${dieselNote}`,
      },
    };
  }

  function calcPmt(principal, annualRate, termYears) {
    const P = Math.max(0, Number(principal) || 0);
    const n = Math.max(1, Math.round(Number(termYears) || 1));
    const r = Math.max(0, Number(annualRate) || 0);
    if (P === 0) return 0;
    if (r === 0) return P / n;
    const f = Math.pow(1 + r, n);
    return (P * r * f) / (f - 1);
  }

  function calcCrf(annualRate, years) {
    const n = Math.max(1, Number(years) || 1);
    const r = Math.max(0, Number(annualRate) || 0);
    if (r === 0) return 1 / n;
    const f = Math.pow(1 + r, n);
    return (r * f) / (f - 1);
  }

  function npv(cashFlows, rate) {
    if (!Array.isArray(cashFlows) || !cashFlows.length) return 0;
    const r = Number(rate);
    if (!Number.isFinite(r) || r <= -0.9999) return NaN;
    let sum = 0;
    for (let t = 0; t < cashFlows.length; t += 1) {
      const cf = Number(cashFlows[t]);
      if (!Number.isFinite(cf)) continue;
      sum += cf / Math.pow(1 + r, t);
    }
    return sum;
  }

  function npvDeriv(cashFlows, rate) {
    let d = 0;
    for (let t = 1; t < cashFlows.length; t += 1) {
      const cf = Number(cashFlows[t]);
      if (!Number.isFinite(cf)) continue;
      d += (-t * cf) / Math.pow(1 + rate, t + 1);
    }
    return d;
  }

  /**
   * Robust IRR solver: Newton-Raphson primary + multi-bracket bisection fallback across [-0.99, 5.00].
   * Safely handles non-conventional cash flows and returns null if no real sign-change root exists.
   */
  function solveIrr(cashFlows) {
    if (!Array.isArray(cashFlows) || cashFlows.length < 2) return null;
    const hasPos = cashFlows.some((c) => c > 1e-6);
    const hasNeg = cashFlows.some((c) => c < -1e-6);
    if (!hasPos || !hasNeg) return null;

    // 1. Try Newton-Raphson from several practical agricultural starting guesses
    const seeds = [0.10, 0.02, 0.25, -0.15, 0.50];
    for (let s = 0; s < seeds.length; s += 1) {
      let r = seeds[s];
      for (let i = 0; i < 60; i += 1) {
        const val = npv(cashFlows, r);
        if (!Number.isFinite(val)) break;
        if (Math.abs(val) < 1e-4) {
          if (r > -0.99 && r < 5.00) return safeRound(r, 6);
          break;
        }
        const der = npvDeriv(cashFlows, r);
        if (!Number.isFinite(der) || Math.abs(der) < 1e-10) break;
        const next = r - val / der;
        if (!Number.isFinite(next) || next <= -0.99 || next >= 5.00) break;
        if (Math.abs(next - r) < 1e-8) {
          if (Math.abs(npv(cashFlows, next)) < 1e-2) return safeRound(next, 6);
          break;
        }
        r = next;
      }
    }

    // 2. Multi-bracket bisection fallback across [-0.99, 5.00]
    const grid = [];
    for (let r = -0.98; r <= 0.50; r += 0.04) grid.push(r);
    for (let r = 0.60; r <= 5.00; r += 0.20) grid.push(r);

    for (let i = 0; i < grid.length - 1; i += 1) {
      let lo = grid[i];
      let hi = grid[i + 1];
      let fLo = npv(cashFlows, lo);
      let fHi = npv(cashFlows, hi);
      if (!Number.isFinite(fLo) || !Number.isFinite(fHi)) continue;
      if (Math.abs(fLo) < 1e-4) return safeRound(lo, 6);
      if (Math.abs(fHi) < 1e-4) return safeRound(hi, 6);
      if (fLo * fHi < 0) {
        for (let iter = 0; iter < 80; iter += 1) {
          const mid = 0.5 * (lo + hi);
          const fMid = npv(cashFlows, mid);
          if (!Number.isFinite(fMid)) break;
          if (Math.abs(fMid) < 1e-4 || Math.abs(hi - lo) < 1e-7) {
            return safeRound(mid, 6);
          }
          if (fLo * fMid < 0) {
            hi = mid;
            fHi = fMid;
          } else {
            lo = mid;
            fLo = fMid;
          }
        }
      }
    }
    return null;
  }

  function calcMirr(cashFlows, financeRate, reinvestRate) {
    if (!Array.isArray(cashFlows) || cashFlows.length < 2) return null;
    const n = cashFlows.length - 1;
    let pvNeg = 0;
    let fvPos = 0;
    for (let t = 0; t <= n; t += 1) {
      const cf = Number(cashFlows[t]) || 0;
      if (cf < 0) pvNeg += -cf / Math.pow(1 + financeRate, t);
      if (cf > 0) fvPos += cf * Math.pow(1 + reinvestRate, n - t);
    }
    if (pvNeg <= 1e-6 || fvPos <= 1e-6) return null;
    const m = Math.pow(fvPos / pvNeg, 1 / n) - 1;
    return Number.isFinite(m) && m > -0.99 && m < 5.0 ? safeRound(m, 6) : null;
  }

  function buildCcaSchedule(opts) {
    const cost = clampNum(opts.purchaseCost, 1, 50000000, 420000);
    const salvage = clampNum(opts.salvageValue, 0, cost * 1.5, cost * 0.35);
    const n = Math.round(clampNum(opts.horizonYears, 1, 30, 10));
    const clsInfo = CCA_CLASSES[opts.ccaClass] || CCA_CLASSES[10];
    const rate = clsInfo.rate;
    const taxRate = clampNum(opts.taxRate, 0, 0.60, 0.11);
    const wacc = clampNum(opts.wacc, 0.001, 0.40, 0.075);
    const firstYearRule = opts.ccaFirstYearRule === 'aiip_rii' ? 'aiip_rii' : 'half_year';
    const terminalTreatment = opts.terminalTreatment === 'continuing_pool' ? 'continuing_pool' : 'standalone';

    const rows = [];
    let ucc = cost;
    let totalTaxShield = 0;
    let pvTaxShield = 0;

    for (let t = 1; t <= n; t += 1) {
      const opening = ucc;
      let cca;
      if (t === 1) {
        if (firstYearRule === 'aiip_rii') {
          // Bill C-15 Reaccelerated Investment Incentive / AIIP (1.5x normal rate, capped at opening UCC)
          cca = Math.min(opening, opening * rate * 1.5);
        } else {
          // CRA Standard 50% Half-Year Rule
          cca = opening * rate * 0.5;
        }
      } else {
        cca = opening * rate;
      }
      const closing = Math.max(0, opening - cca);
      const taxShield = cca * taxRate;
      totalTaxShield += taxShield;
      pvTaxShield += taxShield / Math.pow(1 + wacc, t);
      rows.push({
        year: t,
        openingUcc: r2(opening),
        ccaDeduction: r2(cca),
        closingUcc: r2(closing),
        taxShield: r2(taxShield),
      });
      ucc = closing;
    }

    const endingUcc = ucc;
    // Standalone: recapture (taxable income if salvage > UCC) or terminal loss (tax deduction if salvage < UCC)
    // Continuing pool: PV at year n of future CCA tax shields on endingUcc minus lost shields on salvage proceeds
    const terminalRecaptureOrLoss = terminalTreatment === 'standalone' ? r2(salvage - endingUcc) : 0;
    const terminalTaxAdjustment = terminalTreatment === 'standalone'
      ? r2(-(salvage - endingUcc) * taxRate)
      : r2(((endingUcc - salvage) * rate * taxRate) / (wacc + rate));

    const pvTerminalAdj = terminalTaxAdjustment / Math.pow(1 + wacc, n);

    return {
      ccaClass: clsInfo.code,
      ccaRate: rate,
      ccaLabel: clsInfo.label,
      firstYearRule,
      terminalTreatment,
      rows,
      endingUcc: r2(endingUcc),
      terminalRecaptureOrLoss,
      terminalTaxAdjustment,
      totalCcaTaxShieldNominal: r2(totalTaxShield + terminalTaxAdjustment),
      pvCcaTaxShieldNet: r2(pvTaxShield + pvTerminalAdj),
    };
  }

  /**
   * Build all 4 Depreciation / Cost Recovery scenarios simultaneously (IFRS IAS 16 / ASPE + SK Economic).
   */
  function buildDepreciationScenarios(opts) {
    const cost = clampNum(opts.purchaseCost, 1, 50000000, 420000);
    const salvage = clampNum(opts.salvageValue, 0, cost, cost * 0.35);
    const n = Math.round(clampNum(opts.horizonYears, 1, 30, 10));
    const depreciableBase = Math.max(0, cost - salvage);
    const unitsByYear = Array.isArray(opts.unitsByYear) && opts.unitsByYear.length === n
      ? opts.unitsByYear
      : Array.from({ length: n }, () => Math.max(1, clampNum(opts.annualUnits, 1, 1000000, 3200)));
    const totalUnits = Math.max(1, unitsByYear.reduce((a, b) => a + b, 0));
    const discRate = clampNum(opts.discountRate, 0.001, 0.30, 0.0625);

    // 1. IFRS IAS 16 Straight-Line
    const sl = [];
    let slBook = cost;
    const slAnnual = depreciableBase / n;
    for (let t = 1; t <= n; t += 1) {
      const dep = t === n ? Math.max(0, slBook - salvage) : slAnnual;
      const close = Math.max(salvage, slBook - dep);
      sl.push({ year: t, opening: r2(slBook), dep: r2(dep), closing: r2(close) });
      slBook = close;
    }

    // 2. IFRS IAS 16 Declining Balance (Double-Declining capped at 50%, floored at salvage, reconciled Yr n)
    const db = [];
    let dbBook = cost;
    const dbRate = Math.min(0.50, 2 / n);
    for (let t = 1; t <= n; t += 1) {
      let dep = dbBook * dbRate;
      if (t === n || dbBook - dep < salvage) {
        dep = Math.max(0, dbBook - salvage);
      }
      const close = Math.max(salvage, dbBook - dep);
      db.push({ year: t, opening: r2(dbBook), dep: r2(dep), closing: r2(close) });
      dbBook = close;
    }

    // 3. IFRS IAS 16 Units-of-Production (hours / acres proportional)
    const uop = [];
    let uopBook = cost;
    for (let t = 1; t <= n; t += 1) {
      let dep = t === n ? Math.max(0, uopBook - salvage) : depreciableBase * (unitsByYear[t - 1] / totalUnits);
      if (uopBook - dep < salvage) dep = Math.max(0, uopBook - salvage);
      const close = Math.max(salvage, uopBook - dep);
      uop.push({ year: t, opening: r2(uopBook), dep: r2(dep), closing: r2(close) });
      uopBook = close;
    }

    // 4. SK Ministry of Agriculture Economic Capital Recovery Method (Depreciation + Interest combined)
    const crf = calcCrf(discRate, n);
    const skCapitalRecoveryAnnual = r2(depreciableBase * crf + salvage * discRate);
    const skEconomicDepImplied = r2(depreciableBase / n);
    const skEconomicInterestImplied = r2(skCapitalRecoveryAnnual - skEconomicDepImplied);

    const skRows = sl.map((row) => ({
      year: row.year,
      opening: row.opening,
      dep: skCapitalRecoveryAnnual, // combined economic capital recovery charge
      closing: row.closing,
    }));

    return {
      straight_line: { id: 'straight_line', label: 'IFRS IAS 16 Straight-Line', avgAnnualDep: r2(slAnnual), rows: sl },
      declining_balance: { id: 'declining_balance', label: `IFRS Declining Balance (${Math.round(dbRate * 100)}%)`, rate: r2(dbRate * 100), avgAnnualDep: r2(depreciableBase / n), rows: db },
      units_of_production: { id: 'units_of_production', label: 'IFRS Units-of-Production', avgAnnualDep: r2(depreciableBase / n), rows: uop },
      sk_economic: {
        id: 'sk_economic',
        label: 'SK Guide Economic Capital Recovery',
        crf: safeRound(crf, 4),
        capitalRecoveryAnnual: skCapitalRecoveryAnnual,
        impliedDepreciationAnnual: skEconomicDepImplied,
        impliedOpportunityInterestAnnual: skEconomicInterestImplied,
        avgAnnualDep: skCapitalRecoveryAnnual,
        rows: skRows,
      },
    };
  }

  function sanitizeParams(raw) {
    const r = raw || {};
    const guide = SK_DEPRECIATION_GUIDE[r.guideType] || SK_DEPRECIATION_GUIDE.sp_combine;
    const purchaseCost = clampNum(r.purchaseCost, 1000, 25000000, 780000);
    const salvagePct = clampNum(r.salvagePct != null ? r.salvagePct : 35, 0, 95, 35);
    const salvageValue = r.salvageValue != null ? clampNum(r.salvageValue, 0, purchaseCost * 1.2, purchaseCost * (salvagePct / 100)) : purchaseCost * (salvagePct / 100);
    const horizonYears = Math.round(clampNum(r.horizonYears, 2, 25, 10));
    const downPaymentPct = clampNum(r.downPaymentPct, 0, 100, 20);
    const loanTermYears = Math.round(clampNum(r.loanTermYears, 1, horizonYears, Math.min(5, horizonYears)));
    const loanAprPct = clampNum(r.loanAprPct, 0, 25, 6.45);
    const costOfEquityPct = clampNum(r.costOfEquityPct, 0.5, 35, 9.5);
    const taxRatePct = clampNum(r.taxRatePct, 0, 55, 11);
    const ccaClass = [8, 10, 16].includes(Number(r.ccaClass)) ? Number(r.ccaClass) : guide.ccaClass;
    const ccaFirstYearRule = r.ccaFirstYearRule === 'aiip_rii' ? 'aiip_rii' : 'half_year';
    const terminalTreatment = r.terminalTreatment === 'continuing_pool' ? 'continuing_pool' : 'standalone';
    const accountingMethod = ['straight_line', 'declining_balance', 'units_of_production', 'sk_economic'].includes(r.accountingMethod)
      ? r.accountingMethod
      : 'straight_line';
    const unitBasis = r.unitBasis === 'hours' ? 'hours' : 'acres';
    const annualUnits = clampNum(r.annualUnits, 1, 500000, 3200);
    const customRatePerUnit = clampNum(r.customRatePerUnit, 0, 5000, 48.48);
    const operatingCostPerUnit = clampNum(r.operatingCostPerUnit, 0, 5000, 11.80);
    const annualRepairs = clampNum(r.annualRepairs, 0, 2000000, Math.round(purchaseCost * (guide.annualRepairPct / 100)));
    const annualInsurance = clampNum(r.annualInsurance, 0, 500000, Math.round(purchaseCost * 0.007));
    const annualStorage = clampNum(r.annualStorage, 0, 500000, Math.round(purchaseCost * 0.003));
    const annualDowntimeCost = clampNum(r.annualDowntimeCost, 0, 500000, 2000);
    const customEscalationPct = clampNum(r.customEscalationPct, -10, 15, 2.0);
    const opexInflationPct = clampNum(r.opexInflationPct, -10, 15, 2.5);
    const utilizationGrowthPct = clampNum(r.utilizationGrowthPct, -20, 25, 0);

    return {
      presetId: r.presetId || 'combine',
      name: r.name || guide.label,
      guideType: guide.id,
      guideMeta: guide,
      purchaseCost,
      salvagePct: r2((salvageValue / purchaseCost) * 100),
      salvageValue: r2(salvageValue),
      horizonYears,
      downPaymentPct,
      loanTermYears,
      loanAprPct,
      costOfEquityPct,
      taxRatePct,
      ccaClass,
      ccaFirstYearRule,
      terminalTreatment,
      accountingMethod,
      unitBasis,
      annualUnits,
      customRatePerUnit,
      operatingCostPerUnit,
      annualRepairs,
      annualInsurance,
      annualStorage,
      annualDowntimeCost,
      customEscalationPct,
      opexInflationPct,
      utilizationGrowthPct,
      waccOverridePct: r.waccOverridePct != null && Number.isFinite(Number(r.waccOverridePct)) ? clampNum(r.waccOverridePct, 0.5, 35, null) : null,
      customRateOverrideMult: clampNum(r.customRateOverrideMult, 0.1, 3.0, 1.0),
    };
  }

  function evaluateCore(p) {
    const taxRate = p.taxRatePct / 100;
    const equityWeight = p.downPaymentPct / 100;
    const debtWeight = 1 - equityWeight;
    const costOfDebt = p.loanAprPct / 100;
    const costOfEquity = p.costOfEquityPct / 100;
    const computedWacc = Math.max(0.005, equityWeight * costOfEquity + debtWeight * costOfDebt * (1 - taxRate));
    const wacc = p.waccOverridePct != null ? p.waccOverridePct / 100 : computedWacc;

    const downPayment = p.purchaseCost * equityWeight;
    const loanPrincipal = p.purchaseCost * debtWeight;
    const annualLoanPmt = calcPmt(loanPrincipal, costOfDebt, p.loanTermYears);

    // Build annual utilization profile
    const unitsByYear = [];
    for (let t = 1; t <= p.horizonYears; t += 1) {
      unitsByYear.push(p.annualUnits * Math.pow(1 + p.utilizationGrowthPct / 100, t - 1));
    }

    const cca = buildCcaSchedule({
      purchaseCost: p.purchaseCost,
      salvageValue: p.salvageValue,
      horizonYears: p.horizonYears,
      ccaClass: p.ccaClass,
      taxRate,
      wacc,
      ccaFirstYearRule: p.ccaFirstYearRule,
      terminalTreatment: p.terminalTreatment,
    });

    const depScenarios = buildDepreciationScenarios({
      purchaseCost: p.purchaseCost,
      salvageValue: p.salvageValue,
      horizonYears: p.horizonYears,
      annualUnits: p.annualUnits,
      unitsByYear,
      discountRate: wacc,
    });
    const activeBookSched = depScenarios[p.accountingMethod] || depScenarios.straight_line;

    // Loan amortization schedule
    let loanBal = loanPrincipal;
    const unleveredCFs = [-p.purchaseCost];
    const leveredCFs = [-Math.max(1, downPayment)];
    if (downPayment === 0) leveredCFs[0] = 0;

    const schedule = [
      {
        year: 0,
        units: 0,
        avoidedCustom: 0,
        ownedOpex: 0,
        ebitdaSavings: 0,
        bookDep: 0,
        bookClosing: r2(p.purchaseCost),
        ccaOpening: r2(p.purchaseCost),
        ccaDeduction: 0,
        ccaClosing: r2(p.purchaseCost),
        ccaTaxShield: 0,
        loanPayment: 0,
        loanInterest: 0,
        loanPrincipal: 0,
        loanEnding: r2(loanPrincipal),
        interestTaxShield: 0,
        unleveredFcf: r2(-p.purchaseCost),
        discountedFcf: r2(-p.purchaseCost),
        cumDiscFcf: r2(-p.purchaseCost),
        leveredEcf: r2(-downPayment),
        discountedEcf: r2(-downPayment),
        cumDiscEcf: r2(-downPayment),
        accountingNetIncomeUnlev: 0,
        accountingNetIncomeLev: 0,
      },
    ];

    let cumDiscFcf = -p.purchaseCost;
    let cumDiscEcf = -downPayment;
    let simplePaybackYears = null;
    let discPaybackYears = null;
    let cumUndiscFcf = -p.purchaseCost;
    let roaSum = 0;
    let roeSum = 0;

    for (let t = 1; t <= p.horizonYears; t += 1) {
      const units = unitsByYear[t - 1];
      const custRate = p.customRatePerUnit * p.customRateOverrideMult * Math.pow(1 + p.customEscalationPct / 100, t - 1);
      const opexMult = Math.pow(1 + p.opexInflationPct / 100, t - 1);

      const avoidedCustom = units * custRate;
      const ownedOpex = (units * p.operatingCostPerUnit + p.annualRepairs + p.annualInsurance + p.annualStorage + p.annualDowntimeCost) * opexMult;
      const ebitdaSavings = avoidedCustom - ownedOpex;

      const ccaRow = cca.rows[t - 1];
      const bookRow = activeBookSched.rows[t - 1];
      // For IFRS ROA/ROE, keep true accounting depreciation (use SL if SK Economic active for GAAP ratio clarity)
      const gaapRow = p.accountingMethod === 'sk_economic' ? depScenarios.straight_line.rows[t - 1] : bookRow;

      let loanInt = 0;
      let loanPrin = 0;
      let loanPay = 0;
      if (t <= p.loanTermYears && loanBal > 0.01) {
        loanInt = loanBal * costOfDebt;
        loanPay = annualLoanPmt;
        loanPrin = Math.min(loanBal, Math.max(0, loanPay - loanInt));
        loanPay = loanInt + loanPrin;
        loanBal = Math.max(0, loanBal - loanPrin);
      }
      const interestTaxShield = loanInt * taxRate;

      // Terminal salvage + CRA tax adjustment at final year
      const terminalCash = t === p.horizonYears ? p.salvageValue + cca.terminalTaxAdjustment : 0;
      const unlevFcf = ebitdaSavings * (1 - taxRate) + ccaRow.taxShield + terminalCash;
      const levEcf = unlevFcf - loanPrin - loanInt * (1 - taxRate);

      const discFcf = unlevFcf / Math.pow(1 + wacc, t);
      const discEcf = levEcf / Math.pow(1 + costOfEquity, t);
      const prevCumUndisc = cumUndiscFcf;
      const prevCumDisc = cumDiscFcf;
      cumUndiscFcf += unlevFcf;
      cumDiscFcf += discFcf;
      cumDiscEcf += discEcf;

      if (simplePaybackYears == null && cumUndiscFcf >= 0 && unlevFcf > 0) {
        simplePaybackYears = safeRound((t - 1) + Math.abs(prevCumUndisc) / unlevFcf, 2);
      }
      if (discPaybackYears == null && cumDiscFcf >= 0 && discFcf > 0) {
        discPaybackYears = safeRound((t - 1) + Math.abs(prevCumDisc) / discFcf, 2);
      }

      const avgBookAsset = Math.max(1, 0.5 * (gaapRow.opening + gaapRow.closing));
      const ebitAcct = ebitdaSavings - gaapRow.dep;
      const nopatAcct = ebitAcct * (1 - taxRate);
      const niLevAcct = (ebitAcct - loanInt) * (1 - taxRate);
      const avgBookEquity = Math.max(p.purchaseCost * 0.15, avgBookAsset - (loanBal + 0.5 * loanPrin));

      roaSum += nopatAcct / avgBookAsset;
      roeSum += niLevAcct / avgBookEquity;

      unleveredCFs.push(unlevFcf);
      leveredCFs.push(levEcf);

      schedule.push({
        year: t,
        units: r0(units),
        avoidedCustom: r2(avoidedCustom),
        ownedOpex: r2(ownedOpex),
        ebitdaSavings: r2(ebitdaSavings),
        bookDep: gaapRow.dep,
        bookClosing: gaapRow.closing,
        ccaOpening: ccaRow.openingUcc,
        ccaDeduction: ccaRow.ccaDeduction,
        ccaClosing: ccaRow.closingUcc,
        ccaTaxShield: ccaRow.taxShield,
        loanPayment: r2(loanPay),
        loanInterest: r2(loanInt),
        loanPrincipal: r2(loanPrin),
        loanEnding: r2(loanBal),
        interestTaxShield: r2(interestTaxShield),
        unleveredFcf: r2(unlevFcf),
        discountedFcf: r2(discFcf),
        cumDiscFcf: r2(cumDiscFcf),
        leveredEcf: r2(levEcf),
        discountedEcf: r2(discEcf),
        cumDiscEcf: r2(cumDiscEcf),
        accountingNetIncomeUnlev: r2(nopatAcct),
        accountingNetIncomeLev: r2(niLevAcct),
      });
    }

    const projectNpv = r2(npv(unleveredCFs, wacc));
    const projectIrr = solveIrr(unleveredCFs);
    const projectMirr = calcMirr(unleveredCFs, wacc, wacc);
    const pvInflows = unleveredCFs.slice(1).reduce((s, cf, i) => s + cf / Math.pow(1 + wacc, i + 1), 0);
    const profitabilityIndex = p.purchaseCost > 0 ? safeRound(pvInflows / p.purchaseCost, 3) : 0;

    // Compute equity NPV unconditionally from levered cash flows so KPI matches schedule[n].cumDiscEcf even at 0% down
    const equityNpv = r2(npv(leveredCFs, costOfEquity));
    const equityIrr = downPayment > 0 ? solveIrr(leveredCFs) : projectIrr;

    // Build Year-1 Annual Cost Comparison across ALL methods (IFRS SL, DB, UoP, CRA CCA, SK Economic, Custom)
    const yr1OpexTotal = p.annualUnits * p.operatingCostPerUnit + p.annualRepairs + p.annualInsurance + p.annualStorage + p.annualDowntimeCost;
    const yr1AvgFixedNonDep = p.annualRepairs + p.annualInsurance + p.annualStorage + p.annualDowntimeCost;
    const yr1VarOpex = p.annualUnits * p.operatingCostPerUnit;
    const yr1CustomTotal = p.annualUnits * p.customRatePerUnit * p.customRateOverrideMult;
    const avgAnnualLoanInterest = schedule.slice(1).reduce((s, row) => s + row.loanInterest, 0) / p.horizonYears;
    const craCrf = calcCrf(wacc, p.horizonYears);
    const pvSalvage = p.salvageValue / Math.pow(1 + wacc, p.horizonYears);
    const craAfterTaxCapRecovery = r2((p.purchaseCost - pvSalvage - cca.pvCcaTaxShieldNet) * craCrf);
    const craAfterTaxAnnualTotal = r2(Math.max(0, craAfterTaxCapRecovery + yr1OpexTotal * (1 - taxRate)));

    const methodRows = [
      {
        id: 'straight_line',
        label: 'IFRS IAS 16 — Straight-Line',
        category: 'Accounting (Book)',
        annualDepOrRecovery: depScenarios.straight_line.rows[0].dep,
        annualInterest: r2(avgAnnualLoanInterest),
        annualTotalCost: r2(depScenarios.straight_line.rows[0].dep + avgAnnualLoanInterest + yr1OpexTotal),
        note: 'Equal book depreciation each year over useful life to salvage value.',
      },
      {
        id: 'declining_balance',
        label: `IFRS IAS 16 — Declining Balance (${depScenarios.declining_balance.rate}%)`,
        category: 'Accounting (Book)',
        annualDepOrRecovery: depScenarios.declining_balance.rows[0].dep,
        annualInterest: r2(avgAnnualLoanInterest),
        annualTotalCost: r2(depScenarios.declining_balance.rows[0].dep + avgAnnualLoanInterest + yr1OpexTotal),
        note: 'Front-loaded Year-1 book expense reflecting faster early resale drop.',
      },
      {
        id: 'units_of_production',
        label: 'IFRS IAS 16 — Units-of-Production',
        category: 'Accounting (Book)',
        annualDepOrRecovery: depScenarios.units_of_production.rows[0].dep,
        annualInterest: r2(avgAnnualLoanInterest),
        annualTotalCost: r2(depScenarios.units_of_production.rows[0].dep + avgAnnualLoanInterest + yr1OpexTotal),
        note: `Matches depreciation to actual annual ${p.unitBasis} worked.`,
      },
      {
        id: 'sk_economic',
        label: 'SK Guide Economic Cost (Capital Recovery)',
        category: 'Economic Decision',
        annualDepOrRecovery: depScenarios.sk_economic.capitalRecoveryAnnual,
        annualInterest: 0, // Opportunity + financing interest is embedded in CRF capital recovery!
        annualTotalCost: r2(depScenarios.sk_economic.capitalRecoveryAnnual + yr1OpexTotal),
        note: `Includes opportunity cost of tied-up capital at ${(wacc * 100).toFixed(2)}% CRF (zero double-counting).`,
      },
      {
        id: 'cra_tax',
        label: `CRA Tax CCA Class ${cca.ccaClass} (After-Tax EAC)`,
        category: 'Canadian Tax Filing',
        annualDepOrRecovery: craAfterTaxCapRecovery,
        annualInterest: 0,
        annualTotalCost: craAfterTaxAnnualTotal,
        note: `After-tax equiv. annual cost: capital recovery less net PV CCA shield ($${cca.pvCcaTaxShieldNet.toLocaleString('en-CA', { maximumFractionDigits: 0 })}) + after-tax opex. Yr 1 CCA ${cca.firstYearRule === 'aiip_rii' ? '(Bill C-15 RII 1.5x)' : '(Half-Year 50%)'}: $${cca.rows[0].ccaDeduction.toLocaleString('en-CA', { maximumFractionDigits: 0 })} (shield $${cca.rows[0].taxShield.toLocaleString('en-CA', { maximumFractionDigits: 0 })}).`,
      },
      {
        id: 'custom_hire',
        label: 'Custom-Hire / Bare Benchmark',
        category: 'Market Alternative',
        annualDepOrRecovery: 0,
        annualInterest: 0,
        annualTotalCost: r2(yr1CustomTotal),
        note: `Zero capital risk; $${(p.customRatePerUnit * p.customRateOverrideMult).toFixed(2)}/${p.unitBasis === 'hours' ? 'hr' : 'ac'}.`,
      },
    ].map((m) => ({
      ...m,
      costPerUnit: r2(m.annualTotalCost / Math.max(1, p.annualUnits)),
      deltaVsCustomAnnual: r2(yr1CustomTotal - m.annualTotalCost),
    }));

    return {
      wacc,
      computedWacc,
      downPayment: r2(downPayment),
      loanPrincipal: r2(loanPrincipal),
      annualLoanPmt: r2(annualLoanPmt),
      projectNpv,
      projectIrr,
      projectMirr,
      profitabilityIndex,
      simplePaybackYears,
      discPaybackYears,
      avgRoaPct: r2((roaSum / p.horizonYears) * 100),
      equityNpv,
      equityIrr,
      avgRoePct: r2((roeSum / p.horizonYears) * 100),
      cca,
      depScenarios,
      activeMethod: p.accountingMethod,
      methodRows,
      yr1CustomTotal: r2(yr1CustomTotal),
      yr1OpexTotal: r2(yr1OpexTotal),
      yr1FixedNonDep: r2(yr1AvgFixedNonDep),
      yr1VarOpex: r2(yr1VarOpex),
      schedule,
      unleveredCFs,
      leveredCFs,
    };
  }

  function solveBreakEvenUnits(p) {
    const unitMargin = p.customRatePerUnit * p.customRateOverrideMult - p.operatingCostPerUnit;
    if (unitMargin <= 0.01) return null;

    const evalAt = (u) => {
      const testP = Object.assign({}, p, { annualUnits: u, waccOverridePct: null });
      return evaluateCore(testP).projectNpv;
    };

    const npvLo = evalAt(1);
    const maxSearch = Math.max(50000, p.annualUnits * 15);
    const npvHi = evalAt(maxSearch);
    if (!Number.isFinite(npvLo) || !Number.isFinite(npvHi)) return null;
    if (npvLo >= 0) return 1;
    if (npvHi < 0) return null;

    let lo = 1;
    let hi = maxSearch;
    for (let i = 0; i < 45; i += 1) {
      const mid = 0.5 * (lo + hi);
      const val = evalAt(mid);
      if (!Number.isFinite(val)) break;
      if (Math.abs(val) < 15 || hi - lo < 0.5) return Math.round(mid);
      if (val < 0) lo = mid;
      else hi = mid;
    }
    return Math.round(0.5 * (lo + hi));
  }

  function buildSensitivityMatrix(p, baseResult) {
    const rateDeltas = [-0.02, -0.01, 0, 0.01, 0.02];
    const mults = [0.80, 0.90, 1.00, 1.10, 1.20];
    const rows = rateDeltas.map((dR) => {
      const r = Math.max(0.005, baseResult.wacc + dR);
      const cells = mults.map((m) => {
        const sp = Object.assign({}, p, {
          waccOverridePct: r * 100,
          customRateOverrideMult: m,
        });
        const res = evaluateCore(sp);
        return {
          discountRatePct: r2(r * 100),
          rateDeltaPct: r2(dR * 100),
          utilMultPct: Math.round((m - 1) * 100),
          projectNpv: res.projectNpv,
          equityNpv: res.equityNpv,
          isBase: dR === 0 && m === 1.0,
        };
      });
      return {
        rateDeltaPct: r2(dR * 100),
        discountRatePct: r2(r * 100),
        cells,
      };
    });
    return { rateDeltas, mults, rows };
  }

  function evaluateEquipmentBudget(rawParams) {
    const p = sanitizeParams(rawParams);
    const core = evaluateCore(p);
    const breakEvenUnits = solveBreakEvenUnits(p);
    const skEcoRow = core.methodRows.find((m) => m.id === 'sk_economic');
    const unitMargin = p.customRatePerUnit - p.operatingCostPerUnit;
    const economicBreakEvenUnits = (unitMargin > 0.01 && skEcoRow)
      ? Math.round((skEcoRow.annualDepOrRecovery + core.yr1FixedNonDep) / unitMargin)
      : null;
    const acctRow = core.methodRows.find((m) => m.id === p.accountingMethod) || core.methodRows[0];
    const accountingBreakEvenUnits = (unitMargin > 0.01 && acctRow)
      ? Math.round((acctRow.annualDepOrRecovery + acctRow.annualInterest + core.yr1FixedNonDep) / unitMargin)
      : null;

    const sensitivityMatrix = buildSensitivityMatrix(p, core);
    const optimalLifeWarning = p.horizonYears > p.guideMeta.optimalLifeYears
      ? `Horizon (${p.horizonYears} yrs) exceeds SK Guide optimal life (${p.guideMeta.optimalLifeYears} yrs to 1/3 salvage). Verify elevated repair budgets.`
      : null;

    let verdict = 'BORDERLINE — REVIEW TIMELINESS';
    let verdictTone = 'warning';
    if (core.projectNpv > 5000) {
      verdict = 'BUY / OWN (Positive Project NPV)';
      verdictTone = 'success';
    } else if (core.projectNpv < -5000) {
      verdict = 'CUSTOM-HIRE / WAIT (Negative NPV)';
      verdictTone = 'error';
    }

    return {
      params: p,
      ...core,
      breakEvenUnits,
      economicBreakEvenUnits,
      accountingBreakEvenUnits,
      sensitivityMatrix,
      optimalLifeWarning,
      verdict,
      verdictTone,
      disclaimer: 'Indicative financial planning estimates only — CRA CCA tax shields, IFRS/ASPE accounting schedules, NPV, and IRR projections do not constitute CPA tax, accounting, or lending advice. Confirm actual CCA classes, Bill C-15 RII eligibility, and depreciation policies with a licensed CPA.',
    };
  }

  /**
   * Render clean inline responsive SVG chart:
   * - Cumulative Discounted Project FCF & Levered ECF
   * - CRA Ending UCC vs. IFRS Book Value
   */
  function renderEquipmentChartSvg(result, isDark) {
    const rows = (result && result.schedule) || [];
    if (!rows.length) return '';
    const W = 820;
    const H = 388;
    const padL = 74;
    const padR = 98;
    const plotW = W - padL - padR;

    const p1Top = 34;
    const p1H = 186;
    const p1Bot = p1Top + p1H;
    const dividerY = 232;
    const p2Top = 252;
    const p2H = 104;
    const p2Bot = p2Top + p2H;

    const niceStep = (raw) => {
      const r = Math.max(1, raw);
      const exp = Math.floor(Math.log10(r));
      const f = r / Math.pow(10, exp);
      let nf = 10;
      if (f <= 1) nf = 1;
      else if (f <= 2) nf = 2;
      else if (f <= 2.5) nf = 2.5;
      else if (f <= 5) nf = 5;
      return nf * Math.pow(10, exp);
    };

    const cfVals = rows.flatMap((r) => [Number(r.cumDiscFcf) || 0, Number(r.cumDiscEcf) || 0, 0]);
    const rawMinCf = Math.min(...cfVals);
    const rawMaxCf = Math.max(...cfVals);
    const cfStep = niceStep((rawMaxCf - rawMinCf) / 4 || 1000);
    const minCf = Math.floor(rawMinCf / cfStep) * cfStep;
    let maxCf = Math.ceil(rawMaxCf / cfStep) * cfStep;
    if (maxCf <= minCf) maxCf = minCf + cfStep * 4;
    const cfSpan = Math.max(1000, maxCf - minCf);

    const rawMaxBook = Math.max(1000, ...rows.flatMap((r) => [Number(r.bookClosing) || 0, Number(r.ccaClosing) || 0]));
    const bookStep = niceStep(rawMaxBook / 2);
    const maxBook = Math.ceil(rawMaxBook / bookStep) * bookStep;
    const n = Math.max(1, rows.length - 1);

    const xAt = (yr) => padL + (yr / n) * plotW;
    const yCf = (v) => p1Top + p1H - ((v - minCf) / cfSpan) * p1H;
    const yBook = (v) => p2Top + p2H - (v / maxBook) * p2H;

    const cardBg = isDark ? '#141210' : '#FFFFFF';
    const gridCol = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(40,57,47,0.10)';
    const divCol = isDark ? 'rgba(245,245,244,0.12)' : 'rgba(40,57,47,0.12)';
    const txtCol = isDark ? '#D6D3D1' : '#2E4035';
    const mutedCol = isDark ? '#A8A29E' : '#5E7266';
    const zeroCol = isDark ? 'rgba(226,232,240,0.68)' : 'rgba(51,65,85,0.62)';
    const projCol = isDark ? '#34D399' : '#15803D';
    const lossCol = isDark ? '#F87171' : '#DC2626';
    const eqCol = isDark ? '#FB923C' : '#EA580C';
    const uccCol = isDark ? '#FBBF24' : '#B45309';
    const bookCol = isDark ? '#A78BFA' : '#6D28D9';
    const pillBg = isDark ? '#1C1917' : '#F1F5F9';

    const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const pathFor = (fn) => rows.map((r, i) => `${i === 0 ? 'M' : 'L'}${xAt(r.year).toFixed(1)} ${fn(r).toFixed(1)}`).join(' ');
    const projPath = pathFor((r) => yCf(Number(r.cumDiscFcf) || 0));
    const eqPath = pathFor((r) => yCf(Number(r.cumDiscEcf) || 0));
    const uccPath = pathFor((r) => yBook(Number(r.ccaClosing) || 0));
    const bookPath = pathFor((r) => yBook(Number(r.bookClosing) || 0));

    const fmtK = (v, signed = false) => {
      const sign = v < 0 ? '-' : (signed && v > 0 ? '+' : '');
      const a = Math.abs(v);
      if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(a % 1e6 === 0 ? 1 : 2)}M`;
      if (a >= 1e3) return `${sign}$${Math.round(a / 1e3)}k`;
      return `${sign}$${Math.round(a)}`;
    };

    const yZero = yCf(0);

    // Augmented points for exact $0-interpolated Project FCF above/below shading
    const augPts = [];
    for (let i = 0; i < rows.length; i += 1) {
      const cur = rows[i];
      const curY = Number(cur.year) || 0;
      const curV = Number(cur.cumDiscFcf) || 0;
      if (i > 0) {
        const prev = rows[i - 1];
        const prevY = Number(prev.year) || 0;
        const prevV = Number(prev.cumDiscFcf) || 0;
        if ((prevV < 0 && curV > 0) || (prevV > 0 && curV < 0)) {
          const frac = (0 - prevV) / (curV - prevV);
          augPts.push({ x: xAt(prevY + frac * (curY - prevY)), v: 0 });
        }
      }
      augPts.push({ x: xAt(curY), v: curV });
    }
    const buildSplitArea = (pts, isAbove) => {
      const out = [];
      let seg = [];
      const flush = () => {
        if (seg.length >= 2) {
          const d = [
            `M${seg[0].x.toFixed(1)} ${yZero.toFixed(1)}`,
            ...seg.map((p) => `L${p.x.toFixed(1)} ${yCf(p.v).toFixed(1)}`),
            `L${seg[seg.length - 1].x.toFixed(1)} ${yZero.toFixed(1)}`,
            'Z',
          ].join(' ');
          out.push(d);
        }
        seg = [];
      };
      for (const p of pts) {
        const inZone = isAbove ? p.v >= 0 : p.v <= 0;
        if (inZone) {
          seg.push(p);
        } else {
          flush();
        }
        if (p.v === 0 && seg.length >= 2) {
          flush();
          seg.push(p);
        }
      }
      flush();
      return out;
    };
    const posAreas = buildSplitArea(augPts, true)
      .map((d) => `<path d="${d}" fill="${projCol}" fill-opacity="${isDark ? '0.13' : '0.12'}" pointer-events="none"/>`)
      .join('');
    const negAreas = buildSplitArea(augPts, false)
      .map((d) => `<path d="${d}" fill="${lossCol}" fill-opacity="${isDark ? '0.12' : '0.10'}" pointer-events="none"/>`)
      .join('');

    // Panel 1 grid & Y-axis ticks on exact niceStep multiples (left only)
    const tickVals = [];
    const maxTickCount = 8;
    const rawStepCount = Math.round(cfSpan / cfStep);
    const drawStep = rawStepCount > maxTickCount ? cfStep * Math.ceil(rawStepCount / 5) : cfStep;
    const startTick = Math.ceil(minCf / drawStep) * drawStep;
    for (let v = startTick; v <= maxCf + drawStep * 0.01; v += drawStep) {
      tickVals.push(Math.abs(v) < 1 ? 0 : v);
    }
    const hasZeroTick = tickVals.some((v) => Math.abs(v) < drawStep * 0.04);
    const p1Ticks = tickVals.map((vL) => {
      const y = yCf(vL);
      const isZero = Math.abs(vL) < drawStep * 0.04;
      const nearZeroPill = !hasZeroTick && Math.abs(y - yZero) < 15;
      const lbl = isZero
        ? ''
        : (nearZeroPill ? '' : `<text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="${mutedCol}">${fmtK(vL)}</text>`);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${gridCol}" stroke-width="1"/>${lbl}`;
    }).join('');

    const zeroPill = (yZero >= p1Top && yZero <= p1Bot)
      ? `<rect x="${padL - 36}" y="${(yZero - 8).toFixed(1)}" width="28" height="15" rx="4" fill="${pillBg}" stroke="${zeroCol}" stroke-width="0.8"/>
         <text x="${padL - 22}" y="${(yZero + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="${zeroCol}">$0</text>`
      : '';
    const breakEvenMicro = (yZero >= p1Top + 14 && yZero <= p1Bot - 10)
      ? `<text x="${padL + 6}" y="${(yZero - 5).toFixed(1)}" font-size="8.8" font-weight="600" fill="${mutedCol}" opacity="0.9">Break-Even</text>`
      : '';
    const zeroLine = `<line x1="${padL}" y1="${yZero.toFixed(1)}" x2="${W - padR}" y2="${yZero.toFixed(1)}" stroke="${zeroCol}" stroke-width="1.25" stroke-dasharray="4 3" pointer-events="none"/>${zeroPill}${breakEvenMicro}`;

    // Payback vertical line, intersection dot & rounded pill badge
    const pbYr = result && result.discPaybackYears;
    let paybackHtml = '';
    if (pbYr != null && Number.isFinite(pbYr) && pbYr > 0 && pbYr <= n) {
      const pbX = xAt(pbYr);
      const badgeW = 92;
      const badgeH = 18;
      const badgeX = Math.max(padL + 4, Math.min(W - padR - badgeW - 4, pbX - badgeW / 2));
      const badgeY = p1Top + 3;
      paybackHtml = [
        `<line x1="${pbX.toFixed(1)}" y1="${(badgeY + badgeH).toFixed(1)}" x2="${pbX.toFixed(1)}" y2="${p1Bot.toFixed(1)}" stroke="${projCol}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.8" pointer-events="none"/>`,
        `<circle cx="${pbX.toFixed(1)}" cy="${yZero.toFixed(1)}" r="4.5" fill="${projCol}" stroke="${cardBg}" stroke-width="2" pointer-events="none"/>`,
        `<rect x="${badgeX.toFixed(1)}" y="${badgeY.toFixed(1)}" width="${badgeW}" height="${badgeH}" rx="9" fill="${isDark ? 'rgba(52,211,153,0.16)' : 'rgba(21,128,61,0.11)'}" stroke="${projCol}" stroke-width="0.9" pointer-events="none"/>`,
        `<text x="${(badgeX + badgeW / 2).toFixed(1)}" y="${(badgeY + 12.2).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${projCol}" pointer-events="none">Payback ~${Number(pbYr).toFixed(1)} yr</text>`,
      ].join('');
    }

    // Panel 1 right-margin Year-N end-of-line callouts (collision-avoided)
    const lastRow = rows[rows.length - 1];
    const p1Labels = [
      { label: fmtK(Number(lastRow.cumDiscFcf) || 0, true), y: yCf(Number(lastRow.cumDiscFcf) || 0), col: projCol },
      { label: fmtK(Number(lastRow.cumDiscEcf) || 0, true), y: yCf(Number(lastRow.cumDiscEcf) || 0), col: eqCol },
    ].sort((a, b) => a.y - b.y);
    if (p1Labels[1].y - p1Labels[0].y < 16) {
      const mid = (p1Labels[0].y + p1Labels[1].y) / 2;
      p1Labels[0].y = mid - 8;
      p1Labels[1].y = mid + 8;
    }
    p1Labels.forEach((l) => {
      l.y = Math.max(p1Top + 10, Math.min(p1Bot - 6, l.y));
    });
    const p1EndCallouts = p1Labels
      .map((l) => `<text x="${W - padR + 10}" y="${(l.y + 3.5).toFixed(1)}" font-size="10.5" font-weight="700" fill="${l.col}">${l.label}</text>`)
      .join('');

    // Panel 2 grid & Y-axis ticks ($0, 50%, 100%)
    const p2Ticks = [0, 0.5, 1].map((t) => {
      const v = t * maxBook;
      const y = yBook(v);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${gridCol}" stroke-width="1"/>
              <text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="${mutedCol}">${fmtK(v)}</text>`;
    }).join('');

    // Tax deferral gap polygon between IFRS Book Value (top) and CRA Ending UCC (bottom)
    const taxGapPts = [
      ...rows.map((r) => `${xAt(r.year).toFixed(1)},${yBook(Number(r.bookClosing) || 0).toFixed(1)}`),
      ...[...rows].reverse().map((r) => `${xAt(r.year).toFixed(1)},${yBook(Number(r.ccaClosing) || 0).toFixed(1)}`),
    ].join(' ');
    const taxGapPoly = `<polygon points="${taxGapPts}" fill="${uccCol}" fill-opacity="${isDark ? '0.10' : '0.09'}" pointer-events="none"/>`;

    // Panel 2 right-margin Year-N end-of-line callouts (collision-avoided)
    const p2Labels = [
      { label: `Book ${fmtK(Number(lastRow.bookClosing) || 0)}`, y: yBook(Number(lastRow.bookClosing) || 0), col: bookCol },
      { label: `UCC ${fmtK(Number(lastRow.ccaClosing) || 0)}`, y: yBook(Number(lastRow.ccaClosing) || 0), col: uccCol },
    ].sort((a, b) => a.y - b.y);
    if (p2Labels[1].y - p2Labels[0].y < 15) {
      const mid = (p2Labels[0].y + p2Labels[1].y) / 2;
      p2Labels[0].y = mid - 7.5;
      p2Labels[1].y = mid + 7.5;
    }
    p2Labels.forEach((l) => {
      l.y = Math.max(p2Top + 10, Math.min(p2Bot - 4, l.y));
    });
    const p2EndCallouts = p2Labels
      .map((l) => `<text x="${W - padR + 10}" y="${(l.y + 3.5).toFixed(1)}" font-size="10" font-weight="700" fill="${l.col}">${l.label}</text>`)
      .join('');

    // Shared X-axis labels aligned below Panel 2
    const xTicks = rows.filter((r) => rows.length <= 14 || r.year % 2 === 0 || r.year === n).map((r) => (
      `<text x="${xAt(r.year).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${mutedCol}">Y${r.year}</text>`
    )).join('');

    // Synchronized crosshair hit strips spanning BOTH panels
    const stepW = rows.length > 1 ? plotW / (rows.length - 1) : plotW;
    const hitH = p2Bot - p1Top;
    const hitStrips = rows.map((r) => {
      const cx = xAt(r.year);
      const rx = Math.max(padL, cx - stepW / 2);
      const rw = Math.min(W - padR, cx + stepW / 2) - rx;
      const tipJson = escAttr(JSON.stringify({
        year: r.year,
        proj: Number(r.cumDiscFcf) || 0,
        eq: Number(r.cumDiscEcf) || 0,
        ucc: Number(r.ccaClosing) || 0,
        book: Number(r.bookClosing) || 0,
        paidBack: (Number(r.cumDiscFcf) || 0) >= 0,
      }));
      return `<rect class="equip-chart-hit" x="${rx.toFixed(1)}" y="${p1Top}" width="${Math.max(10, rw).toFixed(1)}" height="${hitH}" data-eq-tip="${tipJson}" />`;
    }).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" class="equip-chart-svg" role="img" aria-label="2-panel chart comparing cumulative discounted cash flow break-even and machine book value versus CRA tax write-off pool">
        <text x="${padL}" y="18" font-size="10.5" font-weight="700" fill="${txtCol}">1. Cash Flow &amp; Break-Even (Today&apos;s $)</text>
        <text x="${W - padR}" y="18" text-anchor="end" font-size="9.5" fill="${mutedCol}">Red = Paying Off · Green = Net Profit</text>
        ${p1Ticks}
        ${negAreas}
        ${posAreas}
        ${zeroLine}
        ${paybackHtml}
        <path d="${projPath}" fill="none" stroke="${projCol}" stroke-width="2.8" stroke-linecap="round" pointer-events="none"/>
        <path d="${eqPath}" fill="none" stroke="${eqCol}" stroke-width="2.3" stroke-dasharray="7 4" stroke-linecap="round" pointer-events="none"/>
        ${rows.map((r) => `<circle cx="${xAt(r.year).toFixed(1)}" cy="${yCf(Number(r.cumDiscFcf) || 0).toFixed(1)}" r="3.4" fill="${projCol}" pointer-events="none"/>`).join('')}
        ${rows.map((r) => {
          const cx = xAt(r.year);
          const cy = yCf(Number(r.cumDiscEcf) || 0);
          const s = 3.8;
          return `<polygon points="${cx.toFixed(1)},${(cy - s).toFixed(1)} ${(cx + s).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + s).toFixed(1)} ${(cx - s).toFixed(1)},${cy.toFixed(1)}" fill="${cardBg}" stroke="${eqCol}" stroke-width="1.8" pointer-events="none"/>`;
        }).join('')}
        ${p1EndCallouts}

        <line x1="${padL}" y1="${dividerY}" x2="${W - padR}" y2="${dividerY}" stroke="${divCol}" stroke-width="1" pointer-events="none"/>
        <text x="${padL}" y="244" font-size="10.5" font-weight="700" fill="${txtCol}">2. Machine Value vs. Tax Pool Remaining</text>
        <text x="${W - padR}" y="244" text-anchor="end" font-size="9.5" fill="${mutedCol}">Shaded = Accelerated CRA Tax Write-Off</text>
        ${p2Ticks}
        ${taxGapPoly}
        <path d="${bookPath}" fill="none" stroke="${bookCol}" stroke-width="2.0" stroke-dasharray="3 3" pointer-events="none"/>
        <path d="${uccPath}" fill="none" stroke="${uccCol}" stroke-width="2.1" stroke-dasharray="6 3" pointer-events="none"/>
        ${rows.map((r) => `<circle cx="${xAt(r.year).toFixed(1)}" cy="${yBook(Number(r.bookClosing) || 0).toFixed(1)}" r="2.1" fill="${bookCol}" pointer-events="none"/>`).join('')}
        ${rows.map((r) => `<circle cx="${xAt(r.year).toFixed(1)}" cy="${yBook(Number(r.ccaClosing) || 0).toFixed(1)}" r="2.1" fill="${uccCol}" pointer-events="none"/>`).join('')}
        ${p2EndCallouts}

        ${xTicks}
        ${hitStrips}
      </svg>
    `;
  }

  const API = {
    CCA_CLASSES,
    SK_DEPRECIATION_GUIDE,
    getPresets,
    calcPmt,
    calcCrf,
    npv,
    solveIrr,
    calcMirr,
    buildCcaSchedule,
    buildDepreciationScenarios,
    evaluateEquipmentBudget,
    renderEquipmentChartSvg,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = API;
  }
  root.BalerEquipmentNPV = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
