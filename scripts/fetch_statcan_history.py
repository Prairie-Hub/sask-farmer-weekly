#!/usr/bin/env python3
# © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
"""Fetch 5+ years (2020–present) of official Saskatchewan monthly farm-gate prices from
Statistics Canada Table 32-10-0077-01, persist into SQLite data/bale_twine.db,
and compute deterministic 6-month seasonal forecasts with ±1 SD and ±2 SD bands.
"""

from __future__ import annotations

import csv
from datetime import datetime, timezone
import io
import json
import math
from pathlib import Path
import sqlite3
import statistics
import urllib.request
import zipfile

SITE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = SITE_DIR / "data" / "bale_twine.db"
OUT_JSON = SITE_DIR / "data" / "history" / "statcan_5yr_prices.json"
STATCAN_ZIP_URL = "https://www150.statcan.gc.ca/n1/tbl/csv/32100077-eng.zip"
STATCAN_SOURCE_URL = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3210007701"
START_MONTH = "2020-01"

# Official StatCan 32-10-0077-01 Saskatchewan series -> BALER AI commodity keys & CGC conversion factors
COMMODITY_MAP = {
    "Canola (including rapeseed) [113111]": {
        "id": "canola",
        "name": "Canola",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 44.09245,  # 50 lb/bu
    },
    "Wheat (except durum wheat), milling": {
        "id": "cwrs_wheat",
        "name": "CWRS Spring Wheat",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 36.7437,   # 60 lb/bu
    },
    "Durum wheat [112111211]": {
        "id": "durum",
        "name": "CWAD Durum",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 36.7437,   # 60 lb/bu
    },
    "Barley for animal feed [115114111]": {
        "id": "barley",
        "name": "Feed Barley",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 45.9296,   # 48 lb/bu
    },
    "Oats [115113111]": {
        "id": "oats",
        "name": "Milling Oats",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 64.8420,   # 34 lb/bu
    },
    "Dry peas [114314]": {
        "id": "peas",
        "name": "Yellow / Dry Peas",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 36.7437,   # 60 lb/bu
    },
    "Lentils [114312]": {
        "id": "lentils",
        "name": "Lentils",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/lb",
        "buPerTonne": 2204.62262,  # divide CAD/t by 2204.62 -> CAD/lb
    },
    "Flaxseed [115122111]": {
        "id": "flax",
        "name": "Flaxseed",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 39.3683,   # 56 lb/bu
    },
    "Steers for feeding [111111121]": {
        "id": "feeder_steers",
        "name": "Feeder Steers",
        "nativeUnit": "CAD/cwt",
        "farmerUnit": "CAD/cwt",
        "buPerTonne": 1.0,
    },
    "Calves for feeding [11111122]": {
        "id": "feeder_calves",
        "name": "Feeder Calves",
        "nativeUnit": "CAD/cwt",
        "farmerUnit": "CAD/cwt",
        "buPerTonne": 1.0,
    },
    "Steers for slaughter [111111113]": {
        "id": "fed_steers",
        "name": "Fed Slaughter Steers",
        "nativeUnit": "CAD/cwt",
        "farmerUnit": "CAD/cwt",
        "buPerTonne": 1.0,
    },
}


def _next_ym(ym: str, steps: int) -> str:
    y, m = map(int, ym.split("-"))
    total = (y * 12 + (m - 1)) + steps
    return f"{total // 12:04d}-{(total % 12) + 1:02d}"


def _convert_farmer(val: float, factor: float) -> float:
    if factor <= 0:
        return round(val, 2)
    out = val / factor
    return round(out, 4 if factor > 500 else 2)


def compute_stats_and_sd_forecast(points: list[dict], factor: float, horizon_months: int = 6) -> tuple[dict, list[dict]]:
    """Compute exact 5-year statistics and a 6-month seasonal + damped mean-reversion forecast with ±1 SD / ±2 SD."""
    pts = sorted(points, key=lambda x: x["date"])
    # Last 60 months (exact 5-year window) for 5-year summary stats
    win5 = pts[-60:] if len(pts) >= 60 else pts
    vals5 = [p["value"] for p in win5]
    mean5 = statistics.mean(vals5)
    sd5 = statistics.stdev(vals5) if len(vals5) > 1 else 0.0
    min5 = min(vals5)
    max5 = max(vals5)
    latest = pts[-1]
    latest_val = latest["value"]
    pct_rank = round(sum(1 for v in vals5 if v <= latest_val) / len(vals5) * 100.0, 1)

    # Monthly log returns over the 5-year window for empirical volatility sigma_m
    log_rets = []
    for i in range(1, len(win5)):
        p0, p1 = win5[i - 1]["value"], win5[i]["value"]
        if p0 > 0 and p1 > 0:
            log_rets.append(math.log(p1 / p0))
    sigma_m = statistics.stdev(log_rets) if len(log_rets) > 1 else 0.04
    mu_m = statistics.mean(log_rets) if log_rets else 0.0
    ann_vol_pct = round(sigma_m * math.sqrt(12.0) * 100.0, 1)

    # Empirical Saskatchewan monthly seasonal multipliers (ratio of calendar-month average to overall mean)
    by_month: dict[int, list[float]] = {m: [] for m in range(1, 13)}
    for p in win5:
        m = int(p["date"].split("-")[1])
        by_month[m].append(p["value"])
    seasonal_idx: dict[int, float] = {}
    for m in range(1, 13):
        raw_ratio = (statistics.mean(by_month[m]) / mean5) if (by_month[m] and mean5 > 0) else 1.0
        # Shrink 50% toward 1.0 to avoid overfitting small-sample seasonal spikes
        seasonal_idx[m] = 0.5 * raw_ratio + 0.5 * 1.0

    # Forecast h = 1..6 months: seasonal progression + gentle mean-reversion (theta=0.06/mo)
    # Forecast SD scales with sqrt(h): SD_h = forecast_h * sigma_m * sqrt(h)
    latest_m = int(latest["date"].split("-")[1])
    base_deseasonalized = latest_val / max(0.5, seasonal_idx[latest_m])
    theta = 0.06
    forecast_rows: list[dict] = []
    cur_level = base_deseasonalized
    for h in range(1, horizon_months + 1):
        f_date = _next_ym(latest["date"], h)
        f_m = int(f_date.split("-")[1])
        cur_level = cur_level + theta * (mean5 - cur_level)
        point = max(0.01, cur_level * seasonal_idx[f_m])
        sd_h = point * sigma_m * math.sqrt(h)
        low1 = max(0.01, point - sd_h)
        high1 = point + sd_h
        low2 = max(0.01, point - 2.0 * sd_h)
        high2 = point + 2.0 * sd_h
        forecast_rows.append(
            {
                "horizonMonths": h,
                "date": f_date,
                "forecast": round(point, 2),
                "sd": round(sd_h, 2),
                "low1Sd": round(low1, 2),
                "high1Sd": round(high1, 2),
                "low2Sd": round(low2, 2),
                "high2Sd": round(high2, 2),
                "forecastFarmer": _convert_farmer(point, factor),
                "sdFarmer": _convert_farmer(sd_h, factor),
                "low1SdFarmer": _convert_farmer(low1, factor),
                "high1SdFarmer": _convert_farmer(high1, factor),
                "low2SdFarmer": _convert_farmer(low2, factor),
                "high2SdFarmer": _convert_farmer(high2, factor),
            }
        )

    stats = {
        "observationCount": len(pts),
        "window5YrCount": len(win5),
        "firstDate": pts[0]["date"],
        "latestDate": latest["date"],
        "latestValue": round(latest_val, 2),
        "latestFarmerValue": _convert_farmer(latest_val, factor),
        "mean5Yr": round(mean5, 2),
        "sd5Yr": round(sd5, 2),
        "min5Yr": round(min5, 2),
        "max5Yr": round(max5, 2),
        "mean5YrFarmer": _convert_farmer(mean5, factor),
        "sd5YrFarmer": _convert_farmer(sd5, factor),
        "min5YrFarmer": _convert_farmer(min5, factor),
        "max5YrFarmer": _convert_farmer(max5, factor),
        "percentile5Yr": pct_rank,
        "monthlyVolatilityPct": round(sigma_m * 100.0, 2),
        "annualizedVolatilityPct": ann_vol_pct,
        "monthlyDriftPct": round(mu_m * 100.0, 2),
        "cvPct": round((sd5 / mean5 * 100.0) if mean5 > 0 else 0.0, 1),
    }
    return stats, forecast_rows


def persist_to_sqlite(series_dict: dict, fetched_at: str) -> int:
    """Persist official StatCan 5+ year monthly Saskatchewan prices into SQLite data/bale_twine.db."""
    if not DB_PATH.is_file():
        return 0
    conn = sqlite3.connect(str(DB_PATH))
    inserted = 0
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS statcan_historical_prices (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              commodity_id TEXT NOT NULL,
              commodity_name TEXT NOT NULL,
              ref_month TEXT NOT NULL,
              region TEXT NOT NULL DEFAULT 'Saskatchewan',
              price_native REAL NOT NULL,
              native_unit TEXT NOT NULL,
              price_farmer REAL NOT NULL,
              farmer_unit TEXT NOT NULL,
              source_name TEXT NOT NULL,
              source_url TEXT NOT NULL,
              retrieved_at TEXT NOT NULL,
              UNIQUE(commodity_id, ref_month, region)
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_statcan_hist_comm_date ON statcan_historical_prices(commodity_id, ref_month)"
        )
        for cid, entry in series_dict.items():
            for pt in entry["history"]:
                conn.execute(
                    """
                    INSERT INTO statcan_historical_prices
                      (commodity_id, commodity_name, ref_month, region, price_native, native_unit,
                       price_farmer, farmer_unit, source_name, source_url, retrieved_at)
                    VALUES (?, ?, ?, 'Saskatchewan', ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(commodity_id, ref_month, region) DO UPDATE SET
                      price_native = excluded.price_native,
                      price_farmer = excluded.price_farmer,
                      retrieved_at = excluded.retrieved_at
                    """,
                    (
                        cid,
                        entry["name"],
                        pt["date"],
                        pt["value"],
                        entry["nativeUnit"],
                        pt["farmerValue"],
                        entry["farmerUnit"],
                        "Statistics Canada Table 32-10-0077-01",
                        STATCAN_SOURCE_URL,
                        fetched_at,
                    ),
                )
                inserted += 1

        # Also log refresh into data_refresh_logs if present
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "data_refresh_logs" in tables:
            conn.execute(
                """
                INSERT INTO data_refresh_logs (source_id, run_at, status, records_updated, error_message)
                VALUES (?, ?, 'ok', ?, ?)
                """,
                (
                    "statcan_32_10_0077_01",
                    fetched_at,
                    inserted,
                    None,
                ),
            )
        conn.commit()
    finally:
        conn.close()
    return inserted


def main() -> int:
    fetched_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    req = urllib.request.Request(STATCAN_ZIP_URL, headers={"User-Agent": "BalerAI-DataIngestion/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        zip_bytes = resp.read()

    raw_by_id: dict[str, list[dict]] = {}
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        csv_name = [n for n in zf.namelist() if n.endswith(".csv") and "MetaData" not in n][0]
        with zf.open(csv_name) as f:
            reader = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))
            for row in reader:
                if row.get("GEO") != "Saskatchewan":
                    continue
                prod = row.get("Farm products", "")
                meta = COMMODITY_MAP.get(prod)
                if not meta:
                    continue
                ref_date = row.get("REF_DATE", "")
                val_str = (row.get("VALUE") or "").strip()
                if not ref_date or ref_date < START_MONTH or not val_str:
                    continue
                try:
                    val = float(val_str)
                except ValueError:
                    continue
                raw_by_id.setdefault(meta["id"], []).append(
                    {
                        "date": ref_date,
                        "value": round(val, 2),
                        "farmerValue": _convert_farmer(val, meta["buPerTonne"]),
                    }
                )

    series_out: dict[str, dict] = {}
    for statcan_label, meta in COMMODITY_MAP.items():
        cid = meta["id"]
        pts = sorted(raw_by_id.get(cid, []), key=lambda x: x["date"])
        if not pts:
            continue
        stats, forecast = compute_stats_and_sd_forecast(pts, meta["buPerTonne"], horizon_months=6)
        series_out[cid] = {
            "id": cid,
            "name": meta["name"],
            "statcanProduct": statcan_label,
            "region": "Saskatchewan",
            "nativeUnit": meta["nativeUnit"],
            "farmerUnit": meta["farmerUnit"],
            "buPerTonne": meta["buPerTonne"],
            "stats": stats,
            "forecast6m": forecast,
            "history": pts,
        }

    db_rows = persist_to_sqlite(series_out, fetched_at)

    payload = {
        "schemaVersion": "1.0",
        "sourceName": "Statistics Canada — Table 32-10-0077-01 (Farm product prices, crops and livestock, monthly)",
        "sourceUrl": STATCAN_SOURCE_URL,
        "region": "Saskatchewan, Canada",
        "license": "Statistics Canada Open Licence",
        "retrievedAt": fetched_at,
        "forecastMethodology": (
            "6-month deterministic seasonal + damped mean-reversion forecast anchored to the latest official "
            "Statistics Canada monthly price, using empirical 5-year Saskatchewan monthly seasonality and historical "
            "monthly log-return standard deviation (SD_h = Forecast_h * sigma_m * sqrt(h)). "
            "±1 SD (~68% band) and ±2 SD (~95% band) reflect historical price dispersion, NOT guaranteed future bids."
        ),
        "commodityCount": len(series_out),
        "commodities": series_out,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(
        f"STATCAN 5+ YR HISTORY READY: {len(series_out)} SK commodities, {db_rows} SQLite rows -> {OUT_JSON} ({OUT_JSON.stat().st_size:,} bytes)"
    )
    for cid, entry in series_out.items():
        st = entry["stats"]
        f6 = entry["forecast6m"][-1]
        print(
            f"  - {entry['name']:20s}: {st['observationCount']} mos ({st['firstDate']}..{st['latestDate']}) | "
            f"Latest={st['latestValue']} {entry['nativeUnit']} ({st['latestFarmerValue']} {entry['farmerUnit']}) | "
            f"5Y Mean±SD={st['mean5Yr']}±{st['sd5Yr']} | +6m Forecast={f6['forecast']}±{f6['sd']} (95%: {f6['low2Sd']}–{f6['high2Sd']})"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
