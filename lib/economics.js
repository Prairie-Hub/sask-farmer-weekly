// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Deterministic, independently verifiable Saskatchewan Farm Economics Engine.
// Dual Browser (window.BalerEconomics) + Node.js (module.exports) module.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BalerEconomics = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LB_PER_METRIC_TONNE = 2204.62262;

  const FERTILIZER_CATALOG = {
    urea: { code: 'urea', name: 'Urea (46-0-0)', nPct: 46, pPct: 0, kPct: 0, sPct: 0, primary: 'N' },
    uan: { code: 'uan', name: 'UAN 28% (28-0-0)', nPct: 28, pPct: 0, kPct: 0, sPct: 0, primary: 'N' },
    map: { code: 'map', name: 'MAP (11-52-0)', nPct: 11, pPct: 52, kPct: 0, sPct: 0, primary: 'P' },
    dap: { code: 'dap', name: 'DAP (18-46-0)', nPct: 18, pPct: 46, kPct: 0, sPct: 0, primary: 'P' },
    ams: { code: 'ams', name: 'Ammonium Sulphate (21-0-0-24)', nPct: 21, pPct: 0, kPct: 0, sPct: 24, primary: 'S' },
    potash: { code: 'potash', name: 'Potash / MOP (0-0-60)', nPct: 0, pPct: 0, kPct: 60, sPct: 0, primary: 'K' },
    custom: { code: 'custom', name: 'Custom Blend', nPct: 0, pPct: 0, kPct: 0, sPct: 0, primary: 'Total' },
  };

  function num(val, fallback = 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function nonNeg(val, fallback = 0) {
    return Math.max(0, num(val, fallback));
  }

  function round2(v) {
    return Math.round((num(v, 0) + Number.EPSILON) * 100) / 100;
  }

  function round3(v) {
    return Math.round((num(v, 0) + Number.EPSILON) * 1000) / 1000;
  }

  /**
   * A. CROP BREAK-EVEN CALCULATOR
   * Clearly distinguishes Operating Margin from Net Farm Income.
   */
  function calculateCropBreakEven(raw = {}) {
    const cropType = String(raw.cropType || 'Canola').trim() || 'Canola';
    const acres = Math.max(0.01, nonNeg(raw.acres, 640));
    const expectedYield = Math.max(0.01, nonNeg(raw.expectedYield, 42));
    const expectedPrice = nonNeg(raw.expectedPrice, 16.0);

    const seedPerAc = nonNeg(raw.seedPerAc, 78);
    const fertilizerPerAc = nonNeg(raw.fertilizerPerAc, 138);
    const chemicalPerAc = nonNeg(raw.chemicalPerAc, 62);
    const fuelPerAc = nonNeg(raw.fuelPerAc, 26);
    const machineryPerAc = nonNeg(raw.machineryPerAc, 58);
    const labourPerAc = nonNeg(raw.labourPerAc, 22);
    const landRentPerAc = nonNeg(raw.landRentPerAc, 85);
    const insurancePerAc = nonNeg(raw.insurancePerAc, 28);
    const otherPerAc = nonNeg(raw.otherPerAc, 18);

    const variableExpensesPerAc = round2(seedPerAc + fertilizerPerAc + chemicalPerAc + fuelPerAc + insurancePerAc + otherPerAc);
    const fixedExpensesPerAc = round2(machineryPerAc + labourPerAc + landRentPerAc);
    const expensePerAcre = round2(variableExpensesPerAc + fixedExpensesPerAc);
    const totalExpenses = round2(expensePerAcre * acres);

    const totalBushels = round2(expectedYield * acres);
    const expensePerBushel = round2(expensePerAcre / expectedYield);
    const breakEvenPrice = expensePerBushel;
    const breakEvenYield = expectedPrice > 0 ? round2(expensePerAcre / expectedPrice) : null;

    const expectedGrossRevenuePerAc = round2(expectedYield * expectedPrice);
    const expectedGrossRevenue = round2(expectedGrossRevenuePerAc * acres);
    const operatingMarginPerAc = round2(expectedGrossRevenuePerAc - expensePerAcre);
    const operatingMarginTotal = round2(expectedGrossRevenue - totalExpenses);
    const operatingMarginPerBu = round2(expectedPrice - expensePerBushel);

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
          const marginAc = round2(revAc - expensePerAcre);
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

    const expenseBreakdown = [
      { key: 'seed', label: 'Seed', perAc: seedPerAc, total: round2(seedPerAc * acres) },
      { key: 'fertilizer', label: 'Fertilizer', perAc: fertilizerPerAc, total: round2(fertilizerPerAc * acres) },
      { key: 'chemical', label: 'Chemical', perAc: chemicalPerAc, total: round2(chemicalPerAc * acres) },
      { key: 'fuel', label: 'Fuel', perAc: fuelPerAc, total: round2(fuelPerAc * acres) },
      { key: 'machinery', label: 'Machinery', perAc: machineryPerAc, total: round2(machineryPerAc * acres) },
      { key: 'labour', label: 'Labour', perAc: labourPerAc, total: round2(labourPerAc * acres) },
      { key: 'landRent', label: 'Land Rent', perAc: landRentPerAc, total: round2(landRentPerAc * acres) },
      { key: 'insurance', label: 'Insurance', perAc: insurancePerAc, total: round2(insurancePerAc * acres) },
      { key: 'other', label: 'Other', perAc: otherPerAc, total: round2(otherPerAc * acres) },
    ].map((item) => ({
      ...item,
      sharePct: expensePerAcre > 0 ? round2((item.perAc / expensePerAcre) * 100) : 0,
    }));

    return {
      cropType,
      acres: round2(acres),
      expectedYield: round2(expectedYield),
      expectedPrice: round2(expectedPrice),
      totalBushels,
      variableExpensesPerAc,
      fixedExpensesPerAc,
      expensePerAcre,
      totalExpenses,
      expensePerBushel,
      breakEvenPrice,
      breakEvenYield,
      expectedGrossRevenuePerAc,
      expectedGrossRevenue,
      operatingMarginPerAc,
      operatingMarginTotal,
      operatingMarginPerBu,
      expenseBreakdown,
      sensitivity,
      disclosure:
        'Operating margin equals expected gross revenue minus entered variable and fixed crop expenses. It does NOT represent net farm income (which also deducts unpaid owner draw, income taxes, corporate overhead, and principal debt payments).',
    };
  }

  /**
   * B. FERTILIZER ECONOMICS CALCULATOR
   * Uses actual product N-P-K-S nutrient analysis and user-entered application rate.
   */
  function calculateFertilizerEconomics(raw = {}) {
    const code = String(raw.productCode || 'urea').toLowerCase();
    const base = FERTILIZER_CATALOG[code] || FERTILIZER_CATALOG.custom;

    const isCustom = code === 'custom' || !FERTILIZER_CATALOG[code];
    const nPct = Math.min(100, nonNeg(isCustom ? raw.nPct : (raw.nPct !== undefined ? raw.nPct : base.nPct), base.nPct));
    const pPct = Math.min(100, nonNeg(isCustom ? raw.pPct : (raw.pPct !== undefined ? raw.pPct : base.pPct), base.pPct));
    const kPct = Math.min(100, nonNeg(isCustom ? raw.kPct : (raw.kPct !== undefined ? raw.kPct : base.kPct), base.kPct));
    const sPct = Math.min(100, nonNeg(isCustom ? raw.sPct : (raw.sPct !== undefined ? raw.sPct : base.sPct), base.sPct));

    const costPerTonne = nonNeg(raw.costPerTonne, 1013);
    const applicationRateLbAc = nonNeg(raw.applicationRateLbAc, 180);

    const totalNutrientPct = round2(nPct + pPct + kPct + sPct);
    const nLbPerTonne = round2(LB_PER_METRIC_TONNE * (nPct / 100));
    const pLbPerTonne = round2(LB_PER_METRIC_TONNE * (pPct / 100));
    const kLbPerTonne = round2(LB_PER_METRIC_TONNE * (kPct / 100));
    const sLbPerTonne = round2(LB_PER_METRIC_TONNE * (sPct / 100));
    const totalNutrientLbPerTonne = round2(nLbPerTonne + pLbPerTonne + kLbPerTonne + sLbPerTonne);

    const costPerLbProduct = round3(costPerTonne / LB_PER_METRIC_TONNE);
    const costPerLbTotalNutrient = totalNutrientLbPerTonne > 0 ? round3(costPerTonne / totalNutrientLbPerTonne) : null;
    const costPerLbN = nLbPerTonne > 0 ? round3(costPerTonne / nLbPerTonne) : null;
    const costPerLbP = pLbPerTonne > 0 ? round3(costPerTonne / pLbPerTonne) : null;
    const costPerLbK = kLbPerTonne > 0 ? round3(costPerTonne / kLbPerTonne) : null;
    const costPerLbS = sLbPerTonne > 0 ? round3(costPerTonne / sLbPerTonne) : null;

    const appliedNLbAc = round2(applicationRateLbAc * (nPct / 100));
    const appliedPLbAc = round2(applicationRateLbAc * (pPct / 100));
    const appliedKLbAc = round2(applicationRateLbAc * (kPct / 100));
    const appliedSLbAc = round2(applicationRateLbAc * (sPct / 100));
    const costPerAcre = round2(applicationRateLbAc * (costPerTonne / LB_PER_METRIC_TONNE));

    return {
      productCode: base.code,
      productName: raw.productName ? String(raw.productName) : (isCustom ? `Custom (${nPct}-${pPct}-${kPct}-${sPct})` : base.name),
      analysis: `${nPct}-${pPct}-${kPct}-${sPct}`,
      nPct,
      pPct,
      kPct,
      sPct,
      totalNutrientPct,
      costPerTonne: round2(costPerTonne),
      applicationRateLbAc: round2(applicationRateLbAc),
      nLbPerTonne,
      pLbPerTonne,
      kLbPerTonne,
      sLbPerTonne,
      totalNutrientLbPerTonne,
      costPerLbProduct,
      costPerLbTotalNutrient,
      costPerLbN,
      costPerLbP,
      costPerLbK,
      costPerLbS,
      appliedNLbAc,
      appliedPLbAc,
      appliedKLbAc,
      appliedSLbAc,
      costPerAcre,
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
   * C. CROP ROTATION ECONOMICS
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
        'Rotation economics assume entered yields, prices, and per-acre expenses independently by crop year. Agronomic rotational benefits (clubroot/disease breaks, pulse nitrogen fixation credits, herbicide group rotation) are not automatically priced unless reflected in your entered costs/yields.',
    };
  }

  /**
   * D. MACHINERY OWNERSHIP VS RENTAL / CUSTOM WORK
   */
  function calculateMachineryOwnVsRent(raw = {}) {
    const purchaseCost = nonNeg(raw.purchaseCost, 420000);
    const salvageValue = Math.min(purchaseCost, nonNeg(raw.salvageValue, 160000));
    const usefulLifeYears = Math.max(1, nonNeg(raw.usefulLifeYears, 8));
    const interestRatePct = nonNeg(raw.interestRatePct, 6.5);
    const annualMaintenance = nonNeg(raw.annualMaintenance, 12500);
    const annualInsurance = nonNeg(raw.annualInsurance, 4200);
    const annualStorage = nonNeg(raw.annualStorage, 2400);
    const operatingCostPerUnit = nonNeg(raw.operatingCostPerUnit, 75);
    const annualUsage = Math.max(1, nonNeg(raw.annualUsage, 300));
    const usageUnit = raw.usageUnit === 'acres' ? 'acres' : 'hours';
    const rentalRatePerUnit = nonNeg(raw.rentalRatePerUnit, 290);
    const rentalFixedFee = nonNeg(raw.rentalFixedFee, 1500);

    const annualDepreciation = round2((purchaseCost - salvageValue) / usefulLifeYears);
    const averageInvestment = (purchaseCost + salvageValue) / 2;
    const annualFinancingCost = round2(averageInvestment * (interestRatePct / 100));
    const totalAnnualFixedOwnership = round2(annualDepreciation + annualFinancingCost + annualMaintenance + annualInsurance + annualStorage);
    const totalAnnualOperatingOwnership = round2(operatingCostPerUnit * annualUsage);
    const totalAnnualOwnership = round2(totalAnnualFixedOwnership + totalAnnualOperatingOwnership);
    const ownershipCostPerUnit = round2(totalAnnualOwnership / annualUsage);

    const totalAnnualRental = round2(rentalRatePerUnit * annualUsage + rentalFixedFee);
    const rentalCostPerUnit = round2(totalAnnualRental / annualUsage);

    const annualAdvantageOwn = round2(totalAnnualRental - totalAnnualOwnership);
    const recommendation =
      annualAdvantageOwn > 0
        ? `Ownership saves $${annualAdvantageOwn.toLocaleString('en-CA', { minimumFractionDigits: 2 })}/yr vs rental at ${annualUsage} ${usageUnit}/yr.`
        : annualAdvantageOwn < 0
          ? `Rental / custom work saves $${Math.abs(annualAdvantageOwn).toLocaleString('en-CA', { minimumFractionDigits: 2 })}/yr vs ownership at ${annualUsage} ${usageUnit}/yr.`
          : 'Ownership and rental break even at this annual usage.';

    const netRateSpread = rentalRatePerUnit - operatingCostPerUnit;
    const breakEvenUsage =
      netRateSpread > 0 ? round2(Math.max(0, (totalAnnualFixedOwnership - rentalFixedFee) / netRateSpread)) : null;

    const scenarios = [0.75, 1.0, 1.25].map((mult) => {
      const u = round2(annualUsage * mult);
      const ownTotal = round2(totalAnnualFixedOwnership + operatingCostPerUnit * u);
      const rentTotal = round2(rentalFixedFee + rentalRatePerUnit * u);
      return {
        label: `${Math.round(mult * 100)}% Usage (${u} ${usageUnit})`,
        usage: u,
        ownershipTotal: ownTotal,
        ownershipPerUnit: round2(ownTotal / u),
        rentalTotal: rentTotal,
        rentalPerUnit: round2(rentTotal / u),
        cheaperOption: ownTotal <= rentTotal ? 'Ownership' : 'Rental / Custom',
      };
    });

    return {
      usageUnit,
      annualUsage: round2(annualUsage),
      annualDepreciation,
      annualFinancingCost,
      annualMaintenance: round2(annualMaintenance),
      annualInsurance: round2(annualInsurance),
      annualStorage: round2(annualStorage),
      totalAnnualFixedOwnership,
      totalAnnualOperatingOwnership,
      totalAnnualOwnership,
      ownershipCostPerUnit,
      totalAnnualRental,
      rentalCostPerUnit,
      annualAdvantageOwn,
      breakEvenUsage,
      recommendation,
      scenarios,
    };
  }

  /**
   * E. ANNUAL FARM CASH FLOW PLANNER (Quarterly Saskatchewan Seasonal Profile)
   */
  function calculateFarmCashFlow(raw = {}) {
    const openingCash = num(raw.openingCash, 50000);
    const expectedGrainSales = nonNeg(raw.expectedGrainSales, 840000);
    const inputPrepayments = nonNeg(raw.inputPrepayments, 180000);
    const operatingExpenses = nonNeg(raw.operatingExpenses, 240000);
    const loanPayments = nonNeg(raw.loanPayments, 96000);
    const landRent = nonNeg(raw.landRent, 120000);
    const machineryCosts = nonNeg(raw.machineryCosts, 72000);

    // Typical SK seasonal distribution weights (Q1 Winter, Q2 Seeding/Spray, Q3 Harvest, Q4 Fall Delivery)
    const quarters = [
      { key: 'Q1', label: 'Q1 (Jan–Mar · Winter / Prepay)', salesW: 0.25, prepayW: 0.65, opW: 0.10, loanW: 0.25, rentW: 0.0, machW: 0.20 },
      { key: 'Q2', label: 'Q2 (Apr–Jun · Seeding & Spray)', salesW: 0.15, prepayW: 0.35, opW: 0.45, loanW: 0.25, rentW: 0.50, machW: 0.30 },
      { key: 'Q3', label: 'Q3 (Jul–Sep · Harvest)', salesW: 0.20, prepayW: 0.0, opW: 0.35, loanW: 0.25, rentW: 0.0, machW: 0.35 },
      { key: 'Q4', label: 'Q4 (Oct–Dec · Fall Delivery)', salesW: 0.40, prepayW: 0.0, opW: 0.10, loanW: 0.25, rentW: 0.50, machW: 0.15 },
    ];

    let running = openingCash;
    let lowestBalance = openingCash;
    const periods = quarters.map((q) => {
      const grainSales = round2(expectedGrainSales * q.salesW);
      const prepay = round2(inputPrepayments * q.prepayW);
      const op = round2(operatingExpenses * q.opW);
      const loan = round2(loanPayments * q.loanW);
      const rent = round2(landRent * q.rentW);
      const mach = round2(machineryCosts * q.machW);
      const totalOutflow = round2(prepay + op + loan + rent + mach);
      const netCashFlow = round2(grainSales - totalOutflow);
      running = round2(running + netCashFlow);
      if (running < lowestBalance) lowestBalance = running;
      return {
        quarter: q.key,
        label: q.label,
        grainSales,
        inputPrepayments: prepay,
        operatingExpenses: op,
        loanPayments: loan,
        landRent: rent,
        machineryCosts: mach,
        totalOutflow,
        netCashFlow,
        endingBalance: running,
      };
    });

    const totalInflows = round2(expectedGrainSales);
    const totalOutflows = round2(inputPrepayments + operatingExpenses + loanPayments + landRent + machineryCosts);
    const annualNetCashFlow = round2(totalInflows - totalOutflows);
    const peakOperatingLineNeeded = lowestBalance < 0 ? round2(Math.abs(lowestBalance)) : 0;

    return {
      openingCash: round2(openingCash),
      totalInflows,
      totalOutflows,
      annualNetCashFlow,
      endingCash: running,
      lowestBalance: round2(lowestBalance),
      peakOperatingLineNeeded,
      periods,
    };
  }

  function cashFlowToCsv(cf) {
    const header = [
      'Quarter',
      'Grain Sales ($)',
      'Input Prepayments ($)',
      'Operating Expenses ($)',
      'Loan Payments ($)',
      'Land Rent ($)',
      'Machinery Costs ($)',
      'Total Outflows ($)',
      'Net Cash Flow ($)',
      'Ending Balance ($)',
    ];
    const lines = [header.join(',')];
    for (const p of cf.periods || []) {
      lines.push(
        [
          `"${p.label}"`,
          p.grainSales,
          p.inputPrepayments,
          p.operatingExpenses,
          p.loanPayments,
          p.landRent,
          p.machineryCosts,
          p.totalOutflow,
          p.netCashFlow,
          p.endingBalance,
        ].join(',')
      );
    }
    lines.push(
      [
        '"ANNUAL TOTAL"',
        cf.totalInflows,
        '',
        '',
        '',
        '',
        '',
        cf.totalOutflows,
        cf.annualNetCashFlow,
        cf.endingCash,
      ].join(',')
    );
    return lines.join('\n');
  }

  /**
   * Growing Degree Days (GDD) helper for Crop Intelligence (Base 5C for SK canola/cereals).
   */
  function calculateGddSeries(dailyTemps = [], baseC = 5) {
    let cumulative = 0;
    const days = (Array.isArray(dailyTemps) ? dailyTemps : []).map((d) => {
      const tMax = num(d.highC, 0);
      const tMin = num(d.lowC, 0);
      const mean = (tMax + tMin) / 2;
      const gdd = round2(Math.max(0, mean - baseC));
      cumulative = round2(cumulative + gdd);
      return { date: d.date || '', highC: tMax, lowC: tMin, gdd, cumulativeGdd: cumulative };
    });
    return { baseC, totalGdd: cumulative, days };
  }

  return {
    LB_PER_METRIC_TONNE,
    FERTILIZER_CATALOG,
    calculateCropBreakEven,
    calculateFertilizerEconomics,
    compareFertilizerBlends,
    calculateCropRotation,
    calculateMachineryOwnVsRent,
    calculateFarmCashFlow,
    cashFlowToCsv,
    calculateGddSeries,
  };
});
