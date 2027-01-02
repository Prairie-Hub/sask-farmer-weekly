#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Intelligence. All Rights Reserved.
"""Generate 8 indexable, real-URL Saskatchewan SEO landing pages + rss.xml from weekly-issue.json & editions.json."""

from __future__ import annotations

from datetime import datetime, timezone
from email.utils import format_datetime
import html
import json
from pathlib import Path
import re

SITE_URL = "https://balertwine.ca"
OG_IMAGE = f"{SITE_URL}/assets/baler-twine-og.jpg?v=2"

SEO_PAGE_PATHS: list[dict] = [
    {"path": "/tools/saskatchewan-canola-breakeven-calculator/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/tools/saskatchewan-herbicide-carryover/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/tools/saskatchewan-seed-varieties/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/tools/saskatchewan-livestock-feed-calculator/", "changefreq": "weekly", "priority": "0.9"},
    {"path": "/markets/", "changefreq": "daily", "priority": "0.9"},
    {"path": "/inputs/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/grants/", "changefreq": "weekly", "priority": "0.85"},
    {"path": "/weather/", "changefreq": "daily", "priority": "0.85"},
]


def _esc(val: object) -> str:
    return html.escape(str(val or ""), quote=True)


def _load_json(path: Path, default: object) -> object:
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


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
            "stats": [
                ("ICE Canola (" + str(m["canola_contract"]) + ")", f"${m['canola_t']:,.2f}/t (${m['canola_bu']:.2f}/bu)"),
                ("SK Spot Range", f"${m['canola_spot_low']:.2f}–${m['canola_spot_high']:.2f}/bu"),
                ("Operating LOC", f"~{m['loc_rate']:.2f}% (Prime {m['prime_rate']:.2f}%)"),
                ("Urea Baseline", f"~${int(round(float(m['urea_cad']))):,} CAD/t"),
            ],
            "points": [
                "Compares <strong>revenue, variable expenses, fixed costs, machinery ownership, and cash rent</strong> side by side.",
                "Supports switching seamlessly between <strong>bu, tonnes, and lb</strong> using official Saskatchewan / StatCan elevator weights.",
                "Includes <strong>12-month operating cash flow</strong>, <strong>equipment NPV/IRR (CRA CCA)</strong>, <strong>fertilizer ROI</strong>, and <strong>5/10-year crop rotation</strong> tabs.",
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
            "stats": [
                ("Carryover Checks", "64 SK Product/Crop Rules"),
                ("Herbicide Groups", "Groups 2, 4, 14, 27 &amp; more"),
                ("Soil Zones", "Brown · Dark Brown · Black"),
                ("Moisture Adjust", "Dry-year risk flags"),
            ],
            "points": [
                "Flag <strong>dry-soil, high-pH, and low-organic-matter</strong> carryover risks that commonly hit Brown and Dark Brown Saskatchewan fields.",
                "Cross-check <strong>next year's crop</strong> (canola, peas, lentils, flax, oats, barley, durum) against last season's applied active ingredient.",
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
            "lead": "Compare 748 audited Saskatchewan seed varieties (404 official 2026 SaskSeed Guide + 344 commercial hybrids/forages/potatoes/corn/hemp) with sortable yield/maturity columns, disease ratings, stewardship notices, and an instant seeding rate &amp; total farm seed bill calculator.",
            "cta_href": "/#inputs",
            "cta_label": "Open Seed Varieties &amp; Calc →",
            "stats": [
                ("Variety Database", "748 Audited SK Varieties"),
                ("Canola Hybrids", "120+ Commercial Hybrids"),
                ("Extended Crops", "Potatoes, Corn &amp; Forages"),
                ("Seeding Math", "Live lb/ac &amp; Seed Bill"),
            ],
            "points": [
                "Search and sort <strong>CWRS wheat, CWAD durum, yellow/green peas, red/green lentils, barley, oats, canola, flax, seed potatoes, corn, sunflowers, hemp, and perennial forages</strong>.",
                "Enter <strong>Your Acres</strong> to estimate total farm seed cost and added revenue per variety in plain English.",
                "Use the <strong>Seeding Rate Calculator</strong> with your thousand-kernel weight (TKW), germination %, target plant stand, and expected seedling mortality.",
                "Includes <strong>sortable table headers</strong> so you can rank varieties A–Z or high-to-low with a single click.",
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
            "stats": [
                ("Classes Covered", "Cattle, Sheep, Goats &amp; Bison"),
                ("Cold Stress Math", "Windchill + Energy %"),
                ("Pasture &amp; Water", "AUM/ac &amp; Sulphate Guide"),
                ("Auction Links", "Johnstone · SLS · Sask Pork"),
            ],
            "points": [
                "<strong>Winter Feed &amp; Hay Calculator:</strong> Adjust head count, feeding days, round bale weight (lb), hay price ($/tonne), grain/supplement, and cold-stress extra energy %.",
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
                ("CAD / USD (BoC)", f"{m['usd_cad']:.4f} ({m['cad_usd']:.4f})"),
                ("BoC Policy / Prime", f"{m['boc_rate']:.2f}% / ~{m['prime_rate']:.2f}%"),
            ],
            "points": [
                "Monitor <strong>ICE Canola, CWRS spring wheat, CWAD durum, yellow peas, lentils, barley, and oats</strong> across Saskatchewan quadrants.",
                "Follow <strong>Canfax cattle, Saskatoon Livestock Sales, and Johnstone Auction</strong> sheep/goat benchmarks plus SCIC LPI windows.",
                "Toggle instantly between <strong>$/bu, $/tonne, and $/lb</strong> across the entire site.",
                "Includes direct links to official PDQinfo, Canfax, StatCan, CGC, and Bank of Canada primary sources.",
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
                ("BoC FX Anchor", f"{m['cad_usd']:.4f} CAD/USD"),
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
            "desc": f"Live Saskatchewan agricultural weather desk: {m['wx_badge']}. Environment Canada alerts, +4-hour radar, 7-day windchill &amp; spray window advisor, and soil moisture tracking.",
            "h1": "Saskatchewan Farm Weather, Radar &amp; 7-Day Ops Advisor",
            "eyebrow": f"{m['wx_badge']}",
            "lead": str(m["wx_summary"]),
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


def _render_page(spec: dict, all_specs: list[dict], lastmod: str) -> str:
    canonical = f"{SITE_URL}{spec['path']}"
    sibling_links = "\n".join(
        f'          <a class="sib-link{" is-current" if s["path"] == spec["path"] else ""}" href="{_esc(s["path"])}">{_esc(s["nav_label"])}</a>'
        for s in all_specs
    )
    stats_html = "\n".join(
        f'          <div class="kpi"><div class="kpi-l">{lbl}</div><div class="kpi-v">{_esc(val)}</div></div>'
        for lbl, val in spec["stats"]
    )
    points_html = "\n".join(f"          <li>{pt}</li>" for pt in spec["points"])
    faqs_html = "\n".join(
        f'        <details class="faq"><summary>{_esc(q)}</summary><p>{_esc(a)}</p></details>'
        for q, a in spec["faqs"]
    )
    ld_json = json.dumps(
        {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "WebPage",
                    "name": html.unescape(spec["title"]),
                    "description": html.unescape(spec["desc"]),
                    "url": canonical,
                    "dateModified": lastmod,
                    "inLanguage": "en-CA",
                    "isPartOf": {"@type": "WebSite", "name": "Baler Twine", "url": f"{SITE_URL}/"},
                },
                {
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        {"@type": "ListItem", "position": 1, "name": "Baler Twine", "item": f"{SITE_URL}/"},
                        {"@type": "ListItem", "position": 2, "name": spec["nav_label"], "item": canonical},
                    ],
                },
                {
                    "@type": "FAQPage",
                    "mainEntity": [
                        {
                            "@type": "Question",
                            "name": q,
                            "acceptedAnswer": {"@type": "Answer", "text": a},
                        }
                        for q, a in spec["faqs"]
                    ],
                },
            ],
        },
        ensure_ascii=False,
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{spec["title"]}</title>
  <meta name="description" content="{spec["desc"]}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="{canonical}" />
  <link rel="alternate" type="application/rss+xml" title="Baler Twine — Saskatchewan Farm Weekly" href="{SITE_URL}/rss.xml" />
  <meta property="og:site_name" content="Baler Twine — SK Farm Intelligence" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="{spec["title"]}" />
  <meta property="og:description" content="{spec["desc"]}" />
  <meta property="og:url" content="{canonical}" />
  <meta property="og:image" content="{OG_IMAGE}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{spec["title"]}" />
  <meta name="twitter:description" content="{spec["desc"]}" />
  <meta name="twitter:image" content="{OG_IMAGE}" />
  <script type="application/ld+json">{ld_json}</script>
  <style>
    :root {{ --bg:#EAE6DC; --surface:#F6F4EC; --subtle:#EFECE3; --ink:#1A241E; --muted:#4E5E54; --pine:#143D28; --green:#15803D; --border:rgba(30,48,38,.14); }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--ink); line-height:1.55; }}
    .wrap {{ max-width:960px; margin:0 auto; padding:22px 18px 48px; }}
    header {{ display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding-bottom:16px; border-bottom:1px solid var(--border); margin-bottom:24px; }}
    .brand {{ display:flex; align-items:center; gap:10px; text-decoration:none; color:var(--ink); font-weight:800; font-size:1.05rem; }}
    .brand-mark {{ width:32px; height:32px; border-radius:8px; background:var(--pine); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:.82rem; font-weight:800; }}
    .btn {{ display:inline-flex; align-items:center; gap:6px; padding:10px 18px; border-radius:10px; text-decoration:none; font-weight:700; font-size:.95rem; border:1px solid var(--border); background:var(--surface); color:var(--ink); }}
    .btn-primary {{ background:var(--pine); border-color:var(--pine); color:#fff; }}
    .btn-primary:hover {{ background:var(--green); border-color:var(--green); }}
    .eyebrow {{ display:inline-block; font-size:.76rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; color:var(--green); background:rgba(21,128,61,.1); padding:4px 10px; border-radius:999px; margin-bottom:10px; }}
    h1 {{ font-family:Georgia,serif; font-size:clamp(1.7rem,3.4vw,2.35rem); line-height:1.18; margin:0 0 12px; color:var(--pine); }}
    .lead {{ font-size:1.05rem; color:var(--muted); margin:0 0 20px; max-width:740px; }}
    .card {{ background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:20px; margin-bottom:18px; box-shadow:0 1px 3px rgba(28,36,30,.05); }}
    .kpis {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:12px; margin:18px 0 22px; }}
    .kpi {{ background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px; }}
    .kpi-l {{ font-size:.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); margin-bottom:4px; }}
    .kpi-v {{ font-size:1.15rem; font-weight:800; color:var(--pine); }}
    h2 {{ font-family:Georgia,serif; font-size:1.3rem; margin:0 0 12px; color:var(--pine); }}
    ul {{ margin:0; padding-left:20px; display:flex; flex-direction:column; gap:8px; }}
    .faq {{ border-top:1px solid var(--border); padding:10px 0; }}
    .faq:first-of-type {{ border-top:0; }}
    .faq summary {{ font-weight:700; cursor:pointer; color:var(--ink); }}
    .faq p {{ margin:6px 0 0; color:var(--muted); font-size:.95rem; }}
    .sib-grid {{ display:flex; flex-wrap:wrap; gap:8px; }}
    .sib-link {{ padding:6px 12px; border-radius:999px; border:1px solid var(--border); background:var(--subtle); color:var(--ink); text-decoration:none; font-size:.86rem; font-weight:600; }}
    .sib-link.is-current {{ background:var(--pine); border-color:var(--pine); color:#fff; }}
    footer {{ margin-top:26px; padding-top:14px; border-top:1px solid var(--border); font-size:.82rem; color:var(--muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; }}
    footer a {{ color:var(--pine); }}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="/"><span class="brand-mark">BT</span><span>Baler Twine · SK Farm Intelligence</span></a>
      <a class="btn btn-primary" href="{_esc(spec['cta_href'])}">{spec['cta_label']}</a>
    </header>

    <main>
      <span class="eyebrow">{spec['eyebrow']}</span>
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
        </nav>
      </section>
    </main>

    <footer>
      <span>&copy; 2026 Baler Twine · Saskatoon, Saskatchewan, Canada · Updated {_esc(lastmod)}</span>
      <span><a href="/">Home</a> · <a href="/rss.xml">RSS Feed</a> · <a href="/sitemap.xml">Sitemap</a></span>
    </footer>
  </div>
</body>
</html>
"""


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
            desc_parts.append(str(wa["headline"]))
        desc = " ".join(desc_parts) or "Weekly Saskatchewan grain, cattle, weather, input, and farm grant briefing."
        link = f"{SITE_URL}/?issue={raw_date}#summary" if raw_date else f"{SITE_URL}/"
        guid = f"{SITE_URL}/issues/{raw_date or idx}"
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

    metrics = _extract_metrics(issue)
    specs = _page_specs(metrics)
    written: list[str] = []
    for spec in specs:
        target = root / spec["rel"]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(_render_page(spec, specs, metrics["lastmod"]), encoding="utf-8")
        written.append(spec["path"])

    rss_path = root / "rss.xml"
    rss_path.write_text(_build_rss(editions), encoding="utf-8")
    return written


if __name__ == "__main__":
    paths = build_all()
    print(f"Built {len(paths)} SEO landing pages + rss.xml:")
    for p in paths:
        print(f"  {SITE_URL}{p}")
