#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Deterministic market data fetcher and hard verification gate for Baler Twine."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import html as html_lib
import json
from pathlib import Path
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser

SITE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_EDITIONS = SITE_DIR / "data" / "editions.json"

BU_PER_TONNE = {
    "canola": 44.09245,
    "wheat": 36.7437,
    "durum": 36.7437,
    "peas": 36.7437,
}

MAX_JUMP_PCT = 15.0

CROP_BUDGET_BOUNDS = {
    "canola": (8.0, 35.0),
    "cwrs": (4.0, 20.0),
    "flax": (8.0, 35.0),
    "peas": (5.0, 22.0),
    "lentils": (0.10, 0.85),
    "barley": (2.5, 12.0),
}

USER_AGENT = "BalerTwine-MarketVerifier/1.0 (+https://balertwine.ca/)"


def _is_https_url(val: object) -> bool:
    return isinstance(val, str) and bool(re.match(r"^https?://\S+", val.strip()))


def _is_num(val: object) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool)


def fetch_boc_valet(timeout: int = 8) -> dict:
    """Fetch latest daily FXUSDCAD, target policy rate V39079, and prime V80691311."""
    series_ids = ("FXUSDCAD", "V39079", "V80691311")
    out: dict[str, dict] = {}
    for sid in series_ids:
        url = f"https://www.bankofcanada.ca/valet/observations/{sid}/json?recent=3"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            obs_list = [o for o in (payload.get("observations") or []) if isinstance(o, dict) and o.get("d")]
            latest = max(obs_list, key=lambda o: str(o.get("d", "")), default=None)
            raw_v = latest.get(sid, {}).get("v") if isinstance(latest, dict) else None
            val = float(raw_v) if raw_v is not None else None
            if latest and val is not None:
                entry = {
                    "ok": True,
                    "date": str(latest["d"]),
                    "value": val,
                    "label": (payload.get("seriesDetail") or {}).get(sid, {}).get("label", sid),
                    "url": url,
                }
                if sid == "FXUSDCAD" and val > 0:
                    entry["cadUsd"] = round(1.0 / val, 4)
                out[sid] = entry
            else:
                out[sid] = {"ok": False, "error": f"No numeric observation returned for {sid}"}
        except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
            out[sid] = {"ok": False, "error": str(exc)}
    return out


def fetch_sls_market_report(timeout: int = 15) -> dict:
    """Fetch and parse Saskatoon Livestock Sales public GravityView market report."""
    url = "https://www.saskatoonlivestocksales.com/market-report/"
    try:
        parsed = urllib.parse.urlparse(url)
        robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
        rp = urllib.robotparser.RobotFileParser()
        try:
            r_req = urllib.request.Request(robots_url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(r_req, timeout=min(timeout, 8)) as r_resp:
                r_body = r_resp.read(65536).decode("utf-8", errors="ignore")
                rp.parse(r_body.splitlines())
        except Exception as r_exc:
            return {"ok": False, "url": url, "error": f"Fail-closed: unable to verify robots.txt ({r_exc})"}
        if not rp.can_fetch(USER_AGENT, url):
            return {"ok": False, "url": url, "error": f"Fail-closed: disallowed by robots.txt for {USER_AGENT}"}

        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-CA,en;q=0.9",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw_html = resp.read().decode("utf-8", errors="replace")

        week_m = re.search(
            r'<h3[^>]*class="[^"]*gv-field-1-2[^"]*"[^>]*>\s*<span[^>]*class="gv-field-label"[^>]*>.*?</span>\s*([^<]+?)\s*</h3>',
            raw_html,
            re.IGNORECASE | re.DOTALL,
        )
        head_m = re.search(
            r'<h4[^>]*class="[^"]*gv-field-1-3[^"]*"[^>]*>\s*<span[^>]*class="gv-field-label"[^>]*>.*?</span>\s*([^<]+?)\s*</h4>',
            raw_html,
            re.IGNORECASE | re.DOTALL,
        )

        pairs = re.findall(
            r'<span[^>]*class="gv-field-label"[^>]*>\s*([^<]+?)\s*</span>\s*<p[^>]*>\s*([^<]+?)\s*</p>',
            raw_html,
            re.IGNORECASE | re.DOTALL,
        )
        prices: dict[str, str] = {}
        for raw_label, raw_val in pairs:
            label = html_lib.unescape(re.sub(r"\s+", " ", raw_label)).strip()
            val = html_lib.unescape(re.sub(r"\s+", " ", raw_val)).strip()
            if label and val and label not in prices:
                prices[label] = val

        week_of = html_lib.unescape(week_m.group(1)).strip() if week_m else None
        head_raw = html_lib.unescape(head_m.group(1)).strip() if head_m else None
        head_count = int(re.sub(r"[^\d]", "", head_raw)) if head_raw and re.search(r"\d", head_raw) else head_raw

        if not week_of and not prices:
            return {"ok": False, "url": url, "error": "Structured SLS GravityView fields not found in HTML"}

        return {
            "ok": True,
            "url": url,
            "weekOf": week_of,
            "headCount": head_count,
            "prices": prices,
        }
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        return {"ok": False, "url": url, "error": str(exc)}


def fetch_live_sources() -> dict:
    return {
        "fetchedAtUtc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "bankOfCanada": fetch_boc_valet(),
        "saskatoonLivestockSales": fetch_sls_market_report(),
    }


def _extract_edition(data: object) -> dict | None:
    if isinstance(data, list) and data and isinstance(data[0], dict):
        return data[0]
    if isinstance(data, dict):
        return data
    return None


def _check_jump(
    label: str,
    old_val: object,
    new_val: object,
    errors: list[str],
    warnings: list[str],
    allow_large_move: bool,
) -> None:
    if not (_is_num(old_val) and _is_num(new_val)):
        return
    old_f = float(old_val)
    new_f = float(new_val)
    if old_f <= 0:
        return
    pct = abs(new_f - old_f) / old_f * 100.0
    if pct > MAX_JUMP_PCT:
        msg = (
            f"ANOMALY (>{MAX_JUMP_PCT:.0f}% move): {label} shifted {pct:.1f}% "
            f"({old_f:.4g} -> {new_f:.4g}) — cross-verify with a 2nd primary source "
            f"before passing --allow-large-move"
        )
        if allow_large_move:
            warnings.append(msg)
        else:
            errors.append(msg)


def verify_market_integrity(
    edition: object,
    baseline: object = None,
    allow_large_move: bool = False,
) -> tuple[list[str], list[str]]:
    """Enforce provenance, unit-conversion math, ICE-PDQ basis bounds, and >15% anomaly checks."""
    errors: list[str] = []
    warnings: list[str] = []

    if not isinstance(edition, dict):
        return (["Edition payload must be a JSON object."], warnings)

    crops = edition.get("crops") or {}
    liv = edition.get("livestock") or {}
    ib = edition.get("inputBaselines") or {}

    # Rule 1 — Provenance on Price Rows
    row_groups = [
        ("crops.rows", crops.get("rows") if isinstance(crops, dict) else None, "crop"),
        ("livestock.benchmarks", liv.get("benchmarks") if isinstance(liv, dict) else None, "label"),
        ("inputBaselines.fertilizers", ib.get("fertilizers") if isinstance(ib, dict) else None, "nutrient"),
    ]
    for group_name, rows, label_key in row_groups:
        if rows is None:
            continue
        if not isinstance(rows, list):
            errors.append(f"'{group_name}' must be a list.")
            continue
        for idx, row in enumerate(rows):
            if not isinstance(row, dict):
                errors.append(f"'{group_name}[{idx}]' must be an object.")
                continue
            r_name = str(row.get(label_key) or f"#{idx}")
            for field in ("asOf", "sourceTier"):
                val = row.get(field)
                if not isinstance(val, str) or not val.strip():
                    errors.append(f"Provenance missing '{field}' on {group_name} '{r_name}'.")
            if not _is_https_url(row.get("sourceUrl")):
                errors.append(f"Provenance missing valid HTTP(S) 'sourceUrl' on {group_name} '{r_name}'.")

    # Rule 2 — ICE Canola Futures
    ice = crops.get("iceFutures") if isinstance(crops, dict) else None
    front_ice_cad_tonne: float | None = None
    if ice is not None:
        if not isinstance(ice, dict):
            errors.append("'crops.iceFutures' must be an object.")
        else:
            for field in ("asOf", "sourceTier"):
                if not isinstance(ice.get(field), str) or not ice[field].strip():
                    errors.append(f"'crops.iceFutures' missing '{field}'.")
            if not _is_https_url(ice.get("sourceUrl")):
                errors.append("'crops.iceFutures' missing valid 'sourceUrl'.")
            contracts = ice.get("contracts")
            if not isinstance(contracts, list) or len(contracts) < 3:
                errors.append("'crops.iceFutures.contracts' must contain at least 3 contracts.")
            else:
                for c in contracts:
                    if not isinstance(c, dict):
                        errors.append("ICE contract entry must be an object.")
                        continue
                    cname = str(c.get("contract") or "?")
                    ct = c.get("cadTonne")
                    cb = c.get("cadBu")
                    if not (_is_num(ct) and 300.0 <= float(ct) <= 1600.0):
                        errors.append(f"ICE {cname} cadTonne={ct!r} out of plausible range [300, 1600].")
                    if not (_is_num(cb) and 6.5 <= float(cb) <= 36.0):
                        errors.append(f"ICE {cname} cadBu={cb!r} out of plausible range [6.5, 36.0].")
                    if _is_num(ct) and _is_num(cb):
                        expected_bu = float(ct) / BU_PER_TONNE["canola"]
                        if abs(expected_bu - float(cb)) > 0.06:
                            errors.append(
                                f"ICE {cname} unit mismatch: ${float(ct):.2f}/t != ${float(cb):.2f}/bu "
                                f"(expected ${expected_bu:.2f}/bu)."
                            )
                if contracts and isinstance(contracts[0], dict) and _is_num(contracts[0].get("cadTonne")):
                    front_ice_cad_tonne = float(contracts[0]["cadTonne"])

    # Rule 3 — PDQ 4-Quadrant SK Regional Index
    pdq = crops.get("pdqRegional") if isinstance(crops, dict) else None
    pdq_avgs: dict[str, float] = {}
    if pdq is not None:
        if not isinstance(pdq, dict):
            errors.append("'crops.pdqRegional' must be an object.")
        else:
            for field in ("asOf", "sourceTier"):
                if not isinstance(pdq.get(field), str) or not pdq[field].strip():
                    errors.append(f"'crops.pdqRegional' missing '{field}'.")
            if not _is_https_url(pdq.get("sourceUrl")):
                errors.append("'crops.pdqRegional' missing valid 'sourceUrl'.")
            quads = pdq.get("quadrants")
            if not isinstance(quads, dict):
                errors.append("'crops.pdqRegional.quadrants' must be an object.")
            else:
                canola_bus: list[float] = []
                cwrs_bus: list[float] = []
                peas_bus: list[float] = []
                for qk in ("nw", "sw", "ne", "se"):
                    q = quads.get(qk)
                    if not isinstance(q, dict):
                        errors.append(f"'crops.pdqRegional.quadrants' missing required quadrant '{qk}'.")
                        continue
                    specs = [
                        ("cwrs", BU_PER_TONNE["wheat"], 4.0, 20.0, 0.06, True),
                        ("cwad", BU_PER_TONNE["durum"], 4.0, 22.0, 0.06, False),
                        ("cpsr", BU_PER_TONNE["wheat"], 3.5, 18.0, 0.06, False),
                        ("peas", BU_PER_TONNE["peas"], 5.0, 22.0, 0.06, False),
                        ("canola", BU_PER_TONNE["canola"], 8.0, 35.0, 0.45, True),
                    ]
                    for prefix, divisor, lo, hi, tol, required in specs:
                        t_val = q.get(f"{prefix}Tonne")
                        b_val = q.get(f"{prefix}Bu")
                        if t_val is None and b_val is None:
                            if required:
                                errors.append(f"PDQ {qk}.{prefix} cannot be null.")
                            continue
                        if not (_is_num(t_val) and _is_num(b_val)):
                            errors.append(f"PDQ {qk}.{prefix} must provide numeric Tonne & Bu (got {t_val!r}, {b_val!r}).")
                            continue
                        t_f = float(t_val)
                        b_f = float(b_val)
                        if not (lo <= b_f <= hi):
                            errors.append(f"PDQ {qk}.{prefix}Bu=${b_f:.2f} out of plausible range [{lo}, {hi}].")
                        expected_b = t_f / divisor
                        if abs(expected_b - b_f) > tol:
                            errors.append(
                                f"PDQ {qk}.{prefix} conversion mismatch: ${t_f:.2f}/t vs ${b_f:.2f}/bu "
                                f"(expected ~${expected_b:.2f}/bu, tol ±${tol:.2f})."
                            )
                        if prefix == "canola":
                            canola_bus.append(b_f)
                            if front_ice_cad_tonne is not None:
                                if not (front_ice_cad_tonne - 200.0 <= t_f <= front_ice_cad_tonne + 50.0):
                                    errors.append(
                                        f"PDQ {qk}.canolaTonne (${t_f:.2f}/t) violates SK basis bound "
                                        f"vs ICE front month (${front_ice_cad_tonne:.2f}/t)."
                                    )
                        elif prefix == "cwrs":
                            cwrs_bus.append(b_f)
                        elif prefix == "peas":
                            peas_bus.append(b_f)

                    curve = q.get("canolaCurve")
                    if isinstance(curve, dict):
                        for mo, cv in curve.items():
                            if cv is None:
                                continue
                            if not (_is_num(cv) and 8.0 <= float(cv) <= 35.0):
                                errors.append(f"PDQ {qk}.canolaCurve.{mo}={cv!r} out of range [8.0, 35.0].")
                if canola_bus:
                    pdq_avgs["canola"] = sum(canola_bus) / len(canola_bus)
                if cwrs_bus:
                    pdq_avgs["cwrs"] = sum(cwrs_bus) / len(cwrs_bus)
                if peas_bus:
                    pdq_avgs["peas"] = sum(peas_bus) / len(peas_bus)

    # Rule 4 — cropBudgets Alignment & Unit Sanity
    cb = edition.get("cropBudgets") or {}
    cb_crops = cb.get("crops") if isinstance(cb, dict) else None
    if isinstance(cb_crops, list):
        for c in cb_crops:
            if not isinstance(c, dict):
                continue
            cid = str(c.get("id") or "")
            bid = c.get("currentBid")
            if not _is_num(bid):
                errors.append(f"cropBudgets '{cid}' currentBid must be numeric.")
                continue
            bid_f = float(bid)
            if cid in CROP_BUDGET_BOUNDS:
                lo, hi = CROP_BUDGET_BOUNDS[cid]
                if not (lo <= bid_f <= hi):
                    errors.append(f"cropBudgets '{cid}' currentBid={bid_f} out of range [{lo}, {hi}].")
            if cid in pdq_avgs and pdq_avgs[cid] > 0:
                diff_pct = abs(bid_f - pdq_avgs[cid]) / pdq_avgs[cid] * 100.0
                if diff_pct > 15.0:
                    errors.append(
                        f"cropBudgets '{cid}' currentBid (${bid_f:.2f}) diverges {diff_pct:.1f}% "
                        f"from PDQ 4-quadrant avg (${pdq_avgs[cid]:.2f})."
                    )

    # Rule 5 — Anomaly / Jump Guard vs Baseline
    base_ed = _extract_edition(baseline)
    if base_ed is not None:
        base_ice = ((base_ed.get("crops") or {}).get("iceFutures") or {}).get("contracts") or []
        if front_ice_cad_tonne is not None and base_ice and isinstance(base_ice[0], dict):
            _check_jump(
                "ICE front canola ($/t)",
                base_ice[0].get("cadTonne"),
                front_ice_cad_tonne,
                errors,
                warnings,
                allow_large_move,
            )

        base_quads = ((base_ed.get("crops") or {}).get("pdqRegional") or {}).get("quadrants") or {}
        curr_quads = (pdq or {}).get("quadrants") or {} if isinstance(pdq, dict) else {}
        for qk in ("nw", "sw", "ne", "se"):
            bq = base_quads.get(qk) or {}
            cq = curr_quads.get(qk) or {}
            for field in ("canolaBu", "cwrsBu", "cwadBu", "peasBu"):
                _check_jump(
                    f"PDQ {qk}.{field}",
                    bq.get(field),
                    cq.get(field),
                    errors,
                    warnings,
                    allow_large_move,
                )

        base_cb_map = {
            c.get("id"): c.get("currentBid")
            for c in ((base_ed.get("cropBudgets") or {}).get("crops") or [])
            if isinstance(c, dict) and c.get("id")
        }
        for c in cb_crops or []:
            if isinstance(c, dict) and c.get("id") in base_cb_map:
                _check_jump(
                    f"cropBudgets.{c['id']}.currentBid",
                    base_cb_map[c["id"]],
                    c.get("currentBid"),
                    errors,
                    warnings,
                    allow_large_move,
                )

    return errors, warnings


def _load_git_baseline(git_ref: str) -> dict | None:
    try:
        proc = subprocess.run(
            ["git", "-C", str(SITE_DIR), "show", f"{git_ref}:data/editions.json"],
            check=True,
            capture_output=True,
            text=True,
        )
        return _extract_edition(json.loads(proc.stdout))
    except (subprocess.SubprocessError, ValueError) as exc:
        print(f"WARNING: Could not load git baseline '{git_ref}': {exc}", file=sys.stderr)
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch live SK market feeds and run hard verification checks.")
    parser.add_argument("--target", type=Path, default=DEFAULT_EDITIONS, help="Edition or editions.json path.")
    parser.add_argument("--baseline", type=Path, default=None, help="Optional baseline JSON file for >15%% jump checks.")
    parser.add_argument("--baseline-git", type=str, default=None, help="Git ref (e.g. HEAD) for baseline jump checks.")
    parser.add_argument("--allow-large-move", action="store_true", help="Downgrade >15%% jumps to warnings after 2-source check.")
    parser.add_argument("--fetch-live", action="store_true", help="Fetch live BoC Valet FX/rates and SLS market report.")
    parser.add_argument("--verify", action="store_true", help="Verify market integrity gate on target edition.")
    args = parser.parse_args()

    run_verify = args.verify or not args.fetch_live

    if args.fetch_live:
        live = fetch_live_sources()
        print(json.dumps(live, indent=2, ensure_ascii=False))

    if run_verify:
        if not args.target.exists():
            print(f"ERROR: Target not found: {args.target}", file=sys.stderr)
            return 1
        target_data = json.loads(args.target.read_text(encoding="utf-8"))
        edition = _extract_edition(target_data)
        baseline = None
        if args.baseline:
            baseline = _extract_edition(json.loads(args.baseline.read_text(encoding="utf-8")))
        elif args.baseline_git:
            baseline = _load_git_baseline(args.baseline_git)
        elif isinstance(target_data, list) and len(target_data) > 1:
            baseline = target_data[1]

        errs, warns = verify_market_integrity(edition, baseline=baseline, allow_large_move=args.allow_large_move)
        for w in warns:
            print(f"WARNING: {w}", file=sys.stderr)
        if errs:
            print("MARKET GATE FAILED:", file=sys.stderr)
            for e in errs:
                print(f"  - {e}", file=sys.stderr)
            return 1

        meta = (edition or {}).get("meta") or {}
        print(
            f"MARKET GATE PASSED: Issue #{meta.get('issueNumber', '?')} ({meta.get('id', '?')}) — "
            f"{len(((edition or {}).get('crops') or {}).get('rows') or [])} crop rows, "
            f"{len((((edition or {}).get('crops') or {}).get('pdqRegional') or {}).get('quadrants') or {})} PDQ quadrants, "
            f"{len(warns)} warning(s)."
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
