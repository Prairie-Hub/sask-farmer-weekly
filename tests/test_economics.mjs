#!/usr/bin/env node
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Comprehensive Deterministic Validation, Boundary & Regression Test Suite (Directive §10).

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const econ = require('../lib/economics.js');
const adapters = require('../lib/market-adapters.js');

// 1. Legacy Crop Break-Even Regression Test (1,000 ac known numerical example)
{
  const res = econ.calculateCropBreakEven({
    cropType: 'Canola',
    acres: 1000,
    expectedYield: 40,
    seedPerAc: 80,
    fertilizerPerAc: 140,
    chemicalPerAc: 60,
    fuelPerAc: 25,
    machineryPerAc: 55,
    labourPerAc: 20,
    landRentPerAc: 90,
    insurancePerAc: 20,
    otherPerAc: 10,
    expectedPrice: 15.0,
  });
  assert.equal(res.expensePerAcre, 500);
  assert.equal(res.totalExpenses, 500000);
  assert.equal(res.expensePerBushel, 12.5);
  assert.equal(res.breakEvenPrice, 12.5);
  assert.equal(res.breakEvenYield, 33.33);
  assert.equal(res.expectedGrossRevenue, 600000);
  assert.equal(res.operatingMarginTotal, 100000);
  assert.equal(res.operatingMarginPerAc, 100);
  assert.equal(res.operatingMarginPerBu, 2.5);
  assert.equal(res.sensitivity.length, 3);
  assert.ok(res.disclosure.includes('net farm income'));
}

// 2. Published Canola 640-Acre Reference Test (Directive Page 11 Exact Formula Reproduction)
{
  // Underlying SK Dark Brown Canola costs: Seed $85 + Fert $132 + Chem $75 + OtherVar $98 = $390 var; Fixed $165 -> Total $555/ac
  const ref = econ.calculateCropBreakEven({
    cropType: 'Canola',
    acres: 640,
    expectedYield: 42,
    expectedPrice: 16.09,
    seedPerAc: 85,
    fertilizerPerAc: 132,
    chemicalPerAc: 75,
    fuelPerAc: 26,
    insurancePerAc: 28,
    otherPerAc: 44, // 26+28+44 = 98 otherVar -> variable = 390.00
    machineryPerAc: 58,
    labourPerAc: 22,
    landRentPerAc: 85, // 58+22+85 = 165.00 fixed -> total = 555.00
  });
  assert.equal(ref.variableExpensesPerAc, 390);
  assert.equal(ref.cashFixedExpensesPerAc, 165);
  assert.equal(ref.fullEconomicCostPerAc, 555);
  assert.equal(ref.expectedGrossRevenuePerAc, 675.78);
  assert.equal(Math.round(ref.expectedGrossRevenuePerAc), 676);
  assert.equal(ref.fullEconomicBreakEvenPrice, 13.21);
  assert.equal(ref.operatingBreakEvenPrice, 9.29); // $390 / 42 = 9.2857
  assert.equal(ref.fullEconomicMarginPerAc, 120.78);
  assert.equal(Math.round(ref.fullEconomicMarginPerAc), 121);
  assert.equal(ref.fullEconomicMarginTotal, 77299.2);
  assert.equal(Math.round(ref.fullEconomicMarginTotal), 77299);
  assert.equal(ref.cashOperatingMarginPerAc, 285.78);

  // Full economic cost layer: adding owned-land opportunity cost & unpaid operator labour
  const fullEcon = econ.calculateCropBreakEven({
    cropType: 'Canola',
    acres: 640,
    expectedYield: 42,
    expectedPrice: 16.09,
    seedPerAc: 85,
    fertilizerPerAc: 132,
    chemicalPerAc: 75,
    fuelPerAc: 26,
    repairsPerAc: 14,
    insurancePerAc: 28,
    dryingStoragePerAc: 8,
    transportationPerAc: 12,
    marketingPerAc: 4,
    otherPerAc: 6,
    machineryPerAc: 58,
    labourPerAc: 10,
    landRentPerAc: 90,
    ownedPct: 50,
    ownedLandOppCostPerAc: 80,
    applyTenureSplit: true,
    unpaidLabourPerAc: 20,
    investedCapitalPerAc: 1200,
  });
  // Cash rent = 90*0.5 = 45; Owned opp = 80*0.5 = 40; Imputed = 40+20 = 60
  assert.equal(fullEcon.imputedEconomicCostsPerAc, 60);
  assert.ok(fullEcon.cashOperatingMarginPerAc > fullEcon.accountingProfitPerAc);
  assert.ok(fullEcon.accountingProfitPerAc > fullEcon.fullEconomicMarginPerAc);
  assert.equal(fullEcon.roicPct, Math.round((fullEcon.fullEconomicMarginPerAc / 1200) * 10000) / 100);
}

// 3. Fertilizer Economics: Metric $/kg, Oxide vs Elemental P & K, Delivery/Application Fees
{
  const urea = econ.calculateFertilizerEconomics({
    productCode: 'urea',
    costPerTonne: 1014.13, // ~1.00/lb N
    applicationRateLbAc: 200,
  });
  assert.equal(urea.nPct, 46);
  assert.equal(urea.appliedNLbAc, 92);
  assert.equal(urea.costPerLbN, 1.0);
  assert.equal(urea.costPerAcre, 92.0);
  assert.equal(urea.costPerKgProduct, 1.0141);
  assert.equal(urea.costPerKgN, 2.205); // 1014.13 / 460 = 2.20463

  const map = econ.calculateFertilizerEconomics({
    productCode: 'map',
    costPerTonne: 1598,
    transportHandlingPerTonne: 30,
    applicationCostPerAc: 12,
    applicationRateLbAc: 60,
  });
  assert.equal(map.analysis, '11-52-0-0');
  assert.equal(map.deliveredCostPerTonne, 1628);
  assert.equal(map.appliedPLbAc, 31.2); // P2O5
  // Elemental P = 31.2 * 0.4364 = 13.62 lb P/ac
  assert.equal(map.appliedElementalPLbAc, 13.62);
  assert.ok(map.costPerKgElementalP > map.costPerKgP2O5 * 2.2, 'Elemental P cost/kg must exceed P2O5 cost/kg by ~2.29x');
  assert.equal(map.costPerAcre, Math.round((60 * (1628 / econ.LB_PER_METRIC_TONNE) + 12) * 100) / 100);

  const potash = econ.calculateFertilizerEconomics({
    productCode: 'potash',
    costPerTonne: 808,
    applicationRateLbAc: 50,
  });
  // Elemental K = 30 lb K2O * 0.8301 = 24.90 lb K/ac
  assert.equal(potash.appliedKLbAc, 30);
  assert.equal(potash.appliedElementalKLbAc, 24.9);

  const nh3 = econ.calculateFertilizerEconomics({
    productCode: 'nh3',
    costPerTonne: 1611,
    applicationRateLbAc: 100,
  });
  assert.equal(nh3.nPct, 82);
  assert.ok(nh3.costPerLbN < urea.costPerLbN, 'NH3 at $1,611/t delivers cheaper $/lb N than Urea at $1,014/t');
}

// 4. Equal-Nutrient-Target Comparison & Custom Blend Validation (Invalid Formulations)
{
  const eq = econ.compareAtEqualNutrientTarget(
    { productCode: 'urea', costPerTonne: 1013 },
    { productCode: 'uan', costPerTonne: 685 },
    'N',
    85
  );
  assert.equal(eq.optionA.appliedNLbAc, 85);
  assert.equal(eq.optionB.appliedNLbAc, 85);
  assert.equal(eq.cheaperOption, 'Urea (46-0-0)');

  // Invalid fertilizer formulation > 100% total nutrients
  const badForm = econ.calculateFertilizerEconomics({ productCode: 'custom', nPct: 60, pPct: 50, kPct: 10, sPct: 0 });
  assert.equal(badForm.validation.valid, false);
  assert.ok(badForm.validation.errors[0].includes('cannot exceed 100%'));

  // Inconsistent blend percentages (sum = 80% != 100%)
  const badBlend = econ.evaluateCustomBlend(
    [{ productCode: 'urea', pct: 50 }, { productCode: 'map', pct: 30 }],
    { mode: 'dropdown', totalBlendRateLbAc: 200 }
  );
  assert.equal(badBlend.validation.valid, false);
  assert.ok(badBlend.validation.errors[0].includes('80%'));

  // Valid exact lb/ac blend
  const goodBlend = econ.evaluateCustomBlend(
    [{ productCode: 'urea', rateLbAc: 160 }, { productCode: 'map', rateLbAc: 55 }],
    { mode: 'exact_lb' }
  );
  assert.equal(goodBlend.validation.valid, true);
  assert.equal(goodBlend.totalProductLbAc, 215);
  assert.equal(goodBlend.appliedNLbAc, 79.65); // 160*0.46 + 55*0.11 = 73.6 + 6.05
}

// 5. Separate Fertilizer ROI Marginal Response Model (Directive §4.3)
{
  const roi = econ.calculateFertilizerRoi({
    acres: 640,
    additionalNutrientLbAc: 20,
    nutrientCostPerLb: 1.0,
    extraApplicationCostPerAc: 0,
    expectedCropPrice: 16.0,
    expectedYieldResponseBuAc: 2.5,
  });
  // Cost = $20/ac; Rev = 2.5 * $16 = $40/ac -> Net = +$20/ac (+$12,800 whole farm); BE response = 20/16 = 1.25 bu/ac
  assert.equal(roi.marginalFertilizerCostPerAc, 20);
  assert.equal(roi.additionalCropRevenuePerAc, 40);
  assert.equal(roi.netIncrementalReturnPerAc, 20);
  assert.equal(roi.netIncrementalReturnTotal, 12800);
  assert.equal(roi.breakEvenYieldResponseBuAc, 1.25);
  assert.equal(roi.roiPct, 100);
  assert.equal(roi.scenarios.length, 3);
  assert.ok(roi.scenarioLabel.includes('HYPOTHETICAL'));
}

// 6. Crop Rotation Economics: Single-Year + 5-Year & 10-Year Multi-Year NPV (Directive §4.4)
{
  const rot = econ.calculateCropRotation([
    { cropType: 'Canola', acres: 500, expectedYield: 42, expectedPrice: 16, variablePerAc: 340, fixedPerAc: 160 },
    { cropType: 'CWRS Wheat', acres: 500, expectedYield: 55, expectedPrice: 8.5, variablePerAc: 240, fixedPerAc: 150 },
  ]);
  assert.equal(rot.totalAcres, 1000);
  assert.equal(rot.totalRevenue, 569750);
  assert.equal(rot.totalOperatingMargin, 124750);

  const seq = [
    { cropType: 'Canola', expectedYield: 42, expectedPrice: 16.09, variablePerAc: 390, fixedPerAc: 165 },
    { cropType: 'CWRS Wheat', expectedYield: 50, expectedPrice: 8.34, variablePerAc: 282, fixedPerAc: 165 },
    { cropType: 'Yellow Peas', expectedYield: 42, expectedPrice: 10.31, variablePerAc: 229, fixedPerAc: 165 },
  ];
  const r5 = econ.calculateMultiYearRotation({ name: '3-Crop 5Yr', horizonYears: 5, acres: 640, discountRatePct: 6, sequence: seq });
  const r10 = econ.calculateMultiYearRotation({ name: '3-Crop 10Yr', horizonYears: 10, acres: 640, discountRatePct: 6, sequence: seq });
  assert.equal(r5.years.length, 5);
  assert.equal(r10.years.length, 10);
  assert.ok(r5.totals.cumulativeNpvPerAc < r5.totals.cumulativeNetPerAc, 'Positive discount rate must reduce NPV below undiscounted cumulative profit');
  assert.ok(r10.totals.cumulativeNpvPerAc > r5.totals.cumulativeNpvPerAc);

  // Comparing alternative sequence with user-configured pulse N credit
  const cmpRot = econ.compareRotationSequences(
    { name: 'No Pulse Credit', horizonYears: 5, acres: 640, discountRatePct: 6, sequence: seq, pulseNCreditSavingsPerAc: 0 },
    { name: 'With $18 Pulse N Credit', horizonYears: 5, acres: 640, discountRatePct: 6, sequence: seq, pulseNCreditSavingsPerAc: 18 }
  );
  assert.equal(cmpRot.higherNpvSequence, 'With $18 Pulse N Credit');
  assert.ok(cmpRot.npvDiffWholeFarm > 0);
}

// 7. Machinery Ownership vs Custom Rental (No Principal/Depreciation Double-Counting + PV + 4-Way Sensitivity)
{
  const mach = econ.calculateMachineryOwnVsRent({
    purchaseCost: 400000,
    downPaymentPct: 20,
    loanTermYears: 5,
    salvageValue: 160000,
    usefulLifeYears: 8,
    interestRatePct: 6,
    annualMaintenance: 10000,
    annualInsurance: 4000,
    annualStorage: 2000,
    operatingCostPerUnit: 80,
    annualUsage: 300,
    usageUnit: 'hours',
    acresPerHour: 15,
    rentalRatePerUnit: 300,
    rentalFixedFee: 1000,
  });
  assert.equal(mach.annualDepreciation, 30000);
  assert.equal(mach.annualFinancingCost, 16800);
  assert.equal(mach.totalAnnualFixedOwnership, 62800);
  assert.equal(mach.totalAnnualOwnership, 86800);
  assert.equal(mach.totalAnnualRental, 91000);
  assert.equal(mach.annualAdvantageOwn, 4200);
  assert.equal(mach.breakEvenUsage, 280.91);
  assert.equal(mach.downPayment, 80000);
  assert.equal(mach.financedPrincipal, 320000);
  assert.ok(mach.annualLoanPayment > 75000 && mach.year1LoanPrincipal > 50000);
  assert.ok(mach.presentValueOwnership > 0 && mach.presentValueRental > 0);
  assert.equal(mach.driverSensitivity.length, 5);
  assert.ok(mach.accountingNote.includes('NEVER double-counted'));
}

// 8. 12-Month Farm Cash Flow Forecast, LOC Interest, Delivery Delay & CSV Export (Directive §4.6)
{
  const cf = econ.calculateMonthlyCashFlow({
    openingCash: 40000,
    expectedGrainSales: 800000,
    inputPrepayments: 160000,
    operatingExpenses: 240000,
    loanPayments: 80000,
    landRent: 100000,
    machineryCosts: 60000,
  });
  assert.equal(cf.months.length, 12);
  assert.equal(cf.periods.length, 4);
  assert.equal(cf.totalInflows, 800000);
  assert.equal(cf.totalOutflows, 640000);
  assert.equal(cf.annualNetCashFlow, 160000);
  assert.equal(cf.endingCash, 200000);

  // Delayed grain deliveries by 2 months with 7.0% LOC interest increases peak credit need
  const delayed = econ.calculateMonthlyCashFlow({
    openingCash: 40000,
    expectedGrainSales: 800000,
    inputPrepayments: 160000,
    operatingExpenses: 240000,
    loanPayments: 80000,
    landRent: 100000,
    machineryCosts: 60000,
    locInterestRatePct: 7.0,
    grainDeliveryDelayMonths: 2,
  });
  assert.ok(delayed.peakOperatingLineNeeded > cf.peakOperatingLineNeeded, 'Delayed grain delivery must raise peak LOC need');
  assert.ok(delayed.totalLocInterest > 0, 'Negative monthly balances with 7% LOC must accrue interest');

  const scenarios = econ.calculateCashFlowScenarios({ openingCash: 50000, expectedGrainSales: 840000, locInterestRatePct: 6.5 });
  assert.ok(scenarios.optimistic.endingCash > scenarios.base.endingCash);
  assert.ok(scenarios.adverse.peakOperatingLineNeeded >= scenarios.base.peakOperatingLineNeeded);

  const csv = econ.cashFlowToCsv(cf);
  assert.ok(csv.includes('Month,Grain Sales ($)'));
  assert.ok(csv.includes('"ANNUAL TOTAL"'));
}

// 9. Farm Financial Risk & Stress Simulator (Directive §5 & Page 15 Example: +12% Fert & -$1/bu Canola)
{
  const baseInput = {
    cropType: 'Canola',
    acres: 640,
    expectedYield: 42,
    expectedPrice: 16.09,
    seedPerAc: 85,
    fertilizerPerAc: 132,
    chemicalPerAc: 75,
    fuelPerAc: 26,
    insurancePerAc: 28,
    otherPerAc: 44,
    machineryPerAc: 58,
    labourPerAc: 22,
    landRentPerAc: 85,
  };
  const sim = econ.simulateFarmFinancialRisk(baseInput, { fertilizerPct: 12, grainPriceDelta: -1.0 });
  assert.equal(sim.cases.length, 4);
  assert.equal(sim.baseCase.wholeFarmProfit, 77299.2);
  // +12% on $132 fert = +$15.84/ac cost; -$1/bu on 42 bu = -$42.00/ac rev -> total impact = -$57.84/ac (-$37,017.60 whole farm)
  assert.equal(sim.deltaVsBase.netReturnPerAc, -57.84);
  assert.equal(sim.deltaVsBase.wholeFarmProfit, -37017.6);
  assert.ok(sim.optimisticCase.wholeFarmProfit > sim.baseCase.wholeFarmProfit);
  assert.ok(sim.adverseCase.wholeFarmProfit < sim.baseCase.wholeFarmProfit);
  assert.equal(sim.tornado.length, 8);
  assert.ok(sim.tornado[0].totalSwingWholeFarm >= sim.tornado[1].totalSwingWholeFarm, 'Tornado chart must be sorted descending by swing');
}

// 10. Boundary, Unit Conversion, Currency Conversion & Duplicate-Cost Guard Tests
{
  // USD/short ton -> CAD/metric tonne: $637 * 1.4426 * 1.10231131 = $1,012.95 (~$1,013)
  const cadT = econ.usdShortTonToCadTonne(637, 1.4426);
  assert.ok(Math.abs(cadT - 1012.95) < 0.1, `Expected ~$1,012.95, got ${cadT}`);
  assert.equal(Math.round(econ.kgToLb(econ.lbToKg(100))), 100);

  // Zero price & negative inputs gracefully handled without NaN
  const edge = econ.calculateCropBreakEven({ acres: -10, expectedYield: 0, expectedPrice: 0, seedPerAc: -50 });
  assert.equal(Number.isFinite(edge.expensePerAcre), true);
  assert.equal(edge.breakEvenYield, null);
  assert.ok(edge.validation.warnings.length >= 1);

  // Duplicate land cost warning when both cash rent and owned opportunity cost are set without tenure split
  const dup = econ.calculateCropBreakEven({ landRentPerAc: 90, ownedLandOppCostPerAc: 85 });
  assert.ok(dup.validation.warnings.some((w) => w.includes('double-counting land')));
}

// 11. Centralized Freshness & Provenance Classifier
{
  const cur = adapters.classifyFreshness({ observedDate: '2026-12-25', referenceDate: '2026-12-26' });
  assert.equal(cur.status, 'CURRENT');
  const rec = adapters.classifyFreshness({ observedDate: '2026-12-20', referenceDate: '2026-12-26' });
  assert.equal(rec.status, 'RECENT');
  const hist = adapters.classifyFreshness({ observedDate: '2026-01-15', referenceDate: '2026-12-26' });
  assert.equal(hist.status, 'HISTORICAL');
  assert.equal(hist.isStale, true);
  const est = adapters.classifyFreshness({ observedDate: '2026-12-16', verificationTier: 'estimated_index', referenceDate: '2026-12-26' });
  assert.equal(est.status, 'ESTIMATED');
  const unv = adapters.classifyFreshness({ verificationTier: 'user_submitted' });
  assert.equal(unv.status, 'UNVERIFIED');
  assert.equal(adapters.formatUnavailableObservation('2026-12-18'), 'Data temporarily unavailable. Last verified observation: 2026-12-18.');
  assert.equal(adapters.CENTRAL_FERTILIZER_BENCHMARKS.products.urea.priceCadTonne, 1013);
  assert.equal(adapters.CENTRAL_FERTILIZER_BENCHMARKS.products.map.priceCadTonne, 1598);
  assert.equal(adapters.CENTRAL_FERTILIZER_BENCHMARKS.products.potash.priceCadTonne, 808);
}

// 12. Growing Degree Days (Base 5C)
{
  const gdd = econ.calculateGddSeries(
    [
      { date: '2026-06-01', highC: 22, lowC: 8 },
      { date: '2026-06-02', highC: 6, lowC: 0 },
      { date: '2026-06-03', highC: 25, lowC: 11 },
    ],
    5
  );
  assert.equal(gdd.totalGdd, 23);
}

console.log('ALL FARM ECONOMICS ENGINE & PROVENANCE TESTS PASSED (12/12 suites).');
