#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Full relational SQLite archive, query interface, and history JSON exporter for Baler Twine."""

from __future__ import annotations

import argparse
import csv
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import sys

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from verify_markets import fetch_boc_valet

SITE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB = SITE_DIR / "data" / "bale_twine.db"
DEFAULT_EDITIONS = SITE_DIR / "data" / "editions.json"
DEFAULT_HISTORY_DIR = SITE_DIR / "data" / "history"

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS snapshots (
    snapshot_id TEXT PRIMARY KEY,
    snapshot_date TEXT NOT NULL,
    captured_at TEXT NOT NULL,
    edition_id TEXT NOT NULL,
    issue_number INTEGER,
    week_label TEXT,
    season_label TEXT,
    headline TEXT,
    deck TEXT,
    content_hash TEXT UNIQUE NOT NULL,
    trigger_source TEXT,
    gate_passed INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS raw_editions (
    content_hash TEXT PRIMARY KEY,
    snapshot_date TEXT NOT NULL,
    captured_at TEXT NOT NULL,
    edition_id TEXT NOT NULL,
    payload_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS macro_ticker (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    edition_id TEXT,
    live_key TEXT,
    label TEXT NOT NULL,
    value TEXT,
    note TEXT,
    tone TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, label)
);

CREATE TABLE IF NOT EXISTS fx_rates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    obs_date TEXT NOT NULL,
    series_id TEXT NOT NULL,
    label TEXT,
    value REAL,
    cad_usd REAL,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(obs_date, series_id)
);

CREATE TABLE IF NOT EXISTS ice_canola_futures (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    as_of_date TEXT NOT NULL,
    as_of_label TEXT,
    contract TEXT NOT NULL,
    cad_tonne REAL,
    cad_bu REAL,
    change_pct TEXT,
    volume TEXT,
    source_tier TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(as_of_date, contract)
);

CREATE TABLE IF NOT EXISTS pdq_regional_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    as_of_date TEXT NOT NULL,
    quadrant TEXT NOT NULL,
    quadrant_label TEXT,
    areas TEXT,
    canola_tonne REAL,
    canola_bu REAL,
    cwrs_tonne REAL,
    cwrs_bu REAL,
    cwad_tonne REAL,
    cwad_bu REAL,
    cpsr_tonne REAL,
    cpsr_bu REAL,
    peas_tonne REAL,
    peas_bu REAL,
    curve_spot REAL,
    curve_jan REAL,
    curve_feb REAL,
    curve_mar REAL,
    curve_may REAL,
    curve_jul REAL,
    curve_sep REAL,
    source_tier TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(as_of_date, quadrant)
);

CREATE TABLE IF NOT EXISTS crop_cash_bids (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    as_of_date TEXT NOT NULL,
    as_of_label TEXT,
    crop TEXT NOT NULL,
    bid TEXT,
    basis_note TEXT,
    official_ref TEXT,
    advice TEXT,
    signal TEXT,
    tone TEXT,
    source_tier TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(as_of_date, crop)
);

CREATE TABLE IF NOT EXISTS livestock_benchmarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    as_of_date TEXT NOT NULL,
    as_of_label TEXT,
    label TEXT NOT NULL,
    value TEXT,
    source_tier TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(as_of_date, label)
);

CREATE TABLE IF NOT EXISTS sls_auction_weights (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_date TEXT NOT NULL,
    summary_date TEXT,
    weight_class TEXT NOT NULL,
    steers TEXT,
    heifers TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(report_date, weight_class)
);

CREATE TABLE IF NOT EXISTS livestock_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    sale_text TEXT NOT NULL,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, sale_text)
);

CREATE TABLE IF NOT EXISTS weather_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    edition_id TEXT,
    alert_title TEXT NOT NULL,
    alert_body TEXT,
    farm_actions_json TEXT,
    enso_title TEXT,
    enso_body TEXT,
    moisture_title TEXT,
    moisture_body TEXT,
    alert_url TEXT,
    forecast_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, alert_title)
);

CREATE TABLE IF NOT EXISTS weather_regional (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    edition_id TEXT,
    region_name TEXT NOT NULL,
    soil_zone TEXT,
    zone_label TEXT,
    forecast_range TEXT,
    impact TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, region_name)
);

CREATE TABLE IF NOT EXISTS fertilizer_baselines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    as_of_date TEXT NOT NULL,
    as_of_label TEXT,
    nutrient TEXT NOT NULL,
    usd_short_ton TEXT,
    est_cad_tonne TEXT,
    yoy TEXT,
    tone TEXT,
    expectation TEXT,
    source_tier TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(as_of_date, nutrient)
);

CREATE TABLE IF NOT EXISTS per_acre_input_baselines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    label TEXT NOT NULL,
    value TEXT,
    note TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, label)
);

CREATE TABLE IF NOT EXISTS crop_budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    crop_id TEXT NOT NULL,
    crop_name TEXT,
    unit TEXT,
    current_bid REAL,
    scic_base REAL,
    soil_zone TEXT NOT NULL,
    target_yield REAL,
    seed_cost REAL,
    fert_cost REAL,
    chem_cost REAL,
    other_var_cost REAL,
    fixed_cost REAL,
    urea_cad_tonne REAL,
    map_cad_tonne REAL,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, crop_id, soil_zone)
);

CREATE TABLE IF NOT EXISTS input_promos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    program TEXT NOT NULL,
    window TEXT,
    offer TEXT,
    tip TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, program)
);

CREATE TABLE IF NOT EXISTS input_pulse_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    title TEXT NOT NULL,
    badge TEXT,
    tone TEXT,
    body TEXT,
    advice TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, title)
);

CREATE TABLE IF NOT EXISTS equipment_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    equip_id TEXT NOT NULL,
    name TEXT,
    category TEXT,
    models TEXT,
    low_cad REAL,
    low_note TEXT,
    avg_cad REAL,
    high_cad REAL,
    high_note TEXT,
    trend TEXT,
    tone TEXT,
    advice TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, equip_id)
);

CREATE TABLE IF NOT EXISTS equipment_dealerships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    name TEXT NOT NULL,
    brand_group TEXT,
    brands TEXT,
    locations TEXT,
    combines_range TEXT,
    combines_note TEXT,
    tractors_range TEXT,
    tractors_note TEXT,
    other_note TEXT,
    website_url TEXT,
    listings_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, name)
);

CREATE TABLE IF NOT EXISTS equipment_auctions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    auction_text TEXT NOT NULL,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, auction_text)
);

CREATE TABLE IF NOT EXISTS land_rental_zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    soil_zone TEXT NOT NULL,
    zone_label TEXT,
    regions TEXT,
    rent_low REAL,
    rent_avg REAL,
    rent_high REAL,
    fcc_model_rent REAL,
    land_value TEXT,
    grazing TEXT,
    equip_fieldwork_low REAL,
    equip_fieldwork_avg REAL,
    equip_fieldwork_high REAL,
    equip_note TEXT,
    crown_grazing TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, soil_zone)
);

CREATE TABLE IF NOT EXISTS machinery_rentals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    operation TEXT NOT NULL,
    brown_low TEXT,
    dark_brown_mid TEXT,
    black_high TEXT,
    hourly TEXT,
    note TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, operation)
);

CREATE TABLE IF NOT EXISTS top_five (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    edition_id TEXT NOT NULL,
    num TEXT NOT NULL,
    tag TEXT,
    title TEXT,
    summary TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(edition_id, num)
);

CREATE TABLE IF NOT EXISTS weekly_calls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    topic TEXT NOT NULL,
    focus TEXT,
    action TEXT,
    tone TEXT,
    trigger_text TEXT,
    why TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, topic)
);

CREATE TABLE IF NOT EXISTS checklists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    edition_id TEXT NOT NULL,
    task_id TEXT NOT NULL,
    day TEXT,
    category TEXT,
    title TEXT,
    detail TEXT,
    action_label TEXT,
    action_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(edition_id, task_id)
);

CREATE TABLE IF NOT EXISTS deadlines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    deadline_date TEXT NOT NULL,
    label TEXT NOT NULL,
    program TEXT NOT NULL,
    action TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, program, deadline_date, label)
);

CREATE TABLE IF NOT EXISTS grants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    program TEXT NOT NULL,
    status TEXT,
    tone TEXT,
    benefit TEXT,
    rules TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, program)
);

CREATE TABLE IF NOT EXISTS policy_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, title)
);

CREATE TABLE IF NOT EXISTS global_news (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, title)
);

CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    event_date TEXT NOT NULL,
    name TEXT NOT NULL,
    location TEXT,
    category TEXT,
    cost TEXT,
    note TEXT,
    source_label TEXT,
    source_url TEXT,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, name, event_date)
);

CREATE TABLE IF NOT EXISTS main_websites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_date TEXT NOT NULL,
    category TEXT NOT NULL,
    badge TEXT,
    link_name TEXT,
    link_desc TEXT,
    link_url TEXT NOT NULL,
    captured_at TEXT NOT NULL,
    UNIQUE(snapshot_date, category, link_url)
);

CREATE INDEX IF NOT EXISTS idx_ice_date ON ice_canola_futures(as_of_date);
CREATE INDEX IF NOT EXISTS idx_pdq_date ON pdq_regional_prices(as_of_date, quadrant);
CREATE INDEX IF NOT EXISTS idx_fx_date ON fx_rates(obs_date, series_id);
CREATE INDEX IF NOT EXISTS idx_weather_date ON weather_alerts(snapshot_date);
CREATE INDEX IF NOT EXISTS idx_weather_reg_date ON weather_regional(snapshot_date, soil_zone);
CREATE INDEX IF NOT EXISTS idx_equip_date ON equipment_prices(snapshot_date, equip_id);
CREATE INDEX IF NOT EXISTS idx_budgets_date ON crop_budgets(snapshot_date, crop_id, soil_zone);
"""

ALL_TABLES = [
    "snapshots",
    "raw_editions",
    "macro_ticker",
    "fx_rates",
    "ice_canola_futures",
    "pdq_regional_prices",
    "crop_cash_bids",
    "livestock_benchmarks",
    "sls_auction_weights",
    "livestock_sales",
    "weather_alerts",
    "weather_regional",
    "fertilizer_baselines",
    "per_acre_input_baselines",
    "crop_budgets",
    "input_promos",
    "input_pulse_cards",
    "equipment_prices",
    "equipment_dealerships",
    "equipment_auctions",
    "land_rental_zones",
    "machinery_rentals",
    "top_five",
    "weekly_calls",
    "checklists",
    "deadlines",
    "grants",
    "policy_alerts",
    "global_news",
    "events",
    "main_websites",
]


def connect_db(db_path: Path = DEFAULT_DB) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=DELETE;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db(conn: sqlite3.Connection) -> None:
    conn.executescript(SCHEMA_SQL)
    conn.commit()


def normalize_date_label(label: object, fallback_date: str) -> str:
    """Parse 'Dec 10, 2026', 'Wk ending Nov 27', '2026-12-10', etc. into YYYY-MM-DD."""
    if not isinstance(label, str) or not label.strip():
        return fallback_date
    text = label.strip()

    iso_m = re.search(r"\b(\d{4}-\d{2}-\d{2})\b", text)
    if iso_m:
        return iso_m.group(1)

    fallback_year = int(fallback_date[:4]) if re.match(r"^\d{4}-", fallback_date) else datetime.now(timezone.utc).year
    fallback_month = int(fallback_date[5:7]) if re.match(r"^\d{4}-\d{2}-", fallback_date) else 12

    m = re.search(
        r"\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?"
        r"\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b",
        text,
        re.IGNORECASE,
    )
    if not m:
        return fallback_date

    month = MONTH_MAP.get(m.group(1).lower().rstrip("."))
    day = int(m.group(2))
    year = int(m.group(3)) if m.group(3) else fallback_year
    if not m.group(3) and month and fallback_month <= 2 and month >= 11:
        year -= 1
    try:
        return datetime(year, month, day).strftime("%Y-%m-%d")
    except ValueError:
        return fallback_date


def _parse_fx_from_macro(edition: dict, snapshot_date: str, captured_at: str) -> list[tuple]:
    rows = []
    for item in edition.get("macroTicker") or []:
        if not isinstance(item, dict):
            continue
        lbl = str(item.get("label") or "")
        val = str(item.get("value") or "")
        if item.get("liveKey") == "boc_fx" or re.search(r"^CAD\s*/\s*USD", lbl, re.I):
            m = re.search(r"([0-9]+\.[0-9]+)\s*\(([0-9]+\.[0-9]+)\)", val)
            if m:
                cad_usd = float(m.group(1))
                usd_cad = float(m.group(2))
                obs_date = normalize_date_label(lbl, snapshot_date)
                rows.append((obs_date, "FXUSDCAD", "USD/CAD", usd_cad, cad_usd, item.get("sourceUrl"), captured_at))
    return rows


def ingest_boc_observations(conn: sqlite3.Connection, boc_data: dict, captured_at: str | None = None) -> int:
    if not isinstance(boc_data, dict):
        return 0
    now_iso = captured_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    count = 0
    for sid, entry in boc_data.items():
        if not isinstance(entry, dict) or not entry.get("ok") or entry.get("value") is None:
            continue
        obs_date = str(entry.get("date") or "")
        if not obs_date:
            continue
        conn.execute(
            """
            INSERT OR REPLACE INTO fx_rates (obs_date, series_id, label, value, cad_usd, source_url, captured_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                obs_date,
                sid,
                entry.get("label"),
                float(entry["value"]),
                float(entry["cadUsd"]) if entry.get("cadUsd") is not None else None,
                entry.get("url"),
                now_iso,
            ),
        )
        count += 1
    conn.commit()
    return count


def ingest_edition(
    conn: sqlite3.Connection,
    edition: dict,
    snapshot_date: str | None = None,
    trigger_source: str = "manual",
    gate_passed: bool = True,
) -> dict:
    if not isinstance(edition, dict):
        raise ValueError("Edition must be a JSON object.")

    init_db(conn)
    meta = edition.get("meta") or {}
    edition_id = str(meta.get("id") or datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    snap_date = snapshot_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    captured_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload_str = json.dumps(edition, sort_keys=True, ensure_ascii=False)
    content_hash = hashlib.sha256(payload_str.encode("utf-8")).hexdigest()
    snapshot_id = f"{snap_date}:{edition_id}:{content_hash[:10]}"

    with conn:
        conn.execute(
            """
            INSERT INTO snapshots (
                snapshot_id, snapshot_date, captured_at, edition_id, issue_number,
                week_label, season_label, headline, deck, content_hash, trigger_source, gate_passed
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(content_hash) DO UPDATE SET
                captured_at=excluded.captured_at,
                trigger_source=excluded.trigger_source,
                gate_passed=excluded.gate_passed
            """,
            (
                snapshot_id,
                snap_date,
                captured_at,
                edition_id,
                meta.get("issueNumber"),
                meta.get("weekLabel"),
                meta.get("seasonLabel"),
                meta.get("headline"),
                meta.get("deck"),
                content_hash,
                trigger_source,
                1 if gate_passed else 0,
            ),
        )

        conn.execute(
            """
            INSERT OR REPLACE INTO raw_editions (content_hash, snapshot_date, captured_at, edition_id, payload_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (content_hash, snap_date, captured_at, edition_id, payload_str),
        )

        # Macro ticker & FX
        for item in edition.get("macroTicker") or []:
            if isinstance(item, dict) and item.get("label"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO macro_ticker (
                        snapshot_date, edition_id, live_key, label, value, note, tone, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, edition_id, item.get("liveKey"), item.get("label"), item.get("value"),
                        item.get("note"), item.get("tone"), item.get("sourceLabel"), item.get("sourceUrl"), captured_at,
                    ),
                )

        for fx_row in _parse_fx_from_macro(edition, snap_date, captured_at):
            conn.execute(
                """
                INSERT OR REPLACE INTO fx_rates (obs_date, series_id, label, value, cad_usd, source_url, captured_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                fx_row,
            )

        # Crops: ICE Canola Futures, PDQ Regional Index, Cash Bids
        crops = edition.get("crops") or {}
        ice = crops.get("iceFutures") or {}
        if isinstance(ice, dict) and isinstance(ice.get("contracts"), list):
            ice_date = normalize_date_label(ice.get("asOf"), snap_date)
            for c in ice["contracts"]:
                if isinstance(c, dict) and c.get("contract"):
                    conn.execute(
                        """
                        INSERT OR REPLACE INTO ice_canola_futures (
                            as_of_date, as_of_label, contract, cad_tonne, cad_bu, change_pct, volume, source_tier, source_url, captured_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            ice_date, ice.get("asOf"), c.get("contract"), c.get("cadTonne"), c.get("cadBu"),
                            c.get("changePct"), str(c.get("volume") or ""), ice.get("sourceTier"), ice.get("sourceUrl"), captured_at,
                        ),
                    )

        pdq = crops.get("pdqRegional") or {}
        if isinstance(pdq, dict) and isinstance(pdq.get("quadrants"), dict):
            pdq_date = normalize_date_label(pdq.get("asOf"), snap_date)
            for qk, q in pdq["quadrants"].items():
                if not isinstance(q, dict):
                    continue
                curve = q.get("canolaCurve") or {}
                conn.execute(
                    """
                    INSERT OR REPLACE INTO pdq_regional_prices (
                        as_of_date, quadrant, quadrant_label, areas, canola_tonne, canola_bu,
                        cwrs_tonne, cwrs_bu, cwad_tonne, cwad_bu, cpsr_tonne, cpsr_bu, peas_tonne, peas_bu,
                        curve_spot, curve_jan, curve_feb, curve_mar, curve_may, curve_jul, curve_sep,
                        source_tier, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        pdq_date, qk, q.get("label"), q.get("areas"), q.get("canolaTonne"), q.get("canolaBu"),
                        q.get("cwrsTonne"), q.get("cwrsBu"), q.get("cwadTonne"), q.get("cwadBu"),
                        q.get("cpsrTonne"), q.get("cpsrBu"), q.get("peasTonne"), q.get("peasBu"),
                        curve.get("spot"), curve.get("jan"), curve.get("feb"), curve.get("mar"),
                        curve.get("may"), curve.get("jul"), curve.get("sep"),
                        pdq.get("sourceTier"), pdq.get("sourceUrl"), captured_at,
                    ),
                )

        for r in crops.get("rows") or []:
            if isinstance(r, dict) and r.get("crop"):
                as_of_date = normalize_date_label(r.get("asOf"), snap_date)
                conn.execute(
                    """
                    INSERT OR REPLACE INTO crop_cash_bids (
                        as_of_date, as_of_label, crop, bid, basis_note, official_ref, advice,
                        signal, tone, source_tier, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        as_of_date, r.get("asOf"), r.get("crop"), r.get("bid"), r.get("basisNote"),
                        r.get("officialRef"), r.get("advice"), r.get("signal"), r.get("tone"),
                        r.get("sourceTier"), r.get("sourceLabel"), r.get("sourceUrl"), captured_at,
                    ),
                )

        # Livestock
        liv = edition.get("livestock") or {}
        for b in liv.get("benchmarks") or []:
            if isinstance(b, dict) and b.get("label"):
                as_of_date = normalize_date_label(b.get("asOf"), snap_date)
                conn.execute(
                    """
                    INSERT OR REPLACE INTO livestock_benchmarks (
                        as_of_date, as_of_label, label, value, source_tier, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        as_of_date, b.get("asOf"), b.get("label"), b.get("value"),
                        b.get("sourceTier"), b.get("sourceLabel"), b.get("sourceUrl"), captured_at,
                    ),
                )

        sls_sum = str(liv.get("summaryDate") or "")
        sls_date = normalize_date_label(sls_sum, snap_date)
        for w in liv.get("slsWeights") or []:
            if isinstance(w, dict) and w.get("weight"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO sls_auction_weights (
                        report_date, summary_date, weight_class, steers, heifers, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (sls_date, sls_sum, w.get("weight"), w.get("steers"), w.get("heifers"), liv.get("slsUrl"), captured_at),
                )

        for s in liv.get("upcomingSales") or []:
            if isinstance(s, dict) and s.get("text"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO livestock_sales (snapshot_date, sale_text, source_label, source_url, captured_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (snap_date, s.get("text"), s.get("sourceLabel"), s.get("sourceUrl"), captured_at),
                )

        # Weather & Soil Moisture
        weather = edition.get("weather") or {}
        if weather:
            seas = weather.get("seasonal") or {}
            conn.execute(
                """
                INSERT OR REPLACE INTO weather_alerts (
                    snapshot_date, edition_id, alert_title, alert_body, farm_actions_json,
                    enso_title, enso_body, moisture_title, moisture_body, alert_url, forecast_url, captured_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    snap_date, edition_id, weather.get("alertTitle") or "Weekly Weather", weather.get("alertBody"),
                    json.dumps(weather.get("farmActions") or [], ensure_ascii=False),
                    seas.get("ensoTitle"), seas.get("ensoBody"), seas.get("moistureTitle"), seas.get("moistureBody"),
                    weather.get("alertUrl"), weather.get("forecastUrl"), captured_at,
                ),
            )
            for reg in weather.get("regions") or []:
                if isinstance(reg, dict) and reg.get("name"):
                    conn.execute(
                        """
                        INSERT OR REPLACE INTO weather_regional (
                            snapshot_date, edition_id, region_name, soil_zone, zone_label,
                            forecast_range, impact, source_label, source_url, captured_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            snap_date, edition_id, reg.get("name"), reg.get("zone"), reg.get("zoneLabel"),
                            reg.get("range"), reg.get("impact"), reg.get("sourceLabel"), reg.get("sourceUrl"), captured_at,
                        ),
                    )

        # Inputs, Fertilizers & Crop Budgets
        ib = edition.get("inputBaselines") or {}
        for f in ib.get("fertilizers") or []:
            if isinstance(f, dict) and f.get("nutrient"):
                as_of_date = normalize_date_label(f.get("asOf"), snap_date)
                conn.execute(
                    """
                    INSERT OR REPLACE INTO fertilizer_baselines (
                        as_of_date, as_of_label, nutrient, usd_short_ton, est_cad_tonne, yoy,
                        tone, expectation, source_tier, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        as_of_date, f.get("asOf"), f.get("nutrient"), f.get("usdShortTon"), f.get("estCadTonne"),
                        f.get("yoy"), f.get("tone"), f.get("expectation"), f.get("sourceTier"),
                        f.get("sourceLabel"), f.get("sourceUrl"), captured_at,
                    ),
                )

        for pa in ib.get("perAcreBaselines") or []:
            if isinstance(pa, dict) and pa.get("label"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO per_acre_input_baselines (
                        snapshot_date, label, value, note, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (snap_date, pa.get("label"), pa.get("value"), pa.get("note"), pa.get("sourceLabel"), pa.get("sourceUrl"), captured_at),
                )

        cb = edition.get("cropBudgets") or {}
        urea_t = cb.get("ureaCadTonne")
        map_t = cb.get("mapCadTonne")
        for c in cb.get("crops") or []:
            if not isinstance(c, dict) or not c.get("id"):
                continue
            zones = c.get("zones") or {}
            for zk, zv in zones.items():
                if not isinstance(zv, dict):
                    continue
                conn.execute(
                    """
                    INSERT OR REPLACE INTO crop_budgets (
                        snapshot_date, crop_id, crop_name, unit, current_bid, scic_base, soil_zone,
                        target_yield, seed_cost, fert_cost, chem_cost, other_var_cost, fixed_cost,
                        urea_cad_tonne, map_cad_tonne, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, c.get("id"), c.get("name"), c.get("unit"), c.get("currentBid"), c.get("scicBase"),
                        zk, zv.get("yield"), zv.get("seed"), zv.get("fert"), zv.get("chem"),
                        zv.get("otherVar"), zv.get("fixed"), urea_t, map_t, captured_at,
                    ),
                )

        inp = edition.get("inputs") or {}
        for p in inp.get("promos") or []:
            if isinstance(p, dict) and p.get("program"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO input_promos (
                        snapshot_date, program, window, offer, tip, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (snap_date, p.get("program"), p.get("window"), p.get("offer"), p.get("tip"), p.get("sourceLabel"), p.get("sourceUrl"), captured_at),
                )
        for pc in inp.get("pulseCards") or []:
            if isinstance(pc, dict) and pc.get("title"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO input_pulse_cards (
                        snapshot_date, title, badge, tone, body, advice, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (snap_date, pc.get("title"), pc.get("badge"), pc.get("tone"), pc.get("body"), pc.get("advice"), pc.get("sourceLabel"), pc.get("sourceUrl"), captured_at),
                )

        # Equipment, Dealerships & Auctions
        eq = edition.get("equipment") or {}
        for er in eq.get("rows") or []:
            if isinstance(er, dict) and er.get("id"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO equipment_prices (
                        snapshot_date, equip_id, name, category, models, low_cad, low_note,
                        avg_cad, high_cad, high_note, trend, tone, advice, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, er.get("id"), er.get("name"), er.get("category"), er.get("models"),
                        er.get("low"), er.get("lowNote"), er.get("avg"), er.get("high"), er.get("highNote"),
                        er.get("trend"), er.get("tone"), er.get("advice"), er.get("sourceLabel"), er.get("sourceUrl"), captured_at,
                    ),
                )
        for edealer in eq.get("dealerships") or []:
            if isinstance(edealer, dict) and edealer.get("name"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO equipment_dealerships (
                        snapshot_date, name, brand_group, brands, locations, combines_range, combines_note,
                        tractors_range, tractors_note, other_note, website_url, listings_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, edealer.get("name"), edealer.get("brandGroup"), edealer.get("brands"),
                        edealer.get("locations"), edealer.get("combinesRange"), edealer.get("combinesNote"),
                        edealer.get("tractorsRange"), edealer.get("tractorsNote"), edealer.get("otherNote"),
                        edealer.get("websiteUrl"), edealer.get("listingsUrl"), captured_at,
                    ),
                )
        for ea in eq.get("auctions") or []:
            if isinstance(ea, dict) and ea.get("text"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO equipment_auctions (
                        snapshot_date, auction_text, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?)
                    """,
                    (snap_date, ea.get("text"), ea.get("sourceLabel"), ea.get("sourceUrl"), captured_at),
                )

        # Rental Rates
        rr = edition.get("rentalRates") or {}
        crown_g = rr.get("crownGrazing")
        for rz in rr.get("zones") or []:
            if isinstance(rz, dict) and rz.get("zone"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO land_rental_zones (
                        snapshot_date, soil_zone, zone_label, regions, rent_low, rent_avg, rent_high,
                        fcc_model_rent, land_value, grazing, equip_fieldwork_low, equip_fieldwork_avg,
                        equip_fieldwork_high, equip_note, crown_grazing, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, rz.get("zone"), rz.get("zoneLabel"), rz.get("regions"),
                        rz.get("rentLow"), rz.get("rentAvg"), rz.get("rentHigh"), rz.get("fccModelRent"),
                        rz.get("landValue"), rz.get("grazing"), rz.get("equipFieldworkLow"),
                        rz.get("equipFieldworkAvg"), rz.get("equipFieldworkHigh"), rz.get("equipNote"),
                        crown_g, rz.get("sourceLabel"), rz.get("sourceUrl"), captured_at,
                    ),
                )
        for mr in rr.get("machineryRentals") or []:
            if isinstance(mr, dict) and mr.get("operation"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO machinery_rentals (
                        snapshot_date, operation, brown_low, dark_brown_mid, black_high,
                        hourly, note, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, mr.get("operation"), mr.get("brownLow"), mr.get("darkBrownMid"),
                        mr.get("blackHigh"), mr.get("hourly"), mr.get("note"),
                        mr.get("sourceLabel"), mr.get("sourceUrl"), captured_at,
                    ),
                )

        # Top Five, Weekly Calls, Checklists
        for t in edition.get("topFive") or []:
            if isinstance(t, dict) and t.get("num"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO top_five (
                        edition_id, num, tag, title, summary, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (edition_id, str(t.get("num")), t.get("tag"), t.get("title"), t.get("summary"), t.get("sourceLabel"), t.get("sourceUrl"), captured_at),
                )

        for wc in edition.get("weeklyCalls") or []:
            if isinstance(wc, dict) and wc.get("topic"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO weekly_calls (
                        snapshot_date, topic, focus, action, tone, trigger_text, why, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, wc.get("topic"), wc.get("focus"), wc.get("action"), wc.get("tone"),
                        wc.get("trigger"), wc.get("why"), wc.get("sourceLabel"), wc.get("sourceUrl"), captured_at,
                    ),
                )

        for ch in edition.get("checklist") or []:
            if isinstance(ch, dict) and ch.get("id"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO checklists (
                        edition_id, task_id, day, category, title, detail, action_label, action_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        edition_id, ch.get("id"), ch.get("day"), ch.get("category"),
                        ch.get("title"), ch.get("detail"), ch.get("actionLabel"), ch.get("actionUrl"), captured_at,
                    ),
                )

        # Deadlines, Grants, Policy Alerts, Global News, Events, Main Websites
        for dl in edition.get("deadlines") or []:
            if isinstance(dl, dict) and dl.get("program"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO deadlines (
                        snapshot_date, deadline_date, label, program, action, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, str(dl.get("date") or ""), str(dl.get("label") or ""),
                        dl.get("program"), dl.get("action"), dl.get("sourceLabel"), dl.get("sourceUrl"), captured_at,
                    ),
                )

        for gr in edition.get("grants") or []:
            if isinstance(gr, dict) and gr.get("program"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO grants (
                        snapshot_date, program, status, tone, benefit, rules, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (snap_date, gr.get("program"), gr.get("status"), gr.get("tone"), gr.get("benefit"), gr.get("rules"), gr.get("sourceLabel"), gr.get("sourceUrl"), captured_at),
                )

        for pa in edition.get("policyAlerts") or []:
            if isinstance(pa, dict) and pa.get("title"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO policy_alerts (
                        snapshot_date, title, body, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (snap_date, pa.get("title"), pa.get("body"), pa.get("sourceLabel"), pa.get("sourceUrl"), captured_at),
                )

        for gn in edition.get("globalNews") or []:
            if isinstance(gn, dict) and gn.get("title"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO global_news (
                        snapshot_date, title, body, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (snap_date, gn.get("title"), gn.get("body"), gn.get("sourceLabel"), gn.get("sourceUrl"), captured_at),
                )

        for ev in edition.get("events") or []:
            if isinstance(ev, dict) and ev.get("name"):
                conn.execute(
                    """
                    INSERT OR REPLACE INTO events (
                        snapshot_date, event_date, name, location, category, cost, note, source_label, source_url, captured_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        snap_date, str(ev.get("date") or ""), ev.get("name"), ev.get("location"),
                        ev.get("category"), ev.get("cost"), ev.get("note"),
                        ev.get("sourceLabel"), ev.get("sourceUrl"), captured_at,
                    ),
                )

        for cat in edition.get("mainWebsites") or []:
            if not isinstance(cat, dict):
                continue
            cname = str(cat.get("category") or "")
            badge = cat.get("badge")
            for lnk in cat.get("links") or []:
                if isinstance(lnk, dict) and lnk.get("url"):
                    conn.execute(
                        """
                        INSERT OR REPLACE INTO main_websites (
                            snapshot_date, category, badge, link_name, link_desc, link_url, captured_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (snap_date, cname, badge, lnk.get("name"), lnk.get("desc"), lnk.get("url"), captured_at),
                    )

    return {"snapshotId": snapshot_id, "snapshotDate": snap_date, "editionId": edition_id, "contentHash": content_hash}


def _rows_to_dicts(cursor: sqlite3.Cursor) -> list[dict]:
    return [dict(r) for r in cursor.fetchall()]


def export_history(conn: sqlite3.Connection, history_dir: Path = DEFAULT_HISTORY_DIR) -> dict:
    history_dir.mkdir(parents=True, exist_ok=True)
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    counts = {}
    for tbl in ALL_TABLES:
        counts[tbl] = conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]

    snap_dates = [
        r[0] for r in conn.execute("SELECT DISTINCT snapshot_date FROM snapshots ORDER BY snapshot_date ASC").fetchall()
    ]
    summary = {
        "generatedAtUtc": generated_at,
        "databaseFile": "data/bale_twine.db",
        "tableCount": len(ALL_TABLES),
        "totalRows": sum(counts.values()),
        "snapshotDates": snap_dates,
        "minSnapshotDate": snap_dates[0] if snap_dates else None,
        "maxSnapshotDate": snap_dates[-1] if snap_dates else None,
        "tables": counts,
    }

    markets_history = {
        "generatedAtUtc": generated_at,
        "iceFutures": _rows_to_dicts(
            conn.execute(
                "SELECT as_of_date, as_of_label, contract, cad_tonne, cad_bu, change_pct, volume, source_tier, source_url "
                "FROM ice_canola_futures ORDER BY as_of_date ASC, id ASC"
            )
        ),
        "pdqRegional": _rows_to_dicts(
            conn.execute(
                "SELECT as_of_date, quadrant, quadrant_label, canola_tonne, canola_bu, cwrs_tonne, cwrs_bu, "
                "cwad_tonne, cwad_bu, cpsr_tonne, cpsr_bu, peas_tonne, peas_bu, "
                "curve_spot, curve_jan, curve_mar, curve_may, curve_jul, curve_sep, source_tier, source_url "
                "FROM pdq_regional_prices ORDER BY as_of_date ASC, quadrant ASC"
            )
        ),
        "fxRates": _rows_to_dicts(
            conn.execute(
                "SELECT obs_date, series_id, label, value, cad_usd, source_url "
                "FROM fx_rates ORDER BY obs_date ASC, series_id ASC"
            )
        ),
        "cropCashBids": _rows_to_dicts(
            conn.execute(
                "SELECT as_of_date, as_of_label, crop, bid, signal, official_ref, source_tier, source_label, source_url "
                "FROM crop_cash_bids ORDER BY as_of_date ASC, crop ASC"
            )
        ),
        "livestockBenchmarks": _rows_to_dicts(
            conn.execute(
                "SELECT as_of_date, as_of_label, label, value, source_tier, source_label, source_url "
                "FROM livestock_benchmarks ORDER BY as_of_date ASC, id ASC"
            )
        ),
        "fertilizerBaselines": _rows_to_dicts(
            conn.execute(
                "SELECT as_of_date, as_of_label, nutrient, usd_short_ton, est_cad_tonne, yoy, source_tier, source_url "
                "FROM fertilizer_baselines ORDER BY as_of_date ASC, id ASC"
            )
        ),
    }

    weather_history = {
        "generatedAtUtc": generated_at,
        "alerts": _rows_to_dicts(
            conn.execute(
                "SELECT snapshot_date, edition_id, alert_title, alert_body, farm_actions_json, "
                "enso_title, moisture_title, alert_url, forecast_url "
                "FROM weather_alerts ORDER BY snapshot_date ASC"
            )
        ),
        "regional": _rows_to_dicts(
            conn.execute(
                "SELECT snapshot_date, edition_id, region_name, soil_zone, zone_label, forecast_range, impact, source_label, source_url "
                "FROM weather_regional ORDER BY snapshot_date ASC, soil_zone ASC, region_name ASC"
            )
        ),
    }

    (history_dir / "db_summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (history_dir / "markets_history.json").write_text(
        json.dumps(markets_history, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (history_dir / "weather_history.json").write_text(
        json.dumps(weather_history, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    return summary


def export_csv(conn: sqlite3.Connection, out_dir: Path, table: str | None = None) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    targets = [table] if table else ALL_TABLES
    written: list[Path] = []
    for tbl in targets:
        if tbl not in ALL_TABLES:
            raise ValueError(f"Unknown table '{tbl}'.")
        cur = conn.execute(f"SELECT * FROM {tbl}")
        cols = [d[0] for d in cur.description]
        dest = out_dir / f"{tbl}.csv"
        with dest.open("w", encoding="utf-8", newline="") as fh:
            writer = csv.writer(fh)
            writer.writerow(cols)
            for row in cur.fetchall():
                writer.writerow(list(row))
        written.append(dest)
    return written


def sync_editions_to_db(
    edition: dict,
    snapshot_date: str | None = None,
    trigger_source: str = "publish_edition",
    gate_passed: bool = True,
    with_live_boc: bool = False,
    db_path: Path = DEFAULT_DB,
    history_dir: Path = DEFAULT_HISTORY_DIR,
) -> dict:
    with connect_db(db_path) as conn:
        init_db(conn)
        info = ingest_edition(
            conn,
            edition,
            snapshot_date=snapshot_date,
            trigger_source=trigger_source,
            gate_passed=gate_passed,
        )
        if with_live_boc:
            info["bocObservationsIngested"] = ingest_boc_observations(conn, fetch_boc_valet())
        summary = export_history(conn, history_dir)
        info["totalRows"] = summary["totalRows"]
        info["tableCount"] = summary["tableCount"]
        return info


def _load_edition_from_file(src: Path) -> dict:
    data = json.loads(src.read_text(encoding="utf-8"))
    if isinstance(data, list) and data:
        return data[0]
    if isinstance(data, dict):
        return data
    raise ValueError(f"Invalid edition JSON format in {src}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Manage Baler Twine historical SQLite database and exports.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB, help="SQLite DB path.")
    parser.add_argument("--init", action="store_true", help="Initialize database schema.")
    parser.add_argument("--ingest", action="store_true", help="Ingest latest edition from --source into DB.")
    parser.add_argument("--source", type=Path, default=DEFAULT_EDITIONS, help="Edition JSON source path.")
    parser.add_argument("--snapshot-date", type=str, default=None, help="Snapshot YYYY-MM-DD (defaults to today UTC).")
    parser.add_argument("--trigger-source", type=str, default="manual", help="Trigger source tag.")
    parser.add_argument("--with-live-boc", action="store_true", help="Also pull and store live BoC Valet series.")
    parser.add_argument(
        "--backfill-git",
        action="append",
        default=[],
        metavar="REF:YYYY-MM-DD",
        help="Backfill historical edition at git REF under YYYY-MM-DD snapshot_date.",
    )
    parser.add_argument("--export-history", action="store_true", help="Export static JSON history files.")
    parser.add_argument("--history-dir", type=Path, default=DEFAULT_HISTORY_DIR, help="History JSON output directory.")
    parser.add_argument("--export-csv", type=Path, default=None, help="Export DB table(s) to CSV directory.")
    parser.add_argument("--table", type=str, default=None, help="Optional single table name for --export-csv.")
    parser.add_argument("--stats", action="store_true", help="Print table row counts and date coverage.")
    parser.add_argument("--query", type=str, default=None, help="Execute a read-only SQL query and print JSON.")
    args = parser.parse_args()

    with connect_db(args.db) as conn:
        if args.init:
            init_db(conn)
            print(f"Initialized SQLite schema ({len(ALL_TABLES)} tables) at {args.db}")

        for spec in args.backfill_git:
            if ":" not in spec:
                print(f"ERROR: --backfill-git must be REF:YYYY-MM-DD (got '{spec}')", file=sys.stderr)
                return 1
            ref, b_date = spec.split(":", 1)
            proc = subprocess.run(
                ["git", "-C", str(SITE_DIR), "show", f"{ref}:data/editions.json"],
                check=True,
                capture_output=True,
                text=True,
            )
            payload = json.loads(proc.stdout)
            ed = payload[0] if isinstance(payload, list) else payload
            res = ingest_edition(conn, ed, snapshot_date=b_date, trigger_source=f"git-backfill:{ref}")
            print(f"Backfilled {ref} -> snapshot {res['snapshotId']}")

        if args.ingest:
            ed = _load_edition_from_file(args.source)
            res = ingest_edition(
                conn,
                ed,
                snapshot_date=args.snapshot_date,
                trigger_source=args.trigger_source,
            )
            print(f"Ingested {args.source} -> snapshot {res['snapshotId']}")

        if args.with_live_boc:
            boc_cnt = ingest_boc_observations(conn, fetch_boc_valet())
            print(f"Ingested {boc_cnt} live Bank of Canada Valet series observation(s)")

        if args.export_history:
            summary = export_history(conn, args.history_dir)
            print(
                f"Exported history feeds to {args.history_dir} "
                f"({summary['totalRows']} total DB rows across {summary['tableCount']} tables)"
            )
            try:
                sys.path.insert(0, str(SITE_DIR / "scripts"))
                from db_migrations import apply_migrations, seed_verified_reference_data
                from build_rag_index import build_rag_index

                apply_migrations()
                seed_verified_reference_data()
                statcan_json = args.history_dir / "statcan_5yr_prices.json"
                if args.trigger_source == "weekly-edition" or not statcan_json.is_file():
                    try:
                        import subprocess
                        sc_script = SITE_DIR / "scripts" / "fetch_statcan_history.py"
                        if sc_script.is_file():
                            sc_res = subprocess.run([sys.executable, str(sc_script)], cwd=str(SITE_DIR), capture_output=True, text=True, timeout=60)
                            if sc_res.returncode == 0:
                                print("Refreshed official StatCan 32-10-0077-01 5+ yr SK database & 6-mo SD forecasts")
                            else:
                                print(f"WARNING: StatCan 5-yr refresh preserved prior snapshot: {sc_res.stderr.strip()[:160]}", file=sys.stderr)
                    except Exception as sc_exc:
                        print(f"WARNING: StatCan 5-yr refresh preserved prior snapshot: {sc_exc}", file=sys.stderr)
                idx = build_rag_index()
                print(f"Refreshed BALER AI RAG index: {idx['documentCount']} verified chunks")
            except Exception as exc:
                print(f"WARNING: BALER AI RAG refresh skipped: {exc}", file=sys.stderr)

        if args.export_csv:
            written = export_csv(conn, args.export_csv, table=args.table)
            print(f"Exported {len(written)} CSV file(s) to {args.export_csv}")

        if args.query:
            sql_clean = args.query.strip()
            if not re.match(r"^(SELECT|PRAGMA|WITH)\b", sql_clean, re.IGNORECASE):
                print("ERROR: --query only allows read-only SELECT, WITH, or PRAGMA statements.", file=sys.stderr)
                return 1
            conn.execute("PRAGMA query_only = ON;")
            try:
                rows = [dict(r) for r in conn.execute(sql_clean).fetchall()]
            finally:
                conn.execute("PRAGMA query_only = OFF;")
            print(json.dumps(rows, indent=2, ensure_ascii=False))

        if args.stats:
            init_db(conn)
            counts = {tbl: conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0] for tbl in ALL_TABLES}
            snap_dates = [
                r[0] for r in conn.execute("SELECT DISTINCT snapshot_date FROM snapshots ORDER BY snapshot_date ASC").fetchall()
            ]
            print(
                json.dumps(
                    {
                        "dbPath": str(args.db),
                        "sizeBytes": args.db.stat().st_size if args.db.exists() else 0,
                        "snapshotDates": snap_dates,
                        "totalRows": sum(counts.values()),
                        "tables": counts,
                    },
                    indent=2,
                    ensure_ascii=False,
                )
            )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
