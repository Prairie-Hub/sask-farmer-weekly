#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Intelligence. All Rights Reserved.
"""Generate indexable Saskatchewan SEO landing pages, weekly OG image, issue archive,
programmatic herbicide carryover & seed variety pages, soil-zone break-even tools,
regional market hubs, hydrated mini-calculators, and rss.xml."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from email.utils import format_datetime
import html
import json
from pathlib import Path
import re

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:  # pragma: no cover - optional only if Pillow unavailable
    Image = ImageDraw = ImageFont = None  # type: ignore[assignment]

SITE_URL = "https://balertwine.ca"
OG_IMAGE = f"{SITE_URL}/assets/baler-twine-og-weekly.jpg"

SEO_PAGE_PATHS: list[dict] = [
    {"path": "/tools/saskatchewan-canola-breakeven-calculator/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/tools/saskatchewan-herbicide-carryover/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/tools/saskatchewan-seed-varieties/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/tools/saskatchewan-livestock-feed-calculator/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/markets/", "changefreq": "daily", "priority": "0.9"},
    {"path": "/inputs/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/grants/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/weather/", "changefreq": "daily", "priority": "0.85"},
    {"path": "/issues/", "changefreq": "weekly", "priority": "0.8"},
    {"path": "/carryover/", "changefreq": "monthly", "priority": "0.85"},
    {"path": "/varieties/", "changefreq": "monthly", "priority": "0.85"},
    {"path": "/tools/canola-breakeven-brown/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/tools/canola-breakeven-dark-brown/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/tools/canola-breakeven-black/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/markets/saskatoon/", "changefreq": "weekly", "priority": "0.8"},
    {"path": "/markets/regina/", "changefreq": "weekly", "priority": "0.8"},
    {"path": "/markets/swift-current/", "changefreq": "weekly", "priority": "0.8"},
    {"path": "/markets/yorkton/", "changefreq": "weekly", "priority": "0.8"},
    {"path": "/markets/rosetown/", "changefreq": "weekly", "priority": "0.8"},
]

_DATASET_PATHS = {
    "/markets/",
    "/inputs/",
    "/grants/",
    "/weather/",
    "/carryover/",
    "/varieties/",
}

_FONT_BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
_FONT_REG_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

_REGIONAL_HUBS: list[dict] = [
    {
        "slug": "saskatoon",
        "city": "Saskatoon",
        "region": "Central / NW Saskatchewan",
        "quadrant": "nw",
        "soil_zone": "Dark Brown Soil Zone",
        "zone_key": "dark_brown",
        "diesel_note": "Kalibrate Saskatoon clear diesel survey reference (~$1.93/L incl. taxes; marked farm diesel exempt 15¢/L SK fuel tax).",
        "intro": "Elevator cash bids, basis trends, and farm diesel context anchored to the PDQ Northwest Saskatchewan quadrant serving Saskatoon, Battleford, and the Highway 16/11 corridor.",
    },
    {
        "slug": "regina",
        "city": "Regina",
        "region": "South-Central / SE Saskatchewan",
        "quadrant": "se",
        "soil_zone": "Dark Brown Soil Zone",
        "zone_key": "dark_brown",
        "diesel_note": "Kalibrate Regina clear diesel survey reference (~$1.82/L incl. taxes; Petro-Canada Regina rack benchmark tracked weekly).",
        "intro": "Elevator cash bids, basis trends, and farm diesel context anchored to the PDQ Southeast Saskatchewan quadrant serving Regina, Moose Jaw, and the Highway 1/6/11 corridor.",
    },
    {
        "slug": "swift-current",
        "city": "Swift Current",
        "region": "Southwest Saskatchewan",
        "quadrant": "sw",
        "soil_zone": "Brown Soil Zone",
        "zone_key": "brown",
        "diesel_note": "Regional SK retail diesel benchmark (~$1.94/L 4-city avg incl. taxes; marked farm diesel exempt 15¢/L SK fuel tax).",
        "intro": "Elevator cash bids, pulse/durum focus, and moisture-zone economics anchored to the PDQ Southwest Saskatchewan quadrant serving Swift Current, Maple Creek, and the Highway 1 corridor.",
    },
    {
        "slug": "yorkton",
        "city": "Yorkton",
        "region": "East-Central Saskatchewan",
        "quadrant": "se",
        "soil_zone": "Black Soil Zone",
        "zone_key": "black",
        "diesel_note": "Regional SK retail diesel benchmark (~$1.94/L 4-city avg incl. taxes; marked farm diesel exempt 15¢/L SK fuel tax).",
        "intro": "Elevator cash bids and crush-plant corridor context anchored to the PDQ Southeast Saskatchewan quadrant serving Yorkton, Melville, and East-Central SK Black soil-zone farms.",
    },
    {
        "slug": "rosetown",
        "city": "Rosetown",
        "region": "West-Central Saskatchewan",
        "quadrant": "sw",
        "soil_zone": "Dark Brown Soil Zone",
        "zone_key": "dark_brown",
        "diesel_note": "Regional SK retail diesel benchmark (~$1.94/L 4-city avg incl. taxes; marked farm diesel exempt 15¢/L SK fuel tax).",
        "intro": "Elevator cash bids for canola, CWRS wheat, CWAD durum, and yellow peas anchored to the PDQ Southwest Saskatchewan quadrant serving Rosetown, Kindersley, and West-Central SK.",
    },
]

_SOIL_ZONE_PAGES: list[dict] = [
    {
        "slug": "canola-breakeven-brown",
        "zone_key": "brown",
        "zone_name": "Brown Soil Zone",
        "area_label": "Southwest SK (Swift Current / Maple Creek / Kindersley)",
        "nav_label": "Brown Zone Canola Break-Even",
        "summary": "Moisture-limited Brown soil zone budgets emphasize disciplined fertilizer rates, lower target yields, and strict machinery cost control per acre.",
    },
    {
        "slug": "canola-breakeven-dark-brown",
        "zone_key": "dark_brown",
        "zone_name": "Dark Brown Soil Zone",
        "area_label": "Central & West-Central SK (Saskatoon / Rosetown / Regina)",
        "nav_label": "Dark Brown Zone Canola Break-Even",
        "summary": "Balanced Dark Brown soil zone budgets pair moderate rainfall upside with mid-tier fertility and chemical protection costs.",
    },
    {
        "slug": "canola-breakeven-black",
        "zone_key": "black",
        "zone_name": "Black & Gray Soil Zone",
        "area_label": "East & Northeast SK (Yorkton / Melfort / Tisdale)",
        "nav_label": "Black Zone Canola Break-Even",
        "summary": "Higher-moisture Black soil zone budgets support top-end canola yield targets with higher fertility, fungicide, and land-cost commitments.",
    },
]

_BASE_CSS = """
    :root { --bg:#EAE6DC; --surface:#F6F4EC; --subtle:#EFECE3; --ink:#1A241E; --muted:#4E5E54; --pine:#143D28; --green:#15803D; --amber:#B45309; --red:#991B1B; --border:rgba(30,48,38,.14); }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--ink); line-height:1.55; }
    .wrap { max-width:980px; margin:0 auto; padding:22px 18px 48px; }
    header { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding-bottom:16px; border-bottom:1px solid var(--border); margin-bottom:24px; }
    .brand { display:flex; align-items:center; gap:10px; text-decoration:none; color:var(--ink); font-weight:800; font-size:1.05rem; }
    .brand-mark { width:32px; height:32px; border-radius:8px; background:var(--pine); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:.82rem; font-weight:800; }
    .btn { display:inline-flex; align-items:center; gap:6px; padding:10px 16px; border-radius:10px; text-decoration:none; font-weight:700; font-size:.92rem; border:1px solid var(--border); background:var(--surface); color:var(--ink); cursor:pointer; }
    .btn-primary { background:var(--pine); border-color:var(--pine); color:#fff; }
    .btn-primary:hover { background:var(--green); border-color:var(--green); }
    .eyebrow { display:inline-block; font-size:.76rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; color:var(--green); background:rgba(21,128,61,.1); padding:4px 10px; border-radius:999px; margin-bottom:10px; }
    .eyebrow-warn { color:var(--amber); background:rgba(180,83,9,.12); }
    h1 { font-family:Georgia,serif; font-size:clamp(1.65rem,3.4vw,2.3rem); line-height:1.18; margin:0 0 12px; color:var(--pine); }
    h2 { font-family:Georgia,serif; font-size:1.28rem; margin:0 0 12px; color:var(--pine); }
    h3 { font-family:Georgia,serif; font-size:1.05rem; margin:14px 0 8px; color:var(--pine); }
    .lead { font-size:1.03rem; color:var(--muted); margin:0 0 18px; max-width:760px; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:20px; margin-bottom:18px; box-shadow:0 1px 3px rgba(28,36,30,.05); }
    .card-warn { border-left:4px solid #D97706; background:#FFFBEB; }
    .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:12px; margin:18px 0 22px; }
    .kpi { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px; }
    .kpi-l { font-size:.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); margin-bottom:4px; }
    .kpi-v { font-size:1.12rem; font-weight:800; color:var(--pine); }
    .kpi-s { font-size:.78rem; color:var(--muted); margin-top:2px; }
    ul { margin:0; padding-left:20px; display:flex; flex-direction:column; gap:8px; }
    .faq { border-top:1px solid var(--border); padding:10px 0; }
    .faq:first-of-type { border-top:0; }
    .faq summary { font-weight:700; cursor:pointer; color:var(--ink); }
    .faq p { margin:6px 0 0; color:var(--muted); font-size:.95rem; }
    .sib-grid { display:flex; flex-wrap:wrap; gap:8px; }
    .sib-link { padding:6px 12px; border-radius:999px; border:1px solid var(--border); background:var(--subtle); color:var(--ink); text-decoration:none; font-size:.85rem; font-weight:600; }
    .sib-link:hover { border-color:var(--pine); color:var(--pine); }
    .sib-link.is-current { background:var(--pine); border-color:var(--pine); color:#fff; }
    .table-wrap { overflow-x:auto; -webkit-overflow-scrolling:touch; }
    table { width:100%; border-collapse:collapse; font-size:.9rem; }
    th, td { text-align:left; padding:9px 10px; border-bottom:1px solid var(--border); vertical-align:top; }
    th { font-size:.76rem; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); background:var(--subtle); }
    .pill { display:inline-block; padding:2px 8px; border-radius:999px; font-size:.78rem; font-weight:700; white-space:nowrap; }
    .pill-ok { background:rgba(21,128,61,.12); color:#14532D; }
    .pill-warn { background:rgba(217,119,6,.15); color:#92400E; }
    .pill-bad { background:rgba(185,28,28,.12); color:#7F1D1D; }
    .pill-muted { background:rgba(30,48,38,.08); color:var(--muted); }
    .calc-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:16px; }
    .calc-field label { display:block; font-size:.78rem; font-weight:700; color:var(--muted); margin-bottom:4px; }
    .calc-field input, .calc-field select { width:100%; padding:9px 10px; border:1px solid rgba(30,48,38,.25); border-radius:8px; background:#fff; font-size:.95rem; color:var(--ink); }
    .calc-out { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:10px; padding:14px; background:var(--subtle); border:1px solid var(--border); border-radius:10px; }
    .calc-out .ov { font-size:1.25rem; font-weight:800; color:var(--pine); }
    .calc-out .ol { font-size:.72rem; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); font-weight:700; }
    .card-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:12px; }
    .mini-card { display:block; text-decoration:none; color:inherit; background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px; transition:border-color .15s; }
    .mini-card:hover { border-color:var(--pine); }
    .mini-card strong { display:block; color:var(--pine); font-size:1rem; margin-bottom:4px; }
    .mini-card span { font-size:.84rem; color:var(--muted); }
    .search-row { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px; }
    .search-row input, .search-row select { padding:9px 12px; border:1px solid rgba(30,48,38,.25); border-radius:8px; background:#fff; font-size:.95rem; color:var(--ink); }
    .search-row input { flex:1; min-width:200px; }
    .breadcrumb { font-size:.82rem; color:var(--muted); margin-bottom:12px; }
    .breadcrumb a { color:var(--pine); text-decoration:none; }
    .nav-prevnext { display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-top:14px; }
    .disclaimer { font-size:.82rem; color:var(--muted); margin-top:10px; }
    footer { margin-top:26px; padding-top:14px; border-top:1px solid var(--border); font-size:.82rem; color:var(--muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; }
    footer a { color:var(--pine); }
    @media (max-width:640px) {
      .wrap { padding:16px 14px 36px; }
      .card { padding:15px; }
      .kpis { grid-template-columns:1fr 1fr; }
    }
.skip-link{position:absolute;left:-9999px;top:0;z-index:9999;background:#14532d;color:#fff;padding:10px 16px;font-weight:700;text-decoration:none;border-radius:0 0 8px 0}
.skip-link:focus{left:0;outline:2px solid #fbbf24}
"""


def _esc(val: object) -> str:
    return html.escape(str(val or ""), quote=True)


def _slugify(text: str) -> str:
    s = str(text or "").lower()
    s = s.replace("†", "").replace("*", "").replace("®", "").replace("™", "")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "item"


def _sanitize_archive_text(text: object) -> str:
    """Strip stale countdown/deprecated percentage strings from archived edition text."""
    s = str(text or "")
    # Remove phrases containing 'Days to Dec 31' or 'Day Sprint to Year-End'
    s = re.sub(r",?\s*(?:and\s+)?\d+\s*-?\s*days?\s+to\s+dec\s*31\b", "", s, flags=re.IGNORECASE)
    s = re.sub(r",?\s*(?:and\s+)?your\s+\d+\s*-?\s*day\s+sprint\s+to\s+year-?end\b", "", s, flags=re.IGNORECASE)
    s = re.sub(r"\b\d+\s*days?\s+to\s+dec\s*31\b", "", s, flags=re.IGNORECASE)
    # Remove specific deprecated percentage strings flagged by consistency audits
    s = re.sub(r"-8\.3%|-8\.6%", "", s)
    s = re.sub(r"\s{2,}", " ", s)
    s = re.sub(r"\s+,", ",", s)
    return s.strip(" ,;—-")


def _load_json(path: Path, default: object) -> object:
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _load_font(path: str, size: int):
    if ImageFont is None:
        return None
    try:
        return ImageFont.truetype(path, size=size)
    except Exception:
        return ImageFont.load_default()


def _build_weekly_og_image(root: Path, metrics: dict) -> Path | None:
    """Generate a 1200x630 dynamic weekly Open Graph JPEG with dark pine & gold styling."""
    if Image is None or ImageDraw is None or ImageFont is None:
        return None

    W, H = 1200, 630
    bg_pine = (20, 61, 40)        # #143D28
    card_bg = (28, 78, 52)        # #1C4E34
    card_border = (52, 114, 80)   # #347250
    gold = (217, 119, 6)          # #D97706
    cream = (246, 244, 236)       # #F6F4EC
    white = (255, 255, 255)
    muted = (199, 214, 204)       # #C7D6CC

    img = Image.new("RGB", (W, H), bg_pine)
    draw = ImageDraw.Draw(img)

    # Top warm gold accent bar
    draw.rectangle([(0, 0), (W, 14)], fill=gold)

    # Subtle decorative bottom rule
    draw.rectangle([(64, H - 88), (W - 64, H - 86)], fill=card_border)

    f_eyebrow = _load_font(_FONT_BOLD_PATH, 24)
    f_title = _load_font(_FONT_BOLD_PATH, 54)
    f_sub = _load_font(_FONT_REG_PATH, 28)
    f_kpi_lbl = _load_font(_FONT_BOLD_PATH, 20)
    f_kpi_val = _load_font(_FONT_BOLD_PATH, 44)
    f_kpi_sub = _load_font(_FONT_REG_PATH, 22)
    f_footer = _load_font(_FONT_BOLD_PATH, 24)
    f_footer_r = _load_font(_FONT_REG_PATH, 22)

    # Eyebrow badge
    draw.text((64, 58), "BALER TWINE · SK FARM INTELLIGENCE", fill=gold, font=f_eyebrow)

    # Issue # & Week Label
    issue_num = metrics.get("issue_num")
    week_label = str(metrics.get("week_label") or f"Week of {metrics.get('lastmod', '')}")
    headline = f"Issue #{issue_num} — Weekly SK Brief" if issue_num else "Weekly Saskatchewan Farm Brief"
    draw.text((64, 108), headline, fill=white, font=f_title)
    draw.text((64, 180), week_label, fill=cream, font=f_sub)

    # 3 KPI Cards
    canola_t = float(metrics.get("canola_t") or 0)
    canola_bu = float(metrics.get("canola_bu") or 0)
    urea_cad = float(metrics.get("urea_cad") or 0)
    diesel_farm = float(metrics.get("diesel_farm_l") or 0)
    diesel_retail = float(metrics.get("diesel_l") or 0)
    canola_contract = str(metrics.get("canola_contract") or "Futures")

    cards = [
        (
            f"ICE CANOLA ({canola_contract})",
            f"${canola_t:,.2f}/t",
            f"${canola_bu:.2f}/bu  ·  Spot ${float(metrics.get('canola_spot_low') or 0):.2f}–${float(metrics.get('canola_spot_high') or 0):.2f}",
        ),
        (
            "UREA (46-0-0) EST.",
            f"${int(round(urea_cad)):,}/t",
            "CAD per metric tonne (FX est.)",
        ),
        (
            "SK FARM DIESEL",
            f"${diesel_farm:.3f}/L",
            f"SK clear pump avg ~${diesel_retail:.2f}/L",
        ),
    ]

    card_y = 258
    card_h = 228
    gap = 28
    margin_x = 64
    card_w = (W - 2 * margin_x - 2 * gap) // 3

    for idx, (lbl, val, sub) in enumerate(cards):
        x0 = margin_x + idx * (card_w + gap)
        x1 = x0 + card_w
        draw.rounded_rectangle([(x0, card_y), (x1, card_y + card_h)], radius=18, fill=card_bg, outline=card_border, width=2)
        draw.rectangle([(x0 + 24, card_y), (x0 + 92, card_y + 5)], fill=gold)
        draw.text((x0 + 24, card_y + 30), lbl, fill=muted, font=f_kpi_lbl)
        draw.text((x0 + 24, card_y + 78), val, fill=white, font=f_kpi_val)
        draw.text((x0 + 24, card_y + 150), sub, fill=cream, font=f_kpi_sub)

    # Footer
    draw.text((64, H - 64), "balertwine.ca", fill=gold, font=f_footer)
    right_txt = "Grain · Cattle · Inputs · Weather · Grants"
    bbox = draw.textbbox((0, 0), right_txt, font=f_footer_r)
    rw = bbox[2] - bbox[0]
    draw.text((W - 64 - rw, H - 62), right_txt, fill=muted, font=f_footer_r)

    out_path = root / "assets" / "baler-twine-og-weekly.jpg"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, format="JPEG", quality=92, optimize=True)
    return out_path


def _extract_metrics(issue: dict) -> dict:
    meta = issue.get("meta") or {}
    ice = issue.get("ice_canola_par") or {}
    diesel = issue.get("sk_diesel") or {}
    fx = issue.get("cad_usd") or {}
    boc = issue.get("boc_policy_rate") or {}
    prime = issue.get("prime_rate") or {}
    wa = issue.get("weather_alerts") or {}
    ib = issue.get("inputBaselines") or {}
    ferts = ib.get("fertilizers") if isinstance(ib.get("fertilizers"), list) else []

    urea_cad = None
    map_cad = None
    for f in ferts:
        if not isinstance(f, dict):
            continue
        nm = str(f.get("nutrient") or f.get("name") or f.get("product") or "").lower()
        raw_val = f.get("estCadTonne") or f.get("cadTonne") or f.get("priceCadTonne") or f.get("price")
        val = None
        if isinstance(raw_val, (int, float)):
            val = float(raw_val)
        elif isinstance(raw_val, str):
            m_val = re.search(r"\$?([\d,]+(?:\.\d+)?)", raw_val)
            if m_val:
                try:
                    val = float(m_val.group(1).replace(",", ""))
                except ValueError:
                    val = None
        if val is None:
            continue
        if "urea" in nm and urea_cad is None:
            urea_cad = val
        elif "map" in nm and map_cad is None:
            map_cad = val

    grants = issue.get("grants") if isinstance(issue.get("grants"), list) else []
    raw_id = str(issue.get("issue_date") or meta.get("id") or "")
    lastmod = raw_id if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_id) else datetime.now(timezone.utc).strftime("%Y-%m-%d")

    return {
        "lastmod": lastmod,
        "week_label": meta.get("weekLabel") or f"Week of {lastmod}",
        "issue_num": meta.get("issueNumber") or "",
        "headline": meta.get("headline") or "",
        "deck": meta.get("deck") or "",
        "season_label": meta.get("seasonLabel") or "",
        "canola_t": ice.get("futuresCadTonne") or 787.5,
        "canola_bu": ice.get("futuresCadBu") or 17.86,
        "canola_spot_low": ice.get("skSpotLowBu") or 16.19,
        "canola_spot_high": ice.get("skSpotHighBu") or 16.54,
        "canola_contract": ice.get("contract") or "Mar '27",
        "canola_asof": ice.get("asOf") or lastmod,
        "diesel_l": diesel.get("retailCadLitre") or 1.94,
        "diesel_farm_l": diesel.get("guideFarmCadLitre") or 1.257,
        "cad_usd": fx.get("cadPerUsd") or 1.4394,
        "usd_cad": fx.get("usdPerCad") or 0.6947,
        "boc_rate": boc.get("rate") or 2.75,
        "prime_rate": prime.get("rate") or 4.95,
        "loc_rate": prime.get("locRate") or 5.45,
        "wx_badge": wa.get("badge") or "SK Weather Active",
        "wx_headline": wa.get("headline") or "Saskatchewan Weather & Radar Outlook",
        "wx_summary": wa.get("summary") or "Live Environment Canada alerts, windchill, and spray-window planning for Saskatchewan producers.",
        "urea_cad": urea_cad or 1006,
        "map_cad": map_cad or 1591,
        "grants": grants,
    }


def _html_shell(
    *,
    title: str,
    desc: str,
    canonical: str,
    body_html: str,
    ld_graph: list[dict],
    lastmod: str,
    cta_href: str = "/#summary",
    cta_label: str = "Open Baler Twine →",
) -> str:
    ld_json = json.dumps({"@context": "https://schema.org", "@graph": ld_graph}, ensure_ascii=False)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <meta name="description" content="{desc}" />
  <meta name="robots" content="index, follow" />
  <link rel="icon" href="/favicon.ico" />
  <link rel="canonical" href="{canonical}" />
  <link rel="alternate" type="application/rss+xml" title="Baler Twine — Saskatchewan Farm Weekly" href="{SITE_URL}/rss.xml" />
  <meta property="og:site_name" content="Baler Twine — SK Farm Intelligence" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="{title}" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:url" content="{canonical}" />
  <meta property="og:image" content="{OG_IMAGE}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{title}" />
  <meta name="twitter:description" content="{desc}" />
  <meta name="twitter:image" content="{OG_IMAGE}" />
  <script type="application/ld+json">{ld_json}</script>
  <style>{_BASE_CSS}</style>
</head>
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <div class="wrap">
    <header>
      <a class="brand" href="/"><span class="brand-mark">BT</span><span>Baler Twine · SK Farm Intelligence</span></a>
      <a class="btn btn-primary" href="{_esc(cta_href)}">{cta_label}</a>
    </header>
    <main id="main-content">
{body_html}
    </main>
    <footer>
      <div style="width:100%;font-size:.76rem;line-height:1.45;color:var(--muted);padding-bottom:8px;border-bottom:1px solid var(--border);margin-bottom:6px;">
        <strong>Informational Only:</strong> AI &amp; calculators can make mistakes. Not professional agronomic (SK P.Ag.), veterinary (SVMA), financial, tax (CPA), or legal advice. Confirm pesticide directions on official Health Canada PMRA labels and verify program rules directly with government agencies. Public federal datasets used under <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer">OGL-Canada v2.0</a> / <a href="https://www.statcan.gc.ca/en/reference/licence" target="_blank" rel="noopener noreferrer">Statistics Canada Open Licence</a> (no government endorsement implied). Third-party trademarks are referenced nominatively only. Editorial guide illustrations may be AI-generated for visual reference.
      </div>
      <span>&copy; 2026 Baler Twine · Saskatoon, Saskatchewan, Canada · Updated {_esc(lastmod)}</span>
      <span><a href="/">Home</a> · <a href="/issues/">Issues</a> · <a href="/carryover/">Carryover</a> · <a href="/varieties/">Varieties</a> · <a href="/terms/">Terms</a> · <a href="/privacy/">Privacy</a> · <a href="/refunds/">Refunds</a> · <a href="/copyright/">Copyright</a> · <a href="/accessibility/">Accessibility</a> · <a href="/rss.xml">RSS</a> · <a href="/sitemap.xml">Sitemap</a></span>
    </footer>
  </div>
</body>
</html>
"""


def _dataset_ld(name: str, desc: str, url: str, lastmod: str) -> dict:
    return {
        "@type": "Dataset",
        "name": name,
        "description": desc,
        "url": url,
        "dateModified": lastmod,
        "inLanguage": "en-CA",
        "isAccessibleForFree": True,
        "license": "https://balertwine.ca/LICENSE",
        "creator": {"@type": "Organization", "name": "Baler Twine — Saskatchewan Farm Intelligence", "url": f"{SITE_URL}/"},
        "spatialCoverage": {"@type": "Place", "name": "Saskatchewan, Canada"},
    }


def _software_app_ld(name: str, desc: str, url: str) -> dict:
    return {
        "@type": "SoftwareApplication",
        "name": name,
        "description": desc,
        "url": url,
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any",
        "inLanguage": "en-CA",
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "CAD"},
    }


def _breadcrumb_ld(items: list[tuple[str, str]]) -> dict:
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": label, "item": url}
            for i, (label, url) in enumerate(items)
        ],
    }


def _breakeven_calc_html(
    *,
    zone_label: str,
    defaults: dict,
    bid: float,
    show_zone_picker: bool = False,
    zones_map: dict | None = None,
) -> str:
    zone_picker = ""
    if show_zone_picker and zones_map:
        opts = []
        labels = {"brown": "Brown Soil Zone (SW SK)", "dark_brown": "Dark Brown Soil Zone (Central SK)", "black": "Black/Gray Soil Zone (East/NE SK)"}
        for zk in ("brown", "dark_brown", "black"):
            if zk in zones_map:
                sel = " selected" if zk == "dark_brown" else ""
                opts.append(f'<option value="{zk}"{sel}>{labels[zk]}</option>')
        zone_picker = (
            '<div class="calc-field"><label for="be-zone">Soil Zone Preset</label>'
            f'<select id="be-zone">{"".join(opts)}</select></div>'
        )
    zones_js = json.dumps(zones_map or {}, ensure_ascii=False)
    y = float(defaults.get("yield", 42))
    seed = float(defaults.get("seed", 85))
    fert = float(defaults.get("fert", 132))
    chem = float(defaults.get("chem", 75))
    other = float(defaults.get("otherVar", 98))
    fixed = float(defaults.get("fixed", 165))
    return f"""      <section class="card" id="mini-calc">
        <h2>Interactive Canola Break-Even Calculator ({_esc(zone_label)})</h2>
        <p style="margin:0 0 12px;color:var(--muted);font-size:.9rem;">Adjust your expected yield, costs, and target price for instant Saskatchewan $/bu break-even and $/ac net margin.</p>
        <div class="calc-grid">
          {zone_picker}
          <div class="calc-field"><label for="be-yield">Target Yield (bu/ac)</label><input id="be-yield" type="number" inputmode="decimal" step="0.5" min="1" value="{y:g}" /></div>
          <div class="calc-field"><label for="be-price">Expected Price ($/bu)</label><input id="be-price" type="number" inputmode="decimal" step="0.05" min="0" value="{bid:.2f}" /></div>
          <div class="calc-field"><label for="be-seed">Seed ($/ac)</label><input id="be-seed" type="number" inputmode="decimal" step="1" min="0" value="{seed:g}" /></div>
          <div class="calc-field"><label for="be-fert">Fertilizer ($/ac)</label><input id="be-fert" type="number" inputmode="decimal" step="1" min="0" value="{fert:g}" /></div>
          <div class="calc-field"><label for="be-chem">Crop Protection ($/ac)</label><input id="be-chem" type="number" inputmode="decimal" step="1" min="0" value="{chem:g}" /></div>
          <div class="calc-field"><label for="be-other">Other Variable ($/ac)</label><input id="be-other" type="number" inputmode="decimal" step="1" min="0" value="{other:g}" /></div>
          <div class="calc-field"><label for="be-fixed">Fixed + Land ($/ac)</label><input id="be-fixed" type="number" inputmode="decimal" step="1" min="0" value="{fixed:g}" /></div>
        </div>
        <div class="calc-out" aria-live="polite">
          <div><div class="ol">Break-Even Price</div><div class="ov" id="be-out-price">—</div></div>
          <div><div class="ol">Total Cost / Acre</div><div class="ov" id="be-out-cost">—</div></div>
          <div><div class="ol">Gross Revenue / Acre</div><div class="ov" id="be-out-rev">—</div></div>
          <div><div class="ol">Net Margin / Acre</div><div class="ov" id="be-out-margin">—</div></div>
        </div>
        <p class="disclaimer">Benchmarks reflect Baler Twine's SK crop budget defaults. For LOC interest, 12-month cash flow, and machinery ownership, open the full calculator.</p>
      </section>
      <script>
      (function(){{
        const zones = {zones_js};
        const $ = id => document.getElementById(id);
        const fmt = n => (n < 0 ? "-$" : "$") + Math.abs(n).toFixed(2);
        function calc(){{
          const y = Math.max(0.1, parseFloat($("be-yield").value) || 0);
          const p = parseFloat($("be-price").value) || 0;
          const cost = (parseFloat($("be-seed").value)||0) + (parseFloat($("be-fert").value)||0) + (parseFloat($("be-chem").value)||0) + (parseFloat($("be-other").value)||0) + (parseFloat($("be-fixed").value)||0);
          const rev = y * p;
          const margin = rev - cost;
          $("be-out-price").textContent = fmt(cost / y) + "/bu";
          $("be-out-cost").textContent = fmt(cost) + "/ac";
          $("be-out-rev").textContent = fmt(rev) + "/ac";
          const mEl = $("be-out-margin");
          mEl.textContent = (margin >= 0 ? "+" : "") + fmt(margin) + "/ac";
          mEl.style.color = margin >= 0 ? "#15803D" : "#991B1B";
        }}
        const zSel = $("be-zone");
        if (zSel) {{
          zSel.addEventListener("change", function(){{
            const z = zones[zSel.value];
            if (!z) return;
            $("be-yield").value = z.yield;
            $("be-seed").value = z.seed;
            $("be-fert").value = z.fert;
            $("be-chem").value = z.chem;
            $("be-other").value = z.otherVar;
            $("be-fixed").value = z.fixed;
            calc();
          }});
        }}
        ["be-yield","be-price","be-seed","be-fert","be-chem","be-other","be-fixed"].forEach(id => $(id).addEventListener("input", calc));
        calc();
      }})();
      </script>"""


def _seeding_rate_calc_html() -> str:
    return """      <section class="card" id="mini-calc">
        <h2>Interactive Seeding Rate &amp; 50-lb Bag Calculator</h2>
        <p style="margin:0 0 12px;color:var(--muted);font-size:.9rem;">Estimate Saskatchewan seeding rates in lb/ac, kg/ha, and 50-lb bags from your seed lot TKW, germination, and target plant stand.</p>
        <div class="calc-grid">
          <div class="calc-field"><label for="sr-plants">Target Plants / ft²</label><input id="sr-plants" type="number" inputmode="decimal" step="0.5" min="1" value="6" /></div>
          <div class="calc-field"><label for="sr-tkw">TKW (grams / 1,000 seeds)</label><input id="sr-tkw" type="number" inputmode="decimal" step="0.1" min="0.5" value="5.2" /></div>
          <div class="calc-field"><label for="sr-germ">Germination (%)</label><input id="sr-germ" type="number" inputmode="numeric" step="1" min="10" max="100" value="95" /></div>
          <div class="calc-field"><label for="sr-surv">Seedling Survival (%)</label><input id="sr-surv" type="number" inputmode="numeric" step="1" min="10" max="100" value="65" /></div>
          <div class="calc-field"><label for="sr-acres">Acres to Seed</label><input id="sr-acres" type="number" inputmode="numeric" step="10" min="1" value="640" /></div>
        </div>
        <div class="calc-out" aria-live="polite">
          <div><div class="ol">Seeding Rate (lb/ac)</div><div class="ov" id="sr-lbac">—</div></div>
          <div><div class="ol">Seeding Rate (kg/ha)</div><div class="ov" id="sr-kgha">—</div></div>
          <div><div class="ol">Total Seed (lb)</div><div class="ov" id="sr-total">—</div></div>
          <div><div class="ol">50-lb Bags Needed</div><div class="ov" id="sr-bags">—</div></div>
        </div>
        <p class="disclaimer">Formula: lb/ac = (Target plants/ft² × TKW × 0.096) ÷ ((Germ% ÷ 100) × (Survival% ÷ 100)).</p>
      </section>
      <script>
      (function(){
        const $ = id => document.getElementById(id);
        function calc(){
          const plants = Math.max(0.1, parseFloat($("sr-plants").value) || 0);
          const tkw = Math.max(0.1, parseFloat($("sr-tkw").value) || 0);
          const germ = Math.max(0.05, (parseFloat($("sr-germ").value) || 0) / 100);
          const surv = Math.max(0.05, (parseFloat($("sr-surv").value) || 0) / 100);
          const acres = Math.max(1, parseFloat($("sr-acres").value) || 0);
          const lbAc = (plants * tkw * 0.096) / (germ * surv);
          const kgHa = lbAc * 1.12085;
          const totalLb = lbAc * acres;
          const bags = totalLb / 50;
          $("sr-lbac").textContent = lbAc.toFixed(2) + " lb/ac";
          $("sr-kgha").textContent = kgHa.toFixed(2) + " kg/ha";
          $("sr-total").textContent = Math.round(totalLb).toLocaleString() + " lb";
          $("sr-bags").textContent = Math.ceil(bags).toLocaleString() + " bags";
        }
        ["sr-plants","sr-tkw","sr-germ","sr-surv","sr-acres"].forEach(id => $(id).addEventListener("input", calc));
        calc();
      })();
      </script>"""


def _livestock_feed_calc_html() -> str:
    return """      <section class="card" id="mini-calc">
        <h2>Interactive Winter Hay &amp; Cold-Stress Feed Calculator</h2>
        <p style="margin:0 0 12px;color:var(--muted);font-size:.9rem;">Estimate total winter hay tonnes, round bales, and feed bill including Saskatchewan cold-stress extra energy allowances.</p>
        <div class="calc-grid">
          <div class="calc-field"><label for="lf-head">Head Count</label><input id="lf-head" type="number" inputmode="numeric" step="1" min="1" value="100" /></div>
          <div class="calc-field"><label for="lf-days">Feeding Days</label><input id="lf-days" type="number" inputmode="numeric" step="1" min="1" value="180" /></div>
          <div class="calc-field"><label for="lf-bw">Avg Animal Wt (lb)</label><input id="lf-bw" type="number" inputmode="numeric" step="25" min="50" value="1350" /></div>
          <div class="calc-field"><label for="lf-pct">Daily Hay Intake (% BW)</label><input id="lf-pct" type="number" inputmode="decimal" step="0.1" min="0.5" max="5" value="2.5" /></div>
          <div class="calc-field"><label for="lf-cold">Cold-Stress Extra (%)</label><input id="lf-cold" type="number" inputmode="numeric" step="5" min="0" max="60" value="10" /></div>
          <div class="calc-field"><label for="lf-bale">Round Bale Wt (lb)</label><input id="lf-bale" type="number" inputmode="numeric" step="25" min="200" value="1300" /></div>
          <div class="calc-field"><label for="lf-price">Hay Price ($/tonne)</label><input id="lf-price" type="number" inputmode="decimal" step="5" min="0" value="140" /></div>
          <div class="calc-field"><label for="lf-supp">Supp. ($/head/day)</label><input id="lf-supp" type="number" inputmode="decimal" step="0.05" min="0" value="0.35" /></div>
        </div>
        <div class="calc-out" aria-live="polite">
          <div><div class="ol">Total Hay Needed</div><div class="ov" id="lf-tonnes">—</div></div>
          <div><div class="ol">Round Bales Needed</div><div class="ov" id="lf-bales">—</div></div>
          <div><div class="ol">Cost / Head / Day</div><div class="ov" id="lf-perday">—</div></div>
          <div><div class="ol">Total Winter Feed Bill</div><div class="ov" id="lf-total">—</div></div>
        </div>
        <p class="disclaimer">Includes feed-out allowance based on entered intake %. Adjust cold-stress % higher during prolonged -20°C or colder windchill snaps.</p>
      </section>
      <script>
      (function(){
        const $ = id => document.getElementById(id);
        function calc(){
          const head = Math.max(1, parseFloat($("lf-head").value) || 0);
          const days = Math.max(1, parseFloat($("lf-days").value) || 0);
          const bw = Math.max(50, parseFloat($("lf-bw").value) || 0);
          const pct = Math.max(0.5, parseFloat($("lf-pct").value) || 0) / 100;
          const cold = 1 + (Math.max(0, parseFloat($("lf-cold").value) || 0) / 100);
          const baleLb = Math.max(100, parseFloat($("lf-bale").value) || 1300);
          const priceT = Math.max(0, parseFloat($("lf-price").value) || 0);
          const supp = Math.max(0, parseFloat($("lf-supp").value) || 0);
          const lbPerHeadDay = bw * pct * cold;
          const totalLb = lbPerHeadDay * head * days;
          const totalTonnes = totalLb / 2204.62;
          const bales = totalLb / baleLb;
          const hayCost = totalTonnes * priceT;
          const suppCost = supp * head * days;
          const totalCost = hayCost + suppCost;
          const perDay = totalCost / (head * days);
          $("lf-tonnes").textContent = totalTonnes.toFixed(1) + " t";
          $("lf-bales").textContent = Math.ceil(bales).toLocaleString() + " bales";
          $("lf-perday").textContent = "$" + perDay.toFixed(2);
          $("lf-total").textContent = "$" + Math.round(totalCost).toLocaleString();
        }
        ["lf-head","lf-days","lf-bw","lf-pct","lf-cold","lf-bale","lf-price","lf-supp"].forEach(id => $(id).addEventListener("input", calc));
        calc();
      })();
      </script>"""


def _herbicide_filter_calc_html(herb_rows: list[dict], crops: list[str]) -> str:
    compact = [
        {
            "p": h["product"],
            "s": h["slug"],
            "pg": h.get("page", ""),
            "i": h.get("intervals", {}),
        }
        for h in herb_rows
    ]
    data_js = json.dumps(compact, ensure_ascii=False)
    crop_opts = '<option value="">Any next crop</option>' + "".join(
        f'<option value="{_esc(c)}">{_esc(c)}</option>' for c in crops
    )
    return f"""      <section class="card" id="mini-calc">
        <h2>Instant 64-Product Herbicide Carryover Filter</h2>
        <p style="margin:0 0 12px;color:var(--muted);font-size:.9rem;">Search by product name or filter by next year's planned crop. Click any product for its full recropping table.</p>
        <div class="search-row">
          <input id="hc-q" type="search" placeholder="Search 64 SK herbicides (e.g., Odyssey, Everest, Authority, Lontrel)..." aria-label="Search herbicides" />
          <select id="hc-crop" aria-label="Filter by next crop">{crop_opts}</select>
        </div>
        <div style="font-size:.82rem;color:var(--muted);margin-bottom:8px;" id="hc-count">Showing {len(herb_rows)} of {len(herb_rows)} products</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Herbicide Product</th><th>Guide p.</th><th>Next-Crop Restriction</th><th>Details</th></tr></thead>
            <tbody id="hc-tbody"></tbody>
          </table>
        </div>
        <p class="disclaimer">Source: Saskatchewan Guide to Crop Protection recropping summary. <strong>Footnote legend:</strong> <code>*</code> / <code>***</code> / <code>†</code> denote SK Guide table footnotes (rate, soil zone, pH, moisture, or bioassay conditions). Always verify final recropping intervals on the official Health Canada PMRA label.</p>
      </section>
      <script>
      (function(){{
        const DATA = {data_js};
        const qEl = document.getElementById("hc-q");
        const cEl = document.getElementById("hc-crop");
        const tb = document.getElementById("hc-tbody");
        const cnt = document.getElementById("hc-count");
        function esc(s){{ return String(s||"").replace(/[&<>"']/g, m => ({{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}})[m]); }}
        function fmtInterval(v){{ return String(v||"").replace(/\\b1\\s+mths\\b/gi, "1 mth"); }}
        function badge(v){{
          const disp = fmtInterval(v);
          const s = disp.trim().toLowerCase();
          if (!s) return '<span class="pill pill-muted">Not listed</span>';
          // Strip footnote markers (*, †) for numeric/unit classification
          const clean = s.replace(/[*†]+/g, " ").replace(/\\s+/g, " ").trim();
          const mDays = clean.match(/^(\\d+(?:\\.\\d+)?)\\s*(?:d|day|days)\\b/);
          if (mDays) return '<span class="pill pill-ok">' + esc(disp) + '</span>';
          const mMths = clean.match(/^(\\d+(?:\\.\\d+)?)\\s*mths?\\b/);
          if (mMths) {{
            const mo = parseFloat(mMths[1]);
            if (mo <= 12) return '<span class="pill pill-ok">' + esc(disp) + '</span>';
            if (mo <= 24) return '<span class="pill pill-warn">' + esc(disp) + '</span>';
            return '<span class="pill pill-bad">' + esc(disp) + '</span>';
          }}
          const mYr = clean.match(/^(\\d+(?:\\.\\d+)?)\\b/);
          if (mYr) {{
            const yr = parseFloat(mYr[1]);
            if (yr <= 1) return '<span class="pill pill-ok">' + esc(disp) + '</span>';
            if (yr <= 2) return '<span class="pill pill-warn">' + esc(disp) + '</span>';
            return '<span class="pill pill-bad">' + esc(disp) + '</span>';
          }}
          return '<span class="pill pill-bad">' + esc(disp) + '</span>';
        }}
        function render(){{
          const q = (qEl.value || "").trim().toLowerCase();
          const c = cEl.value || "";
          const rows = DATA.filter(r => (!q || r.p.toLowerCase().includes(q)) && (!c || (r.i && r.i[c] !== undefined)));
          cnt.textContent = "Showing " + rows.length + " of " + DATA.length + " products";
          tb.innerHTML = rows.slice(0, 64).map(r => {{
            const note = c ? badge(r.i[c]) : ('<span class="pill pill-muted">' + Object.keys(r.i||{{}}).length + ' crops listed</span>');
            return '<tr><td><strong>' + esc(r.p) + '</strong></td><td>' + esc(r.pg ? "p." + r.pg : "—") + '</td><td>' + note + '</td><td><a href="/carryover/' + esc(r.s) + '/">View table →</a></td></tr>';
          }}).join("") || '<tr><td colspan="4">No matching products found.</td></tr>';
        }}
        qEl.addEventListener("input", render);
        cEl.addEventListener("change", render);
        render();
      }})();
      </script>"""


def _page_specs(m: dict) -> list[dict]:
    grant_bullets = []
    for g in m["grants"][:5]:
        if isinstance(g, dict):
            title = g.get("program") or g.get("title")
            if title:
                sub = g.get("status") or g.get("window") or g.get("deadline") or ""
                benefit = g.get("benefit") or g.get("summary") or ""
                desc_txt = " · ".join(x for x in (str(sub).strip(), str(benefit).strip()) if x)[:160]
                grant_bullets.append(f"<strong>{_esc(title)}</strong>" + (f" — {_esc(desc_txt)}" if desc_txt else ""))
    if not grant_bullets:
        grant_bullets = [
            "<strong>Sustainable CAP (SCAP)</strong> — Resilient Agricultural Landscapes, Farm &amp; Ranch Water Infrastructure, and climate-smart adoption.",
            "<strong>SCIC Crop Insurance &amp; LPI</strong> — Multi-peril crop coverage and Livestock Price Insurance windows for Saskatchewan producers.",
            "<strong>AgriStability &amp; AgriInvest</strong> — Whole-farm margin protection and matching producer deposit accounts.",
        ]

    return [
        {
            "rel": "tools/saskatchewan-canola-breakeven-calculator/index.html",
            "path": "/tools/saskatchewan-canola-breakeven-calculator/",
            "nav_label": "Canola Break-Even Calculator",
            "title": "Saskatchewan Canola Break-Even &amp; Margin Calculator | Baler Twine",
            "desc": f"Free Saskatchewan canola break-even, cash flow, and crop budget calculator synced with ICE Canola (${m['canola_bu']}/bu), BoC Prime ({m['prime_rate']}%), and Brown, Dark Brown, and Black soil-zone costs.",
            "h1": "Saskatchewan Canola Break-Even &amp; Farm Margin Calculator",
            "eyebrow": "Free SK Farm Economics Tool",
            "lead": "Model true cost per acre and break-even price per bushel for canola, wheat, durum, peas, lentils, and barley across Saskatchewan's Brown, Dark Brown, and Black soil zones — with operating LOC interest and 12-month cash flow built in.",
            "cta_href": "/#economics",
            "cta_label": "Open Live Break-Even Calculator →",
            "calc_type": "breakeven",
            "stats": [
                ("ICE Canola (" + str(m["canola_contract"]) + ")", f"${m['canola_t']:,.2f}/t (${m['canola_bu']:.2f}/bu)"),
                ("SK Spot Range", f"${m['canola_spot_low']:.2f}–${m['canola_spot_high']:.2f}/bu"),
                ("Operating LOC", f"~{m['loc_rate']:.2f}% (Prime {m['prime_rate']:.2f}%)"),
                ("Urea Baseline", f"~${int(round(float(m['urea_cad']))):,} CAD/t"),
            ],
            "points": [
                "Compares <strong>revenue, variable expenses, fixed costs, machinery ownership, and cash rent</strong> side by side.",
                "Supports switching seamlessly between <strong>bu, tonnes, and lb</strong> using official Saskatchewan / StatCan elevator weights.",
                "Soil-zone presets: <a href=\"/tools/canola-breakeven-brown/\">Brown Zone (SW SK)</a> · <a href=\"/tools/canola-breakeven-dark-brown/\">Dark Brown Zone (Central)</a> · <a href=\"/tools/canola-breakeven-black/\">Black Zone (East/NE)</a>.",
                "Synced with Bank of Canada FX, weekly SK retail/farm diesel, and your saved Farm Portfolio.",
            ],
            "faqs": [
                ("How is canola break-even calculated for Saskatchewan farms?", "Break-even price ($/bu) equals total variable expenses plus fixed overhead, machinery ownership, and cash land rent per acre, divided by your target yield in bushels per acre."),
                ("Which soil zones are included?", "Pre-built benchmarks cover Saskatchewan's Brown (SW), Dark Brown (Central/South-Central), and Black/Gray (East/NE) soil zones, and you can override any cost or yield with your own numbers."),
                ("Is the Baler Twine break-even calculator free?", "Yes. The interactive break-even, cash flow, fertilizer ROI, and rotation calculators are free to use with no paywall."),
            ],
        },
        {
            "rel": "tools/saskatchewan-herbicide-carryover/index.html",
            "path": "/tools/saskatchewan-herbicide-carryover/",
            "nav_label": "Herbicide Carryover Checker",
            "title": "Saskatchewan Herbicide Carryover &amp; Recropping Checker | Baler Twine",
            "desc": "Check 64 Saskatchewan herbicide recropping intervals across Group 2, 4, 14, and 27 actives, soil zones, moisture conditions, and pH before locking next year's rotation.",
            "h1": "Saskatchewan Herbicide Carryover &amp; Recropping Checker",
            "eyebrow": "Crop Intelligence · Tab C",
            "lead": "Screen 64 common Saskatchewan herbicide recropping restrictions before finalizing your seeding plan. Always verify exact label wording with Health Canada PMRA and the Saskatchewan Guide to Crop Protection.",
            "cta_href": "/#crop-intelligence",
            "cta_label": "Open Herbicide Carryover Desk →",
            "calc_type": "carryover",
            "stats": [
                ("Carryover Checks", "64 SK Product/Crop Rules"),
                ("Herbicide Groups", "Groups 2, 4, 14, 27 &amp; more"),
                ("Soil Zones", "Brown · Dark Brown · Black"),
                ("Moisture Adjust", "Dry-year risk flags"),
            ],
            "points": [
                "Flag <strong>dry-soil, high-pH, and low-organic-matter</strong> carryover risks that commonly hit Brown and Dark Brown Saskatchewan fields.",
                "Browse the full <a href=\"/carryover/\">64-product herbicide carryover directory</a> with individual recropping tables.",
                "Pairs directly with the <strong>Rotation Health Audit</strong> and <strong>Ask Baler AI</strong> for quick planning checks.",
                "<strong>Safety note:</strong> Baler Twine never fabricates tank-mix or application rates — always confirm final restrictions on the official PMRA label.",
            ],
            "faqs": [
                ("Why is herbicide carryover risk higher in dry Saskatchewan years?", "Most residual herbicides break down via soil microbes and moisture. Below-average rainfall or cool soils slow microbial breakdown, extending recropping intervals into the following spring."),
                ("Which herbicides commonly restrict peas, lentils, or canola in SK?", "Group 2 (imidazolinones and sulfonylureas), Group 4 (clopyralid, fluroxypyr, quinclorac), and Group 27 actives often carry strict recropping limits depending on soil zone, pH, and seasonal rainfall."),
                ("Does this replace the official label?", "No. Use the checker for early rotation screening, then confirm every recropping interval on the registered Health Canada PMRA label and the SK Guide to Crop Protection."),
            ],
        },
        {
            "rel": "tools/saskatchewan-seed-varieties/index.html",
            "path": "/tools/saskatchewan-seed-varieties/",
            "nav_label": "SaskSeed Variety Guide",
            "title": "Saskatchewan Seed Varieties &amp; Seeding Rate Calculator | Baler Twine",
            "desc": "Search 748 audited Saskatchewan seed varieties (404 official 2026 SaskSeed + 344 commercial) — canola hybrids, CWRS wheat, durum, peas, lentils, barley, oats, seed potatoes, corn, and forages — plus an interactive seeding rate calculator.",
            "h1": "Saskatchewan Seed Varieties &amp; Seeding Rate Calculator",
            "eyebrow": "Inputs &amp; Crop Intelligence",
            "lead": "Compare 748 audited Saskatchewan seed varieties (404 official 2026 SaskSeed Guide + 344 commercial hybrids/forages/potatoes/corn/hemp) with sortable yield/maturity columns, disease ratings, stewardship notices, and an instant seeding rate &amp; bag calculator.",
            "cta_href": "/#inputs",
            "cta_label": "Open Seed Varieties &amp; Calc →",
            "calc_type": "seeding",
            "stats": [
                ("Variety Database", "748 Audited SK Varieties"),
                ("Canola Hybrids", "120+ Commercial Hybrids"),
                ("Extended Crops", "Potatoes, Corn &amp; Forages"),
                ("Seeding Math", "Live lb/ac &amp; 50-lb Bags"),
            ],
            "points": [
                "Browse all 748 audited varieties by crop inside the <a href=\"/varieties/\">Saskatchewan Seed Variety Directory</a>.",
                "Search and sort <strong>CWRS wheat, CWAD durum, yellow/green peas, red/green lentils, barley, oats, canola, flax, seed potatoes, corn, sunflowers, hemp, and perennial forages</strong>.",
                "Use the <strong>Seeding Rate Calculator</strong> above with your TKW, germination %, target plant stand, and expected seedling mortality.",
                "Includes stewardship flags for F1 hybrids and PBR '91 / TUA restrictions where applicable.",
            ],
            "faqs": [
                ("How do I calculate seeding rate in lb/ac for Saskatchewan crops?", "Seeding rate (lb/ac) = (Target plants/ft² × TKW in grams × 0.096) ÷ (Germination % × Survival %). Our interactive calculator handles all of those inputs automatically."),
                ("Does the variety desk include canola and specialty crops?", "Yes. Alongside SaskSeed cereals and pulses, it includes commercial canola hybrids, seed potatoes, corn, sunflowers, dry beans, hemp, and perennial forages."),
                ("Are disease and lodging ratings shown?", "Yes. Key trait pills highlight clubroot/blackleg resistance, pod-shatter tolerance, lodging, and maturity class where reported."),
            ],
        },
        {
            "rel": "tools/saskatchewan-livestock-feed-calculator/index.html",
            "path": "/tools/saskatchewan-livestock-feed-calculator/",
            "nav_label": "Livestock Feed Calculator",
            "title": "Saskatchewan Winter Feed, Hay &amp; Pasture Calculator | Baler Twine",
            "desc": "Free Saskatchewan cattle, sheep, goat, and bison winter feed &amp; hay calculator with cold-stress energy adjustments, round bale counts, SK auction benchmarks, and dugout water quality guide.",
            "h1": "Saskatchewan Winter Feed, Hay &amp; Herd Decision Desk",
            "eyebrow": "Livestock Intelligence",
            "lead": "Estimate total winter hay tonnes, round bales needed, daily cost per head, and total feed bill with Saskatchewan cold-stress allowances — alongside auction benchmarks, herd health watch, and pasture carrying capacity.",
            "cta_href": "/#livestock-intelligence",
            "cta_label": "Open Livestock Intelligence →",
            "calc_type": "livestock",
            "stats": [
                ("Classes Covered", "Cattle, Sheep, Goats &amp; Bison"),
                ("Cold Stress Math", "Windchill + Energy %"),
                ("Pasture &amp; Water", "AUM/ac &amp; Sulphate Guide"),
                ("Auction Links", "Johnstone · SLS · Sask Pork"),
            ],
            "points": [
                "<strong>Winter Feed &amp; Hay Calculator:</strong> Adjust head count, feeding days, round bale weight (lb), hay price ($/tonne), supplement, and cold-stress extra energy %.",
                "<strong>7-Day Herd Weather Advisor:</strong> Live windchill, snow/precipitation, bedding, and shelter alerts for any Saskatchewan ranch location.",
                "<strong>SK Auction Benchmarks:</strong> Estimate lot values for steers, heifers, bred cows, slaughter cows, lambs, meat goats, bison, and hogs with verified auction links.",
                "<strong>Pasture &amp; Dugout Water Quality:</strong> Calculate safe stocking capacity, grazing days, daily water demand (L &amp; Imp gal), and sulphate/TDS risk thresholds.",
            ],
            "faqs": [
                ("How much extra feed energy do beef cows need in a Saskatchewan cold snap?", "As a rule of thumb, dry beef cows in winter coat require extra energy once windchill drops below their lower critical temperature (often -15°C to -20°C). Our calculator lets you test +10% to +40% cold-stress allowances."),
                ("What dugout sulphate level is risky for cattle?", "Under 1,000 ppm is generally safe. Levels between 1,000–2,000 ppm warrant monitoring (especially with high-sulphur feeds), and levels above 2,000 ppm carry elevated risk of polioencephalomalacia (PEM)."),
                ("Where can I check current Saskatchewan auction prices?", "The SK Auction Benchmarks tab links directly to Johnstone Auction (Cattle & Sheep/Goats), Saskatoon Livestock Sales, Sask Pork, Canadian Bison, and SCIC Livestock Price Insurance."),
            ],
        },
        {
            "rel": "markets/index.html",
            "path": "/markets/",
            "nav_label": "SK Grain & Cattle Markets",
            "title": "Saskatchewan Grain, Canola &amp; Cattle Prices | Baler Twine",
            "desc": f"Weekly Saskatchewan grain and livestock market desk: ICE Canola ${m['canola_t']:,.2f}/t (${m['canola_bu']:.2f}/bu), SK spot ${m['canola_spot_low']:.2f}–${m['canola_spot_high']:.2f}/bu, CAD/USD {m['usd_cad']:.4f}, Canfax cattle, and SCIC LPI windows.",
            "h1": "Saskatchewan Grain, Canola &amp; Cattle Market Desk",
            "eyebrow": f"Updated {m['week_label']}",
            "lead": "Track Saskatchewan elevator cash bids (PDQ 4-quadrant), ICE canola futures, CWRS wheat, durum, peas, lentils, Canfax cattle, SCIC Livestock Price Insurance, and Bank of Canada FX in one clean desk.",
            "cta_href": "/#markets",
            "cta_label": "Open Live Markets Desk →",
            "stats": [
                ("ICE Canola (" + str(m["canola_contract"]) + ")", f"${m['canola_t']:,.2f}/t (${m['canola_bu']:.2f}/bu)"),
                ("SK Spot Canola", f"${m['canola_spot_low']:.2f}–${m['canola_spot_high']:.2f}/bu"),
                ("CAD/USD (BoC)", f"{m['usd_cad']:.4f} (USD/CAD {m['cad_usd']:.4f})"),
                ("BoC Policy / Prime", f"{m['boc_rate']:.2f}% / ~{m['prime_rate']:.2f}%"),
            ],
            "points": [
                "Regional market hubs: <a href=\"/markets/saskatoon/\">Saskatoon</a> · <a href=\"/markets/regina/\">Regina</a> · <a href=\"/markets/swift-current/\">Swift Current</a> · <a href=\"/markets/yorkton/\">Yorkton</a> · <a href=\"/markets/rosetown/\">Rosetown</a>.",
                "Monitor <strong>ICE Canola, CWRS spring wheat, CWAD durum, yellow peas, lentils, barley, and oats</strong> across Saskatchewan quadrants.",
                "Follow <strong>Canfax cattle, Saskatoon Livestock Sales, and Johnstone Auction</strong> sheep/goat benchmarks plus SCIC LPI windows.",
                "Includes direct links to official StatCan, CGC, and Bank of Canada sources alongside regional PDQinfo and secondary market summaries (Canfax/ABP, ICE/WP).",
            ],
            "faqs": [
                ("How often are Baler Twine market benchmarks updated?", "The weekly Saskatchewan brief is updated every Sunday at 9:00 PM CST (America/Regina), alongside live Bank of Canada FX and intraday links to PDQ and Canfax."),
                ("Can I set price target alerts?", "Yes. Signed-in members can opt into free expected-price target alerts for crops and livestock from the Member Sign-In tab."),
                ("Why does CAD/USD matter for Saskatchewan grain bids?", "Export grain and oilseed bids are anchored to USD futures. A weaker Canadian dollar typically supports local CAD cash bids while raising USD-priced imported fertilizer and machinery costs."),
            ],
        },
        {
            "rel": "inputs/index.html",
            "path": "/inputs/",
            "nav_label": "SK Fertilizer & Input Prices",
            "title": "Saskatchewan Fertilizer, Seed &amp; Farm Diesel Prices | Baler Twine",
            "desc": f"Track Saskatchewan fertilizer (Urea ~${int(round(float(m['urea_cad']))):,}/t, MAP ~${int(round(float(m['map_cad']))):,}/t), seed, crop protection, and diesel (~${m['diesel_l']:.2f}/L retail) with Canola-to-Urea barter math and farmer-shared quotes.",
            "h1": "Saskatchewan Fertilizer, Seed &amp; Fuel Input Benchmarks",
            "eyebrow": f"Updated {m['week_label']}",
            "lead": "Compare official StatCan FIPI trends, U.S. DTN FX-converted fertilizer baselines, daily Saskatchewan diesel surveys, and anonymous farmer-shared local price quotes in one transparent pricing desk.",
            "cta_href": "/#inputs",
            "cta_label": "Open Live Inputs Desk →",
            "stats": [
                ("Urea (46-0-0) Est.", f"~${int(round(float(m['urea_cad']))):,} CAD/t"),
                ("MAP (11-52-0) Est.", f"~${int(round(float(m['map_cad']))):,} CAD/t"),
                ("SK Retail Diesel", f"~${m['diesel_l']:.2f}/L"),
                ("BoC FX Anchor", f"{m['cad_usd']:.4f} USD/CAD"),
            ],
            "points": [
                "See your live <strong>Canola-to-Urea barter ratio</strong> (how many bushels of canola buy 1 tonne of urea).",
                "Strict provenance labels separate <strong>Official Benchmarks</strong>, <strong>FX-Converted Indices</strong>, and <strong>Farmer-Shared (Unverified)</strong> local quotes.",
                "Contribute anonymously in 15 seconds via the <strong>Help the Farmer</strong> popup to build independent Prairie pricing transparency.",
                "Includes <strong>StatCan Table 18-10-0258-01</strong> Saskatchewan Farm Input Price Index trends.",
            ],
            "faqs": [
                ("Why do you label DTN fertilizer prices as FX estimates?", "DTN surveys U.S. retail fertilizer in USD per short ton. Baler Twine converts those benchmarks to CAD per metric tonne using Bank of Canada FX so Saskatchewan producers have a transparent baseline alongside local dealer quotes."),
                ("Are farmer-shared local quotes anonymous?", "Yes. No farm name is required and retailer name is optional. All community submissions are tagged Farmer-Shared (Unverified) so they are never mixed up with official indices."),
                ("Can I model fertilizer cost directly into my crop margin?", "Yes. Click through to Farm Economics to test urea, MAP, NH3, UAN, and potash rates against expected yield and break-even price."),
            ],
        },
        {
            "rel": "grants/index.html",
            "path": "/grants/",
            "nav_label": "SK Farm Grants & Programs",
            "title": "Saskatchewan Farm Grants, Rebates &amp; Cost-Share Programs | Baler Twine",
            "desc": "Current Saskatchewan agricultural grants, SCAP rebates, SCIC crop &amp; livestock insurance deadlines, AgriStability, and water/equipment cost-share programs in one tracker.",
            "h1": "Saskatchewan Farm Grants, Rebates &amp; Program Deadlines",
            "eyebrow": "Active SK Program Tracker",
            "lead": "Never miss a Saskatchewan Sustainable CAP (SCAP) rebate, SCIC deadline, dugout water grant, or climate-smart cost-share window. Browse official programs and ask Baler AI how your farm profile fits.",
            "cta_href": "/#grants",
            "cta_label": "Open Live Grants Tracker →",
            "stats": [
                ("Active Programs", f"{max(6, len(m['grants']))}+ Tracked"),
                ("Coverage", "SCAP · SCIC · AgriStability"),
                ("Key Focus", "Water, Soil, Energy &amp; Risk"),
                ("Primary Sources", "Verified Gov Links"),
            ],
            "points": grant_bullets,
            "faqs": [
                ("Which Saskatchewan farm programs have the biggest rebates?", "Major programs include Sustainable CAP (Resilient Agricultural Landscapes, Farm & Ranch Water Infrastructure Program), AgriStability, AgriInvest, SCIC Crop Insurance, and Livestock Price Insurance."),
                ("How do I know which grant fits my farm?", "Fill out your Farm Portfolio with your RM, soil zone, acres, wetlands, and livestock, then ask Baler AI to shortlist relevant programs and official application links."),
                ("Always verify eligibility directly?", "Yes. Deadlines, caps, and eligible practices change frequently — confirm final criteria directly on the Government of Saskatchewan, SCIC, or Agriculture and Agri-Food Canada website."),
            ],
        },
        {
            "rel": "weather/index.html",
            "path": "/weather/",
            "nav_label": "SK Farm Weather & Radar",
            "title": "Saskatchewan Farm Weather, Radar, Windchill &amp; Spray Windows | Baler Twine",
            "desc": f"Live Saskatchewan agricultural weather desk: {_esc(m['wx_badge'])}. Environment Canada alerts, +4-hour radar, 7-day windchill &amp; spray window advisor, and soil moisture tracking.",
            "h1": "Saskatchewan Farm Weather, Radar &amp; 7-Day Ops Advisor",
            "eyebrow": f"{_esc(m['wx_badge'])}",
            "lead": _esc(str(m["wx_summary"])),
            "cta_href": "/#weather",
            "cta_label": "Open Live Weather &amp; Radar →",
            "stats": [
                ("Alert Status", str(m["wx_badge"])),
                ("Radar Loop", "+4-Hr FutureCast SK"),
                ("7-Day Ops", "Spray, Haul &amp; Windchill"),
                ("Sources", "ECCC GEM &amp; ERA5-Land"),
            ],
            "points": [
                f"<strong>Current SK Outlook:</strong> {_esc(m['wx_headline'])}",
                "Season-aware <strong>7-day advisor</strong> automatically shifts between <strong>Spring/Summer Spray Windows</strong> and <strong>Winter Hauling, Bin Aeration &amp; Cold Stress</strong>.",
                "Supports custom Saskatchewan town and RM pinning across Swift Current, Saskatoon, Rosetown, Regina, Yorkton, and beyond.",
                "Links directly to official Environment Canada active Saskatchewan weather alerts and radar.",
            ],
            "faqs": [
                ("Does the weather desk cover my specific Saskatchewan town?", "Yes. Pick from regional hubs or enter any Saskatchewan town/RM to pull live 7-day wind, windchill, precipitation, and Growing Degree Days."),
                ("What makes a good winter operations day vs. a spray day?", "In summer, the advisor evaluates wind speed, gusts, rain risk, and humidity for spraying. In winter, it evaluates extreme cold, windchill, blowing snow, bin aeration RH, and livestock bedding stress."),
                ("Should I rely solely on this page for severe weather warnings?", "No. Always verify active watches and warnings directly with Environment and Climate Change Canada (weather.gc.ca)."),
            ],
        },
    ]


def _render_core_page(
    spec: dict,
    all_specs: list[dict],
    lastmod: str,
    calc_html: str = "",
) -> str:
    canonical = f"{SITE_URL}{spec['path']}"
    sibling_links = "\n".join(
        f'          <a class="sib-link{" is-current" if s["path"] == spec["path"] else ""}" href="{_esc(s["path"])}">{_esc(s["nav_label"])}</a>'
        for s in all_specs
    )
    stats_html = "\n".join(
        f'          <div class="kpi"><div class="kpi-l">{_esc(html.unescape(lbl))}</div><div class="kpi-v">{_esc(html.unescape(val))}</div></div>'
        for lbl, val in spec["stats"]
    )
    points_html = "\n".join(f"          <li>{pt}</li>" for pt in spec["points"])
    faqs_html = "\n".join(
        f'        <details class="faq"><summary>{_esc(q)}</summary><p>{_esc(a)}</p></details>'
        for q, a in spec["faqs"]
    )

    ld_graph: list[dict] = [
        {
            "@type": "WebPage",
            "name": html.unescape(spec["title"]),
            "description": html.unescape(spec["desc"]),
            "url": canonical,
            "dateModified": lastmod,
            "inLanguage": "en-CA",
            "isPartOf": {"@type": "WebSite", "name": "Baler Twine", "url": f"{SITE_URL}/"},
        },
        _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), (spec["nav_label"], canonical)]),
        {
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                for q, a in spec["faqs"]
            ],
        },
    ]
    if spec["path"].startswith("/tools/"):
        ld_graph.append(_software_app_ld(html.unescape(spec["h1"]), html.unescape(spec["desc"]), canonical))
    if spec["path"] in _DATASET_PATHS:
        ld_graph.append(_dataset_ld(html.unescape(spec["h1"]), html.unescape(spec["desc"]), canonical, lastmod))

    body_html = f"""      <span class="eyebrow">{spec['eyebrow']}</span>
      <h1>{spec['h1']}</h1>
      <p class="lead">{spec['lead']}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
        <a class="btn btn-primary" href="{_esc(spec['cta_href'])}">{spec['cta_label']}</a>
        <a class="btn" href="/#ask-ai">Ask Baler AI</a>
        <a class="btn" href="/#subscribe">Free Sunday Brief</a>
      </div>

      <section class="kpis" aria-label="Current Saskatchewan benchmark snapshot">
{stats_html}
      </section>

{calc_html}

      <section class="card">
        <h2>What You Can Do Inside This Desk</h2>
        <ul>
{points_html}
        </ul>
      </section>

      <section class="card">
        <h2>Frequently Asked Questions</h2>
{faqs_html}
      </section>

      <section class="card">
        <h2>More Free Saskatchewan Farm Tools &amp; Guides</h2>
        <nav class="sib-grid" aria-label="Saskatchewan farm tool guides">
{sibling_links}
          <a class="sib-link" href="/carryover/">64 Herbicide Pages</a>
          <a class="sib-link" href="/varieties/">748 Seed Varieties</a>
          <a class="sib-link" href="/issues/">Weekly Issue Archive</a>
        </nav>
      </section>"""

    return _html_shell(
        title=spec["title"],
        desc=spec["desc"],
        canonical=canonical,
        body_html=body_html,
        ld_graph=ld_graph,
        lastmod=lastmod,
        cta_href=spec["cta_href"],
        cta_label=spec["cta_label"],
    )


def _build_issue_archive(root: Path, editions: list[dict], latest_metrics: dict) -> list[str]:
    """Generate /issues/index.html and /issues/{date}/index.html for all editions."""
    written: list[str] = []
    valid_editions = [
        e for e in editions
        if isinstance(e, dict) and re.match(r"^\d{4}-\d{2}-\d{2}$", str(e.get("issue_date") or (e.get("meta") or {}).get("id") or ""))
    ]

    # Archive index
    cards_html = []
    for e in valid_editions:
        em = _extract_metrics(e)
        d = em["lastmod"]
        inum = em["issue_num"]
        wl = em["week_label"]
        hl = _sanitize_archive_text(em["headline"]) or wl
        cards_html.append(
            f'<a class="mini-card" href="/issues/{_esc(d)}/">'
            f'<span class="pill pill-muted" style="margin-bottom:6px;">Issue #{_esc(inum or "—")} · {_esc(d)}</span>'
            f'<strong>{_esc(wl)}</strong>'
            f'<span>{_esc(hl)}</span>'
            f'<span style="display:block;margin-top:8px;color:var(--pine);font-weight:700;">'
            f'Canola ${float(em["canola_t"]):,.2f}/t · Diesel ${float(em["diesel_l"]):.2f}/L</span>'
            f'</a>'
        )

    idx_url = f"{SITE_URL}/issues/"
    idx_body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / Issues Archive</nav>
      <span class="eyebrow">Historical Snapshots</span>
      <h1>Saskatchewan Farm Weekly — Issue Archive</h1>
      <p class="lead">Browse every published Baler Twine weekly Saskatchewan briefing with historical grain, diesel, FX, rate, and weather snapshots.</p>
      <section class="card-grid">
        {"".join(cards_html)}
      </section>"""
    idx_target = root / "issues" / "index.html"
    idx_target.parent.mkdir(parents=True, exist_ok=True)
    idx_target.write_text(
        _html_shell(
            title="Saskatchewan Farm Weekly Issue Archive | Baler Twine",
            desc="Browse archived Baler Twine weekly Saskatchewan farm briefings covering ICE canola, fertilizer, diesel, BoC rates, and weather alerts.",
            canonical=idx_url,
            body_html=idx_body,
            ld_graph=[
                {
                    "@type": "CollectionPage",
                    "name": "Baler Twine Issue Archive",
                    "url": idx_url,
                    "dateModified": latest_metrics["lastmod"],
                    "inLanguage": "en-CA",
                },
                _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Issue Archive", idx_url)]),
            ],
            lastmod=latest_metrics["lastmod"],
            cta_href="/#summary",
            cta_label="Read Latest Brief →",
        ),
        encoding="utf-8",
    )
    written.append("/issues/")

    # Individual issue pages (editions[0] is newest)
    for i, e in enumerate(valid_editions):
        em = _extract_metrics(e)
        d = em["lastmod"]
        inum = em["issue_num"]
        wl = em["week_label"]
        hl = _sanitize_archive_text(em["headline"]) or f"Baler Twine Weekly — {wl}"
        deck = _sanitize_archive_text(em["deck"]) or f"Weekly Saskatchewan grain, livestock, input, FX, and weather snapshot for {wl}."
        season = _sanitize_archive_text(em["season_label"])
        wx_hl = _sanitize_archive_text(em["wx_headline"])
        wx_badge = _sanitize_archive_text(em["wx_badge"])

        # Prev = older (i+1), Next = newer (i-1)
        prev_link = ""
        if i + 1 < len(valid_editions):
            pm = _extract_metrics(valid_editions[i + 1])
            prev_link = f'<a class="btn" href="/issues/{_esc(pm["lastmod"])}/">← Older: Issue #{_esc(pm["issue_num"] or pm["lastmod"])}</a>'
        next_link = ""
        if i - 1 >= 0:
            nm = _extract_metrics(valid_editions[i - 1])
            next_link = f'<a class="btn" href="/issues/{_esc(nm["lastmod"])}/">Newer: Issue #{_esc(nm["issue_num"] or nm["lastmod"])} →</a>'

        title_plain = f"Baler Twine Issue #{inum} — {wl}" if inum else f"Baler Twine — {wl}"
        issue_url = f"{SITE_URL}/issues/{d}/"
        cta_issue = f"/?issue={d}#summary"

        body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / <a href="/issues/">Issues</a> / Issue #{_esc(inum or d)}</nav>
      <span class="eyebrow">Issue #{_esc(inum or "—")} · Archived Weekly Snapshot</span>
      <h1>{_esc(hl)}</h1>
      <p class="lead">{_esc(deck)}</p>
      <p style="font-size:.86rem;color:var(--muted);margin:-8px 0 18px;">{_esc(wl)}{(" · " + _esc(season)) if season else ""}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <a class="btn btn-primary" href="{_esc(cta_issue)}">Open Interactive Issue #{_esc(inum or "")} →</a>
        <a class="btn" href="/issues/">All Issues</a>
      </div>

      <section class="kpis" aria-label="Historical edition benchmark snapshot">
        <div class="kpi"><div class="kpi-l">ICE Canola ({_esc(em['canola_contract'])})</div><div class="kpi-v">${float(em['canola_t']):,.2f}/t</div><div class="kpi-s">${float(em['canola_bu']):.2f}/bu · Spot ${float(em['canola_spot_low']):.2f}–${float(em['canola_spot_high']):.2f}</div></div>
        <div class="kpi"><div class="kpi-l">Urea (46-0-0) Est.</div><div class="kpi-v">${int(round(float(em['urea_cad']))):,} CAD/t</div><div class="kpi-s">MAP ~${int(round(float(em['map_cad']))):,}/t</div></div>
        <div class="kpi"><div class="kpi-l">SK Diesel</div><div class="kpi-v">${float(em['diesel_l']):.2f}/L retail</div><div class="kpi-s">Guide farm ${float(em['diesel_farm_l']):.3f}/L</div></div>
        <div class="kpi"><div class="kpi-l">BoC FX &amp; Prime</div><div class="kpi-v">{float(em['usd_cad']):.4f} CAD/USD</div><div class="kpi-s">USD/CAD {float(em['cad_usd']):.4f} · Policy {float(em['boc_rate']):.2f}% · Prime {float(em['prime_rate']):.2f}%</div></div>
      </section>

      <section class="card">
        <h2>Weather Outlook Snapshot</h2>
        <p style="margin:0 0 6px;"><span class="pill pill-warn">{_esc(wx_badge)}</span></p>
        <p style="margin:0;color:var(--ink);font-weight:600;">{_esc(wx_hl)}</p>
        <p class="disclaimer">This page preserves the historical snapshot published for {_esc(wl)}. Visit the <a href="/">live homepage</a> for current Saskatchewan prices and Environment Canada alerts.</p>
      </section>

      <div class="nav-prevnext">{prev_link or "<span></span>"}{next_link or "<span></span>"}</div>"""

        ld_graph = [
            {
                "@type": "NewsArticle",
                "headline": hl,
                "description": deck,
                "datePublished": f"{d}T21:00:00Z",
                "dateModified": d,
                "inLanguage": "en-CA",
                "mainEntityOfPage": issue_url,
                "image": [OG_IMAGE],
                "author": {"@type": "Organization", "name": "Baler Twine — Saskatchewan Farm Intelligence"},
                "publisher": {"@type": "Organization", "name": "Baler Twine", "url": f"{SITE_URL}/"},
            },
            _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Issues", f"{SITE_URL}/issues/"), (f"Issue #{inum or d}", issue_url)]),
        ]

        target = root / "issues" / d / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            _html_shell(
                title=f"{_esc(title_plain)} | Baler Twine",
                desc=_esc(deck[:160]),
                canonical=issue_url,
                body_html=body,
                ld_graph=ld_graph,
                lastmod=d,
                cta_href=cta_issue,
                cta_label="Open Full Issue →",
            ),
            encoding="utf-8",
        )
        written.append(f"/issues/{d}/")

    return written


def _fmt_interval(val: str) -> str:
    return re.sub(r"\b1\s+mths\b", "1 mth", str(val or "").strip(), flags=re.I)


def _interval_pill(val: str) -> str:
    disp = _fmt_interval(val)
    clean = re.sub(r"[*†]+", " ", disp.lower())
    clean = re.sub(r"\s+", " ", clean).strip()
    if re.match(r"^\d+(?:\.\d+)?\s*(?:d|day|days)\b", clean):
        return f'<span class="pill pill-ok">{_esc(disp)}</span>'
    m_mth = re.match(r"^(\d+(?:\.\d+)?)\s*mths?\b", clean)
    if m_mth:
        mo = float(m_mth.group(1))
        cls = "pill-ok" if mo <= 12 else ("pill-warn" if mo <= 24 else "pill-bad")
        return f'<span class="pill {cls}">{_esc(disp)}</span>'
    m_yr = re.match(r"^(\d+(?:\.\d+)?)\b", clean)
    if m_yr:
        yr = float(m_yr.group(1))
        cls = "pill-ok" if yr <= 1 else ("pill-warn" if yr <= 2 else "pill-bad")
        return f'<span class="pill {cls}">{_esc(disp)}</span>'
    return f'<span class="pill pill-bad">{_esc(disp)}</span>'


def _build_carryover_pages(root: Path, recrop: dict, lastmod: str) -> tuple[list[str], list[dict], list[str]]:
    """Generate /carryover/index.html and /carryover/{slug}/index.html for all 64 herbicides."""
    herbs = recrop.get("herbicides") if isinstance(recrop.get("herbicides"), list) else []
    crops = recrop.get("crops") if isinstance(recrop.get("crops"), list) else []
    dry_summary = str(recrop.get("soilBreakdownSummary") or "").strip()
    source_label = str(recrop.get("source") or "Saskatchewan Guide to Crop Protection")
    unit_note = str(recrop.get("unitNote") or "1 = next cropping season; 2 = second cropping season; 3 = third cropping season.")

    used_slugs: set[str] = set()
    herb_rows: list[dict] = []
    for h in herbs:
        if not isinstance(h, dict) or not h.get("product"):
            continue
        base_slug = _slugify(str(h["product"]))
        slug = base_slug
        n = 2
        while slug in used_slugs:
            slug = f"{base_slug}-{n}"
            n += 1
        used_slugs.add(slug)
        herb_rows.append({
            "product": str(h["product"]),
            "slug": slug,
            "page": h.get("page", ""),
            "group": h.get("group") or h.get("herbicideGroup") or "",
            "active": h.get("active") or h.get("activeIngredient") or "",
            "intervals": h.get("intervals") if isinstance(h.get("intervals"), dict) else {},
        })

    written: list[str] = []

    # Directory index
    idx_url = f"{SITE_URL}/carryover/"
    cards = "".join(
        f'<a class="mini-card" href="/carryover/{_esc(r["slug"])}/">'
        f'<strong>{_esc(r["product"])}</strong>'
        f'<span>{len(r["intervals"])} crops listed{" · Guide p." + _esc(r["page"]) if r["page"] else ""}</span>'
        f'</a>'
        for r in herb_rows
    )
    idx_body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / Herbicide Carryover Directory</nav>
      <span class="eyebrow">Crop Intelligence · {len(herb_rows)} SK Products</span>
      <h1>Saskatchewan Herbicide Carryover &amp; Recropping Directory</h1>
      <p class="lead">Select any of the {len(herb_rows)} herbicides below to inspect crop-by-crop recropping intervals, dry-year risk warnings, and PMRA label reminders.</p>
      <div class="search-row">
        <input id="dir-q" type="search" placeholder="Filter {len(herb_rows)} herbicide products..." aria-label="Filter herbicides" />
      </div>
      <section class="card-grid" id="dir-grid">{cards}</section>
      <section class="card card-warn" style="margin-top:18px;">
        <h2>Dry-Year &amp; Soil Risk Summary</h2>
        <p style="margin:0;font-size:.92rem;color:var(--ink);">{_esc(dry_summary[:650])}</p>
        <p class="disclaimer">{_esc(unit_note)} <strong>Footnote legend:</strong> <code>*</code> / <code>***</code> / <code>†</code> denote SK Guide table footnotes (rate, soil-zone, pH, rainfall, or bioassay conditions). Source: {_esc(source_label)}. Always confirm on the official Health Canada PMRA label.</p>
      </section>
      <script>
      (function(){{
        const q = document.getElementById("dir-q");
        const cards = Array.from(document.querySelectorAll("#dir-grid .mini-card"));
        q.addEventListener("input", function(){{
          const t = q.value.trim().toLowerCase();
          cards.forEach(c => {{ c.style.display = (!t || c.textContent.toLowerCase().includes(t)) ? "" : "none"; }});
        }});
      }})();
      </script>"""
    idx_target = root / "carryover" / "index.html"
    idx_target.parent.mkdir(parents=True, exist_ok=True)
    idx_target.write_text(
        _html_shell(
            title=f"Saskatchewan Herbicide Carryover Directory ({len(herb_rows)} Products) | Baler Twine",
            desc=f"Recropping restriction tables for {len(herb_rows)} Saskatchewan herbicides with dry-year soil carryover warnings and PMRA label reminders.",
            canonical=idx_url,
            body_html=idx_body,
            ld_graph=[
                _dataset_ld("Saskatchewan Herbicide Recropping Restrictions", f"Recropping interval tables for {len(herb_rows)} SK herbicides.", idx_url, lastmod),
                _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Herbicide Carryover", idx_url)]),
            ],
            lastmod=lastmod,
            cta_href="/#crop-intelligence",
            cta_label="Open Crop Intelligence →",
        ),
        encoding="utf-8",
    )
    written.append("/carryover/")

    # Individual herbicide pages
    for r in herb_rows:
        p_name = r["product"]
        p_url = f"{SITE_URL}/carryover/{r['slug']}/"
        rows_html = "\n".join(
            f'          <tr><td><strong>{_esc(crop)}</strong></td><td>{_interval_pill(str(iv))}</td></tr>'
            for crop, iv in sorted(r["intervals"].items(), key=lambda kv: kv[0].lower())
        ) or '          <tr><td colspan="2">No crop intervals listed. Verify directly on the PMRA label.</td></tr>'

        meta_bits = []
        if r["group"]:
            meta_bits.append(f"Group: {_esc(r['group'])}")
        if r["active"]:
            meta_bits.append(f"Active: {_esc(r['active'])}")
        if r["page"]:
            meta_bits.append(f"SK Guide p.{_esc(r['page'])}")
        meta_line = " · ".join(meta_bits) if meta_bits else "Refer to registered PMRA label for herbicide group &amp; active ingredient details."

        faqs = [
            (
                f"What crops can follow {p_name} in Saskatchewan?",
                f"See the recropping table above listing {len(r['intervals'])} crops from the {source_label}. Intervals vary with rainfall, soil zone, pH, and organic matter.",
            ),
            (
                f"Does dry weather increase {p_name} carryover risk?",
                "Yes. Below-normal rainfall, cool soil temperatures, high soil pH, and low organic matter slow microbial herbicide breakdown and can extend recropping restrictions beyond standard table intervals.",
            ),
        ]
        faqs_html = "\n".join(
            f'        <details class="faq"><summary>{_esc(q)}</summary><p>{_esc(a)}</p></details>'
            for q, a in faqs
        )

        body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / <a href="/carryover/">Carryover</a> / {_esc(p_name)}</nav>
      <span class="eyebrow">SK Herbicide Recropping Guide</span>
      <h1>{_esc(p_name)} Recropping Restrictions (Saskatchewan)</h1>
      <p class="lead">Crop-by-crop recropping intervals for <strong>{_esc(p_name)}</strong> across Saskatchewan rotations. {meta_line}.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
        <a class="btn btn-primary" href="/#crop-intelligence">Open Crop Intelligence →</a>
        <a class="btn" href="/carryover/">← All {len(herb_rows)} Herbicides</a>
      </div>

      <section class="card">
        <h2>Recropping Intervals by Next Crop</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Next-Year Crop</th><th>Interval / Restriction</th></tr></thead>
            <tbody>
{rows_html}
            </tbody>
          </table>
        </div>
        <p class="disclaimer">{_esc(unit_note)} <strong>Footnote legend:</strong> <code>*</code> / <code>***</code> / <code>†</code> denote SK Guide table footnotes (rate, soil-zone, pH, rainfall, or bioassay conditions) — verify exact label footnotes before seeding.</p>
      </section>

      <section class="card card-warn">
        <h2>Dry-Year &amp; High-pH Carryover Risk Warning</h2>
        <p style="margin:0;font-size:.92rem;">Residual herbicide breakdown depends on soil moisture, microbial activity, pH, and organic matter. Following dry Saskatchewan growing seasons or on eroded/high-pH knolls, re-cropping restrictions may extend longer than listed above.</p>
        <p class="disclaimer"><strong>PMRA Label Disclaimer:</strong> Always verify final recropping intervals, soil-zone exclusions, and tank-mix directions on the official Health Canada PMRA registered label and the Saskatchewan Guide to Crop Protection. Never rely solely on summary tables.</p>
      </section>

      <section class="card">
        <h2>Frequently Asked Questions</h2>
{faqs_html}
      </section>"""

        ld_graph = [
            _dataset_ld(f"{p_name} SK Recropping Restrictions", f"Saskatchewan recropping intervals for {p_name}.", p_url, lastmod),
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                    for q, a in faqs
                ],
            },
            _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Carryover", f"{SITE_URL}/carryover/"), (p_name, p_url)]),
        ]

        target = root / "carryover" / r["slug"] / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            _html_shell(
                title=f"{_esc(p_name)} Carryover &amp; Recropping (SK) | Baler Twine",
                desc=_esc(f"Saskatchewan recropping restrictions for {p_name} across {len(r['intervals'])} crops, dry-year risk notes, and PMRA label reminder."),
                canonical=p_url,
                body_html=body,
                ld_graph=ld_graph,
                lastmod=lastmod,
                cta_href="/#crop-intelligence",
                cta_label="Open Crop Intelligence →",
            ),
            encoding="utf-8",
        )
        written.append(f"/carryover/{r['slug']}/")

    return written, herb_rows, crops


def _build_variety_pages(root: Path, saskseed: dict, extended: dict, lastmod: str) -> list[str]:
    """Generate /varieties/index.html and /varieties/{crop-slug}/index.html for all 748 varieties."""
    v1 = saskseed.get("varieties") if isinstance(saskseed.get("varieties"), list) else []
    v2 = extended.get("varieties") if isinstance(extended.get("varieties"), list) else []

    groups: dict[str, list[dict]] = defaultdict(list)
    for src_tag, items in (("SaskSeed 2026", v1), ("Commercial / Extended", v2)):
        for v in items:
            if not isinstance(v, dict) or not v.get("variety"):
                continue
            crop_name = str(v.get("crop") or "Other Crops").strip()
            groups[crop_name].append({
                "variety": str(v.get("variety") or ""),
                "sub": str(v.get("subCategory") or ""),
                "summary": str(v.get("summary") or ""),
                "page": str(v.get("page") or ""),
                "sourceNote": str(v.get("sourceNote") or src_tag),
                "stewardship": str(v.get("stewardshipNote") or ""),
                "binRunBlocked": bool(v.get("binRunBlocked")),
            })

    total_count = sum(len(vs) for vs in groups.values())
    used_slugs: set[str] = set()
    crop_entries: list[dict] = []
    for crop_name in sorted(groups.keys(), key=str.lower):
        base_slug = _slugify(crop_name)
        slug = base_slug
        n = 2
        while slug in used_slugs:
            slug = f"{base_slug}-{n}"
            n += 1
        used_slugs.add(slug)
        crop_entries.append({
            "crop": crop_name,
            "slug": slug,
            "items": groups[crop_name],
        })

    written: list[str] = []

    # Directory index
    idx_url = f"{SITE_URL}/varieties/"
    cards = "".join(
        f'<a class="mini-card" href="/varieties/{_esc(c["slug"])}/">'
        f'<strong>{_esc(c["crop"])}</strong>'
        f'<span>{len(c["items"])} audited varieties</span>'
        f'</a>'
        for c in crop_entries
    )
    idx_body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / Seed Variety Directory</nav>
      <span class="eyebrow">{total_count} Audited SK Varieties · {len(crop_entries)} Crop Categories</span>
      <h1>Saskatchewan Seed Variety Directory (2026)</h1>
      <p class="lead">Browse {total_count} audited Saskatchewan seed varieties ({len(v1)} official 2026 SaskSeed Guide + {len(v2)} commercial/extended hybrids, potatoes, corn, hemp, and forages) grouped by crop category.</p>
      <section class="card-grid">{cards}</section>"""
    idx_target = root / "varieties" / "index.html"
    idx_target.parent.mkdir(parents=True, exist_ok=True)
    idx_target.write_text(
        _html_shell(
            title=f"Saskatchewan Seed Varieties Directory ({total_count} Varieties) | Baler Twine",
            desc=f"Search {total_count} audited Saskatchewan seed varieties across {len(crop_entries)} crop categories with traits, ratings, and stewardship notes.",
            canonical=idx_url,
            body_html=idx_body,
            ld_graph=[
                _dataset_ld("Saskatchewan Audited Seed Variety Database", f"{total_count} SK seed varieties across {len(crop_entries)} crop categories.", idx_url, lastmod),
                _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Seed Varieties", idx_url)]),
            ],
            lastmod=lastmod,
            cta_href="/#inputs",
            cta_label="Open Inputs & Seed Desk →",
        ),
        encoding="utf-8",
    )
    written.append("/varieties/")

    # Per-crop variety pages with client-side search/filter table
    for entry in crop_entries:
        crop_name = entry["crop"]
        slug = entry["slug"]
        items = sorted(entry["items"], key=lambda x: x["variety"].lower())
        sub_cats = sorted(set(x["sub"] for x in items if x["sub"]))
        sub_opts = '<option value="">All sub-categories</option>' + "".join(
            f'<option value="{_esc(sc)}">{_esc(sc)}</option>' for sc in sub_cats
        )
        base_yield_map = {
            "Canola (Hybrid)": (45, "bu/ac"),
            "Spring Wheat (CWRS)": (50, "bu/ac"),
            "Spring Wheat (CWRS / CPSR / CNHR / CWSWS)": (55, "bu/ac"),
            "Durum Wheat (CWAD)": (46, "bu/ac"),
            "Winter Wheat (CWRW)": (56, "bu/ac"),
            "Feed / Food / Forage Barley": (68, "bu/ac"),
            "Malting Barley": (65, "bu/ac"),
            "Oats": (95, "bu/ac"),
            "Field Peas": (44, "bu/ac"),
            "Lentils": (26, "bu/ac"),
            "Lentils (Specialty)": (24, "bu/ac"),
            "Chickpeas": (24, "bu/ac"),
            "Flax": (24, "bu/ac"),
            "Mustard": (20, "bu/ac"),
            "Canary Seed": (24, "bu/ac"),
            "Soybeans": (36, "bu/ac"),
            "Fababeans": (42, "bu/ac"),
            "Fall Rye": (60, "bu/ac"),
            "Triticale": (62, "bu/ac"),
            "Annual Forages / Silage": (6.5, "t/ac"),
            "Potatoes (Seed)": (340, "cwt/ac"),
            "Corn (Grain & Silage)": (105, "bu/ac"),
            "Sunflowers": (1650, "lb/ac"),
            "Perennial Forages & Pasture": (2.2, "t/ac"),
            "Industrial Hemp": (950, "lb/ac"),
            "Dry Beans & Specialty": (1600, "lb/ac"),
        }
        base_y, base_u = base_yield_map.get(crop_name, (45, "bu/ac"))
        rows_html = []
        for x in items:
            stew = x["stewardship"]
            if x["binRunBlocked"] and not stew:
                stew = "Hybrid / certified seed required each year (PBR '91 / TUA may apply)."
            stew_html = f'<div style="font-size:.78rem;color:var(--amber);margin-top:4px;">{_esc(stew)}</div>' if stew else ""
            sub_html = f'<span class="pill pill-muted">{_esc(x["sub"])}</span>' if x["sub"] else "—"
            kv_s = {}
            for tok in x["summary"].split(";"):
                if "=" in tok:
                    k_t, v_t = tok.split("=", 1)
                    kv_s[k_t.strip()] = v_t.strip()
            dm_val = kv_s.get("Forage DM (kg/ha)")
            y_pct_raw = (
                kv_s.get("Yield Area 1&2 (%)") or kv_s.get("Yield Area 1&2&S3 (%)")
                or kv_s.get("Yield Area 1 (%)") or kv_s.get("Yield Area 2 (%)")
                or kv_s.get("Yield South (%)") or kv_s.get("Yield South vs Check2 (%)")
                or kv_s.get("Yield Area 3&4 (%)") or kv_s.get("Yield N3&4 (%)")
                or kv_s.get("Yield Area 3N&4 (%)") or kv_s.get("Yield Area 3S (%)")
                or kv_s.get("Yield Area 3 (%)") or kv_s.get("Yield North (%)")
                or kv_s.get("Yield North vs Check2 (%)") or kv_s.get("Yield (%)")
            )
            if dm_val and dm_val.replace(".", "", 1).isdigit():
                dm_f = float(dm_val)
                est_disp = f"~{dm_f * 0.000404686:.1f} t DM/ac"
                est_sub = f"{int(round(dm_f)):,} kg/ha DM"
            elif y_pct_raw and y_pct_raw.replace(".", "", 1).isdigit():
                yp = float(y_pct_raw)
                ev = base_y * (yp / 100.0)
                est_disp = f"~{ev:,.0f} {base_u}" if ev >= 10 else f"~{ev:.1f} {base_u}"
                est_sub = f"{int(round(yp))}% of check"
            else:
                est_disp = f"SK avg ~{base_y:,.0f} {base_u}" if base_y >= 10 else f"SK avg ~{base_y:.1f} {base_u}"
                est_sub = "Trial % N/A (SK baseline)"
            rows_html.append(
                f'<tr data-sub="{_esc(x["sub"])}" data-q="{_esc((x["variety"] + " " + x["sub"] + " " + x["summary"] + " " + stew).lower())}">'
                f'<td><strong>{_esc(x["variety"])}</strong><div style="font-size:.76rem;color:var(--muted);">{_esc(x["sourceNote"])}{(" · " + _esc(x["page"])) if x["page"] else ""}</div></td>'
                f'<td>{sub_html}</td>'
                f'<td style="white-space:nowrap;"><strong>{_esc(est_disp)}</strong><div style="font-size:.74rem;color:var(--muted);">{_esc(est_sub)}</div></td>'
                f'<td><div style="font-size:.84rem;">{_esc(x["summary"])}</div>{stew_html}</td>'
                f'</tr>'
            )

        page_url = f"{SITE_URL}/varieties/{slug}/"
        body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / <a href="/varieties/">Varieties</a> / {_esc(crop_name)}</nav>
      <span class="eyebrow">{len(items)} Audited Varieties</span>
      <h1>{_esc(crop_name)} Seed Varieties — Saskatchewan</h1>
      <p class="lead">Search and compare all {len(items)} audited {_esc(crop_name)} varieties for Saskatchewan with expected baseline yields, trait ratings, maturity, disease resistance, and stewardship notices.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <a class="btn btn-primary" href="/#inputs">Open Interactive Seed &amp; Cost Desk →</a>
        <a class="btn" href="/tools/saskatchewan-seed-varieties/">Seeding Rate Calculator</a>
        <a class="btn" href="/varieties/">← All Crops</a>
      </div>

      <section class="card">
        <div class="search-row">
          <input id="var-q" type="search" placeholder="Search {_esc(crop_name)} varieties, traits, disease ratings..." aria-label="Search varieties" />
          {"<select id='var-sub' aria-label='Filter sub-category'>" + sub_opts + "</select>" if sub_cats else ""}
        </div>
        <div style="font-size:.82rem;color:var(--muted);margin-bottom:8px;" id="var-count">Showing {len(items)} of {len(items)} varieties</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Variety &amp; Source</th><th>Type / Class</th><th>Est. Yield</th><th>Traits, Ratings &amp; Stewardship</th></tr></thead>
            <tbody id="var-tbody">
              {"".join(rows_html)}
            </tbody>
          </table>
        </div>
        <p class="disclaimer">Always verify seed availability, disease ratings, and Technology Use Agreements (TUA) / PBR '91 stewardship terms with your licensed Saskatchewan seed retailer.</p>
      </section>
      <script>
      (function(){{
        const q = document.getElementById("var-q");
        const s = document.getElementById("var-sub");
        const cnt = document.getElementById("var-count");
        const rows = Array.from(document.querySelectorAll("#var-tbody tr"));
        function filter(){{
          const t = (q.value || "").trim().toLowerCase();
          const sc = s ? s.value : "";
          let shown = 0;
          rows.forEach(r => {{
            const ok = (!t || r.dataset.q.includes(t)) && (!sc || r.dataset.sub === sc);
            r.style.display = ok ? "" : "none";
            if (ok) shown++;
          }});
          cnt.textContent = "Showing " + shown + " of " + rows.length + " varieties";
        }}
        q.addEventListener("input", filter);
        if (s) s.addEventListener("change", filter);
      }})();
      </script>"""

        target = root / "varieties" / slug / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            _html_shell(
                title=f"{_esc(crop_name)} Seed Varieties ({len(items)}) — SK | Baler Twine",
                desc=_esc(f"Compare {len(items)} audited {crop_name} seed varieties for Saskatchewan with trait ratings, disease resistance, and stewardship notes."),
                canonical=page_url,
                body_html=body,
                ld_graph=[
                    _dataset_ld(f"Saskatchewan {crop_name} Seed Varieties", f"{len(items)} audited {crop_name} varieties for Saskatchewan.", page_url, lastmod),
                    _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Varieties", f"{SITE_URL}/varieties/"), (crop_name, page_url)]),
                ],
                lastmod=lastmod,
                cta_href="/#inputs",
                cta_label="Open Seed Desk →",
            ),
            encoding="utf-8",
        )
        written.append(f"/varieties/{slug}/")

    return written


def _build_soil_zone_pages(root: Path, canola_budget: dict, metrics: dict) -> list[str]:
    written: list[str] = []
    zones = canola_budget.get("zones") if isinstance(canola_budget.get("zones"), dict) else {}
    bid = float(canola_budget.get("currentBid") or metrics.get("canola_spot_low") or 16.36)
    scic_base = float(canola_budget.get("scicBase") or 14.06)

    for zp in _SOIL_ZONE_PAGES:
        zdata = zones.get(zp["zone_key"]) if isinstance(zones.get(zp["zone_key"]), dict) else {}
        y = float(zdata.get("yield", 40))
        seed = float(zdata.get("seed", 85))
        fert = float(zdata.get("fert", 130))
        chem = float(zdata.get("chem", 75))
        other = float(zdata.get("otherVar", 95))
        fixed = float(zdata.get("fixed", 165))
        total_cost = seed + fert + chem + other + fixed
        be_price = total_cost / y if y > 0 else 0.0

        path = f"/tools/{zp['slug']}/"
        url = f"{SITE_URL}{path}"
        calc_html = _breakeven_calc_html(zone_label=zp["zone_name"], defaults=zdata, bid=bid)
        sibling_zones = " ".join(
            f'<a class="sib-link{" is-current" if s["slug"] == zp["slug"] else ""}" href="/tools/{s["slug"]}/">{_esc(s["zone_name"])}</a>'
            for s in _SOIL_ZONE_PAGES
        )

        body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / <a href="/tools/saskatchewan-canola-breakeven-calculator/">Canola Break-Even</a> / {_esc(zp['zone_name'])}</nav>
      <span class="eyebrow">{_esc(zp['area_label'])}</span>
      <h1>Saskatchewan Canola Break-Even — {_esc(zp['zone_name'])}</h1>
      <p class="lead">{_esc(zp['summary'])}</p>

      <section class="kpis">
        <div class="kpi"><div class="kpi-l">Benchmark Yield</div><div class="kpi-v">{y:g} bu/ac</div></div>
        <div class="kpi"><div class="kpi-l">Total Cost / Acre</div><div class="kpi-v">${total_cost:,.2f}/ac</div></div>
        <div class="kpi"><div class="kpi-l">Est. Break-Even</div><div class="kpi-v">${be_price:.2f}/bu</div></div>
        <div class="kpi"><div class="kpi-l">Current SK Bid / SCIC</div><div class="kpi-v">${bid:.2f} / ${scic_base:.2f}</div></div>
      </section>

{calc_html}

      <section class="card">
        <h2>Compare Other Saskatchewan Soil Zones</h2>
        <nav class="sib-grid">
          {sibling_zones}
          <a class="sib-link" href="/tools/saskatchewan-canola-breakeven-calculator/">All-Zone Calculator</a>
        </nav>
      </section>"""

        ld_graph = [
            _software_app_ld(
                f"Saskatchewan Canola Break-Even Calculator — {zp['zone_name']}",
                zp["summary"],
                url,
            ),
            _breadcrumb_ld([
                ("Baler Twine", f"{SITE_URL}/"),
                ("Canola Break-Even", f"{SITE_URL}/tools/saskatchewan-canola-breakeven-calculator/"),
                (zp["zone_name"], url),
            ]),
        ]
        target = root / "tools" / zp["slug"] / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            _html_shell(
                title=f"Canola Break-Even Calculator — {_esc(zp['zone_name'])} (SK) | Baler Twine",
                desc=_esc(f"Free Saskatchewan {zp['zone_name']} canola break-even calculator: {y:g} bu/ac benchmark, ${total_cost:,.2f}/ac total cost, ${be_price:.2f}/bu break-even."),
                canonical=url,
                body_html=body,
                ld_graph=ld_graph,
                lastmod=metrics["lastmod"],
                cta_href="/#economics",
                cta_label="Open Full Economics Desk →",
            ),
            encoding="utf-8",
        )
        written.append(path)

    return written


def _build_regional_hubs(root: Path, issue: dict, metrics: dict) -> list[str]:
    """Generate 5 SK regional market hub pages from weekly-issue.json pdqRegional."""
    pdq = (issue.get("crops") or {}).get("pdqRegional") or {}
    quadrants = pdq.get("quadrants") if isinstance(pdq.get("quadrants"), dict) else {}
    pdq_asof = str(pdq.get("asOf") or metrics["lastmod"])
    written: list[str] = []

    for hub in _REGIONAL_HUBS:
        q = quadrants.get(hub["quadrant"]) if isinstance(quadrants.get(hub["quadrant"]), dict) else {}
        q_label = str(q.get("label") or hub["region"])
        q_areas = str(q.get("areas") or hub["city"])
        canola_bu = q.get("canolaBu")
        canola_t = q.get("canolaTonne")
        curve = q.get("canolaCurve") if isinstance(q.get("canolaCurve"), dict) else {}

        crop_rows = []
        for cname, bu_k, t_k in (
            ("Canola (#1 Canada)", "canolaBu", "canolaTonne"),
            ("CWRS Spring Wheat", "cwrsBu", "cwrsTonne"),
            ("CWAD Durum", "cwadBu", "cwadTonne"),
            ("CPSR Wheat", "cpsrBu", "cpsrTonne"),
            ("Yellow Peas", "peasBu", "peasTonne"),
        ):
            bu_v = q.get(bu_k)
            t_v = q.get(t_k)
            if bu_v is None and t_v is None:
                continue
            bu_s = f"${float(bu_v):.2f}/bu" if isinstance(bu_v, (int, float)) else "—"
            t_s = f"${float(t_v):,.2f}/t" if isinstance(t_v, (int, float)) else "—"
            crop_rows.append(f"<tr><td><strong>{_esc(cname)}</strong></td><td>{_esc(bu_s)}</td><td>{_esc(t_s)}</td></tr>")

        curve_html = ""
        if curve:
            c_cells = " · ".join(
                f"<strong>{_esc(k.upper())}</strong> ${float(v):.2f}"
                for k, v in curve.items()
                if isinstance(v, (int, float))
            )
            if c_cells:
                curve_html = f'<p style="margin:12px 0 0;font-size:.88rem;color:var(--muted);">Canola delivery curve ($/bu): {c_cells}</p>'

        sibling_hubs = " ".join(
            f'<a class="sib-link{" is-current" if h["slug"] == hub["slug"] else ""}" href="/markets/{h["slug"]}/">{_esc(h["city"])}</a>'
            for h in _REGIONAL_HUBS
        )

        path = f"/markets/{hub['slug']}/"
        url = f"{SITE_URL}{path}"
        body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / <a href="/markets/">Markets</a> / {_esc(hub['city'])}</nav>
      <span class="eyebrow">{_esc(hub['region'])} · {_esc(hub['soil_zone'])}</span>
      <h1>{_esc(hub['city'])} Grain Bids, Basis &amp; Farm Diesel</h1>
      <p class="lead">{_esc(hub['intro'])}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <a class="btn btn-primary" href="/#markets">Open Live Markets Desk →</a>
        <a class="btn" href="/#weather">Check {_esc(hub['city'])} Weather &amp; Radar</a>
        <a class="btn" href="/tools/canola-breakeven-{hub['zone_key'].replace('_', '-')}/">{_esc(hub['soil_zone'])} Break-Even</a>
      </div>

      <section class="kpis">
        <div class="kpi"><div class="kpi-l">PDQ Quadrant</div><div class="kpi-v">{_esc(q_label)}</div><div class="kpi-s">{_esc(q_areas)}</div></div>
        <div class="kpi"><div class="kpi-l">Spot Canola</div><div class="kpi-v">{f"${float(canola_bu):.2f}/bu" if isinstance(canola_bu, (int, float)) else "—"}</div><div class="kpi-s">{f"${float(canola_t):,.2f}/t" if isinstance(canola_t, (int, float)) else ""}</div></div>
        <div class="kpi"><div class="kpi-l">Soil Zone</div><div class="kpi-v">{_esc(hub['soil_zone'].replace(' Soil Zone',''))}</div><div class="kpi-s">Benchmark preset linked</div></div>
        <div class="kpi"><div class="kpi-l">PDQ As Of</div><div class="kpi-v">{_esc(pdq_asof)}</div><div class="kpi-s">FX {float(metrics['usd_cad']):.4f} CAD/USD ({float(metrics['cad_usd']):.4f} USD/CAD)</div></div>
      </section>

      <section class="card">
        <h2>Regional Cash Bids — {_esc(q_label)}</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Crop</th><th>Cash Bid ($/bu)</th><th>Cash Bid ($/t)</th></tr></thead>
            <tbody>{"".join(crop_rows) or '<tr><td colspan="3">Check live PDQ bids inside the Markets desk.</td></tr>'}</tbody>
          </table>
        </div>
        {curve_html}
        <p class="disclaimer">Source: PDQ ({_esc(q_label)}). Benchmarks updated weekly; verify firm elevator bids directly before pricing.</p>
      </section>

      <section class="card">
        <h2>Diesel &amp; Regional Soil-Zone Context</h2>
        <p style="margin:0;font-size:.94rem;">{_esc(hub['diesel_note'])}</p>
      </section>

      <section class="card">
        <h2>Other Saskatchewan Regional Hubs</h2>
        <nav class="sib-grid">
          {sibling_hubs}
          <a class="sib-link" href="/markets/">All SK Markets</a>
        </nav>
      </section>"""

        ld_graph = [
            _dataset_ld(
                f"{hub['city']} Saskatchewan Cash Grain Bids ({q_label})",
                hub["intro"],
                url,
                metrics["lastmod"],
            ),
            _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Markets", f"{SITE_URL}/markets/"), (hub["city"], url)]),
        ]
        target = root / "markets" / hub["slug"] / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            _html_shell(
                title=f"{_esc(hub['city'])} SK Grain Bids, Canola Cash Price &amp; Diesel | Baler Twine",
                desc=_esc(f"{hub['city']} regional cash bids ({q_label}), canola delivery curve, {hub['soil_zone']} economics, and SK farm diesel context."),
                canonical=url,
                body_html=body,
                ld_graph=ld_graph,
                lastmod=metrics["lastmod"],
                cta_href="/#markets",
                cta_label="Open Live Markets →",
            ),
            encoding="utf-8",
        )
        written.append(path)

    return written


def _build_rss(editions: list[dict]) -> str:
    items_xml = []
    for idx, ed in enumerate(editions[:12]):
        if not isinstance(ed, dict):
            continue
        meta = ed.get("meta") or {}
        raw_date = str(ed.get("issue_date") or meta.get("id") or "")
        if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_date):
            dt = datetime.strptime(raw_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=21)
        else:
            dt = datetime.now(timezone.utc)
        issue_num = meta.get("issueNumber")
        week_label = meta.get("weekLabel") or raw_date
        title = f"Baler Twine Issue #{issue_num} — {week_label}" if issue_num else f"Baler Twine — {week_label}"
        ice = ed.get("ice_canola_par") or {}
        wa = ed.get("weather_alerts") or {}
        desc_parts = []
        if ice.get("futuresCadTonne"):
            desc_parts.append(f"ICE Canola {ice.get('contract', '')}: ${ice['futuresCadTonne']:,.2f}/t (${ice.get('futuresCadBu', '')}/bu).")
        if wa.get("headline"):
            desc_parts.append(_sanitize_archive_text(wa["headline"]))
        desc = " ".join(p for p in desc_parts if p) or "Weekly Saskatchewan grain, cattle, weather, input, and farm grant briefing."
        link = f"{SITE_URL}/issues/{raw_date}/" if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_date) else f"{SITE_URL}/issues/"
        guid = f"{SITE_URL}/issues/{raw_date or idx}/"
        items_xml.append(
            "    <item>\n"
            f"      <title>{_esc(title)}</title>\n"
            f"      <link>{_esc(link)}</link>\n"
            f"      <guid isPermaLink=\"false\">{_esc(guid)}</guid>\n"
            f"      <pubDate>{format_datetime(dt, usegmt=True)}</pubDate>\n"
            f"      <description>{_esc(desc)}</description>\n"
            "    </item>"
        )

    now_rfc = format_datetime(datetime.now(timezone.utc), usegmt=True)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        "    <title>Baler Twine — Saskatchewan Farm Weekly</title>\n"
        f"    <link>{SITE_URL}/</link>\n"
        f'    <atom:link href="{SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />\n'
        "    <description>Weekly Saskatchewan grain &amp; cattle markets, weather, inputs, grants, and farm economics calculators.</description>\n"
        "    <language>en-CA</language>\n"
        f"    <lastBuildDate>{now_rfc}</lastBuildDate>\n"
        + ("\n".join(items_xml) + "\n" if items_xml else "")
        + "  </channel>\n"
        "</rss>\n"
    )


def build_all(site_dir: Path | None = None) -> list[str]:
    root = site_dir or Path(__file__).resolve().parent.parent
    issue = _load_json(root / "data" / "weekly-issue.json", {})
    if not isinstance(issue, dict):
        issue = {}
    editions = _load_json(root / "data" / "editions.json", [])
    if not isinstance(editions, list):
        editions = []
    if not issue and editions and isinstance(editions[0], dict):
        issue = editions[0]

    recrop = _load_json(root / "data" / "sk_recropping_restrictions.json", {})
    if not isinstance(recrop, dict):
        recrop = {}
    saskseed = _load_json(root / "data" / "saskseed_2026_varieties.json", {})
    if not isinstance(saskseed, dict):
        saskseed = {}
    extended = _load_json(root / "data" / "sk_extended_seed_varieties.json", {})
    if not isinstance(extended, dict):
        extended = {}

    metrics = _extract_metrics(issue)

    # 1. Dynamic weekly OG image (1200x630)
    _build_weekly_og_image(root, metrics)

    written: list[str] = []

    # 2. Programmatic herbicide carryover pages (so tools page can embed the 64-product filter)
    carryover_paths, herb_rows, crops_list = _build_carryover_pages(root, recrop, metrics["lastmod"])

    # Crop budget canola defaults for hydrated mini-calculators
    canola_budget = {}
    for cb in ((issue.get("cropBudgets") or {}).get("crops") or []):
        if isinstance(cb, dict) and cb.get("id") == "canola":
            canola_budget = cb
            break
    canola_zones = canola_budget.get("zones") if isinstance(canola_budget.get("zones"), dict) else {}
    dark_brown_defaults = canola_zones.get("dark_brown") or {"yield": 42, "seed": 85, "fert": 132, "chem": 75, "otherVar": 98, "fixed": 165}
    canola_bid = float(canola_budget.get("currentBid") or metrics["canola_spot_low"])

    # 3. Core 8 SEO landing pages (with hydrated mini-calculators on /tools/.../)
    specs = _page_specs(metrics)
    for spec in specs:
        ctype = spec.get("calc_type")
        calc_html = ""
        if ctype == "breakeven":
            calc_html = _breakeven_calc_html(
                zone_label="SK Soil Zones",
                defaults=dark_brown_defaults,
                bid=canola_bid,
                show_zone_picker=True,
                zones_map=canola_zones,
            )
        elif ctype == "carryover":
            calc_html = _herbicide_filter_calc_html(herb_rows, crops_list)
        elif ctype == "seeding":
            calc_html = _seeding_rate_calc_html()
        elif ctype == "livestock":
            calc_html = _livestock_feed_calc_html()

        target = root / spec["rel"]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(_render_core_page(spec, specs, metrics["lastmod"], calc_html=calc_html), encoding="utf-8")
        written.append(spec["path"])

    # 4. Weekly issue archive (/issues/ + /issues/{date}/)
    written.extend(_build_issue_archive(root, editions, metrics))

    # 5. Append carryover paths
    written.extend(carryover_paths)

    # 6. Seed variety directory & per-crop pages (748 audited varieties)
    written.extend(_build_variety_pages(root, saskseed, extended, metrics["lastmod"]))

    # 7. 3 Soil-Zone canola break-even pages
    written.extend(_build_soil_zone_pages(root, canola_budget, metrics))

    # 8. 5 SK regional market hub pages
    written.extend(_build_regional_hubs(root, issue, metrics))

    # 9. Accessibility Statement page (/accessibility/)
    acc_url = f"{SITE_URL}/accessibility/"
    acc_body = """      <nav class="breadcrumb"><a href="/">Baler Twine</a> / Accessibility Statement</nav>
      <span class="eyebrow">WCAG 2.1 Level AA Target &middot; Saskatchewan</span>
      <h1>Accessibility Statement — Baler Twine</h1>
      <p class="lead">Baler Twine is committed to making Saskatchewan farm intelligence, calculators, and weekly briefings accessible to all producers, including users relying on keyboards, screen readers, high-contrast themes, and mobile devices in the cab.</p>
      <section class="card">
        <h2>Accessibility Measures</h2>
        <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;">
          <li><strong>Keyboard &amp; Skip Navigation:</strong> Includes a skip-to-main-content link, semantic landmarks, and focus-visible states across forms and modals.</li>
          <li><strong>Contrast &amp; Display Modes:</strong> Both Warm Ivory Light Mode and Night Cab Dark Mode are tuned for legible text contrast in daylight and night cabs.</li>
          <li><strong>Mobile &amp; Touch Friendly:</strong> Responsive layouts down to 390px, thumb-zone bottom navigation on phones, and <code>inputmode</code> numeric keypads across calculators.</li>
          <li><strong>Map Alternatives:</strong> Interactive soil-zone selection on the Saskatchewan Farm Map is mirrored by accessible segmented zone buttons.</li>
        </ul>
      </section>
      <section class="card">
        <h2>Feedback &amp; Barrier Reporting</h2>
        <p style="margin:0;color:var(--muted);">Aligned with the principles of <em>The Accessible Saskatchewan Act</em> and WCAG 2.1 Level AA. If you encounter an accessibility barrier or need any report in an alternative format, email <a href="mailto:balertwineweekly@gmail.com"><strong>balertwineweekly@gmail.com</strong></a> with the page URL and issue description.</p>
      </section>"""
    acc_target = root / "accessibility" / "index.html"
    acc_target.parent.mkdir(parents=True, exist_ok=True)
    acc_target.write_text(
        _html_shell(
            title="Accessibility Statement | Baler Twine",
            desc="Baler Twine accessibility statement, WCAG 2.1 Level AA target, and barrier reporting contact for Saskatchewan producers.",
            canonical=acc_url,
            body_html=acc_body,
            ld_graph=[
                _breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), ("Accessibility", acc_url)]),
            ],
            lastmod=metrics["lastmod"],
            cta_href="/#summary",
            cta_label="Open Live Dashboard →",
        ),
        encoding="utf-8",
    )
    written.append("/accessibility/")

    # 9b. Standalone Legal Pages (/terms/, /privacy/, /refunds/, /copyright/) — P1 #4
    legal_pages = [
        (
            "terms",
            "Terms of Use | Baler Twine",
            "Terms of Use for Baler Twine (balertwine.ca) — Saskatchewan farm intelligence, calculators, and Baler AI.",
            "Saskatchewan &amp; Canadian Law",
            "Terms of Use",
            "These Terms of Use govern your access to and use of Baler Twine (https://balertwine.ca/) and Baler AI. By using this site, you agree to these terms.",
            """      <section class="card">
        <h2>1. Operator &amp; Governing Law</h2>
        <p style="margin:0;color:var(--muted);">Baler Twine &mdash; Independent Saskatchewan Agricultural Information Publisher, Saskatoon, Saskatchewan, Canada; physical/PO Box mailing address updated upon registry filing; contact <a href="mailto:balertwineweekly@gmail.com">balertwineweekly@gmail.com</a>. These Terms are governed by the laws of the Province of Saskatchewan and the federal laws of Canada applicable therein.</p>
      </section>
      <section class="card">
        <h2>2. Informational Only — No Professional Advice</h2>
        <p style="margin:0;color:var(--muted);">All briefings, calculators, market observations, weather summaries, crop/livestock catalogs, and Baler AI responses are provided <strong>&ldquo;as is&rdquo; for general informational purposes only</strong>. Nothing on this site constitutes agronomic (SK <em>Agrologists Act, 1994</em> / P.Ag.), veterinary (SVMA / CFIA), commodity trading or futures advice (SK <em>Securities Act</em> / FCAA), tax/accounting (CPA), or legal advice. Always confirm pesticide directions on official Health Canada PMRA product labels and verify financial, tax, and program decisions with qualified licensed professionals.</p>
      </section>
      <section class="card">
        <h2>3. Limitation of Liability &amp; Warranties</h2>
        <p style="margin:0;color:var(--muted);">To the fullest extent permitted by Saskatchewan and Canadian law, Baler Twine and its operators disclaim all express or implied warranties (including merchantability, fitness for a particular purpose, and accuracy/completeness) and shall not be liable for any crop loss, yield shortfall, trading loss, penalty, or direct, indirect, incidental, or consequential damages arising from reliance on the site or its AI tools.</p>
      </section>
      <section class="card">
        <h2>4. Acceptable Use &amp; Anti-Scraping</h2>
        <p style="margin:0;color:var(--muted);">You agree not to scrape, mirror, automate bulk harvesting of, probe security controls on, or submit unlawful or defamatory content to Baler Twine. User-submitted price quotes require accuracy attestation and may be moderated or removed at any time.</p>
      </section>
      <section class="card">
        <h2>5. Notices &amp; Disclosures</h2>
        <p style="margin:0 0 8px;color:var(--muted);"><strong>Nominative Trademark Notice:</strong> All third-party brand, product, and variety names referenced for identification belong to their respective owners and imply no affiliation, sponsorship, or endorsement.</p>
        <p style="margin:0;color:var(--muted);"><strong>AI-Generated Editorial Illustration Notice:</strong> Select guide banners, crop/livestock icons, and editorial illustrations on Baler Twine are AI-generated for visual reference and are not diagnostic photographs of real-world fields, pests, diseases, or products.</p>
      </section>""",
        ),
        (
            "privacy",
            "Privacy Policy | Baler Twine",
            "PIPEDA Privacy Policy for Baler Twine (balertwine.ca): data collected, cross-border cloud processors, retention, erasure, and Privacy Officer contact.",
            "PIPEDA Compliance &middot; Canada",
            "Privacy Policy",
            "This Privacy Policy explains how Baler Twine collects, uses, stores, protects, and deletes personal and farm-portfolio information under Canada&rsquo;s Personal Information Protection and Electronic Documents Act (PIPEDA).",
            """      <section class="card">
        <h2>1. Privacy Officer &amp; Contact</h2>
        <p style="margin:0;color:var(--muted);">Privacy requests (access, JSON export, correction, withdrawal of consent, or permanent deletion) may be directed to our Privacy Officer at <a href="mailto:balertwineweekly@gmail.com"><strong>balertwineweekly@gmail.com</strong></a> (Saskatoon, Saskatchewan, Canada).</p>
      </section>
      <section class="card">
        <h2>2. Data Collected &amp; Purpose</h2>
        <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;color:var(--muted);">
          <li><strong>Account &amp; Communications:</strong> Email, optional name/town/soil zone/operation, optional phone/carrier for opt-in alerts, and separate consent flags for weekly briefings, price alerts, and agronomic alerts.</li>
          <li><strong>Saved Farm Portfolios (Opt-In Cloud Sync):</strong> Plots, crops, grain bins, livestock herds, and optional financial sleeves stored privately per account. Sensitive financial AI sharing sleeves (<code>expenses</code>, <code>offFarm</code>, <code>balanceSheet</code>) default to <strong>off (opt-in)</strong>.</li>
          <li><strong>Anonymous Telemetry:</strong> Aggregate topic counts and page/calculator usage (no PII stored in <code>logs:ai_learning</code>).</li>
        </ul>
      </section>
      <section class="card">
        <h2>3. Cross-Border Cloud Processors (United States &amp; Global)</h2>
        <p style="margin:0;color:var(--muted);">By using cloud-synced features, Ask Baler AI, OCR extraction, email delivery, or future billing, data may be processed on servers outside Canada (including the United States) by <strong>Cloudflare</strong> (hosting/KV/D1/R2), <strong>Google Gemini &amp; Google OAuth</strong> (AI responses, optional OCR, sign-in), <strong>Cloudflare Workers AI</strong>, <strong>Gmail/SMTP</strong> (opt-in email briefings), and <strong>Stripe</strong> (when paid plans are enabled). While outside Canada, data may be subject to lawful access under local laws.</p>
      </section>
      <section class="card">
        <h2>4. Retention Schedule (KV / D1 / R2)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data Category</th><th>Storage Layer</th><th>Retention Period</th></tr></thead>
            <tbody>
              <tr><td>Account profile, subscriptions &amp; saved farm portfolios (<code>farms:</code>, <code>scenarios:</code>, <code>conv:</code>, <code>sub:</code>, <code>plan:</code>, <code>docs_meta:</code>)</td><td>Cloudflare KV / D1 / R2</td><td>Persistent until self-serve deletion or written erasure request</td></tr>
              <tr><td>Soft-deleted farm archive trash (<code>farm_archive:</code>)</td><td>Cloudflare KV / R2</td><td>30 days (or immediately purged on full erasure)</td></tr>
              <tr><td>API rate-limit &amp; abuse-prevention counters</td><td>Cloudflare KV</td><td>48 hours (automatic TTL expiry)</td></tr>
              <tr><td>Stripe webhook idempotency keys (when billing is enabled)</td><td>Cloudflare KV / D1</td><td>30 days (automatic TTL expiry)</td></tr>
              <tr><td>PIPEDA security breach records (Div. 1.1)</td><td>Restricted internal log</td><td>24 months minimum from date of determination</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="card">
        <h2>5. Self-Serve Access, Erasure &amp; Breach Notification</h2>
        <p style="margin:0;color:var(--muted);">Signed-in users can export their account/farm data as JSON or permanently delete all cloud records directly from the <strong>Account</strong> tab using the self-serve <strong>Export Data</strong> and <strong>Delete Account / Data</strong> buttons (which invoke <code>DELETE /api/farms?all=1</code> and remove KV/D1/R2 records including <code>farms:</code>, <code>scenarios:</code>, <code>conv:</code>, <code>farm_archive:</code>, <code>sub:</code>, <code>plan:</code>, and <code>docs_meta:</code>). Authenticated <code>/api/*</code> responses are never cached by the Service Worker, and signing out wipes local cached queues. In the event of a breach creating a real risk of significant harm (RROSH), we will notify affected individuals and the Office of the Privacy Commissioner of Canada (OPC) as required by PIPEDA Div. 1.1. You may also contact the <a href="https://www.priv.gc.ca/en/" target="_blank" rel="noopener noreferrer">Office of the Privacy Commissioner of Canada</a> with unresolved privacy concerns.</p>
      </section>
      <section class="card">
        <h2>6. CASL Email &amp; Alert Controls &amp; Editorial Notice</h2>
        <p style="margin:0 0 8px;color:var(--muted);">Weekly briefings, price target alerts, and agronomic weather/pest alerts use separate consent toggles. You may withdraw consent or unsubscribe at any time via your account settings or by emailing <a href="mailto:balertwineweekly@gmail.com">balertwineweekly@gmail.com</a>.</p>
        <p style="margin:0;color:var(--muted);"><strong>AI-Generated Editorial Illustration Notice:</strong> Select guide banners and editorial illustrations on Baler Twine are AI-generated for visual reference only and do not depict real identifiable individuals, private farms, or diagnostic field photographs.</p>
      </section>""",
        ),
        (
            "refunds",
            "Refund & Cancellation Policy | Baler Twine",
            "Refund, cancellation, and GST/PST billing policy for Baler Twine (balertwine.ca).",
            "Saskatchewan Consumer Protection",
            "Refund, Cancellation & Billing Policy",
            "Baler Twine is currently <strong>free and open access</strong> with live paid billing disabled (<code>LIVE_PAYMENTS_ENABLED=false</code>). This policy applies when optional paid tiers are activated.",
            """      <section class="card">
        <h2>1. Current Status — Free Open Access</h2>
        <p style="margin:0;color:var(--muted);">No credit card is required and no recurring charges are currently processed on balertwine.ca. Optional Pro/Business subscription tiers remain disabled until formally launched.</p>
      </section>
      <section class="card">
        <h2>2. Future Subscriptions, Taxes &amp; Cancellation</h2>
        <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;color:var(--muted);">
          <li><strong>Taxes:</strong> Applicable Canadian taxes (<strong>5% GST + 6% Saskatchewan PST</strong>, or provincial rate based on billing address) are calculated automatically at Stripe Checkout and added to displayed base prices.</li>
          <li><strong>Self-Serve Cancellation:</strong> Cancel anytime via the Stripe Customer Portal; access continues through the end of the current paid billing period with no cancellation fee.</li>
          <li><strong>Refunds &amp; Disputes:</strong> Refund requests within 14 days of initial charge or billing errors can be emailed to <a href="mailto:balertwineweekly@gmail.com">balertwineweekly@gmail.com</a>. Nothing in this policy limits statutory rights under <em>The Consumer Protection and Business Practices Act</em> (Saskatchewan).</li>
        </ul>
      </section>""",
        ),
        (
            "copyright",
            "Copyright, Open Data & Notice-and-Notice Policy | Baler Twine",
            "Copyright ownership, Notice-and-Notice takedown contact, OGL-Canada & StatCan Open Licence attribution, and nominative trademark notice.",
            "Canadian Copyright Act &middot; Open Data",
            "Copyright, Open Data & Notice-and-Notice Policy",
            "Intellectual property, third-party open-data licensing, nominative trademark notice, and copyright takedown contact for Baler Twine (balertwine.ca).",
            """      <section class="card">
        <h2>1. Proprietary Rights &amp; Site License</h2>
        <p style="margin:0;color:var(--muted);">Original software, economics engines, layouts, editorial commentary, and compilations on Baler Twine are protected by copyright (&copy; 2026 Baler Twine — All Rights Reserved; see <a href="/LICENSE">/LICENSE</a>). Unauthorized copying, mirroring, scraping, or commercial redistribution is prohibited. Third-party and Crown factual datasets remain governed by their respective source licences.</p>
      </section>
      <section class="card">
        <h2>2. Open Government &amp; Third-Party Attribution</h2>
        <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;color:var(--muted);">
          <li><strong>Open Government Licence &mdash; Canada v2.0:</strong> Used for ECCC MSC GeoMet weather, Natural Resources Canada CBMT basemaps, and federal agricultural datasets (<a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer">licence text</a>). Derived forecasts and calculators are independent adaptations and are <strong>not endorsed by the Government of Canada</strong>.</li>
          <li><strong>Statistics Canada Open Licence:</strong> Used for Table 32-10-0077-01 (farm product prices), Table 18-10-0258-01 (FIPI), and Table 18-10-0004-01 (CPI) (<a href="https://www.statcan.gc.ca/en/reference/licence" target="_blank" rel="noopener noreferrer">licence text</a>). Statistics Canada does not endorse Baler Twine or derived forecasts.</li>
          <li><strong>Map &amp; Fallback Weather Credits:</strong> OpenStreetMap fallback tiles &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>; RainViewer radar fallback &copy; <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer">RainViewer</a>; Open-Meteo fallback weather data under CC BY 4.0.</li>
        </ul>
      </section>
      <section class="card">
        <h2>3. Nominative Trademark Notice</h2>
        <p style="margin:0;color:var(--muted);">All third-party brand names, product names, and trademarks referenced for identification (including John Deere, Case IH, New Holland, CLAAS, InVigor, LibertyLink, TruFlex, Roundup Ready, Clearfield, Optimum GLY) belong to their respective owners and imply no affiliation, sponsorship, or endorsement.</p>
      </section>
      <section class="card">
        <h2>4. AI-Generated Editorial Illustration Disclosure</h2>
        <p style="margin:0;color:var(--muted);">Select editorial illustrations, guide headers, and visual reference artwork on Baler Twine are generated with AI image tools for illustrative purposes only. They are not real-world field photographs, diagnostic imagery, or endorsements by any manufacturer, seed company, or government agency.</p>
      </section>
      <section class="card">
        <h2>5. Notice-and-Notice / Takedown Contact</h2>
        <p style="margin:0;color:var(--muted);">If you believe any material hosted on balertwine.ca infringes your copyright or contains an inaccurate third-party listing, send a notice under Canada&rsquo;s <em>Copyright Act</em> (ss. 41.25&ndash;41.26) identifying the work and exact URL to <a href="mailto:balertwineweekly@gmail.com"><strong>balertwineweekly@gmail.com</strong></a> for prompt review and removal or correction.</p>
      </section>""",
        ),
    ]
    for slug, l_title, l_desc, l_eyebrow, l_h1, l_lead, l_sections in legal_pages:
        l_url = f"{SITE_URL}/{slug}/"
        l_body = f"""      <nav class="breadcrumb"><a href="/">Baler Twine</a> / {_esc(l_h1)}</nav>
      <span class="eyebrow">{l_eyebrow}</span>
      <h1>{_esc(l_h1)} &mdash; Baler Twine</h1>
      <p class="lead">{l_lead}</p>
{l_sections}
      <p style="font-size:.8rem;color:var(--muted);margin-top:8px;">Last updated: {_esc(metrics["lastmod"])} &middot; Independent technical compliance pages (not formal legal advice).</p>"""
        l_target = root / slug / "index.html"
        l_target.parent.mkdir(parents=True, exist_ok=True)
        l_target.write_text(
            _html_shell(
                title=l_title,
                desc=l_desc,
                canonical=l_url,
                body_html=l_body,
                ld_graph=[_breadcrumb_ld([("Baler Twine", f"{SITE_URL}/"), (l_h1, l_url)])],
                lastmod=metrics["lastmod"],
                cta_href="/#summary",
                cta_label="Open Live Dashboard →",
            ),
            encoding="utf-8",
        )
        written.append(f"/{slug}/")

    # 10. RSS feed
    rss_path = root / "rss.xml"
    rss_path.write_text(_build_rss(editions), encoding="utf-8")

    # 11. Sitemap (omit auth-gated noindex root "/"; include all public SEO pages & canonical carryover slugs)
    seo_meta = {e["path"]: e for e in SEO_PAGE_PATHS}
    seen_paths: set[str] = set()
    url_blocks: list[str] = []
    for p in written:
        if p == "/" or p in seen_paths:
            continue
        seen_paths.add(p)
        meta = seo_meta.get(p)
        freq = meta["changefreq"] if meta else "monthly"
        prio = meta["priority"] if meta else "0.7"
        url_blocks.append(
            "  <url>\n"
            f"    <loc>{SITE_URL}{p}</loc>\n"
            f"    <lastmod>{metrics['lastmod']}</lastmod>\n"
            f"    <changefreq>{freq}</changefreq>\n"
            f"    <priority>{prio}</priority>\n"
            "  </url>"
        )
    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(url_blocks)
        + "\n</urlset>\n"
    )
    (root / "sitemap.xml").write_text(sitemap_xml, encoding="utf-8")

    return written


if __name__ == "__main__":
    paths = build_all()
    print(f"Built {len(paths)} SEO pages + assets/baler-twine-og-weekly.jpg + rss.xml + sitemap.xml")
    for p in paths[:20]:
        print(f"  {SITE_URL}{p}")
    if len(paths) > 20:
        print(f"  ... ({len(paths) - 20} more paths)")
