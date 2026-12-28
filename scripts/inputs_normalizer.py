#!/usr/bin/env python3
# © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
"""Deterministic Python port of the BALER AI SK Input Price Normalization & Audit Engine
(from balertwine_inputs_agent_master_spec.pdf v2.0).

Implements:
- 19-item CANONICAL_CATALOG covering #inputs table, cards, calculators, rebates & twine
- 17-column deduplicated append-only CSV schema (data/inputs_agent/quotes_master.csv)
- Net landed farm-gate cost: C_net = list_price - rebate_amt - volume_discount + freight_cost
- Standardized economic unit normalization (CAD/t, CAD/L, CAD/ac, % APR, CAD/1,000 ft)
- Provenance-adjusted exponential recency weighting (h=21d, lambda=1.5 SK direct / 0.5 proxy)
- Scaled MAD outlier filter (1.4826 * median(|u - m|); exclude |u - m| > 3 * MAD)
- Confidence scoring (High / Medium / Low / Indicative) & QA drift report
"""

from __future__ import annotations

import csv
from datetime import date, datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import statistics

SITE_DIR = Path(__file__).resolve().parent.parent
EDITIONS_PATH = SITE_DIR / "data" / "editions.json"
AGENT_DIR = SITE_DIR / "data" / "inputs_agent"
MASTER_CSV = AGENT_DIR / "quotes_master.csv"
OUT_JSON = SITE_DIR / "data" / "history" / "balertwine_inputs_tab.json"
OUT_CSV = AGENT_DIR / "balertwine_inputs_tab.csv"
QA_REPORT = AGENT_DIR / "QA_AUDIT_REPORT.md"

SHORT_TON_TO_METRIC_TONNE = 1.102311
HALF_LIFE_DAYS = 21.0
MAX_AGE_DAYS = 90
SK_DIRECT_TYPES = {"SK_Dealer_Quote", "SK_Invoice", "SK_Rack_Bulk"}

CSV_COLUMNS = [
    "quote_id",
    "quote_date",
    "soil_zone",
    "rm_code",
    "item_id",
    "spec_grade",
    "pricing_tier",
    "source_type",
    "unit_raw",
    "list_price",
    "rebate_amt",
    "volume_discount",
    "freight_cost",
    "fx_usdcad",
    "package_litres",
    "spool_feet",
    "source_name",
]

CANONICAL_CATALOG = {
    "fert_urea_46_0_0": ("fertilizer_table", "Urea (46-0-0)", "CAD / t"),
    "fert_nh3_82_0_0": ("fertilizer_table", "Anhydrous Ammonia (82-0-0)", "CAD / t"),
    "fert_map_11_52_0": ("fertilizer_table", "MAP Phosphate (11-52-0)", "CAD / t"),
    "fert_dap_18_46_0": ("fertilizer_table", "DAP Phosphate (18-46-0)", "CAD / t"),
    "fert_potash_0_0_60": ("fertilizer_table", "Potash MOP (0-0-60)", "CAD / t"),
    "fert_uan28": ("fertilizer_table", "UAN28 Liquid", "CAD / t"),
    "fert_uan32": ("fertilizer_table", "UAN32 Liquid", "CAD / t"),
    "seed_canola_hybrid": ("summary_cards", "Canola Hybrid Seed", "CAD / ac"),
    "seed_cereal_pulse_flax": ("summary_cards", "Cereal / Pulse / Flax Seed", "CAD / ac"),
    "chem_crop_protection": ("summary_cards", "Crop Protection (Chem)", "CAD / ac"),
    "ins_hail_scic": ("summary_cards", "Hail & SCIC Multi-Peril Hail", "CAD / ac"),
    "fuel_diesel_marked": ("summary_cards", "Farm Diesel (Marked / Dyed Bulk)", "CAD / L"),
    "fuel_diesel_clear": ("benchmark_audit", "Clear Retail Diesel (Kalibrate Ref)", "CAD / L"),
    "fin_operating_prime": ("summary_cards", "Operating Credit (Big-Bank Prime)", "% APR"),
    "fin_app_advance": ("summary_cards", "APP Cash Advance Rate", "% APR"),
    "calc_sim_defaults": ("calculators", "2027 Soil-Zone Simulator Defaults", "CAD / ac"),
    "calc_prepay_loc": ("calculators", "Prepay vs. LOC Benchmark Rate", "% APR"),
    "rebate_programs_2027": ("rebates", "Active 2027 Grower Rebate Programs", "CAD / ac or %"),
    "twine_baler_standard": ("supplemental", "Baler Twine (Normalized 1,000 ft)", "CAD / 1,000 ft"),
}


def make_quote_id(row: dict) -> str:
    raw = "|".join(
        str(row.get(k, "")).strip()
        for k in ("source_name", "quote_date", "item_id", "soil_zone", "pricing_tier", "list_price")
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def seed_master_csv_from_edition() -> list[dict]:
    ed_data = json.loads(EDITIONS_PATH.read_text(encoding="utf-8"))
    ed0 = (ed_data.get("editions") or [{}])[0] if isinstance(ed_data, dict) else ed_data[0]
    fx = float((ed0.get("cad_usd") or {}).get("cadPerUsd") or 1.4339)
    prime_rate = float((ed0.get("prime_rate") or {}).get("rate") or 4.95)
    loc_rate = float((ed0.get("prime_rate") or {}).get("locRate") or round(prime_rate + 0.5, 2))
    issue_date = str(ed0.get("issue_date") or "2026-12-28")
    fert_date = "2026-12-18"
    fuel_date = str((ed0.get("sk_diesel") or {}).get("asOf") or "2026-12-24")

    rows = [
        # Fertilizers (DTN Dec 14-18 U.S. retail survey converted via BoC FX)
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_urea_46_0_0", "spec_grade": "46-0-0_Urea", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 636, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_nh3_82_0_0", "spec_grade": "82-0-0_NH3", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 1010, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_map_11_52_0", "spec_grade": "11-52-0_MAP", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 1005, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_dap_18_46_0", "spec_grade": "18-46-0_DAP", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 942, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_potash_0_0_60", "spec_grade": "0-0-60_MOP", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 508, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_uan28", "spec_grade": "28-0-0_UAN", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 429, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        {"quote_date": fert_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fert_uan32", "spec_grade": "32-0-0_UAN", "pricing_tier": "InSeason_Spot", "source_type": "DTN_US_Proxy", "unit_raw": "USD_short_ton", "list_price": 487, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": fx, "package_litres": 1, "spool_feet": 0, "source_name": "DTN Dec 23 Retail Fertilizer Index (Dec 14-18 survey)"},
        # Seed / Chem / Hail (using recent run-window date for active guide baselines; flagged Guide_Baseline)
        {"quote_date": issue_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "seed_canola_hybrid", "spec_grade": "Hybrid_Treated_2026_Guide", "pricing_tier": "PreBuy_Pallet", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_acre", "list_price": 85.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "SK Ministry of Agriculture 2026 Crop Planning Guide"},
        {"quote_date": issue_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "seed_cereal_pulse_flax", "spec_grade": "CWRS_Wheat_2026_Guide", "pricing_tier": "WalkIn_Retail", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_acre", "list_price": 24.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "SK Ministry of Agriculture 2026 Crop Planning Guide"},
        {"quote_date": issue_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "chem_crop_protection", "spec_grade": "PMRA_Registered_2026_Guide", "pricing_tier": "WalkIn_Retail", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_acre", "list_price": 75.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "SK Ministry of Agriculture 2026 Crop Planning Guide"},
        {"quote_date": issue_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "ins_hail_scic", "spec_grade": "Hail_400_at_3.5pct", "pricing_tier": "InSeason_Spot", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_acre", "list_price": 14.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "SCIC 2026 Multi-Peril & Hail Reference"},
        # Diesel — strictly stratified marked vs clear!
        {"quote_date": fuel_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "fuel_diesel_marked", "spec_grade": "Dyed_ULS_Bulk_Est_Excl15cTax", "pricing_tier": "Bulk_Delivered", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_litre", "list_price": 1.691, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Kalibrate Regina Dec 24 minus 15c/L SK Farm Exemption"},
        {"quote_date": fuel_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "fuel_diesel_marked", "spec_grade": "Dyed_ULS_Bulk_Est_Excl15cTax", "pricing_tier": "Bulk_Delivered", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_litre", "list_price": 1.828, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Kalibrate Saskatoon Dec 24 minus 15c/L SK Farm Exemption"},
        {"quote_date": fuel_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "fuel_diesel_clear", "spec_grade": "Clear_ULS_Pump_Regina", "pricing_tier": "WalkIn_Retail", "source_type": "SK_Rack_Bulk", "unit_raw": "CAD_per_litre", "list_price": 1.841, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Kalibrate Daily Pump Survey Regina (S4P 0A1)"},
        {"quote_date": fuel_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "fuel_diesel_clear", "spec_grade": "Clear_ULS_Pump_Saskatoon", "pricing_tier": "WalkIn_Retail", "source_type": "SK_Rack_Bulk", "unit_raw": "CAD_per_litre", "list_price": 1.978, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Kalibrate Daily Pump Survey Saskatoon (S7H 0A1)"},
        {"quote_date": fuel_date, "soil_zone": "Brown", "rm_code": "NA", "item_id": "fuel_diesel_clear", "spec_grade": "Clear_ULS_Pump_MooseJaw", "pricing_tier": "WalkIn_Retail", "source_type": "SK_Rack_Bulk", "unit_raw": "CAD_per_litre", "list_price": 2.026, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Kalibrate Daily Pump Survey Moose Jaw (S6H)"},
        {"quote_date": fuel_date, "soil_zone": "Black", "rm_code": "NA", "item_id": "fuel_diesel_clear", "spec_grade": "Clear_ULS_Pump_PrinceAlbert", "pricing_tier": "WalkIn_Retail", "source_type": "SK_Rack_Bulk", "unit_raw": "CAD_per_litre", "list_price": 2.047, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Kalibrate Daily Pump Survey Prince Albert (S6V)"},
        # Financing & calculators
        {"quote_date": issue_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fin_operating_prime", "spec_grade": "BigBank_Prime_CAD", "pricing_tier": "WalkIn_Retail", "source_type": "Guide_Baseline", "unit_raw": "PCT_APR", "list_price": prime_rate, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "Bank of Canada Chartered Bank Prime"},
        {"quote_date": issue_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "fin_app_advance", "spec_grade": "APP_InterestFree_Tier", "pricing_tier": "PreBuy_Pallet", "source_type": "Guide_Baseline", "unit_raw": "PCT_APR", "list_price": 0.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "AAFC Advance Payments Program (APP)"},
        {"quote_date": issue_date, "soil_zone": "Provincial", "rm_code": "NA", "item_id": "calc_prepay_loc", "spec_grade": "Prime_Plus_50bps_LOC", "pricing_tier": "WalkIn_Retail", "source_type": "Guide_Baseline", "unit_raw": "PCT_APR", "list_price": loc_rate, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "BoC Prime + 0.50% Benchmark"},
        {"quote_date": issue_date, "soil_zone": "Dark_Brown", "rm_code": "NA", "item_id": "calc_sim_defaults", "spec_grade": "Canola_TotalCost_DarkBrown", "pricing_tier": "InSeason_Spot", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_acre", "list_price": 555.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 0, "source_name": "SK 2026 Crop Planning Guide Dark Brown Canola"},
        # Standardized baler twine
        {"quote_date": "2026-12-15", "soil_zone": "Provincial", "rm_code": "NA", "item_id": "twine_baler_standard", "spec_grade": "Poly_20000ft_170lb", "pricing_tier": "WalkIn_Retail", "source_type": "Guide_Baseline", "unit_raw": "CAD_per_bale", "list_price": 58.0, "rebate_amt": 0, "volume_discount": 0, "freight_cost": 0, "fx_usdcad": 1.0, "package_litres": 1, "spool_feet": 20000, "source_name": "SK Retail Baler Twine Indicative Reference"},
    ]

    AGENT_DIR.mkdir(parents=True, exist_ok=True)
    for r in rows:
        r["quote_id"] = make_quote_id(r)
    with MASTER_CSV.open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=CSV_COLUMNS)
        w.writeheader()
        for r in rows:
            w.writerow({c: r.get(c, "") for c in CSV_COLUMNS})
    return rows


def _to_float(val, default=0.0) -> float:
    try:
        x = float(val)
        return x if math.isfinite(x) else default
    except Exception:
        return default


def run_normalizer(ref_date: date | None = None) -> dict:
    ref = ref_date or datetime.now(timezone.utc).date()
    AGENT_DIR.mkdir(parents=True, exist_ok=True)
    if not MASTER_CSV.is_file() or MASTER_CSV.stat().st_size == 0:
        seed_master_csv_from_edition()

    seen_hashes: set[str] = set()
    norm_rows: list[dict] = []
    rejected_rows: list[dict] = []

    with MASTER_CSV.open("r", newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            item_id = (row.get("item_id") or "").strip()
            if item_id not in CANONICAL_CATALOG:
                rejected_rows.append({"item_id": item_id, "reason": "unknown_item_id"})
                continue
            qh = make_quote_id(row)
            if qh in seen_hashes:
                continue
            seen_hashes.add(qh)

            try:
                qd = date.fromisoformat((row.get("quote_date") or "").strip())
            except ValueError:
                rejected_rows.append({"item_id": item_id, "reason": "invalid_quote_date"})
                continue

            days_old = (ref - qd).days
            if days_old < 0 or days_old > MAX_AGE_DAYS:
                rejected_rows.append({"item_id": item_id, "reason": f"age_out_of_window:{days_old}d"})
                continue

            ui_section, display_name, unit_label = CANONICAL_CATALOG[item_id]
            unit_raw = (row.get("unit_raw") or "").strip()
            list_price = _to_float(row.get("list_price"), -1.0)
            if list_price < 0:
                rejected_rows.append({"item_id": item_id, "reason": "negative_list_price"})
                continue
            rebate = max(0.0, _to_float(row.get("rebate_amt"), 0.0))
            vol_disc = max(0.0, _to_float(row.get("volume_discount"), 0.0))
            freight = max(0.0, _to_float(row.get("freight_cost"), 0.0))
            fx = _to_float(row.get("fx_usdcad"), 1.0)
            pkg_litres = _to_float(row.get("package_litres"), 1.0)
            spool_feet = _to_float(row.get("spool_feet"), 0.0)

            net_cost = list_price - rebate - vol_disc + freight
            std_val: float | None = None
            if ui_section == "fertilizer_table" and unit_raw == "USD_short_ton":
                std_val = net_cost * (fx if fx > 0 else 1.4339) * SHORT_TON_TO_METRIC_TONNE
            elif ui_section == "fertilizer_table" and unit_raw == "CAD_metric_tonne":
                std_val = net_cost
            elif item_id in ("fuel_diesel_marked", "fuel_diesel_clear"):
                std_val = net_cost / (pkg_litres if pkg_litres > 0 else 1.0)
            elif unit_raw == "CAD_per_acre":
                std_val = net_cost
            elif unit_raw == "PCT_APR":
                std_val = list_price
            elif item_id == "twine_baler_standard" and spool_feet > 0:
                std_val = net_cost / (spool_feet / 1000.0)

            if std_val is None or not math.isfinite(std_val) or std_val < 0:
                rejected_rows.append({"item_id": item_id, "reason": "normalization_failed"})
                continue

            is_sk_direct = (row.get("source_type") or "").strip() in SK_DIRECT_TYPES
            lam = 1.5 if is_sk_direct else 0.5
            weight = lam * math.exp(-(math.log(2.0) / HALF_LIFE_DAYS) * days_old)

            norm_rows.append(
                {
                    "quote_id": qh,
                    "item_id": item_id,
                    "ui_section": ui_section,
                    "display_name": display_name,
                    "unit_label": unit_label,
                    "soil_zone": (row.get("soil_zone") or "Provincial").strip(),
                    "pricing_tier": (row.get("pricing_tier") or "WalkIn_Retail").strip(),
                    "quote_date": qd,
                    "days_old": days_old,
                    "std_value": std_val,
                    "is_sk_direct": is_sk_direct,
                    "weight": weight,
                }
            )

    # Group by (item_id, soil_zone, pricing_tier) & apply Scaled MAD filter
    groups: dict[tuple[str, str, str], list[dict]] = {}
    for r in norm_rows:
        key = (r["item_id"], r["soil_zone"], r["pricing_tier"])
        groups.setdefault(key, []).append(r)

    aggregated: list[dict] = []
    outliers_pruned = 0

    for (item_id, soil_zone, pricing_tier), items in sorted(groups.items()):
        vals = [x["std_value"] for x in items]
        med = statistics.median(vals)
        abs_devs = [abs(v - med) for v in vals]
        mad_scaled = 1.4826 * statistics.median(abs_devs) if len(vals) >= 3 else 0.0

        kept = []
        for x in items:
            if mad_scaled > 0 and abs(x["std_value"] - med) > 3.0 * mad_scaled:
                outliers_pruned += 1
                continue
            kept.append(x)
        if not kept:
            continue

        k_vals = sorted(x["std_value"] for x in kept)
        w_sum = sum(x["weight"] for x in kept)
        w_avg = sum(x["std_value"] * x["weight"] for x in kept) / w_sum if w_sum > 0 else statistics.mean(k_vals)
        n_sk = sum(1 for x in kept if x["is_sk_direct"])
        latest_qd = max(x["quote_date"] for x in kept)
        age_latest = (ref - latest_qd).days

        if n_sk >= 6 and age_latest <= 14:
            conf = "High"
        elif n_sk >= 3 and age_latest <= 30:
            conf = "Medium"
        else:
            conf = "Low / Indicative"

        prov = "Verified SK Farm-Gate" if n_sk >= 3 else "DTN/Guide Proxy (Needs SK Quotes)"
        ui_section, display_name, unit_label = CANONICAL_CATALOG[item_id]

        p25 = k_vals[int(round(0.25 * (len(k_vals) - 1)))]
        p75 = k_vals[int(round(0.75 * (len(k_vals) - 1)))]
        dec = 3 if unit_label == "CAD / L" else 2

        aggregated.append(
            {
                "item_id": item_id,
                "ui_section": ui_section,
                "display_name": display_name,
                "unit_label": unit_label,
                "soil_zone": soil_zone,
                "pricing_tier": pricing_tier,
                "n_quotes": len(kept),
                "n_sk_direct": n_sk,
                "weighted_net_val": round(w_avg, dec),
                "median_net_val": round(statistics.median(k_vals), dec),
                "iqr_p25": round(p25, dec),
                "iqr_p75": round(p75, dec),
                "latest_quote_date": latest_qd.isoformat(),
                "data_provenance": prov,
                "confidence_tier": conf,
            }
        )

    payload = {
        "meta": {
            "site": "balertwine.ca",
            "tab": "Inputs (2027 Seeding & Agronomy)",
            "engine": "scripts/inputs_normalizer.py (Python port of Master Spec v2.0 R engine)",
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "ref_date": ref.isoformat(),
            "valid_quotes": len(norm_rows) - outliers_pruned,
            "outliers_pruned": outliers_pruned,
            "rejected_rows": len(rejected_rows),
        },
        "fertilizer_table": [r for r in aggregated if r["ui_section"] == "fertilizer_table"],
        "summary_cards": [r for r in aggregated if r["ui_section"] == "summary_cards"],
        "calculators": [r for r in aggregated if r["ui_section"] == "calculators"],
        "supplemental": [r for r in aggregated if r["ui_section"] in ("benchmark_audit", "rebates", "supplemental")],
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    agg_cols = [
        "item_id", "ui_section", "display_name", "unit_label", "soil_zone", "pricing_tier",
        "n_quotes", "n_sk_direct", "weighted_net_val", "median_net_val", "iqr_p25", "iqr_p75",
        "latest_quote_date", "data_provenance", "confidence_tier",
    ]
    with OUT_CSV.open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=agg_cols)
        w.writeheader()
        w.writerows(aggregated)

    proxies = [r for r in aggregated if r["data_provenance"] != "Verified SK Farm-Gate"]
    lines = [
        "# balertwine.ca — Inputs Tab Automated QA & Drift Report",
        f"- **Run Timestamp:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        f"- **Valid Deduplicated Quotes:** {len(norm_rows) - outliers_pruned}",
        f"- **MAD Outliers Excluded:** {outliers_pruned}",
        f"- **Schema/Age Rejections:** {len(rejected_rows)}",
        f"- **Aggregated Cells:** {len(aggregated)} ({len(aggregated) - len(proxies)} Verified SK Farm-Gate, {len(proxies)} Proxy)",
        "",
        "## Items Relying on Proxy Data (Action Required: Collect SK Dealer Quotes, n_SK >= 3)",
    ]
    if proxies:
        for sub in proxies:
            lines.append(
                f"- [PROXY] {sub['display_name']} ({sub['soil_zone']} | {sub['pricing_tier']}) "
                f"— val: {sub['weighted_net_val']} {sub['unit_label']} · SK direct quotes: {sub['n_sk_direct']}"
            )
    else:
        lines.append("- None. All cells meet Verified SK Farm-Gate thresholds.")

    QA_REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return payload


def main() -> int:
    res = run_normalizer()
    m = res["meta"]
    print(
        f"[NORMALIZER OK] valid={m['valid_quotes']} outliers={m['outliers_pruned']} "
        f"rejected={m['rejected_rows']} -> {OUT_JSON.relative_to(SITE_DIR)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
