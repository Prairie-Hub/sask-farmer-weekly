// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Machinery Ownership vs Custom Rental Economics Engine.
// Explicitly separates Cash Loan Principal Payments from Economic Depreciation & Cost of Capital
// so depreciation and loan principal are NEVER double-counted.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsMachinery = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { nonNeg, round2 } = V;

  function calcAnnualLoanPayment(principal, annualRatePct, years) {
    if (principal <= 0 || years <= 0) return 0;
    const r = annualRatePct / 100;
    if (r === 0) return round2(principal / years);
    const pmt = (principal * r) / (1 - Math.pow(1 + r, -years));
    return round2(pmt);
  }

  function calcPresentValueOfAnnuity(annualCashFlow, discountRatePct, years) {
    if (years <= 0) return 0;
    const r = discountRatePct / 100;
    if (r === 0) return round2(annualCashFlow * years);
    return round2(annualCashFlow * ((1 - Math.pow(1 + r, -years)) / r));
  }

  /**
   * Machinery Ownership vs Custom Rental Analysis (Directive §4.5).
   * Preserves full backward compatibility with legacy inputs while adding:
   * - Down payment & loan amortization schedule (separate from economic depreciation!)
   * - Fuel, operator labour & downtime costs
   * - Dual per-acre AND per-operating-hour metrics
   * - Present Value (PV) of ownership vs custom rental & alternative investment opportunity cost
   * - 4-way sensitivity (annual utilization, financing rate, purchase price, custom rate)
   */
  function calculateMachineryOwnVsRent(raw = {}) {
    const purchaseCost = nonNeg(raw.purchaseCost, 420000);
    const salvageValue = Math.min(purchaseCost, nonNeg(raw.salvageValue, 160000));
    const usefulLifeYears = Math.max(1, nonNeg(raw.usefulLifeYears, 8));
    const downPaymentPct = Math.min(100, nonNeg(raw.downPaymentPct, 20));
    const downPayment = raw.downPayment !== undefined
      ? Math.min(purchaseCost, nonNeg(raw.downPayment, 0))
      : round2(purchaseCost * (downPaymentPct / 100));
    const financedPrincipal = round2(Math.max(0, purchaseCost - downPayment));
    const loanTermYears = Math.max(1, nonNeg(raw.loanTermYears, Math.min(5, usefulLifeYears)));
    const interestRatePct = nonNeg(raw.interestRatePct, 6.45);
    const discountRatePct = nonNeg(raw.discountRatePct !== undefined ? raw.discountRatePct : interestRatePct, interestRatePct);

    const annualMaintenance = nonNeg(raw.annualMaintenance, 12500);
    const annualInsurance = nonNeg(raw.annualInsurance, 4200);
    const annualStorage = nonNeg(raw.annualStorage, 2400);
    const annualDowntimeCost = nonNeg(raw.annualDowntimeCost, 0);

    // Operating costs: support either combined legacy operatingCostPerUnit OR explicit fuel + labour
    const fuelPerUnit = raw.fuelPerUnit !== undefined ? nonNeg(raw.fuelPerUnit, 0) : null;
    const labourPerUnit = raw.labourPerUnit !== undefined ? nonNeg(raw.labourPerUnit, 0) : null;
    const operatingCostPerUnit = (fuelPerUnit !== null || labourPerUnit !== null)
      ? round2(nonNeg(fuelPerUnit, 0) + nonNeg(labourPerUnit, 0) + nonNeg(raw.otherOperatingPerUnit, 0))
      : nonNeg(raw.operatingCostPerUnit, 75);

    const annualUsage = Math.max(1, nonNeg(raw.annualUsage, 300));
    const usageUnit = raw.usageUnit === 'acres' ? 'acres' : 'hours';
    const acresPerHour = Math.max(0.1, nonNeg(raw.acresPerHour, 15));
    const annualAcres = usageUnit === 'acres' ? annualUsage : round2(annualUsage * acresPerHour);
    const annualHours = usageUnit === 'hours' ? annualUsage : round2(annualUsage / acresPerHour);

    const rentalRatePerUnit = nonNeg(raw.rentalRatePerUnit, 290);
    const rentalFixedFee = nonNeg(raw.rentalFixedFee, 1500);

    // ECONOMIC OWNERSHIP COST (no double-counting of loan principal!)
    // Capital cost = Straight-Line Depreciation + Average Investment Opportunity/Financing Cost
    const annualDepreciation = round2((purchaseCost - salvageValue) / usefulLifeYears);
    const averageInvestment = (purchaseCost + salvageValue) / 2;
    const annualFinancingCost = round2(averageInvestment * (interestRatePct / 100));
    const totalAnnualFixedOwnership = round2(
      annualDepreciation + annualFinancingCost + annualMaintenance + annualInsurance + annualStorage + annualDowntimeCost
    );
    const totalAnnualOperatingOwnership = round2(operatingCostPerUnit * annualUsage);
    const totalAnnualOwnership = round2(totalAnnualFixedOwnership + totalAnnualOperatingOwnership);
    const ownershipCostPerUnit = round2(totalAnnualOwnership / annualUsage);
    const ownershipCostPerAcre = round2(totalAnnualOwnership / Math.max(1, annualAcres));
    const ownershipCostPerHour = round2(totalAnnualOwnership / Math.max(1, annualHours));

    // CASH-FLOW DEBT SERVICE (reported separately from economic cost!)
    const annualLoanPayment = calcAnnualLoanPayment(financedPrincipal, interestRatePct, loanTermYears);
    const year1LoanInterest = round2(financedPrincipal * (interestRatePct / 100));
    const year1LoanPrincipal = round2(Math.max(0, annualLoanPayment - year1LoanInterest));
    const alternativeInvestmentReturnAnnual = round2(downPayment * (discountRatePct / 100));

    // CUSTOM / RENTAL COST
    const totalAnnualRental = round2(rentalRatePerUnit * annualUsage + rentalFixedFee);
    const rentalCostPerUnit = round2(totalAnnualRental / annualUsage);
    const rentalCostPerAcre = round2(totalAnnualRental / Math.max(1, annualAcres));
    const rentalCostPerHour = round2(totalAnnualRental / Math.max(1, annualHours));

    // PRESENT VALUE (PV) OF OWNERSHIP VS CUSTOM RENTAL OVER USEFUL LIFE
    const annualCashOperatingAndFixed = round2(annualMaintenance + annualInsurance + annualStorage + annualDowntimeCost + totalAnnualOperatingOwnership);
    const pvOperatingAndMaint = calcPresentValueOfAnnuity(annualCashOperatingAndFixed, discountRatePct, usefulLifeYears);
    const pvSalvageInflow = round2(salvageValue / Math.pow(1 + discountRatePct / 100, usefulLifeYears));
    const presentValueOwnership = round2(purchaseCost + pvOperatingAndMaint - pvSalvageInflow);
    const presentValueRental = calcPresentValueOfAnnuity(totalAnnualRental, discountRatePct, usefulLifeYears);
    const pvAdvantageOwn = round2(presentValueRental - presentValueOwnership);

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

    // 4-driver sensitivity summary (annual usage, financing rate, purchase price, custom rate)
    const evalDelta = (patch) => {
      const pCost = patch.purchaseCost !== undefined ? patch.purchaseCost : purchaseCost;
      const rRate = patch.interestRatePct !== undefined ? patch.interestRatePct : interestRatePct;
      const cRate = patch.rentalRatePerUnit !== undefined ? patch.rentalRatePerUnit : rentalRatePerUnit;
      const uVal = patch.annualUsage !== undefined ? patch.annualUsage : annualUsage;
      const dep = (pCost - Math.min(pCost, salvageValue)) / usefulLifeYears;
      const fin = ((pCost + Math.min(pCost, salvageValue)) / 2) * (rRate / 100);
      const own = round2(dep + fin + annualMaintenance + annualInsurance + annualStorage + annualDowntimeCost + operatingCostPerUnit * uVal);
      const rent = round2(rentalFixedFee + cRate * uVal);
      return { annualOwnership: own, annualRental: rent, annualAdvantageOwn: round2(rent - own) };
    };

    const driverSensitivity = [
      { driver: 'Annual Utilization (+25%)', ...evalDelta({ annualUsage: round2(annualUsage * 1.25) }) },
      { driver: 'Annual Utilization (-25%)', ...evalDelta({ annualUsage: round2(annualUsage * 0.75) }) },
      { driver: 'Interest Rate (+2.0%)', ...evalDelta({ interestRatePct: round2(interestRatePct + 2.0) }) },
      { driver: 'Purchase Price (+15%)', ...evalDelta({ purchaseCost: round2(purchaseCost * 1.15) }) },
      { driver: 'Custom Rental Rate (+15%)', ...evalDelta({ rentalRatePerUnit: round2(rentalRatePerUnit * 1.15) }) },
    ];

    // OPTIONAL AFTER-TAX CCA / AIIP ANALYSIS (backward-compatible; default marginalTaxRatePct = 0)
    const CCA_CLASS_RATES = { 10: 30, 8: 20, 16: 40 };
    const marginalTaxRatePct = Math.min(60, Math.max(0, V.num(raw.marginalTaxRatePct, 0)));
    const rawCcaClass = Number(raw.ccaClass);
    const ccaClass = CCA_CLASS_RATES[rawCcaClass] !== undefined ? rawCcaClass : 10;
    const ccaRatePct = CCA_CLASS_RATES[ccaClass];
    const ccaRate = ccaRatePct / 100;
    const aiipFirstYear = raw.aiipFirstYear === true;
    const taxRate = marginalTaxRatePct / 100;
    const discR = discountRatePct / 100;

    const ccaSchedule = [];
    let ucc = purchaseCost;
    let totalCcaTaxShieldPvRaw = 0;
    for (let yr = 1; yr <= usefulLifeYears; yr++) {
      const openingUcc = ucc;
      const mult = yr === 1 ? (aiipFirstYear ? 1.5 : 0.5) : 1.0;
      const ccaDeduction = Math.min(openingUcc, openingUcc * ccaRate * mult);
      const closingUcc = Math.max(0, openingUcc - ccaDeduction);
      const taxShield = ccaDeduction * taxRate;
      const taxShieldPv = taxShield / Math.pow(1 + discR, yr);
      totalCcaTaxShieldPvRaw += taxShieldPv;
      ccaSchedule.push({
        year: yr,
        openingUcc: round2(openingUcc),
        ccaDeduction: round2(ccaDeduction),
        closingUcc: round2(closingUcc),
        taxShield: round2(taxShield),
        taxShieldPv: round2(taxShieldPv),
      });
      ucc = closingUcc;
    }

    const closingUccEnd = ucc;
    const terminalRecaptureOrLoss = round2(salvageValue - closingUccEnd);
    const terminalTaxAdjPv = (-(salvageValue - closingUccEnd) * taxRate) / Math.pow(1 + discR, usefulLifeYears);
    totalCcaTaxShieldPvRaw += terminalTaxAdjPv;

    const totalCcaTaxShieldPv = round2(totalCcaTaxShieldPvRaw);
    const afterTaxOwnPv = round2(purchaseCost + pvOperatingAndMaint * (1 - taxRate) - pvSalvageInflow - totalCcaTaxShieldPvRaw);
    const afterTaxRentPv = round2(presentValueRental * (1 - taxRate));
    const afterTaxSavings = round2(Math.abs(afterTaxRentPv - afterTaxOwnPv));
    const afterTaxRecommendation = afterTaxOwnPv < afterTaxRentPv
      ? 'Ownership'
      : (afterTaxRentPv < afterTaxOwnPv ? 'Rental / Custom' : 'Break Even');

    const afterTax = {
      marginalTaxRatePct: round2(marginalTaxRatePct),
      ccaClass,
      ccaRatePct,
      aiipFirstYear,
      ccaSchedule,
      closingUccEnd: round2(closingUccEnd),
      terminalRecaptureOrLoss,
      terminalTaxAdjPv: round2(terminalTaxAdjPv),
      totalCcaTaxShieldPv,
      afterTaxOwnPv,
      afterTaxRentPv,
      afterTaxRecommendation,
      afterTaxSavings,
    };

    return {
      usageUnit,
      annualUsage: round2(annualUsage),
      annualAcres,
      annualHours,
      purchaseCost: round2(purchaseCost),
      downPayment,
      financedPrincipal,
      loanTermYears,
      salvageValue: round2(salvageValue),
      usefulLifeYears,
      interestRatePct: round2(interestRatePct),
      annualDepreciation,
      annualFinancingCost,
      annualMaintenance: round2(annualMaintenance),
      annualInsurance: round2(annualInsurance),
      annualStorage: round2(annualStorage),
      annualDowntimeCost: round2(annualDowntimeCost),
      totalAnnualFixedOwnership,
      totalAnnualOperatingOwnership,
      totalAnnualOwnership,
      ownershipCostPerUnit,
      ownershipCostPerAcre,
      ownershipCostPerHour,
      annualLoanPayment,
      year1LoanPrincipal,
      year1LoanInterest,
      alternativeInvestmentReturnAnnual,
      totalAnnualRental,
      rentalCostPerUnit,
      rentalCostPerAcre,
      rentalCostPerHour,
      presentValueOwnership,
      presentValueRental,
      pvAdvantageOwn,
      annualAdvantageOwn,
      breakEvenUsage,
      recommendation,
      scenarios,
      driverSensitivity,
      afterTax,
      accountingNote:
        'Economic ownership cost counts straight-line depreciation plus opportunity/interest cost on average investment — loan principal repayments are tracked separately under cash-flow debt service and are NEVER double-counted with depreciation.',
    };
  }

  return {
    calculateMachineryOwnVsRent,
  };
});
