#!/usr/bin/env python3
"""
Check Saskatchewan weather, spray-window, and pest agronomic alert thresholds
against data/weekly-issue.json for opted-in Baler Twine subscribers.

Reuses the safe email / carrier email-to-SMS gateway dispatch pattern from
scripts/check_price_alerts.py.

Usage:
  python3 scripts/check_agro_alerts.py --dry-run
  python3 scripts/check_agro_alerts.py --test-fixture fixture.json --dry-run
  python3 scripts/check_agro_alerts.py
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import secrets
import sys
from typing import Any
import urllib.parse

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
WEEKLY_ISSUE_PATH = ROOT / "data" / "weekly-issue.json"

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from casl_config import (  # type: ignore
    build_email_casl_footer_text,
    build_sms_casl_message,
    build_unsubscribe_url,
    has_real_mailing_address,
)
from check_price_alerts import (  # type: ignore
    MAX_SENT_KEYS,
    SK_TZ,
    _dispatch_email_or_sms,
    _load_sent_log,
    _parse_kv_json,
    _prune_sent_log,
    build_carrier_sms_address,
    cf_kv_list_keys,
    cf_kv_request,
    normalize_phone_10,
    send_twilio_sms,
)

AGRO_THRESHOLDS: list[dict[str, Any]] = [
    {
        "id": "frost_flowering_canola",
        "category": "weather",
        "title": "Frost on Flowering Canola",
        "threshold": "<= 0°C",
        "action": "Inspect low-lying fields 3–5 days post-frost; consult a licensed P.Ag. before making reseeding or desiccation calls.",
    },
    {
        "id": "spray_wind_speed",
        "category": "weather",
        "title": "Spray Drift Wind Ceiling",
        "threshold": "> 20 km/h",
        "action": "Suspend spraying above PMRA label wind limits (typically 15–20 km/h) to prevent off-target drift.",
    },
    {
        "id": "delta_t_evap",
        "category": "weather",
        "title": "Delta-T Spray Evaporation Risk",
        "threshold": "> 10°C",
        "action": "High evaporation risk — shift spraying to cooler hours or follow label water-volume/nozzle guidance.",
    },
    {
        "id": "flea_beetle_canola",
        "category": "insect",
        "title": "Flea Beetle (Canola Cotyledon)",
        "threshold": "> 25% cotyledon defoliation",
        "action": "Scout warm afternoons during cotyledon to 4-leaf stage; verify Health Canada PMRA label & P.Ag. guidance.",
    },
    {
        "id": "grasshopper_field",
        "category": "insect",
        "title": "Grasshopper Economic Threshold",
        "threshold": "> 8–12 / m²",
        "action": "Scout field margins and ditches first where nymphs congregate.",
    },
    {
        "id": "bertha_armyworm_canola",
        "category": "insect",
        "title": "Bertha Armyworm (Canola)",
        "threshold": "> 20 / m²",
        "action": "Check under canopy in pod-stage canola and confirm SK Ministry of Agriculture trap alerts.",
    },
]


def extract_issue_triggers(edition: dict[str, Any]) -> list[dict[str, Any]]:
    """Detect weather warning, spray-window, and pest triggers from weekly-issue.json."""
    triggers: list[dict[str, Any]] = []
    wa = edition.get("weather_alerts") or {}
    headline = str(wa.get("headline") or "").strip()
    summary = str(wa.get("summary") or "").strip()
    trigger_sum = str(wa.get("triggerSummary") or "").strip()
    combined_weather = f"{headline} {trigger_sum} {summary}".lower()

    if wa.get("active"):
        triggers.append({
            "id": "eccc_active_warning",
            "category": "weather",
            "severity": str(wa.get("severity") or "warning"),
            "title": headline or "Active ECCC Saskatchewan Weather Warning",
            "detail": trigger_sum or summary[:240],
        })

    # Temperature / frost scan
    temps = [float(x) for x in re.findall(r"(-?\d+(?:\.\d+)?)\s*°\s*c", combined_weather, re.I)]
    if temps and min(temps) <= 0.0 and any(kw in combined_weather for kw in ("frost", "freeze", "canola", "flower")):
        triggers.append({
            "id": "frost_flowering_canola",
            "category": "weather",
            "severity": "warning",
            "title": "Frost Risk Threshold (<= 0°C)",
            "detail": f"Detected minimum {min(temps):.0f}°C with frost/crop context in weekly briefing.",
        })

    # Wind speed scan
    winds = [float(x) for x in re.findall(r"(\d+(?:\.\d+)?)\s*km/h", combined_weather, re.I)]
    if winds and max(winds) > 20.0:
        triggers.append({
            "id": "spray_wind_speed",
            "category": "weather",
            "severity": "info",
            "title": f"High Wind Threshold ({max(winds):.0f} km/h > 20 km/h)",
            "detail": "Elevated wind speeds noted in Saskatchewan weekly weather outlook — check drift risk if spraying.",
        })

    # Pest / insect scan across topFive and checklist
    pest_blob_parts = [
        str(x.get("title") or "") + " " + str(x.get("summary") or "")
        for x in (edition.get("topFive") or [])
        if isinstance(x, dict)
    ]
    pest_blob = " ".join(pest_blob_parts).lower()
    if "flea beetle" in pest_blob:
        triggers.append({
            "id": "flea_beetle_canola",
            "category": "insect",
            "severity": "warning",
            "title": "Flea Beetle Watch (> 25% cotyledon defoliation)",
            "detail": "Flea beetle mentioned in this week's Top 5 Saskatchewan briefing.",
        })
    if "grasshopper" in pest_blob:
        triggers.append({
            "id": "grasshopper_field",
            "category": "insect",
            "severity": "warning",
            "title": "Grasshopper Watch (> 8–12/m²)",
            "detail": "Grasshopper activity mentioned in this week's Top 5 Saskatchewan briefing.",
        })
    if "bertha armyworm" in pest_blob:
        triggers.append({
            "id": "bertha_armyworm_canola",
            "category": "insect",
            "severity": "warning",
            "title": "Bertha Armyworm Watch (> 20/m²)",
            "detail": "Bertha armyworm mentioned in this week's Top 5 Saskatchewan briefing.",
        })

    return triggers


def evaluate_agro_alerts(
    subscriber: dict[str, Any],
    triggers: list[dict[str, Any]],
    sent_keys: set[str] | dict[str, str] | None = None,
    today_str: str | None = None,
) -> list[dict[str, Any]]:
    if not subscriber.get("agroAlertsOptIn"):
        return []
    if str(subscriber.get("status") or "").lower() == "unsubscribed":
        return []
    email = str(subscriber.get("email") or "").strip().lower()
    if not email:
        return []

    token = str(subscriber.get("unsubscribeToken") or "").strip()
    unsub_url = build_unsubscribe_url(email, token, scope="agro_alerts")
    sms_unsub_url = build_unsubscribe_url(email, token, scope="agro_alerts", compact=True)
    email_footer = build_email_casl_footer_text(unsub_url, scope_label="agro alerts")

    day_key = today_str or datetime.now(SK_TZ).strftime("%Y-%m-%d")
    sent: set[str] = set(sent_keys.keys()) if isinstance(sent_keys, dict) else set(sent_keys or ())
    seen_run: set[str] = set()
    hits: list[dict[str, Any]] = []

    for trig in triggers:
        tid = str(trig.get("id") or "agro")
        item_key = f"{email}|agro:{tid}|{day_key}"
        if item_key in sent or item_key in seen_run:
            continue
        seen_run.add(item_key)
        title = str(trig.get("title") or "SK Agro Alert")
        detail = str(trig.get("detail") or "")
        core_text = (
            f"Baler Twine Agro Alert: {title}. {detail} "
            f"Verify field decisions with a licensed P.Ag. and PMRA labels."
        )
        hits.append({
            "itemKey": item_key,
            "triggerId": tid,
            "category": trig.get("category", "weather"),
            "severity": trig.get("severity", "info"),
            "title": title,
            "detail": detail,
            "unsubscribeUrl": unsub_url,
            "smsUnsubscribeUrl": sms_unsub_url,
            "emailBody": f"{core_text}\n\n{email_footer}",
            "smsMessage": build_sms_casl_message(f"Baler Twine Agro Alert: {title}. {detail}", sms_unsub_url, max_len=160),
            "message": f"{core_text} Opt out: {unsub_url}",
        })
    return hits


def main() -> int:
    parser = argparse.ArgumentParser(description="Check Saskatchewan weather & pest agronomic alert thresholds.")
    parser.add_argument("--dry-run", action="store_true", help="Evaluate alerts without sending emails/SMS or writing KV.")
    parser.add_argument("--test-fixture", type=str, default="", help="Optional JSON fixture with subscribers[] and optional extraTriggers[].")
    parser.add_argument(
        "--allow-placeholder-address",
        action="store_true",
        help="Allow live sends even when BALERTWINE_MAILING_ADDRESS is still a placeholder.",
    )
    args = parser.parse_args()

    if not args.dry_run and not args.allow_placeholder_address and not has_real_mailing_address():
        print(
            "ERROR: Refusing live agro alert send without a real physical/PO Box mailing address. "
            "Set BALERTWINE_MAILING_ADDRESS or pass --allow-placeholder-address for non-production testing.",
            file=sys.stderr,
        )
        return 1

    edition = json.loads(WEEKLY_ISSUE_PATH.read_text(encoding="utf-8"))
    triggers = extract_issue_triggers(edition)

    if args.test_fixture:
        fx = json.loads(Path(args.test_fixture).read_text(encoding="utf-8"))
        subscribers = list(fx.get("subscribers") or [])
        if fx.get("extraTriggers"):
            triggers.extend(fx["extraTriggers"])
    elif args.dry_run:
        subscribers = [
            {
                "email": "demo@balertwine.ca",
                "name": "Demo Prairie Farm",
                "phone": "306-555-0199",
                "smsCarrier": "sasktel",
                "smsOptIn": False,
                "agroAlertsOptIn": True,
                "priceAlertsOptIn": True,
                "status": "active",
                "unsubscribeToken": "demo_agro_token_0001",
            }
        ]
        # Ensure --dry-run self-test exercises at least one synthetic threshold trigger if issue is calm
        if not triggers:
            triggers = [
                {
                    "id": "dry_run_spray_wind_check",
                    "category": "weather",
                    "severity": "info",
                    "title": "Self-Test: Spray Wind Threshold (> 20 km/h)",
                    "detail": "No active ECCC warnings in current weekly-issue.json; synthetic dry-run check passed.",
                }
            ]
    else:
        keys = cf_kv_list_keys("sub:")
        subscribers = []
        for k in keys:
            try:
                sub = _parse_kv_json(cf_kv_request("GET", f"/values/{urllib.parse.quote(k, safe='')}"))
                if not isinstance(sub, dict):
                    continue
                if sub.get("agroAlertsOptIn") and sub.get("status") != "unsubscribed":
                    if not str(sub.get("unsubscribeToken") or "").strip():
                        sub["unsubscribeToken"] = secrets.token_hex(18)
                        cf_kv_request("PUT", f"/values/{urllib.parse.quote(k, safe='')}", json.dumps(sub).encode("utf-8"))
                    subscribers.append(sub)
            except Exception as exc:
                print(f"[warn] Skipping subscriber {k}: {exc}", file=sys.stderr)
                continue

    smtp_user = os.environ.get("BALERTWINE_SMTP_USER") or os.environ.get("GMAIL_USER") or ""
    smtp_pass = os.environ.get("BALERTWINE_SMTP_APP_PASSWORD") or os.environ.get("GMAIL_APP_PASSWORD") or ""
    tw_sid = os.environ.get("TWILIO_ACCOUNT_SID") or ""
    tw_tok = os.environ.get("TWILIO_AUTH_TOKEN") or ""
    tw_from = os.environ.get("TWILIO_FROM_NUMBER") or ""

    results: list[dict[str, Any]] = []
    for sub in subscribers:
        email = str(sub.get("email") or "").strip().lower()
        sent_log: dict[str, str] = {}
        if not args.dry_run and not args.test_fixture:
            try:
                raw_sent = cf_kv_request("GET", f"/values/{urllib.parse.quote('agro_sent:' + email, safe='')}")
                sent_log = _load_sent_log(raw_sent)
            except Exception:
                sent_log = {}

        hits = evaluate_agro_alerts(sub, triggers, sent_keys=sent_log)
        sms_opted_in = sub.get("smsOptIn") is True
        sms_addr = build_carrier_sms_address(sub.get("phone"), sub.get("smsCarrier")) if sms_opted_in else None
        p10 = normalize_phone_10(sub.get("phone")) if sms_opted_in else ""
        sent_updated = False

        for h in hits:
            channels: list[str] = []
            delivery: dict[str, str] = {}
            subj = f"Baler Twine Agro Alert: {h['title']}"
            if args.dry_run:
                channels = ["email"]
                if sms_opted_in and sms_addr:
                    channels.append(f"carrier_sms:{sms_addr}")
                if sms_opted_in and tw_sid and tw_tok and tw_from and p10:
                    channels.append(f"twilio:+1{p10}")
            else:
                ok_em = False
                try:
                    ok_em, info_em = _dispatch_email_or_sms(
                        email,
                        subj,
                        h["emailBody"],
                        smtp_user,
                        smtp_pass,
                        unsubscribe_url=h["unsubscribeUrl"],
                    )
                    delivery["email"] = info_em if ok_em else f"failed:{info_em}"
                except Exception as exc:
                    delivery["email"] = f"failed:{exc}"
                channels.append("email")

                if sms_opted_in and sms_addr:
                    try:
                        ok_sms, info_sms = _dispatch_email_or_sms(
                            sms_addr,
                            "Agro Alert",
                            h["smsMessage"],
                            smtp_user,
                            smtp_pass,
                        )
                        delivery["carrier_sms"] = info_sms if ok_sms else f"failed:{info_sms}"
                    except Exception as exc:
                        delivery["carrier_sms"] = f"failed:{exc}"
                    channels.append(f"carrier_sms:{sms_addr}")

                if sms_opted_in and tw_sid and tw_tok and tw_from and p10:
                    try:
                        send_twilio_sms(p10, h["smsMessage"], tw_sid, tw_tok, tw_from)
                        delivery["twilio"] = "sent"
                    except Exception as exc:
                        delivery["twilio"] = f"failed:{exc}"
                    channels.append(f"twilio:+1{p10}")

                if ok_em:
                    sent_log[h["itemKey"]] = datetime.now(timezone.utc).isoformat()
                    sent_updated = True

            row = {"email": email, "channels": channels, **h}
            if delivery:
                row["delivery"] = delivery
            results.append(row)

        if not args.dry_run and not args.test_fixture and sent_updated:
            try:
                pruned = _prune_sent_log(sent_log, MAX_SENT_KEYS)
                cf_kv_request("PUT", f"/values/{urllib.parse.quote('agro_sent:' + email, safe='')}", json.dumps(pruned).encode("utf-8"))
            except Exception as exc:
                print(f"[warn] Failed to persist agro_sent for {email}: {exc}", file=sys.stderr)

    print(json.dumps({
        "ok": True,
        "dryRun": args.dry_run,
        "thresholdsCount": len(AGRO_THRESHOLDS),
        "triggersDetected": len(triggers),
        "alertsTriggered": len(results),
        "alerts": results,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
