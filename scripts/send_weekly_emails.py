#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Dual-email generator, retina chart renderer, and Gmail sender for Baler Twine.

Generates two strictly separated HTML emails:
  1. Customer Weekly Brief (`customer_brief.html`)
     - Consumer-only Saskatchewan farm update (no backend, admin, traffic, or billing chatter).
     - Business-publication 620px inline-CSS layout with embedded editorial photography,
       high-DPI charts (`assets/email/canola_trend_latest.png`, `inputs_snapshot_latest.png`),
       4-quadrant PDQ canola bids, weather outlook, key dates, and CASL unsubscribe footer.
  2. Admin Technical & Performance Report (`admin_report.html`)
     - Technical dashboard sent ONLY to site administrators (`ruwindafdo@gmail.com`).
     - Covers 7-day KV website readings/analytics, subscriber demographics, pipeline & QA health,
       dormant billing/tier status, moderation queue counts, and email delivery summary.

Admins receive BOTH emails (a direct copy of the Customer Weekly Brief + the Admin Technical Report).
Customers receive ONLY the Customer Weekly Brief via BCC so addresses stay private.
"""

from __future__ import annotations

import argparse
from collections import Counter
from datetime import datetime, timezone
import html as html_lib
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
import urllib.parse
import urllib.request
from email.message import EmailMessage

from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from casl_config import (  # type: ignore
    SENDER_EMAIL,
    SENDER_NAME,
    build_email_casl_footer_text,
    build_rfc8058_headers,
    build_unsubscribe_url,
    get_mailing_address,
    has_real_mailing_address,
)

SITE_DIR = SCRIPT_DIR.parent
EMAIL_ASSETS_DIR = SITE_DIR / "assets" / "email"
DEFAULT_BASE_URL = "https://balertwine.ca"
SENDER_ADDRESS = os.environ.get("BALER_FROM_EMAIL", "balertwineweekly@gmail.com")
DEFAULT_ADMIN_EMAILS = ["ruwindafdo@gmail.com"]

FONT_REGULAR_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

BANNED_CUSTOMER_PHRASES = [
    "admin_emails",
    "sqlite",
    "rag knowledge",
    "paid account options are turned off",
    "no paid tiers active",
    "account tiers are currently turned off",
    "cloudflare kv",
    "7-day analytics",
    "unique visitors",
    "active subscribers",
    "moderation queue",
    "deploy_cloudflare",
    "git commit",
    "wrangler",
]


def _esc(val: object) -> str:
    return html_lib.escape(str("" if val is None else val), quote=True)


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    path = FONT_BOLD_PATH if bold else FONT_REGULAR_PATH
    try:
        return ImageFont.truetype(path, size=size)
    except OSError:
        return ImageFont.load_default()


def _load_json(path: Path, default: object) -> object:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _parse_money_first(text: str) -> float | None:
    m = re.search(r"\$([\d,]+(?:\.\d+)?)", str(text or ""))
    if not m:
        return None
    try:
        return float(m.group(1).replace(",", ""))
    except ValueError:
        return None


def _parse_cad_per_lb_n(text: str) -> str:
    m = re.search(r"~?\$[\d.]+\s*CAD/lb\s*N", str(text or ""), flags=re.IGNORECASE)
    return m.group(0).replace(" CAD/lb N", "/lb N").replace("CAD/lb N", "/lb N") if m else ""


def _short_fert_name(name: str) -> str:
    s = str(name or "").strip()
    if "Urea" in s:
        return "Urea (46-0-0)"
    if "Anhydrous" in s or "NH3" in s:
        return "NH3 (82-0-0)"
    if "MAP" in s:
        return "MAP (11-52-0)"
    if "DAP" in s:
        return "DAP (18-46-0)"
    if "Potash" in s or "MOP" in s:
        return "Potash (0-0-60)"
    if "UAN 28" in s or "UAN28" in s:
        return "UAN 28%"
    if "UAN 32" in s or "UAN32" in s:
        return "UAN 32%"
    return s[:20]


def _short_month_label(ym: str) -> str:
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    m = re.match(r"^(\d{4})-(\d{2})$", str(ym or ""))
    if not m:
        return str(ym or "")[:7]
    yr = m.group(1)[2:]
    mo = int(m.group(2))
    if 1 <= mo <= 12:
        return f"{months[mo - 1]} '{yr}"
    return str(ym)


def _draw_dashed_line(
    draw: ImageDraw.ImageDraw,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    fill: tuple[int, int, int, int] | str,
    width: int = 3,
    dash: int = 16,
    gap: int = 10,
) -> None:
    dx = x2 - x1
    dy = y2 - y1
    length = (dx * dx + dy * dy) ** 0.5
    if length <= 0:
        return
    ux, uy = dx / length, dy / length
    pos = 0.0
    while pos < length:
        end = min(pos + dash, length)
        draw.line(
            [(x1 + ux * pos, y1 + uy * pos), (x1 + ux * end, y1 + uy * end)],
            fill=fill,
            width=width,
        )
        pos += dash + gap


def generate_canola_chart(ed: dict, statcan_data: dict, out_path: Path) -> Path:
    """Render 1200x520 (drawn at 2x 2400x1040) Canola 1-Year Trend + 2-Month Outlook PNG."""
    W, H = 2400, 1040
    img = Image.new("RGBA", (W, H), (250, 248, 243, 255))
    draw = ImageDraw.Draw(img)

    # Outer card & subtle border
    draw.rounded_rectangle([12, 12, W - 12, H - 12], radius=28, fill=(255, 255, 255, 255), outline=(214, 222, 215, 255), width=4)
    # Top forest green header bar
    draw.rounded_rectangle([12, 12, W - 12, 152], radius=28, fill=(20, 54, 36, 255))
    draw.rectangle([12, 110, W - 12, 152], fill=(20, 54, 36, 255))
    draw.rectangle([12, 150, W - 12, 156], fill=(217, 119, 6, 255))

    canola = ((statcan_data.get("commodities") or {}).get("canola")) or {}
    stats = canola.get("stats") or {}
    full_hist = list(canola.get("history") or [])
    hist = full_hist[-10:] if len(full_hist) >= 10 else full_hist
    bridge = list(canola.get("lagBridge") or [])
    fc = list(canola.get("forecast2m") or canola.get("forecast6m") or [])[:2]
    mean5 = float(stats.get("mean5Yr") or 747.0)

    ice = ed.get("ice_canola_par") or {}
    ice_val = ice.get("futuresCadTonne")
    pdq_low = ice.get("skSpotLowBu")
    pdq_high = ice.get("skSpotHighBu")
    ice_contract = ice.get("contract") or "Mar '27"

    # Header titles
    draw.text((64, 42), "Saskatchewan Canola — 1-Year Trend & 2-Month Outlook", fill=(255, 255, 255, 255), font=_font(44, bold=True))
    fc_win = f" ({fc[0].get('date')}–{fc[-1].get('date')})" if fc else ""
    sub = f"Monthly SK farm-gate prices (CAD/tonne) with 5-yr avg & forward outlook{fc_win}"
    draw.text((64, 100), sub, fill=(209, 232, 218, 255), font=_font(25))

    # Top-right callout pill (auto-sized with generous padding)
    if ice_val:
        f_top = _font(27, bold=True)
        f_sub = _font(22, bold=True)
        pill_txt = f"ICE {ice_contract}: ${float(ice_val):,.2f}/t"
        pill_sub = f"PDQ SK Spot: ${float(pdq_low):.2f}–${float(pdq_high):.2f}/bu" if (pdq_low and pdq_high) else ""
        t_w = draw.textbbox((0, 0), pill_txt, font=f_top)[2]
        s_w = draw.textbbox((0, 0), pill_sub, font=f_sub)[2] if pill_sub else 0
        pw_pill = max(t_w, s_w) + 56
        ph_pill = 96
        px1 = W - 48 - pw_pill
        py1 = 34
        draw.rounded_rectangle([px1, py1, px1 + pw_pill, py1 + ph_pill], radius=18, fill=(28, 78, 52, 255), outline=(110, 231, 183, 220), width=3)
        draw.text((px1 + 28, py1 + 14), pill_txt, fill=(255, 255, 255, 255), font=f_top)
        if pill_sub:
            draw.text((px1 + 28, py1 + 54), pill_sub, fill=(252, 211, 77, 255), font=f_sub)

    # Plot area
    pad_l, pad_r, pad_t, pad_b = 158, 96, 240, 150
    pw = W - pad_l - pad_r
    ph = H - pad_t - pad_b

    all_vals = [float(p.get("value") or 0) for p in hist] + [float(b.get("value") or 0) for b in bridge] + [mean5]
    for f in fc:
        all_vals.append(float(f.get("low1Sd") or f.get("forecast") or 0))
        all_vals.append(float(f.get("high1Sd") or f.get("forecast") or 0))
    vmin = min(all_vals) if all_vals else 600.0
    vmax = max(all_vals) if all_vals else 850.0
    span = max(vmax - vmin, 40.0)
    y_min = float(int((vmin - span * 0.16) // 25) * 25)
    y_max = float(int((vmax + span * 0.16 + 24) // 25) * 25)
    if y_max <= y_min:
        y_max = y_min + 100.0

    total_pts = max(len(hist) + len(bridge) + len(fc), 2)

    def x_for(idx: int) -> float:
        return pad_l + (idx / max(total_pts - 1, 1)) * pw

    def y_for(val: float) -> float:
        return pad_t + ph - ((val - y_min) / (y_max - y_min)) * ph

    # Translucent overlay layer for true alpha-blended fills
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    anchor_idx = max(0, len(hist) + len(bridge) - 1)
    # Forecast zone backdrop starting from current calendar month (after lag bridge)
    if (hist or bridge) and fc:
        split_x = x_for(anchor_idx)
        od.rectangle([split_x, pad_t, pad_l + pw, pad_t + ph], fill=(224, 242, 254, 90))

    # Historical area fill (true translucent emerald)
    pts = [(x_for(i), y_for(float(p.get("value") or 0))) for i, p in enumerate(hist)] if hist else []
    if len(pts) >= 2:
        poly = pts + [(pts[-1][0], pad_t + ph), (pts[0][0], pad_t + ph)]
        od.polygon(poly, fill=(21, 107, 67, 46))

    # Release-lag bridge points (dotted amber line between StatCan latest and current month)
    bridge_line = []
    if pts and bridge:
        bridge_line = [pts[-1]] + [
            (x_for(len(hist) + k), y_for(float(b.get("value") or 0))) for k, b in enumerate(bridge)
        ]

    # Forecast +-1 SD band fill anchored at current month (end of bridge or hist)
    fc_line = []
    if (pts or bridge_line) and fc:
        anchor_xy = bridge_line[-1] if bridge_line else pts[-1]
        upper = [anchor_xy]
        lower = [anchor_xy]
        fc_line = [anchor_xy]
        for k, f in enumerate(fc, start=1):
            fx = x_for(anchor_idx + k)
            fv = float(f.get("forecast") or (bridge[-1].get("value") if bridge else hist[-1].get("value")) or 0)
            fl = float(f.get("low1Sd") or fv)
            fh = float(f.get("high1Sd") or fv)
            upper.append((fx, y_for(fh)))
            lower.append((fx, y_for(fl)))
            fc_line.append((fx, y_for(fv)))
        od.polygon(upper + list(reversed(lower)), fill=(14, 165, 233, 64))

    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    # Forecast divider line & header label
    if (hist or bridge) and fc:
        split_x = x_for(anchor_idx)
        _draw_dashed_line(draw, split_x, pad_t, split_x, pad_t + ph, fill=(100, 116, 139, 175), width=3, dash=12, gap=10)
        draw.text((split_x + 12, pad_t + 12), "2-Mo Outlook", fill=(3, 105, 161, 255), font=_font(22, bold=True))

    # Horizontal gridlines & Y ticks
    steps = 5
    for i in range(steps + 1):
        val = y_min + (y_max - y_min) * (i / steps)
        yy = y_for(val)
        draw.line([(pad_l, yy), (pad_l + pw, yy)], fill=(214, 222, 215, 170), width=2)
        lbl = f"${val:,.0f}"
        bb = draw.textbbox((0, 0), lbl, font=_font(24))
        draw.text((pad_l - 22 - (bb[2] - bb[0]), yy - (bb[3] - bb[1]) / 2 - 2), lbl, fill=(75, 91, 81, 255), font=_font(24))

    draw.text((34, pad_t - 44), "CAD / t", fill=(75, 91, 81, 255), font=_font(23, bold=True))

    # 5-Year Mean dashed line
    ym = y_for(mean5)
    _draw_dashed_line(draw, pad_l, ym, pad_l + pw, ym, fill=(217, 119, 6, 235), width=5, dash=20, gap=12)
    draw.rounded_rectangle([pad_l + 14, ym - 40, pad_l + 275, ym - 6], radius=8, fill=(254, 243, 199, 255), outline=(217, 119, 6, 220), width=2)
    draw.text((pad_l + 26, ym - 36), f"5-Yr Avg: ${mean5:,.0f}/t", fill=(146, 64, 14, 255), font=_font(21, bold=True))

    # Historical line + dots
    if pts:
        if len(pts) >= 2:
            draw.line(pts, fill=(20, 107, 63, 255), width=8, joint="curve")
        for i, (px, py) in enumerate(pts):
            r = 10 if i == len(pts) - 1 else 6
            draw.ellipse([px - r, py - r, px + r, py + r], fill=(20, 107, 63, 255), outline=(255, 255, 255, 255), width=3)

        # Latest official StatCan historical value tag
        last_val = float(hist[-1].get("value") or 0)
        lx, ly = pts[-1]
        l_lbl = f"${last_val:,.0f}/t"
        lbb = draw.textbbox((0, 0), l_lbl, font=_font(23, bold=True))
        lw = lbb[2] - lbb[0] + 24
        tx = lx - lw - 14
        ty = ly - 54 if ly > pad_t + 70 else ly + 18
        draw.rounded_rectangle([tx, ty, tx + lw, ty + 40], radius=10, fill=(20, 54, 36, 255))
        draw.text((tx + 12, ty + 7), l_lbl, fill=(255, 255, 255, 255), font=_font(23, bold=True))

    # Dotted amber release-lag bridge
    if len(bridge_line) >= 2:
        for k in range(len(bridge_line) - 1):
            _draw_dashed_line(draw, bridge_line[k][0], bridge_line[k][1], bridge_line[k + 1][0], bridge_line[k + 1][1], fill=(217, 119, 6, 255), width=6, dash=10, gap=10)
        for bx, by in bridge_line[1:]:
            draw.ellipse([bx - 7, by - 7, bx + 7, by + 7], fill=(255, 255, 255, 255), outline=(217, 119, 6, 255), width=3)

    # Forecast dashed line + dots + crisp value pill
    if fc and len(fc_line) >= 2:
        for k in range(len(fc_line) - 1):
            _draw_dashed_line(draw, fc_line[k][0], fc_line[k][1], fc_line[k + 1][0], fc_line[k + 1][1], fill=(2, 132, 199, 255), width=7, dash=18, gap=10)
        for fx, fy in fc_line[1:]:
            draw.ellipse([fx - 9, fy - 9, fx + 9, fy + 9], fill=(2, 132, 199, 255), outline=(255, 255, 255, 255), width=3)
        f_end = fc[-1]
        end_x, end_y = fc_line[-1]
        end_lbl = f"${float(f_end.get('forecast') or 0):,.0f}/t"
        ebb = draw.textbbox((0, 0), end_lbl, font=_font(22, bold=True))
        ew = ebb[2] - ebb[0] + 20
        ex = min(end_x - ew / 2, pad_l + pw - ew - 4)
        ey = max(pad_t + 46, end_y - 54)
        draw.rounded_rectangle([ex, ey, ex + ew, ey + 38], radius=9, fill=(255, 255, 255, 255), outline=(2, 132, 199, 255), width=2)
        draw.text((ex + 10, ey + 6), end_lbl, fill=(3, 105, 161, 255), font=_font(22, bold=True))

    # X axis labels (collision-safe spacing, always show first & last)
    all_dates = [p.get("date", "") for p in hist] + [b.get("date", "") for b in bridge] + [f.get("date", "") for f in fc]
    tick_step = 2 if len(all_dates) > 9 else 1
    for i, ym in enumerate(all_dates):
        if i % tick_step == 0 or i == len(all_dates) - 1:
            if i != len(all_dates) - 1 and (len(all_dates) - 1 - i) == 1 and len(all_dates) > 9:
                continue
            xx = x_for(i)
            lbl = _short_month_label(ym)
            bb = draw.textbbox((0, 0), lbl, font=_font(22))
            draw.text((xx - (bb[2] - bb[0]) / 2, pad_t + ph + 20), lbl, fill=(3, 105, 161, 255) if i > anchor_idx else (75, 91, 81, 255), font=_font(22))

    # Bottom Legend + Attribution
    leg_y = H - 82
    items = [
        ((20, 107, 63, 255), "SK Historical Price (1Y)", "line"),
        ((217, 119, 6, 255), "5-Yr Average", "dash"),
        ((2, 132, 199, 255), "2-Mo Outlook (±1 SD band)", "band"),
    ]
    cx = pad_l
    for col, txt, kind in items:
        if kind == "line":
            draw.rectangle([cx, leg_y + 10, cx + 36, leg_y + 18], fill=col)
        elif kind == "dash":
            draw.rectangle([cx, leg_y + 10, cx + 14, leg_y + 18], fill=col)
            draw.rectangle([cx + 22, leg_y + 10, cx + 36, leg_y + 18], fill=col)
        else:
            draw.rounded_rectangle([cx, leg_y + 2, cx + 36, leg_y + 26], radius=5, fill=(14, 165, 233, 95), outline=col, width=2)
        draw.text((cx + 46, leg_y), txt, fill=(51, 65, 58, 255), font=_font(22, bold=True))
        bb = draw.textbbox((0, 0), txt, font=_font(22, bold=True))
        cx += 46 + (bb[2] - bb[0]) + 46

    src_txt = "Sources: Statistics Canada · ICE Futures · PDQ SK"
    sbb = draw.textbbox((0, 0), src_txt, font=_font(21))
    draw.text((W - 60 - (sbb[2] - sbb[0]), leg_y + 2), src_txt, fill=(107, 114, 128, 255), font=_font(21))

    # Downsample 2x -> 1200x520 for crisp antialiasing
    out_path.parent.mkdir(parents=True, exist_ok=True)
    final = img.convert("RGB").resize((1200, 520), Image.Resampling.LANCZOS)
    final.save(out_path, format="PNG", optimize=True)
    return out_path


def generate_inputs_chart(ed: dict, out_path: Path) -> Path:
    """Render 1200x480 (drawn at 2x 2400x960) Fertilizer & Fuel Benchmarks horizontal bar PNG."""
    W, H = 2400, 960
    img = Image.new("RGBA", (W, H), (250, 248, 243, 255))
    draw = ImageDraw.Draw(img, "RGBA")

    draw.rounded_rectangle([12, 12, W - 12, H - 12], radius=28, fill=(255, 255, 255, 255), outline=(214, 222, 215, 255), width=4)
    draw.rounded_rectangle([12, 12, W - 12, 146], radius=28, fill=(20, 54, 36, 255))
    draw.rectangle([12, 108, W - 12, 146], fill=(20, 54, 36, 255))
    draw.rectangle([12, 144, W - 12, 150], fill=(217, 119, 6, 255))

    fert_rows = list((ed.get("inputBaselines") or {}).get("fertilizers") or [])[:6]
    as_of = (fert_rows[0].get("asOf") if fert_rows else None) or ((ed.get("meta") or {}).get("weekLabel") or "")

    draw.text((64, 38), "Fertilizer & Fuel Benchmark Snapshot (CAD)", fill=(255, 255, 255, 255), font=_font(44, bold=True))
    draw.text((64, 96), f"DTN FX-converted SK baseline ({as_of}) — confirm firm local retailer cash quotes", fill=(209, 232, 218, 255), font=_font(25))

    bars: list[tuple[str, float, str, tuple[int, int, int, int]]] = []
    palette = [
        (21, 107, 67, 255),   # Urea - emerald
        (13, 148, 136, 255),  # NH3 - teal
        (217, 119, 6, 255),   # MAP - amber
        (234, 88, 12, 255),   # DAP - orange
        (37, 99, 235, 255),   # Potash - blue
        (71, 85, 105, 255),   # UAN - slate
    ]
    for i, row in enumerate(fert_rows):
        est_txt = str(row.get("estCadTonne") or "")
        val = _parse_money_first(est_txt) or 0.0
        n_cost = _parse_cad_per_lb_n(est_txt)
        right_lbl = f"~${val:,.0f}/t" + (f"  ({n_cost})" if n_cost else "")
        bars.append((_short_fert_name(row.get("nutrient", "")), val, right_lbl, palette[i % len(palette)]))

    if not bars:
        bars = [("Urea (46-0-0)", 1005.0, "~$1,005/t ($0.99/lb N)", palette[0])]

    max_val = max(b[1] for b in bars) if bars else 1600.0
    axis_max = max(float(int((max_val * 1.15 + 199) // 200) * 200), 1000.0)

    label_x = 68
    bar_l = 470
    bar_r = W - 490
    bar_w = bar_r - bar_l
    top_y = 202
    row_h = 92

    # Vertical gridlines
    for g in range(5):
        gv = axis_max * (g / 4)
        gx = bar_l + (g / 4) * bar_w
        draw.line([(gx, top_y - 10), (gx, top_y + len(bars) * row_h - 14)], fill=(228, 234, 229, 255), width=2)
        glbl = f"${gv:,.0f}"
        gbb = draw.textbbox((0, 0), glbl, font=_font(21))
        draw.text((gx - (gbb[2] - gbb[0]) / 2, top_y + len(bars) * row_h - 6), glbl, fill=(107, 114, 128, 255), font=_font(21))

    for i, (label, val, right_lbl, col) in enumerate(bars):
        cy = top_y + i * row_h
        # Name label
        draw.text((label_x, cy + 16), label, fill=(20, 36, 25, 255), font=_font(28, bold=True))
        # Track
        draw.rounded_rectangle([bar_l, cy + 8, bar_r, cy + 56], radius=12, fill=(241, 244, 241, 255))
        # Bar fill
        fill_w = max(24.0, (val / axis_max) * bar_w)
        draw.rounded_rectangle([bar_l, cy + 8, bar_l + fill_w, cy + 56], radius=12, fill=col)
        # Value label
        draw.text((bar_r + 24, cy + 16), right_lbl, fill=(20, 36, 25, 255), font=_font(26, bold=True))

    # Bottom Fuel Comparison Highlight Banner
    diesel = ed.get("sk_diesel") or {}
    retail_note = str(diesel.get("note") or "")
    reg_m = re.search(r"Regina[^$]*\$([\d.]+)", retail_note)
    sas_m = re.search(r"Saskatoon[^$]*\$([\d.]+)", retail_note)
    if reg_m and sas_m:
        clear_mid = (float(reg_m.group(1)) + float(sas_m.group(1))) / 2.0
    else:
        clear_mid = 1.91
    marked_est = clear_mid - 0.15

    fy1, fy2 = H - 156, H - 56
    draw.rounded_rectangle([60, fy1, W - 60, fy2], radius=18, fill=(246, 242, 232, 255), outline=(213, 206, 188, 255), width=3)
    draw.text((96, fy1 + 28), "SK Diesel Check:", fill=(20, 54, 36, 255), font=_font(28, bold=True))
    draw.text(
        (410, fy1 + 28),
        f"Marked / Dyed Farm Est.:  ~${marked_est:.2f}/L",
        fill=(21, 107, 67, 255),
        font=_font(28, bold=True),
    )
    draw.text(
        (1140, fy1 + 28),
        f"|    Clear Retail Pump Midpoint:  ~${clear_mid:.2f}/L",
        fill=(146, 64, 14, 255),
        font=_font(28, bold=True),
    )

    src_txt = "Sources: DTN Retail Fertilizer Index (BoC FX) · Kalibrate SK · NRCan · 15¢/L SK Farm Exemption"
    sbb = draw.textbbox((0, 0), src_txt, font=_font(20))
    draw.text(((W - (sbb[2] - sbb[0])) / 2, H - 44), src_txt, fill=(107, 114, 128, 255), font=_font(20))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    final = img.convert("RGB").resize((1200, 480), Image.Resampling.LANCZOS)
    final.save(out_path, format="PNG", optimize=True)
    return out_path


def generate_email_charts(ed: dict, statcan_data: dict, out_dir: Path = EMAIL_ASSETS_DIR) -> dict[str, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    canola_path = generate_canola_chart(ed, statcan_data, out_dir / "canola_trend_latest.png")
    inputs_path = generate_inputs_chart(ed, out_dir / "inputs_snapshot_latest.png")
    return {"canola": canola_path, "inputs": inputs_path}


def validate_customer_email_clean(html: str) -> None:
    low = html.lower()
    hits = [phrase for phrase in BANNED_CUSTOMER_PHRASES if phrase in low]
    if hits:
        raise ValueError(f"Customer email contains forbidden internal/admin phrases: {hits}")


def _asset_url(base_url: str, path: str, version: str = "") -> str:
    clean = str(path or "").lstrip("./").lstrip("/")
    if not clean:
        return ""
    sep = "&" if "?" in clean else "?"
    suffix = f"{sep}v={_esc(version)}" if (version and "?" not in clean) else ""
    return f"{base_url.rstrip('/')}/{clean}{suffix}"


def build_customer_email(
    ed: dict,
    statcan_data: dict,
    base_url: str = DEFAULT_BASE_URL,
    recipient_email: str = "",
    unsubscribe_token: str = "",
    mailing_address: str | None = None,
) -> tuple[str, str]:
    """Build polished, strictly consumer-only business newsletter HTML."""
    unsub_url = build_unsubscribe_url(recipient_email, unsubscribe_token, base_url=base_url, scope="all")
    addr = get_mailing_address(mailing_address)
    meta = ed.get("meta") or {}
    ed_id = str(meta.get("id") or "latest")
    issue_num = meta.get("issueNumber") or ""
    week_label = str(meta.get("weekLabel") or f"Week of {ed_id}")
    season_label = str(meta.get("seasonLabel") or "Saskatchewan Agricultural Briefing")
    headline = str(meta.get("headline") or "Saskatchewan Farm Weekly Update")
    deck = str(meta.get("deck") or "")
    images = meta.get("images") or {}
    hero_path = ((images.get("summary") or {}).get("path")) or "assets/summary-prairie-sk.jpg"
    hero_url = _asset_url(base_url, hero_path, "")
    hero_alt = ((images.get("summary") or {}).get("alt")) or "Saskatchewan farm landscape"
    markets_img = _asset_url(base_url, ((images.get("markets") or {}).get("path")) or "assets/markets-grain-cattle.jpg", "")
    weather_img = _asset_url(base_url, ((images.get("weather") or {}).get("path")) or "assets/weather-sk-outlook.jpg", "")
    logo_url = f"{base_url.rstrip('/')}/assets/baler-twine-logo.png"
    canola_chart_url = f"{base_url.rstrip('/')}/assets/email/canola_trend_latest.png?v={_esc(ed_id)}"
    inputs_chart_url = f"{base_url.rstrip('/')}/assets/email/inputs_snapshot_latest.png?v={_esc(ed_id)}"

    raw_date = str(meta.get("id") or ed.get("issue_date") or "").strip()
    read_online_url = (
        f"{base_url.rstrip('/')}/issues/{raw_date}/"
        if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_date)
        else f"{base_url.rstrip('/')}/"
    )

    subject = f"Baler Twine — Saskatchewan Farm Weekly ({week_label})"

    # 2x2 KPI strip from macroTicker[:4]
    ticker = list(ed.get("macroTicker") or [])[:4]
    kpi_rows_html = []
    for r_idx in range(0, len(ticker), 2):
        pair = ticker[r_idx : r_idx + 2]
        cells = []
        for k in pair:
            tone = k.get("tone") or "neutral"
            accent = "#15803D" if tone == "success" else ("#B45309" if tone == "warning" else "#374151")
            cells.append(
                f"""<td width="50%" valign="top" style="padding:5px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:1px solid #DDE3DC;border-top:3px solid {accent};border-radius:8px;">
                    <tr><td style="padding:12px 14px;">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#5E6C63;margin-bottom:4px;">{_esc(k.get('label', ''))}</div>
                      <div style="font-size:16px;font-weight:700;color:#142419;line-height:1.25;margin-bottom:4px;">{_esc(k.get('value', ''))}</div>
                      <div style="font-size:11.5px;color:#536358;line-height:1.35;">{_esc(k.get('note', ''))}</div>
                    </td></tr>
                  </table>
                </td>"""
            )
        if len(cells) == 1:
            cells.append('<td width="50%" style="padding:5px;"></td>')
        kpi_rows_html.append(f"<tr>{''.join(cells)}</tr>")

    # Top 5 Must-Knows editorial cards
    top_five_html = []
    for item in list(ed.get("topFive") or [])[:5]:
        num = item.get("num") or ""
        tag = item.get("tag") or "SK Update"
        src_url = item.get("sourceUrl") or f"{base_url}/#this-week"
        src_lbl = item.get("sourceLabel") or "Source"
        top_five_html.append(
            f"""<tr><td style="padding:0 0 10px 0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:1px solid #E1E5DD;border-left:4px solid #143624;border-radius:8px;">
                <tr>
                  <td width="40" valign="top" style="padding:12px 0 12px 12px;">
                    <div style="width:26px;height:26px;border-radius:13px;background:#143624;color:#FFFFFF;font-size:12px;font-weight:700;line-height:26px;text-align:center;">{_esc(num)}</div>
                  </td>
                  <td valign="top" style="padding:12px 14px 12px 8px;">
                    <div style="margin-bottom:4px;">
                      <span style="display:inline-block;background:#FEF3C7;color:#92400E;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;padding:2px 7px;border-radius:10px;margin-right:6px;">{_esc(tag)}</span>
                      <strong style="font-size:14.5px;color:#142419;line-height:1.3;">{_esc(item.get('title', ''))}</strong>
                    </div>
                    <p style="margin:4px 0 6px 0;font-size:13px;color:#3E4D43;line-height:1.5;">{_esc(item.get('summary', ''))}</p>
                    <a href="{_esc(src_url)}" style="font-size:12px;font-weight:700;color:#156B43;text-decoration:none;">{_esc(src_lbl)} &#8599;</a>
                  </td>
                </tr>
              </table>
            </td></tr>"""
        )

    # PDQ 4-Quadrant Canola Table
    pdq = ((ed.get("crops") or {}).get("pdqRegional")) or {}
    quads = pdq.get("quadrants") or {}
    pdq_rows = []
    for qkey in ("nw", "ne", "sw", "se"):
        q = quads.get(qkey)
        if not q:
            continue
        curve = q.get("canolaCurve") or {}
        pdq_rows.append(
            f"""<tr>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12.5px;font-weight:700;color:#142419;">{_esc(q.get('label', qkey.upper()))}<div style="font-weight:400;font-size:11px;color:#5E6C63;">{_esc(q.get('areas', ''))}</div></td>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12.5px;font-weight:700;color:#156B43;text-align:right;">${float(q.get('canolaBu') or 0):.2f}/bu<div style="font-weight:400;font-size:11px;color:#5E6C63;">${float(q.get('canolaTonne') or 0):,.2f}/t</div></td>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12.5px;color:#142419;text-align:right;">${float(curve.get('jul') or 0):.2f}/bu</td>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12.5px;color:#142419;text-align:right;">${float(q.get('cwrsBu') or 0):.2f}/bu</td>
            </tr>"""
        )

    # Additional crops highlight
    crop_highlights = []
    for row in list((ed.get("crops") or {}).get("rows") or [])[1:4]:
        crop_highlights.append(
            f"""<li style="margin:0 0 6px 0;font-size:12.5px;color:#334238;line-height:1.45;">
              <strong style="color:#142419;">{_esc(row.get('crop', ''))}:</strong> {_esc(row.get('bid', ''))}
              <span style="color:#156B43;font-weight:700;"> &middot; {_esc(row.get('signal', ''))}</span>
            </li>"""
        )

    # Cattle highlight
    lv = ed.get("livestock") or {}
    lv_summary = lv.get("summaryDate") or "Weekly Saskatchewan & Alberta cattle benchmarks"
    lv_bm = (lv.get("benchmarks") or [{}])[0]

    # Weather regions 2x2
    weather = ed.get("weather") or {}
    wa = ed.get("weather_alerts") or {}
    wa_badge = wa.get("badge") or "SK Weather Update"
    wa_bg = "#DCFCE7" if wa.get("severity") == "success" else "#FEE2E2"
    wa_fg = "#166534" if wa.get("severity") == "success" else "#991B1B"
    w_regions = list(weather.get("regions") or [])[:4]
    w_rows_html = []
    for i in range(0, len(w_regions), 2):
        pair = w_regions[i : i + 2]
        cells = []
        for reg in pair:
            cells.append(
                f"""<td width="50%" valign="top" style="padding:5px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F7F9F7;border:1px solid #DDE3DC;border-radius:8px;">
                    <tr><td style="padding:10px 12px;">
                      <div style="font-size:12.5px;font-weight:700;color:#142419;margin-bottom:3px;">{_esc(reg.get('name', ''))}</div>
                      <div style="font-size:11.5px;color:#156B43;font-weight:600;margin-bottom:4px;">{_esc(reg.get('zoneLabel', ''))}</div>
                      <div style="font-size:11.5px;color:#3E4D43;line-height:1.4;margin-bottom:4px;">{_esc(reg.get('range', ''))}</div>
                      <div style="font-size:11px;color:#5E6C63;line-height:1.35;">{_esc(reg.get('impact', ''))}</div>
                    </td></tr>
                  </table>
                </td>"""
            )
        if len(cells) == 1:
            cells.append('<td width="50%" style="padding:5px;"></td>')
        w_rows_html.append(f"<tr>{''.join(cells)}</tr>")

    farm_actions_html = "".join(
        f'<li style="margin:0 0 5px 0;font-size:12.5px;color:#334238;line-height:1.45;">{_esc(act)}</li>'
        for act in list(weather.get("farmActions") or [])[:4]
    )

    # Deadlines & Events rows
    deadline_rows = []
    for dl in list(ed.get("deadlines") or [])[:4]:
        url = dl.get("sourceUrl") or f"{base_url}/#grants"
        deadline_rows.append(
            f"""<tr>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12px;font-weight:700;color:#B45309;white-space:nowrap;">{_esc(dl.get('label', ''))}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12.5px;color:#142419;"><strong>{_esc(dl.get('program', ''))}</strong><div style="font-size:11.5px;color:#4B5B51;margin-top:2px;">{_esc(dl.get('action', ''))}</div></td>
              <td style="padding:8px 10px;border-bottom:1px solid #E5E9E3;font-size:12px;text-align:right;white-space:nowrap;"><a href="{_esc(url)}" style="color:#156B43;font-weight:700;text-decoration:none;">Official &#8599;</a></td>
            </tr>"""
        )

    event_items = "".join(
        f"""<li style="margin:0 0 6px 0;font-size:12.5px;color:#334238;line-height:1.45;">
          <strong style="color:#142419;">{_esc(ev.get('date', ''))}:</strong>
          {_esc(ev.get('name', ''))} &mdash; {_esc(ev.get('location', 'Saskatchewan'))}
          <a href="{_esc(ev.get('sourceUrl') or base_url + '/#events')}" style="color:#156B43;font-weight:700;text-decoration:none;"> Details &#8599;</a>
        </li>"""
        for ev in list(ed.get("events") or [])[:3]
    )

    preheader = f"{week_label}: {headline}"

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{_esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#EFECE3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#142419;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#EFECE3;">{_esc(preheader)}</div>
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EFECE3;padding:20px 10px;">
    <tr>
      <td align="center">
        <table width="620" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;width:100%;background-color:#FAF8F3;border:1px solid #D8D1C0;border-radius:14px;overflow:hidden;">

          <!-- Masthead -->
          <tr>
            <td style="background-color:#143624;padding:18px 24px;border-bottom:4px solid #D97706;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <a href="{_esc(base_url)}/" style="text-decoration:none;color:#FFFFFF;">
                      <span style="display:inline-block;vertical-align:middle;background:#FFFFFF;padding:4px 8px;border-radius:8px;margin-right:10px;">
                        <img src="{_esc(logo_url)}" alt="Baler Twine" height="28" style="display:block;border:0;" />
                      </span>
                      <span style="display:inline-block;vertical-align:middle;">
                        <span style="display:block;font-size:18px;font-weight:800;letter-spacing:-0.01em;color:#FFFFFF;line-height:1.1;">Baler Twine</span>
                        <span style="display:block;font-size:11px;color:#D1E8DA;letter-spacing:0.03em;text-transform:uppercase;">Saskatchewan Farm Weekly &middot; Issue #{_esc(issue_num)}</span>
                      </span>
                    </a>
                  </td>
                  <td valign="middle" align="right" style="white-space:nowrap;">
                    <a href="{_esc(read_online_url)}" style="display:inline-block;background:#D97706;color:#FFFFFF;font-size:12px;font-weight:700;padding:8px 14px;border-radius:8px;text-decoration:none;">Read Online &#8599;</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Hero Image & Headline -->
          <tr>
            <td style="padding:0;background:#143624;">
              <img src="{_esc(hero_url)}" alt="{_esc(hero_alt)}" width="620" style="display:block;width:100%;max-width:620px;height:auto;border:0;" />
            </td>
          </tr>
          <tr>
            <td style="padding:22px 24px 18px 24px;background:#FFFFFF;border-bottom:1px solid #E5E9E3;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#156B43;margin-bottom:6px;">{_esc(week_label)} &middot; {_esc(season_label)}</div>
              <h1 style="margin:0 0 10px 0;font-size:23px;line-height:1.25;color:#142419;font-weight:800;">{_esc(headline)}</h1>
              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.55;color:#3E4D43;">{_esc(deck)}</p>
              <a href="{_esc(base_url)}/" style="display:inline-block;background:#143624;color:#FFFFFF;font-size:13px;font-weight:700;padding:11px 20px;border-radius:8px;text-decoration:none;">Open Full Interactive Briefing &rarr;</a>
            </td>
          </tr>

          <!-- 2x2 KPI Strip -->
          <tr>
            <td style="padding:18px 19px 8px 19px;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#5E6C63;padding:0 5px 6px 5px;">This Week&rsquo;s Prairie Snapshot</div>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                {''.join(kpi_rows_html)}
              </table>
            </td>
          </tr>

          <!-- Top 5 Must-Knows -->
          <tr>
            <td style="padding:14px 24px 8px 24px;">
              <h2 style="margin:0 0 12px 0;font-size:17px;color:#143624;font-weight:800;border-bottom:2px solid #D97706;padding-bottom:6px;">Top 5 Must-Knows This Week</h2>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                {''.join(top_five_html)}
              </table>
            </td>
          </tr>

          <!-- Embedded Canola Chart -->
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <img src="{_esc(canola_chart_url)}" alt="Saskatchewan Canola 1-Year Trend and 2-Month Outlook Chart" width="572" style="display:block;width:100%;max-width:572px;height:auto;border:1px solid #DDE3DC;border-radius:10px;" />
              <div style="text-align:right;margin-top:6px;">
                <a href="{_esc(base_url)}/#markets" style="font-size:12px;font-weight:700;color:#156B43;text-decoration:none;">Explore Interactive 1Y / 5Y Market Charts &rarr;</a>
              </div>
            </td>
          </tr>

          <!-- Markets Breakdown Card -->
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:1px solid #DDE3DC;border-radius:10px;overflow:hidden;">
                <tr><td style="padding:0;"><img src="{_esc(markets_img)}" alt="Saskatchewan grain and cattle markets" width="572" style="display:block;width:100%;max-width:572px;height:140px;object-fit:cover;border:0;" /></td></tr>
                <tr><td style="padding:16px 18px;">
                  <h2 style="margin:0 0 8px 0;font-size:16.5px;color:#143624;font-weight:800;">Grain, Pulse &amp; Cattle Market Breakdown</h2>
                  <p style="margin:0 0 10px 0;font-size:12px;color:#5E6C63;">Regional PDQ Saskatchewan Cash Bids (as of {_esc(pdq.get('asOf') or ed_id)})</p>
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E5E9E3;border-radius:6px;margin-bottom:12px;">
                    <thead>
                      <tr style="background:#F2F5F1;">
                        <th align="left" style="padding:7px 10px;font-size:11px;text-transform:uppercase;color:#4B5B51;border-bottom:1px solid #D8E0D8;">SK Region</th>
                        <th align="right" style="padding:7px 10px;font-size:11px;text-transform:uppercase;color:#4B5B51;border-bottom:1px solid #D8E0D8;">Canola Spot</th>
                        <th align="right" style="padding:7px 10px;font-size:11px;text-transform:uppercase;color:#4B5B51;border-bottom:1px solid #D8E0D8;">Jul Canola</th>
                        <th align="right" style="padding:7px 10px;font-size:11px;text-transform:uppercase;color:#4B5B51;border-bottom:1px solid #D8E0D8;">1 CWRS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {''.join(pdq_rows)}
                    </tbody>
                  </table>
                  <ul style="margin:0 0 10px 0;padding-left:18px;">
                    {''.join(crop_highlights)}
                  </ul>
                  <div style="background:#F6F3EA;border-left:3px solid #D97706;padding:10px 12px;border-radius:6px;font-size:12.5px;color:#2E3A32;line-height:1.45;">
                    <strong>Cattle &amp; LPI:</strong> {_esc(lv_summary)}{f" — {_esc(lv_bm.get('value', ''))}" if lv_bm.get('value') else ''}
                    <a href="{_esc(base_url)}/#markets" style="color:#156B43;font-weight:700;text-decoration:none;"> View Full Tables &rarr;</a>
                  </div>
                </td></tr>
              </table>
            </td>
          </tr>

          <!-- Weather & Yard Outlook Card -->
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:1px solid #DDE3DC;border-radius:10px;overflow:hidden;">
                <tr><td style="padding:0;"><img src="{_esc(weather_img)}" alt="Saskatchewan winter weather outlook" width="572" style="display:block;width:100%;max-width:572px;height:130px;object-fit:cover;border:0;" /></td></tr>
                <tr><td style="padding:16px 18px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px;">
                    <tr>
                      <td><h2 style="margin:0;font-size:16.5px;color:#143624;font-weight:800;">Saskatchewan Weather &amp; Yard Outlook</h2></td>
                      <td align="right"><span style="display:inline-block;background:{wa_bg};color:{wa_fg};font-size:11px;font-weight:700;padding:4px 10px;border-radius:12px;">{_esc(wa_badge)}</span></td>
                    </tr>
                  </table>
                  <p style="margin:0 0 10px 0;font-size:12.5px;color:#3E4D43;line-height:1.45;">{_esc(weather.get('alertTitle') or wa.get('headline') or '')}</p>
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:10px;">
                    {''.join(w_rows_html)}
                  </table>
                  <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:#5E6C63;margin:6px 0 4px 0;">Practical Yard &amp; Field Actions</div>
                  <ul style="margin:0 0 10px 0;padding-left:18px;">{farm_actions_html}</ul>
                  <a href="{_esc(base_url)}/#weather" style="display:inline-block;background:#156B43;color:#FFFFFF;font-size:12px;font-weight:700;padding:8px 14px;border-radius:6px;text-decoration:none;">Open 4-Hour FutureCast HD Radar &rarr;</a>
                </td></tr>
              </table>
            </td>
          </tr>

          <!-- Fertilizer & Fuel Watch Card -->
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <img src="{_esc(inputs_chart_url)}" alt="Saskatchewan Fertilizer and Diesel Benchmarks Chart" width="572" style="display:block;width:100%;max-width:572px;height:auto;border:1px solid #DDE3DC;border-radius:10px;" />
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;">
                <tr>
                  <td style="font-size:12.5px;color:#3E4D43;line-height:1.45;">Compare U.S. FX-converted fertilizer benchmarks against Saskatchewan local retail quotes and marked farm diesel before locking spring prepays.</td>
                  <td align="right" valign="middle" style="padding-left:12px;white-space:nowrap;"><a href="{_esc(base_url)}/#inputs" style="font-size:12px;font-weight:700;color:#156B43;text-decoration:none;">Open Inputs Hub &rarr;</a></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Upcoming Deadlines, Grants & Events -->
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:1px solid #DDE3DC;border-radius:10px;">
                <tr><td style="padding:16px 18px;">
                  <h2 style="margin:0 0 10px 0;font-size:16.5px;color:#143624;font-weight:800;">Upcoming Deadlines, Grants &amp; Farm Events</h2>
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;">
                    <tbody>
                      {''.join(deadline_rows)}
                    </tbody>
                  </table>
                  <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:#5E6C63;margin:4px 0 6px 0;">On the Saskatchewan Calendar</div>
                  <ul style="margin:0 0 10px 0;padding-left:18px;">{event_items}</ul>
                  <div>
                    <a href="{_esc(base_url)}/#grants" style="font-size:12px;font-weight:700;color:#156B43;text-decoration:none;margin-right:16px;">Browse Grants &amp; Programs &rarr;</a>
                    <a href="{_esc(base_url)}/#events" style="font-size:12px;font-weight:700;color:#156B43;text-decoration:none;">All 2027 Farm Events &rarr;</a>
                  </div>
                </td></tr>
              </table>
            </td>
          </tr>

          <!-- Free Farm Tools Bar -->
          <tr>
            <td style="padding:12px 24px 20px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#143624;border-radius:10px;">
                <tr><td style="padding:16px 18px;text-align:center;">
                  <div style="font-size:14px;font-weight:800;color:#FFFFFF;margin-bottom:4px;">Run Your Own Farm Numbers</div>
                  <div style="font-size:12px;color:#D1E8DA;margin-bottom:12px;">Personalize break-even yields, fertilizer blends, and cash flow with your acreage &amp; soil zone.</div>
                  <a href="{_esc(base_url)}/#farm-profiles" style="display:inline-block;background:#FFFFFF;color:#143624;font-size:12px;font-weight:700;padding:8px 13px;border-radius:7px;text-decoration:none;margin:3px;">Build My Farm Profile</a>
                  <a href="{_esc(base_url)}/#ask-ai" style="display:inline-block;background:#D97706;color:#FFFFFF;font-size:12px;font-weight:700;padding:8px 13px;border-radius:7px;text-decoration:none;margin:3px;">Ask Baler AI</a>
                  <a href="{_esc(base_url)}/#economics" style="display:inline-block;background:#1E5B3A;color:#FFFFFF;font-size:12px;font-weight:700;padding:8px 13px;border-radius:7px;text-decoration:none;margin:3px;border:1px solid #6EE7B7;">Farm Economics</a>
                </td></tr>
              </table>
            </td>
          </tr>

          <!-- Forward to a Neighbor Referral Block -->
          <tr>
            <td style="padding:0 24px 16px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F0F7F2;border:1px solid #C6DEC9;border-radius:10px;">
                <tr>
                  <td style="padding:14px 18px;text-align:center;">
                    <div style="font-size:13.5px;font-weight:800;color:#143624;margin-bottom:4px;">Know a Neighbour Who&rsquo;d Find This Useful?</div>
                    <div style="font-size:12px;color:#3E4D43;margin-bottom:10px;">Forward this week&rsquo;s briefing or share the free signup link with another Saskatchewan farm.</div>
                    <a href="https://balertwine.ca/?ref=neighbor#subscribe" style="display:inline-block;background:#156B43;color:#FFFFFF;font-size:12px;font-weight:700;padding:8px 16px;border-radius:7px;text-decoration:none;">Share Baler Twine (Free) &rarr;</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CASL Consumer Footer -->
          <tr>
            <td style="background:#EFECE3;padding:18px 24px;border-top:1px solid #D5CEBC;font-size:11px;line-height:1.55;color:#4B5B51;">
              <p style="margin:0 0 8px 0;"><strong>Informational Notice:</strong> Market quotes, weather outlooks, grant deadlines, fertilizer benchmarks, and AI outputs are provided for general Saskatchewan farm planning only and do not constitute agronomic, financial, or legal advice. AI can make mistakes — verify all contract bids, registered Health Canada PMRA labels, and program eligibility directly with official sources or a licensed Professional Agrologist (P.Ag.).</p>
              <p style="margin:0 0 6px 0;">You are receiving this weekly Saskatchewan briefing because you opted in at <a href="{_esc(base_url)}/" style="color:#156B43;font-weight:700;text-decoration:none;">balertwine.ca</a>. <a href="{_esc(unsub_url)}" style="color:#156B43;font-weight:700;text-decoration:underline;">Unsubscribe in one click</a> &middot; <a href="{_esc(base_url)}/#subscribe" style="color:#156B43;font-weight:700;text-decoration:none;">Manage preferences</a>.</p>
              <p style="margin:6px 0 0 0;color:#4B5B51;"><strong>{_esc(SENDER_NAME)}</strong><br />Mailing Address: {_esc(addr)}<br />Contact: <a href="mailto:{_esc(SENDER_EMAIL)}" style="color:#156B43;text-decoration:none;">{_esc(SENDER_EMAIL)}</a> &middot; <a href="{_esc(base_url)}/terms/" style="color:#156B43;text-decoration:none;">Terms</a> &middot; <a href="{_esc(base_url)}/privacy/" style="color:#156B43;text-decoration:none;">Privacy</a></p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""
    validate_customer_email_clean(html)
    return subject, html


def build_admin_email(
    ed: dict,
    analytics_summary: dict,
    sub_stats: dict,
    pipeline_meta: dict,
    base_url: str = DEFAULT_BASE_URL,
) -> tuple[str, str]:
    """Build technical admin performance, analytics, and delivery report HTML."""
    meta = ed.get("meta") or {}
    ed_id = str(meta.get("id") or "latest")
    subject = f"[Admin] Baler Twine Performance, Analytics & Pipeline Report ({ed_id})"

    daily_rows = list(analytics_summary.get("dailyBreakdown") or [])
    daily_html = "".join(
        f"""<tr>
          <td style="padding:7px 10px;border-bottom:1px solid #E2E8F0;font-size:12px;">{_esc(d.get('date', ''))}</td>
          <td align="right" style="padding:7px 10px;border-bottom:1px solid #E2E8F0;font-size:12px;">{int(d.get('events') or 0):,}</td>
          <td align="right" style="padding:7px 10px;border-bottom:1px solid #E2E8F0;font-size:12px;">{int(d.get('uniqueVisitors') or 0):,}</td>
          <td align="right" style="padding:7px 10px;border-bottom:1px solid #E2E8F0;font-size:12px;">{int(d.get('prints') or 0):,}</td>
        </tr>"""
        for d in daily_rows
    ) or '<tr><td colspan="4" style="padding:10px;font-size:12px;color:#64748B;">No daily KV analytics snapshots available in this run.</td></tr>'

    def _kv_list_html(items: list[tuple[str, int]], empty_msg: str) -> str:
        if not items:
            return f'<li style="font-size:12px;color:#64748B;">{_esc(empty_msg)}</li>'
        return "".join(
            f'<li style="margin:0 0 4px 0;font-size:12px;color:#1E293B;"><strong>{_esc(k)}</strong>: {int(v):,}</li>'
            for k, v in items
        )

    top_tabs_html = _kv_list_html(list(analytics_summary.get("topTabs") or []), "None recorded")
    top_calcs_html = _kv_list_html(list(analytics_summary.get("topCalcs") or []), "None recorded")
    top_hosts_html = _kv_list_html(list(analytics_summary.get("topHosts") or []), "None recorded")

    demo_html = "".join(
        f'<div style="font-size:12px;margin:0 0 4px 0;color:#334155;"><strong>{_esc(label)}:</strong> {_esc(json.dumps(vals))}</div>'
        for label, vals in (
            ("Soil Zone", sub_stats.get("soilZone") or {}),
            ("Operation", sub_stats.get("operation") or {}),
            ("Auth Method", sub_stats.get("authMethod") or {}),
            ("Signup Source", sub_stats.get("signupSource") or {}),
        )
    )

    delivery = pipeline_meta.get("delivery") or {}
    queues = pipeline_meta.get("queues") or {}
    notes_html = (
        f'<div style="margin-top:10px;padding:10px 12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;font-size:12.5px;color:#92400E;"><strong>Notes:</strong> {_esc(pipeline_meta.get("notes"))}</div>'
        if pipeline_meta.get("notes")
        else ""
    )

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{_esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F1F5F9;padding:20px 10px;">
    <tr>
      <td align="center">
        <table width="680" cellpadding="0" cellspacing="0" border="0" style="max-width:680px;width:100%;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:12px;overflow:hidden;">

          <tr>
            <td style="background:#0F172A;padding:18px 24px;border-bottom:4px solid #38BDF8;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td>
                    <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#7DD3FC;">Internal Admin Briefing &middot; Do Not Forward to Customers</div>
                    <h1 style="margin:4px 0 2px 0;font-size:19px;color:#FFFFFF;font-weight:800;">Baler Twine Performance &amp; Operations Report</h1>
                    <div style="font-size:12px;color:#CBD5E1;">Edition: {_esc(ed_id)} &middot; Generated {_esc(pipeline_meta.get('generatedAt', ''))}</div>
                  </td>
                  <td align="right" valign="middle" style="white-space:nowrap;">
                    <a href="{_esc(base_url)}/#admin" style="display:inline-block;background:#38BDF8;color:#0F172A;font-size:12px;font-weight:700;padding:8px 13px;border-radius:7px;text-decoration:none;">Open Admin Console &rarr;</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- KPI Strip -->
          <tr>
            <td style="padding:18px 20px 8px 20px;">
              <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;margin:0 0 8px 4px;">Website Performance &amp; 7-Day Traffic Analytics (KV)</div>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="25%" style="padding:4px;"><table width="100%" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;"><tr><td style="padding:10px 12px;"><div style="font-size:10.5px;color:#64748B;text-transform:uppercase;font-weight:700;">7d Events</div><div style="font-size:20px;font-weight:800;color:#0F172A;">{int(analytics_summary.get('total7dEvents') or 0):,}</div></td></tr></table></td>
                  <td width="25%" style="padding:4px;"><table width="100%" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;"><tr><td style="padding:10px 12px;"><div style="font-size:10.5px;color:#64748B;text-transform:uppercase;font-weight:700;">7d Unique</div><div style="font-size:20px;font-weight:800;color:#0F172A;">{int(analytics_summary.get('unique7dVisitors') or 0):,}</div></td></tr></table></td>
                  <td width="25%" style="padding:4px;"><table width="100%" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;"><tr><td style="padding:10px 12px;"><div style="font-size:10.5px;color:#64748B;text-transform:uppercase;font-weight:700;">Active Subs</div><div style="font-size:20px;font-weight:800;color:#0F172A;">{int(sub_stats.get('activeCount') or 0):,}</div></td></tr></table></td>
                  <td width="25%" style="padding:4px;"><table width="100%" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;"><tr><td style="padding:10px 12px;"><div style="font-size:10.5px;color:#64748B;text-transform:uppercase;font-weight:700;">7d Prints</div><div style="font-size:20px;font-weight:800;color:#0F172A;">{int(analytics_summary.get('prints7d') or 0):,}</div></td></tr></table></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Daily Breakdown -->
          <tr>
            <td style="padding:10px 24px 8px 24px;">
              <h2 style="margin:0 0 8px 0;font-size:14.5px;color:#0F172A;">Daily Readings Breakdown (UTC)</h2>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E2E8F0;border-radius:6px;">
                <thead>
                  <tr style="background:#F8FAFC;">
                    <th align="left" style="padding:7px 10px;font-size:11px;color:#475569;border-bottom:1px solid #CBD5E1;">Date</th>
                    <th align="right" style="padding:7px 10px;font-size:11px;color:#475569;border-bottom:1px solid #CBD5E1;">Events</th>
                    <th align="right" style="padding:7px 10px;font-size:11px;color:#475569;border-bottom:1px solid #CBD5E1;">Unique</th>
                    <th align="right" style="padding:7px 10px;font-size:11px;color:#475569;border-bottom:1px solid #CBD5E1;">Prints</th>
                  </tr>
                </thead>
                <tbody>{daily_html}</tbody>
              </table>
            </td>
          </tr>

          <!-- Top Tabs / Calcs / Outbound -->
          <tr>
            <td style="padding:10px 24px 8px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33%" valign="top" style="padding-right:10px;">
                    <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:5px;">Top Tabs (7d)</div>
                    <ul style="margin:0;padding-left:16px;">{top_tabs_html}</ul>
                  </td>
                  <td width="33%" valign="top" style="padding-right:10px;">
                    <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:5px;">Top Calculators</div>
                    <ul style="margin:0;padding-left:16px;">{top_calcs_html}</ul>
                  </td>
                  <td width="34%" valign="top">
                    <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:5px;">External Portals</div>
                    <ul style="margin:0;padding-left:16px;">{top_hosts_html}</ul>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Subscriber Demographics -->
          <tr>
            <td style="padding:10px 24px 8px 24px;">
              <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px 14px;">
                <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:6px;">Subscriber Demographics (KV)</div>
                {demo_html}
              </div>
            </td>
          </tr>

          <!-- Pipeline, Data Freshness & QA Health -->
          <tr>
            <td style="padding:12px 24px 8px 24px;">
              <h2 style="margin:0 0 8px 0;font-size:14.5px;color:#0F172A;border-bottom:1px solid #E2E8F0;padding-bottom:4px;">Pipeline, Data Freshness &amp; QA Health</h2>
              <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.55;color:#1E293B;">
                <li><strong>Git Commit / Branch:</strong> <code>{_esc(pipeline_meta.get('gitBranch', 'main'))}</code> @ <code>{_esc(pipeline_meta.get('gitSha', 'unknown'))}</code></li>
                <li><strong>Cloudflare Deploy ID:</strong> <code>{_esc(pipeline_meta.get('deployId', 'not specified'))}</code></li>
                <li><strong>StatCan 5-Yr DB (<code>32-10-0077-01</code>):</strong> {_esc(pipeline_meta.get('statcanSummary', 'synced'))}</li>
                <li><strong>StatCan SK FIPI (<code>18-10-0258-01</code>):</strong> {_esc(pipeline_meta.get('fipiSummary', 'synced'))}</li>
                <li><strong>Inputs Normalizer:</strong> {_esc(pipeline_meta.get('normalizerSummary', 'n/a'))}</li>
                <li><strong>RAG Index Chunks:</strong> <code>{_esc(pipeline_meta.get('ragChunks', '0'))}</code></li>
                <li><strong>QA &amp; Test Summary:</strong> {_esc(pipeline_meta.get('qaSummary', 'All required checks verified'))}</li>
              </ul>
              {notes_html}
            </td>
          </tr>

          <!-- Internal Platform State & Moderation Queues -->
          <tr>
            <td style="padding:10px 24px 8px 24px;">
              <h2 style="margin:0 0 8px 0;font-size:14.5px;color:#0F172A;border-bottom:1px solid #E2E8F0;padding-bottom:4px;">Internal Platform State &amp; Moderation Queues</h2>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E2E8F0;border-radius:6px;">
                <tr>
                  <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;font-size:12.5px;"><strong>Account Tiers &amp; Billing</strong></td>
                  <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;font-size:12.5px;"><code>PLANS_UI_ENABLED=false</code> &middot; <code>LIVE_PAYMENTS_ENABLED=false</code> (Open Access)</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;font-size:12.5px;"><strong>Pending User Input Quotes</strong></td>
                  <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;font-size:12.5px;"><code>{int(queues.get('pendingQuotes') or 0)}</code></td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;font-size:12.5px;"><strong>Pending Directory Listings</strong></td>
                  <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;font-size:12.5px;"><code>{int(queues.get('pendingListings') or 0)}</code></td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;font-size:12.5px;"><strong>Open Directory Reports</strong></td>
                  <td style="padding:8px 12px;font-size:12.5px;"><code>{int(queues.get('openReports') or 0)}</code></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Customer Email Delivery Summary -->
          <tr>
            <td style="padding:10px 24px 20px 24px;">
              <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:12px 14px;font-size:12.5px;color:#1E3A8A;line-height:1.5;">
                <strong>Customer Email Delivery Summary</strong><br />
                Subject: <em>{_esc(delivery.get('customerSubject', 'Baler Twine — Saskatchewan Farm Weekly'))}</em><br />
                Customer Recipients (BCC): <code>{int(delivery.get('customerCount') or 0)}</code> &middot;
                Admin Recipients (Both Emails): <code>{_esc(', '.join(delivery.get('adminRecipients') or DEFAULT_ADMIN_EMAILS))}</code><br />
                Status: <strong>{_esc(delivery.get('status', 'Rendered / Preview Only'))}</strong>
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""
    return subject, html


def partition_subscriber_records(subscribers: list[dict], admin_emails: list[str]) -> tuple[list[dict], list[str]]:
    """Split recipients into deduplicated opted-in customer subscriber records and admin emails."""
    admins: list[str] = []
    seen_admins: set[str] = set()
    for a in admin_emails:
        clean = str(a or "").strip().lower()
        if clean and "@" in clean and clean not in seen_admins:
            seen_admins.add(clean)
            admins.append(clean)

    customers: list[dict] = []
    seen_customers: set[str] = set()
    for s in subscribers:
        if not isinstance(s, dict):
            continue
        if s.get("status") != "active" or s.get("newsletterOptIn") is False:
            continue
        em = str(s.get("email") or "").strip().lower()
        if not em or "@" not in em or em in seen_admins or em in seen_customers:
            continue
        seen_customers.add(em)
        customers.append(dict(s, email=em))
    return customers, admins


def partition_recipients(subscribers: list[dict], admin_emails: list[str]) -> tuple[list[str], list[str]]:
    """Split recipients so admins get BOTH emails and customers get ONLY opted-in consumer briefs individually."""
    customer_records, admins = partition_subscriber_records(subscribers, admin_emails)
    return [str(r["email"]) for r in customer_records], admins


def _parse_normalizer_summary() -> str:
    rep = SITE_DIR / "data" / "inputs_agent" / "QA_AUDIT_REPORT.md"
    if not rep.is_file():
        return "report missing"
    txt = rep.read_text(encoding="utf-8", errors="ignore")
    parts = []
    for key in ("Valid Deduplicated Quotes", "MAD Outliers Excluded", "Schema/Age Rejections", "Aggregated Cells"):
        m = re.search(rf"\*\*{re.escape(key)}:\*\*\s*(.+)", txt)
        if m:
            parts.append(f"{key}: {m.group(1).strip()}")
    return " | ".join(parts) if parts else "present"


def _gather_git_meta() -> tuple[str, str]:
    try:
        sha = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=str(SITE_DIR), text=True).strip()
        branch = subprocess.check_output(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=str(SITE_DIR), text=True).strip()
        return sha, branch
    except Exception:
        return "unknown", "unknown"


def _fetch_live_kv_context() -> tuple[list[dict], dict, dict, dict]:
    """Fetch subscribers, 7-day analytics, demographics, and queue counts from Cloudflare KV gracefully."""
    subs: list[dict] = []
    analytics: dict = {
        "total7dEvents": 0,
        "unique7dVisitors": 0,
        "prints7d": 0,
        "dailyBreakdown": [],
        "topTabs": [],
        "topCalcs": [],
        "topHosts": [],
    }
    sub_stats: dict = {"activeCount": 0, "soilZone": {}, "operation": {}, "authMethod": {}, "signupSource": {}}
    queues: dict = {"pendingQuotes": 0, "pendingListings": 0, "openReports": 0}

    try:
        sys.path.insert(0, str(SITE_DIR / "scripts"))
        import fetch_subscribers as fs  # type: ignore

        token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
        if not token:
            return subs, analytics, sub_stats, queues

        subs = fs.fetch_subscribers(include_unsubscribed=False)
        days_data = fs.fetch_behavior(days=7)
        tabs: Counter = Counter()
        calcs: Counter = Counter()
        hosts: Counter = Counter()
        unique_vis: set[str] = set()
        daily = []
        total_ev = 0
        total_pr = 0
        for d in days_data:
            ev = int(d.get("totalEvents") or 0)
            pr = int(d.get("prints") or 0)
            vs = [str(v) for v in (d.get("uniqueVisitors") or [])]
            total_ev += ev
            total_pr += pr
            unique_vis.update(vs)
            tabs.update(d.get("tabs") or {})
            calcs.update(d.get("calcs") or {})
            hosts.update(d.get("outboundHosts") or {})
            daily.append({"date": d.get("date", ""), "events": ev, "uniqueVisitors": len(vs), "prints": pr})
        analytics = {
            "total7dEvents": total_ev,
            "unique7dVisitors": len(unique_vis),
            "prints7d": total_pr,
            "dailyBreakdown": daily,
            "topTabs": tabs.most_common(8),
            "topCalcs": calcs.most_common(6),
            "topHosts": hosts.most_common(8),
        }

        sub_stats["activeCount"] = len(subs)
        for field in ("soilZone", "operation", "authMethod", "signupSource"):
            sub_stats[field] = dict(Counter((s.get(field) or "unspecified") for s in subs))

        q_map = fs.fetch_prefix_kv_map("inputs:user_quotes")
        l_map = fs.fetch_prefix_kv_map("directory:listings")
        r_map = fs.fetch_prefix_kv_map("directory:reports")
        q_list = next(iter(q_map.values()), []) if q_map else []
        l_list = next(iter(l_map.values()), []) if l_map else []
        r_list = next(iter(r_map.values()), []) if r_map else []
        queues = {
            "pendingQuotes": sum(1 for x in q_list if isinstance(x, dict) and x.get("moderationStatus") == "pending_review"),
            "pendingListings": sum(1 for x in l_list if isinstance(x, dict) and x.get("moderationStatus") == "pending_review"),
            "openReports": len(r_list) if isinstance(r_list, list) else 0,
        }
    except Exception as exc:
        print(f"[warn] Live KV analytics unavailable (continuing with offline fallback): {exc}", file=sys.stderr)

    return subs, analytics, sub_stats, queues


def _gmail_dispatch(
    *,
    to_list: list[str],
    bcc_list: list[str] | None,
    subject: str,
    html_body: str,
    as_draft: bool,
) -> tuple[bool, str]:
    """Send or draft an HTML email using the connected gmail CLI."""
    unattended = bool(os.environ.get("AGY_UNATTENDED", "").strip())
    use_draft = as_draft or unattended
    if not to_list:
        return False, "No recipient address supplied"

    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html_body)
        body_path = Path(tmp.name)

    try:
        cmd = [
            "gmail",
            "mutate",
            "create-draft" if use_draft else "send",
            "--to",
            ",".join(to_list),
            "--subject",
            subject,
            "--body-file",
            str(body_path),
            "--html",
        ]
        if bcc_list and not use_draft:
            cmd.extend(["--bcc", ",".join(bcc_list)])
        elif bcc_list and use_draft:
            cmd.extend(["--bcc", ",".join(bcc_list)])

        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode != 0:
            return False, (proc.stderr.strip() or proc.stdout.strip() or f"exit {proc.returncode}")
        mode = "draft" if use_draft else "sent"
        return True, f"{mode}: {proc.stdout.strip()[:160]}"
    finally:
        body_path.unlink(missing_ok=True)


def _persist_unsubscribe_token(email: str, record: dict, *, require_persist: bool = True) -> str:
    """Ensure a subscriber record has a 36-char hex unsubscribeToken and verify KV PUT (with retry) before sending."""
    import time

    existing = str(record.get("unsubscribeToken") or "").strip()
    if existing:
        return existing
    new_token = secrets.token_hex(18)
    record["unsubscribeToken"] = new_token
    token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    if not token:
        if require_persist:
            raise RuntimeError(
                f"Cannot persist newly generated unsubscribeToken for {email}: "
                "BALERTWINE_CF_API_TOKEN / CLOUDFLARE_API_TOKEN is not set."
            )
        return new_token

    import fetch_subscribers as fs  # type: ignore

    key = f"sub:{email.strip().lower()}"
    enc_key = urllib.parse.quote(key, safe="")
    url = (
        f"{fs.CF_API_BASE}/accounts/{fs.ACCOUNT_ID}"
        f"/storage/kv/namespaces/{fs.NAMESPACE_ID}/values/{enc_key}"
    )
    payload = json.dumps(record).encode("utf-8")
    last_exc: Exception | None = None
    for attempt in range(1, 4):
        try:
            req = urllib.request.Request(
                url,
                data=payload,
                method="PUT",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw_resp = resp.read().decode("utf-8", errors="replace").strip()
                if getattr(resp, "status", 200) >= 300:
                    raise RuntimeError(f"KV PUT HTTP {resp.status}: {raw_resp[:200]}")
                if raw_resp.startswith("{"):
                    parsed = json.loads(raw_resp)
                    if parsed.get("success") is False:
                        raise RuntimeError(f"KV PUT rejected: {parsed.get('errors')}")
            return new_token
        except Exception as exc:
            last_exc = exc
            if attempt < 3:
                time.sleep(0.6 * attempt)
    record.pop("unsubscribeToken", None)
    if require_persist:
        raise RuntimeError(f"Could not persist unsubscribeToken for {email} after 3 attempts: {last_exc}")
    print(f"[warn] Could not persist unsubscribeToken for {email}: {last_exc}", file=sys.stderr)
    return ""


def _checkpoint_path(out_dir: Path, issue_id: str) -> Path:
    safe_id = re.sub(r"[^a-zA-Z0-9_-]+", "_", issue_id or "latest")
    return out_dir / f".sent_checkpoint_{safe_id}.json"


def _load_send_checkpoint(path: Path) -> set[str]:
    if not path.is_file():
        return set()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, list):
            return {str(x).strip().lower() for x in data if x}
        if isinstance(data, dict):
            return {str(k).strip().lower() for k, v in data.items() if k and v}
    except Exception:
        return set()
    return set()


def _save_send_checkpoint(path: Path, sent_map: dict[str, str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(sent_map, indent=2, sort_keys=True), encoding="utf-8")
    tmp.replace(path)


def _build_smtp_mime_message(
    to_addr: str,
    subject: str,
    html_body: str,
    unsubscribe_url: str,
    smtp_user: str,
    mailing_address: str | None = None,
) -> EmailMessage:
    """Build a multipart MIME email with plain-text CASL fallback, HTML body, and RFC 8058 headers."""
    msg = EmailMessage()
    msg["From"] = f"{SENDER_NAME} <{smtp_user or SENDER_EMAIL}>"
    msg["To"] = to_addr
    msg["Subject"] = subject
    for hk, hv in build_rfc8058_headers(unsubscribe_url).items():
        msg[hk] = hv
    plain_text = (
        f"{subject}\n\n"
        f"View this week's full Saskatchewan Farm Weekly briefing in an HTML-capable email client "
        f"or online at https://balertwine.ca/.\n\n"
        f"{build_email_casl_footer_text(unsubscribe_url, scope_label='weekly brief', mailing_address=mailing_address)}"
    )
    msg.set_content(plain_text)
    msg.add_alternative(html_body, subtype="html")
    return msg


def _smtp_dispatch(
    *,
    to_addr: str,
    subject: str,
    html_body: str,
    unsubscribe_url: str,
    smtp_user: str,
    smtp_pass: str,
    mailing_address: str | None = None,
) -> tuple[bool, str]:
    """Send a single HTML+text email via SMTP_SSL with RFC 8058 List-Unsubscribe headers."""
    if not to_addr:
        return False, "No recipient address supplied"
    if not smtp_user or not smtp_pass:
        return False, "SMTP credentials not configured"
    msg = _build_smtp_mime_message(
        to_addr=to_addr,
        subject=subject,
        html_body=html_body,
        unsubscribe_url=unsubscribe_url,
        smtp_user=smtp_user,
        mailing_address=mailing_address,
    )
    try:
        ctx = ssl.create_default_context()
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ctx, timeout=20) as server:
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return True, "smtp: sent (RFC 8058)"
    except Exception as exc:
        return False, f"smtp error: {exc}"


def _gmail_already_sent(subject: str) -> bool:
    """Return True if an email with this exact subject already exists in Gmail Sent."""
    gmail_bin = shutil.which("gmail") or "/opt/antigravity/plugins/gmail/skills/gmail/scripts/gmail"
    if not Path(gmail_bin).is_file() and not shutil.which("gmail"):
        return False
    safe_subj = subject.replace('"', "").strip()
    if not safe_subj:
        return False
    try:
        proc = subprocess.run(
            [gmail_bin, "readonly", "search", f'in:sent subject:"{safe_subj}"', "--max", "1", "--json"],
            capture_output=True,
            text=True,
            check=False,
            timeout=20,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            return False
        data = json.loads(proc.stdout)
        if isinstance(data, list):
            return len(data) > 0
        if isinstance(data, dict):
            return bool(data.get("messages") or data.get("threads"))
    except Exception:
        return False
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Build & send Baler Twine dual weekly emails (Customer + Admin)")
    parser.add_argument("--build-charts", action="store_true", help="Generate assets/email/*.png charts")
    parser.add_argument("--skip-charts", action="store_true", help="Skip regenerating chart PNGs")
    parser.add_argument("--render-only", action="store_true", help="Write HTML previews without sending")
    parser.add_argument("--out-dir", type=Path, default=Path("/tmp/bt_emails"), help="Directory for rendered HTML previews")
    parser.add_argument("--send-customer", action="store_true", help="Send Customer Weekly Brief individually per opted-in customer")
    parser.add_argument("--send-admin", action="store_true", help="Send Admin Technical Report to admins only")
    parser.add_argument("--send-all", action="store_true", help="Send both emails (admins get both; customers get customer only)")
    parser.add_argument("--admin-only", action="store_true", help="Restrict customer brief send to admins only (preview)")
    parser.add_argument("--draft", action="store_true", help="Save Gmail drafts instead of sending immediately")
    parser.add_argument("--force-send", action="store_true", help="Send customer brief even if an email with the same subject is already in Gmail Sent")
    parser.add_argument(
        "--allow-placeholder-address",
        action="store_true",
        help="Allow live customer sends even when BALERTWINE_MAILING_ADDRESS is still a placeholder.",
    )
    parser.add_argument("--admin-emails", default=",".join(DEFAULT_ADMIN_EMAILS), help="Comma-separated admin emails")
    parser.add_argument("--deploy-id", default="", help="Optional Cloudflare deploy ID for admin report")
    parser.add_argument("--qa-summary", default="", help="Optional QA summary line for admin report")
    parser.add_argument("--notes", default="", help="Optional extra operational notes for admin report")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Public site base URL")
    args = parser.parse_args()

    editions = _load_json(SITE_DIR / "data" / "editions.json", [])
    if not isinstance(editions, list) or not editions:
        print("ERROR: data/editions.json is empty or unreadable.", file=sys.stderr)
        return 1
    ed = editions[0]
    statcan_data = _load_json(SITE_DIR / "data" / "history" / "statcan_5yr_prices.json", {})
    fipi_data = _load_json(SITE_DIR / "data" / "history" / "statcan_fipi_sk.json", {})
    rag_data = _load_json(SITE_DIR / "data" / "rag_index.json", {})

    if not args.skip_charts:
        charts = generate_email_charts(ed, statcan_data, EMAIL_ASSETS_DIR)
        print(f"Generated charts: {charts['canola'].name} ({charts['canola'].stat().st_size} B), {charts['inputs'].name} ({charts['inputs'].stat().st_size} B)")
    if args.build_charts and not (args.render_only or args.send_customer or args.send_admin or args.send_all):
        return 0

    admin_emails = [s.strip().lower() for s in args.admin_emails.split(",") if s.strip()]
    subs, analytics, sub_stats, queues = _fetch_live_kv_context()
    customer_records, admin_list = partition_subscriber_records(subs, admin_emails)

    cust_subj, cust_html = build_customer_email(ed, statcan_data, base_url=args.base_url)

    send_cust = args.send_customer or args.send_all
    send_adm = args.send_admin or args.send_all
    delivery_status = "Rendered / Preview Only"

    smtp_user = os.environ.get("BALERTWINE_SMTP_USER") or os.environ.get("GMAIL_USER") or ""
    smtp_pass = os.environ.get("BALERTWINE_SMTP_APP_PASSWORD") or os.environ.get("GMAIL_APP_PASSWORD") or ""
    unattended = bool(os.environ.get("AGY_UNATTENDED", "").strip())
    use_smtp = bool(smtp_user and smtp_pass and not args.draft and not unattended)

    if send_cust and not args.render_only:
        if not args.draft and not args.admin_only and not args.allow_placeholder_address and not has_real_mailing_address():
            print(
                "ERROR: Refusing live customer send without a real physical/PO Box mailing address. "
                "Set BALERTWINE_MAILING_ADDRESS or pass --allow-placeholder-address for non-production testing.",
                file=sys.stderr,
            )
            return 1
        if not args.draft and not args.admin_only and not args.force_send and _gmail_already_sent(cust_subj):
            print(f"Skipped duplicate customer brief (already sent): {cust_subj}")
            delivery_status = "Skipped duplicate customer brief (already sent; pass --force-send to override)"
        else:
            ok_adm = False
            msg_adm = "skipped (no admin recipients)"
            if admin_list:
                try:
                    ok_adm, msg_adm = _gmail_dispatch(
                        to_list=admin_list,
                        bcc_list=None,
                        subject=cust_subj,
                        html_body=cust_html,
                        as_draft=args.draft,
                    )
                except Exception as exc:
                    ok_adm, msg_adm = False, str(exc)
            print(f"Customer brief -> admins ({admin_list}): ok={ok_adm} ({msg_adm})")
            if not ok_adm:
                if args.admin_only:
                    return 1
                print(
                    f"[warn] Admin preview copy failed ({msg_adm}); continuing to opted-in customers.",
                    file=sys.stderr,
                )
            if not args.admin_only and customer_records:
                issue_id = str((ed.get("meta") or {}).get("id") or "latest")
                ckpt_file = _checkpoint_path(args.out_dir, issue_id)
                ckpt_map: dict[str, str] = {}
                if not args.draft:
                    if ckpt_file.is_file() and not args.force_send:
                        try:
                            raw_ckpt = json.loads(ckpt_file.read_text(encoding="utf-8"))
                            if isinstance(raw_ckpt, dict):
                                ckpt_map = {str(k).strip().lower(): str(v) for k, v in raw_ckpt.items() if k and v}
                        except Exception:
                            ckpt_map = {}
                    already_sent = set() if args.force_send else _load_send_checkpoint(ckpt_file)
                else:
                    already_sent = set()

                sent_count = 0
                skipped_ckpt = 0
                failed: list[str] = []
                for rec in customer_records:
                    rec_email = str(rec["email"]).strip().lower()
                    if not args.draft and rec_email in already_sent:
                        skipped_ckpt += 1
                        continue
                    try:
                        rec_token = _persist_unsubscribe_token(
                            rec_email,
                            rec,
                            require_persist=(not args.draft),
                        )
                    except Exception as exc:
                        failed.append(f"{rec_email}:token_kv_failed:{exc}")
                        continue
                    if not rec_token and not args.draft:
                        failed.append(f"{rec_email}:missing_unsubscribe_token")
                        continue
                    rec_unsub_url = build_unsubscribe_url(rec_email, rec_token, base_url=args.base_url, scope="all")
                    rec_subj, rec_html = build_customer_email(
                        ed,
                        statcan_data,
                        base_url=args.base_url,
                        recipient_email=rec_email,
                        unsubscribe_token=rec_token,
                    )
                    try:
                        if use_smtp:
                            ok_one, msg_one = _smtp_dispatch(
                                to_addr=rec_email,
                                subject=rec_subj,
                                html_body=rec_html,
                                unsubscribe_url=rec_unsub_url,
                                smtp_user=smtp_user,
                                smtp_pass=smtp_pass,
                            )
                        else:
                            ok_one, msg_one = _gmail_dispatch(
                                to_list=[rec_email],
                                bcc_list=None,
                                subject=rec_subj,
                                html_body=rec_html,
                                as_draft=args.draft,
                            )
                    except Exception as exc:
                        ok_one, msg_one = False, str(exc)
                    if ok_one:
                        sent_count += 1
                        if not args.draft:
                            ckpt_map[rec_email] = datetime.now(timezone.utc).isoformat()
                            already_sent.add(rec_email)
                            try:
                                _save_send_checkpoint(ckpt_file, ckpt_map)
                            except Exception as exc:
                                print(f"[warn] Could not write send checkpoint {ckpt_file}: {exc}", file=sys.stderr)
                    else:
                        failed.append(f"{rec_email}:{msg_one}")
                transport = "SMTP (RFC 8058)" if use_smtp else "Gmail CLI"
                print(
                    f"Customer brief -> {sent_count}/{len(customer_records)} customer(s) individually via {transport} "
                    f"(checkpoint skipped={skipped_ckpt})"
                )
                if failed:
                    print(f"[error] Failed customer deliveries: {'; '.join(failed[:10])}", file=sys.stderr)
                    return 1
                delivery_status = (
                    f"Sent individually ({transport}, draft={args.draft}) to {sent_count} customers "
                    f"(skipped={skipped_ckpt} checkpointed) + {len(admin_list)} admins (admin_ok={ok_adm})"
                )
            elif args.admin_only:
                delivery_status = f"Admin preview only (draft={args.draft}) -> {', '.join(admin_list)}"
            else:
                delivery_status = f"No non-admin customer subscribers; sent copy to {len(admin_list)} admin(s)"

    git_sha, git_branch = _gather_git_meta()
    rag_chunks = len((rag_data.get("documents") or rag_data.get("chunks") or [])) if isinstance(rag_data, dict) else 0
    fipi_period = (fipi_data.get("latestQuarter") or fipi_data.get("latestPeriod") or fipi_data.get("latestDate") or "synced") if isinstance(fipi_data, dict) else "synced"
    sc_cnt = statcan_data.get("commodityCount") if isinstance(statcan_data, dict) else 0
    pipeline_meta = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "gitSha": git_sha,
        "gitBranch": git_branch,
        "deployId": args.deploy_id or "pending / not supplied",
        "statcanSummary": f"{sc_cnt} SK commodities synced" if sc_cnt else "present",
        "fipiSummary": f"latest quarter {fipi_period}",
        "normalizerSummary": _parse_normalizer_summary(),
        "ragChunks": rag_chunks,
        "qaSummary": args.qa_summary or "Run python3 scripts/qa_layout.py + tests",
        "notes": args.notes,
        "queues": queues,
        "delivery": {
            "customerSubject": cust_subj,
            "customerCount": 0 if args.admin_only else len(customer_records),
            "adminRecipients": admin_list,
            "status": delivery_status,
        },
    }
    adm_subj, adm_html = build_admin_email(ed, analytics, sub_stats, pipeline_meta, base_url=args.base_url)

    args.out_dir.mkdir(parents=True, exist_ok=True)
    cust_out = args.out_dir / "customer_brief.html"
    adm_out = args.out_dir / "admin_report.html"
    cust_out.write_text(cust_html, encoding="utf-8")
    adm_out.write_text(adm_html, encoding="utf-8")
    print(f"Wrote {cust_out} ({len(cust_html)} bytes) and {adm_out} ({len(adm_html)} bytes)")

    if send_adm and not args.render_only:
        ok_a, msg_a = _gmail_dispatch(
            to_list=admin_list,
            bcc_list=None,
            subject=adm_subj,
            html_body=adm_html,
            as_draft=args.draft,
        )
        print(f"Admin technical report -> admins ({admin_list}): ok={ok_a} ({msg_a})")
        if not ok_a:
            return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
