#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Rotate and verify weekly unique editorial banners for Baler Twine."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import html as html_lib
import json
import os
from pathlib import Path
import re
import sys

from PIL import Image, ImageOps

SITE_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = SITE_DIR / "assets"
DEFAULT_HISTORY = SITE_DIR / "data" / "image_history.json"
DEFAULT_INDEX = SITE_DIR / "index.html"

IMAGE_SLOTS = {
    "summary": {
        "filename": "summary-prairie-sk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan soil-zone grid road, shelterbelts & farmyard quarters",
        "defaultPrompt": "Wide editorial aerial-horizon photograph of Saskatchewan agricultural quarters, grid road, shelterbelts, and yard bins",
    },
    "hero": {
        "filename": "hero-prairie.jpg",
        "size": (1344, 756),
        "quality": 86,
        "defaultTheme": "Saskatchewan summer sunrise canola, wheat & Black Angus pasture",
        "defaultPrompt": "Wide editorial photograph of golden canola and wheat beside green pasture with Black Angus cattle and grain bins at sunrise",
    },
    "checklist": {
        "filename": "checklist-farm-desk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan farm office ledger, brass grain probe & coffee overlooking bins",
        "defaultPrompt": "Wide editorial photograph of a Saskatchewan farm desk ledger, brass grain probe, and mug beside a window framing yard grain bins",
    },
    "weather": {
        "filename": "weather-sk-outlook.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan seasonal sky over rural grid road and frosted prairie fence line",
        "defaultPrompt": "Wide editorial weather photograph of Saskatchewan seasonal sky, approaching storm cloud band, and rural prairie grid road",
    },
    "weather_news": {
        "filename": "weather-weekly-news.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan inland terminal and covered hopper railcars hauling export grain & pulses",
        "defaultPrompt": "Wide editorial agricultural news photograph of Saskatchewan terminal and rail hopper cars loading export crops",
    },
    "markets": {
        "filename": "markets-grain-cattle.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan elevator, hopper bins & cattle pasture",
        "defaultPrompt": "Wide photograph of Saskatchewan hopper bins, wooden grain elevator, and black Angus cattle grazing pasture",
    },
    "inputs": {
        "filename": "inputs-seeding-sk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan air seeder drill in prairie seeding light",
        "defaultPrompt": "Wide photograph of modern Saskatchewan air seeder drill crossing dark prairie soil under wide skies",
    },
    "equipment": {
        "filename": "equipment-iron-sk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan farmyard combines & 4WD tractor",
        "defaultPrompt": "Wide photograph of combine harvesters and 4WD prairie tractor parked on a Saskatchewan farmyard",
    },
    "grants": {
        "filename": "grants-policy-sk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan dugout water conservation, solar pump & shelterbelt fence",
        "defaultPrompt": "Wide editorial photograph of Saskatchewan farm dugout, solar livestock watering pump, and shelterbelt pasture fencing",
    },
    "events": {
        "filename": "events-agshow-sk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan agricultural trade show floor with sprayers, augers & farmers",
        "defaultPrompt": "Wide editorial photograph inside a bright Saskatchewan agricultural trade show hall with display machinery and farmers talking",
    },
    "websites": {
        "filename": "websites-portals-sk.jpg",
        "size": (1280, 720),
        "quality": 84,
        "defaultTheme": "Saskatchewan shop office desk laptop beside window overlooking grain bins",
        "defaultPrompt": "Wide editorial photograph of a clean farm office laptop and binder by a window framing Saskatchewan yard bins and fields",
    },
}


def atomic_write_text(target: Path, content: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_name(f".{target.name}.{os.getpid()}.tmp")
    with tmp_path.open("w", encoding="utf-8") as fh:
        fh.write(content)
    os.replace(tmp_path, target)


def atomic_write_bytes(target: Path, data: bytes) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_name(f".{target.name}.{os.getpid()}.tmp")
    with tmp_path.open("wb") as fh:
        fh.write(data)
    os.replace(tmp_path, target)


def atomic_write_json(target: Path, data: object) -> None:
    atomic_write_text(target, json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_history(history_path: Path) -> dict:
    if not history_path.exists():
        return {"schemaVersion": 1, "issues": []}
    payload = json.loads(history_path.read_text(encoding="utf-8"))
    if isinstance(payload, dict) and isinstance(payload.get("issues"), list):
        return payload
    raise ValueError(f"Invalid image history schema in {history_path}")


def _extract_alts_from_index(index_path: Path) -> dict[str, str]:
    alts: dict[str, str] = {}
    if not index_path.exists():
        return alts
    doc = index_path.read_text(encoding="utf-8", errors="ignore")
    for slot, spec in IMAGE_SLOTS.items():
        fname = spec["filename"]
        m = re.search(
            rf'<img\b[^>]*src="\./assets/{re.escape(fname)}(?:\?[^"]*)?"[^>]*\balt="([^"]*)"',
            doc,
            re.I,
        )
        if not m:
            m = re.search(
                rf'<img\b[^>]*\balt="([^"]*)"[^>]*src="\./assets/{re.escape(fname)}(?:\?[^"]*)?"',
                doc,
                re.I,
            )
        if m:
            alts[slot] = html_lib.unescape(m.group(1)).strip()
    return alts


def _check_unique_history(issues: list[dict]) -> list[str]:
    errors: list[str] = []
    seen_hashes: dict[str, str] = {}
    seen_ids: set[str] = set()
    for idx, entry in enumerate(issues):
        iid = str(entry.get("issueId") or "?")
        if iid in seen_ids:
            errors.append(f"Duplicate issueId '{iid}' in image history.")
        seen_ids.add(iid)
        slots = entry.get("slots") or {}
        if not isinstance(slots, dict) or not slots:
            errors.append(f"Issue '{iid}' slots must be a non-empty object.")
            continue
        slot_keys = list(IMAGE_SLOTS.keys()) if idx == 0 else list(slots.keys())
        for slot_name in slot_keys:
            sdata = slots.get(slot_name)
            if not isinstance(sdata, dict):
                errors.append(f"Issue '{iid}' missing slot '{slot_name}'.")
                continue
            h = str(sdata.get("sha256") or "")
            if not h:
                errors.append(f"Issue '{iid}' slot '{slot_name}' missing sha256.")
                continue
            if h in seen_hashes:
                errors.append(
                    f"Image SHA-256 collision: {iid}.{slot_name} matches {seen_hashes[h]} ({h[:12]}...)"
                )
            else:
                seen_hashes[h] = f"{iid}.{slot_name}"
    return errors


def init_baseline(issue_id: str, season: str, history_path: Path) -> int:
    history = load_history(history_path)
    issues = history["issues"]
    existing = next((i for i in issues if i.get("issueId") == issue_id), None)
    alts = _extract_alts_from_index(DEFAULT_INDEX)

    slot_records: dict[str, dict] = {}
    for slot, spec in IMAGE_SLOTS.items():
        path = ASSETS_DIR / spec["filename"]
        if not path.exists():
            print(f"ERROR: Missing baseline image {path}", file=sys.stderr)
            return 1
        raw = path.read_bytes()
        with Image.open(path) as im:
            w, h = im.size
        slot_records[slot] = {
            "filename": spec["filename"],
            "theme": spec["defaultTheme"],
            "promptSummary": spec["defaultPrompt"],
            "alt": alts.get(slot, spec["defaultTheme"]),
            "width": w,
            "height": h,
            "bytes": len(raw),
            "sha256": sha256_bytes(raw),
        }

    entry = {
        "issueId": issue_id,
        "season": season,
        "generatedAtUtc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "slots": slot_records,
    }
    if existing is not None:
        idx = issues.index(existing)
        issues[idx] = entry
    else:
        issues.append(entry)

    errs = _check_unique_history(issues)
    if errs:
        print("ERROR validating baseline history:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1

    atomic_write_json(history_path, history)
    print(f"Recorded baseline images for {issue_id} in {history_path} ({len(slot_records)}/{len(IMAGE_SLOTS)} slots hashed).")
    return 0


def apply_manifest(manifest_path: Path, history_path: Path) -> int:
    if not manifest_path.exists():
        print(f"ERROR: Manifest file not found: {manifest_path}", file=sys.stderr)
        return 1
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    issue_id = str(manifest.get("issueId") or "").strip()
    season = str(manifest.get("season") or "").strip()
    in_slots = manifest.get("slots") or {}
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", issue_id):
        print("ERROR: Manifest 'issueId' must be YYYY-MM-DD.", file=sys.stderr)
        return 1
    if not season:
        print("ERROR: Manifest 'season' must be non-empty.", file=sys.stderr)
        return 1
    if not isinstance(in_slots, dict):
        print("ERROR: Manifest 'slots' must be an object.", file=sys.stderr)
        return 1

    history = load_history(history_path)
    prior_issues = [e for e in history["issues"] if e.get("issueId") != issue_id]
    prior_hashes = {
        str(sdata.get("sha256") or ""): f"{e.get('issueId')}.{sn}"
        for e in prior_issues
        for sn, sdata in (e.get("slots") or {}).items()
        if isinstance(sdata, dict)
    }
    prior_hashes.pop("", None)

    rendered_bytes: dict[str, bytes] = {}
    new_slot_records: dict[str, dict] = {}
    batch_hashes: dict[str, str] = {}

    for slot, spec in IMAGE_SLOTS.items():
        cfg = in_slots.get(slot)
        if not isinstance(cfg, dict):
            print(f"ERROR: Manifest missing slot '{slot}'.", file=sys.stderr)
            return 1
        src_path = Path(str(cfg.get("sourcePath") or ""))
        if not src_path.exists():
            print(f"ERROR: Source image not found for slot '{slot}': {src_path}", file=sys.stderr)
            return 1
        theme = str(cfg.get("theme") or "").strip()
        prompt_summary = str(cfg.get("promptSummary") or "").strip()
        alt = str(cfg.get("alt") or "").strip()
        if not (theme and prompt_summary and alt):
            print(f"ERROR: Slot '{slot}' requires non-empty theme, promptSummary, and alt.", file=sys.stderr)
            return 1

        target_w, target_h = spec["size"]
        quality = int(spec["quality"])
        with Image.open(src_path) as im:
            rgb = ImageOps.exif_transpose(im).convert("RGB")
            fitted = ImageOps.fit(rgb, (target_w, target_h), method=Image.Resampling.LANCZOS)
            from io import BytesIO
            buf = BytesIO()
            fitted.save(buf, format="JPEG", quality=quality, optimize=True, progressive=True)
            out_bytes = buf.getvalue()

        digest = sha256_bytes(out_bytes)
        if digest in prior_hashes:
            print(
                f"ERROR: Uniqueness check failed — slot '{slot}' matches prior image {prior_hashes[digest]} ({digest[:12]}).",
                file=sys.stderr,
            )
            return 1
        if digest in batch_hashes:
            print(
                f"ERROR: Uniqueness check failed — slot '{slot}' matches sibling slot '{batch_hashes[digest]}' ({digest[:12]}).",
                file=sys.stderr,
            )
            return 1
        batch_hashes[digest] = slot
        rendered_bytes[slot] = out_bytes
        new_slot_records[slot] = {
            "filename": spec["filename"],
            "theme": theme,
            "promptSummary": prompt_summary,
            "alt": alt,
            "width": target_w,
            "height": target_h,
            "bytes": len(out_bytes),
            "sha256": digest,
        }

    # All images verified unique & cleanly formatted — commit atomically to assets/ and image_history.json
    for slot, spec in IMAGE_SLOTS.items():
        atomic_write_bytes(ASSETS_DIR / spec["filename"], rendered_bytes[slot])

    new_entry = {
        "issueId": issue_id,
        "season": season,
        "generatedAtUtc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "slots": new_slot_records,
    }
    updated_issues = [new_entry] + prior_issues
    history["issues"] = updated_issues
    atomic_write_json(history_path, history)

    print(
        f"Rotated {len(IMAGE_SLOTS)} unique weekly images for {issue_id} ({len(updated_issues)} archived week(s)): "
        + ", ".join(f"{s}={new_slot_records[s]['sha256'][:8]}" for s in IMAGE_SLOTS)
    )
    return 0


def verify_images(history_path: Path) -> int:
    if not history_path.exists():
        print(f"ERROR: Image history file missing: {history_path}", file=sys.stderr)
        return 1
    history = load_history(history_path)
    issues = history.get("issues") or []
    if not issues:
        print("ERROR: data/image_history.json contains no issue entries.", file=sys.stderr)
        return 1

    errs = _check_unique_history(issues)
    latest = issues[0]
    latest_id = latest.get("issueId", "?")
    latest_slots = latest.get("slots") or {}

    for slot, spec in IMAGE_SLOTS.items():
        dest = ASSETS_DIR / spec["filename"]
        if not dest.exists():
            errs.append(f"Missing live editorial asset: {dest}")
            continue
        raw = dest.read_bytes()
        digest = sha256_bytes(raw)
        with Image.open(dest) as im:
            w, h = im.size
        exp_w, exp_h = spec["size"]
        if (w, h) != (exp_w, exp_h):
            errs.append(f"{dest.name} dimensions {w}x{h} != expected {exp_w}x{exp_h}.")
        rec = latest_slots.get(slot) or {}
        if rec.get("sha256") != digest:
            errs.append(
                f"{dest.name} sha256 ({digest[:12]}) does not match latest image_history entry '{latest_id}' ({str(rec.get('sha256'))[:12]})."
            )

    if errs:
        print("IMAGE VERIFICATION FAILED:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1

    print(
        f"IMAGE ROTATION VERIFIED: Issue {latest_id} — {len(IMAGE_SLOTS)}/{len(IMAGE_SLOTS)} unique 16:9 banners "
        f"across {len(issues)} archived week(s), 0 hash collisions."
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Manage weekly unique editorial image rotation for Baler Twine.")
    parser.add_argument("--init-baseline", metavar="YYYY-MM-DD", help="Seed data/image_history.json from current assets.")
    parser.add_argument("--season", default="Early Winter · December", help="Season label for --init-baseline.")
    parser.add_argument("--manifest", type=Path, help=f"JSON manifest describing {len(IMAGE_SLOTS)} new weekly images to rotate in.")
    parser.add_argument("--verify", action="store_true", help="Verify live assets match latest unique image_history entry.")
    parser.add_argument("--history", type=Path, default=DEFAULT_HISTORY, help="Path to data/image_history.json.")
    args = parser.parse_args()

    if args.init_baseline:
        return init_baseline(args.init_baseline, args.season, args.history)
    if args.manifest:
        return apply_manifest(args.manifest, args.history)
    if args.verify:
        return verify_images(args.history)

    parser.print_help()
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
