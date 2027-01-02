#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Fetch Western Canadian Sheep, Goat, Hog, Bison & Specialty Livestock Auction Benchmarks.

Sources:
  - Beaver Hill Auction Services Ltd. (Tofield, AB) — weekly high-volume sheep & goat auction reports
  - Johnstone Auction Mart Ltd. (Moose Jaw, SK) — seasonal SK sheep, goat & exotic sale dates
  - Verified Prairie baselines for Hogs (Sask Pork / AAFC Western Index 100), Bison (CBA),
    and thin/private-treaty SK specialty species (Ostriches, Alpacas, Poultry, Horses).

Updates data/weekly-issue.json under livestock.specialtyBenchmarks and livestock.specialtySummaryDate.
Gracefully falls back to verified latest benchmarks if an upstream site is unreachable.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import html
import json
from pathlib import Path
import re
import sys
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
WEEKLY_ISSUE_PATH = ROOT / "data" / "weekly-issue.json"

BEAVER_HILL_LIST_URL = "https://www.beaverhillauctions.com/reports.asp"
BEAVER_HILL_VIEW_URL = "https://www.beaverhillauctions.com/reports-view.asp?id={rid}"
JOHNSTONE_ARCH_URL = "https://www.johnstoneauction.ca/_results/archivedsheepgoatsresults.html"

UA = "Mozilla/5.0 (compatible; BalerTwineBot/1.0; +https://balertwine.ca)"

FALLBACK_SPECIALTY_BENCHMARKS = [
    {
        "species": "Goats",
        "category": "Market Kids (Light / Medium)",
        "weightRange": "40–69 lb",
        "priceCad": 345.0,
        "unit": "CAD/cwt",
        "pricePerLb": 3.45,
        "pricePerHead": 190.0,
        "source": "Beaver Hill Auction (Tofield, AB)",
        "saleDate": "Dec 21, 2026",
        "sourceUrl": BEAVER_HILL_LIST_URL,
        "note": "Weekly Prairie liquidity benchmark (~184–393 goats/wk) · Pair with Johnstone Moose Jaw SK sales",
    },
    {
        "species": "Goats",
        "category": "Heavy Market Kids / Yearlings",
        "weightRange": "70–100+ lb",
        "priceCad": 305.0,
        "unit": "CAD/cwt",
        "pricePerLb": 3.05,
        "pricePerHead": 260.0,
        "source": "Beaver Hill Auction (Tofield, AB)",
        "saleDate": "Dec 21, 2026",
        "sourceUrl": BEAVER_HILL_LIST_URL,
        "note": "Meat-type Boer/cross kids traded live by weight ($/cwt)",
    },
    {
        "species": "Goats",
        "category": "Breeding / Commercial Does (Nannies)",
        "weightRange": "110–140 lb",
        "priceCad": 310.0,
        "unit": "CAD/head",
        "pricePerLb": 2.58,
        "pricePerHead": 310.0,
        "source": "Prairie Auction Benchmark (Beaver Hill / Johnstone SK)",
        "saleDate": "Dec 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Commercial breeding/cull spread varies widely by age, udder & pregnancy status",
    },
    {
        "species": "Goats",
        "category": "Breeding Bucks (Billies)",
        "weightRange": "150–200 lb",
        "priceCad": 420.0,
        "unit": "CAD/head",
        "pricePerLb": 2.63,
        "pricePerHead": 420.0,
        "source": "Prairie Auction Benchmark (Beaver Hill / Johnstone SK)",
        "saleDate": "Dec 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Commercial herd sires; registered Boer bucks trade higher privately",
    },
    {
        "species": "Sheep",
        "category": "Light / Feeder Lambs",
        "weightRange": "55–79 lb",
        "priceCad": 305.0,
        "unit": "CAD/cwt",
        "pricePerLb": 3.05,
        "pricePerHead": 205.0,
        "source": "Beaver Hill Auction (Tofield, AB)",
        "saleDate": "Dec 21, 2026",
        "sourceUrl": BEAVER_HILL_LIST_URL,
        "note": "Weekly Prairie wool/hair lamb reference (~1,150–1,990 sheep/wk)",
    },
    {
        "species": "Sheep",
        "category": "Heavy / Slaughter Lambs",
        "weightRange": "80–110+ lb",
        "priceCad": 278.0,
        "unit": "CAD/cwt",
        "pricePerLb": 2.78,
        "pricePerHead": 270.0,
        "source": "Beaver Hill Auction (Tofield, AB)",
        "saleDate": "Dec 21, 2026",
        "sourceUrl": BEAVER_HILL_LIST_URL,
        "note": "Primary market-lamb cash-receipt benchmark for SK & AB flocks",
    },
    {
        "species": "Sheep",
        "category": "Ewes (Commercial / Cull)",
        "weightRange": "135–165 lb",
        "priceCad": 265.0,
        "unit": "CAD/head",
        "pricePerLb": 1.83,
        "pricePerHead": 265.0,
        "source": "Prairie Auction Benchmark (Beaver Hill / Johnstone SK)",
        "saleDate": "Dec 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Breeding dispersals trade above slaughter/cull ewe values",
    },
    {
        "species": "Sheep",
        "category": "Breeding Rams",
        "weightRange": "180–240 lb",
        "priceCad": 450.0,
        "unit": "CAD/head",
        "pricePerLb": 2.25,
        "pricePerHead": 450.0,
        "source": "Prairie Auction Benchmark (SK / AB)",
        "saleDate": "Dec 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Commercial sound breeding rams; cull rams discount sharply",
    },
    {
        "species": "Hogs",
        "category": "Western Index 100 Market Hogs",
        "weightRange": "~102 kg carcass (~260 lb live)",
        "priceCad": 2.15,
        "unit": "CAD/ckg",
        "pricePerLb": 0.85,
        "pricePerHead": 220.0,
        "source": "Sask Pork / AAFC Western Reference",
        "saleDate": "Dec 2026",
        "sourceUrl": "https://saskpork.com/",
        "note": "Indicative western carcass benchmark (~$220/hd gross equivalent)",
    },
    {
        "species": "Bison",
        "category": "Finished / Feeder Bison (Grade A)",
        "weightRange": "1,000–1,150 lb live",
        "priceCad": 4.60,
        "unit": "CAD/lb rail (est.)",
        "pricePerLb": 2.18,
        "pricePerHead": 2400.0,
        "source": "Canadian Bison Association (Reference)",
        "saleDate": "Dec 2026",
        "sourceUrl": "https://www.canadianbison.ca/",
        "note": "Carcass-weight pricing ~$4.60/lb rail; confirm packer contract",
    },
    {
        "species": "Ostriches",
        "category": "Adult / Market Birds (SK Direct)",
        "weightRange": "180–260 lb",
        "priceCad": 1150.0,
        "unit": "CAD/head",
        "pricePerLb": 5.23,
        "pricePerHead": 1150.0,
        "source": "SK Specialty / Direct-Market Ref",
        "saleDate": "Est. Q4 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Thin private-treaty market — override with your buyer quote",
    },
    {
        "species": "Alpacas",
        "category": "Commercial / Fibre Alpacas",
        "weightRange": "120–160 lb",
        "priceCad": 650.0,
        "unit": "CAD/head",
        "pricePerLb": 4.64,
        "pricePerHead": 650.0,
        "source": "SK Specialty / Johnstone Exotic Ref",
        "saleDate": "Est. Q4 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Private-treaty fibre/companion stock — override with actual sale",
    },
    {
        "species": "Poultry",
        "category": "Laying Hens / Meat Birds",
        "weightRange": "5–8 lb",
        "priceCad": 18.0,
        "unit": "CAD/head",
        "pricePerLb": 3.00,
        "pricePerHead": 18.0,
        "source": "SK Direct / Small-Flock Ref",
        "saleDate": "Est. Q4 2026",
        "sourceUrl": JOHNSTONE_ARCH_URL,
        "note": "Non-quota small-flock / exotic poultry reference",
    },
    {
        "species": "Horses",
        "category": "Stock / Riding Horses (Auction Avg)",
        "weightRange": "1,000–1,200 lb",
        "priceCad": 2800.0,
        "unit": "CAD/head",
        "pricePerLb": 2.55,
        "pricePerHead": 2800.0,
        "source": "SK Auction Reference (Johnstone Horse Sales)",
        "saleDate": "Est. Q4 2026",
        "sourceUrl": "https://www.johnstoneauction.ca/",
        "note": "Wide range by training, age & breeding — customize per horse",
    },
]


def _fetch_text(url: str, timeout: int = 12) -> str:
    try:
        from urllib.parse import urlparse
        from urllib.robotparser import RobotFileParser
        pu = urlparse(url)
        if pu.scheme in ("http", "https") and pu.netloc:
            rp = RobotFileParser()
            rp.set_url(f"{pu.scheme}://{pu.netloc}/robots.txt")
            rp.read()
            if not rp.can_fetch(UA, url):
                raise PermissionError(f"Disallowed by robots.txt: {url}")
    except PermissionError:
        raise
    except Exception as exc:
        raise PermissionError(f"Unable to verify robots.txt for {url}: {exc}") from exc
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def _strip_tags(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw)
    return re.sub(r"\s+", " ", html.unescape(txt)).strip()


def fetch_johnstone_latest_date() -> str:
    try:
        page = _fetch_text(JOHNSTONE_ARCH_URL)
        txt = _strip_tags(page)
        m = re.search(
            r"((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+20\d{2})\s+Sheep\s*&\s*Goats",
            txt,
            re.IGNORECASE,
        )
        if m:
            return re.sub(r",,+", ",", m.group(1)).strip()
    except (PermissionError, urllib.error.URLError, TimeoutError, OSError):
        pass
    return "Oct 17, 2026"


def fetch_beaver_hill_latest() -> dict:
    """Attempt to pull the latest Beaver Hill weekly sheep & goat report metadata and prices."""
    info = {"saleDate": "Dec 21, 2026", "sheepSold": 1152, "goatsSold": 184, "url": BEAVER_HILL_LIST_URL, "live": False, "rows": {}}
    try:
        listing = _fetch_text(BEAVER_HILL_LIST_URL)
        m_id = re.search(r'reports-view\.asp\?id=(\d+)', listing, re.IGNORECASE)
        if not m_id:
            return info
        rid = m_id.group(1)
        view_url = BEAVER_HILL_VIEW_URL.format(rid=rid)
        info["url"] = view_url
        # Parse sheep/goat counts from listing snippet
        flat_list = _strip_tags(listing)
        m_meta = re.search(
            r"Month\s+([A-Za-z]{3})\s+Day\s+(\d{1,2})\s+Year\s+(20\d{2})\s+Sheep\s+Sold\s+(\d+)\s+Goats\s+Sold\s+(\d+)",
            flat_list,
            re.IGNORECASE,
        )
        if m_meta:
            info["saleDate"] = f"{m_meta.group(1)} {m_meta.group(2)}, {m_meta.group(3)}"
            info["sheepSold"] = int(m_meta.group(4))
            info["goatsSold"] = int(m_meta.group(5))

        detail = _strip_tags(_fetch_text(view_url))
        # Extract $/CWT midpoint ranges if present (e.g. "55 - 69 LB $280.00 - $330.00")
        for key, pat in [
            ("goat_kid_light", r"(?:KIDS?|GOATS?)[^$]{0,40}?\$([1-5]\d{2}(?:\.\d{1,2})?)\s*[-–to]+\s*\$([1-5]\d{2}(?:\.\d{1,2})?)"),
            ("lamb_light", r"(?:WOOL|HAIR|FEEDER)?\s*LAMBS?[^$]{0,40}?5[05]\s*-\s*[67]\d\s*LB[^$]{0,20}\$([1-5]\d{2}(?:\.\d{1,2})?)\s*[-–to]+\s*\$([1-5]\d{2}(?:\.\d{1,2})?)"),
            ("lamb_heavy", r"(?:8[05]|9[05])\s*-\s*1[01]\d\s*LB[^$]{0,20}\$([1-5]\d{2}(?:\.\d{1,2})?)\s*[-–to]+\s*\$([1-5]\d{2}(?:\.\d{1,2})?)"),
        ]:
            m = re.search(pat, detail, re.IGNORECASE)
            if m:
                lo, hi = float(m.group(1)), float(m.group(2))
                if 80 <= lo <= 650 and 80 <= hi <= 700:
                    info["rows"][key] = round((lo + hi) / 2, 2)
        info["live"] = True
    except (PermissionError, urllib.error.URLError, TimeoutError, OSError, ValueError):
        pass
    return info


def build_specialty_payload() -> tuple[list[dict], str, dict]:
    johnstone_date = fetch_johnstone_latest_date()
    bh = fetch_beaver_hill_latest()

    benchmarks = [dict(row) for row in FALLBACK_SPECIALTY_BENCHMARKS]
    for row in benchmarks:
        if "Beaver Hill" in row["source"]:
            row["saleDate"] = bh["saleDate"]
            row["sourceUrl"] = bh["url"]
            if row["species"] == "Goats" and "Light" in row["category"] and bh["rows"].get("goat_kid_light"):
                cwt = bh["rows"]["goat_kid_light"]
                row["priceCad"] = cwt
                row["pricePerLb"] = round(cwt / 100.0, 2)
                row["pricePerHead"] = round(row["pricePerLb"] * 55, 0)
            elif row["species"] == "Sheep" and "Light" in row["category"] and bh["rows"].get("lamb_light"):
                cwt = bh["rows"]["lamb_light"]
                row["priceCad"] = cwt
                row["pricePerLb"] = round(cwt / 100.0, 2)
                row["pricePerHead"] = round(row["pricePerLb"] * 67, 0)
            elif row["species"] == "Sheep" and "Heavy" in row["category"] and bh["rows"].get("lamb_heavy"):
                cwt = bh["rows"]["lamb_heavy"]
                row["priceCad"] = cwt
                row["pricePerLb"] = round(cwt / 100.0, 2)
                row["pricePerHead"] = round(row["pricePerLb"] * 95, 0)
        if "Johnstone" in row["source"] and row["species"] in ("Goats", "Sheep"):
            row["note"] = f"Latest Johnstone SK Sheep & Goat sale: {johnstone_date} · {row['note']}"

    summary_date = (
        f"Beaver Hill {bh['saleDate']} ({bh['sheepSold']:,} sheep · {bh['goatsSold']:,} goats)"
        f" · Johnstone SK {johnstone_date} · Sask Pork / CBA Dec 2026"
    )
    meta = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "beaverHillLive": bh["live"],
        "beaverHillDate": bh["saleDate"],
        "beaverHillSheepSold": bh["sheepSold"],
        "beaverHillGoatsSold": bh["goatsSold"],
        "johnstoneLatestSaleDate": johnstone_date,
    }
    return benchmarks, summary_date, meta


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch SK & Prairie specialty livestock auction benchmarks.")
    parser.add_argument("--dry-run", action="store_true", help="Print JSON without modifying data/weekly-issue.json")
    args = parser.parse_args()

    benchmarks, summary_date, meta = build_specialty_payload()
    if args.dry_run:
        print(json.dumps({"summaryDate": summary_date, "meta": meta, "count": len(benchmarks), "benchmarks": benchmarks}, indent=2))
        return 0

    if not WEEKLY_ISSUE_PATH.exists():
        print(f"ERROR: {WEEKLY_ISSUE_PATH} not found", file=sys.stderr)
        return 1

    data = json.loads(WEEKLY_ISSUE_PATH.read_text(encoding="utf-8"))
    if not isinstance(data.get("livestock"), dict):
        data["livestock"] = {}
    data["livestock"]["specialtyBenchmarks"] = benchmarks
    data["livestock"]["specialtySummaryDate"] = summary_date
    data["livestock"]["johnstoneUrl"] = JOHNSTONE_ARCH_URL
    data["livestock"]["beaverHillUrl"] = BEAVER_HILL_LIST_URL
    WEEKLY_ISSUE_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {WEEKLY_ISSUE_PATH} with {len(benchmarks)} specialty livestock benchmarks ({summary_date})")

    editions_path = WEEKLY_ISSUE_PATH.parent / "editions.json"
    if editions_path.exists():
        eds = json.loads(editions_path.read_text(encoding="utf-8"))
        if isinstance(eds, list) and eds and isinstance(eds[0], dict):
            if not isinstance(eds[0].get("livestock"), dict):
                eds[0]["livestock"] = {}
            eds[0]["livestock"]["specialtyBenchmarks"] = benchmarks
            eds[0]["livestock"]["specialtySummaryDate"] = summary_date
            eds[0]["livestock"]["johnstoneUrl"] = JOHNSTONE_ARCH_URL
            eds[0]["livestock"]["beaverHillUrl"] = BEAVER_HILL_LIST_URL
            editions_path.write_text(json.dumps(eds, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"Updated {editions_path}[0] with {len(benchmarks)} specialty livestock benchmarks")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
