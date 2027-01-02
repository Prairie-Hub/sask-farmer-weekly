// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Cash-Basis Farm Tax Planner Engine (/src/economics/tax/index.js).
// Supports 2026/2027 Saskatchewan Sole Proprietorship & Corporate SBD tax bracket estimation.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../validation/index.js'));
  } else {
    root.BalerEconomicsTax = factory(root.BalerEconomicsValidation);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V) {
  'use strict';

  const { nonNeg, round2 } = V;

  const FED_BRACKETS = [
    { limit: 57375, rate: 0.15 },
    { limit: 114750, rate: 0.205 },
    { limit: 177882, rate: 0.26 },
    { limit: 253414, rate: 0.29 },
    { limit: Infinity, rate: 0.33 },
  ];

  const SK_BRACKETS = [
    { limit: 53463, rate: 0.105 },
    { limit: 152750, rate: 0.125 },
    { limit: Infinity, rate: 0.145 },
  ];

  const BPA_CREDIT_BASE = 16000;

  function calcProgressiveTax(income, brackets) {
    let remaining = Math.max(0, income);
    let prevLimit = 0;
    let tax = 0;
    for (const b of brackets) {
      if (remaining <= 0) break;
      const bandWidth = b.limit - prevLimit;
      const taxableInBand = Math.min(remaining, bandWidth);
      tax += taxableInBand * b.rate;
      remaining -= taxableInBand;
      prevLimit = b.limit;
    }
    return tax;
  }

  function getMarginalRate(income, brackets) {
    const val = Math.max(0, income);
    for (const b of brackets) {
      if (val <= b.limit) return b.rate;
    }
    return brackets[brackets.length - 1].rate;
  }

  function calcSolePropTax(income) {
    if (income <= 0) {
      return { tax: 0, marginalRatePct: 0 };
    }
    const fedTax = Math.max(0, calcProgressiveTax(income, FED_BRACKETS) - BPA_CREDIT_BASE * 0.15);
    const skTax = Math.max(0, calcProgressiveTax(income, SK_BRACKETS) - BPA_CREDIT_BASE * 0.105);
    const marginalRatePct = round2((getMarginalRate(income, FED_BRACKETS) + getMarginalRate(income, SK_BRACKETS)) * 100);
    return { tax: round2(fedTax + skTax), marginalRatePct };
  }

  function calcCorpTax(income, sbdLimit) {
    const val = Math.max(0, income);
    if (val <= 0) {
      return { tax: 0, marginalRatePct: 0 };
    }
    const limit = Math.max(0, sbdLimit);
    const phaseOutTop = limit + 100000;
    let tax = 0;
    let marginalRate = 0.10;

    if (val <= limit) {
      tax = val * 0.10;
      marginalRate = 0.10;
    } else if (val <= phaseOutTop) {
      tax = limit * 0.10 + (val - limit) * 0.16;
      marginalRate = 0.16;
    } else {
      tax = limit * 0.10 + (phaseOutTop - limit) * 0.16 + (val - phaseOutTop) * 0.27;
      marginalRate = 0.27;
    }
    return { tax: round2(tax), marginalRatePct: round2(marginalRate * 100) };
  }

  /**
   * Calculate cash-basis farm tax plan comparing baseline vs smoothed taxable income
   * for Saskatchewan sole proprietorships and farming corporations.
   */
  function calculateCashBasisTaxPlan(raw = {}) {
    const entityType = String(raw.entityType || 'sole_prop').toLowerCase() === 'corp' ? 'corp' : 'sole_prop';
    const projectedNetFarmIncome = nonNeg(raw.projectedNetFarmIncome, 240000);
    const deferredGrainTickets = nonNeg(raw.deferredGrainTickets, 40000);
    const priorYearDeferredTickets = nonNeg(raw.priorYearDeferredTickets, 0);
    const inputPrepayAmount = nonNeg(raw.inputPrepayAmount, 35000);
    const optionalInventoryAdjustment = nonNeg(raw.optionalInventoryAdjustment, 0);
    const mandatoryInventoryAdjustment = nonNeg(raw.mandatoryInventoryAdjustment, 0);
    const rrspContribution = nonNeg(raw.rrspContribution, 0);
    const corpSmallBusinessLimit = nonNeg(raw.corpSmallBusinessLimit, 500000);

    // Optional Inventory Adjustment (ITA s. 28(1)(b)) is a current-year income inclusion that reverses as a deduction next year;
    // Mandatory Inventory Adjustment (ITA s. 28(1)(c)) restricts farm losses while holding purchased inventory.
    const baselineTaxableIncome = round2(Math.max(0, projectedNetFarmIncome + priorYearDeferredTickets + mandatoryInventoryAdjustment));
    const effectiveRrsp = entityType === 'corp' ? 0 : rrspContribution;
    const totalDeductions = deferredGrainTickets + inputPrepayAmount + effectiveRrsp;
    const adjustedTaxableIncome = round2(Math.max(0, baselineTaxableIncome - totalDeductions + optionalInventoryAdjustment));

    const baseRes = entityType === 'corp'
      ? calcCorpTax(baselineTaxableIncome, corpSmallBusinessLimit)
      : calcSolePropTax(baselineTaxableIncome);
    const adjRes = entityType === 'corp'
      ? calcCorpTax(adjustedTaxableIncome, corpSmallBusinessLimit)
      : calcSolePropTax(adjustedTaxableIncome);

    const baselineTax = baseRes.tax;
    const adjustedTax = adjRes.tax;
    const estimatedTaxDeferredOrSaved = round2(Math.max(0, baselineTax - adjustedTax));
    const baselineMarginalRatePct = baseRes.marginalRatePct;
    const adjustedMarginalRatePct = adjRes.marginalRatePct;
    const effectiveRateBeforePct = baselineTaxableIncome > 0 ? round2((baselineTax / baselineTaxableIncome) * 100) : 0;
    const effectiveRateAfterPct = adjustedTaxableIncome > 0 ? round2((adjustedTax / adjustedTaxableIncome) * 100) : 0;
    const sbdHeadroomRemaining = entityType === 'corp'
      ? round2(Math.max(0, corpSmallBusinessLimit - adjustedTaxableIncome))
      : null;

    const reversalAmount = round2(deferredGrainTickets + inputPrepayAmount);
    const oiaReversalDeduction = round2(optionalInventoryAdjustment);
    let nextYearTaxReversalNote;
    if (reversalAmount > 0 && oiaReversalDeduction > 0) {
      nextYearTaxReversalNote = `Note: $${reversalAmount.toLocaleString('en-CA', { minimumFractionDigits: 2 })} in cash-basis timing deferrals (grain tickets and/or input prepays) will reverse into next year's taxable farm income; $${oiaReversalDeduction.toLocaleString('en-CA', { minimumFractionDigits: 2 })} optional inventory adjustment (ITA s. 28(1)(b)) will reverse as a deduction next year.`;
    } else if (reversalAmount > 0) {
      nextYearTaxReversalNote = `Note: $${reversalAmount.toLocaleString('en-CA', { minimumFractionDigits: 2 })} in cash-basis timing deferrals (grain tickets and/or input prepays) will reverse into next year's taxable farm income.`;
    } else if (oiaReversalDeduction > 0) {
      nextYearTaxReversalNote = `Note: $${oiaReversalDeduction.toLocaleString('en-CA', { minimumFractionDigits: 2 })} optional inventory adjustment (ITA s. 28(1)(b)) added to current-year income will reverse as a deduction next year.`;
    } else {
      nextYearTaxReversalNote = 'No timing deferrals scheduled to reverse into next year.';
    }

    const strategiesSummary = [];
    if (deferredGrainTickets > 0) {
      strategiesSummary.push(`Deferred grain tickets: $${round2(deferredGrainTickets).toLocaleString('en-CA')} shifted to next tax year.`);
    }
    if (inputPrepayAmount > 0) {
      strategiesSummary.push(`Input prepayment: $${round2(inputPrepayAmount).toLocaleString('en-CA')} deducted in current year (ensure CRA qualifying supply agreement under ITA s. 18(9) — general-stock deposits may be disallowed).`);
    }
    if (optionalInventoryAdjustment > 0) {
      strategiesSummary.push(`Optional inventory adjustment (ITA s. 28(1)(b) income inclusion): +$${round2(optionalInventoryAdjustment).toLocaleString('en-CA')} added to current-year taxable income and reverses as a deduction next year (note: ITA s. 28(1)(c) mandatory inventory adjustment farm loss restriction cap applies if farm shows a cash loss while holding inventory).`);
    }
    if (rrspContribution > 0) {
      if (entityType === 'corp') {
        strategiesSummary.push(`RRSP contribution ($${round2(rrspContribution).toLocaleString('en-CA')}) not applied: personal RRSP contributions are not deductible by a corporation.`);
      } else {
        strategiesSummary.push(`RRSP contribution: $${round2(rrspContribution).toLocaleString('en-CA')} permanent tax-bracket reduction (sole prop / personal).`);
      }
    }
    if (entityType === 'corp') {
      strategiesSummary.push(`Corporate SBD headroom remaining: $${sbdHeadroomRemaining.toLocaleString('en-CA')} before crossing the $${round2(corpSmallBusinessLimit).toLocaleString('en-CA')} threshold.`);
    }

    return {
      entityType,
      baselineTaxableIncome,
      adjustedTaxableIncome,
      baselineTax,
      adjustedTax,
      estimatedTaxDeferredOrSaved,
      baselineMarginalRatePct,
      adjustedMarginalRatePct,
      effectiveRateBeforePct,
      effectiveRateAfterPct,
      sbdHeadroomRemaining,
      nextYearTaxReversalNote,
      strategiesSummary,
      disclaimer:
        'Educational estimate only — NOT tax advice. Uses illustrative 2026/2027 Federal & Saskatchewan cash-basis tax brackets and simplified basic personal amount credits. Verify eligibility for deferred cash purchase tickets, input prepayments (ITA s. 18(9)), optional inventory adjustment inclusions (ITA s. 28(1)(b)), mandatory inventory adjustment farm loss restriction caps (ITA s. 28(1)(c)), and corporate SBD rules with a qualified CPA before filing with CRA.',
    };
  }

  return {
    calculateCashBasisTaxPlan,
  };
});
