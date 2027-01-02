#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Fetch Baler Twine subscribers, CSV export, and reader behavior analytics from Cloudflare KV."""

from __future__ import annotations

import argparse
from collections import Counter
import csv
import json
from pathlib import Path
import subprocess
import sys

import os
import urllib.error
import urllib.parse
import urllib.request

ACCOUNT_ID = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "1531dcf1c195a26c83d17c9af3df847f")
NAMESPACE_ID = os.environ.get("CLOUDFLARE_KV_NAMESPACE_ID", "6206e6054a8148fb9d2813e8cde91182")
CF_API_BASE = "https://api.cloudflare.com/client/v4"


def run_wrangler(args: list[str]) -> str:
    proc = subprocess.run(
        ["npx", "-y", "wrangler", *args],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"wrangler failed ({proc.returncode}): {proc.stderr.strip() or proc.stdout.strip()}")
    return proc.stdout.strip()


def _cf_request(path: str, token: str) -> bytes:
    req = urllib.request.Request(
        f"{CF_API_BASE}{path}",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def fetch_prefix_kv_map(prefix: str = "") -> dict[str, dict]:
    """Fetch all KV keys matching prefix as {key_name: parsed_json} using Cloudflare REST API (or wrangler fallback)."""
    token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    out: dict[str, dict] = {}
    if token:
        cursor = ""
        key_names: list[str] = []
        while True:
            qs = urllib.parse.urlencode(
                {k: v for k, v in [("prefix", prefix), ("limit", "1000"), ("cursor", cursor)] if v}
            )
            raw = _cf_request(
                f"/accounts/{ACCOUNT_ID}/storage/kv/namespaces/{NAMESPACE_ID}/keys?{qs}",
                token,
            )
            payload = json.loads(raw.decode("utf-8"))
            for item in payload.get("result") or []:
                name = item.get("name")
                if name:
                    key_names.append(name)
            cursor = ((payload.get("result_info") or {}).get("cursor") or "").strip()
            if not cursor:
                break
        for name in key_names:
            enc_name = urllib.parse.quote(name, safe="")
            try:
                val_raw = _cf_request(
                    f"/accounts/{ACCOUNT_ID}/storage/kv/namespaces/{NAMESPACE_ID}/values/{enc_name}",
                    token,
                ).decode("utf-8")
                out[name] = json.loads(val_raw)
            except (urllib.error.HTTPError, json.JSONDecodeError):
                continue
        return out

    raw_keys = run_wrangler(["kv", "key", "list", "--namespace-id", NAMESPACE_ID, "--prefix", prefix, "--remote"])
    keys = json.loads(raw_keys) if raw_keys else []
    for item in keys:
        name = item.get("name")
        if not name:
            continue
        raw_val = run_wrangler(["kv", "key", "get", name, "--namespace-id", NAMESPACE_ID, "--remote"])
        if not raw_val:
            continue
        try:
            out[name] = json.loads(raw_val)
        except json.JSONDecodeError:
            continue
    return out


def fetch_prefix(prefix: str) -> list[dict]:
    return list(fetch_prefix_kv_map(prefix).values())


def fetch_subscribers(include_unsubscribed: bool = False) -> list[dict]:
    subs = [
        r for r in fetch_prefix("sub:")
        if include_unsubscribed or (r.get("status") == "active" and r.get("newsletterOptIn") is not False)
    ]
    subs.sort(key=lambda r: r.get("subscribedAt") or "")
    return subs


def fetch_behavior(days: int = 14) -> list[dict]:
    records = fetch_prefix("beh:day:")
    records.sort(key=lambda r: r.get("date") or "", reverse=True)
    return records[:days]


def export_csv(subs: list[dict], out_path: Path) -> None:
    fields = [
        "email",
        "name",
        "verified",
        "status",
        "authMethod",
        "signupSource",
        "soilZone",
        "operation",
        "farmScale",
        "town",
        "subscribedAt",
        "lastLoginAt",
        "totalEvents",
        "lastSeenAt",
        "topTabs",
    ]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields)
        writer.writeheader()
        for s in subs:
            act = s.get("activity") or {}
            tabs = act.get("tabs") or {}
            top_tabs = ", ".join(f"{k}:{v}" for k, v in sorted(tabs.items(), key=lambda x: -x[1])[:5])
            writer.writerow(
                {
                    "email": s.get("email", ""),
                    "name": s.get("name", ""),
                    "verified": s.get("verified", False),
                    "status": s.get("status", ""),
                    "authMethod": s.get("authMethod", ""),
                    "signupSource": s.get("signupSource", ""),
                    "soilZone": s.get("soilZone", ""),
                    "operation": s.get("operation", ""),
                    "farmScale": s.get("farmScale", ""),
                    "town": s.get("town", ""),
                    "subscribedAt": s.get("subscribedAt", ""),
                    "lastLoginAt": s.get("lastLoginAt", ""),
                    "totalEvents": act.get("totalEvents", 0),
                    "lastSeenAt": act.get("lastSeenAt", ""),
                    "topTabs": top_tabs,
                }
            )


def print_behavior_summary(days_data: list[dict]) -> None:
    if not days_data:
        print("Behavior Analytics: No events recorded yet.")
        return
    tabs: Counter = Counter()
    zones: Counter = Counter()
    ops: Counter = Counter()
    calcs: Counter = Counter()
    hosts: Counter = Counter()
    total_events = 0
    total_prints = 0
    unique_visitors: set[str] = set()
    for d in days_data:
        total_events += int(d.get("totalEvents") or 0)
        total_prints += int(d.get("prints") or 0)
        for v in d.get("uniqueVisitors") or []:
            unique_visitors.add(str(v))
        tabs.update(d.get("tabs") or {})
        zones.update(d.get("zones") or {})
        ops.update(d.get("operations") or {})
        calcs.update(d.get("calcs") or {})
        hosts.update(d.get("outboundHosts") or {})
    print(f"Behavior Analytics (last {len(days_data)} day(s)):")
    print(f"  Unique Visitors: {len(unique_visitors)} | Total Events: {total_events} | Print Brief Clicks: {total_prints}")
    print(f"  Top Tabs: {dict(tabs.most_common(10))}")
    print(f"  Filter Zones: {dict(zones.most_common(5))} | Operations: {dict(ops.most_common(5))}")
    print(f"  Calculators Used: {dict(calcs.most_common(5))}")
    print(f"  Top External Portals Clicked: {dict(hosts.most_common(8))}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch Baler Twine subscribers & behavior analytics from Cloudflare KV")
    parser.add_argument("--all", action="store_true", help="Include unsubscribed records")
    parser.add_argument("--emails-only", action="store_true", help="Print comma-separated active emails")
    parser.add_argument("--analytics", action="store_true", help="Print subscriber demographics + behavior summary")
    parser.add_argument("--behavior", action="store_true", help="Print reader behavior summary only")
    parser.add_argument("--csv", type=Path, help="Export subscribers + activity to a CSV file")
    parser.add_argument("--json", action="store_true", help="Output full JSON array")
    args = parser.parse_args()

    if args.behavior:
        print_behavior_summary(fetch_behavior())
        return 0

    subs = fetch_subscribers(include_unsubscribed=args.all)
    if args.csv:
        export_csv(subs, args.csv)
        print(f"Exported {len(subs)} subscriber(s) to {args.csv}")
        return 0

    if args.emails_only:
        print(",".join(s["email"] for s in subs if s.get("email")))
    elif args.json:
        print(json.dumps(subs, indent=2))
    elif args.analytics:
        active = [s for s in subs if s.get("status") == "active"]
        print(f"Active Subscribers: {len(active)}")
        for field in ("soilZone", "operation", "farmScale", "authMethod", "signupSource"):
            counts = Counter((s.get(field) or "unspecified") for s in active)
            print(f"  {field}: {dict(counts)}")
        print_behavior_summary(fetch_behavior())
    else:
        active = [s for s in subs if s.get("status") == "active"]
        print(f"Active subscribers: {len(active)} (total fetched: {len(subs)})")
        for s in subs:
            act = s.get("activity") or {}
            print(
                f" - {s.get('email')} | {s.get('soilZone')} | {s.get('operation')} | "
                f"{s.get('farmScale') or '-'} | {s.get('town') or '-'} | events={act.get('totalEvents', 0)} | {s.get('status')}"
            )
    return 0


if __name__ == "__main__":
    sys.exit(main())
