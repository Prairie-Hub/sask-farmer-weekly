#!/usr/bin/env python3
# © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
"""Fetch official Statistics Canada Saskatchewan Farm Input Price Index (FIPI)
from Table 18-10-0258-01 (Base 2012=100), compute YoY / 2-yr / 5-yr stats,
export data/history/statcan_fipi_sk.json, and refresh data/sk_input_benchmarks.json.
"""

from __future__ import annotations

import csv
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import statistics
import urllib.request
import zipfile

SITE_DIR = Path(__file__).resolve().parent.parent
EDITIONS_PATH = SITE_DIR / "data" / "editions.json"
OUT_FIPI_JSON = SITE_DIR / "data" / "history" / "statcan_fipi_sk.json"
BENCHMARKS_JSON = SITE_DIR / "data" / "sk_input_benchmarks.json"

STATCAN_FIPI_ZIP_URL = "https://www150.statcan.gc.ca/n1/tbl/csv/18100258-eng.zip"
STATCAN_FIPI_SOURCE_URL = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810025801"
START_PERIOD = "2006-01"

# Official StatCan 18-10-0258-01 "Price index" series labels for Saskatchewan
SERIES_MAP = {
    "Farm input total": {"id": "total", "label": "Farm Input Total", "short": "Total Inputs"},
    "Crop production": {"id": "crop_production", "label": "Crop Production Inputs", "short": "Crop Production"},
    "Fertilizer": {"id": "fertilizer", "label": "Fertilizer (Total)", "short": "Fertilizer"},
    "Nitrogen fertilizers": {"id": "nitrogen", "label": "Nitrogen Fertilizers", "short": "Nitrogen Fert."},
    "Machinery fuel": {"id": "machinery_fuel", "label": "Machinery Fuel", "short": "Machinery Fuel"},
    "Commercial seed and plant": {"id": "seed", "label": "Commercial Seed & Plant", "short": "Seed & Plant"},
    "Machine repairs": {"id": "machine_repairs", "label": "Machine Repairs", "short": "Machine Repairs"},
    "Machinery and motor vehicles": {"id": "machinery", "label": "Machinery & Motor Vehicles", "short": "Machinery"},
    "Production insurance": {"id": "insurance", "label": "Production Insurance", "short": "Crop Insurance"},
}


def _yoy_pct(points: list[dict], idx: int, lag: int = 4) -> float | None:
    if idx < lag:
        return None
    cur = points[idx]["value"]
    prev = points[idx - lag]["value"]
    if prev <= 0:
        return None
    return round((cur - prev) / prev * 100.0, 1)


def fetch_fipi_sk() -> dict:
    req = urllib.request.Request(
        STATCAN_FIPI_ZIP_URL,
        headers={"User-Agent": "BALER-AI-SK-Inputs/2.0 (+https://balertwine.ca/)"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw_zip = resp.read()

    raw_series: dict[str, list[dict]] = {}
    with zipfile.ZipFile(io.BytesIO(raw_zip)) as zf:
        csv_names = [n for n in zf.namelist() if n.endswith(".csv") and "MetaData" not in n]
        if not csv_names:
            raise RuntimeError("No data CSV found inside StatCan 18100258-eng.zip")
        with zf.open(csv_names[0]) as fh:
            reader = csv.DictReader(io.TextIOWrapper(fh, encoding="utf-8-sig"))
            fields = set(reader.fieldnames or [])
            # Note: Table 18-10-0258-01 uses "Price index" (NOT "Farm input")
            idx_col = "Price index" if "Price index" in fields else "Farm input"
            if idx_col not in fields:
                raise RuntimeError(f"Unexpected StatCan FIPI CSV columns: {sorted(fields)}")

            for row in reader:
                if row.get("GEO") != "Saskatchewan":
                    continue
                ref = (row.get("REF_DATE") or "").strip()
                if ref < START_PERIOD:
                    continue
                label = (row.get(idx_col) or "").strip()
                if label not in SERIES_MAP:
                    continue
                val_str = (row.get("VALUE") or "").strip()
                if not val_str:
                    continue
                try:
                    val = float(val_str)
                except ValueError:
                    continue
                raw_series.setdefault(label, []).append({"date": ref, "value": round(val, 1)})

    if not raw_series:
        raise RuntimeError("No Saskatchewan FIPI series extracted from Table 18-10-0258-01")

    series_out: dict[str, dict] = {}
    latest_quarter = ""
    for statcan_label, meta in SERIES_MAP.items():
        pts = sorted(raw_series.get(statcan_label, []), key=lambda r: r["date"])
        if not pts:
            continue
        vals_5yr = [p["value"] for p in pts[-20:]]
        latest = pts[-1]
        yoy_latest = _yoy_pct(pts, len(pts) - 1, lag=4)
        yoy_series = [y for i in range(4, len(pts)) if (y := _yoy_pct(pts, i, lag=4)) is not None]
        span_yrs = max(0.25, (len(pts) - 1) / 4.0)
        first_val = pts[0]["value"]
        cagr_pct = round(((latest["value"] / first_val) ** (1.0 / span_yrs) - 1.0) * 100.0, 1) if first_val > 0 else None
        lt_avg_yoy = round(statistics.mean(yoy_series), 1) if len(yoy_series) >= 2 else cagr_pct
        lt_years = max(1, round(span_yrs))
        lt_label = f"{lt_years}-Yr CAGR"
        lt_anchor = cagr_pct if cagr_pct is not None else lt_avg_yoy
        diff_pts = round(yoy_latest - lt_anchor, 1) if (yoy_latest is not None and lt_anchor is not None) else None
        trend_status = None
        if diff_pts is not None:
            trend_status = "above" if diff_pts > 2.0 else ("below" if diff_pts < -2.0 else "near")
        val_span_5yr = max(vals_5yr) - min(vals_5yr)
        base_effect_flag = bool(
            len(pts) >= 5 and val_span_5yr > 0 and pts[-5]["value"] <= min(vals_5yr) + 0.15 * val_span_5yr
        )
        if latest["date"] > latest_quarter:
            latest_quarter = latest["date"]
        series_out[meta["id"]] = {
            "id": meta["id"],
            "statcanLabel": statcan_label,
            "label": meta["label"],
            "shortLabel": meta["short"],
            "latestDate": latest["date"],
            "latestValue": latest["value"],
            "yoyPct": yoy_latest,
            "twoYrPct": _yoy_pct(pts, len(pts) - 1, lag=8),
            "longTermAvgYoyPct": lt_avg_yoy,
            "longTermCagrPct": cagr_pct,
            "longTermYears": lt_years,
            "longTermStartDate": pts[0]["date"],
            "longTermLabel": lt_label,
            "yoyVsLongTermPts": diff_pts,
            "trendStatus": trend_status,
            "baseEffectFlag": base_effect_flag,
            "min5Yr": min(vals_5yr),
            "max5Yr": max(vals_5yr),
            "mean5Yr": round(statistics.mean(vals_5yr), 1),
            "observationCount": len(pts),
            "history": pts[-16:],  # last 4 years of quarterly observations
        }

    return {
        "schemaVersion": 1,
        "tableId": "18-10-0258-01",
        "sourceName": "Statistics Canada — Farm Input Price Index (Saskatchewan)",
        "sourceUrl": STATCAN_FIPI_SOURCE_URL,
        "license": "Statistics Canada Open Licence",
        "licenseUrl": "https://www.statcan.gc.ca/en/reference/licence",
        "basePeriod": "2012=100",
        "geography": "Saskatchewan",
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "latestQuarter": latest_quarter,
        "series": series_out,
    }


def refresh_sk_input_benchmarks(fipi_payload: dict) -> None:
    if not BENCHMARKS_JSON.is_file():
        return
    bench = json.loads(BENCHMARKS_JSON.read_text(encoding="utf-8"))
    bench["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    ed_data = json.loads(EDITIONS_PATH.read_text(encoding="utf-8")) if EDITIONS_PATH.is_file() else {}
    ed0 = (ed_data.get("editions") or [{}])[0] if isinstance(ed_data, dict) else (ed_data[0] if ed_data else {})
    fx_obj = ed0.get("cad_usd") or {}
    fx = fx_obj.get("cadPerUsd", 1.4394)
    fx_date = fx_obj.get("asOf") or ed0.get("issue_date") or bench["updatedAt"]
    ferts = (ed0.get("inputBaselines") or {}).get("fertilizers") or []
    fert_by_key = {str(f.get("nutrient") or "").lower(): f for f in ferts if isinstance(f, dict)}
    diesel = ed0.get("sk_diesel") or {}

    def _fert_part(match_kw: str) -> str:
        for k, f in fert_by_key.items():
            if match_kw in k:
                return f"{f.get('nutrient')}: {f.get('estCadTonne')} ({f.get('usdShortTon')})"
        return ""

    n_parts = [p for p in (_fert_part("urea"), _fert_part("nh3") or _fert_part("anhydrous"), _fert_part("uan")) if p]
    p_parts = [p for p in (_fert_part("map"), _fert_part("dap"), _fert_part("potash")) if p]

    for tr in bench.get("westernCanadaInputTrends") or []:
        cat = tr.get("category", "")
        if "Nitrogen" in cat and n_parts:
            tr["benchmark"] = f"Current edition ({fx_date}, BoC USD/CAD {fx}): " + "; ".join(n_parts) + "."
            n_src = next((f.get("sourceUrl") for k, f in fert_by_key.items() if "urea" in k and f.get("sourceUrl")), "")
            if n_src:
                tr["sourceUrl"] = n_src
            n_obs = next((f.get("observedDate") for k, f in fert_by_key.items() if "urea" in k and f.get("observedDate")), "")
            if n_obs:
                tr["asOf"] = n_obs
        elif "Phosphate" in cat and p_parts:
            tr["benchmark"] = f"Current edition ({fx_date}, BoC USD/CAD {fx}): " + "; ".join(p_parts) + "."
            p_obs = next((f.get("observedDate") for k, f in fert_by_key.items() if "map" in k and f.get("observedDate")), "")
            if p_obs:
                tr["asOf"] = p_obs
        elif "Farm Diesel" in cat and diesel:
            retail = diesel.get("retailCadLitre")
            guide = diesel.get("guideFarmCadLitre")
            note = str(diesel.get("note") or "").strip()
            parts = []
            if retail is not None:
                parts.append(f"SK clear retail benchmark ~${float(retail):.3f}/L")
            if guide is not None:
                parts.append(f"SK Crop Planning Guide farm baseline ${float(guide):.3f}/L")
            if note:
                parts.append(note)
            if parts:
                tr["benchmark"] = "; ".join(parts)
            if diesel.get("asOf"):
                tr["asOf"] = str(diesel["asOf"])

    # Embed compact FIPI summary
    s = fipi_payload.get("series") or {}
    bench["statcanFipiSk"] = {
        "tableId": fipi_payload.get("tableId"),
        "latestQuarter": fipi_payload.get("latestQuarter"),
        "basePeriod": fipi_payload.get("basePeriod"),
        "sourceUrl": fipi_payload.get("sourceUrl"),
        "highlights": {
            k: {
                "latestValue": v["latestValue"],
                "yoyPct": v["yoyPct"],
                "twoYrPct": v["twoYrPct"],
                "longTermCagrPct": v["longTermCagrPct"],
                "longTermAvgYoyPct": v["longTermAvgYoyPct"],
                "longTermLabel": v["longTermLabel"],
                "yoyVsLongTermPts": v["yoyVsLongTermPts"],
                "trendStatus": v["trendStatus"],
                "baseEffectFlag": v["baseEffectFlag"],
            }
            for k, v in s.items()
            if k in ("total", "fertilizer", "nitrogen", "machinery_fuel", "seed", "machine_repairs")
        },
    }

    BENCHMARKS_JSON.write_text(json.dumps(bench, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> int:
    payload = fetch_fipi_sk()
    OUT_FIPI_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_FIPI_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    refresh_sk_input_benchmarks(payload)
    print(
        f"[FIPI OK] {payload['tableId']} SK latestQuarter={payload['latestQuarter']} "
        f"series={len(payload['series'])} -> {OUT_FIPI_JSON.relative_to(SITE_DIR)}"
    )
    for sid, entry in payload["series"].items():
        yoy = f"{entry['yoyPct']:+.1f}%" if entry["yoyPct"] is not None else "n/a"
        print(f"  - {sid:18s}: {entry['latestValue']:>5.1f} ({entry['latestDate']}, YoY {yoy})")
    spec_script = SITE_DIR / "scripts" / "fetch_specialty_livestock.py"
    if spec_script.is_file():
        try:
            import subprocess
            import sys
            subprocess.run([sys.executable, str(spec_script)], cwd=str(SITE_DIR), check=False, timeout=25)
        except Exception as exc:
            print(f"[SPECIALTY WARN] Preserve-on-failure: {exc}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
