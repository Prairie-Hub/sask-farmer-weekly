#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Deterministic 5-year capital budgeting & project cash flow model (zero LLM math)."""

from __future__ import annotations

import copy
import json
import math
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
TEMPLATE_PATH = HERE / "financial_ledger.example.json"


def load_ledger(private_path: Path | None = None) -> tuple[dict[str, Any], str]:
    """Load private financial ledger if present, otherwise baseline template."""
    if private_path and private_path.is_file():
        data = json.loads(private_path.read_text(encoding="utf-8"))
        return data, str(private_path)
    data = json.loads(TEMPLATE_PATH.read_text(encoding="utf-8"))
    return data, "baseline_template"


def compute_wacc(financing: dict[str, Any], tax_rate: float) -> float:
    wd = float(financing["debtWeight"])
    we = float(financing["equityWeight"])
    kd = float(financing["costOfDebtPreTax"])
    ke = float(financing["costOfEquity"])
    return wd * kd * (1.0 - tax_rate) + we * ke


def npv(rate: float, cashflows: list[float]) -> float:
    return sum(cf / ((1.0 + rate) ** t) for t, cf in enumerate(cashflows))


def irr(cashflows: list[float], *, tol: float = 1e-8, max_iter: int = 200) -> float | None:
    """Deterministic bisection + Brent-like fallback IRR over [-0.90, 5.00]."""
    if not cashflows or not (any(c < 0 for c in cashflows) and any(c > 0 for c in cashflows)):
        return None
    # Scan grid for sign change
    grid = [-0.85, -0.5, -0.25, -0.1, 0.0, 0.05, 0.1, 0.15, 0.25, 0.4, 0.6, 0.9, 1.3, 2.0, 3.0, 5.0]
    vals = [(r, npv(r, cashflows)) for r in grid]
    bracket: tuple[float, float] | None = None
    for i in range(len(vals) - 1):
        r0, v0 = vals[i]
        r1, v1 = vals[i + 1]
        if v0 == 0.0:
            return r0
        if (v0 < 0 < v1) or (v0 > 0 > v1):
            bracket = (r0, r1)
            break
    if bracket is None:
        return None
    lo, hi = bracket
    f_lo = npv(lo, cashflows)
    for _ in range(max_iter):
        mid = (lo + hi) / 2.0
        f_mid = npv(mid, cashflows)
        if abs(f_mid) < tol or abs(hi - lo) < tol:
            return mid
        if (f_lo < 0 and f_mid < 0) or (f_lo > 0 and f_mid > 0):
            lo, f_lo = mid, f_mid
        else:
            hi = mid
    return (lo + hi) / 2.0


def mirr(cashflows: list[float], finance_rate: float, reinvest_rate: float) -> float | None:
    """Modified Internal Rate of Return."""
    n = len(cashflows) - 1
    if n <= 0:
        return None
    pv_neg = sum(-cf / ((1.0 + finance_rate) ** t) for t, cf in enumerate(cashflows) if cf < 0)
    fv_pos = sum(cf * ((1.0 + reinvest_rate) ** (n - t)) for t, cf in enumerate(cashflows) if cf > 0)
    if pv_neg <= 0 or fv_pos <= 0:
        return None
    return (fv_pos / pv_neg) ** (1.0 / n) - 1.0


def payback_period(cashflows: list[float]) -> float | None:
    """Fractional payback year (returns None if not recovered within horizon)."""
    cum = cashflows[0]
    if cum >= 0:
        return 0.0
    for t in range(1, len(cashflows)):
        prev = cum
        cum += cashflows[t]
        if cum >= 0:
            need = -prev
            return (t - 1) + (need / cashflows[t] if cashflows[t] > 0 else 0.0)
    return None


def _base_annual_opex(opex: dict[str, Any]) -> float:
    return (
        float(opex["domainDnsSsl"])
        + float(opex["cloudflareWorkersAiAndKv"])
        + float(opex["marketAndWeatherDataApis"])
        + float(opex["emailAndBackupInfra"])
        + float(opex["engineeringMaintenanceHours"]) * float(opex["engineeringHourlyRate"])
        + float(opex["accountingLegalAnnual"])
    )


def evaluate_scenario(
    ledger: dict[str, Any],
    scenario_key: str,
    *,
    revenue_multiplier: float | None = None,
    wacc_override: float | None = None,
    ke_override: float | None = None,
    cac_override: float | None = None,
) -> dict[str, Any]:
    scen = ledger["scenarios"][scenario_key]
    capex_cfg = ledger["initialCapex"]
    opex_cfg = ledger["annualOpex"]
    tax_cfg = ledger["taxAndDepreciation"]
    fin_cfg = ledger["financing"]
    ue_cfg = ledger["unitEconomics"]

    tax_rate = float(tax_cfg["skSmallBusinessTaxRate"])
    cca_rate = float(tax_cfg["ccaDepreciationRate"])
    nwc_pct = float(tax_cfg["nwcPercentOfRevenue"])
    infl = float(opex_cfg["annualInflationRate"])
    rev_mult = float(revenue_multiplier if revenue_multiplier is not None else scen.get("revenueMultiplier", 1.0))
    cac_unit = float(cac_override if cac_override is not None else ue_cfg["cacPerPayingAccount"])

    kd = float(fin_cfg["costOfDebtPreTax"])
    ke = float(ke_override if ke_override is not None else fin_cfg["costOfEquity"])
    wd = float(fin_cfg["debtWeight"])
    reinvest_r = float(fin_cfg.get("reinvestmentRateMirr", 0.08))
    wacc = float(wacc_override if wacc_override is not None else compute_wacc(fin_cfg, tax_rate))

    dep_capex0 = (
        float(capex_cfg["platformBuildAndBrand"])
        + float(capex_cfg["dataPipelinesAndAutomation"])
        + float(capex_cfg["legalTermsAndComplianceSetup"])
        + float(capex_cfg["analyticsAndMonitoringSetup"])
    )
    init_nwc = float(capex_cfg["initialWorkingCapital"])
    total_c0 = dep_capex0 + init_nwc

    init_debt = total_c0 * wd
    init_equity = total_c0 - init_debt
    term = int(fin_cfg.get("debtTermYears", 5))
    # Level annual principal amortization
    annual_principal = init_debt / term if term > 0 else 0.0

    rows: list[dict[str, Any]] = [
        {
            "year": 0,
            "sponsors": 0.0,
            "dealerLeads": 0.0,
            "proSaas": 0.0,
            "apiLicenses": 0.0,
            "totalRevenue": 0.0,
            "operatingOpex": 0.0,
            "marketingCac": 0.0,
            "totalOpex": 0.0,
            "ebitda": 0.0,
            "ccaDepreciation": 0.0,
            "ebit": 0.0,
            "tax": 0.0,
            "taxShield": 0.0,
            "nopat": 0.0,
            "deltaNwc": round(init_nwc, 2),
            "capex": round(dep_capex0, 2),
            "ufcf": round(-total_c0, 2),
            "interest": 0.0,
            "interestTaxShield": 0.0,
            "principalRepayment": 0.0,
            "debtProceeds": round(init_debt, 2),
            "efcf": round(-init_equity, 2),
            "endingAssets": round(total_c0, 2),
            "endingEquity": round(init_equity, 2),
            "netIncome": 0.0,
            "monthlyUniqueVisitors": 0,
        }
    ]

    ucc = dep_capex0
    prev_nwc = init_nwc
    debt_bal = init_debt
    base_opex = _base_annual_opex(opex_cfg)

    for y_cfg in scen["years"]:
        t = int(y_cfg["year"])
        sponsors = float(y_cfg["sponsors"]) * rev_mult
        dealer_leads = float(y_cfg["dealerLeads"]) * rev_mult
        pro_saas = float(y_cfg["proSaas"]) * rev_mult
        api_lic = float(y_cfg["apiLicenses"]) * rev_mult
        total_rev = sponsors + dealer_leads + pro_saas + api_lic

        op_opex = base_opex * ((1.0 + infl) ** (t - 1))
        mkt_cac = float(y_cfg.get("newPaidUsers", 0)) * cac_unit
        total_opex = op_opex + mkt_cac
        ebitda = total_rev - total_opex

        # Declining-balance CCA (half-year rule in Year 1)
        eff_cca_rate = cca_rate * 0.5 if t == 1 else cca_rate
        cca = ucc * eff_cca_rate
        ucc = max(0.0, ucc - cca)

        ebit = ebitda - cca
        tax = max(0.0, ebit * tax_rate)
        tax_shield = cca * tax_rate
        nopat = ebit - tax

        target_nwc = max(init_nwc, total_rev * nwc_pct)
        delta_nwc = target_nwc - prev_nwc
        prev_nwc = target_nwc

        # Maintenance capex (minor annual tooling refresh after Y1)
        maint_capex = 0.0 if t == 1 else 350.0 * ((1.0 + infl) ** (t - 2))
        ucc += maint_capex

        # Terminal value proxy: release of working capital in final year only (conservative, zero perpetuity fluff)
        wc_release = prev_nwc if t == len(scen["years"]) else 0.0
        ufcf = nopat + cca - delta_nwc - maint_capex + wc_release

        interest = debt_bal * kd
        int_tax_shield = interest * tax_rate
        principal = min(debt_bal, annual_principal) if t <= term else 0.0
        debt_bal = max(0.0, debt_bal - principal)

        ebt = ebit - interest
        lev_tax = max(0.0, ebt * tax_rate)
        net_income = ebt - lev_tax
        efcf = ufcf - interest + int_tax_shield - principal

        ending_assets = ucc + target_nwc
        ending_equity = max(1.0, ending_assets - debt_bal)

        rows.append(
            {
                "year": t,
                "sponsors": round(sponsors, 2),
                "dealerLeads": round(dealer_leads, 2),
                "proSaas": round(pro_saas, 2),
                "apiLicenses": round(api_lic, 2),
                "totalRevenue": round(total_rev, 2),
                "operatingOpex": round(op_opex, 2),
                "marketingCac": round(mkt_cac, 2),
                "totalOpex": round(total_opex, 2),
                "ebitda": round(ebitda, 2),
                "ccaDepreciation": round(cca, 2),
                "ebit": round(ebit, 2),
                "tax": round(tax, 2),
                "taxShield": round(tax_shield, 2),
                "nopat": round(nopat, 2),
                "deltaNwc": round(delta_nwc, 2),
                "capex": round(maint_capex, 2),
                "wcRelease": round(wc_release, 2),
                "ufcf": round(ufcf, 2),
                "interest": round(interest, 2),
                "interestTaxShield": round(int_tax_shield, 2),
                "principalRepayment": round(principal, 2),
                "efcf": round(efcf, 2),
                "endingAssets": round(ending_assets, 2),
                "endingEquity": round(ending_equity, 2),
                "netIncome": round(net_income, 2),
                "monthlyUniqueVisitors": int(y_cfg.get("monthlyUniqueVisitors", 0)),
            }
        )

    ufcf_series = [r["ufcf"] for r in rows]
    efcf_series = [r["efcf"] for r in rows]
    disc_ufcf = [cf / ((1.0 + wacc) ** t) for t, cf in enumerate(ufcf_series)]
    cum_ufcf: list[float] = []
    cum_disc_ufcf: list[float] = []
    s1 = s2 = 0.0
    for u, du in zip(ufcf_series, disc_ufcf):
        s1 += u
        s2 += du
        cum_ufcf.append(round(s1, 2))
        cum_disc_ufcf.append(round(s2, 2))

    proj_npv = npv(wacc, ufcf_series)
    eq_npv = npv(ke, efcf_series)
    proj_irr = irr(ufcf_series)
    eq_irr = irr(efcf_series)
    proj_mirr = mirr(ufcf_series, wacc, reinvest_r)
    eq_mirr = mirr(efcf_series, ke, reinvest_r)
    pv_inflows = sum(du for du in disc_ufcf[1:])
    prof_index = pv_inflows / total_c0 if total_c0 > 0 else 0.0

    # Accounting ROA & ROE (annual NOPAT/Avg Assets, Net Income/Avg Equity)
    roas = []
    roes = []
    for t in range(1, len(rows)):
        avg_a = max(1.0, (rows[t - 1]["endingAssets"] + rows[t]["endingAssets"]) / 2.0)
        avg_e = max(1.0, (rows[t - 1]["endingEquity"] + rows[t]["endingEquity"]) / 2.0)
        roas.append(rows[t]["nopat"] / avg_a)
        roes.append(rows[t]["netIncome"] / avg_e)

    # Break-even multiplier where Project NPV == 0
    be_mult = None
    lo_m, hi_m = 0.05, 3.0
    def _npv_at_mult(m: float) -> float:
        tmp = evaluate_scenario(ledger, scenario_key, revenue_multiplier=m, wacc_override=wacc, ke_override=ke, cac_override=cac_unit) if False else None
        return 0.0
    # Direct inline lightweight NPV solve avoids recursion
    be_mult = _solve_breakeven_multiplier(ledger, scenario_key, wacc, cac_unit)

    return {
        "key": scenario_key,
        "label": scen["label"],
        "description": scen["description"],
        "wacc": round(wacc, 6),
        "costOfEquity": round(ke, 6),
        "costOfDebtAfterTax": round(kd * (1.0 - tax_rate), 6),
        "initialCapexTotal": round(total_c0, 2),
        "initialDebt": round(init_debt, 2),
        "initialEquity": round(init_equity, 2),
        "rows": rows,
        "cumulativeUfcf": cum_ufcf,
        "cumulativeDiscountedUfcf": cum_disc_ufcf,
        "projectNpv": round(proj_npv, 2),
        "equityNpv": round(eq_npv, 2),
        "projectIrr": round(proj_irr, 6) if proj_irr is not None else None,
        "equityIrr": round(eq_irr, 6) if eq_irr is not None else None,
        "projectMirr": round(proj_mirr, 6) if proj_mirr is not None else None,
        "equityMirr": round(eq_mirr, 6) if eq_mirr is not None else None,
        "profitabilityIndex": round(prof_index, 4),
        "undiscountedPaybackYears": round(payback_period(ufcf_series), 2) if payback_period(ufcf_series) is not None else None,
        "discountedPaybackYears": round(payback_period(disc_ufcf), 2) if payback_period(disc_ufcf) is not None else None,
        "avgRoa": round(sum(roas) / len(roas), 6),
        "year5Roa": round(roas[-1], 6),
        "avgRoe": round(sum(roes) / len(roes), 6),
        "year5Roe": round(roes[-1], 6),
        "breakevenRevMultiplier": round(be_mult, 4) if be_mult is not None else None,
        "year5TotalRevenue": rows[-1]["totalRevenue"],
        "year5Ebitda": rows[-1]["ebitda"],
        "year5OperatingOpex": rows[-1]["operatingOpex"],
    }


def _solve_breakeven_multiplier(ledger: dict[str, Any], scenario_key: str, wacc: float, cac_unit: float) -> float | None:
    """Solve for revenue scale factor m such that Project NPV(m) == 0 via bisection."""
    def f(m: float) -> float:
        l_copy = copy.deepcopy(ledger)
        l_copy["scenarios"][scenario_key]["revenueMultiplier"] = m
        capex_cfg = l_copy["initialCapex"]
        opex_cfg = l_copy["annualOpex"]
        tax_cfg = l_copy["taxAndDepreciation"]
        tax_rate = float(tax_cfg["skSmallBusinessTaxRate"])
        cca_rate = float(tax_cfg["ccaDepreciationRate"])
        nwc_pct = float(tax_cfg["nwcPercentOfRevenue"])
        infl = float(opex_cfg["annualInflationRate"])
        dep_c0 = sum(float(capex_cfg[k]) for k in ("platformBuildAndBrand", "dataPipelinesAndAutomation", "legalTermsAndComplianceSetup", "analyticsAndMonitoringSetup"))
        init_nwc = float(capex_cfg["initialWorkingCapital"])
        c0 = dep_c0 + init_nwc
        ucc, prev_nwc, base_opex = dep_c0, init_nwc, _base_annual_opex(opex_cfg)
        cfs = [-c0]
        years = l_copy["scenarios"][scenario_key]["years"]
        for y in years:
            t = int(y["year"])
            rev = (float(y["sponsors"]) + float(y["dealerLeads"]) + float(y["proSaas"]) + float(y["apiLicenses"])) * m
            tot_opex = base_opex * ((1.0 + infl) ** (t - 1)) + float(y.get("newPaidUsers", 0)) * cac_unit
            cca = ucc * (cca_rate * 0.5 if t == 1 else cca_rate)
            ucc = max(0.0, ucc - cca)
            ebit = rev - tot_opex - cca
            nopat = ebit - max(0.0, ebit * tax_rate)
            tnwc = max(init_nwc, rev * nwc_pct)
            dnwc = tnwc - prev_nwc
            prev_nwc = tnwc
            mcap = 0.0 if t == 1 else 350.0 * ((1.0 + infl) ** (t - 2))
            ucc += mcap
            wc_rel = prev_nwc if t == len(years) else 0.0
            cfs.append(nopat + cca - dnwc - mcap + wc_rel)
        return npv(wacc, cfs)

    lo, hi = 0.05, 4.0
    f_lo, f_hi = f(lo), f(hi)
    if f_lo >= 0:
        return lo
    if f_hi < 0:
        return None
    for _ in range(60):
        mid = (lo + hi) / 2.0
        f_mid = f(mid)
        if abs(f_mid) < 1.0:
            return mid
        if f_mid < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2.0


def run_full_model(ledger: dict[str, Any], source_label: str = "baseline_template") -> dict[str, Any]:
    tax_rate = float(ledger["taxAndDepreciation"]["skSmallBusinessTaxRate"])
    base_wacc = compute_wacc(ledger["financing"], tax_rate)
    base_ke = float(ledger["financing"]["costOfEquity"])
    base_cac = float(ledger["unitEconomics"]["cacPerPayingAccount"])
    base_opex = _base_annual_opex(ledger["annualOpex"])

    scenarios = {
        k: evaluate_scenario(ledger, k)
        for k in ("conservative", "base", "optimistic")
    }

    # Sensitivity Matrix 1: WACC vs. Revenue Adoption Multiplier (Project NPV on Base Case)
    wacc_axis = [base_wacc if d == 0.0 else round(max(0.05, base_wacc + d), 4) for d in (-0.04, -0.02, 0.0, 0.02, 0.04)]
    mult_axis = [0.6, 0.8, 1.0, 1.2, 1.4]
    sens_proj: list[list[float]] = []
    for w in wacc_axis:
        row_vals = []
        for m in mult_axis:
            res = evaluate_scenario(ledger, "base", revenue_multiplier=m, wacc_override=w)
            row_vals.append(res["projectNpv"])
        sens_proj.append(row_vals)

    # Sensitivity Matrix 2: Cost of Equity vs. CAC per Paying Account (Equity NPV on Base Case)
    ke_axis = [round(max(0.08, base_ke + d), 4) for d in (-0.04, -0.02, 0.0, 0.02, 0.04)]
    cac_axis = [round(base_cac * f, 2) for f in (0.5, 0.75, 1.0, 1.25, 1.5)]
    sens_eq: list[list[float]] = []
    for ke_v in ke_axis:
        row_vals = []
        for c_v in cac_axis:
            res = evaluate_scenario(ledger, "base", ke_override=ke_v, cac_override=c_v)
            row_vals.append(res["equityNpv"])
        sens_eq.append(row_vals)

    # Operational break-even thresholds (Year-1 OPEX basis)
    ue = ledger["unitEconomics"]
    sponsor_be_count = math.ceil(base_opex / (float(ue["avgMonthlySponsorFee"]) * 12.0))
    pro_be_subs = math.ceil(base_opex / (float(ue["avgProMonthlyArpu"]) * 12.0))
    api_be_clients = math.ceil(base_opex / (float(ue["avgApiMonthlyArpu"]) * 12.0))
    be_monthly_visitors_for_pro = math.ceil(
        pro_be_subs / (float(ue["visitorToEmailConversion"]) * float(ue["emailToPaidConversion"]))
    )

    out = {
        "source": source_label,
        "isBaselineTemplate": bool(ledger.get("isBaselineTemplate", False)),
        "currency": ledger.get("currency", "CAD"),
        "baseAnnualOpex": round(base_opex, 2),
        "baseWacc": round(base_wacc, 6),
        "baseCostOfEquity": round(base_ke, 6),
        "taxRate": tax_rate,
        "ccaRate": float(ledger["taxAndDepreciation"]["ccaDepreciationRate"]),
        "scenarios": scenarios,
        "breakevenThresholds": {
            "annualOperatingOpex": round(base_opex, 2),
            "monthlyOperatingBurn": round(base_opex / 12.0, 2),
            "sponsorsOnlyBreakEven": sponsor_be_count,
            "proSubsOnlyBreakEven": pro_be_subs,
            "apiClientsOnlyBreakEven": api_be_clients,
            "monthlyUniqueVisitorsForProBreakEven": be_monthly_visitors_for_pro,
            "baseNpvZeroRevenueMultiplier": scenarios["base"]["breakevenRevMultiplier"],
        },
        "sensitivityProjectNpv": {
            "waccAxis": wacc_axis,
            "revenueMultiplierAxis": mult_axis,
            "matrix": sens_proj,
        },
        "sensitivityEquityNpv": {
            "keAxis": ke_axis,
            "cacAxis": cac_axis,
            "matrix": sens_eq,
        },
    }
    validate_financial_results(out)
    return out


def _check_finite(obj: Any, path: str = "root") -> None:
    if isinstance(obj, bool) or obj is None or isinstance(obj, str):
        return
    if isinstance(obj, (int, float)):
        if not math.isfinite(obj):
            raise ValueError(f"Non-finite financial metric at {path}: {obj}")
        return
    if isinstance(obj, list):
        for i, item in enumerate(obj):
            _check_finite(item, f"{path}[{i}]")
        return
    if isinstance(obj, dict):
        for k, v in obj.items():
            _check_finite(v, f"{path}.{k}")


def validate_financial_results(results: dict[str, Any]) -> None:
    _check_finite(results)
    for k in ("conservative", "base", "optimistic"):
        if k not in results["scenarios"]:
            raise ValueError(f"Missing scenario '{k}'")
    assert results["scenarios"]["optimistic"]["projectNpv"] >= results["scenarios"]["base"]["projectNpv"], \
        "Optimistic NPV should be >= Base NPV"
    assert results["scenarios"]["base"]["projectNpv"] >= results["scenarios"]["conservative"]["projectNpv"], \
        "Base NPV should be >= Conservative NPV"


if __name__ == "__main__":
    ldg, src = load_ledger()
    res = run_full_model(ldg, src)
    for k in ("conservative", "base", "optimistic"):
        s = res["scenarios"][k]
        print(f"{k:12s} | Proj NPV=${s['projectNpv']:,.2f} | Eq NPV=${s['equityNpv']:,.2f} | IRR={s['projectIrr']} | MIRR={s['projectMirr']} | PI={s['profitabilityIndex']} | PB={s['undiscountedPaybackYears']}y")
