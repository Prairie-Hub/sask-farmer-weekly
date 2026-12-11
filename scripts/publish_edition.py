#!/usr/bin/env python3
"""Validate, publish, and bundle Bale Twine editions into data/editions.json and the standalone website artifact."""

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
from db_store import sync_editions_to_db

SITE_DIR = Path("/home/antigravity/sask-farmer-weekly")
SITE_URL = "https://prairie-hub.github.io/sask-farmer-weekly/"
DEFAULT_TARGET = SITE_DIR / "data" / "editions.json"
ARTIFACT_HTML = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "eb2a51a7-3ca7-49f4-85b9-b15f6844c7af/prairie_dispatch_website.html"
)

REQUIRED_KEYS = (
    "meta",
    "macroTicker",
    "topFive",
    "checklist",
    "crops",
    "livestock",
    "inputs",
    "deadlines",
    "grants",
    "policyAlerts",
    "globalNews",
    "events",
)

DATE_ID_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def load_json(path: Path) -> object:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def validate_edition(
    edition: object,
    require_scheduler: bool = False,
    baseline: object = None,
    allow_large_move: bool = False,
) -> list[str]:
    errors: list[str] = []
    if not isinstance(edition, dict):
        return ["Edition must be a JSON object."]

    for key in REQUIRED_KEYS:
        if key not in edition:
            errors.append(f"Missing required key: '{key}'")

    meta = edition.get("meta")
    if not isinstance(meta, dict):
        errors.append("'meta' must be an object.")
    else:
        ed_id = meta.get("id", "")
        if not isinstance(ed_id, str) or not DATE_ID_RE.match(ed_id):
            errors.append("'meta.id' must be YYYY-MM-DD.")
        for field in ("weekLabel", "seasonLabel", "headline", "deck"):
            if not isinstance(meta.get(field), str) or not meta.get(field, "").strip():
                errors.append(f"'meta.{field}' must be a non-empty string.")

    for list_key in ("macroTicker", "topFive", "checklist", "deadlines", "grants", "policyAlerts", "globalNews", "events"):
        val = edition.get(list_key)
        if not isinstance(val, list) or len(val) == 0:
            errors.append(f"'{list_key}' must be a non-empty list.")

    crops = edition.get("crops")
    if not isinstance(crops, dict) or not isinstance(crops.get("rows"), list) or not crops.get("rows"):
        errors.append("'crops.rows' must be a non-empty list.")

    livestock = edition.get("livestock")
    if not isinstance(livestock, dict) or not isinstance(livestock.get("slsWeights"), list) or not isinstance(livestock.get("lpi"), dict):
        errors.append("'livestock' must contain 'slsWeights' list and 'lpi' object.")

    inputs = edition.get("inputs")
    if not isinstance(inputs, dict) or not isinstance(inputs.get("pulseCards"), list) or not isinstance(inputs.get("promos"), list):
        errors.append("'inputs' must contain 'pulseCards' and 'promos' lists.")

    if "weeklyCalls" in edition and (not isinstance(edition["weeklyCalls"], list) or len(edition["weeklyCalls"]) == 0):
        errors.append("'weeklyCalls' must be a non-empty list when present.")

    if "weather" in edition:
        w = edition["weather"]
        if not isinstance(w, dict) or not isinstance(w.get("regions"), list) or not isinstance(w.get("seasonal"), dict):
            errors.append("'weather' must contain 'regions' list and 'seasonal' object.")

    if "inputBaselines" in edition:
        ib = edition["inputBaselines"]
        if not isinstance(ib, dict) or not isinstance(ib.get("fertilizers"), list) or not isinstance(ib.get("perAcreBaselines"), list):
            errors.append("'inputBaselines' must contain 'fertilizers' and 'perAcreBaselines' lists.")

    if "cropBudgets" in edition:
        cb = edition["cropBudgets"]
        if not isinstance(cb, dict) or not isinstance(cb.get("crops"), list) or len(cb["crops"]) == 0:
            errors.append("'cropBudgets' must contain a non-empty 'crops' list.")

    if "equipment" in edition:
        eq = edition["equipment"]
        if not isinstance(eq, dict) or not isinstance(eq.get("rows"), list) or len(eq["rows"]) == 0:
            errors.append("'equipment' must contain a non-empty 'rows' list.")
        else:
            for r in eq["rows"]:
                low, avg, high = r.get("low"), r.get("avg"), r.get("high")
                if not (isinstance(low, (int, float)) and isinstance(avg, (int, float)) and isinstance(high, (int, float)) and low <= avg <= high):
                    errors.append(f"'equipment' row '{r.get('name', '?')}' must satisfy low <= avg <= high.")
        if "dealerships" in eq:
            dealers = eq.get("dealerships")
            if not isinstance(dealers, list) or len(dealers) == 0:
                errors.append("'equipment.dealerships' must be a non-empty list when present.")
            else:
                for d in dealers:
                    if not isinstance(d, dict) or not d.get("name") or not d.get("websiteUrl") or not d.get("listingsUrl"):
                        errors.append(f"'equipment.dealerships' entry '{d.get('name', '?') if isinstance(d, dict) else '?'}' must include name, websiteUrl, and listingsUrl.")

    if "rentalRates" in edition:
        rr = edition["rentalRates"]
        if not isinstance(rr, dict) or not isinstance(rr.get("zones"), list) or len(rr["zones"]) == 0:
            errors.append("'rentalRates' must contain a non-empty 'zones' list.")
        else:
            for z in rr["zones"]:
                r_low, r_avg, r_high = z.get("rentLow"), z.get("rentAvg"), z.get("rentHigh")
                if not (isinstance(r_low, (int, float)) and isinstance(r_avg, (int, float)) and isinstance(r_high, (int, float)) and r_low <= r_avg <= r_high):
                    errors.append(f"'rentalRates' zone '{z.get('zone', '?')}' must satisfy rentLow <= rentAvg <= rentHigh.")

    if require_scheduler and not isinstance(edition.get("scheduler"), dict):
        errors.append("Missing 'scheduler' object.")

    if isinstance(crops, dict) and (crops.get("pdqRegional") is not None or crops.get("iceFutures") is not None):
        m_errs, _ = verify_market_integrity(edition, baseline=baseline, allow_large_move=allow_large_move)
        errors.extend(m_errs)

    return errors


def atomic_write_text(target: Path, content: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_name(f".{target.name}.{os.getpid()}.tmp")
    with tmp_path.open("w", encoding="utf-8") as fh:
        fh.write(content)
    os.replace(tmp_path, target)


def atomic_write_json(target: Path, data: object) -> None:
    atomic_write_text(target, json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def validate_archive(target: Path) -> int:
    if not target.exists():
        print(f"ERROR: Target file not found: {target}", file=sys.stderr)
        return 1
    archive = load_json(target)
    if not isinstance(archive, list) or len(archive) == 0:
        print("ERROR: editions.json must be a non-empty JSON array.", file=sys.stderr)
        return 1

    seen_ids: set[str] = set()
    for idx, edition in enumerate(archive):
        errs = validate_edition(edition, require_scheduler=False)
        if errs:
            print(f"ERROR in edition index {idx}: " + "; ".join(errs), file=sys.stderr)
            return 1
        ed_id = edition["meta"]["id"]
        if ed_id in seen_ids:
            print(f"ERROR: Duplicate edition id '{ed_id}'", file=sys.stderr)
            return 1
        seen_ids.add(ed_id)

    latest = archive[0]["meta"]
    print(
        f"VALID: {len(archive)} edition(s) in {target}. "
        f"Latest = Issue #{latest.get('issueNumber', '?')} ({latest['id']} — {latest['weekLabel']})"
    )
    return 0


def replace_element_inner_html(doc: str, elem_id: str, new_text: str) -> str:
    if not new_text:
        return doc
    pattern = re.compile(
        rf'(<(?P<tag>span|h1|h3|p|figcaption)\b[^>]*\bid="{re.escape(elem_id)}"[^>]*>)[\s\S]*?(</(?P=tag)>)'
    )
    escaped = html_lib.escape(str(new_text), quote=False)
    updated, count = pattern.subn(lambda m: f"{m.group(1)}{escaped}{m.group(3)}", doc, count=1)
    if count != 1:
        raise RuntimeError(f"Expected 1 element with id='{elem_id}' in index.html, found {count}")
    return updated


def sync_seo_files(archive: list[dict]) -> None:
    if not archive or not isinstance(archive[0], dict):
        return
    latest = archive[0]
    meta = latest.get("meta") or {}
    weather = latest.get("weather") or {}

    raw_id = str(meta.get("id") or "")
    lastmod = raw_id if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_id) else datetime.now(timezone.utc).strftime("%Y-%m-%d")

    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        "  <url>\n"
        f"    <loc>{SITE_URL}</loc>\n"
        f"    <lastmod>{lastmod}</lastmod>\n"
        "    <changefreq>daily</changefreq>\n"
        "    <priority>1.0</priority>\n"
        "  </url>\n"
        "</urlset>\n"
    )
    atomic_write_text(SITE_DIR / "sitemap.xml", sitemap_xml)

    index_path = SITE_DIR / "index.html"
    doc = index_path.read_text(encoding="utf-8")

    issue_num = meta.get("issueNumber")
    week_label = meta.get("weekLabel") or ""
    issue_str = f"Issue #{issue_num} · {week_label}" if issue_num and week_label else week_label

    updates = [
        ("hero-issue", issue_str),
        ("hero-season", meta.get("seasonLabel") or ""),
        ("hero-headline", meta.get("headline") or ""),
        ("hero-deck", meta.get("deck") or ""),
        ("hero-caption", meta.get("heroCaption") or ""),
        ("weather-alert-title", weather.get("alertTitle") or ""),
        ("weather-alert-summary", weather.get("alertBody") or ""),
    ]
    for elem_id, text in updates:
        if text:
            doc = replace_element_inner_html(doc, elem_id, text)

    atomic_write_text(index_path, doc)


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
        "bale-twine-logo.jpg": ((704, 200), 88),
        "hero-prairie.jpg": ((960, 540), 78),
        "markets-grain-cattle.jpg": ((800, 450), 74),
        "inputs-seeding-sk.jpg": ((800, 450), 74),
        "equipment-iron-sk.jpg": ((800, 450), 74),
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

    html, ljs_count = re.subn(
        r'<script\s+src="\./assets/vendor/leaflet\.min\.js(?:\?[^"]*)?"></script>',
        lambda _: f"<script>\n{leaflet_js}\n</script>",
        html,
        count=1,
    )
    if ljs_count != 1:
        raise RuntimeError("Could not locate Leaflet JS script tag in index.html")

    for fname in re.findall(r'src="\./assets/([^"]+)"', html):
        src_path = SITE_DIR / "assets" / fname
        if not src_path.exists():
            raise RuntimeError(f"Referenced asset not found: {src_path}")
        size, quality = asset_specs.get(fname, ((800, 450), 74))
        with Image.open(src_path) as im:
            rgb = im.convert("RGB").resize(size, Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            rgb.save(buf, format="JPEG", quality=quality, optimize=True)
            b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        html = html.replace(f'src="./assets/{fname}"', f'src="data:image/jpeg;base64,{b64}"')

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


def publish(new_edition_path: Path, target: Path, allow_large_move: bool = False) -> int:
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
        require_scheduler=False,
        baseline=baseline,
        allow_large_move=allow_large_move,
    )
    if errs:
        print("ERROR validating new edition:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1

    if "scheduler" not in new_edition and archive and isinstance(archive[0].get("scheduler"), dict):
        new_edition["scheduler"] = archive[0]["scheduler"]

    new_id = new_edition["meta"]["id"]
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    new_edition["meta"]["type"] = "structured"
    new_edition["meta"]["publishedAt"] = now_iso

    existing_idx = next(
        (i for i, item in enumerate(archive) if isinstance(item, dict) and item.get("meta", {}).get("id") == new_id),
        None,
    )

    if existing_idx is not None:
        existing_num = archive[existing_idx].get("meta", {}).get("issueNumber")
        if isinstance(existing_num, int) and "issueNumber" not in new_edition["meta"]:
            new_edition["meta"]["issueNumber"] = existing_num
        elif not isinstance(new_edition["meta"].get("issueNumber"), int):
            max_num = max((e.get("meta", {}).get("issueNumber", 0) for e in archive), default=0)
            new_edition["meta"]["issueNumber"] = max_num
        archive[existing_idx] = new_edition
        if existing_idx != 0:
            archive.insert(0, archive.pop(existing_idx))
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

    return 0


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
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate, publish, or bundle Bale Twine editions.")
    parser.add_argument("edition", nargs="?", help="Path to new weekly edition JSON file.")
    parser.add_argument("--validate", action="store_true", help="Validate existing editions.json archive.")
    parser.add_argument("--verify-markets", action="store_true", help="Run hard market integrity gate on latest edition.")
    parser.add_argument("--allow-large-move", action="store_true", help="Downgrade >15%% price jump errors to warnings after 2-source cross-check.")
    parser.add_argument("--sync-seo", action="store_true", help="Sync sitemap.xml and static HTML metadata from latest edition.")
    parser.add_argument("--build-artifact", action="store_true", help="Build standalone interactive HTML artifact.")
    parser.add_argument("--sync-db", action="store_true", help="Ingest latest edition into data/bale_twine.db and export data/history/*.json.")
    parser.add_argument("--trigger-source", type=str, default="manual", help="Trigger source tag for --sync-db.")
    parser.add_argument("--with-live-boc", action="store_true", help="Also pull live Bank of Canada Valet rates during --sync-db.")
    parser.add_argument("--target", type=Path, default=DEFAULT_TARGET, help="Target editions.json path.")
    parser.add_argument("--out", type=Path, default=ARTIFACT_HTML, help="Standalone HTML artifact output path.")
    args = parser.parse_args()

    if args.validate:
        return validate_archive(args.target)
    if args.verify_markets:
        return verify_markets_cmd(args.target, allow_large_move=args.allow_large_move)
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
    return publish(Path(args.edition), args.target, allow_large_move=args.allow_large_move)


if __name__ == "__main__":
    raise SystemExit(main())
