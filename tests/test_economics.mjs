#!/usr/bin/env node
// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Independent numerical verification tests for all 5 Farm Economics calculators & GDD engine.

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const econ = require('../lib/economics.js');

// 1. Crop Break-Even Calculator (Known Numerical Example)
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
  // Total expense/ac = 80+140+60+25+55+20+90+20+10 = 500.00
  assert.equal(res.expensePerAcre, 500);
  assert.equal(res.totalExpenses, 500000);
  assert.equal(res.expensePerBushel, 12.5);
  assert.equal(res.breakEvenPrice, 12.5);
  // Break-even yield = 500 / 15 = 33.33 bu/ac
  assert.equal(res.breakEvenYield, 33.33);
  // Expected revenue = 40 * 15 * 1000 = 600,000 -> Operating Margin = +100,000 (+100/ac)
  assert.equal(res.expectedGrossRevenue, 600000);
  assert.equal(res.operatingMarginTotal, 100000);
  assert.equal(res.operatingMarginPerAc, 100);
  assert.equal(res.operatingMarginPerBu, 2.5);
  assert.equal(res.sensitivity.length, 3);
  assert.ok(res.disclosure.includes('net farm income'));
}

// 2. Fertilizer Economics Calculator (Urea 46-0-0 vs UAN 28-0-0 & Custom Blend)
{
  const urea = econ.calculateFertilizerEconomics({
    productCode: 'urea',
    costPerTonne: 1014.13, // ~1.00/lb N since 46% * 2204.62262 = 1014.126 lb N/tonne
    applicationRateLbAc: 200,
  });
  assert.equal(urea.nPct, 46);
  assert.equal(urea.pPct, 0);
  assert.equal(urea.appliedNLbAc, 92);
  assert.equal(urea.costPerLbN, 1.0);
  assert.equal(urea.costPerAcre, 92.0);

  const map = econ.calculateFertilizerEconomics({
    productCode: 'map',
    costPerTonne: 1598,
    applicationRateLbAc: 60,
  });
  assert.equal(map.analysis, '11-52-0-0');
  assert.equal(map.appliedPLbAc, 31.2);
  assert.equal(map.appliedNLbAc, 6.6);
  assert.ok(map.costPerLbP > 1.3 && map.costPerLbP < 1.45);

  const cmp = econ.compareFertilizerBlends(
    { productCode: 'urea', costPerTonne: 1000, applicationRateLbAc: 180 },
    { productCode: 'uan', costPerTonne: 720, applicationRateLbAc: 295.7 }
  );
  // 180 lb urea @ $1000/t = $81.65/ac; 295.7 lb UAN @ $720/t = $96.57/ac -> Urea cheaper by $14.92/ac
  assert.equal(cmp.cheaperPerAcre, 'Urea (46-0-0)');
  assert.ok(cmp.savingsPerAcre > 14 && cmp.savingsPerAcre < 16);
}

// 3. Crop Rotation Economics
{
  const rot = econ.calculateCropRotation([
    { cropType: 'Canola', acres: 500, expectedYield: 42, expectedPrice: 16, variablePerAc: 340, fixedPerAc: 160 },
    { cropType: 'CWRS Wheat', acres: 500, expectedYield: 55, expectedPrice: 8.5, variablePerAc: 240, fixedPerAc: 150 },
  ]);
  // Canola rev = 672/ac * 500 = 336,000; Wheat rev = 467.5/ac * 500 = 233,750 -> Total = 569,750
  assert.equal(rot.totalAcres, 1000);
  assert.equal(rot.totalRevenue, 569750);
  assert.equal(rot.totalVariable, 290000);
  assert.equal(rot.totalFixed, 155000);
  assert.equal(rot.totalGrossMargin, 279750);
  assert.equal(rot.totalOperatingMargin, 124750);
  assert.equal(rot.yieldScenarios.length, 3);
}

// 4. Machinery Ownership vs Rental
{
  const mach = econ.calculateMachineryOwnVsRent({
    purchaseCost: 400000,
    salvageValue: 160000,
    usefulLifeYears: 8,
    interestRatePct: 6,
    annualMaintenance: 10000,
    annualInsurance: 4000,
    annualStorage: 2000,
    operatingCostPerUnit: 80,
    annualUsage: 300,
    usageUnit: 'hours',
    rentalRatePerUnit: 300,
    rentalFixedFee: 1000,
  });
  // Depreciation = (400k-160k)/8 = 30,000; Avg inv = 280,000 * 6% = 16,800
  // Fixed ownership = 30,000 + 16,800 + 10,000 + 4,000 + 2,000 = 62,800
  // Operating = 80 * 300 = 24,000 -> Total ownership = 86,800
  // Rental = 300 * 300 + 1,000 = 91,000 -> Ownership saves $4,200/yr
  // Breakeven hours = (62,800 - 1,000) / (300 - 80) = 61,800 / 220 = 280.91 hours
  assert.equal(mach.annualDepreciation, 30000);
  assert.equal(mach.annualFinancingCost, 16800);
  assert.equal(mach.totalAnnualFixedOwnership, 62800);
  assert.equal(mach.totalAnnualOwnership, 86800);
  assert.equal(mach.totalAnnualRental, 91000);
  assert.equal(mach.annualAdvantageOwn, 4200);
  assert.equal(mach.breakEvenUsage, 280.91);
}

// 5. Annual Farm Cash Flow & CSV Export
{
  const cf = econ.calculateFarmCashFlow({
    openingCash: 40000,
    expectedGrainSales: 800000,
    inputPrepayments: 160000,
    operatingExpenses: 240000,
    loanPayments: 80000,
    landRent: 100000,
    machineryCosts: 60000,
  });
  // Total inflows = 800k, total outflows = 640k -> net = +160k -> ending cash = 200k
  assert.equal(cf.totalInflows, 800000);
  assert.equal(cf.totalOutflows, 640000);
  assert.equal(cf.annualNetCashFlow, 160000);
  assert.equal(cf.endingCash, 200000);
  assert.equal(cf.periods.length, 4);
  const csv = econ.cashFlowToCsv(cf);
  assert.ok(csv.includes('Quarter,Grain Sales ($)'));
  assert.ok(csv.includes('"ANNUAL TOTAL",800000'));
}

// 6. Growing Degree Days (Base 5C)
{
  const gdd = econ.calculateGddSeries(
    [
      { date: '2026-06-01', highC: 22, lowC: 8 },  // mean 15 -> 10 GDD
      { date: '2026-06-02', highC: 6, lowC: 0 },   // mean 3 -> 0 GDD
      { date: '2026-06-03', highC: 25, lowC: 11 }, // mean 18 -> 13 GDD
    ],
    5
  );
  assert.equal(gdd.totalGdd, 23);
}

console.log('ALL FARM ECONOMICS ENGINE NUMERICAL TESTS PASSED (6/6 suites).');
