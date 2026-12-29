#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""High-DPI 2x antialiased Pillow chart generator + inline SVG architecture diagram."""

from __future__ import annotations

from pathlib import Path
from typing import Any
from PIL import Image, ImageDraw, ImageFont

# Palette: Prairie Emerald / Slate / Amber / Sky
BG = (255, 255, 255, 255)
CARD_BG = (248, 250, 249, 255)
BORDER = (218, 226, 221, 255)
INK = (20, 36, 25, 255)
MUTED = (90, 106, 97, 255)
GRID = (229, 235, 231, 255)
EMERALD = (21, 107, 67, 255)
EMERALD_LT = (52, 168, 107, 255)
AMBER = (217, 119, 6, 255)
SKY = (2, 132, 199, 255)
RED = (185, 28, 28, 255)
SLATE = (71, 85, 105, 255)


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for path in candidates:
        if Path(path).is_file():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def _new_canvas(w: int, h: int) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    # 2x supersampling for crisp edges
    img = Image.new("RGBA", (w * 2, h * 2), BG)
    draw = ImageDraw.Draw(img, "RGBA")
    return img, draw


def _save_canvas(img: Image.Image, out_path: Path, w: int, h: int) -> str:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    final = img.resize((w, h), Image.Resampling.LANCZOS).convert("RGB")
    final.save(out_path, format="PNG", optimize=True)
    return str(out_path)


def _header(draw: ImageDraw.ImageDraw, title: str, subtitle: str, w2: int) -> None:
    draw.rectangle([0, 0, w2, 10], fill=EMERALD)
    draw.text((64, 34), title, font=_font(38, bold=True), fill=INK)
    draw.text((64, 84), subtitle, font=_font(24), fill=MUTED)
    draw.line([(64, 126), (w2 - 64, 126)], fill=BORDER, width=2)


def chart_git_velocity_churn(git_data: dict[str, Any], out_path: Path) -> str:
    w, h = 920, 380
    img, d = _new_canvas(w, h)
    _header(d, "Git Repository Velocity & Code Churn", f"{git_data['windowLabel']}  ·  {git_data['commitCount']} commits  ·  +{git_data['totalInsertions']:,} / -{git_data['totalDeletions']:,} lines", w * 2)

    series = git_data.get("dailySeries") or []
    cats = list((git_data.get("categories") or {}).items())[:6]

    # Left panel: Daily commits bars
    lx0, ly0, lx1, ly1 = 96, 170, 990, 640
    d.rounded_rectangle([64, 148, 1015, 710], radius=14, fill=CARD_BG, outline=BORDER, width=2)
    d.text((88, 162), "Commits by Date", font=_font(26, bold=True), fill=INK)
    if series:
        shown = series[-10:]
        max_c = max(max(s["commits"] for s in shown), 1)
        plot_h = 400
        base_y = 615
        bar_space = (900) / max(len(shown), 1)
        bw = min(68, bar_space * 0.62)
        for step in range(5):
            yy = base_y - int(plot_h * step / 4)
            d.line([(96, yy), (985, yy)], fill=GRID, width=2)
            lbl = str(round(max_c * step / 4))
            d.text((74, yy - 12), lbl, font=_font(20), fill=MUTED)
        for i, s in enumerate(shown):
            cx = 110 + i * bar_space + bar_space / 2
            bh = int((s["commits"] / max_c) * plot_h)
            d.rounded_rectangle([cx - bw / 2, base_y - bh, cx + bw / 2, base_y], radius=8, fill=EMERALD)
            d.text((cx, base_y - bh - 30), str(s["commits"]), font=_font(22, bold=True), fill=INK, anchor="mt")
            d.text((cx, base_y + 14), s["date"][5:], font=_font(19), fill=MUTED, anchor="mt")
    else:
        d.text((380, 400), "No commits recorded in window", font=_font(24), fill=MUTED)

    # Right panel: Category horizontal bars
    d.rounded_rectangle([1045, 148, w * 2 - 64, 710], radius=14, fill=CARD_BG, outline=BORDER, width=2)
    d.text((1072, 162), "Commits by Category", font=_font(26, bold=True), fill=INK)
    if cats:
        max_cat = max(v for _, v in cats)
        palette = [EMERALD, SKY, AMBER, EMERALD_LT, SLATE, (124, 58, 237, 255)]
        for idx, (cname, val) in enumerate(cats):
            yy = 230 + idx * 74
            d.text((1072, yy), cname, font=_font(22, bold=True), fill=INK)
            bar_w = int((val / max_cat) * 430)
            d.rounded_rectangle([1072, yy + 32, 1502, yy + 54], radius=10, fill=GRID)
            d.rounded_rectangle([1072, yy + 32, 1072 + max(16, bar_w), yy + 54], radius=10, fill=palette[idx % len(palette)])
            d.text((1520, yy + 24), f"{val}", font=_font(24, bold=True), fill=INK)

    return _save_canvas(img, out_path, w, h)


def chart_kv_engagement(kv: dict[str, Any], out_path: Path) -> str:
    w, h = 920, 360
    img, d = _new_canvas(w, h)
    _header(d, "Cloudflare KV Engagement & Active Modules", f"SUBSCRIBERS_KV  ·  {kv.get('totalKeys', 0)} keys  ·  {kv.get('subscribersActive', 0)} active subscribers  ·  {kv.get('eventsTotal', 0)} tracked events", w * 2)

    daily = kv.get("daily") or []
    top_tabs = list((kv.get("topTabs") or {}).items())[:6]

    d.rounded_rectangle([64, 148, 980, 670], radius=14, fill=CARD_BG, outline=BORDER, width=2)
    d.text((88, 162), "Daily Events vs. Unique Visitors", font=_font(26, bold=True), fill=INK)
    if daily:
        shown = daily[-10:]
        max_v = max(max(x["events"] for x in shown), 1)
        base_y = 585
        plot_h = 350
        step_x = 820 / max(len(shown), 1)
        bw = min(56, step_x * 0.42)
        for s in range(5):
            yy = base_y - int(plot_h * s / 4)
            d.line([(96, yy), (955, yy)], fill=GRID, width=2)
            d.text((70, yy - 12), str(round(max_v * s / 4)), font=_font(18), fill=MUTED)
        for i, item in enumerate(shown):
            cx = 115 + i * step_x + step_x / 2
            eh = int((item["events"] / max_v) * plot_h)
            uh = int((item["uniques"] / max_v) * plot_h)
            d.rounded_rectangle([cx - bw - 3, base_y - max(4, eh), cx - 3, base_y], radius=6, fill=EMERALD)
            d.rounded_rectangle([cx + 3, base_y - max(4, uh), cx + bw + 3, base_y], radius=6, fill=SKY)
            d.text((cx, base_y + 12), item["date"][5:], font=_font(18), fill=MUTED, anchor="mt")
        # legend
        d.rectangle([620, 168, 646, 190], fill=EMERALD)
        d.text((654, 164), "Events", font=_font(20), fill=INK)
        d.rectangle([760, 168, 786, 190], fill=SKY)
        d.text((794, 164), "Uniques", font=_font(20), fill=INK)
    else:
        d.text((250, 380), "No KV behavioral day logs recorded yet", font=_font(24), fill=MUTED)

    d.rounded_rectangle([1010, 148, w * 2 - 64, 670], radius=14, fill=CARD_BG, outline=BORDER, width=2)
    d.text((1036, 162), "Most Visited Tabs", font=_font(26, bold=True), fill=INK)
    if top_tabs:
        mx = max(v for _, v in top_tabs) or 1
        for i, (tname, val) in enumerate(top_tabs):
            yy = 230 + i * 68
            d.text((1036, yy), str(tname)[:22], font=_font(22, bold=True), fill=INK)
            d.rounded_rectangle([1036, yy + 30, 1520, yy + 50], radius=9, fill=GRID)
            d.rounded_rectangle([1036, yy + 30, 1036 + max(14, int((val / mx) * 484)), yy + 50], radius=9, fill=AMBER)
            d.text((1540, yy + 22), str(val), font=_font(22, bold=True), fill=INK)
    else:
        d.text((1090, 380), "No tab hits recorded yet", font=_font(24), fill=MUTED)

    return _save_canvas(img, out_path, w, h)


def chart_pending_feed_status(title: str, subtitle: str, bullets: list[tuple[str, str]], out_path: Path) -> str:
    w, h = 920, 260
    img, d = _new_canvas(w, h)
    _header(d, title, subtitle, w * 2)
    d.rounded_rectangle([64, 152, w * 2 - 64, h * 2 - 36], radius=16, fill=(255, 250, 235, 255), outline=(245, 198, 96, 255), width=3)
    d.rounded_rectangle([64, 152, 82, h * 2 - 36], radius=6, fill=AMBER)
    d.text((112, 178), "STATUS:  Data Feed Pending — Verify Credentials", font=_font(28, bold=True), fill=(146, 64, 14, 255))
    for i, (lbl, val) in enumerate(bullets[:4]):
        yy = 240 + i * 56
        d.text((112, yy), f"•  {lbl}:", font=_font(22, bold=True), fill=INK)
        d.text((650, yy), val, font=_font(22), fill=SLATE)
    return _save_canvas(img, out_path, w, h)


def chart_cf_edge(edge: dict[str, Any], out_path: Path) -> str:
    if edge.get("pending") or not edge.get("days"):
        return chart_pending_feed_status(
            "Cloudflare Edge Traffic, Cache Ratio & WAF Telemetry",
            "Zone balertwine.ca (c32801428c9e6ce185eb6fe2dbc7e6bd)",
            [
                ("Requests / Bandwidth / Cache %", "Requires token scope Zone:Analytics:Read"),
                ("WAF / Bot Blocks / Threats", "Requires token scope Zone:Firewall Services:Read"),
                ("Core Web Vitals (RUM)", "Enable Cloudflare Web Analytics beacon or export"),
                ("Remediation", "Add scopes in Cloudflare Dashboard → API Tokens"),
            ],
            out_path,
        )
    w, h = 920, 340
    img, d = _new_canvas(w, h)
    days = edge["days"][-14:]
    _header(d, "Cloudflare Edge Requests & Cache Hit Ratio", f"Zone balertwine.ca  ·  {len(days)} days live GraphQL telemetry", w * 2)
    base_y = 580
    plot_h = 370
    max_r = max(max(x["requests"] for x in days), 1)
    step = (w * 2 - 220) / max(len(days), 1)
    bw = min(64, step * 0.56)
    for s in range(5):
        yy = base_y - int(plot_h * s / 4)
        d.line([(120, yy), (w * 2 - 90, yy)], fill=GRID, width=2)
        d.text((70, yy - 12), str(round(max_r * s / 4)), font=_font(18), fill=MUTED)
    pts = []
    for i, x in enumerate(days):
        cx = 130 + i * step + step / 2
        bh = int((x["requests"] / max_r) * plot_h)
        d.rounded_rectangle([cx - bw / 2, base_y - max(4, bh), cx + bw / 2, base_y], radius=6, fill=EMERALD)
        cy = base_y - int((x["cacheRatio"] / 100.0) * plot_h)
        pts.append((cx, cy))
        d.text((cx, base_y + 12), x["date"][5:], font=_font(17), fill=MUTED, anchor="mt")
    if len(pts) >= 2:
        d.line(pts, fill=AMBER, width=6)
    for cx, cy in pts:
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=AMBER, outline=BG, width=3)
    return _save_canvas(img, out_path, w, h)


def chart_gsc(gsc: dict[str, Any], out_path: Path) -> str:
    if gsc.get("pending") or not gsc.get("topQueries"):
        return chart_pending_feed_status(
            "Google Search Console Performance & Top SK Queries",
            "Expected export: Admin monthly report/inputs/gsc_export.json",
            [
                ("Impressions / Clicks / CTR", "Pending GSC Search Analytics API / CSV export"),
                ("Avg Position & Top Queries", "Pending verified OAuth or service-account feed"),
                ("Live Site Verification", "google0f2696c92750283a.html present in repo root"),
                ("SEO Crawl Readiness", "robots.txt + sitemap.xml + 53 static containers OK"),
            ],
            out_path,
        )
    w, h = 920, 340
    img, d = _new_canvas(w, h)
    _header(d, "Google Search Console — Top Saskatchewan Queries", f"Clicks: {gsc.get('clicks')}  ·  Impressions: {gsc.get('impressions')}  ·  Avg CTR: {gsc.get('ctr')}%", w * 2)
    qs = gsc["topQueries"][:8]
    mx = max((q.get("clicks", 0) for q in qs), default=1) or 1
    for i, q in enumerate(qs):
        yy = 165 + i * 62
        d.text((80, yy + 6), str(q.get("query", ""))[:38], font=_font(22, bold=True), fill=INK)
        bw = int((q.get("clicks", 0) / mx) * 860)
        d.rounded_rectangle([720, yy + 6, 1580, yy + 36], radius=10, fill=GRID)
        d.rounded_rectangle([720, yy + 6, 720 + max(14, bw), yy + 36], radius=10, fill=SKY)
        d.text((1605, yy + 4), f"{q.get('clicks', 0)} clicks", font=_font(21, bold=True), fill=INK)
    return _save_canvas(img, out_path, w, h)


def chart_npv_comparison(fin: dict[str, Any], out_path: Path) -> str:
    w, h = 920, 370
    img, d = _new_canvas(w, h)
    _header(d, "Project NPV vs. Equity NPV Across Adoption Scenarios", f"CAD  ·  WACC = {fin['baseWacc']*100:.2f}%  ·  Cost of Equity = {fin['baseCostOfEquity']*100:.2f}%  ·  Years 0–5", w * 2)
    scens = [fin["scenarios"][k] for k in ("conservative", "base", "optimistic")]
    vals = [s["projectNpv"] for s in scens] + [s["equityNpv"] for s in scens] + [0.0]
    lo_v, hi_v = min(vals), max(vals)
    span = max(hi_v - lo_v, 1000.0)
    lo_v -= span * 0.14
    hi_v += span * 0.16
    span = hi_v - lo_v
    top_y, bot_y = 175, 625
    y_of = lambda v: int(bot_y - ((v - lo_v) / span) * (bot_y - top_y))

    for step in range(6):
        vv = lo_v + span * step / 5
        yy = y_of(vv)
        d.line([(160, yy), (w * 2 - 90, yy)], fill=GRID, width=2)
        d.text((146, yy - 13), f"${vv:,.0f}", font=_font(20), fill=MUTED, anchor="rt")
    z_y = y_of(0)
    d.line([(160, z_y), (w * 2 - 90, z_y)], fill=SLATE, width=4)

    xs = [450, 960, 1470]
    bw = 135
    for cx, s in zip(xs, scens):
        for offset, val, col in [(-bw - 10, s["projectNpv"], EMERALD), (10, s["equityNpv"], SKY)]:
            y1 = y_of(val)
            top, bot = min(z_y, y1), max(z_y, y1)
            d.rounded_rectangle([cx + offset, top, cx + offset + bw, bot], radius=10, fill=col if val >= 0 else RED)
            lbl_y = top - 30 if val >= 0 else bot + 10
            d.text((cx + offset + bw / 2, lbl_y), f"${val:,.0f}", font=_font(21, bold=True), fill=INK, anchor="mt")
        d.text((cx, 650), s["label"], font=_font(26, bold=True), fill=INK, anchor="mt")

    # legend
    d.rectangle([1200, 140, 1230, 162], fill=EMERALD)
    d.text((1242, 136), "Project NPV (WACC)", font=_font(21), fill=INK)
    d.rectangle([1495, 140, 1525, 162], fill=SKY)
    d.text((1537, 136), "Equity NPV (ke)", font=_font(21), fill=INK)

    return _save_canvas(img, out_path, w, h)


def chart_irr_mirr(fin: dict[str, Any], out_path: Path) -> str:
    w, h = 920, 350
    img, d = _new_canvas(w, h)
    _header(d, "IRR & MIRR vs. Capital Cost Hurdle Rates", "Project-basis & Equity-basis annualized returns (%)", w * 2)
    scens = [fin["scenarios"][k] for k in ("conservative", "base", "optimistic")]
    pcts = []
    for s in scens:
        for key in ("projectIrr", "projectMirr", "equityIrr", "equityMirr"):
            if s.get(key) is not None:
                pcts.append(s[key] * 100.0)
    hi_p = max(pcts + [fin["baseCostOfEquity"] * 100.0, 20.0]) * 1.18
    lo_p = min(pcts + [0.0])
    if lo_p < 0:
        lo_p *= 1.15
    span = max(hi_p - lo_p, 10.0)
    top_y, bot_y = 180, 600
    y_of = lambda p: int(bot_y - ((p - lo_p) / span) * (bot_y - top_y))

    for step in range(5):
        vv = lo_p + span * step / 4
        yy = y_of(vv)
        d.line([(130, yy), (w * 2 - 90, yy)], fill=GRID, width=2)
        d.text((116, yy - 12), f"{vv:.0f}%", font=_font(20), fill=MUTED, anchor="rt")

    z_y = y_of(0.0)
    d.line([(130, z_y), (w * 2 - 90, z_y)], fill=SLATE, width=3)

    # WACC & ke hurdle dashed lines
    for rate_pct, col in [
        (fin["baseWacc"] * 100.0, EMERALD),
        (fin["baseCostOfEquity"] * 100.0, SKY),
    ]:
        hy = y_of(rate_pct)
        for xx in range(130, w * 2 - 90, 28):
            d.line([(xx, hy), (min(xx + 14, w * 2 - 90), hy)], fill=col, width=4)

    xs = [410, 940, 1470]
    bw = 74
    series_defs = [
        ("projectIrr", "Proj IRR", EMERALD),
        ("projectMirr", "Proj MIRR", EMERALD_LT),
        ("equityIrr", "Eq IRR", SKY),
        ("equityMirr", "Eq MIRR", AMBER),
    ]
    for cx, s in zip(xs, scens):
        for idx, (key, _, col) in enumerate(series_defs):
            raw = s.get(key)
            if raw is None:
                continue
            pv = raw * 100.0
            x0 = cx - 2 * bw - 12 + idx * (bw + 8)
            y1 = y_of(pv)
            d.rounded_rectangle([x0, min(z_y, y1), x0 + bw, max(z_y, y1)], radius=6, fill=col if pv >= 0 else RED)
            d.text((x0 + bw / 2, min(z_y, y1) - 24 if pv >= 0 else max(z_y, y1) + 6), f"{pv:.1f}%", font=_font(16, bold=True), fill=INK, anchor="mt")
        d.text((cx, 622), s["label"], font=_font(25, bold=True), fill=INK, anchor="mt")

    lx = 150
    for _, lbl, col in series_defs:
        d.rectangle([lx, 140, lx + 24, 160], fill=col)
        d.text((lx + 32, 136), lbl, font=_font(19), fill=INK)
        lx += 195
    for rate_pct, col, lbl in [
        (fin["baseWacc"] * 100.0, EMERALD, f"WACC {fin['baseWacc']*100:.1f}% (dashed)"),
        (fin["baseCostOfEquity"] * 100.0, SKY, f"ke {fin['baseCostOfEquity']*100:.1f}% (dashed)"),
    ]:
        d.line([(lx, 150), (lx + 30, 150)], fill=col, width=4)
        d.text((lx + 38, 136), lbl, font=_font(19, bold=True), fill=col)
        lx += 280

    return _save_canvas(img, out_path, w, h)


def chart_cumulative_cashflow(fin: dict[str, Any], out_path: Path) -> str:
    w, h = 920, 350
    img, d = _new_canvas(w, h)
    base = fin["scenarios"]["base"]
    _header(d, "Base Case Cumulative Cash Flow & Payback Horizon", f"Undiscounted Payback: {base['undiscountedPaybackYears']} yrs  ·  Discounted Payback: {base['discountedPaybackYears']} yrs", w * 2)

    u_cum = base["cumulativeUfcf"]
    d_cum = base["cumulativeDiscountedUfcf"]
    all_v = u_cum + d_cum + [0.0]
    lo_v, hi_v = min(all_v), max(all_v)
    span = max(hi_v - lo_v, 1000.0)
    lo_v -= span * 0.16
    hi_v += span * 0.16
    span = hi_v - lo_v
    x0, x1, y0, y1 = 165, w * 2 - 90, 175, 598
    x_of = lambda i: int(x0 + (i / 5.0) * (x1 - x0))
    y_of = lambda v: int(y1 - ((v - lo_v) / span) * (y1 - y0))

    for step in range(6):
        vv = lo_v + span * step / 5
        yy = y_of(vv)
        d.line([(x0, yy), (x1, yy)], fill=GRID, width=2)
        d.text((x0 - 16, yy - 12), f"${vv:,.0f}", font=_font(20), fill=MUTED, anchor="rt")
    zy = y_of(0)
    d.line([(x0, zy), (x1, zy)], fill=SLATE, width=4)

    # Shaded area under discounted curve
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay, "RGBA")
    pts_d = [(x_of(i), y_of(v)) for i, v in enumerate(d_cum)]
    poly = pts_d + [(x_of(5), zy), (x_of(0), zy)]
    od.polygon(poly, fill=(2, 132, 199, 36))
    img = Image.alpha_composite(img, overlay)
    d = ImageDraw.Draw(img, "RGBA")

    pts_u = [(x_of(i), y_of(v)) for i, v in enumerate(u_cum)]
    d.line(pts_u, fill=EMERALD, width=7)
    d.line(pts_d, fill=SKY, width=6)

    for i, (px, py) in enumerate(pts_u):
        d.ellipse([px - 9, py - 9, px + 9, py + 9], fill=EMERALD, outline=BG, width=3)
        lbl_y = py + 18 if u_cum[i] < 0 else py - 32
        d.text((px, lbl_y), f"${u_cum[i]:,.0f}", font=_font(18, bold=True), fill=EMERALD, anchor="mt")
        d.text((px, y1 + 16), f"Year {i}", font=_font(22, bold=True), fill=INK, anchor="mt")
    for i, (px, py) in enumerate(pts_d):
        d.ellipse([px - 8, py - 8, px + 8, py + 8], fill=SKY, outline=BG, width=3)

    d.rectangle([1050, 138, 1080, 160], fill=EMERALD)
    d.text((1092, 134), "Cumulative Undiscounted UFCF", font=_font(20), fill=INK)
    d.rectangle([1440, 138, 1470, 160], fill=SKY)
    d.text((1482, 134), "Discounted UFCF", font=_font(20), fill=INK)

    return _save_canvas(img, out_path, w, h)


def chart_sensitivity_heatmap(fin: dict[str, Any], out_path: Path) -> str:
    w, h = 920, 360
    img, d = _new_canvas(w, h)
    _header(d, "2-Way Sensitivity Heatmap — Project NPV (Base Case, CAD)", "Rows: WACC Discount Rate  ×  Columns: Revenue Adoption Multiplier", w * 2)
    sens = fin["sensitivityProjectNpv"]
    w_axis = sens["waccAxis"]
    m_axis = sens["revenueMultiplierAxis"]
    mat = sens["matrix"]
    flat = [v for row in mat for v in row]
    lo_v, hi_v = min(flat), max(flat)
    gx0, gy0 = 260, 225
    cw, ch = 285, 86

    for j, m in enumerate(m_axis):
        d.text((gx0 + j * cw + cw / 2, gy0 - 44), f"{m*100:.0f}% Rev", font=_font(23, bold=True), fill=INK, anchor="mt")

    for i, wv in enumerate(w_axis):
        d.text((gx0 - 20, gy0 + i * ch + ch / 2), f"WACC {wv*100:.2f}%", font=_font(22, bold=True), fill=INK, anchor="rm")
        for j, val in enumerate(mat[i]):
            if val >= 0:
                t = val / max(hi_v, 1.0)
                col = (int(220 - 150 * t), int(245 - 95 * t), int(225 - 140 * t), 255)
            else:
                t = min(1.0, abs(val) / max(abs(lo_v), 1.0))
                col = (int(254 - 20 * t), int(226 - 120 * t), int(226 - 120 * t), 255)
            x0, y0 = gx0 + j * cw + 4, gy0 + i * ch + 4
            d.rounded_rectangle([x0, y0, x0 + cw - 8, y0 + ch - 8], radius=10, fill=col, outline=BORDER, width=2)
            txt_col = BG if (val >= 0 and val > hi_v * 0.65) or (val < 0 and abs(val) > abs(lo_v) * 0.65) else INK
            d.text((x0 + (cw - 8) / 2, y0 + (ch - 8) / 2), f"${val:,.0f}", font=_font(24, bold=True), fill=txt_col, anchor="mm")

    return _save_canvas(img, out_path, w, h)


def architecture_svg() -> str:
    return """
    <svg viewBox="0 0 860 320" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#156b43"/>
        </marker>
      </defs>
      <rect x="0" y="0" width="860" height="320" rx="12" fill="#f8faf9" stroke="#d1dcd5" stroke-width="1.5"/>
      <!-- Column 1: Sources -->
      <rect x="24" y="28" width="180" height="72" rx="8" fill="#ffffff" stroke="#156b43" stroke-width="1.5"/>
      <text x="114" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#142419">Official Public Feeds</text>
      <text x="114" y="72" text-anchor="middle" font-size="9.5" fill="#526058">StatCan 32-10-0077 &amp; FIPI</text>
      <text x="114" y="86" text-anchor="middle" font-size="9.5" fill="#526058">BoC FX · ECCC · PDQ · ERA5</text>

      <rect x="24" y="122" width="180" height="72" rx="8" fill="#ffffff" stroke="#d97706" stroke-width="1.5"/>
      <text x="114" y="148" text-anchor="middle" font-size="11.5" font-weight="700" fill="#142419">Python ETL Pipelines</text>
      <text x="114" y="166" text-anchor="middle" font-size="9.5" fill="#526058">inputs_normalizer.py (MAD)</text>
      <text x="114" y="180" text-anchor="middle" font-size="9.5" fill="#526058">publish_edition + RAG Index</text>

      <rect x="24" y="216" width="180" height="72" rx="8" fill="#ffffff" stroke="#0284c7" stroke-width="1.5"/>
      <text x="114" y="242" text-anchor="middle" font-size="11.5" font-weight="700" fill="#142419">GitHub Single Source</text>
      <text x="114" y="260" text-anchor="middle" font-size="9.5" fill="#526058">Prairie-Hub/sask-farmer-weekly</text>
      <text x="114" y="274" text-anchor="middle" font-size="9.5" fill="#526058">main + 53 No-JS Containers</text>

      <!-- Column 2: Cloudflare Edge -->
      <rect x="290" y="54" width="240" height="196" rx="10" fill="#ecfdf5" stroke="#156b43" stroke-width="2"/>
      <text x="410" y="80" text-anchor="middle" font-size="12.5" font-weight="800" fill="#14532d">Cloudflare Pages Edge</text>
      <text x="410" y="96" text-anchor="middle" font-size="9.5" fill="#166534">https://balertwine.ca (TLS / CDN)</text>
      <rect x="310" y="112" width="200" height="44" rx="6" fill="#ffffff" stroke="#86efac"/>
      <text x="410" y="131" text-anchor="middle" font-size="10.5" font-weight="700" fill="#142419">Static UI (18 Views)</text>
      <text x="410" y="146" text-anchor="middle" font-size="9" fill="#526058">Night Cab Default · SHA-256 Assets</text>
      <rect x="310" y="168" width="200" height="62" rx="6" fill="#ffffff" stroke="#86efac"/>
      <text x="410" y="187" text-anchor="middle" font-size="10.5" font-weight="700" fill="#142419">_worker.js API Routes</text>
      <text x="410" y="203" text-anchor="middle" font-size="9" fill="#526058">/ai-chat · /farms · /inputs · /admin</text>
      <text x="410" y="217" text-anchor="middle" font-size="9" fill="#526058">/agro-climate · /login · /logout</text>

      <!-- Column 3: Services & Governance -->
      <rect x="616" y="28" width="218" height="68" rx="8" fill="#ffffff" stroke="#156b43" stroke-width="1.5"/>
      <text x="725" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#142419">Workers AI + KV Store</text>
      <text x="725" y="72" text-anchor="middle" font-size="9.5" fill="#526058">Llama 3.3 70B · SUBSCRIBERS_KV</text>
      <text x="725" y="86" text-anchor="middle" font-size="9.5" fill="#526058">HMAC-SHA256 Signed Sessions</text>

      <rect x="616" y="116" width="218" height="68" rx="8" fill="#ffffff" stroke="#d97706" stroke-width="1.5"/>
      <text x="725" y="142" text-anchor="middle" font-size="11.5" font-weight="700" fill="#142419">Dual Weekly Email Engine</text>
      <text x="725" y="160" text-anchor="middle" font-size="9.5" fill="#526058">Customer Brief (BCC Farm-Only)</text>
      <text x="725" y="174" text-anchor="middle" font-size="9.5" fill="#526058">Admin Technical Report + Charts</text>

      <rect x="616" y="204" width="218" height="84" rx="8" fill="#ffffff" stroke="#0284c7" stroke-width="1.5"/>
      <text x="725" y="230" text-anchor="middle" font-size="11.5" font-weight="700" fill="#142419">Google Drive Vault</text>
      <text x="725" y="248" text-anchor="middle" font-size="9.5" fill="#526058">Website backup/Live_Rolling + V4.0</text>
      <text x="725" y="262" text-anchor="middle" font-size="9.5" fill="#526058">Agent updates/AGENT_WORK_LOG.md</text>
      <text x="725" y="276" text-anchor="middle" font-size="9.5" fill="#526058">Admin monthly report/ (50+ pg PDF)</text>

      <!-- Arrows -->
      <line x1="204" y1="64" x2="288" y2="120" stroke="#156b43" stroke-width="1.8" marker-end="url(#arr)"/>
      <line x1="204" y1="158" x2="288" y2="158" stroke="#156b43" stroke-width="1.8" marker-end="url(#arr)"/>
      <line x1="204" y1="252" x2="288" y2="195" stroke="#156b43" stroke-width="1.8" marker-end="url(#arr)"/>
      <line x1="530" y1="120" x2="614" y2="62" stroke="#156b43" stroke-width="1.8" marker-end="url(#arr)"/>
      <line x1="530" y1="152" x2="614" y2="150" stroke="#156b43" stroke-width="1.8" marker-end="url(#arr)"/>
      <line x1="530" y1="200" x2="614" y2="246" stroke="#156b43" stroke-width="1.8" marker-end="url(#arr)"/>
    </svg>
    """


def generate_all_charts(data: dict[str, Any], charts_dir: Path) -> dict[str, str]:
    charts_dir.mkdir(parents=True, exist_ok=True)
    return {
        "git": chart_git_velocity_churn(data["git"], charts_dir / "git_velocity_churn.png"),
        "kv": chart_kv_engagement(data["cloudflareAndGsc"]["kvAnalytics"], charts_dir / "kv_engagement_trends.png"),
        "cfEdge": chart_cf_edge(data["cloudflareAndGsc"]["edgeAnalytics"], charts_dir / "cf_edge_status.png"),
        "gsc": chart_gsc(data["cloudflareAndGsc"]["gsc"], charts_dir / "gsc_performance.png"),
        "npv": chart_npv_comparison(data["financials"], charts_dir / "npv_project_vs_equity.png"),
        "irr": chart_irr_mirr(data["financials"], charts_dir / "irr_mirr_hurdle.png"),
        "cumCf": chart_cumulative_cashflow(data["financials"], charts_dir / "cumulative_cashflow.png"),
        "heatmap": chart_sensitivity_heatmap(data["financials"], charts_dir / "sensitivity_heatmap.png"),
    }
