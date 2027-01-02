#!/usr/bin/env python3
"""
Check Saskatchewan crop & livestock expected-price targets AND price swings (>= swing-pct)
against live weekly benchmarks, then dispatch free alerts via:
  1. Connected `gmail` CLI (`balertwineweekly@gmail.com`) — zero extra accounts/passwords
  2. SMTP fallback (if `gmail` CLI is unavailable and `BALERTWINE_SMTP_*` / `GMAIL_*` vars are set)
  3. Free Canadian carrier email-to-SMS gateways (`@pcs.sasktel.com`, `@msg.telus.com`, etc.)
  4. Optional Twilio REST API when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` are set

Usage:
  python3 scripts/check_price_alerts.py --dry-run
  python3 scripts/check_price_alerts.py --test-fixture tests/fixture_alerts.json --dry-run
  python3 scripts/check_price_alerts.py --swing-pct 4.0   # Live mode: reads/writes Cloudflare KV & sends alerts
"""
from __future__ import annotations

import argparse
import base64
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import smtplib
import ssl
import subprocess
import sys
import tempfile
from typing import Any
import urllib.error
import urllib.parse
import urllib.request
from email.message import EmailMessage

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
WEEKLY_ISSUE_PATH = ROOT / "data" / "weekly-issue.json"

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from casl_config import (  # type: ignore
    SENDER_EMAIL,
    build_email_casl_footer_text,
    build_rfc8058_headers,
    build_sms_casl_message,
    build_unsubscribe_url,
    has_real_mailing_address,
)

DEFAULT_ACCOUNT_ID = "1531dcf1c195a26c83d17c9af3df847f"
DEFAULT_SUBSCRIBERS_KV_ID = "6206e6054a8148fb9d2813e8cde91182"
DEFAULT_SWING_PCT = 4.0
MAX_SENT_KEYS = 200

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


def build_price_snapshot(edition: dict[str, Any]) -> dict[str, float]:
    snap: dict[str, float] = {}
    for ck, info in parse_crop_market_prices(edition).items():
        if float(info.get("price") or 0) > 0:
            snap[f"crop:{ck}"] = round(float(info["price"]), 4)
    for spec in (edition.get("livestock") or {}).get("specialtyBenchmarks") or []:
        sp = re.sub(r"[^a-z0-9]+", "_", str(spec.get("species") or "").lower()).strip("_")
        cat = re.sub(r"[^a-z0-9]+", "_", str(spec.get("category") or "").lower()).strip("_")
        val = float(spec.get("pricePerHead") or spec.get("priceCad") or 0)
        if sp and cat and val > 0:
            snap[f"live:{sp}:{cat}"] = round(val, 2)
    for cls in ("cow", "cull_cow", "bull", "calf_steer", "calf_heifer", "fed_steer"):
        cat_ref = match_cattle_price_lb({"animalClass": cls}, edition)
        if cat_ref and cat_ref[0] > 0:
            snap[f"cattle:{cls}"] = round(float(cat_ref[0]), 2)
    return snap


def _fmt_price(val: float, unit_lbl: str) -> str:
    if "/hd" in unit_lbl:
        return f"${val:.0f}/hd"
    return f"${val:.2f}{unit_lbl.replace('$', '')}"


def evaluate_farm_alerts(
    subscriber: dict[str, Any],
    farm_data: dict[str, Any],
    edition: dict[str, Any],
    sent_keys: set[str] | None = None,
    prev_snapshot: dict[str, float] | None = None,
    swing_pct: float = DEFAULT_SWING_PCT,
    today_str: str | None = None,
) -> list[dict[str, Any]]:
    if not subscriber.get("priceAlertsOptIn"):
        return []
    if str(subscriber.get("status") or "").lower() == "unsubscribed":
        return []
    email = str(subscriber.get("email") or "").strip().lower()
    if not email:
        return []

    token = str(subscriber.get("unsubscribeToken") or "").strip()
    unsub_url = build_unsubscribe_url(email, token, scope="price_alerts")
    sms_unsub_url = build_unsubscribe_url(email, token, scope="price_alerts", compact=True)
    email_footer = build_email_casl_footer_text(unsub_url, scope_label="price alerts")

    def _with_casl_payload(hit: dict[str, Any], core_text: str) -> dict[str, Any]:
        hit["unsubscribeUrl"] = unsub_url
        hit["smsUnsubscribeUrl"] = sms_unsub_url
        hit["emailBody"] = f"{core_text}\n\n{email_footer}"
        hit["smsMessage"] = build_sms_casl_message(core_text, sms_unsub_url, max_len=160)
        hit["message"] = f"{core_text} Opt out: {unsub_url}"
        return hit

    day_key = today_str or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    sent = sent_keys or set()
    prev = prev_snapshot or {}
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
            ck = match_crop_key(str(plot.get("crop") or ""))
            mkt = crop_markets.get(ck)
            if not mkt:
                continue
            mkt_price = float(mkt["price"])
            unit_lbl = f"$/{mkt['unit']}"
            lbl = str(plot.get("crop") or ck.title())
            plot_name = str(plot.get("plotName") or ck)

            exp_p = float(plot.get("expectedPrice") or plot.get("targetPrice") or 0)
            if exp_p > 0 and mkt_price >= exp_p:
                item_key = f"{email}|target:crop:{ck}:{plot_name}|{day_key}"
                if item_key not in sent:
                    core_text = (
                        f"Baler Twine Price Alert: {lbl} hit {_fmt_price(mkt_price, unit_lbl)} "
                        f"({mkt['source']}), reaching your target {_fmt_price(exp_p, unit_lbl)}."
                    )
                    hits.append(_with_casl_payload({
                        "itemKey": item_key,
                        "alertType": "target_hit",
                        "kind": "crop",
                        "farmName": farm_name,
                        "label": lbl,
                        "unit": unit_lbl,
                        "expectedPrice": exp_p,
                        "marketPrice": mkt_price,
                        "source": mkt["source"],
                    }, core_text))

            prev_p = float(prev.get(f"crop:{ck}") or 0)
            if swing_pct > 0 and prev_p > 0:
                pct_chg = ((mkt_price - prev_p) / prev_p) * 100.0
                if abs(pct_chg) >= swing_pct:
                    item_key = f"{email}|swing:crop:{ck}|{day_key}"
                    if item_key not in sent:
                        sign = "+" if pct_chg >= 0 else ""
                        core_text = (
                            f"Baler Twine Price Swing: {lbl} moved {sign}{pct_chg:.1f}% "
                            f"to {_fmt_price(mkt_price, unit_lbl)} (was {_fmt_price(prev_p, unit_lbl)})."
                        )
                        hits.append(_with_casl_payload({
                            "itemKey": item_key,
                            "alertType": "price_swing",
                            "kind": "crop",
                            "farmName": farm_name,
                            "label": lbl,
                            "unit": unit_lbl,
                            "previousPrice": prev_p,
                            "marketPrice": mkt_price,
                            "swingPct": round(pct_chg, 2),
                            "source": mkt["source"],
                        }, core_text))

        lp = farm.get("livestockProfile") or {}
        if lp.get("enabled"):
            for grp in lp.get("herdGroups") or []:
                if not isinstance(grp, dict):
                    continue
                is_custom = str(grp.get("animalClass") or "") == "custom"
                price_unit = str(grp.get("priceUnit") or ("head" if is_custom and grp.get("pricePerHead") else "lb"))
                exp_val = float(
                    grp.get("expectedPrice")
                    or (grp.get("pricePerHead") if price_unit == "head" else grp.get("pricePerLb"))
                    or 0
                )
                mkt_val = 0.0
                mkt_src = ""
                snap_key = ""
                if is_custom:
                    spec = match_specialty_benchmark(grp, edition)
                    if spec:
                        mkt_val = (
                            float(spec.get("pricePerHead") or spec.get("priceCad") or 0)
                            if price_unit == "head"
                            else float(spec.get("pricePerLb") or (float(spec.get("priceCad") or 0) / 100.0))
                        )
                        mkt_src = str(spec.get("source") or "Prairie Auction")
                        sp_k = re.sub(r"[^a-z0-9]+", "_", str(spec.get("species") or "").lower()).strip("_")
                        cat_k = re.sub(r"[^a-z0-9]+", "_", str(spec.get("category") or "").lower()).strip("_")
                        snap_key = f"live:{sp_k}:{cat_k}"
                else:
                    cls = str(grp.get("animalClass") or "").lower()
                    cat = match_cattle_price_lb(grp, edition)
                    if cat:
                        mkt_val, mkt_src = cat
                        snap_key = f"cattle:{cls}"

                if mkt_val <= 0:
                    continue
                lbl = str(grp.get("name") or grp.get("species") or grp.get("animalClass") or "Livestock")
                unit_lbl = "$/hd" if price_unit == "head" else "$/lb"

                if exp_val > 0 and mkt_val >= exp_val:
                    item_key = f"{email}|target:live:{lbl}|{day_key}"
                    if item_key not in sent:
                        core_text = (
                            f"Baler Twine Price Alert: {lbl} hit {_fmt_price(mkt_val, unit_lbl)} "
                            f"({mkt_src}), reaching your target {_fmt_price(exp_val, unit_lbl)}."
                        )
                        hits.append(_with_casl_payload({
                            "itemKey": item_key,
                            "alertType": "target_hit",
                            "kind": "livestock",
                            "farmName": farm_name,
                            "label": lbl,
                            "unit": unit_lbl,
                            "expectedPrice": exp_val,
                            "marketPrice": mkt_val,
                            "source": mkt_src,
                        }, core_text))

                prev_val = float(prev.get(snap_key) or 0) if snap_key else 0.0
                if swing_pct > 0 and prev_val > 0:
                    pct_chg = ((mkt_val - prev_val) / prev_val) * 100.0
                    if abs(pct_chg) >= swing_pct:
                        item_key = f"{email}|swing:live:{lbl}|{day_key}"
                        if item_key not in sent:
                            sign = "+" if pct_chg >= 0 else ""
                            core_text = (
                                f"Baler Twine Price Swing: {lbl} moved {sign}{pct_chg:.1f}% "
                                f"to {_fmt_price(mkt_val, unit_lbl)} (was {_fmt_price(prev_val, unit_lbl)})."
                            )
                            hits.append(_with_casl_payload({
                                "itemKey": item_key,
                                "alertType": "price_swing",
                                "kind": "livestock",
                                "farmName": farm_name,
                                "label": lbl,
                                "unit": unit_lbl,
                                "previousPrice": prev_val,
                                "marketPrice": mkt_val,
                                "swingPct": round(pct_chg, 2),
                                "source": mkt_src,
                            }, core_text))

    # Also evaluate standalone subscriber priceTargets (e.g., set directly at signup / alerts widget)
    for target in subscriber.get("priceTargets") or []:
        if not isinstance(target, dict):
            continue
        comm = str(target.get("commodity") or "").strip()
        if not comm:
            continue
        ck = match_crop_key(comm)
        mkt = crop_markets.get(ck)
        if not mkt:
            continue
        try:
            tgt = float(target.get("targetPrice") or 0)
        except (TypeError, ValueError):
            continue
        mkt_price = float(mkt["price"])
        if tgt > 0 and mkt_price >= tgt:
            item_key = f"{email}|direct_target:{ck}:{tgt}|{day_key}"
            if item_key not in sent:
                unit_lbl = f"$/{mkt['unit']}"
                lbl = str(mkt.get("label") or comm)
                core_text = (
                    f"Baler Twine Price Alert: {lbl} hit {_fmt_price(mkt_price, unit_lbl)} "
                    f"({mkt['source']}), reaching your target {_fmt_price(tgt, unit_lbl)}."
                )
                hits.append(_with_casl_payload({
                    "itemKey": item_key,
                    "alertType": "target_hit",
                    "kind": "crop_direct_target",
                    "farmName": str(subscriber.get("name") or "Subscriber Alert"),
                    "label": lbl,
                    "unit": unit_lbl,
                    "expectedPrice": tgt,
                    "marketPrice": mkt_price,
                    "source": mkt["source"],
                }, core_text))

    return hits


def send_via_gmail_cli(to_addr: str, subject: str, body: str) -> tuple[bool, str]:
    gmail_bin = shutil.which("gmail") or "/opt/antigravity/plugins/gmail/skills/gmail/scripts/gmail"
    if not shutil.which("gmail") and not Path(gmail_bin).is_file():
        return False, "gmail CLI not found"
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as tmp:
        tmp.write(body)
        body_path = Path(tmp.name)
    try:
        cmd = [
            gmail_bin,
            "mutate",
            "send",
            "--to",
            to_addr,
            "--subject",
            subject,
            "--body-file",
            str(body_path),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False, timeout=30)
        if proc.returncode != 0:
            return False, (proc.stderr.strip() or proc.stdout.strip() or f"exit {proc.returncode}")
        return True, f"gmail_cli: {proc.stdout.strip()[:120]}"
    finally:
        body_path.unlink(missing_ok=True)


def build_email_alert_message(
    to_addr: str,
    subject: str,
    body: str,
    smtp_user: str,
    unsubscribe_url: str = "",
) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = f"Baler Twine Price Alerts <{smtp_user or SENDER_EMAIL}>"
    msg["To"] = to_addr
    msg["Subject"] = subject
    for hk, hv in build_rfc8058_headers(unsubscribe_url).items():
        msg[hk] = hv
    msg.set_content(body)
    return msg


def send_email_alert(
    to_addr: str,
    subject: str,
    body: str,
    smtp_user: str,
    smtp_pass: str,
    unsubscribe_url: str = "",
) -> None:
    msg = build_email_alert_message(to_addr, subject, body, smtp_user, unsubscribe_url=unsubscribe_url)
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
    account_id = os.environ.get("CLOUDFLARE_ACCOUNT_ID") or DEFAULT_ACCOUNT_ID
    kv_id = os.environ.get("SUBSCRIBERS_KV_ID") or DEFAULT_SUBSCRIBERS_KV_ID
    if not token:
        raise RuntimeError("Missing CLOUDFLARE_API_TOKEN / BALERTWINE_CF_API_TOKEN")
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/storage/kv/namespaces/{kv_id}{path}"
    req = urllib.request.Request(url, data=body, method=method, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8")
    return json.loads(raw) if raw.startswith("{") else raw


def _dispatch_email_or_sms(
    to_addr: str,
    subject: str,
    body: str,
    smtp_user: str,
    smtp_pass: str,
    unsubscribe_url: str = "",
) -> tuple[bool, str]:
    # Prefer SMTP when configured so RFC 8058 List-Unsubscribe headers are attached.
    if smtp_user and smtp_pass:
        send_email_alert(to_addr, subject, body, smtp_user, smtp_pass, unsubscribe_url=unsubscribe_url)
        return True, "smtp"
    ok, info = send_via_gmail_cli(to_addr, subject, body)
    if ok:
        return True, info
    return False, info


def main() -> int:
    parser = argparse.ArgumentParser(description="Check SK crop & livestock price-target and price-swing alerts.")
    parser.add_argument("--dry-run", action="store_true", help="Evaluate alerts without sending emails/SMS or writing KV.")
    parser.add_argument("--test-fixture", type=str, default="", help="Optional JSON fixture with subscribers[], farms{}, and optional prevSnapshot{}.")
    parser.add_argument("--swing-pct", type=float, default=DEFAULT_SWING_PCT, help="Percentage move threshold for price swing alerts (default 4.0).")
    parser.add_argument(
        "--allow-placeholder-address",
        action="store_true",
        help="Allow live sends even when BALERTWINE_MAILING_ADDRESS is still a placeholder.",
    )
    args = parser.parse_args()

    if not args.dry_run and not args.test_fixture and not args.allow_placeholder_address and not has_real_mailing_address():
        print(
            "ERROR: Refusing live alert send without a real physical/PO Box mailing address. "
            "Set BALERTWINE_MAILING_ADDRESS or pass --allow-placeholder-address for non-production testing.",
            file=sys.stderr,
        )
        return 1

    edition = json.loads(WEEKLY_ISSUE_PATH.read_text(encoding="utf-8"))
    current_snapshot = build_price_snapshot(edition)
    prev_snapshot: dict[str, float] = {}
    results: list[dict[str, Any]] = []

    if args.test_fixture:
        fx = json.loads(Path(args.test_fixture).read_text(encoding="utf-8"))
        entries = [(s, fx.get("farms", {}).get(s.get("email", "").lower(), {})) for s in fx.get("subscribers", [])]
        prev_snapshot = fx.get("prevSnapshot") or {}
    elif args.dry_run:
        prev_snapshot = dict(current_snapshot)
        if "crop:canola" in prev_snapshot:
            prev_snapshot["crop:canola"] = round(prev_snapshot["crop:canola"] / 1.05, 2)
        entries = [
            (
                {
                    "email": "demo@balertwine.ca",
                    "name": "Demo Prairie Farm",
                    "phone": "306-555-0199",
                    "smsCarrier": "sasktel",
                    "priceAlertsOptIn": True,
                    "status": "active",
                    "unsubscribeToken": "demo_unsub_token_0001",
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
        try:
            raw_snap = cf_kv_request("GET", "/values/price_snapshot:latest")
            prev_snapshot = json.loads(raw_snap) if isinstance(raw_snap, str) and raw_snap.strip().startswith("{") else {}
        except Exception:
            prev_snapshot = {}

        listing = cf_kv_request("GET", "/keys?prefix=sub:")
        keys = [k["name"] for k in (listing.get("result") or []) if isinstance(k, dict) and k.get("name")]
        entries = []
        for k in keys:
            email = k.split(":", 1)[1].strip().lower()
            try:
                sub = json.loads(cf_kv_request("GET", f"/values/{urllib.parse.quote(k, safe='')}"))
                if not sub.get("priceAlertsOptIn") or sub.get("status") == "unsubscribed":
                    continue
                if not str(sub.get("unsubscribeToken") or "").strip():
                    sub["unsubscribeToken"] = secrets.token_hex(18)
                    cf_kv_request("PUT", f"/values/{urllib.parse.quote(k, safe='')}", json.dumps(sub).encode("utf-8"))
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

        hits = evaluate_farm_alerts(
            sub,
            farm_doc,
            edition,
            sent_keys,
            prev_snapshot=prev_snapshot,
            swing_pct=args.swing_pct,
        )
        sms_addr = build_carrier_sms_address(sub.get("phone"), sub.get("smsCarrier"))
        p10 = normalize_phone_10(sub.get("phone"))

        for h in hits:
            channels: list[str] = []
            delivery_status: dict[str, str] = {}
            subj = (
                f"Baler Twine Price Swing: {h['label']}"
                if h.get("alertType") == "price_swing"
                else f"Baler Twine Price Alert: {h['label']}"
            )
            if args.dry_run:
                channels = ["email"]
                if sms_addr:
                    channels.append(f"carrier_sms:{sms_addr}")
                if tw_sid and tw_tok and tw_from and p10:
                    channels.append(f"twilio:+1{p10}")
            else:
                ok_em, info_em = _dispatch_email_or_sms(
                    email,
                    subj,
                    h["emailBody"],
                    smtp_user,
                    smtp_pass,
                    unsubscribe_url=h["unsubscribeUrl"],
                )
                channels.append("email")
                delivery_status["email"] = info_em if ok_em else f"failed:{info_em}"
                if sms_addr:
                    ok_sms, info_sms = _dispatch_email_or_sms(
                        sms_addr,
                        "Price Alert",
                        h["smsMessage"],
                        smtp_user,
                        smtp_pass,
                    )
                    channels.append(f"carrier_sms:{sms_addr}")
                    delivery_status["carrier_sms"] = info_sms if ok_sms else f"failed:{info_sms}"
                if tw_sid and tw_tok and tw_from and p10:
                    send_twilio_sms(p10, h["smsMessage"], tw_sid, tw_tok, tw_from)
                    channels.append(f"twilio:+1{p10}")
                    delivery_status["twilio"] = "sent"
                if ok_em:
                    sent_keys.add(h["itemKey"])

            row_out = {"email": email, "channels": channels, **h}
            if delivery_status:
                row_out["delivery"] = delivery_status
            results.append(row_out)

        if not args.dry_run and not args.test_fixture and hits:
            pruned = sorted(sent_keys)[-MAX_SENT_KEYS:]
            cf_kv_request("PUT", f"/values/{urllib.parse.quote('alert_sent:' + email, safe='')}", json.dumps(pruned).encode("utf-8"))

    if not args.dry_run and not args.test_fixture:
        cf_kv_request("PUT", "/values/price_snapshot:latest", json.dumps(current_snapshot).encode("utf-8"))

    target_count = sum(1 for r in results if r.get("alertType") == "target_hit")
    swing_count = sum(1 for r in results if r.get("alertType") == "price_swing")
    print(json.dumps({
        "ok": True,
        "dryRun": args.dry_run,
        "swingPctThreshold": args.swing_pct,
        "alertsTriggered": len(results),
        "targetHits": target_count,
        "priceSwings": swing_count,
        "alerts": results,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
