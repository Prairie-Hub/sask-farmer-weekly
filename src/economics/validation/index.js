// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Modular Economic Validation, Unit Conversion & Stoichiometry Utilities.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BalerEconomicsValidation = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LB_PER_METRIC_TONNE = 2204.62262;
  const KG_PER_METRIC_TONNE = 1000;
  const LB_PER_KG = 2.20462262;
  const SHORT_TON_TO_METRIC_TONNE = 1.10231131;
  // Standard IUPAC stoichiometric oxide-to-element conversion factors
  const P2O5_TO_ELEMENTAL_P = 0.4364; // 2*30.974 / (2*30.974 + 5*15.999)
  const K2O_TO_ELEMENTAL_K = 0.8301;  // 2*39.098 / (2*39.098 + 15.999)

  function num(val, fallback = 0) {
    if (val === '' || val === null || val === undefined) return fallback;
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

  function round4(v) {
    return Math.round((num(v, 0) + Number.EPSILON) * 10000) / 10000;
  }

  function usdShortTonToCadTonne(usdShortTon, fxUsdCad = 1.4426) {
    const u = nonNeg(usdShortTon, 0);
    const fx = Math.max(0.01, num(fxUsdCad, 1.4426));
    return round2(u * fx * SHORT_TON_TO_METRIC_TONNE);
  }

  function lbToKg(lb) {
    return round4(num(lb, 0) / LB_PER_KG);
  }

  function kgToLb(kg) {
    return round4(num(kg, 0) * LB_PER_KG);
  }

  function validateNumericFields(raw = {}, rules = []) {
    const errors = [];
    const warnings = [];
    for (const r of rules) {
      const hasVal = raw[r.field] !== undefined && raw[r.field] !== null && raw[r.field] !== '';
      if (!hasVal) {
        if (r.required) errors.push(`${r.label || r.field} is required.`);
        continue;
      }
      const v = Number(raw[r.field]);
      if (!Number.isFinite(v)) {
        errors.push(`${r.label || r.field} must be a valid finite number.`);
        continue;
      }
      if (r.min !== undefined && v < r.min) {
        if (r.hardMin) errors.push(`${r.label || r.field} cannot be less than ${r.min}.`);
        else warnings.push(`${r.label || r.field} (${v}) was clamped to minimum ${r.min}.`);
      }
      if (r.max !== undefined && v > r.max) {
        warnings.push(`${r.label || r.field} (${v}) exceeds typical range (${r.max}); verify input.`);
      }
    }
    return { valid: errors.length === 0, errors, warnings };
  }

  function detectDuplicateCostWarnings(raw = {}) {
    const warnings = [];
    const landRent = nonNeg(raw.landRentPerAc, 0);
    const ownedOpp = nonNeg(raw.ownedLandOppCostPerAc, 0);
    const ownedPct = raw.ownedPct !== undefined ? Math.min(100, Math.max(0, num(raw.ownedPct, 0))) : null;
    if (landRent > 0 && ownedOpp > 0 && !raw.applyTenureSplit && (ownedPct === null || ownedPct >= 0)) {
      warnings.push('Both cash land rent and owned-land opportunity cost are entered on 100% of acres — verify land split (ownedPct) to avoid double-counting land.');
    }
    const mach = nonNeg(raw.machineryPerAc, 0);
    const customApp = nonNeg(raw.customApplicationPerAc, 0);
    if (mach > 120 && customApp > 60) {
      warnings.push('High owned machinery cost and high custom application cost entered together — verify machinery expenses are not double-counted.');
    }
    const financing = nonNeg(raw.interestPerAc, 0);
    if (financing > 80) {
      warnings.push('Operating/capital interest exceeds $80/ac — verify loan principal is not included as an operating interest expense.');
    }
    return warnings;
  }

  return {
    LB_PER_METRIC_TONNE,
    KG_PER_METRIC_TONNE,
    LB_PER_KG,
    SHORT_TON_TO_METRIC_TONNE,
    P2O5_TO_ELEMENTAL_P,
    K2O_TO_ELEMENTAL_K,
    num,
    nonNeg,
    round2,
    round3,
    round4,
    usdShortTonToCadTonne,
    lbToKg,
    kgToLb,
    validateNumericFields,
    detectDuplicateCostWarnings,
  };
});
