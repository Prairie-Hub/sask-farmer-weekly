#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Validate, publish, and bundle Baler Twine editions into data/editions.json and the standalone website artifact."""

from __future__ import annotations

import argparse
import base64
from datetime import datetime, timezone
import html as html_lib
import io
import json
import os
from pathlib import Path
import re
import sys

from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from verify_markets import verify_market_integrity
from verify_links import verify_edition_links, verify_repo_links
from db_store import sync_editions_to_db

SITE_DIR = Path(__file__).resolve().parent.parent
SITE_URL = "https://balertwine.ca/"
DEFAULT_TARGET = SITE_DIR / "data" / "editions.json"
ARTIFACT_HTML = Path(
    os.environ.get("BALERTWINE_ARTIFACT_HTML", "").strip()
    or (SITE_DIR / "dist" / "baler_twine_website.html")
)

REQUIRED_KEYS = (
    "meta",
    "issue_date",
    "boc_policy_rate",
    "prime_rate",
    "cad_usd",
    "ice_canola_par",
    "sk_diesel",
    "weather_alerts",
    "macroTicker",
    "topFive",
    "weeklyCalls",
    "weather",
    "inputBaselines",
    "cropBudgets",
    "rentalRates",
    "equipment",
    "checklist",
    "crops",
    "livestock",
    "inputs",
    "deadlines",
    "grants",
    "policyAlerts",
    "globalNews",
    "events",
    "mainWebsites",
)

FORBIDDEN_INTERNAL_PATTERNS = (
    ("trigger key", re.compile(r'"triggerId"', re.I)),
    ("temp edition path", re.compile(r"/tmp/new_edition", re.I)),
    ("UUID literal", re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)),
    ("automation prompt text", re.compile(r"Scheduled weekly auto-update", re.I)),
)

DATE_ID_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _is_num(val: object) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool)


def load_json(path: Path) -> object:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def validate_edition(
    edition: object,
    baseline: object = None,
    allow_large_move: bool = False,
) -> list[str]:
    errors: list[str] = []
    if not isinstance(edition, dict):
        return ["Edition must be a JSON object."]

    # Anti-leak gate: ensure no internal automation metadata or prompts enter public editions.json
    if "scheduler" in edition:
        errors.append("Forbidden key 'scheduler' must not appear in public edition JSON.")
    serialized = json.dumps(edition, ensure_ascii=False)
    for label, pat in FORBIDDEN_INTERNAL_PATTERNS:
        if pat.search(serialized):
            errors.append(f"Forbidden internal {label} found in edition JSON.")

    for key in REQUIRED_KEYS:
        if key not in edition:
            errors.append(f"Missing required key: '{key}'")

    meta = edition.get("meta")
    ed_id = ""
    if not isinstance(meta, dict):
        errors.append("'meta' must be an object.")
    else:
        ed_id = meta.get("id", "")
        if not isinstance(ed_id, str) or not DATE_ID_RE.match(ed_id):
            errors.append("'meta.id' must be YYYY-MM-DD.")
        for field in ("weekLabel", "seasonLabel", "headline", "deck"):
            if not isinstance(meta.get(field), str) or not meta.get(field, "").strip():
                errors.append(f"'meta.{field}' must be a non-empty string.")

    # Single-source-of-truth top-level fields
    issue_date = edition.get("issue_date")
    if not isinstance(issue_date, str) or not DATE_ID_RE.match(issue_date):
        errors.append("'issue_date' must be YYYY-MM-DD.")
    elif ed_id and issue_date != ed_id:
        errors.append(f"'issue_date' ({issue_date}) must match 'meta.id' ({ed_id}).")

    boc_pol = edition.get("boc_policy_rate")
    if not isinstance(boc_pol, dict) or not _is_num(boc_pol.get("rate")):
        errors.append("'boc_policy_rate.rate' must be numeric.")

    prime = edition.get("prime_rate")
    if not isinstance(prime, dict) or not (_is_num(prime.get("rate")) and _is_num(prime.get("locRate"))):
        errors.append("'prime_rate' must provide numeric 'rate' and 'locRate'.")

    fx = edition.get("cad_usd")
    if not isinstance(fx, dict) or not (_is_num(fx.get("cadPerUsd")) and _is_num(fx.get("usdPerCad"))):
        errors.append("'cad_usd' must provide numeric 'cadPerUsd' and 'usdPerCad'.")

    icp = edition.get("ice_canola_par")
    if not isinstance(icp, dict) or not _is_num(icp.get("futuresCadTonne")):
        errors.append("'ice_canola_par.futuresCadTonne' must be numeric.")

    skd = edition.get("sk_diesel")
    if not isinstance(skd, dict) or not _is_num(skd.get("retailCadLitre")):
        errors.append("'sk_diesel.retailCadLitre' must be numeric.")

    wa = edition.get("weather_alerts")
    if not isinstance(wa, dict) or not str(wa.get("headline") or "").strip() or not str(wa.get("summary") or "").strip():
        errors.append("'weather_alerts' must provide non-empty 'headline' and 'summary'.")

    # Non-empty top-level lists
    for list_key in (
        "macroTicker",
        "topFive",
        "weeklyCalls",
        "checklist",
        "deadlines",
        "grants",
        "policyAlerts",
        "globalNews",
        "events",
        "mainWebsites",
    ):
        val = edition.get(list_key)
        if not isinstance(val, list) or len(val) == 0:
            errors.append(f"'{list_key}' must be a non-empty list.")

    # Strict nested table/grid arrays
    crops = edition.get("crops")
    if not isinstance(crops, dict):
        errors.append("'crops' must be an object.")
    else:
        for sub_list in ("rows", "carryPresets", "playbook"):
            if not isinstance(crops.get(sub_list), list) or len(crops[sub_list]) == 0:
                errors.append(f"'crops.{sub_list}' must be a non-empty list.")

    livestock = edition.get("livestock")
    if not isinstance(livestock, dict) or not isinstance(livestock.get("lpi"), dict):
        errors.append("'livestock' must contain 'lpi' object.")
    else:
        for sub_list in ("slsWeights", "benchmarks", "upcomingSales"):
            if not isinstance(livestock.get(sub_list), list) or len(livestock[sub_list]) == 0:
                errors.append(f"'livestock.{sub_list}' must be a non-empty list.")

    inputs = edition.get("inputs")
    if not isinstance(inputs, dict):
        errors.append("'inputs' must be an object.")
    else:
        for sub_list in ("pulseCards", "promos"):
            if not isinstance(inputs.get(sub_list), list) or len(inputs[sub_list]) == 0:
                errors.append(f"'inputs.{sub_list}' must be a non-empty list.")

    w = edition.get("weather")
    if not isinstance(w, dict) or not isinstance(w.get("seasonal"), dict):
        errors.append("'weather' must contain 'seasonal' object.")
    else:
        w_regions = w.get("regions")
        if not isinstance(w_regions, list) or len(w_regions) == 0:
            errors.append("'weather.regions' must be a non-empty list.")
        else:
            seen_zones = {r.get("zone") for r in w_regions if isinstance(r, dict)}
            missing_z = {"brown", "dark_brown", "black"} - seen_zones
            if missing_z:
                errors.append(f"'weather.regions' missing soil zone coverage: {sorted(missing_z)}")
        if not isinstance(w.get("farmActions"), list) or len(w["farmActions"]) == 0:
            errors.append("'weather.farmActions' must be a non-empty list.")

    ib = edition.get("inputBaselines")
    if not isinstance(ib, dict):
        errors.append("'inputBaselines' must be an object.")
    else:
        for sub_list in ("fertilizers", "perAcreBaselines"):
            if not isinstance(ib.get(sub_list), list) or len(ib[sub_list]) == 0:
                errors.append(f"'inputBaselines.{sub_list}' must be a non-empty list.")

    cb = edition.get("cropBudgets")
    if not isinstance(cb, dict) or not isinstance(cb.get("crops"), list) or len(cb["crops"]) == 0:
        errors.append("'cropBudgets.crops' must be a non-empty list.")

    eq = edition.get("equipment")
    if not isinstance(eq, dict):
        errors.append("'equipment' must be an object.")
    else:
        if not isinstance(eq.get("pulseCards"), list) or len(eq["pulseCards"]) == 0:
            errors.append("'equipment.pulseCards' must be a non-empty list.")
        if not isinstance(eq.get("auctions"), list) or len(eq["auctions"]) == 0:
            errors.append("'equipment.auctions' must be a non-empty list.")
        if not isinstance(eq.get("rows"), list) or len(eq["rows"]) == 0:
            errors.append("'equipment.rows' must be a non-empty list.")
        else:
            for r in eq["rows"]:
                low, avg, high = r.get("low"), r.get("avg"), r.get("high")
                if not (_is_num(low) and _is_num(avg) and _is_num(high) and low <= avg <= high):
                    errors.append(f"'equipment' row '{r.get('name', '?')}' must satisfy low <= avg <= high.")
        dealers = eq.get("dealerships")
        if not isinstance(dealers, list) or len(dealers) == 0:
            errors.append("'equipment.dealerships' must be a non-empty list.")
        else:
            for d in dealers:
                if not isinstance(d, dict) or not d.get("name") or not d.get("websiteUrl") or not d.get("listingsUrl"):
                    errors.append(f"'equipment.dealerships' entry '{d.get('name', '?') if isinstance(d, dict) else '?'}' must include name, websiteUrl, and listingsUrl.")

    rr = edition.get("rentalRates")
    if not isinstance(rr, dict):
        errors.append("'rentalRates' must be an object.")
    else:
        if not isinstance(rr.get("machineryRentals"), list) or len(rr["machineryRentals"]) == 0:
            errors.append("'rentalRates.machineryRentals' must be a non-empty list.")
        zones = rr.get("zones")
        if not isinstance(zones, list) or len(zones) == 0:
            errors.append("'rentalRates.zones' must be a non-empty list.")
        else:
            seen_rz = {z.get("zone") for z in zones if isinstance(z, dict)}
            missing_rz = {"brown", "dark_brown", "black"} - seen_rz
            if missing_rz:
                errors.append(f"'rentalRates.zones' missing soil zone coverage: {sorted(missing_rz)}")
            for z in zones:
                r_low, r_avg, r_high = z.get("rentLow"), z.get("rentAvg"), z.get("rentHigh")
                if not (_is_num(r_low) and _is_num(r_avg) and _is_num(r_high) and r_low <= r_avg <= r_high):
                    errors.append(f"'rentalRates' zone '{z.get('zone', '?')}' must satisfy rentLow <= rentAvg <= rentHigh.")

    if isinstance(crops, dict) and (crops.get("pdqRegional") is not None or crops.get("iceFutures") is not None):
        m_errs, _ = verify_market_integrity(edition, baseline=baseline, allow_large_move=allow_large_move)
        errors.extend(m_errs)

    l_errs, _, _ = verify_edition_links(edition, live=False)
    errors.extend(l_errs)

    return errors


def atomic_write_text(target: Path, content: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_name(f".{target.name}.{os.getpid()}.tmp")
    with tmp_path.open("w", encoding="utf-8") as fh:
        fh.write(content)
    os.replace(tmp_path, target)


def atomic_write_json(target: Path, data: object) -> None:
    atomic_write_text(target, json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def validate_archive(target: Path, offline: bool = False) -> int:
    if not target.exists():
        print(f"ERROR: Target file not found: {target}", file=sys.stderr)
        return 1
    archive = load_json(target)
    if not isinstance(archive, list) or len(archive) == 0:
        print("ERROR: editions.json must be a non-empty JSON array.", file=sys.stderr)
        return 1

    seen_ids: set[str] = set()
    for idx, edition in enumerate(archive):
        errs = validate_edition(edition)
        if errs:
            print(f"ERROR in edition index {idx}: " + "; ".join(errs), file=sys.stderr)
            return 1
        ed_id = edition["meta"]["id"]
        if ed_id in seen_ids:
            print(f"ERROR: Duplicate edition id '{ed_id}'", file=sys.stderr)
            return 1
        seen_ids.add(ed_id)

    link_errs, link_warns, link_summary = verify_repo_links(editions_path=target, live=not offline)
    for w in link_warns:
        print(f"WARNING: {w}", file=sys.stderr)
    if link_errs:
        print("ERROR in link credibility gate:\n  - " + "\n  - ".join(link_errs), file=sys.stderr)
        return 1

    latest = archive[0]["meta"]
    print(
        f"VALID: {len(archive)} edition(s) in {target}. "
        f"Latest = Issue #{latest.get('issueNumber', '?')} ({latest['id']} — {latest['weekLabel']}); "
        f"links={link_summary['uniqueUrls']} verified"
    )
    return 0


def replace_element_inner_html(doc: str, elem_id: str, new_text: str) -> str:
    if not new_text:
        return doc
    pattern = re.compile(
        rf'(<(?P<tag>span|h1|h2|h3|p|figcaption)\b[^>]*\bid="{re.escape(elem_id)}"[^>]*>)[\s\S]*?(</(?P=tag)>)'
    )
    escaped = html_lib.escape(str(new_text), quote=False)
    updated, count = pattern.subn(lambda m: f"{m.group(1)}{escaped}{m.group(3)}", doc, count=1)
    if count != 1:
        raise RuntimeError(f"Expected 1 element with id='{elem_id}' in index.html, found {count}")
    return updated


def replace_tbody_html(doc: str, tbody_id: str, rows_html: str) -> str:
    pattern = re.compile(
        rf'(<tbody\b[^>]*\bid="{re.escape(tbody_id)}"[^>]*>)[\s\S]*?(</tbody>)'
    )
    updated, count = pattern.subn(lambda m: f"{m.group(1)}{rows_html}{m.group(2)}", doc, count=1)
    if count != 1:
        raise RuntimeError(f"Expected 1 tbody with id='{tbody_id}' in index.html, found {count}")
    return updated


def _esc(val: object) -> str:
    return html_lib.escape(str(val if val is not None else ""), quote=True)


def _tone_cls(tone: object) -> str:
    if tone == "success":
        return "badge-success"
    if tone == "warning":
        return "badge-warning"
    if tone == "error":
        return "badge-error"
    if tone == "primary":
        return "badge-primary"
    return "badge-neutral"


def _fmt_cad(val: object) -> str:
    try:
        return f"${int(round(float(val))):,}"
    except (TypeError, ValueError):
        return "n/a"


def _prerender_tables(doc: str, latest: dict) -> str:
    # 1. crops-tbody
    crops_rows = (latest.get("crops") or {}).get("rows") or []
    crops_html = "".join(
        f"<tr><td><strong>{_esc(r.get('crop'))}</strong></td>"
        f'<td class="mono"><div>{_esc(r.get("bid"))}</div></td>'
        f"<td><div>{_esc(r.get('basisNote'))}</div></td>"
        f'<td><span class="badge {_tone_cls(r.get("tone"))}" style="margin-bottom:4px;">{_esc(r.get("signal"))}</span><div>{_esc(r.get("advice"))}</div></td></tr>'
        for r in crops_rows
    )
    doc = replace_tbody_html(doc, "crops-tbody", crops_html)

    # 2. sls-weights-tbody
    sls_rows = (latest.get("livestock") or {}).get("slsWeights") or []
    sls_html = "".join(
        f"<tr><td><strong>{_esc(w.get('weight'))}</strong></td>"
        f'<td class="mono num-col">{_esc(w.get("steers"))}</td>'
        f'<td class="mono num-col">{_esc(w.get("heifers"))}</td></tr>'
        for w in sls_rows
    )
    doc = replace_tbody_html(doc, "sls-weights-tbody", sls_html)

    # 3. fertilizers-tbody
    fert_rows = (latest.get("inputBaselines") or {}).get("fertilizers") or []
    fert_html = "".join(
        f"<tr><td><strong>{_esc(f.get('nutrient'))}</strong></td>"
        f'<td class="mono">{_esc(f.get("usdShortTon"))}</td>'
        f'<td class="mono"><strong>{_esc(f.get("estCadTonne"))}</strong></td>'
        f'<td><span class="badge {_tone_cls(f.get("tone"))}">{_esc(f.get("yoy"))}</span></td>'
        f"<td>{_esc(f.get('expectation'))}</td></tr>"
        for f in fert_rows
    )
    doc = replace_tbody_html(doc, "fertilizers-tbody", fert_html)

    # 4. promos-tbody
    promo_rows = (latest.get("inputs") or {}).get("promos") or []
    promo_html = "".join(
        f"<tr><td><strong>{_esc(p.get('program'))}</strong></td>"
        f'<td class="mono">{_esc(p.get("window"))}</td>'
        f"<td>{_esc(p.get('offer'))}</td><td>{_esc(p.get('tip'))}</td></tr>"
        for p in promo_rows
    )
    doc = replace_tbody_html(doc, "promos-tbody", promo_html)

    # 5. equipment-rentals-tbody
    mach_rows = (latest.get("rentalRates") or {}).get("machineryRentals") or []
    mach_html = "".join(
        f"<tr><td><strong>{_esc(m.get('operation'))}</strong></td>"
        f'<td class="mono">{_esc(m.get("brownLow"))}</td>'
        f'<td class="mono your-zone-col"><strong>{_esc(m.get("darkBrownMid"))}</strong></td>'
        f'<td class="mono">{_esc(m.get("blackHigh"))}</td>'
        f'<td class="mono">{_esc(m.get("hourly"))}</td>'
        f"<td>{_esc(m.get('note'))}</td></tr>"
        for m in mach_rows
    )
    doc = replace_tbody_html(doc, "equipment-rentals-tbody", mach_html)

    # 6. equipment-prices-tbody
    eq_rows = (latest.get("equipment") or {}).get("rows") or []
    eq_html = "".join(
        f"<tr><td><strong>{_esc(r.get('name'))}</strong><span class=\"price-sub\">{_esc(r.get('models'))}</span></td>"
        f'<td class="mono"><strong>{_fmt_cad(r.get("low"))}</strong></td>'
        f'<td class="mono"><strong>{_fmt_cad(r.get("avg"))}</strong></td>'
        f'<td class="mono"><strong>{_fmt_cad(r.get("high"))}</strong></td>'
        f'<td><span class="badge {_tone_cls(r.get("tone"))}">{_esc(r.get("trend"))}</span><div>{_esc(r.get("advice"))}</div></td></tr>'
        for r in eq_rows
    )
    doc = replace_tbody_html(doc, "equipment-prices-tbody", eq_html)

    # 7. dealership-prices-tbody
    dealers = (latest.get("equipment") or {}).get("dealerships") or []
    dealer_html = "".join(
        f"<tr><td><strong>{_esc(d.get('name'))}</strong><span class=\"price-sub\">{_esc(d.get('locations'))}</span></td>"
        f'<td><strong class="mono">{_esc(d.get("combinesRange"))}</strong></td>'
        f'<td><strong class="mono">{_esc(d.get("tractorsRange"))}</strong></td>'
        f"<td>{_esc(d.get('otherNote'))}</td>"
        f'<td><a class="source-pill" href="{_esc(d.get("websiteUrl"))}" target="_blank" rel="noopener noreferrer">Dealer Site &#8599;</a></td></tr>'
        for d in dealers
    )
    doc = replace_tbody_html(doc, "dealership-prices-tbody", dealer_html)

    # 8. deadlines-tbody
    deadlines = latest.get("deadlines") or []
    dl_html = "".join(
        f'<tr><td class="mono">{_esc(d.get("label"))}</td>'
        f'<td><span class="badge badge-neutral">{_esc(d.get("date"))}</span></td>'
        f"<td><strong>{_esc(d.get('program'))}</strong></td>"
        f"<td>{_esc(d.get('action'))}</td></tr>"
        for d in deadlines
    )
    doc = replace_tbody_html(doc, "deadlines-tbody", dl_html)

    # 9. grants-tbody
    grants = latest.get("grants") or []
    grants_html = "".join(
        f"<tr><td><strong>{_esc(g.get('program'))}</strong></td>"
        f'<td><span class="badge {_tone_cls(g.get("tone"))}">{_esc(g.get("status"))}</span></td>'
        f"<td>{_esc(g.get('benefit'))}</td><td>{_esc(g.get('rules'))}</td></tr>"
        for g in grants
    )
    doc = replace_tbody_html(doc, "grants-tbody", grants_html)
    return doc


def sync_weekly_issue_and_inline(archive: list[dict]) -> None:
    if not archive or not isinstance(archive[0], dict):
        return
    latest = archive[0]
    atomic_write_json(SITE_DIR / "data" / "weekly-issue.json", latest)

    app_path = SITE_DIR / "app.js"
    if not app_path.exists():
        return
    src = app_path.read_text(encoding="utf-8")
    start_marker = "  const INLINE_WEEKLY_ISSUE = "
    end_marker = (
        "\n\n  // Graceful sunset redirect"
        if "\n\n  // Graceful sunset redirect" in src
        else "\n\n  // Anti-iframe / clickjacking guard"
    )
    if start_marker not in src or end_marker not in src:
        return
    s_idx = src.index(start_marker)
    e_idx = src.index(end_marker, s_idx)
    weekly_js = json.dumps(latest, ensure_ascii=False, indent=2)
    weekly_js_indented = "\n".join(
        ("  " + line if i > 0 else line) for i, line in enumerate(weekly_js.splitlines())
    )
    atomic_write_text(app_path, src[:s_idx] + start_marker + weekly_js_indented + ";" + src[e_idx:])


def sync_seo_files(archive: list[dict]) -> None:
    if not archive or not isinstance(archive[0], dict):
        return
    latest = archive[0]
    meta = latest.get("meta") or {}
    weather = latest.get("weather") or {}
    wa = latest.get("weather_alerts") or {}

    raw_id = str(latest.get("issue_date") or meta.get("id") or "")
    lastmod = raw_id if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_id) else datetime.now(timezone.utc).strftime("%Y-%m-%d")

    sync_weekly_issue_and_inline(archive)

    seo_entries: list[dict] = []
    extra_paths: list[str] = []
    try:
        import sys as _sys
        if str(SITE_DIR / "scripts") not in _sys.path:
            _sys.path.insert(0, str(SITE_DIR / "scripts"))
        import build_seo_pages  # type: ignore
        built_paths = build_seo_pages.build_all(SITE_DIR) or []
        seo_entries = list(build_seo_pages.SEO_PAGE_PATHS)
        known = {e["path"] for e in seo_entries}
        extra_paths = [p for p in built_paths if p not in known]
    except Exception as exc:
        print(f"WARN: build_seo_pages failed: {exc}")

    base_url = SITE_URL.rstrip("/")
    url_blocks: list[str] = []
    for entry in seo_entries:
        url_blocks.append(
            "  <url>\n"
            f"    <loc>{base_url}{entry['path']}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>{entry['changefreq']}</changefreq>\n"
            f"    <priority>{entry['priority']}</priority>\n"
            "  </url>"
        )
    for ep in extra_paths:
        url_blocks.append(
            "  <url>\n"
            f"    <loc>{base_url}{ep}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            "    <changefreq>monthly</changefreq>\n"
            "    <priority>0.7</priority>\n"
            "  </url>"
        )
    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(url_blocks)
        + "\n</urlset>\n"
    )
    atomic_write_text(SITE_DIR / "sitemap.xml", sitemap_xml)

    index_path = SITE_DIR / "index.html"
    doc = index_path.read_text(encoding="utf-8")
    doc = re.sub(r'("dateModified"\s*:\s*")\d{4}-\d{2}-\d{2}(")', rf"\g<1>{lastmod}\g<2>", doc)

    issue_num = meta.get("issueNumber")
    week_label = meta.get("weekLabel") or ""
    issue_str = f"Issue #{issue_num} · {week_label}" if issue_num and week_label else week_label

    meta_images = meta.get("images") if isinstance(meta.get("images"), dict) else {}
    weather_img_cap = (
        (meta_images.get("weather") or {}).get("caption")
        or (meta_images.get("weather") or {}).get("theme")
        or wa.get("badge")
        or ""
    )
    news_img_cap = (
        (meta_images.get("weather_news") or {}).get("caption")
        or (meta_images.get("weather_news") or {}).get("theme")
        or ((latest.get("globalNews") or [{}])[0].get("title") or "")
    )

    updates = [
        ("zone-summary-issue-badge", issue_str),
        ("zone-summary-alert-badge", wa.get("badge") or "Env. Canada SK"),
        ("hero-issue", issue_str),
        ("hero-season", meta.get("seasonLabel") or ""),
        ("hero-headline", meta.get("headline") or ""),
        ("hero-deck", meta.get("deck") or ""),
        ("hero-caption", meta.get("heroCaption") or ""),
        ("weather-banner-caption", weather_img_cap),
        ("weather-news-caption", news_img_cap),
        ("weather-alert-title", wa.get("headline") or weather.get("alertTitle") or ""),
        ("weather-alert-summary", wa.get("summary") or weather.get("alertBody") or ""),
    ]
    for elem_id, text in updates:
        if text:
            doc = replace_element_inner_html(doc, elem_id, text)

    doc = _prerender_tables(doc, latest)
    doc = _sync_editorial_images(doc, latest, lastmod)
    def _asset_ver_for(rel_path: str) -> str:
        p = index_path.parent / rel_path
        if p.is_file():
            import hashlib
            h = hashlib.sha256(p.read_bytes()).hexdigest()[:8]
            return f"{lastmod}-{h}"
        return f"{lastmod}-baler-ai"

    doc = re.sub(r'(href="\./styles\.css)(?:\?[^"]*)?(")', rf'\g<1>?v={_asset_ver_for("styles.css")}\g<2>', doc, count=1)
    doc = re.sub(r'(href="\./modern-prairie\.css)(?:\?[^"]*)?(")', rf'\g<1>?v={_asset_ver_for("modern-prairie.css")}\g<2>', doc, count=1)
    doc = re.sub(r'(src="\./app\.js)(?:\?[^"]*)?(")', rf'\g<1>?v={_asset_ver_for("app.js")}\g<2>', doc, count=1)
    doc = re.sub(r'(src="\./modern-prairie\.js)(?:\?[^"]*)?(")', rf'\g<1>?v={_asset_ver_for("modern-prairie.js")}\g<2>', doc, count=1)
    for lib_name in ("economics.js", "market-adapters.js", "baler-ai.js"):
        doc = re.sub(
            rf'(src="\./lib/{re.escape(lib_name)})(?:\?[^"]*)?(")',
            rf'\g<1>?v={_asset_ver_for("lib/" + lib_name)}\g<2>',
            doc,
            count=1,
        )
    for asset_js in ("crop_units.js", "equipment_npv.js"):
        doc = re.sub(
            rf'(src="\./assets/js/{re.escape(asset_js)})(?:\?[^"]*)?(")',
            rf'\g<1>?v={_asset_ver_for("assets/js/" + asset_js)}\g<2>',
            doc,
            count=1,
        )
    atomic_write_text(index_path, doc)


EDITORIAL_IMAGE_SLOTS = {
    "summary": "summary-prairie-sk.jpg",
    "hero": "hero-prairie.jpg",
    "checklist": "checklist-farm-desk.jpg",
    "weather": "weather-sk-outlook.jpg",
    "weather_news": "weather-weekly-news.jpg",
    "markets": "markets-grain-cattle.jpg",
    "inputs": "inputs-seeding-sk.jpg",
    "equipment": "equipment-iron-sk.jpg",
    "grants": "grants-policy-sk.jpg",
    "events": "events-agshow-sk.jpg",
    "websites": "websites-portals-sk.jpg",
}


def _sync_editorial_images(doc: str, latest: dict, lastmod: str) -> str:
    meta = latest.get("meta") or {}
    meta_images = meta.get("images") if isinstance(meta.get("images"), dict) else {}
    version = str(meta_images.get("version") or lastmod or "").strip()

    hist_slots: dict[str, dict] = {}
    hist_path = SITE_DIR / "data" / "image_history.json"
    if hist_path.exists():
        try:
            hist = load_json(hist_path)
            ed_id = str(meta.get("id") or lastmod or "")
            issues = hist.get("issues") if isinstance(hist, dict) else []
            match = next((e for e in (issues or []) if isinstance(e, dict) and e.get("issueId") == ed_id), None)
            if not match and issues:
                match = issues[0]
            if isinstance(match, dict) and isinstance(match.get("slots"), dict):
                hist_slots = match["slots"]
        except (ValueError, OSError):
            hist_slots = {}

    for slot, filename in EDITORIAL_IMAGE_SLOTS.items():
        alt_text = ""
        if isinstance(meta_images.get(slot), dict):
            alt_text = str(meta_images[slot].get("alt") or "").strip()
        if not alt_text and isinstance(hist_slots.get(slot), dict):
            alt_text = str(hist_slots[slot].get("alt") or "").strip()

        img_re = re.compile(
            rf'(<img\b[^>]*\bsrc=")\./assets/{re.escape(filename)}(?:\?[^"]*)?("[^>]*>)'
        )

        def _rewrite_img(m: re.Match[str], fn: str = filename, ver: str = version, new_alt: str = alt_text) -> str:
            tag = f"{m.group(1)}./assets/{fn}?v={_esc(ver)}{m.group(2)}" if ver else m.group(0)
            if new_alt:
                tag = re.sub(r'(\balt=")[^"]*(")', lambda am: f"{am.group(1)}{_esc(new_alt)}{am.group(2)}", tag, count=1)
            return tag

        doc, count = img_re.subn(_rewrite_img, doc)
        if count < 1:
            raise RuntimeError(f"Expected >=1 <img> with src='./assets/{filename}' in index.html, found {count}")

    return doc


def build_standalone_artifact(target_editions: Path = DEFAULT_TARGET, out_path: Path = ARTIFACT_HTML) -> None:
    html = (SITE_DIR / "index.html").read_text(encoding="utf-8")
    css = (SITE_DIR / "styles.css").read_text(encoding="utf-8")
    js = (SITE_DIR / "app.js").read_text(encoding="utf-8")
    leaflet_css_path = SITE_DIR / "assets" / "vendor" / "leaflet.min.css"
    leaflet_js_path = SITE_DIR / "assets" / "vendor" / "leaflet.min.js"
    if not leaflet_css_path.exists() or not leaflet_js_path.exists():
        raise RuntimeError(f"Vendored Leaflet assets missing in {SITE_DIR / 'assets' / 'vendor'}")
    leaflet_css = leaflet_css_path.read_text(encoding="utf-8")
    leaflet_js = leaflet_js_path.read_text(encoding="utf-8")
    editions = load_json(target_editions)

    asset_specs = {
        "baler-twine-logo.png": ((640, 180), 95),
        "summary-prairie-sk.jpg": ((720, 405), 72),
        "hero-prairie.jpg": ((960, 540), 78),
        "checklist-farm-desk.jpg": ((720, 405), 72),
        "weather-sk-outlook.jpg": ((720, 405), 72),
        "weather-weekly-news.jpg": ((720, 405), 72),
        "markets-grain-cattle.jpg": ((800, 450), 74),
        "inputs-seeding-sk.jpg": ((800, 450), 74),
        "equipment-iron-sk.jpg": ((800, 450), 74),
        "grants-policy-sk.jpg": ((720, 405), 72),
        "events-agshow-sk.jpg": ((720, 405), 72),
        "websites-portals-sk.jpg": ((720, 405), 72),
    }

    # Remove external Google Fonts links so CSP inside the artifact iframe stays clean
    html = re.sub(r'<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*', "", html)

    html, lcss_count = re.subn(
        r'<link\s+rel="stylesheet"\s+href="\./assets/vendor/leaflet\.min\.css(?:\?[^"]*)?"\s*/?>',
        lambda _: f"<style>\n{leaflet_css}\n</style>",
        html,
        count=1,
    )
    if lcss_count != 1:
        raise RuntimeError("Could not locate Leaflet CSS link in index.html")

    html, css_count = re.subn(
        r'<link\s+rel="stylesheet"\s+href="\./styles\.css(?:\?[^"]*)?"\s*/?>',
        lambda _: f"<style>\n{css}\n</style>",
        html,
        count=1,
    )
    if css_count != 1:
        raise RuntimeError("Could not locate stylesheet link in index.html")

    mp_css_path = SITE_DIR / "modern-prairie.css"
    if mp_css_path.exists():
        mp_css = mp_css_path.read_text(encoding="utf-8")
        html = re.sub(
            r'<link\s+rel="stylesheet"\s+href="(?:\./)?modern-prairie\.css(?:\?[^"]*)?"\s*/?>',
            lambda _: f"<style>\n{mp_css}\n</style>",
            html,
            count=1,
        )

    html, ljs_count = re.subn(
        r'<script\s+src="\./assets/vendor/leaflet\.min\.js(?:\?[^"]*)?"></script>',
        lambda _: f"<script>\n{leaflet_js}\n</script>",
        html,
        count=1,
    )
    if ljs_count != 1:
        raise RuntimeError("Could not locate Leaflet JS script tag in index.html")

    bundle_js_paths = [
        "assets/js/cab_pwa.js",
        "lib/economics.js",
        "lib/market-adapters.js",
        "assets/js/crop_units.js",
        "assets/js/equipment_npv.js",
        "lib/baler-ai.js",
        "modern-prairie.js",
    ]
    for rel_js in bundle_js_paths:
        ajs_path = SITE_DIR / rel_js
        if ajs_path.exists():
            ajs_src = ajs_path.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
            html = re.sub(
                rf'<script\s+src="(?:\./)?{re.escape(rel_js)}(?:\?[^"]*)?"(?:\s+defer)?></script>',
                lambda _, s=ajs_src: f"<script>\n{s}\n</script>",
                html,
                count=1,
            )

    for raw_ref in re.findall(r'src="\./assets/([^"]+)"', html):
        fname = raw_ref.split("?", 1)[0]
        if fname.endswith(".js"):
            continue
        src_path = SITE_DIR / "assets" / fname
        if not src_path.exists():
            raise RuntimeError(f"Referenced asset not found: {src_path}")
        size, quality = asset_specs.get(fname, ((800, 450), 74))
        with Image.open(src_path) as im:
            buf = io.BytesIO()
            if src_path.suffix.lower() == ".png":
                rgba = im.convert("RGBA")
                rgba.thumbnail(size, Image.Resampling.LANCZOS)
                rgba.save(buf, format="PNG", optimize=True)
                mime = "image/png"
            else:
                rgb = im.convert("RGB").resize(size, Image.Resampling.LANCZOS)
                rgb.save(buf, format="JPEG", quality=quality, optimize=True)
                mime = "image/jpeg"
            b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        html = html.replace(f'src="./assets/{raw_ref}"', f'src="data:{mime};base64,{b64}"')

    if 'src="./assets/' in html:
        raise RuntimeError("Unbundled ./assets/ reference remained in standalone HTML artifact")

    safe_json = json.dumps(editions, ensure_ascii=False).replace("</", "<\\/")
    embedded_scripts = (
        f"<script>window.__EMBEDDED_EDITIONS__ = {safe_json};</script>\n"
        f"  <script>\n{js}\n  </script>"
    )
    html, app_count = re.subn(
        r'<script\s+src="\./app\.js(?:\?[^"]*)?"></script>',
        lambda _: embedded_scripts,
        html,
        count=1,
    )
    if app_count != 1:
        raise RuntimeError("Could not locate app.js script tag in index.html")

    if './assets/vendor/' in html:
        raise RuntimeError("Unbundled ./assets/vendor/ reference remained in standalone HTML artifact")

    atomic_write_text(out_path, html)
    size_kb = out_path.stat().st_size / 1024
    print(f"Built standalone artifact: {out_path} ({size_kb:.1f} KB)")


def verify_markets_cmd(target: Path, allow_large_move: bool = False) -> int:
    if not target.exists():
        print(f"ERROR: Target file not found: {target}", file=sys.stderr)
        return 1
    archive = load_json(target)
    if not isinstance(archive, list) or len(archive) == 0:
        print("ERROR: editions.json must be a non-empty JSON array.", file=sys.stderr)
        return 1
    baseline = archive[1] if len(archive) > 1 else None
    errs, warns = verify_market_integrity(archive[0], baseline=baseline, allow_large_move=allow_large_move)
    for w in warns:
        print(f"WARNING: {w}", file=sys.stderr)
    if errs:
        print("MARKET GATE FAILED:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    latest = archive[0].get("meta") or {}
    crops = archive[0].get("crops") or {}
    print(
        f"MARKET GATE PASSED: Issue #{latest.get('issueNumber', '?')} ({latest.get('id', '?')}) — "
        f"{len(crops.get('rows') or [])} crop rows, "
        f"{len(((crops.get('pdqRegional') or {}).get('quadrants') or {}))} PDQ quadrants, "
        f"{len(warns)} warning(s)."
    )
    return 0


def verify_links_cmd(target: Path, offline: bool = False) -> int:
    errs, warns, summary = verify_repo_links(editions_path=target, live=not offline)
    for w in warns:
        print(f"WARNING: {w}", file=sys.stderr)
    if errs:
        print("LINK CREDIBILITY GATE FAILED:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    mode = "OFFLINE STATIC" if offline else "LIVE + STATIC"
    print(
        f"LINK CREDIBILITY GATE PASSED ({mode}): {summary['uniqueUrls']} unique URLs "
        f"({summary['okCount']} HTTP 200/API OK, {summary['verifiedWafCount']} verified WAF, "
        f"{summary['failCount']} failed, {len(warns)} warning(s))."
    )
    return 0


def dry_run_cmd(edition_path: Path | None, target: Path, allow_large_move: bool = False, offline: bool = False) -> int:
    archive: list[dict] = []
    if target.exists():
        loaded = load_json(target)
        if not isinstance(loaded, list) or len(loaded) == 0:
            print(f"ERROR: Target {target} must be a non-empty JSON array.", file=sys.stderr)
            return 1
        archive = loaded

    if edition_path is not None:
        if not edition_path.exists():
            print(f"ERROR: Edition file not found: {edition_path}", file=sys.stderr)
            return 1
        candidate = load_json(edition_path)
        baseline = archive[0] if archive else None
    else:
        if not archive:
            print(f"ERROR: Target not found: {target}", file=sys.stderr)
            return 1
        candidate = archive[0]
        baseline = archive[1] if len(archive) > 1 else None

    errs = validate_edition(candidate, baseline=baseline, allow_large_move=allow_large_move)
    if not offline and isinstance(candidate, dict):
        l_errs, l_warns, _ = verify_edition_links(candidate, live=True)
        for w in l_warns:
            print(f"WARNING: {w}", file=sys.stderr)
        errs.extend(l_errs)
    if errs:
        print("DRY-RUN VALIDATION FAILED:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    meta = candidate.get("meta") or {}
    print(
        f"DRY-RUN PASSED: Issue #{meta.get('issueNumber', '?')} ({meta.get('id', '?')}) — "
        "schema, non-empty arrays, anti-leak check, market integrity gate, and link credibility gate all passed (no files modified)."
    )
    return 0


def publish(new_edition_path: Path, target: Path, allow_large_move: bool = False, offline: bool = False) -> int:
    if not new_edition_path.exists():
        print(f"ERROR: New edition file not found: {new_edition_path}", file=sys.stderr)
        return 1

    new_edition = load_json(new_edition_path)

    archive: list[dict] = []
    if target.exists():
        loaded = load_json(target)
        if not isinstance(loaded, list):
            print(f"ERROR: Existing target {target} is not a JSON array.", file=sys.stderr)
            return 1
        archive = loaded

    baseline = archive[0] if archive else None
    errs = validate_edition(
        new_edition,
        baseline=baseline,
        allow_large_move=allow_large_move,
    )
    if not offline and isinstance(new_edition, dict):
        l_errs, l_warns, _ = verify_edition_links(new_edition, live=True)
        for w in l_warns:
            print(f"WARNING: {w}", file=sys.stderr)
        errs.extend(l_errs)
    if errs:
        print("ERROR validating new edition:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1

    new_id = new_edition["meta"]["id"]
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    new_edition["meta"]["type"] = "structured"
    new_edition["meta"]["publishedAt"] = now_iso

    existing_idx = next(
        (i for i, item in enumerate(archive) if isinstance(item, dict) and item.get("meta", {}).get("id") == new_id),
        None,
    )

    if existing_idx is not None:
        if existing_idx != 0:
            print(
                f"ERROR: Refusing to overwrite archived edition '{new_id}' at index {existing_idx}. "
                "Archived editions (index 1+) are immutable.",
                file=sys.stderr,
            )
            return 1
        existing_num = archive[existing_idx].get("meta", {}).get("issueNumber")
        if isinstance(existing_num, int) and "issueNumber" not in new_edition["meta"]:
            new_edition["meta"]["issueNumber"] = existing_num
        elif not isinstance(new_edition["meta"].get("issueNumber"), int):
            max_num = max((e.get("meta", {}).get("issueNumber", 0) for e in archive), default=0)
            new_edition["meta"]["issueNumber"] = max_num
        archive[0] = new_edition
        action = "Updated"
    else:
        max_num = max((e.get("meta", {}).get("issueNumber", 0) for e in archive if isinstance(e, dict)), default=0)
        new_edition["meta"]["issueNumber"] = max_num + 1
        archive.insert(0, new_edition)
        action = "Published"

    atomic_write_json(target, archive)
    print(
        f"{action} Issue #{new_edition['meta']['issueNumber']} ({new_id} — {new_edition['meta']['weekLabel']}) "
        f"into {target} ({len(archive)} total issues)."
    )

    if target.resolve() == DEFAULT_TARGET.resolve():
        sync_seo_files(archive)
        build_standalone_artifact(target, ARTIFACT_HTML)
        db_info = sync_editions_to_db(archive[0], trigger_source="publish_edition", gate_passed=True)
        print(
            f"Synced SQLite DB: snapshot {db_info['snapshotId']} "
            f"({db_info['totalRows']} total rows across {db_info['tableCount']} tables)"
        )
        _refresh_baler_ai_knowledge()

    return 0


def _refresh_baler_ai_knowledge() -> None:
    """Keep BALER AI relational tables and RAG index synced after every edition/DB update."""
    try:
        from db_migrations import apply_migrations, seed_verified_reference_data
        from build_rag_index import build_rag_index

        apply_migrations()
        seed_verified_reference_data()
        idx = build_rag_index()
        print(f"Refreshed BALER AI RAG index: {idx['documentCount']} verified chunks")
    except Exception as exc:
        print(f"WARNING: BALER AI knowledge refresh skipped: {exc}", file=sys.stderr)


def sync_db_cmd(target: Path, trigger_source: str = "manual", with_live_boc: bool = False) -> int:
    if not target.exists():
        print(f"ERROR: Target file not found: {target}", file=sys.stderr)
        return 1
    archive = load_json(target)
    if not isinstance(archive, list) or len(archive) == 0:
        print("ERROR: editions.json must be a non-empty JSON array.", file=sys.stderr)
        return 1
    db_info = sync_editions_to_db(
        archive[0],
        trigger_source=trigger_source,
        gate_passed=True,
        with_live_boc=with_live_boc,
    )
    print(
        f"Synced SQLite DB: snapshot {db_info['snapshotId']} "
        f"({db_info['totalRows']} total rows across {db_info['tableCount']} tables)"
    )
    _refresh_baler_ai_knowledge()
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate, publish, or bundle Baler Twine editions.")
    parser.add_argument("edition", nargs="?", help="Path to new weekly edition JSON file.")
    parser.add_argument("--dry-run", action="store_true", help="Validate edition, hard market gate & link gate without writing files.")
    parser.add_argument("--validate", action="store_true", help="Validate existing editions.json archive and links.")
    parser.add_argument("--verify-markets", action="store_true", help="Run hard market integrity gate on latest edition.")
    parser.add_argument("--verify-links", action="store_true", help="Run full-repo link credibility & soft-404 verification gate.")
    parser.add_argument("--offline", action="store_true", help="Skip live HTTP probing in link credibility checks (static rules still run).")
    parser.add_argument("--allow-large-move", action="store_true", help="Downgrade >15%% price jump errors to warnings after 2-source check.")
    parser.add_argument("--sync-seo", action="store_true", help="Sync sitemap.xml, pre-rendered tables, and static HTML metadata from latest edition.")
    parser.add_argument("--build-artifact", action="store_true", help="Build standalone interactive HTML artifact.")
    parser.add_argument("--sync-db", action="store_true", help="Ingest latest edition into data/bale_twine.db and export data/history/*.json.")
    parser.add_argument("--trigger-source", type=str, default="manual", help="Trigger source tag for --sync-db.")
    parser.add_argument("--with-live-boc", action="store_true", help="Also pull live Bank of Canada Valet rates during --sync-db.")
    parser.add_argument("--target", type=Path, default=DEFAULT_TARGET, help="Target editions.json path.")
    parser.add_argument("--out", type=Path, default=ARTIFACT_HTML, help="Standalone HTML artifact output path.")
    args = parser.parse_args()

    if args.dry_run:
        return dry_run_cmd(Path(args.edition) if args.edition else None, args.target, allow_large_move=args.allow_large_move, offline=args.offline)
    if args.validate:
        return validate_archive(args.target, offline=args.offline)
    if args.verify_markets:
        return verify_markets_cmd(args.target, allow_large_move=args.allow_large_move)
    if args.verify_links:
        return verify_links_cmd(args.target, offline=args.offline)
    if args.sync_seo:
        archive = load_json(args.target)
        sync_seo_files(archive)
        print(f"Synced SEO sitemap and static HTML metadata in {SITE_DIR}")
        return 0
    if args.build_artifact:
        build_standalone_artifact(args.target, args.out)
        return 0
    if args.sync_db:
        return sync_db_cmd(args.target, trigger_source=args.trigger_source, with_live_boc=args.with_live_boc)
    if not args.edition:
        parser.print_help()
        return 1
    return publish(Path(args.edition), args.target, allow_large_move=args.allow_large_move, offline=args.offline)


if __name__ == "__main__":
    raise SystemExit(main())
