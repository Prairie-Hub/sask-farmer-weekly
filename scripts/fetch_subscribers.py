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

NAMESPACE_ID = "6206e6054a8148fb9d2813e8cde91182"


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


def fetch_prefix(prefix: str) -> list[dict]:
    raw_keys = run_wrangler(["kv", "key", "list", "--namespace-id", NAMESPACE_ID, "--prefix", prefix, "--remote"])
    keys = json.loads(raw_keys) if raw_keys else []
    records: list[dict] = []
    for item in keys:
        name = item.get("name")
        if not name:
            continue
        raw_val = run_wrangler(["kv", "key", "get", name, "--namespace-id", NAMESPACE_ID, "--remote"])
        if not raw_val:
            continue
        try:
            records.append(json.loads(raw_val))
        except json.JSONDecodeError:
            continue
    return records


def fetch_subscribers(include_unsubscribed: bool = False) -> list[dict]:
    subs = [r for r in fetch_prefix("sub:") if include_unsubscribed or r.get("status") == "active"]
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
