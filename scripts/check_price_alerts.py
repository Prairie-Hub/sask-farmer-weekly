#!/usr/bin/env python3
"""
Check Saskatchewan crop & livestock expected-price targets against live weekly benchmarks
and dispatch free price alerts via Email, Canadian carrier email-to-SMS gateways, and
optional Twilio REST API when env vars are configured.

Usage:
  python3 scripts/check_price_alerts.py --dry-run
  python3 scripts/check_price_alerts.py --test-fixture tests/fixture_alerts.json --dry-run
  python3 scripts/check_price_alerts.py   # Live mode: reads Cloudflare KV & sends alerts
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import smtplib
import ssl
import urllib.error
import urllib.parse
import urllib.request
from email.message import EmailMessage
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
WEEKLY_ISSUE_PATH = ROOT / "data" / "weekly-issue.json"

CARRIER_SMS_GATEWAYS: dict[str, str] = {
    "sasktel": "pcs.sasktel.com",
    "telus": "msg.telus.com",
    "bell": "txt.bell.ca",
    "rogers": "pcs.rogers.com",
    "koodo": "msg.koodomobile.com",
    "virgin": "vmobile.ca",
    "fido": "fido.ca",
    "freedom": "txt.freedommobile.ca",
}


def normalize_phone_10(raw: str | None) -> str:
    digits = re.sub(r"\D+", "", str(raw or ""))
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    return digits if len(digits) == 10 else ""


def build_carrier_sms_address(phone: str | None, carrier: str | None) -> str | None:
    p10 = normalize_phone_10(phone)
    key = str(carrier or "none").strip().lower()
    domain = CARRIER_SMS_GATEWAYS.get(key)
    if not p10 or not domain:
        return None
    return f"{p10}@{domain}"


def parse_crop_market_prices(edition: dict[str, Any]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    crops_obj = edition.get("crops") or {}
    items = crops_obj.get("rows") or crops_obj.get("items") or []
    for row in items:
        crop = str(row.get("crop") or "").strip()
        low = crop.lower()
        key = (
            "canola" if "canola" in low else
            "durum" if "durum" in low else
            "wheat" if "wheat" in low else
            "barley" if "barley" in low else
            "oat" if "oat" in low else
            "pea" if "pea" in low else
            "lentil" if "lentil" in low else
            "flax" if "flax" in low else
            "chickpea" if "chickpea" in low else
            "mustard" if "mustard" in low else
            re.split(r"\s+", low)[0]
        )
        bid = str(row.get("bid") or "")
        m_bu = re.search(r"\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*/bu", bid, re.I)
        m_lb = re.search(r"([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*([0-9]+(?:\.[0-9]+)?))?\s*¢/lb", bid, re.I)
        m_t = re.search(r"\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*/t", bid, re.I)
        if m_bu:
            a = float(m_bu.group(1))
            b = float(m_bu.group(2)) if m_bu.group(2) else a
            out[key] = {"price": round((a + b) / 2, 2), "unit": "bu", "source": row.get("sourceLabel") or "PDQ SK", "label": crop}
        elif m_lb:
            a = float(m_lb.group(1)) / 100.0
            b = float(m_lb.group(2)) / 100.0 if m_lb.group(2) else a
            out[key] = {"price": round((a + b) / 2, 3), "unit": "lb", "source": row.get("sourceLabel") or "SK Spot", "label": crop}
        elif m_t:
            a = float(m_t.group(1))
            b = float(m_t.group(2)) if m_t.group(2) else a
            out[key] = {"price": round((a + b) / 2, 2), "unit": "t", "source": row.get("sourceLabel") or "PDQ SK", "label": crop}
    return out


def match_crop_key(crop_name: str) -> str:
    low = str(crop_name or "").lower()
    for token in ("canola", "durum", "wheat", "barley", "oat", "pea", "lentil", "flax", "chickpea", "mustard"):
        if token in low:
            return token
    parts = re.split(r"\s+", low.strip())
    return parts[0] if parts else ""


def match_specialty_benchmark(group: dict[str, Any], edition: dict[str, Any]) -> dict[str, Any] | None:
    specs = (edition.get("livestock") or {}).get("specialtyBenchmarks") or []
    text = f"{group.get('species') or ''} {group.get('name') or ''}".lower()
    if "goat" in text:
        if any(w in text for w in ("doe", "nann", "breed")):
            cat_kw = "doe"
        elif any(w in text for w in ("buck", "bill")):
            cat_kw = "buck"
        elif "heavy" in text:
            cat_kw = "heavy"
        else:
            cat_kw = "kid"
        for s in specs:
            if "goat" in str(s.get("species") or "").lower() and cat_kw in str(s.get("category") or "").lower():
                return s
    if any(w in text for w in ("sheep", "lamb", "ewe", "ram")):
        if "ewe" in text:
            cat_kw = "ewe"
        elif "ram" in text:
            cat_kw = "ram"
        elif "heavy" in text:
            cat_kw = "heavy"
        else:
            cat_kw = "lamb"
        for s in specs:
            if "sheep" in str(s.get("species") or "").lower() and cat_kw in str(s.get("category") or "").lower():
                return s
    for token, sp_match in (("hog", "hog"), ("pig", "hog"), ("bison", "bison"), ("buffalo", "bison"), ("ostrich", "ostrich"), ("alpaca", "alpaca"), ("horse", "horse"), ("poultry", "poultry"), ("chicken", "poultry")):
        if token in text:
            for s in specs:
                if sp_match in str(s.get("species") or "").lower():
                    return s
    return None


def match_cattle_price_lb(group: dict[str, Any], edition: dict[str, Any]) -> tuple[float, str] | None:
    cls = str(group.get("animalClass") or "").lower()
    liv = edition.get("livestock") or {}
    if cls in ("cow", "cull_cow"):
        return (1.95, "SLS/Canfax D1-D2")
    if cls == "bull":
        return (2.25, "SLS/Canfax Bull")
    if cls in ("calf_steer", "calf_heifer", "steer", "heifer"):
        return (4.10, "SLS SK Feeder Ref")
    if cls in ("fed_steer", "fed_heifer", "fed"):
        return (2.85, "Canfax AB Fed")
    weights = liv.get("slsWeights") or []
    if weights:
        w = weights[0]
        raw = re.search(r"([0-9]+(?:\.[0-9]+)?)", str(w.get("steers") or w.get("price") or ""))
        if raw:
            val = float(raw.group(1))
            if val > 20:
                val = val / 100.0
            return (round(val, 2), "SLS SK")
    return None


def evaluate_farm_alerts(
    subscriber: dict[str, Any],
    farm_data: dict[str, Any],
    edition: dict[str, Any],
    sent_keys: set[str] | None = None,
) -> list[dict[str, Any]]:
    if not subscriber.get("priceAlertsOptIn"):
        return []
    if str(subscriber.get("status") or "").lower() == "unsubscribed":
        return []
    email = str(subscriber.get("email") or "").strip().lower()
    if not email:
        return []

    issue_date = str(edition.get("issue_date") or edition.get("issueDate") or edition.get("asOf") or "current")
    sent = sent_keys or set()
    crop_markets = parse_crop_market_prices(edition)
    farms = farm_data.get("farms") if isinstance(farm_data.get("farms"), list) else [farm_data]
    hits: list[dict[str, Any]] = []

    for farm in farms:
        if not isinstance(farm, dict):
            continue
        farm_name = str(farm.get("farmName") or "My Farm")
        for plot in farm.get("plots") or []:
            if not isinstance(plot, dict):
                continue
            if str(plot.get("landType") or "crop") in ("pasture", "hay"):
                continue
            exp_p = float(plot.get("expectedPrice") or plot.get("targetPrice") or 0)
            if exp_p <= 0:
                continue
            ck = match_crop_key(str(plot.get("crop") or ""))
            mkt = crop_markets.get(ck)
            if not mkt:
                continue
            if mkt["price"] >= exp_p:
                item_key = f"{email}|crop:{ck}:{plot.get('plotName') or ck}|{issue_date}"
                if item_key in sent:
                    continue
                hits.append({
                    "itemKey": item_key,
                    "kind": "crop",
                    "farmName": farm_name,
                    "label": str(plot.get("crop") or ck.title()),
                    "unit": f"$/{mkt['unit']}",
                    "expectedPrice": exp_p,
                    "marketPrice": mkt["price"],
                    "source": mkt["source"],
                    "message": (
                        f"Baler Twine Price Alert: {plot.get('crop')} hit ${mkt['price']:.2f}/{mkt['unit']} "
                        f"({mkt['source']}), reaching your target ${exp_p:.2f}/{mkt['unit']}. "
                        f"Reply STOP or update prefs at balertwine.ca."
                    ),
                })

        lp = farm.get("livestockProfile") or {}
        if lp.get("enabled"):
            for grp in lp.get("herdGroups") or []:
                if not isinstance(grp, dict):
                    continue
                price_unit = str(grp.get("priceUnit") or ("head" if grp.get("animalClass") == "custom" and grp.get("pricePerHead") else "lb"))
                exp_val = float(
                    grp.get("expectedPrice")
                    or (grp.get("pricePerHead") if price_unit == "head" else grp.get("pricePerLb"))
                    or 0
                )
                if exp_val <= 0:
                    continue
                mkt_val = 0.0
                mkt_src = ""
                if str(grp.get("animalClass") or "") == "custom":
                    spec = match_specialty_benchmark(grp, edition)
                    if spec:
                        mkt_val = float(spec.get("pricePerHead") or spec.get("priceCad") or 0) if price_unit == "head" else float(spec.get("pricePerLb") or (float(spec.get("priceCad") or 0) / 100.0))
                        mkt_src = str(spec.get("source") or "Prairie Auction")
                else:
                    cat = match_cattle_price_lb(grp, edition)
                    if cat:
                        mkt_val, mkt_src = cat
                if mkt_val > 0 and mkt_val >= exp_val:
                    lbl = str(grp.get("name") or grp.get("species") or grp.get("animalClass") or "Livestock")
                    unit_lbl = "$/hd" if price_unit == "head" else "$/lb"
                    item_key = f"{email}|live:{lbl}|{issue_date}"
                    if item_key in sent:
                        continue
                    hits.append({
                        "itemKey": item_key,
                        "kind": "livestock",
                        "farmName": farm_name,
                        "label": lbl,
                        "unit": unit_lbl,
                        "expectedPrice": exp_val,
                        "marketPrice": mkt_val,
                        "source": mkt_src,
                        "message": (
                            f"Baler Twine Price Alert: {lbl} hit "
                            f"${mkt_val:.0f}/hd" if price_unit == "head" else f"Baler Twine Price Alert: {lbl} hit ${mkt_val:.2f}/lb"
                        ) + f" ({mkt_src}), reaching your target " + (
                            f"${exp_val:.0f}/hd." if price_unit == "head" else f"${exp_val:.2f}/lb."
                        ) + " Unsubscribe: balertwine.ca",
                    })
    return hits


def send_email_alert(to_addr: str, subject: str, body: str, smtp_user: str, smtp_pass: str) -> None:
    msg = EmailMessage()
    msg["From"] = f"Baler Twine Price Alerts <{smtp_user}>"
    msg["To"] = to_addr
    msg["Subject"] = subject
    msg.set_content(body)
    ctx = ssl.create_default_context()
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ctx, timeout=20) as server:
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)


def send_twilio_sms(to_phone_10: str, body: str, sid: str, token: str, from_num: str) -> None:
    url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
    data = urllib.parse.urlencode({"To": f"+1{to_phone_10}", "From": from_num, "Body": body[:320]}).encode("utf-8")
    auth = base64.b64encode(f"{sid}:{token}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(url, data=data, headers={"Authorization": f"Basic {auth}", "Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        resp.read()


def cf_kv_request(method: str, path: str, body: bytes | None = None) -> Any:
    token = os.environ.get("CLOUDFLARE_API_TOKEN") or os.environ.get("BALERTWINE_CF_API_TOKEN") or ""
    account_id = os.environ.get("CLOUDFLARE_ACCOUNT_ID") or ""
    kv_id = os.environ.get("SUBSCRIBERS_KV_ID") or ""
    if not (token and account_id and kv_id):
        raise RuntimeError("Missing CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, or SUBSCRIBERS_KV_ID")
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/storage/kv/namespaces/{kv_id}{path}"
    req = urllib.request.Request(url, data=body, method=method, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8")
    return json.loads(raw) if raw.startswith("{") else raw


def main() -> int:
    parser = argparse.ArgumentParser(description="Check SK crop & livestock price-target alerts.")
    parser.add_argument("--dry-run", action="store_true", help="Evaluate alerts without sending emails/SMS or writing KV.")
    parser.add_argument("--test-fixture", type=str, default="", help="Optional JSON fixture with subscribers[] and farms{}.")
    args = parser.parse_args()

    edition = json.loads(WEEKLY_ISSUE_PATH.read_text(encoding="utf-8"))
    results: list[dict[str, Any]] = []

    if args.test_fixture:
        fx = json.loads(Path(args.test_fixture).read_text(encoding="utf-8"))
        entries = [(s, fx.get("farms", {}).get(s.get("email", "").lower(), {})) for s in fx.get("subscribers", [])]
    elif args.dry_run:
        entries = [
            (
                {
                    "email": "demo@balertwine.ca",
                    "name": "Demo Prairie Farm",
                    "phone": "306-555-0199",
                    "smsCarrier": "sasktel",
                    "priceAlertsOptIn": True,
                    "status": "active",
                },
                {
                    "farms": [
                        {
                            "farmName": "Demo Farm",
                            "plots": [{"plotName": "North", "landType": "crop", "crop": "Canola", "expectedPrice": 15.50}],
                            "livestockProfile": {
                                "enabled": True,
                                "herdGroups": [{"name": "Boer Market Kids", "species": "Goats", "animalClass": "custom", "priceUnit": "head", "pricePerHead": 180}],
                            },
                        }
                    ]
                },
            )
        ]
    else:
        listing = cf_kv_request("GET", "/keys?prefix=sub:")
        keys = [k["name"] for k in (listing.get("result") or []) if isinstance(k, dict) and k.get("name")]
        entries = []
        for k in keys:
            email = k.split(":", 1)[1].strip().lower()
            try:
                sub = json.loads(cf_kv_request("GET", f"/values/{urllib.parse.quote(k, safe='')}"))
                if not sub.get("priceAlertsOptIn") or sub.get("status") == "unsubscribed":
                    continue
                farm_raw = cf_kv_request("GET", f"/values/{urllib.parse.quote('farms:' + email, safe='')}")
                farm_doc = json.loads(farm_raw) if isinstance(farm_raw, str) else {}
                entries.append((sub, farm_doc))
            except Exception:
                continue

    smtp_user = os.environ.get("BALERTWINE_SMTP_USER") or os.environ.get("GMAIL_USER") or ""
    smtp_pass = os.environ.get("BALERTWINE_SMTP_APP_PASSWORD") or os.environ.get("GMAIL_APP_PASSWORD") or ""
    tw_sid = os.environ.get("TWILIO_ACCOUNT_SID") or ""
    tw_tok = os.environ.get("TWILIO_AUTH_TOKEN") or ""
    tw_from = os.environ.get("TWILIO_FROM_NUMBER") or ""

    for sub, farm_doc in entries:
        email = str(sub.get("email") or "").strip().lower()
        sent_keys: set[str] = set()
        if not args.dry_run and not args.test_fixture:
            try:
                raw_sent = cf_kv_request("GET", f"/values/{urllib.parse.quote('alert_sent:' + email, safe='')}")
                sent_keys = set(json.loads(raw_sent)) if raw_sent else set()
            except Exception:
                sent_keys = set()

        hits = evaluate_farm_alerts(sub, farm_doc, edition, sent_keys)
        sms_addr = build_carrier_sms_address(sub.get("phone"), sub.get("smsCarrier"))
        p10 = normalize_phone_10(sub.get("phone"))

        for h in hits:
            channels: list[str] = ["email"]
            if sms_addr:
                channels.append(f"carrier_sms:{sms_addr}")
            if tw_sid and tw_tok and tw_from and p10:
                channels.append(f"twilio:+1{p10}")

            if not args.dry_run:
                if smtp_user and smtp_pass:
                    send_email_alert(email, f"Baler Twine Price Alert: {h['label']}", h["message"], smtp_user, smtp_pass)
                    if sms_addr:
                        send_email_alert(sms_addr, "Price Alert", h["message"][:150], smtp_user, smtp_pass)
                if tw_sid and tw_tok and tw_from and p10:
                    send_twilio_sms(p10, h["message"], tw_sid, tw_tok, tw_from)
                sent_keys.add(h["itemKey"])

            results.append({"email": email, "channels": channels, **h})

        if not args.dry_run and not args.test_fixture and hits:
            cf_kv_request("PUT", f"/values/{urllib.parse.quote('alert_sent:' + email, safe='')}", json.dumps(sorted(sent_keys)).encode("utf-8"))

    print(json.dumps({"ok": True, "dryRun": args.dry_run, "alertsTriggered": len(results), "alerts": results}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
