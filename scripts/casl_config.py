#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Shared CASL compliance helpers for email and SMS dispatches."""

from __future__ import annotations

import os
import re
from urllib.parse import quote

SENDER_NAME = os.environ.get("BALERTWINE_SENDER_NAME", "Baler Twine — Saskatchewan Farm Weekly").strip()
SENDER_EMAIL = os.environ.get("BALER_FROM_EMAIL", "balertwineweekly@gmail.com").strip()
SENDER_WEBSITE = os.environ.get("BALERTWINE_SITE_URL", "https://balertwine.ca").strip().rstrip("/")
SENDER_PHONE = os.environ.get("BALERTWINE_CONTACT_PHONE", "").strip()
MAILING_ADDRESS_PLACEHOLDER = (
    "[Physical / PO Box Mailing Address — set BALERTWINE_MAILING_ADDRESS], Saskatoon, SK, Canada"
)

_SCOPE_SHORT_CODES: dict[str, str] = {
    "all": "a",
    "newsletter": "n",
    "price_alerts": "p",
    "agro_alerts": "g",
}


def get_mailing_address(override: str | None = None) -> str:
    """Return the configured physical/PO Box mailing address, or the explicit placeholder."""
    raw = (override if override is not None else os.environ.get("BALERTWINE_MAILING_ADDRESS", "")).strip()
    return raw if raw else MAILING_ADDRESS_PLACEHOLDER


def has_real_mailing_address(addr: str | None = None) -> bool:
    """Return True only when a non-placeholder physical/PO Box mailing address is configured."""
    val = get_mailing_address(addr).strip()
    if not val:
        return False
    low = val.lower()
    if "[" in val or "insert" in low or "placeholder" in low or "set balertwine_mailing_address" in low:
        return False
    return True


def build_unsubscribe_url(
    email: str,
    token: str,
    base_url: str = SENDER_WEBSITE,
    scope: str = "all",
    compact: bool = False,
) -> str:
    """Build a tokenized 1-click unsubscribe URL, or a preview-only fallback anchor."""
    base = str(base_url or SENDER_WEBSITE).strip().rstrip("/")
    em = str(email or "").strip().lower()
    tok = str(token or "").strip()
    sc = str(scope or "all").strip().lower() or "all"
    if not em or not tok:
        return f"{base}/#subscribe"
    if compact:
        short = _SCOPE_SHORT_CODES.get(sc, "a")
        return f"{base}/api/unsubscribe?e={quote(em, safe='')}&t={quote(tok, safe='')}&s={short}"
    url = f"{base}/api/unsubscribe?email={quote(em, safe='')}&token={quote(tok, safe='')}"
    if sc != "all":
        url += f"&scope={quote(sc, safe='')}"
    return url


def build_rfc8058_headers(unsubscribe_url: str) -> dict[str, str]:
    """Return RFC 8058 one-click List-Unsubscribe headers for tokenized unsubscribe endpoints."""
    url = str(unsubscribe_url or "").strip()
    if "/api/unsubscribe" not in url:
        return {}
    return {
        "List-Unsubscribe": f"<{url}>",
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    }


def build_email_casl_footer_text(
    unsubscribe_url: str,
    *,
    scope_label: str = "alerts",
    base_url: str = SENDER_WEBSITE,
    mailing_address: str | None = None,
) -> str:
    """Build a CASL-compliant plain-text email footer with sender identity, address, and 1-click opt-out."""
    base = str(base_url or SENDER_WEBSITE).strip().rstrip("/")
    addr = get_mailing_address(mailing_address)
    contact_parts = [SENDER_EMAIL]
    if SENDER_PHONE:
        contact_parts.append(SENDER_PHONE)
    contact_parts.append(f"{base}/terms/")
    contact_line = " | ".join(contact_parts)
    return "\n".join([
        "---",
        f"Sender: {SENDER_NAME}",
        f"Mailing Address: {addr}",
        f"Contact: {contact_line}",
        f"One-click unsubscribe ({scope_label}): {unsubscribe_url}",
        f"Manage preferences: {base}/#subscribe",
    ])


def build_sms_casl_message(alert_text: str, unsubscribe_url: str, max_len: int = 160) -> str:
    """Format an SMS alert that never says 'Reply STOP' and always preserves the full unsubscribe URL."""
    url = str(unsubscribe_url or "").strip()
    cleaned = re.sub(r"\s*Reply\s+STOP[^.]*\.?", "", str(alert_text or ""), flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not url:
        return cleaned[:max_len].rstrip() if max_len > 0 else cleaned
    suffix = f" Opt out: {url}"
    if max_len <= 0 or len(cleaned) + len(suffix) <= max_len:
        return f"{cleaned}{suffix}" if cleaned else suffix.lstrip()
    budget = max_len - len(suffix)
    if budget <= 4:
        return suffix.lstrip()
    trimmed = cleaned[: budget - 1].rstrip(" ,.;:-")
    if " " in trimmed and budget > 12:
        word_cut = trimmed.rsplit(" ", 1)[0].rstrip(" ,.;:-")
        if len(word_cut) >= budget // 2:
            trimmed = word_cut
    return f"{trimmed}…{suffix}"
