#!/usr/bin/env node
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Comprehensive Deterministic Validation, Boundary & Regression Test Suite (Directive §10).

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const econ = require('../lib/economics.js');
const adapters = require('../lib/market-adapters.js');
const cropUnits = require('../assets/js/crop_units.js');
const equipNpv = require('../assets/js/equipment_npv.js');
const editionsData = require('../data/editions.json');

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
  assert.equal(adapters.dtnUsdStToCadTonne(636, 1.4394), 1009);
  assert.equal(adapters.dtnUsdStToCadTonne(1005, 1.4394), 1595);
  assert.equal(adapters.CENTRAL_FERTILIZER_BENCHMARKS.products.urea.priceCadTonne, 1006);
  assert.equal(adapters.CENTRAL_FERTILIZER_BENCHMARKS.products.map.priceCadTonne, 1591);
  assert.equal(adapters.CENTRAL_FERTILIZER_BENCHMARKS.products.potash.priceCadTonne, 804);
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

// 13. Official SCIC / CGC Crop Unit Converter & Canonical Benchmark Resolver
{
  // Canadian Imperial Oats = 34 lb/bu (NOT US 32 lb/bu) -> 2204.62262 / 34 = 64.8418 bu/t
  const oats = cropUnits.getSpec('oats');
  assert.equal(oats.lbPerBu, 34);
  assert.ok(Math.abs(oats.buPerTonne - 64.8418) < 0.002, `Expected 64.8418 bu/t for Canadian oats, got ${oats.buPerTonne}`);

  // Round-trip price & yield conversions across bu <-> t <-> lb
  for (const [key, priceBu, yieldBu] of [
    ['canola', 16.36, 42],
    ['wheat', 8.37, 50],
    ['barley', 5.00, 72],
    ['oats', 4.10, 105],
    ['flax', 16.50, 24],
    ['peas', 10.39, 38],
  ]) {
    const pT = cropUnits.convertPrice(priceBu, 'bu', 't', key);
    const pLb = cropUnits.convertPrice(pT, 't', 'lb', key);
    const pBack = cropUnits.convertPrice(pLb, 'lb', 'bu', key);
    assert.ok(Math.abs(pBack - priceBu) < 1e-6, `Price round-trip mismatch for ${key}: ${pBack} vs ${priceBu}`);

    const yT = cropUnits.convertYield(yieldBu, 'bu', 't', key);
    const yLb = cropUnits.convertYield(yT, 't', 'lb', key);
    const yBack = cropUnits.convertYield(yLb, 'lb', 'bu', key);
    assert.ok(Math.abs(yBack - yieldBu) < 1e-6, `Yield round-trip mismatch for ${key}: ${yBack} vs ${yieldBu}`);
  }

  // normalizeUnit must handle StatCan nativeUnit strings like "CAD/tonne" and "CAD/cwt"
  assert.equal(cropUnits.normalizeUnit('CAD/tonne'), 't');
  assert.equal(cropUnits.normalizeUnit('$/tonnes'), 't');
  assert.equal(cropUnits.normalizeUnit('CAD/cwt'), 'cwt');
  assert.equal(cropUnits.normalizeUnit('CAD/lb'), 'lb');
  assert.equal(cropUnits.normalizeUnit('CAD/bu'), 'bu');

  // Livestock isolation: stays cwt/lb, never converted to bu/t
  assert.equal(cropUnits.effectivePriceUnit('bu', 'feeder_steers'), 'cwt');
  assert.equal(cropUnits.effectivePriceUnit('t', 'feeder_steers'), 'cwt');
  assert.equal(cropUnits.effectivePriceUnit('lb', 'feeder_steers'), 'lb');
  assert.ok(Math.abs(cropUnits.convertPrice(360, 'cwt', 'lb', 'feeder_steers') - 3.6) < 1e-6);

  // Canonical benchmark resolver reads data/editions.json[0]
  const bench = cropUnits.getCanonicalBenchmarks(editionsData[0]);
  assert.equal(bench.rates.locRate, 5.45);
  assert.equal(bench.rates.equipmentLoanApr, 6.45);
  assert.ok(bench.crops.Canola && Number.isFinite(bench.crops.Canola.price));
  assert.ok(bench.customRates.combine.dark_brown > 40);
  assert.ok(cropUnits.REFERENCE_TABLE.length >= 12);
}

// 14. Farm Equipment Capital Budgeting Studio (CRA CCA, IFRS/SK Guide, IRR Fallback, Break-Even & Sensitivity)
{
  const presets = equipNpv.getPresets({ edition: editionsData[0], soilZone: 'dark_brown', totalAcres: 3200 });
  for (const id of ['baler', 'sprayer', 'combine', 'air_drill']) {
    const p = presets[id];
    assert.ok(p, `Missing preset ${id}`);
    const r = equipNpv.evaluateEquipmentBudget(p);
    for (const [k, v] of [
      ['projectNpv', r.projectNpv],
      ['projectIrr', r.projectIrr],
      ['projectMirr', r.projectMirr],
      ['profitabilityIndex', r.profitabilityIndex],
      ['equityNpv', r.equityNpv],
      ['equityIrr', r.equityIrr],
      ['avgRoaPct', r.avgRoaPct],
      ['avgRoePct', r.avgRoePct],
      ['breakEvenUnits', r.breakEvenUnits],
    ]) {
      assert.equal(Number.isFinite(v), true, `${id}.${k} must be finite, got ${v}`);
    }
    assert.equal(r.cca.rows.length, p.horizonYears);
    assert.equal(r.sensitivityMatrix.rows.length, 5);
    assert.equal(r.sensitivityMatrix.rows[0].cells.length, 5);
    assert.ok(r.svg === undefined || typeof r.svg === 'string');

    // Verify integer-rounded break-even units lie within 1 whole acre of exact NPV = $0
    const beTest = equipNpv.evaluateEquipmentBudget({ ...p, annualUnits: r.breakEvenUnits });
    const bePlus1 = equipNpv.evaluateEquipmentBudget({ ...p, annualUnits: r.breakEvenUnits + 1 });
    assert.ok(Math.abs(beTest.projectNpv) < 250, `${id} break-even NPV residual too large: ${beTest.projectNpv}`);
    assert.ok(beTest.projectNpv <= 250 && bePlus1.projectNpv >= -50, `${id} break-even+1 should bracket zero: ${beTest.projectNpv}, ${bePlus1.projectNpv}`);

    // Sensitivity monotonicity: higher discount rate lowers NPV (for typical positive-CF assets)
    const npvLowWacc = r.sensitivityMatrix.rows[0].cells[2].projectNpv;
    const npvHighWacc = r.sensitivityMatrix.rows[4].cells[2].projectNpv;
    assert.ok(npvLowWacc > npvHighWacc, `${id} NPV should decline as WACC rises (${npvLowWacc} vs ${npvHighWacc})`);
  }

  // CRA CCA Classes 10 (30%), 8 (20%), 16 (40%) + half_year vs Bill C-15 RII/AIIP (1.5x Yr 1)
  const hy10 = equipNpv.buildCcaSchedule({ purchaseCost: 600000, salvageValue: 180000, horizonYears: 5, ccaClass: 10, ccaFirstYearRule: 'half_year', terminalTreatment: 'standalone', taxRate: 0.11, wacc: 0.08 });
  const rii10 = equipNpv.buildCcaSchedule({ purchaseCost: 600000, salvageValue: 180000, horizonYears: 5, ccaClass: 10, ccaFirstYearRule: 'aiip_rii', terminalTreatment: 'standalone', taxRate: 0.11, wacc: 0.08 });
  assert.equal(Math.round(hy10.rows[0].ccaDeduction), 90000);   // 600k * 0.30 * 0.5
  assert.equal(Math.round(rii10.rows[0].ccaDeduction), 270000); // 600k * 0.30 * 1.5
  assert.ok(rii10.pvCcaTaxShieldNet > hy10.pvCcaTaxShieldNet);

  const hy8 = equipNpv.buildCcaSchedule({ purchaseCost: 200000, salvageValue: 60000, horizonYears: 5, ccaClass: 8, ccaFirstYearRule: 'half_year', terminalTreatment: 'continuing_pool', taxRate: 0.11, wacc: 0.08 });
  const hy16 = equipNpv.buildCcaSchedule({ purchaseCost: 100000, salvageValue: 20000, horizonYears: 5, ccaClass: 16, ccaFirstYearRule: 'half_year', terminalTreatment: 'standalone', taxRate: 0.11, wacc: 0.08 });
  assert.equal(Math.round(hy8.rows[0].ccaDeduction), 20000);  // 200k * 0.20 * 0.5
  assert.equal(Math.round(hy16.rows[0].ccaDeduction), 20000); // 100k * 0.40 * 0.5

  // IFRS IAS 16 / ASPE & SK Guide Economic depreciation scenarios
  const comb = presets.combine;
  const combEval = equipNpv.evaluateEquipmentBudget(comb);
  for (const m of ['straight_line', 'declining_balance', 'units_of_production', 'sk_economic']) {
    const dep = combEval.depScenarios[m];
    assert.ok(dep && Array.isArray(dep.rows) && dep.rows.length === comb.horizonYears, `Missing depreciation scenario ${m}`);
    assert.ok(Number.isFinite(dep.rows[0].dep), `Non-finite Yr1 depreciation for ${m}`);
  }

  // Non-conventional cash flow IRR bisection fallback test
  const ncCfs = [-500000, 220000, 220000, 220000, -180000];
  const ncIrr = equipNpv.solveIrr(ncCfs);
  assert.ok(ncIrr !== null && Number.isFinite(ncIrr), 'Expected finite IRR via bisection fallback on non-conventional cash flows');
  assert.ok(Math.abs(equipNpv.npv(ncCfs, ncIrr)) < 1, `IRR root residual too large: ${equipNpv.npv(ncCfs, ncIrr)}`);
}

// ---------------------------------------------------------------------------
// 15. Livestock Enterprise, Off-Farm Income & Whole-Portfolio Cash Flows (V5.1)
// ---------------------------------------------------------------------------
{
  const ed0 = editionsData[0];
  const bm = econ.deriveLiveCattleBenchmarks(ed0);
  assert.ok(bm && Array.isArray(bm.slsPoints) && bm.slsPoints.length >= 4, 'Missing SLS cattle benchmarks');
  assert.ok(bm.feedBarleyBu > 3 && bm.feedBarleyBu < 12, `Unexpected feed barley price: ${bm.feedBarleyBu}`);
  assert.ok(bm.locRatePct === 5.45, `Expected canonical operating LOC 5.45%, got ${bm.locRatePct}`);

  // SLS weight interpolation (exact & intermediate)
  const p550 = econ.lookupSlsPricePerLb(550, 'steer', bm);
  const p700 = econ.lookupSlsPricePerLb(700, 'steer', bm);
  assert.ok(Number.isFinite(p550) && p550 > 3 && p550 < 10, `Unexpected 550lb steer price: ${p550}`);
  assert.ok(Number.isFinite(p700) && p700 < p550, `Expected heavier feeder $/lb (${p700}) < lighter calf $/lb (${p550})`);

  // Cow-Calf, Backgrounding, Feedlot enterprises + Home-Grown Feed non-double-counting
  const cc = econ.createLivestockEnterprise('cow_calf', { headCount: 80 }, bm);
  const bg = econ.createLivestockEnterprise('backgrounding', { headCount: 100 }, bm);
  const fl = econ.createLivestockEnterprise('feedlot', { headCount: 120 }, bm);

  const portHome70 = econ.calculateLivestockPortfolio({ enabled: true, pastureAcres: 320, hayAcres: 160, homeGrownFeedPct: 70, winterFeedDays: 190, enterprises: [cc, bg, fl] }, bm);
  const portHome0 = econ.calculateLivestockPortfolio({
    enabled: true,
    pastureAcres: 320,
    hayAcres: 160,
    homeGrownFeedPct: 0,
    winterFeedDays: 190,
    enterprises: [cc, bg, fl].map((e) => ({ ...e, homeGrownFeedPct: 0 })),
  }, bm);

  assert.equal(portHome70.enabled, true);
  assert.equal(portHome70.totalHead, 300);
  assert.equal(portHome70.enterprises.length, 3);
  assert.ok(portHome70.totalGrossReceipts > 500000, `Expected substantial gross receipts, got ${portHome70.totalGrossReceipts}`);
  assert.ok(portHome70.totalCashOutflows < portHome0.totalCashOutflows, 'Home-grown feed 70% must lower cash feed outflows vs 0% purchased to avoid double-counting');
  assert.ok(portHome70.totalHomeGrownFeedOppCost > 0, 'Expected positive home-grown feed opportunity cost tracked separately from cash outflows');

  // Monthly arrays sum cleanly to annual totals
  const sumArr = (a) => a.reduce((s, v) => s + (Number(v) || 0), 0);
  assert.ok(Math.abs(sumArr(portHome70.monthlyInflows) - portHome70.totalGrossReceipts) < 20, 'Livestock monthly inflows mismatch annual receipts');
  assert.ok(Math.abs(sumArr(portHome70.monthlyTotalOut) - portHome70.totalCashOutflows) < 20, 'Livestock monthly outflows mismatch annual outflows');

  // Off-Farm Income Portfolio frequencies
  const offStreams = [
    econ.createOffFarmIncome('employment', { name: 'Spouse Salary', annualAmount: 48000, frequency: 'monthly' }),
    econ.createOffFarmIncome('surface_lease', { name: 'Oil/Gas Lease', annualAmount: 9500, frequency: 'annual', primaryMonth: 'feb' }),
    econ.createOffFarmIncome('custom_work', { name: 'Custom Hauling', annualAmount: 18000, frequency: 'seasonal_custom' }),
    econ.createOffFarmIncome('land_rent_in', { name: 'Pasture Rent In', annualAmount: 6000, frequency: 'semi_annual', primaryMonth: 'apr' }),
    econ.createOffFarmIncome('investments_other', { name: 'Dividends', annualAmount: 4000, frequency: 'quarterly', primaryMonth: 'mar' }),
  ];
  const offPort = econ.calculateOffFarmIncomePortfolio(offStreams);
  assert.equal(offPort.enabled, true);
  assert.equal(offPort.totalAnnualIncome, 85500);
  assert.ok(Math.abs(sumArr(offPort.monthlyInflows) - 85500) < 10, 'Off-farm monthly inflows mismatch annual sum');

  // Whole-Portfolio vs Grain-Only vs Livestock-Only vs Off-Farm Cash Flow scopes + LOC deltas
  const cfBaseArgs = {
    openingCash: 40000,
    annualGrainSales: 920000,
    annualGovReceipts: 15000,
    annualLivestockSales: portHome70.totalGrossReceipts,
    annualLivestockOutflows: portHome70.totalCashOutflows,
    annualOffFarmIncome: offPort.totalAnnualIncome,
    livestockMonthlyInflows: portHome70.monthlyInflows,
    livestockMonthlyOutflows: portHome70.monthlyTotalOut,
    offFarmMonthlyInflows: offPort.monthlyInflows,
    annualInputCosts: 540000,
    annualOperatingExpenses: 115000,
    annualPayroll: 42000,
    annualLoanPayments: 95000,
    landRent: 129600,
    machineryCosts: 48000,
    taxObligations: 24000,
    operatingLineRatePct: 5.45,
    includeOffFarm: true,
  };
  const cfWhole = econ.calculateMonthlyCashFlow({ ...cfBaseArgs, enterpriseScope: 'whole' });
  const cfGrain = econ.calculateMonthlyCashFlow({ ...cfBaseArgs, enterpriseScope: 'grain' });
  const cfLive = econ.calculateMonthlyCashFlow({ ...cfBaseArgs, enterpriseScope: 'livestock' });
  const cfOff = econ.calculateMonthlyCashFlow({ ...cfBaseArgs, enterpriseScope: 'off_farm' });

  assert.equal(cfWhole.enterpriseScope, 'whole');
  assert.equal(cfGrain.totalLivestockInflows, 0);
  assert.equal(cfGrain.totalOffFarmInflows, 0);
  assert.equal(cfLive.totalGrainInflows, 0);
  assert.ok(cfLive.totalLivestockInflows > 0);
  assert.equal(cfOff.totalGrainInflows, 0);
  assert.equal(cfOff.totalOffFarmInflows, 85500);
  assert.ok(Number.isFinite(cfWhole.locDeltaFromLivestock), 'Expected finite locDeltaFromLivestock');
  assert.ok(Number.isFinite(cfWhole.locDeltaFromOffFarm), 'Expected finite locDeltaFromOffFarm');
  assert.ok(cfWhole.locDeltaFromOffFarm <= 0, `Off-farm income should not increase peak LOC (got ${cfWhole.locDeltaFromOffFarm})`);

  // CSV export includes Off-Farm Income and Livestock Outflows columns
  const csv = econ.cashFlowToCsv(cfWhole);
  assert.ok(csv.includes('Off-Farm Income ($)'), 'CSV missing Off-Farm Income column');
  assert.ok(csv.includes('Livestock Outflows ($)'), 'CSV missing Livestock Outflows column');

  // Livestock Stress Test with SCIC LPI Floor
  const ccLpi = econ.createLivestockEnterprise('cow_calf', { headCount: 80, lpiEnabled: true }, bm);
  const liveRisk = econ.simulateLivestockRisk(
    { enabled: true, pastureAcres: 320, hayAcres: 160, homeGrownFeedPct: 70, winterFeedDays: 190, enterprises: [ccLpi] },
    bm,
    { cattlePricePct: -15, feedCostPct: 20, applyLpiFloor: true }
  );
  assert.ok(liveRisk.stressed.totalNetCashMargin < liveRisk.base.totalNetCashMargin, 'Adverse cattle/feed shock must lower net cash margin');
  assert.ok(liveRisk.lpiIndemnityPayout >= 0, 'Expected non-negative SCIC LPI indemnity payout under -15% cattle price shock');

  // Detailed Cattle Classes (Cow, Steer/Heifer Calves, Bull, Repl. Heifer, Backgrounder, Fed Cattle, Cull Cow) + Custom Species (e.g. Sheep, Ostrich)
  assert.ok(econ.CATTLE_CLASS_TEMPLATES && Object.keys(econ.CATTLE_CLASS_TEMPLATES).length === 8, 'Expected 8 livestock class templates (7 cattle + custom)');
  const sheepGrp = econ.createHerdGroup('custom', { species: 'Sheep', name: 'Market Lambs', headCount: 40, weightLb: 110, pricePerLb: 3.10 }, bm);
  assert.equal(sheepGrp.animalClass, 'custom');
  assert.equal(sheepGrp.species, 'Sheep');
  const ostrichCalc = econ.calculateHerdGroup({
    animalClass: 'custom',
    species: 'Ostrich',
    name: 'Ostrich Flock',
    sex: 'mixed',
    role: 'market',
    weightLb: 250,
    priceUnit: 'head',
    sexSplits: { femaleCount: 10, femalePrice: 1200, maleCount: 4, malePrice: 1500 },
  }, bm);
  assert.equal(ostrichCalc.headCount, 14, 'Expected headCount=14 from Ostrich sexSplits');
  assert.equal(ostrichCalc.grossReceipts, 18000, 'Expected grossReceipts=18000 from Ostrich sexSplits');
  const starter = econ.createStarterHerdGroups('cow_calf_80', bm);
  assert.equal(starter.length, 6, 'Expected 6 starter herd groups (Steer + Heifer calves)');
  assert.equal(starter[1].sex, 'steer', 'Expected starter[1] to be steer calves');
  assert.equal(starter[2].sex, 'heifer', 'Expected starter[2] to be heifer calves');
  starter[3].registrationNumber = 'CAA-2459910';
  starter[0].registrationNumber = '124000188920001';
  const grpPort = econ.calculateLivestockPortfolio({
    enabled: true,
    premisesId: 'SK4012345',
    pastureAcres: 320,
    hayAcres: 160,
    homeGrownFeedPct: 70,
    winterFeedDays: 190,
    herdGroups: starter,
  }, bm);
  assert.equal(grpPort.enabled, true);
  assert.equal(grpPort.mode, 'herd_groups');
  assert.equal(grpPort.premisesId, 'SK4012345');
  assert.equal(grpPort.totalHead, 167);
  assert.equal(grpPort.registrationCount, 2);
  assert.ok(grpPort.totalHerdAssetValue > 400000, `Expected realistic total herd asset value, got ${grpPort.totalHerdAssetValue}`);
  assert.ok(grpPort.totalGrossReceipts > 150000, `Expected realistic market receipts from calves+culls, got ${grpPort.totalGrossReceipts}`);
  const sumGrpIn = grpPort.monthlyInflows.reduce((s, v) => s + v, 0);
  assert.ok(Math.abs(sumGrpIn - grpPort.totalGrossReceipts) < 5, 'Herd group monthly inflows mismatch annual receipts');

  const grpWithOverrides = econ.calculateLivestockPortfolio({
    enabled: true,
    premisesId: 'SK4012345',
    pastureAcres: 320,
    hayAcres: 160,
    homeGrownFeedPct: 70,
    winterFeedDays: 190,
    herdGroups: starter,
  }, bm, { labourRepairsPerHead: 25, yardageOverridePerHead: 110, hayPriceTonne: 180 });
  assert.ok(Number.isFinite(grpWithOverrides.totalCashOutflows), 'Override totalCashOutflows must be finite');
  assert.ok(grpWithOverrides.totalCashOutflows > grpPort.totalCashOutflows, `Expected overrides to increase totalCashOutflows (${grpWithOverrides.totalCashOutflows} vs ${grpPort.totalCashOutflows})`);
  assert.ok(grpWithOverrides.expenseBreakdown.some((x) => x.label === 'Labour & Repairs' && x.total > 0), 'Expected Labour & Repairs line in expenseBreakdown');
}

// Suite 16: Specialty Livestock Benchmarks & 3-Price Basis (Blended / Market / Expected)
{
  const bm = econ.deriveLiveCattleBenchmarks({
    livestock: {
      specialtyBenchmarks: [
        { species: 'Goats', category: 'Market Kids (Light / Medium)', weightRange: '40–69 lb', priceCad: 360, unit: 'CAD/cwt', pricePerLb: 3.6, pricePerHead: 198, source: 'Beaver Hill Auction', saleDate: 'Dec 21, 2026' },
        { species: 'Goats', category: 'Breeding / Commercial Does (Nannies)', weightRange: '110–140 lb', priceCad: 310, unit: 'CAD/head', pricePerLb: 2.58, pricePerHead: 310, source: 'Prairie Benchmark', saleDate: 'Dec 21, 2026' },
        { species: 'Sheep', category: 'Heavy Lambs', weightRange: '105+ lb', priceCad: 285, unit: 'CAD/cwt', pricePerLb: 2.85, pricePerHead: 315, source: 'Beaver Hill Auction', saleDate: 'Dec 21, 2026' },
      ],
    },
  });
  const goatGrp = { id: 'g1', animalClass: 'custom', species: 'Goats', name: 'Boer Market Kids', headCount: 40, weightLb: 55, role: 'market', priceUnit: 'head', expectedPrice: 180, realizedPrice: 210, headSold: 10 };
  const doeGrp = { id: 'g2', animalClass: 'custom', species: 'Goats', name: 'Breeding Does', headCount: 50, weightLb: 120, role: 'breeding', priceUnit: 'head' };
  const goatCalcMkt = econ.calculateHerdGroup(goatGrp, bm, { priceBasis: 'market' });
  const goatCalcExp = econ.calculateHerdGroup(goatGrp, bm, { priceBasis: 'expected' });
  const goatCalcBlend = econ.calculateHerdGroup(goatGrp, bm, { priceBasis: 'blended' });
  const doeCalc = econ.calculateHerdGroup(doeGrp, bm);

  assert.equal(goatCalcMkt.marketPrice, 198, 'Expected Beaver Hill market kid benchmark of $198/hd');
  assert.ok(doeCalc.herdAssetValue < 50 * 1000, `Breeding does must NOT fall back to $3,250/hd cow value (got ${doeCalc.herdAssetValue})`);
  assert.equal(goatCalcMkt.effectivePrice, 198, 'Market basis should use live market price');
  assert.ok(Math.abs(goatCalcExp.effectivePrice - 180) < 0.5, `Expected basis should use farmer expected price (~180, got ${goatCalcExp.effectivePrice})`);
  assert.ok(goatCalcBlend.effectivePrice > 180 && goatCalcBlend.effectivePrice <= 210, `Blended basis should blend realized ($210) with expected/market, got ${goatCalcBlend.effectivePrice}`);
  assert.ok(doeCalc.totalCashOutflows < 50 * 400, `Goat feed/vet costs should reflect small ruminant defaults, got ${doeCalc.totalCashOutflows}`);

  // Regression: custom species with priceUnit='head', blank pricePerHead, and pricePerLb=2.4 must NOT treat $2.40 as $/head ($312)
  const mixedUnitGoats = { id: 'g3', animalClass: 'custom', species: 'Goats', name: 'Commercial Does', headCount: 130, weightLb: 120, role: 'breeding', priceUnit: 'head', pricePerHead: null, pricePerLb: 2.4 };
  const mixedUnitCalc = econ.calculateHerdGroup(mixedUnitGoats, bm);
  assert.ok(mixedUnitCalc.herdAssetValue > 35000, `Expected realistic value for 130 commercial does (> $35k), got $${mixedUnitCalc.herdAssetValue}`);
}

// Suite 17: Seeding Rate Calculator & Rotation Disease-Break Audit
{
  const canolaSeed = econ.calculateSeedingRate({ crop: 'Canola', acres: 640 });
  assert.ok(canolaSeed.rateLbAc > 4.5 && canolaSeed.rateLbAc < 7.5, `Expected realistic canola rate (~5.7 lb/ac), got ${canolaSeed.rateLbAc}`);
  assert.ok(canolaSeed.bags50Lb > 0 && canolaSeed.totalSeedCost > 0, 'Expected positive bags and seed cost');

  const wheatSeed = econ.calculateSeedingRate({ crop: 'CWRS Spring Wheat', acres: 1000 });
  assert.ok(wheatSeed.rateLbAc > 85 && wheatSeed.rateLbAc < 130, `Expected realistic CWRS rate (~109 lb/ac), got ${wheatSeed.rateLbAc}`);
  assert.ok(wheatSeed.rateBuAc > 1.4 && wheatSeed.rateBuAc < 2.2, `Expected realistic bu/ac rate, got ${wheatSeed.rateBuAc}`);

  const peaSeed = econ.calculateSeedingRate({ crop: 'Yellow Peas', acres: 480 });
  assert.ok(peaSeed.rateLbAc > 180 && peaSeed.rateLbAc < 270, `Expected realistic Yellow Peas rate, got ${peaSeed.rateLbAc}`);

  const riskyAudit = econ.auditRotationDiseaseBreaks([
    { id: 'p1', plotName: 'Home', crop: 'Canola', acres: 900, rotation: ['Canola', 'Canola', 'CWRS Wheat'] },
    { id: 'p2', plotName: 'South', crop: 'Yellow Peas', acres: 500, rotation: ['Yellow Peas', 'Canola', 'Lentils'] },
  ], [{ cropYear: 2025, totalAcres: 1400, crops: [{ crop: 'Canola', acres: 700 }, { crop: 'CWRS Wheat', acres: 700 }] }], 'black');
  assert.equal(riskyAudit.overallStatus, 'high', 'Expected high risk for back-to-back canola & tight pulses');
  assert.ok(riskyAudit.score < 70, `Expected lower health score for risky rotation, got ${riskyAudit.score}`);
  assert.equal(riskyAudit.archiveTimeline.length, 1, 'Expected archive timeline row');

  const healthyAudit = econ.auditRotationDiseaseBreaks([
    { id: 'p1', plotName: 'Q1', crop: 'Canola', acres: 400, rotation: ['Canola', 'CWRS Wheat', 'Yellow Peas', 'Feed Barley', 'Oats', 'Flax'] },
    { id: 'p2', plotName: 'Q2', crop: 'CWRS Wheat', acres: 400, rotation: ['CWRS Wheat', 'Yellow Peas', 'Feed Barley', 'Oats', 'Flax', 'Canola'] },
    { id: 'p3', plotName: 'Q3', crop: 'Feed Barley', acres: 400, rotation: ['Feed Barley', 'Oats', 'Flax', 'Canola', 'CWRS Wheat', 'Yellow Peas'] },
  ], [], 'dark_brown');
  assert.equal(healthyAudit.overallStatus, 'ok', 'Expected ok status for diverse 6-yr rotation');
  assert.equal(healthyAudit.score, 100, 'Expected 100 score for healthy rotation');
}

// 18. Regression tests from 2027-01-02 Full-Website Multi-Agent Audit
{
  // (a) Cull cows must NOT receive phantom Calf LPI indemnity payouts
  const cullRes = econ.calculateHerdGroup({
    id: 'cull-reg', name: 'Cull Cows', animalClass: 'cull_cow', headCount: 10,
    weightLb: 1350, role: 'market', pricePerLb: 2.05, lpiEnabled: true,
  }, econ.deriveLiveCattleBenchmarks(null), { applyLpiFloor: true });
  assert.equal(cullRes.lpiIndemnityPayout || 0, 0, 'Cull cows must not receive Calf LPI indemnity');
  assert.equal(cullRes.grossReceipts, 27675, `Expected $27,675 cull cow receipts, got ${cullRes.grossReceipts}`);

  // (b) Elemental P vs oxide P2O5 in compareAtEqualNutrientTarget
  const pElem = econ.compareAtEqualNutrientTarget({ productCode: 'map', costPerTonne: 1591 }, { productCode: 'dap', costPerTonne: 1487 }, 'P', 30);
  const pOxide = econ.compareAtEqualNutrientTarget({ productCode: 'map', costPerTonne: 1591 }, { productCode: 'dap', costPerTonne: 1487 }, 'P2O5', 30);
  assert.ok(pElem.optionA.applicationRateLbAc > pOxide.optionA.applicationRateLbAc * 2, 'Elemental P target must apply ~2.29x product vs P2O5 target');

  // (c) tightCanolaPenaltyPct clamped to 100%
  const rotClamp = econ.calculateMultiYearRotation({
    horizonYears: 2, acres: 640, tightCanolaPenaltyPct: 120,
    sequence: [
      { cropType: 'Canola', expectedYield: 40, expectedPrice: 16, variablePerAc: 250, fixedPerAc: 100 },
      { cropType: 'Canola', expectedYield: 40, expectedPrice: 16, variablePerAc: 250, fixedPerAc: 100 },
    ],
  });
  const y2Yield = rotClamp.years[1].adjustedYield ?? rotClamp.years[1].expectedYield ?? rotClamp.years[1].yield ?? 0;
  assert.ok(y2Yield >= 0 && rotClamp.years[1].grossRevenuePerAc >= 0, `Year 2 yield & revenue must never go negative, got ${JSON.stringify(rotClamp.years[1])}`);

  // (d) Seed Potatoes targetPlantsSqFt 0.45 must not clamp up to 0.5
  const potSeed = econ.calculateSeedingRate({ crop: 'Potatoes (Seed)', acres: 100, targetPlantsSqFt: 0.45, tkwG: 57000 });
  assert.equal(potSeed.targetPlantsSqFt, 0.45, `Expected 0.45 plants/sq ft preserved, got ${potSeed.targetPlantsSqFt}`);
}

// 19. Low-Effort Quick Wins Economics Tests (APP Arbitrage, Elevator Netback, Grade/Drying Netback)
{
  const cfNoApp = econ.calculateMonthlyCashFlow({ openingCash: 0, locInterestRatePct: 5.45, expectedGrainSales: 600000, inputPrepayments: 200000, operatingExpenses: 220000, landRent: 80000, loanPayments: 60000, machineryCosts: 40000 });
  const cfWithApp = econ.calculateMonthlyCashFlow({ openingCash: 0, locInterestRatePct: 5.45, appInterestFreeLimit: 100000, expectedGrainSales: 600000, inputPrepayments: 200000, operatingExpenses: 220000, landRent: 80000, loanPayments: 60000, machineryCosts: 40000 });
  assert.ok(cfNoApp.appArbitrage && cfNoApp.appArbitrage.interestSavedAt100kApp > 0, 'Expected positive 100k APP savings estimate');
  assert.ok(cfWithApp.totalLocInterest < cfNoApp.totalLocInterest, '0% APP advance must strictly reduce annual LOC interest');

  const elev = econ.calculateElevatorNetback({
    bushels: 10000,
    freightPerBuPer100Km: 0.22,
    quotes: [
      { label: 'Local Town (15 km)', bidPerBu: 16.20, distanceKm: 15 },
      { label: 'Terminal (120 km)', bidPerBu: 16.65, distanceKm: 120 },
    ],
  });
  assert.equal(elev.bestOption.label, 'Terminal (120 km)', 'Terminal netback should beat local after freight');
  assert.ok(elev.spreadVsWorstPerBu > 0.20, `Expected netback spread > $0.20/bu, got ${elev.spreadVsWorstPerBu}`);

  const dry = econ.calculateGradeDryingNetback({
    bushels: 5000, baseBidPerBu: 16.36, dockagePct: 1.5, wetMoisturePct: 13.0, targetMoisturePct: 10.0,
    dryingCostPerBuPerPt: 0.08, toughDiscountPerBu: 0.85,
  });
  assert.ok(dry.shrinkPct > 3.0 && dry.shrinkPct < 3.6, `Expected CGC canola shrink ~3.33%, got ${dry.shrinkPct}`);
  assert.ok(['dry_on_farm', 'sell_tough'].includes(dry.betterOption));
}

// 20. Grain Marketing & Contract Book (#13)
{
  const book = econ.calculateGrainContractBook({
    crop: 'Canola',
    totalExpectedBu: 20000,
    liveBidPerBu: 16.50,
    contracts: [
      { id: 'c1', type: 'Flat Cash', bushels: 5000, pricePerBu: 17.10, deliveryWindow: 'Oct', buyer: 'Viterra', status: 'Open' },
      { id: 'c2', type: 'Basis', bushels: 4000, futuresPerBu: 16.80, basisPerBu: -0.60, deliveryWindow: 'Nov', buyer: 'Cargill', status: 'Open' },
      { id: 'c3', type: 'HTA', bushels: 3000, futuresPerBu: 17.00, basisPerBu: -0.40, deliveryWindow: 'Dec', buyer: 'G3', status: 'Open' },
    ],
  });
  assert.equal(book.pricedBu, 12000);
  assert.equal(book.unpricedBu, 8000);
  assert.equal(book.pctPriced, 60);
  assert.equal(book.contractRows[0].effectivePricePerBu, 17.10);
  assert.equal(book.contractRows[1].effectivePricePerBu, 16.20);
  assert.equal(book.contractRows[2].effectivePricePerBu, 16.60);
  assert.equal(book.contractRows[0].mtmDeltaTotal, 3000);
  assert.equal(book.contractRows[1].mtmDeltaTotal, -1200);
  assert.equal(book.contractRows[2].mtmDeltaTotal, 300);
  assert.equal(book.markToMarketDeltaTotal, 2100);
  assert.equal(book.warnings.length, 0);
  assert.ok(book.blendedPortfolioPerBu > 16.50 && book.blendedPortfolioPerBu < 17.10);

  const over = econ.calculateGrainContractBook({
    crop: 'CWRS Wheat',
    totalExpectedBu: 10000,
    liveBidPerBu: 8.50,
    contracts: [{ id: 'o1', type: 'Flat Cash', bushels: 12000, pricePerBu: 9.00 }],
  });
  assert.equal(over.pctPriced, 120);
  assert.equal(over.unpricedBu, 0);
  assert.ok(over.warnings.some((w) => /over-contracted/i.test(w)), 'Expected over-contracted warning');
}

// 21. Harvest: CGC Moisture Shrink, Wet/Dry Blend & Bin Probe Safety (#14)
{
  const shrink = econ.calculateCgcMoistureShrink({
    crop: 'Canola',
    wetBushels: 10000,
    startMoisturePct: 12.0,
    targetMoisturePct: 10.0,
    handlingLossPct: 0.5,
    dryingCostPerPtPerBu: 0.04,
    grainPricePerBu: 16.5,
  });
  assert.ok(Math.abs(shrink.moistureShrinkPct - 2.22) < 0.05, `Expected ~2.22% moisture shrink, got ${shrink.moistureShrinkPct}`);
  assert.ok(Math.abs(shrink.totalShrinkPct - 2.72) < 0.05, `Expected ~2.72% total shrink, got ${shrink.totalShrinkPct}`);
  assert.equal(shrink.dryingCostTotal, 800);
  assert.ok(shrink.dryBushels < 10000 && shrink.waterLossBushels > 200);
  assert.ok(shrink.dryNetValue > 150000);

  const blendSolved = econ.calculateWetDryBlend({
    wetBushels: 5000,
    wetMoisturePct: 18.0,
    dryBushels: 0,
    dryMoisturePct: 12.0,
    targetMoisturePct: 14.5,
  });
  assert.ok(Math.abs(blendSolved.dryBushelsNeeded - 7000) < 1, `Expected 7000 dry bu needed, got ${blendSolved.dryBushelsNeeded}`);
  assert.equal(blendSolved.blendedMoisturePct, 14.5);
  assert.equal(blendSolved.blendedTotalBushels, 12000);

  const blendFixed = econ.calculateWetDryBlend({
    wetBushels: 4000,
    wetMoisturePct: 12.0,
    dryBushels: 4000,
    dryMoisturePct: 8.0,
  });
  assert.equal(blendFixed.blendedMoisturePct, 10.0);
  assert.equal(blendFixed.blendedTotalBushels, 8000);

  const canolaSafe = econ.evaluateBinProbeSafety({ crop: 'Canola', moisturePct: 8.2, grainTempC: 10, bushels: 5000 });
  assert.equal(canolaSafe.status, 'safe');
  assert.equal(canolaSafe.dryThresholdPct, 8.5);

  const canolaRiskCool = econ.evaluateBinProbeSafety({ crop: 'Canola', moisturePct: 10.8, grainTempC: 10, bushels: 5000 });
  const canolaRiskHot = econ.evaluateBinProbeSafety({ crop: 'Canola', moisturePct: 10.8, grainTempC: 24, bushels: 5000 });
  assert.equal(canolaRiskHot.status, 'spoil_risk');
  assert.ok(canolaRiskHot.safeDaysEstimate < canolaRiskCool.safeDaysEstimate, 'Higher grain temp >15C must sharply cut safe days');

  assert.equal(econ.evaluateBinProbeSafety({ crop: 'Wheat', moisturePct: 14.5, grainTempC: 12 }).dryThresholdPct, 14.5);
  assert.equal(econ.evaluateBinProbeSafety({ crop: 'Barley', moisturePct: 14.8, grainTempC: 12 }).dryThresholdPct, 14.8);
  assert.equal(econ.evaluateBinProbeSafety({ crop: 'Oats', moisturePct: 13.5, grainTempC: 12 }).dryThresholdPct, 13.5);
  assert.equal(econ.evaluateBinProbeSafety({ crop: 'Peas', moisturePct: 16.0, grainTempC: 12 }).dryThresholdPct, 16.0);
  assert.equal(econ.evaluateBinProbeSafety({ crop: 'Lentils', moisturePct: 14.0, grainTempC: 12 }).dryThresholdPct, 14.0);
}

// 22. BRRM: AgriStability 5-Year Olympic Average Margin (#19)
{
  const agri = econ.calculateAgriStability({
    historicalMargins: [100000, 300000, 200000, 250000, 150000],
    currentProgramMargin: 100000,
  });
  // Sorted: [100k, 150k, 200k, 250k, 300k] -> trimmed [150k, 200k, 250k] -> avg 200k
  assert.equal(agri.olympicRefMargin, 200000);
  assert.equal(agri.triggerMargin, 140000);
  assert.equal(agri.marginShortfall, 40000);
  assert.equal(agri.estimatedPayout, 32000);
  assert.equal(agri.paymentTriggered, true);
  assert.equal(agri.revenueDropToTrigger, 0);

  const agriNoPay = econ.calculateAgriStability({
    historicalMargins: [200000, 200000],
    currentProgramMargin: 180000,
  });
  assert.equal(agriNoPay.olympicRefMargin, 200000);
  assert.equal(agriNoPay.paymentTriggered, false);
  assert.equal(agriNoPay.estimatedPayout, 0);
  assert.equal(agriNoPay.revenueDropToTrigger, 40000);

  const agri3 = econ.calculateAgriStability({
    historicalMargins: [100000, 180000, 500000],
    currentProgramMargin: 100000,
  });
  assert.equal(agri3.olympicRefMargin, 180000);

  const agriCap = econ.calculateAgriStability({
    historicalMargins: [10000000, 10000000, 10000000, 10000000, 10000000],
    currentProgramMargin: 0,
  });
  assert.equal(agriCap.estimatedPayout, 3000000, 'AgriStability payout must be capped at $3,000,000');
}

// 23. Land: Farmland Buy vs Rent & DSCR Stress Covenant (#21)
{
  const land = econ.calculateFarmlandBuyVsRent({});
  assert.equal(land.totalPurchasePrice, 512000);
  assert.equal(land.downPayment, 102400);
  assert.equal(land.loanPrincipal, 409600);
  assert.ok(land.annualDebtService > 28000 && land.annualDebtService < 31000);
  assert.ok(land.totalAnnualOwnershipCostPerAcre > land.annualDebtServicePerAcre);
  assert.equal(land.stressedRatePct, 7.25);
  assert.ok(land.stressedAnnualDebtService > land.annualDebtService);
  assert.ok(land.stressedDscr < land.baseDscr);
  assert.equal(typeof land.passesBaseCovenant, 'boolean');
  assert.equal(typeof land.passesStressCovenant, 'boolean');
  assert.ok(Number.isFinite(land.impliedAppreciationBreakevenPct));
}

// 24. Livestock: Feedlot Closeout & LPI Strike Options (#18)
{
  const fl = econ.calculateFeedlotCloseout({});
  assert.equal(fl.totalGainLb, 700);
  assert.ok(fl.daysOnFeed > 210 && fl.daysOnFeed < 225, `Expected ~219 DOF, got ${fl.daysOnFeed}`);
  assert.ok(fl.feedCostPerHead > 500 && fl.feedCostPerHead < 800);
  assert.ok(fl.totalCostOfGainPerLb > fl.feedOnlyCogPerLb);
  assert.ok(fl.breakEvenSalePerCwt > 240 && fl.breakEvenSalePerCwt < 340);
  assert.equal(fl.projectedLotNet, Number((fl.projectedNetPerHead * 100).toFixed(2)));
  assert.equal(fl.lpiStrikeOptions.length, 4);
  assert.deepEqual(fl.lpiStrikeOptions.map((o) => o.weeks), [12, 16, 20, 24]);
  for (const opt of fl.lpiStrikeOptions) {
    assert.ok(opt.strikePerCwt > opt.netFloorPerCwt && opt.estPremiumPerCwt > 0);
  }
}

// 25. Crop Profitability & Sensitivity: SCIC Coverage Options & Floor Overlay (#20)
{
  const scic = econ.calculateScicCoverageOptions({
    crop: 'Canola',
    acres: 640,
    longTermAvgYield: 42,
    basePrice: 16.5,
    contractPrice: 17.2,
    variableCostPerAc: 310,
    totalCostPerAc: 465,
    hailCoveragePerAc: 200,
    hailRatePct: 3.5,
  });
  assert.equal(scic.tiers.length, 4);
  assert.deepEqual(scic.tiers.map((t) => t.coveragePct), [50, 60, 70, 80]);
  assert.ok(scic.tiers[3].revenueFloorPerAc > scic.tiers[0].revenueFloorPerAc);
  assert.ok(scic.tiers[2].contractPriceFloorPerAc > scic.tiers[2].revenueFloorPerAc);
  assert.equal(scic.tiers[0].hailPremiumPerAc, 7);

  const simNoOverlay = econ.simulateFarmFinancialRisk({ acres: 640, expectedYield: 42, expectedPrice: 16.5 });
  assert.equal(simNoOverlay.adverseCase.scicIndemnityPerAc, undefined, 'No overlay should preserve legacy output');

  const simWithOverlay = econ.simulateFarmFinancialRisk(
    { acres: 640, expectedYield: 42, expectedPrice: 16.5 },
    { grainPricePct: -20, yieldPct: -35 },
    { scicFloorOverlay: { coveragePct: 70, longTermAvgYield: 42, basePrice: 16.5, premiumPerAc: 15 } }
  );
  assert.ok(simWithOverlay.userCase.scicIndemnityPerAc > 0, 'Deep yield/price drop should trigger SCIC indemnity');
  assert.ok(simWithOverlay.userCase.scicWholeFarmProfit > simWithOverlay.userCase.wholeFarmProfit);
}

// 26. Machinery: After-Tax CCA & AIIP First-Year Option (#24)
{
  const machBase = econ.calculateMachineryOwnVsRent({});
  assert.equal(machBase.afterTax.marginalTaxRatePct, 0);
  assert.equal(machBase.afterTax.ccaClass, 10);
  assert.equal(machBase.afterTax.ccaRatePct, 30);
  assert.equal(machBase.afterTax.totalCcaTaxShieldPv, 0);
  assert.equal(machBase.afterTax.afterTaxOwnPv, machBase.presentValueOwnership);
  assert.equal(machBase.afterTax.afterTaxRentPv, machBase.presentValueRental);

  const machAiip = econ.calculateMachineryOwnVsRent({ marginalTaxRatePct: 27, ccaClass: 10, aiipFirstYear: true });
  const machHalf = econ.calculateMachineryOwnVsRent({ marginalTaxRatePct: 27, ccaClass: 10, aiipFirstYear: false });
  assert.ok(machAiip.afterTax.totalCcaTaxShieldPv > machHalf.afterTax.totalCcaTaxShieldPv, 'AIIP 1.5x should produce higher PV tax shield than half-year rule');
  assert.ok(machAiip.afterTax.ccaSchedule[0].ccaDeduction > machHalf.afterTax.ccaSchedule[0].ccaDeduction * 2.5);
  assert.ok(machAiip.afterTax.afterTaxOwnPv < machAiip.presentValueOwnership);

  const machClass16 = econ.calculateMachineryOwnVsRent({ marginalTaxRatePct: 27, ccaClass: 16 });
  assert.equal(machClass16.afterTax.ccaRatePct, 40);
  const machClass8 = econ.calculateMachineryOwnVsRent({ marginalTaxRatePct: 27, ccaClass: 8 });
  assert.equal(machClass8.afterTax.ccaRatePct, 20);
}

// 27. Tax Planner: Cash-Basis Sole Prop & Corporate SBD Smoothing (#36)
{
  const sp = econ.calculateCashBasisTaxPlan({
    projectedNetFarmIncome: 240000,
    entityType: 'sole_prop',
    deferredGrainTickets: 40000,
    inputPrepayAmount: 35000,
    rrspContribution: 10000,
  });
  assert.equal(sp.entityType, 'sole_prop');
  assert.equal(sp.baselineTaxableIncome, 240000);
  assert.equal(sp.adjustedTaxableIncome, 155000);
  assert.ok(sp.baselineTax > sp.adjustedTax, 'Deferrals + RRSP should lower current-year sole prop tax');
  assert.equal(sp.estimatedTaxDeferredOrSaved, Number((sp.baselineTax - sp.adjustedTax).toFixed(2)));
  assert.equal(sp.baselineMarginalRatePct, 43.5);
  assert.equal(sp.adjustedMarginalRatePct, 40.5);
  assert.equal(sp.sbdHeadroomRemaining, null);
  assert.ok(/CRA|CPA/i.test(sp.disclaimer), 'Expected explicit CRA/CPA disclaimer');

  const spZero = econ.calculateCashBasisTaxPlan({
    projectedNetFarmIncome: 0,
    entityType: 'sole_prop',
    deferredGrainTickets: 0,
    inputPrepayAmount: 0,
  });
  assert.equal(spZero.baselineTax, 0);
  assert.equal(spZero.adjustedTax, 0);
  assert.equal(spZero.effectiveRateBeforePct, 0);
  assert.equal(spZero.effectiveRateAfterPct, 0);

  const corp = econ.calculateCashBasisTaxPlan({
    projectedNetFarmIncome: 650000,
    entityType: 'corp',
    deferredGrainTickets: 100000,
    inputPrepayAmount: 75000,
    corpSmallBusinessLimit: 500000,
  });
  assert.equal(corp.entityType, 'corp');
  assert.equal(corp.baselineTaxableIncome, 650000);
  assert.equal(corp.adjustedTaxableIncome, 475000);
  assert.equal(corp.baselineMarginalRatePct, 27);
  assert.equal(corp.adjustedMarginalRatePct, 10);
  // Baseline corp tax: 500k*10% + 100k*16% + 50k*27% = 50000 + 16000 + 13500 = 79500
  assert.equal(corp.baselineTax, 79500);
  // Adjusted corp tax: 475k*10% = 47500
  assert.equal(corp.adjustedTax, 47500);
  assert.equal(corp.estimatedTaxDeferredOrSaved, 32000);
  assert.equal(corp.sbdHeadroomRemaining, 25000);
}

// 28. Worker B Regression Suite (CCA Continuing Pool, CRA EAC, 0%-Down Equity NPV, Machinery Recapture/Loss, Tax OIA & Corp RRSP, Canfax Avg, Off-Farm Month/Alias)
{
  // (a) Continuing CCA pool with endingUcc > salvage produces positive terminalTaxAdjustment
  const contLoss = equipNpv.buildCcaSchedule({
    purchaseCost: 200000,
    salvageValue: 30000,
    horizonYears: 5,
    ccaClass: 8,
    ccaFirstYearRule: 'half_year',
    terminalTreatment: 'continuing_pool',
    taxRate: 0.11,
    wacc: 0.08,
  });
  assert.ok(contLoss.endingUcc > 30000, `Expected endingUcc > 30000, got ${contLoss.endingUcc}`);
  const expectedAdj = Math.round(((contLoss.endingUcc - 30000) * 0.20 * 0.11) / (0.08 + 0.20) * 100) / 100;
  assert.ok(Math.abs(contLoss.terminalTaxAdjustment - expectedAdj) < 0.02, `Expected continuing_pool adj ~${expectedAdj}, got ${contLoss.terminalTaxAdjustment}`);
  assert.ok(contLoss.terminalTaxAdjustment > 0, 'continuing_pool with endingUcc > salvage must yield positive tax shield adjustment');
  assert.equal(contLoss.terminalRecaptureOrLoss, 0);

  const contRecap = equipNpv.buildCcaSchedule({
    purchaseCost: 200000,
    salvageValue: 120000,
    horizonYears: 5,
    ccaClass: 10,
    ccaFirstYearRule: 'aiip_rii',
    terminalTreatment: 'continuing_pool',
    taxRate: 0.11,
    wacc: 0.08,
  });
  assert.ok(contRecap.endingUcc < 120000, `Expected endingUcc < 120000, got ${contRecap.endingUcc}`);
  assert.ok(contRecap.terminalTaxAdjustment < 0, 'continuing_pool with salvage > endingUcc must yield negative tax shield adjustment');

  // (b) CRA Tax row in 6-method table uses true after-tax EAC (and matches SK Economic at 0% tax)
  const presets = equipNpv.getPresets({ edition: editionsData[0], soilZone: 'dark_brown', totalAcres: 3200 });
  const combEval = equipNpv.evaluateEquipmentBudget(presets.combine);
  const craRow = combEval.methodRows.find((m) => m.id === 'cra_tax');
  const skRow = combEval.methodRows.find((m) => m.id === 'sk_economic');
  assert.ok(craRow && skRow);
  assert.ok(craRow.costPerUnit > 35 && craRow.costPerUnit < skRow.costPerUnit, `Expected CRA Tax EAC/ac (${craRow.costPerUnit}) realistically close to and below SK Economic (${skRow.costPerUnit})`);
  assert.equal(craRow.costPerUnit, Math.round((craRow.annualTotalCost / combEval.params.annualUnits) * 100) / 100);
  assert.equal(craRow.deltaVsCustomAnnual, Math.round((combEval.yr1CustomTotal - craRow.annualTotalCost) * 100) / 100);

  const combZeroTax = equipNpv.evaluateEquipmentBudget({ ...presets.combine, taxRatePct: 0 });
  const craZero = combZeroTax.methodRows.find((m) => m.id === 'cra_tax');
  const skZero = combZeroTax.methodRows.find((m) => m.id === 'sk_economic');
  assert.ok(Math.abs(craZero.annualTotalCost - skZero.annualTotalCost) < 0.05, `At 0% tax, CRA EAC (${craZero.annualTotalCost}) must match SK Economic (${skZero.annualTotalCost})`);

  // (c) 100% financing (0% down): equityNpv must match schedule[n].cumDiscEcf unconditionally
  const zeroDown = equipNpv.evaluateEquipmentBudget({ ...presets.combine, downPaymentPct: 0 });
  const lastSched = zeroDown.schedule[zeroDown.schedule.length - 1];
  assert.equal(zeroDown.downPayment, 0);
  assert.equal(zeroDown.equityNpv, lastSched.cumDiscEcf, `0%-down equityNpv (${zeroDown.equityNpv}) must equal schedule[n].cumDiscEcf (${lastSched.cumDiscEcf})`);
  assert.notEqual(zeroDown.equityNpv, zeroDown.projectNpv, '0%-down equityNpv should reflect levered cash flows discounted at costOfEquity, not projectNpv');

  // (d) Machinery terminal CCA recapture & terminal loss
  const machRecap = econ.calculateMachineryOwnVsRent({
    purchaseCost: 400000, salvageValue: 160000, usefulLifeYears: 8, marginalTaxRatePct: 27, ccaClass: 10, aiipFirstYear: false,
  });
  assert.ok(machRecap.afterTax.terminalRecaptureOrLoss > 0, 'Expected positive recapture when salvage > closingUccEnd');
  assert.ok(machRecap.afterTax.terminalTaxAdjPv < 0, 'Recapture must produce negative terminalTaxAdjPv');
  assert.equal(machRecap.afterTax.terminalRecaptureOrLoss, Number((160000 - machRecap.afterTax.closingUccEnd).toFixed(2)));

  const machLoss = econ.calculateMachineryOwnVsRent({
    purchaseCost: 400000, salvageValue: 10000, usefulLifeYears: 5, marginalTaxRatePct: 27, ccaClass: 8, aiipFirstYear: false,
  });
  assert.ok(machLoss.afterTax.terminalRecaptureOrLoss < 0, 'Expected negative terminal loss when salvage < closingUccEnd');
  assert.ok(machLoss.afterTax.terminalTaxAdjPv > 0, 'Terminal loss must produce positive terminalTaxAdjPv');

  const machZeroTax = econ.calculateMachineryOwnVsRent({ marginalTaxRatePct: 0 });
  assert.equal(machZeroTax.afterTax.terminalTaxAdjPv, 0);
  assert.equal(machZeroTax.afterTax.afterTaxOwnPv, machZeroTax.presentValueOwnership);

  // (e) Tax OIA inclusion sign (ITA s. 28(1)(b)) & corporate RRSP exclusion
  const spOia = econ.calculateCashBasisTaxPlan({
    entityType: 'sole_prop',
    projectedNetFarmIncome: 200000,
    deferredGrainTickets: 20000,
    inputPrepayAmount: 10000,
    optionalInventoryAdjustment: 50000,
    rrspContribution: 15000,
  });
  // 200k - (20k + 10k + 15k) + 50k = 205k
  assert.equal(spOia.adjustedTaxableIncome, 205000, 'OIA must ADD to current-year taxable income');
  assert.ok(/30,000\.00/.test(spOia.nextYearTaxReversalNote) && /50,000\.00.*deduction/i.test(spOia.nextYearTaxReversalNote), `Unexpected reversal note: ${spOia.nextYearTaxReversalNote}`);
  assert.ok(spOia.strategiesSummary.some((s) => /income inclusion/i.test(s) && /reverses as a deduction/i.test(s)));

  const corpRrsp = econ.calculateCashBasisTaxPlan({
    entityType: 'corp',
    projectedNetFarmIncome: 400000,
    deferredGrainTickets: 0,
    inputPrepayAmount: 0,
    optionalInventoryAdjustment: 25000,
    rrspContribution: 30000,
    corpSmallBusinessLimit: 500000,
  });
  // Corp RRSP disallowed -> 400k - 0 + 25k = 425k
  assert.equal(corpRrsp.adjustedTaxableIncome, 425000, 'Corporate entity must disallow personal RRSP deduction and include OIA');
  assert.ok(corpRrsp.strategiesSummary.some((s) => /RRSP/i.test(s) && /not deductible by a corporation/i.test(s)), 'Expected corp RRSP exclusion note');

  // (f) Livestock Canfax Avg regex matches both "Canfax Avg" and "Official Canfax Avg"
  const bmShort = econ.deriveLiveCattleBenchmarks({
    livestock: { benchmarks: [{ label: 'AB Fed Steers & Heifers (Canfax Avg)', value: '$291/cwt live' }] },
  });
  const bmOfficial = econ.deriveLiveCattleBenchmarks({
    livestock: { benchmarks: [{ label: 'AB Fed Steers & Heifers (Official Canfax Avg)', value: '$294/cwt live' }] },
  });
  assert.equal(bmShort.fedLiveCwt, 291);
  assert.equal(bmOfficial.fedLiveCwt, 294);

  // (g) Off-farm income string month normalization & investments_other alias
  const febLease = econ.createOffFarmIncome('surface_lease', { annualAmount: 9500, frequency: 'annual', primaryMonth: 'feb' });
  const novRent = econ.createOffFarmIncome('land_rent_in', { annualAmount: 12000, frequency: 'semi_annual', primaryMonth: 'April', secondaryMonth: 'November' });
  const divAlias = econ.createOffFarmIncome('investments_other', { annualAmount: 4000, frequency: 'quarterly', primaryMonth: 'mar' });
  assert.equal(febLease.primaryMonth, 2);
  assert.equal(novRent.primaryMonth, 4);
  assert.equal(novRent.secondaryMonth, 11);
  assert.equal(divAlias.category, 'other_off_farm');
  assert.equal(divAlias.primaryMonth, 3);
  const offCheck = econ.calculateOffFarmIncomePortfolio([febLease]);
  assert.equal(offCheck.monthlyInflows[1], 9500, 'Annual surface lease with primaryMonth "feb" must land in February (index 1)');
  assert.equal(offCheck.monthlyInflows[2], 0, 'March (index 2) must be 0 for February annual lease');
}

// 29. Tab E Custom Grain Delivery Schedules, StatCan Seasonality & LOC/Profit Optimizer
{
  const statcanData = require('../data/history/statcan_5yr_prices.json');

  // (a) Custom grain weights & presets sum strictly to 100% and alter monthly inflows
  const customWeights = [20, 20, 10, 5, 5, 5, 5, 5, 5, 10, 5, 5];
  const cfCustom = econ.calculateFarmCashFlow({
    enterpriseScope: 'grain',
    openingCash: 100000,
    expectedGrainSales: 1000000,
    grainSalesWeights: customWeights,
    locInterestRatePct: 5.45,
  });
  assert.equal(cfCustom.months[0].grainSales, 200000, 'Jan custom 20% weight should yield $200,000');
  assert.equal(cfCustom.months[9].grainSales, 100000, 'Oct custom 10% weight should yield $100,000');
  assert.equal(cfCustom.totalGrainInflows, 1000000);

  const cfHarvest = econ.calculateFarmCashFlow({
    enterpriseScope: 'grain',
    openingCash: 100000,
    expectedGrainSales: 1000000,
    grainDeliveryPreset: 'harvest_heavy',
    locInterestRatePct: 5.45,
  });
  const cfDeferred = econ.calculateFarmCashFlow({
    enterpriseScope: 'grain',
    openingCash: 100000,
    expectedGrainSales: 1000000,
    grainDeliveryPreset: 'deferred_jan_feb',
    locInterestRatePct: 5.45,
  });
  assert.ok(cfDeferred.peakOperatingLineNeeded < cfHarvest.peakOperatingLineNeeded, 'Deferred Jan-Feb cash should cut spring LOC draw vs Harvest Heavy');

  // (b) Detrended StatCan seasonality from live 32-10-0077-01 JSON
  const season = econ.computeStatCanSeasonality(statcanData, [
    { crop: 'Canola', revenueShare: 0.5 },
    { crop: 'CWRS Spring Wheat', revenueShare: 0.3 },
    { crop: 'Red Lentils', revenueShare: 0.2 },
  ]);
  assert.equal(season.blended.multipliers.length, 12);
  assert.equal(season.crops.lentils.peakMonth, 'Jan', 'StatCan SK lentils should peak in Jan');
  assert.equal(season.crops.canola.peakMonth, 'Jun', 'StatCan SK canola should peak in Jun');
  assert.ok(season.blended.spreadPct > 6, `Expected meaningful blended seasonal spread, got ${season.blended.spreadPct}`);

  // (c) Contract Book delivery window floor parsing
  const floors = econ.parseContractBookFloors({
    liveBidPerBu: 16.5,
    contracts: [
      { id: 'c1', type: 'Flat Cash', bushels: 10000, pricePerBu: 16.8, deliveryWindow: 'Oct 2027', status: 'Open' },
      { id: 'c2', type: 'Basis', bushels: 5000, futuresPerBu: 17.5, basisPerBu: -0.9, deliveryWindow: 'Dec 2027', status: 'Open' },
      { id: 'c3', type: 'Flat Cash', bushels: 20000, pricePerBu: 17.0, deliveryWindow: 'Nov 2027', status: 'Cancelled' },
    ],
  }, 1000000);
  assert.equal(floors.floorPct[9], 16, 'Oct $168k / $1M should lock 16% floor');
  assert.equal(floors.floorPct[11], 8, 'Dec $83k / $1M should lock 8% floor');
  assert.equal(floors.floorPct[10], 0, 'Cancelled Nov contract must not lock floor');

  // (d) Multi-goal optimizer guardrails, LOC reduction & seasonal profit lift
  const optInputs = {
    enterpriseScope: 'grain',
    openingCash: 120000,
    expectedGrainSales: 1480000,
    inputPrepayments: 320000,
    operatingExpenses: 460000,
    loanPayments: 165000,
    landRent: 294400,
    machineryCosts: 115000,
    locInterestRatePct: 5.45,
    locLimit: 350000,
  };
  const optLoc = econ.optimizeGrainDeliverySchedule(optInputs, {
    goal: 'min_loc',
    seasonality: season,
    maxMonthPct: 25,
    roadBanCap: true,
    roadBanMaxPct: 10,
    capOldCrop: true,
    maxOldCropPct: 55,
    storageCostPctPerMonth: 0.35,
    floorPct: floors.floorPct,
  });
  const sumW = optLoc.recommendedWeightsPct.reduce((s, x) => s + x, 0);
  const oldW = optLoc.recommendedWeightsPct.slice(0, 7).reduce((s, x) => s + x, 0);
  assert.equal(sumW, 100, 'Optimized weights must sum strictly to 100%');
  assert.ok(oldW <= 55, `Jan-Jul old-crop share (${oldW}%) must respect 55% cap`);
  assert.ok(optLoc.recommendedWeightsPct[3] <= 10 && optLoc.recommendedWeightsPct[4] <= 10, 'Apr & May must respect 10% spring road-ban cap');
  assert.ok(optLoc.recommendedWeightsPct[9] >= 16 && optLoc.recommendedWeightsPct[11] >= 8, 'Contracted Oct/Dec floors must be honored');
  assert.ok(optLoc.recommendedWeightsPct.every((w) => w <= 25), 'Every month must respect 25% maxMonthPct cap');
  assert.ok(optLoc.deltas.peakLocSaved > 50000, `min_loc should significantly cut peak LOC, saved ${optLoc.deltas.peakLocSaved}`);

  const optProfit = econ.optimizeGrainDeliverySchedule(optInputs, {
    goal: 'max_profit',
    seasonality: season,
    maxMonthPct: 25,
    roadBanCap: true,
    roadBanMaxPct: 10,
    capOldCrop: true,
    maxOldCropPct: 55,
    storageCostPctPerMonth: 0.35,
  });
  assert.equal(optProfit.recommendedWeightsPct.reduce((s, x) => s + x, 0), 100);
  assert.ok(optProfit.deltas.netAnnualAdvantage > 15000, `max_profit should produce positive net annual advantage, got ${optProfit.deltas.netAnnualAdvantage}`);
  assert.ok(optProfit.deltas.seasonalPriceLift > 15000, `max_profit should capture historical seasonal price lift, got ${optProfit.deltas.seasonalPriceLift}`);
  assert.ok(/Statistics Canada/i.test(optProfit.legalDisclaimer) && /not/i.test(optProfit.legalDisclaimer), 'Must include StatCan attribution & educational disclaimer');
}

console.log('ALL FARM ECONOMICS, SCIC/CGC UNITS, EQUIPMENT NPV & MULTI-PORTFOLIO LIVESTOCK TESTS PASSED (29/29 suites).');

