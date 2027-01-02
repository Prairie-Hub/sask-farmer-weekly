// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Farmland Buy vs Rent & DSCR Stress Test Engine (/src/economics/land/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsLand = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { num, nonNeg, round2 } = V;

  function calcAnnualDebtPayment(principal, annualRatePct, years) {
    if (principal <= 0 || years <= 0) return 0;
    const r = Math.max(0, annualRatePct) / 100;
    if (r === 0) return principal / years;
    return (principal * r) / (1 - Math.pow(1 + r, -years));
  }

  /**
   * Calculate farmland purchase vs cash rent economics, DSCR, and renewal rate stress covenant.
   */
  function calculateFarmlandBuyVsRent(raw = {}) {
    const acres = Math.max(0.01, nonNeg(raw.acres, 160));
    const pricePerAcre = nonNeg(raw.pricePerAcre, 3200);
    const downPaymentPct = Math.min(100, Math.max(0, num(raw.downPaymentPct, 20)));
    const mortgageRatePct = nonNeg(raw.mortgageRatePct, 5.25);
    const amortYears = Math.max(1, num(raw.amortYears, 25));
    const cashRentPerAcre = nonNeg(raw.cashRentPerAcre, 85);
    const propertyTaxPerAcre = nonNeg(raw.propertyTaxPerAcre, 12);
    const netOperatingIncomePerAcre = num(raw.netOperatingIncomePerAcre, 135);
    const renewalRateShockPct = num(raw.renewalRateShockPct, 2.0);
    const expectedLandAppreciationPct = num(raw.expectedLandAppreciationPct, 3.0);

    const totalPurchasePrice = round2(acres * pricePerAcre);
    const downPayment = round2(totalPurchasePrice * (downPaymentPct / 100));
    const loanPrincipal = round2(Math.max(0, totalPurchasePrice - downPayment));

    const annualDebtServiceRaw = calcAnnualDebtPayment(loanPrincipal, mortgageRatePct, amortYears);
    const annualDebtService = round2(annualDebtServiceRaw);
    const annualDebtServicePerAcre = round2(annualDebtServiceRaw / acres);
    const totalAnnualOwnershipCostPerAcre = round2(annualDebtServicePerAcre + propertyTaxPerAcre);
    const annualCashDiffVsRentPerAcre = round2(totalAnnualOwnershipCostPerAcre - cashRentPerAcre);

    const totalNoi = netOperatingIncomePerAcre * acres;
    const baseDscr = annualDebtServiceRaw > 0 ? round2(totalNoi / annualDebtServiceRaw) : null;

    const stressedRatePct = round2(Math.max(0, mortgageRatePct + renewalRateShockPct));
    const stressedAnnualDebtServiceRaw = calcAnnualDebtPayment(loanPrincipal, stressedRatePct, amortYears);
    const stressedAnnualDebtService = round2(stressedAnnualDebtServiceRaw);
    const stressedAnnualDebtServicePerAcre = round2(stressedAnnualDebtServiceRaw / acres);
    const stressedDscr = stressedAnnualDebtServiceRaw > 0 ? round2(totalNoi / stressedAnnualDebtServiceRaw) : null;

    const passesBaseCovenant = baseDscr === null ? true : baseDscr >= 1.25;
    const passesStressCovenant = stressedDscr === null ? true : stressedDscr >= 1.25;

    const impliedAppreciationBreakevenPct = pricePerAcre > 0
      ? round2((annualCashDiffVsRentPerAcre / pricePerAcre) * 100)
      : 0;

    return {
      acres: round2(acres),
      pricePerAcre: round2(pricePerAcre),
      downPaymentPct: round2(downPaymentPct),
      mortgageRatePct: round2(mortgageRatePct),
      amortYears: round2(amortYears),
      cashRentPerAcre: round2(cashRentPerAcre),
      propertyTaxPerAcre: round2(propertyTaxPerAcre),
      netOperatingIncomePerAcre: round2(netOperatingIncomePerAcre),
      renewalRateShockPct: round2(renewalRateShockPct),
      expectedLandAppreciationPct: round2(expectedLandAppreciationPct),
      totalPurchasePrice,
      downPayment,
      loanPrincipal,
      annualDebtService,
      annualDebtServicePerAcre,
      totalAnnualOwnershipCostPerAcre,
      annualCashDiffVsRentPerAcre,
      baseDscr,
      stressedRatePct,
      stressedAnnualDebtService,
      stressedAnnualDebtServicePerAcre,
      stressedDscr,
      passesBaseCovenant,
      passesStressCovenant,
      impliedAppreciationBreakevenPct,
    };
  }

  return {
    calculateFarmlandBuyVsRent,
  };
});
