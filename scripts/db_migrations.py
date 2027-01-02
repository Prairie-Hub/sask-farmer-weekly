#!/usr/bin/env python3
# © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
"""Idempotent SQL migration runner & verified data seeder for data/bale_twine.db."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sqlite3
import sys

SITE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = SITE_DIR / "data" / "bale_twine.db"
MIGRATIONS_DIR = SITE_DIR / "migrations"
EDITIONS_PATH = SITE_DIR / "data" / "editions.json"


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def apply_migrations(db_path: Path = DB_PATH) -> list[str]:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.execute("PRAGMA foreign_keys = ON;")
    applied_now: list[str] = []
    try:
        conn.execute(
            """CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                description TEXT NOT NULL,
                applied_at TEXT NOT NULL
            )"""
        )
        already = {r[0] for r in conn.execute("SELECT version FROM schema_migrations")}
        for sql_file in sorted(MIGRATIONS_DIR.glob("*.sql")):
            ver = sql_file.stem
            if ver in already:
                continue
            sql = sql_file.read_text(encoding="utf-8")
            conn.executescript(sql)
            conn.execute(
                "INSERT OR REPLACE INTO schema_migrations (version, description, applied_at) VALUES (?, ?, ?)",
                (ver, sql_file.name, _now_iso()),
            )
            conn.commit()
            applied_now.append(ver)
    finally:
        conn.close()
    return applied_now


def seed_verified_reference_data(db_path: Path = DB_PATH) -> dict[str, int]:
    """Populate normalized commodities, data_sources, agricultural_programs, input_products & market_observations from verified editions.json."""
    editions = json.loads(EDITIONS_PATH.read_text(encoding="utf-8"))
    if not editions:
        return {}
    latest = editions[0]
    meta = latest.get("meta") or {}
    ed_date = str(meta.get("id") or "2026-12-21")
    now = _now_iso()

    conn = sqlite3.connect(str(db_path))
    conn.execute("PRAGMA foreign_keys = ON;")
    counts = {"commodities": 0, "data_sources": 0, "programs": 0, "input_products": 0, "market_observations": 0}
    try:
        commodities = [
            ("canola", "CANOLA", "Canola (No. 1 Canada)", "CAD/tonne", "Oilseed"),
            ("cwrs_wheat", "CWRS", "CWRS Spring Wheat (13.5%)", "CAD/bushel", "Cereal"),
            ("durum", "CWAD", "CWAD Durum Wheat", "CAD/bushel", "Cereal"),
            ("barley", "BARLEY", "Feed / Malt Barley", "CAD/bushel", "Cereal"),
            ("oats", "OATS", "Milling Oats", "CAD/bushel", "Cereal"),
            ("peas", "PEAS", "Yellow Field Peas", "CAD/bushel", "Pulse"),
            ("lentils", "LENTILS", "Red & Green Lentils", "CAD/lb", "Pulse"),
            ("flax", "FLAX", "Brown Flax", "CAD/bushel", "Oilseed"),
            ("cattle", "CATTLE", "Saskatchewan Feeder & Fed Cattle", "CAD/cwt", "Livestock"),
        ]
        for row in commodities:
            conn.execute(
                "INSERT OR IGNORE INTO commodities (id, symbol, name, unit, category) VALUES (?, ?, ?, ?, ?)",
                row,
            )
            counts["commodities"] += 1

        sources = [
            ("src_eccc_geomet", "Environment Canada MSC GeoMet", "geo.weather.gc.ca", "https://geo.weather.gc.ca/geomet", "weather_radar", "verified_official", 1),
            ("src_eccc_wx", "Environment and Climate Change Canada", "weather.gc.ca", "https://weather.gc.ca/?alertTableFilterProv=SK", "weather_forecast", "verified_official", 1),
            ("src_boc_valet", "Bank of Canada Valet API", "bankofcanada.ca", "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/", "macro_fx", "verified_official", 1),
            ("src_ice_canola", "ICE Futures Canada (Canola)", "ice.com", "https://www.ice.com/products/251/Canola-Futures/data", "futures", "verified_official", 2),
            ("src_pdq", "PDQinfo Saskatchewan Cash Bids", "pdqinfo.ca", "https://www.pdqinfo.ca/", "cash_bids", "verified_official", 2),
            ("src_rayglen", "Rayglen Commodities Saskatoon", "rayglen.com", "https://www.rayglen.com/grain-news/", "pulse_bids", "verified_official", 7),
            ("src_sls", "Saskatoon Livestock Sales", "saskatoonlivestocksales.com", "https://saskatoonlivestocksales.com/market-report/", "livestock_auction", "verified_official", 7),
            ("src_canfax", "Canfax / ABP Daily", "canfax.ca", "https://canfax.ca/resources/reports/daily-cattle-report.html", "livestock_benchmark", "verified_official", 7),
            ("src_dtn_fert", "DTN Retail Fertilizer Index", "dtnpf.com", "https://www.dtnpf.com/agriculture/web/ag/crops", "input_index", "estimated_fx_index", 7),
            ("src_scic", "Saskatchewan Crop Insurance Corp. (SCIC)", "scic.ca", "https://www.scic.ca/", "government_program", "verified_official", 30),
            ("src_sk_ag", "Saskatchewan Ministry of Agriculture", "saskatchewan.ca", "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry", "government_program", "verified_official", 30),
            ("src_aafc", "Agriculture and Agri-Food Canada (AAFC)", "agriculture.canada.ca", "https://agriculture.canada.ca/en", "government_program", "verified_official", 30),
            ("src_statcan", "Statistics Canada", "statcan.gc.ca", "https://www.statcan.gc.ca/en/subjects-start/agriculture_and_food", "official_statistics", "verified_official", 30),
            ("src_cgc", "Canadian Grain Commission (CGC)", "grainscanada.gc.ca", "https://www.grainscanada.gc.ca/en/", "grain_standards", "verified_official", 14),
            ("src_pmra", "Health Canada PMRA Label Search", "pr-rp.hc-sc.gc.ca", "https://pr-rp.hc-sc.gc.ca/ls-re/index-eng.php", "regulatory_labels", "verified_official", 30),
        ]
        for s in sources:
            conn.execute(
                """INSERT INTO data_sources
                   (id, source_name, domain, source_url, document_type, verification_status, validity_days, last_retrieved_at, last_published_date)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT(id) DO UPDATE SET last_retrieved_at=excluded.last_retrieved_at, last_published_date=excluded.last_published_date""",
                (*s, now, ed_date),
            )
            counts["data_sources"] += 1

        input_prods = [
            ("fert_urea", "fertilizer", "Urea (Granular)", "46-0-0", "CAD/tonne", "", "Standard dry nitrogen"),
            ("fert_uan", "fertilizer", "UAN Liquid 28%", "28-0-0", "CAD/tonne", "", "Liquid nitrogen solution"),
            ("fert_map", "fertilizer", "MAP (Monoammonium Phosphate)", "11-52-0", "CAD/tonne", "", "High-phosphate starter"),
            ("fert_dap", "fertilizer", "DAP (Diammonium Phosphate)", "18-46-0", "CAD/tonne", "", "Phosphate + nitrogen"),
            ("fert_amsul", "fertilizer", "Ammonium Sulphate (AMS)", "21-0-0-24", "CAD/tonne", "", "Canola sulphur source"),
            ("fert_potash", "fertilizer", "Potash (MOP)", "0-0-60", "CAD/tonne", "", "Muriate of potash"),
            ("fuel_diesel", "fuel", "Clear / Marked Farm Diesel", "", "CAD/L", "", "Check local SK cardlock"),
            ("seed_canola", "seed", "Hybrid Canola Seed (Treated)", "", "CAD/bag", "", "Verify dealer early-order terms"),
        ]
        for p in input_prods:
            conn.execute(
                """INSERT OR IGNORE INTO input_products
                   (id, category, product_name, analysis_npks, unit, registration_number, notes)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                p,
            )
            counts["input_products"] += 1

        # Seed verified agricultural programs from latest edition grants (list)
        grants = latest.get("grants") or []
        if isinstance(grants, dict):
            grants = grants.get("programs") or grants.get("grants") or []
        for idx, g in enumerate(grants):
            if not isinstance(g, dict):
                continue
            name = str(g.get("program") or g.get("name") or f"Program {idx+1}")
            gid = "prog_" + hashlib.sha1(name.encode("utf-8")).hexdigest()[:12]
            agency = str(g.get("sourceLabel") or g.get("agency") or "Saskatchewan Ministry of Agriculture")
            jur = "Federal" if any(k in agency.lower() for k in ("aafc", "federal", "canada", "fcc")) else (
                "Joint Fed-Prov" if "cap" in name.lower() or "sustainable" in name.lower() else "Saskatchewan"
            )
            st_raw = str(g.get("status") or "open").lower()
            st = "closing_soon" if "soon" in st_raw or "cutoff" in st_raw else ("upcoming" if "upcoming" in st_raw else ("closed" if "closed" in st_raw else "open"))
            conn.execute(
                """INSERT OR REPLACE INTO agricultural_programs
                   (id, program_name, jurisdiction, department, farm_types, category, funding_purpose,
                    eligibility_criteria, funding_amount, deadline, status, official_source_name, official_source_url, last_verified_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    gid,
                    name,
                    jur,
                    agency,
                    "mixed,grain,cattle",
                    "Cost-Share & Risk Management",
                    str(g.get("benefit") or ""),
                    str(g.get("rules") or "Active Saskatchewan agricultural producer; verify eligibility on official portal."),
                    str(g.get("benefit") or "Verify on official portal"),
                    str(g.get("status") or "See official portal"),
                    st,
                    agency,
                    str(g.get("sourceUrl") or "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry"),
                    ed_date,
                ),
            )
            counts["programs"] += 1

        # Seed verified market observations from editions history (ice_canola_par + crops.pdq + crops.rows)
        for ed in editions:
            ed_id = str((ed.get("meta") or {}).get("id") or ed_date)
            ice = ed.get("ice_canola_par") or {}
            if isinstance(ice, dict) and ice.get("futuresCadTonne"):
                conn.execute(
                    """INSERT OR REPLACE INTO market_observations
                       (id, commodity_id, location, quadrant, observation_date, price_cad, futures_cad, basis_cad,
                        unit, source_name, source_url, verification_status, retrieved_at)
                       VALUES (?, 'canola', 'ICE Futures Canada', 'SK', ?, ?, ?, NULL, 'CAD/tonne', ?, ?, 'verified_official', ?)""",
                    (
                        f"obs_{ed_id}_ice_canola",
                        str(ice.get("asOf") or ed_id),
                        float(ice.get("skSpotMidBu") or 0) * 44.092 if ice.get("skSpotMidBu") else float(ice["futuresCadTonne"]),
                        float(ice["futuresCadTonne"]),
                        str(ice.get("sourceLabel") or "ICE Futures Canada"),
                        str(ice.get("sourceUrl") or "https://www.ice.com/products/251/Canola-Futures/data"),
                        now,
                    ),
                )
                counts["market_observations"] += 1

            crops_obj = ed.get("crops") or {}
            for r in (crops_obj.get("rows") or []):
                if not isinstance(r, dict):
                    continue
                cname = str(r.get("crop") or "").lower()
                cid = (
                    "canola" if "canola" in cname else
                    "cwrs_wheat" if "cwrs" in cname or "spring wheat" in cname else
                    "durum" if "durum" in cname else
                    "barley" if "barley" in cname else
                    "oats" if "oat" in cname else
                    "peas" if "pea" in cname else
                    "lentils" if "lentil" in cname else
                    "flax" if "flax" in cname else None
                )
                if not cid:
                    continue
                import re as _re
                bid_text = str(r.get("bid") or r.get("skCash") or r.get("cashBid") or "")
                price_val = None
                unit_val = str(r.get("unit") or "CAD/bu")
                m_bu = _re.search(r"\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*/\s*bu", bid_text, _re.I)
                m_dlb = _re.search(r"\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*/\s*lb", bid_text, _re.I)
                m_lb = _re.search(r"([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*([0-9]+(?:\.[0-9]+)?))?\s*¢/\s*lb", bid_text, _re.I)
                m_t = _re.search(r"\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*/\s*t\b", bid_text, _re.I)
                if m_bu:
                    a = float(m_bu.group(1))
                    b = float(m_bu.group(2)) if m_bu.group(2) else a
                    price_val = round((a + b) / 2.0, 2)
                    unit_val = "CAD/bu"
                elif m_dlb:
                    a = float(m_dlb.group(1))
                    b = float(m_dlb.group(2)) if m_dlb.group(2) else a
                    price_val = round((a + b) / 2.0, 3)
                    unit_val = "CAD/lb"
                elif m_lb:
                    a = float(m_lb.group(1)) / 100.0
                    b = float(m_lb.group(2)) / 100.0 if m_lb.group(2) else a
                    price_val = round((a + b) / 2.0, 3)
                    unit_val = "CAD/lb"
                elif m_t:
                    a = float(m_t.group(1))
                    b = float(m_t.group(2)) if m_t.group(2) else a
                    price_val = round((a + b) / 2.0, 2)
                    unit_val = "CAD/tonne"
                else:
                    nums = [float(x) for x in _re.findall(r"\d+(?:\.\d+)?", str(r.get("skCash") or r.get("cashBid") or ""))]
                    if nums:
                        price_val = round(sum(nums) / len(nums), 2)
                conn.execute(
                    """INSERT OR REPLACE INTO market_observations
                       (id, commodity_id, location, quadrant, observation_date, price_cad, futures_cad, basis_cad,
                        unit, source_name, source_url, verification_status, retrieved_at)
                       VALUES (?, ?, 'Saskatchewan Avg', 'SK', ?, ?, NULL, NULL, ?, ?, ?, 'verified_official', ?)""",
                    (
                        f"obs_{ed_id}_sk_{cid}",
                        cid,
                        ed_id,
                        price_val,
                        unit_val,
                        str(r.get("sourceLabel") or "PDQinfo / Rayglen SK"),
                        str(r.get("sourceUrl") or "https://www.pdqinfo.ca/"),
                        now,
                    ),
                )
                counts["market_observations"] += 1

        conn.execute(
            "INSERT OR REPLACE INTO data_refresh_logs (id, source_id, run_at, status, records_updated, error_message) VALUES (?, ?, ?, ?, ?, ?)",
            (f"log_{now}", "src_pdq", now, "ok", counts["market_observations"] + counts["programs"], ""),
        )
        conn.commit()
    finally:
        conn.close()
    return counts


def main() -> int:
    parser = argparse.ArgumentParser(description="Apply BALER AI SQLite schema migrations and seed verified metadata.")
    parser.add_argument("--db", type=Path, default=DB_PATH, help="SQLite DB path")
    parser.add_argument("--skip-seed", action="store_true", help="Skip seeding reference data")
    args = parser.parse_args()

    applied = apply_migrations(args.db)
    print(f"Migrations applied: {applied if applied else 'already up to date'}")
    if not args.skip_seed:
        counts = seed_verified_reference_data(args.db)
        print(f"Verified reference seed complete: {counts}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
