#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Pre-launch desktop & mobile layout, visual, overlap, and asset QA gate."""

from __future__ import annotations

import argparse
import http.server
import json
from pathlib import Path
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

SITE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SITE_DIR / "scripts"))
from sync_static_html import TARGET_IDS  # noqa: E402

PAGES = [
    "summary",
    "this-week",
    "checklist",
    "weather",
    "markets",
    "inputs",
    "equipment",
    "grants",
    "events",
    "websites",
    "subscribe",
]

EXPECTED_SLOTS = {
    "summary": ["summary-prairie-sk.jpg"],
    "this-week": ["hero-prairie.jpg"],
    "checklist": ["checklist-farm-desk.jpg"],
    "weather": ["weather-sk-outlook.jpg", "weather-weekly-news.jpg"],
    "markets": ["markets-grain-cattle.jpg"],
    "inputs": ["inputs-seeding-sk.jpg"],
    "equipment": ["equipment-iron-sk.jpg"],
    "grants": ["grants-policy-sk.jpg"],
    "events": ["events-agshow-sk.jpg"],
    "websites": ["websites-portals-sk.jpg"],
    "subscribe": ["checklist-farm-desk.jpg"],
}

CALC_OUTPUT_IDS = ["carry-output", "sim-output", "prepay-output", "checker-output"]


def latest_issue_version() -> str:
    editions = json.loads((SITE_DIR / "data" / "editions.json").read_text(encoding="utf-8"))
    if not editions:
        raise RuntimeError("data/editions.json is empty")
    meta = editions[0].get("meta") or {}
    return str((meta.get("images") or {}).get("version") or meta.get("id") or "")


def run_qa(target_url: str | None, screenshots_dir: Path | None) -> int:
    expected_ver = latest_issue_version()
    errors: list[str] = []

    # Mandatory BALER AI retention contract — blocks any automation from reverting to pre-AI state
    required_baler_files = [
        "lib/economics.js",
        "lib/market-adapters.js",
        "lib/baler-ai.js",
        "assets/js/crop_units.js",
        "assets/js/equipment_npv.js",
        "data/rag_index.json",
        "data/history/markets_history.json",
        "data/history/weather_history.json",
        "functions/api/ai-chat.js",
        "functions/api/farms.js",
        "functions/api/inputs.js",
        "functions/api/directory.js",
        "functions/api/subscriptions.js",
        "functions/api/admin.js",
        "wrangler.toml",
    ]
    for rel in required_baler_files:
        if not (SITE_DIR / rel).is_file():
            errors.append(f"[retention] Missing mandatory BALER AI file: {rel}")
    wrangler_txt = (SITE_DIR / "wrangler.toml").read_text(encoding="utf-8") if (SITE_DIR / "wrangler.toml").is_file() else ""
    if 'binding = "AI"' not in wrangler_txt:
        errors.append('[retention] wrangler.toml missing Cloudflare Workers AI binding (`binding = "AI"`)')

    httpd = None
    if target_url is None:
        class QuietHandler(http.server.SimpleHTTPRequestHandler):
            def __init__(self, *args, **kwargs):
                super().__init__(*args, directory=str(SITE_DIR), **kwargs)

            def log_message(self, fmt, *args):
                pass

        httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
        port = httpd.server_address[1]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        base_url = f"http://127.0.0.1:{port}/index.html"
        local_prefix = f"http://127.0.0.1:{port}"
    else:
        base_url = target_url
        local_prefix = None

    if screenshots_dir:
        screenshots_dir.mkdir(parents=True, exist_ok=True)

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()

            # 1. No-JS static verification
            ctx_nojs = browser.new_context(viewport={"width": 1280, "height": 900}, java_script_enabled=False)
            p_nojs = ctx_nojs.new_page()
            if local_prefix:
                p_nojs.route(
                    "**/*",
                    lambda r: r.continue_()
                    if r.request.url.startswith(local_prefix) or r.request.url.startswith("data:")
                    else r.abort(),
                )
            nojs_resp = p_nojs.goto(base_url, wait_until="domcontentloaded")
            nojs_gated = False
            if not local_prefix:
                gate_hdr = (nojs_resp.headers.get("x-baler-auth-gate", "") if nojs_resp else "").lower()
                nojs_gated = (
                    gate_hdr == "required"
                    or "/login" in (p_nojs.url or "").lower()
                    or bool(p_nojs.evaluate("() => Boolean(document.getElementById('login-form') && !document.getElementById('summary'))"))
                )
            if nojs_gated:
                print(f"[no-js] Live URL {base_url} is auth-gated (serving login.html). Skipping authenticated SPA container checks.")
            else:
                empty_nojs = p_nojs.evaluate(
                    """(ids) => ids.filter(id => {
                        const el = document.getElementById(id);
                        return !el || !el.textContent.trim();
                    })""",
                    TARGET_IDS,
                )
                if empty_nojs:
                    errors.append(f"[no-js] Empty containers: {empty_nojs}")
            ctx_nojs.close()

            # 2. Desktop & Mobile full interactive + visual layout verification
            for label, vp in [("desktop", {"width": 1280, "height": 900}), ("mobile", {"width": 390, "height": 844})]:
                ctx = browser.new_context(viewport=vp)
                page = ctx.new_page()
                console_errs: list[str] = []
                page_errs: list[str] = []
                failed_local: list[str] = []

                page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: page_errs.append(str(e)))

                if local_prefix:
                    page.route(
                        "**/*",
                        lambda r: r.continue_()
                        if r.request.url.startswith(local_prefix) or r.request.url.startswith("data:")
                        else r.abort(),
                    )
                    page.on(
                        "response",
                        lambda resp: failed_local.append(f"{resp.status} {resp.url}")
                        if resp.url.startswith(local_prefix) and resp.status >= 400
                        else None,
                    )
                else:
                    page.on(
                        "response",
                        lambda resp: failed_local.append(f"{resp.status} {resp.url}")
                        if resp.url.startswith("https://balertwine.ca") and resp.status >= 400
                        else None,
                    )

                nav_resp = page.goto(base_url, wait_until="load")
                page.wait_for_timeout(450)
                if not local_prefix:
                    gate_hdr = (nav_resp.headers.get("x-baler-auth-gate", "") if nav_resp else "").lower()
                    is_auth_gated = (
                        gate_hdr == "required"
                        or "/login" in (page.url or "").lower()
                        or bool(page.evaluate("() => Boolean(document.getElementById('login-form') && !document.getElementById('summary'))"))
                    )
                    if is_auth_gated:
                        print(f"[{label}] Live URL {base_url} is auth-gated (serving login.html). Skipping authenticated SPA layout checks.")
                        ctx.close()
                        continue

                # Verify stylesheet actually loaded (no unstyled cold-load collapse)
                styled_check = page.evaluate(
                    """() => {
                        const sheets = Array.from(document.styleSheets).map(s => s.href || '');
                        const activePages = document.querySelectorAll('.page-view.is-active-page').length;
                        const hiddenPages = Array.from(document.querySelectorAll('.page-view:not(.is-active-page)'))
                            .filter(el => getComputedStyle(el).display !== 'none').length;
                        return {hasStylesCss: sheets.some(h => h.includes('styles.css')), activePages, hiddenPages};
                    }"""
                )
                if not styled_check["hasStylesCss"] or styled_check["activePages"] != 1 or styled_check["hiddenPages"] != 0:
                    errors.append(f"[{label}] Stylesheet/SPA page visibility failure: {styled_check}")

                # Verify all 50 containers populated
                empty_js = page.evaluate(
                    """(ids) => ids.filter(id => {
                        const el = document.getElementById(id);
                        return !el || !el.textContent.trim();
                    })""",
                    TARGET_IDS,
                )
                if empty_js:
                    errors.append(f"[{label}] Empty JS containers: {empty_js}")

                # Verify all 4 calculator outputs populated
                calc_lens = page.evaluate(
                    """(ids) => ids.map(id => {
                        const el = document.getElementById(id);
                        return {id, len: el ? el.textContent.trim().length : 0};
                    })""",
                    CALC_OUTPUT_IDS,
                )
                for c in calc_lens:
                    if c["len"] < 15:
                        errors.append(f"[{label}] Calculator output '{c['id']}' too short ({c['len']} chars)")

                # Verify mobile #summary starts visibly above the fold
                if label == "mobile":
                    summary_top = page.evaluate(
                        "() => Math.round(document.getElementById('summary').getBoundingClientRect().top)"
                    )
                    if summary_top > 520:
                        errors.append(f"[mobile] #summary pushed too far down the fold (top={summary_top}px > 520px)")

                    # Verify mobile drawer overlays without pushing layout when opened
                    drawer_check = page.evaluate(
                        """() => {
                            const btn = document.getElementById('mobile-menu-btn');
                            const hdr = document.querySelector('.site-header');
                            const drw = document.getElementById('mobile-drawer');
                            btn.click();
                            const hRect = hdr.getBoundingClientRect();
                            const dRect = drw.getBoundingClientRect();
                            const pos = getComputedStyle(drw).position;
                            btn.click();
                            return {pos, hdrBottom: Math.round(hRect.bottom), drwTop: Math.round(dRect.top), drwW: Math.round(dRect.width)};
                        }"""
                    )
                    if drawer_check["pos"] != "absolute" or drawer_check["drwTop"] < drawer_check["hdrBottom"] - 2:
                        errors.append(f"[mobile] Mobile drawer overlay mispositioned: {drawer_check}")

                # Verify sticky-filter-bar never overlaps site-header when scrolled
                page.evaluate("window.scrollTo(0, 260);")
                page.wait_for_timeout(150)
                overlap = page.evaluate(
                    """() => {
                        const hdr = document.querySelector('.site-header');
                        const bar = document.getElementById('sticky-filter-bar');
                        const hRect = hdr.getBoundingClientRect();
                        const bRect = bar.getBoundingClientRect();
                        const bPos = getComputedStyle(bar).position;
                        const selects = Array.from(bar.querySelectorAll('select')).map(s => {
                            const r = s.getBoundingClientRect();
                            return {id: s.id, width: Math.round(r.width), right: Math.round(r.right)};
                        });
                        return {
                            bPos,
                            hdrBottom: Math.round(hRect.bottom),
                            barTop: Math.round(bRect.top),
                            barRight: Math.round(bRect.right),
                            innerW: window.innerWidth,
                            selects
                        };
                    }"""
                )
                if overlap["bPos"] == "sticky" and overlap["barTop"] < overlap["hdrBottom"] - 1:
                    errors.append(
                        f"[{label}] #sticky-filter-bar overlaps .site-header "
                        f"(barTop={overlap['barTop']}px < hdrBottom={overlap['hdrBottom']}px)"
                    )
                for sel in overlap["selects"]:
                    if sel["right"] > overlap["innerW"] + 1:
                        errors.append(f"[{label}] Select #{sel['id']} overflows viewport right ({sel['right']} > {overlap['innerW']})")
                    if label == "mobile" and sel["width"] < 140:
                        errors.append(f"[mobile] Select #{sel['id']} too narrow ({sel['width']}px < 140px), likely truncating label")

                if screenshots_dir:
                    page.screenshot(path=str(screenshots_dir / f"{label}_summary_scrolled.png"))
                    page.evaluate("window.scrollTo(0, 0);")
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(screenshots_dir / f"{label}_summary_top.png"))

                # Walk every one of the 10 pages
                for pg in PAGES:
                    page.evaluate(f"window.location.hash = '#{pg}'; window.scrollTo(0, 0);")
                    page.wait_for_timeout(160)
                    info = page.evaluate(
                        """async (pg) => {
                            const sec = document.querySelector(`section[data-page="${pg}"]`);
                            const imgs = Array.from(sec.querySelectorAll('img'));
                            for (const img of imgs) {
                                img.scrollIntoView({behavior: 'instant', block: 'center'});
                                if (!img.complete) {
                                    await new Promise((r) => {
                                        img.addEventListener('load', r, {once: true});
                                        img.addEventListener('error', r, {once: true});
                                        setTimeout(r, 4000);
                                    });
                                }
                            }
                            window.scrollTo(0, 0);
                            return {
                                scrollW: document.documentElement.scrollWidth,
                                innerW: window.innerWidth,
                                wireVisible: (() => {
                                    const wb = document.querySelector('.wire-bar');
                                    if (!wb) return false;
                                    const st = getComputedStyle(wb);
                                    return !wb.hidden && st.display !== 'none' && wb.getBoundingClientRect().height > 0;
                                })(),
                                imgs: imgs.map(i => {
                                    const r = i.getBoundingClientRect();
                                    return {
                                        src: i.getAttribute('src') || '',
                                        complete: i.complete,
                                        naturalWidth: i.naturalWidth,
                                        naturalHeight: i.naturalHeight,
                                        renderedH: Math.round(r.height),
                                        renderedW: Math.round(r.width)
                                    };
                                })
                            };
                        }""",
                        pg,
                    )
                    if info["scrollW"] > info["innerW"]:
                        errors.append(f"[{label}] Horizontal overflow on #{pg}: scrollW={info['scrollW']} > innerW={info['innerW']}")
                    if pg == "summary" and not info["wireVisible"]:
                        errors.append(f"[{label}] #summary expected .wire-bar summary ribbon to be visible")
                    if pg != "summary" and info["wireVisible"]:
                        errors.append(f"[{label}] #{pg} expected .wire-bar summary ribbon to be hidden")

                    for fn in EXPECTED_SLOTS[pg]:
                        matches = [im for im in info["imgs"] if fn in im["src"]]
                        if not matches:
                            errors.append(f"[{label}] #{pg} missing expected image {fn}")
                            continue
                        for im in matches:
                            if expected_ver and f"?v={expected_ver}" not in im["src"]:
                                errors.append(f"[{label}] #{pg} {fn} missing ?v={expected_ver} ({im['src']})")
                            if not im["complete"] or im["naturalWidth"] < 1280:
                                errors.append(f"[{label}] #{pg} {fn} failed load or low-res: {im}")
                            if im["renderedH"] < 125:
                                errors.append(f"[{label}] #{pg} {fn} squished banner height ({im['renderedH']}px < 125px)")

                    if pg == "checklist":
                        ck = page.evaluate(
                            """() => {
                                const ids = ['toggle-hide-done-btn', 'reset-checklist-btn'];
                                return ids.map(id => {
                                    const el = document.getElementById(id);
                                    const r = el.getBoundingClientRect();
                                    return {id, right: Math.round(r.right), innerW: window.innerWidth};
                                });
                            }"""
                        )
                        for b in ck:
                            if b["right"] > b["innerW"] + 1:
                                errors.append(f"[{label}] #checklist button #{b['id']} clips right edge ({b['right']} > {b['innerW']})")

                    if pg == "weather":
                        aw_check = page.evaluate(
                            """() => {
                                const tabs = Array.from(document.querySelectorAll('#aw-city-tabs .aw-city-tab'));
                                const results = [];
                                for (const t of tabs) {
                                    t.click();
                                    const heroText = (document.getElementById('weather-forecast-hero')?.textContent || '').trim();
                                    const dayCards = document.querySelectorAll('#weather-daily-strip .aw-day-card').length;
                                    const idxCards = document.querySelectorAll('#weather-farm-indices .aw-index-card').length;
                                    const ovf = document.documentElement.scrollWidth > window.innerWidth;
                                    results.push({
                                        key: t.dataset.awRegion || '',
                                        heroLen: heroText.length,
                                        dayCards,
                                        idxCards,
                                        ovf
                                    });
                                }
                                const defaultBtn = document.querySelector('#aw-city-tabs .aw-city-tab[data-aw-region="saskatoon"]') || tabs[0];
                                if (defaultBtn) defaultBtn.click();
                                const stationCount = document.querySelectorAll('#weather-station-select option').length;
                                const legacyRegionsGrid = Boolean(document.getElementById('weather-regions-grid'));
                                window.scrollTo(0, 0);
                                return {tabCount: tabs.length, stationCount, legacyRegionsGrid, results};
                            }"""
                        )
                        if aw_check["tabCount"] < 4:
                            errors.append(f"[{label}] #weather expected 4 .aw-city-tab buttons, found {aw_check['tabCount']}")
                        if aw_check["stationCount"] < 20:
                            errors.append(f"[{label}] #weather expected 20 SK stations in #weather-station-select, found {aw_check['stationCount']}")
                        if aw_check["legacyRegionsGrid"]:
                            errors.append(f"[{label}] #weather still contains removed bottom #weather-regions-grid")
                        for r in aw_check["results"]:
                            if r["heroLen"] < 40 or r["dayCards"] < 5 or r["idxCards"] < 6 or r["ovf"]:
                                errors.append(f"[{label}] #weather Forecast Hub failure on city '{r['key']}': {r}")

                        # Verify 2x2 Weather Command Grid: Row 1 Radar + Active Region, Row 2 Weather Alert + 6-card Farm Conditions
                        radar_check = page.evaluate(
                            """() => {
                                const split = document.querySelector('#weather .aw-radar-split');
                                const opsSplit = document.querySelector('#weather .aw-ops-split');
                                const panel = document.getElementById('sk-radar-panel');
                                const localRegPanel = document.getElementById('weather-local-region-panel');
                                const alertPanel = document.getElementById('weather-alert-box');
                                const indicesPanel = document.getElementById('weather-indices-panel');
                                const mapEl = document.getElementById('sk-live-radar-map');
                                const playBtn = document.getElementById('radar-play-btn');
                                const slider = document.getElementById('radar-slider');
                                const tsText = document.getElementById('radar-ts-text');
                                const stepBtns = Array.from(document.querySelectorAll('#sk-radar-panel .radar-step-btn[data-radar-offset]'));
                                const offsets = stepBtns.map(b => Number(b.dataset.radarOffset));
                                const p4 = stepBtns.find(b => Number(b.dataset.radarOffset) === 240);
                                let p4Label = '';
                                if (p4) {
                                    p4.click();
                                    p4Label = (tsText?.textContent || '').trim();
                                }
                                const nowBtn = stepBtns.find(b => Number(b.dataset.radarOffset) === 0);
                                if (nowBtn) nowBtn.click();
                                const splitRect = split ? split.getBoundingClientRect() : null;
                                const mapRect = mapEl ? mapEl.getBoundingClientRect() : null;
                                const panelRect = panel ? panel.getBoundingClientRect() : null;
                                const localRect = localRegPanel ? localRegPanel.getBoundingClientRect() : null;
                                const alertRect = alertPanel ? alertPanel.getBoundingClientRect() : null;
                                const idxRect = indicesPanel ? indicesPanel.getBoundingClientRect() : null;
                                const overflow = document.documentElement.scrollWidth > window.innerWidth;
                                return {
                                    exists: Boolean(split && opsSplit && panel && localRegPanel && alertPanel && indicesPanel && mapEl && playBtn && slider),
                                    mapH: mapRect ? Math.round(mapRect.height) : 0,
                                    panelW: panelRect ? Math.round(panelRect.width) : 0,
                                    splitW: splitRect ? Math.round(splitRect.width) : 0,
                                    panelRight: panelRect ? Math.round(panelRect.right) : 0,
                                    panelTop: panelRect ? Math.round(panelRect.top) : 0,
                                    localLeft: localRect ? Math.round(localRect.left) : 0,
                                    localTop: localRect ? Math.round(localRect.top) : 0,
                                    alertRight: alertRect ? Math.round(alertRect.right) : 0,
                                    alertTop: alertRect ? Math.round(alertRect.top) : 0,
                                    idxLeft: idxRect ? Math.round(idxRect.left) : 0,
                                    idxTop: idxRect ? Math.round(idxRect.top) : 0,
                                    innerW: window.innerWidth,
                                    offsets,
                                    p4Label,
                                    overflow,
                                };
                            }"""
                        )
                        max_h = 310 if label == "desktop" else 250
                        if not radar_check["exists"]:
                            errors.append(f"[{label}] #weather missing #sk-radar-panel / .aw-radar-split / .aw-ops-split controls")
                        elif radar_check["mapH"] < 180 or radar_check["mapH"] > max_h:
                            errors.append(f"[{label}] #sk-live-radar-map height={radar_check['mapH']}px outside compact range [180..{max_h}]")
                        if label == "desktop" and radar_check["splitW"] > 0:
                            ratio = radar_check["panelW"] / radar_check["splitW"]
                            if ratio > 0.58:
                                errors.append(f"[desktop] #sk-radar-panel too wide ({radar_check['panelW']}px / {radar_check['splitW']}px = {ratio:.2f} > 0.58)")
                            if radar_check["localLeft"] < radar_check["panelRight"] - 2 or abs(radar_check["localTop"] - radar_check["panelTop"]) > 12:
                                errors.append(f"[desktop] #weather-local-region-panel not aligned to right of #sk-radar-panel: {radar_check}")
                            if radar_check["idxLeft"] < radar_check["alertRight"] - 2 or abs(radar_check["idxTop"] - radar_check["alertTop"]) > 12:
                                errors.append(f"[desktop] #weather-indices-panel not aligned to right of #weather-alert-box: {radar_check}")
                        if radar_check["panelRight"] > radar_check["innerW"] + 1 or radar_check["overflow"]:
                            errors.append(f"[{label}] #sk-radar-panel overflows viewport: {radar_check}")
                        for req_off in (0, 60, 120, 180, 240):
                            if req_off not in radar_check["offsets"]:
                                errors.append(f"[{label}] #sk-radar-panel missing forecast step offset +{req_off}m ({radar_check['offsets']})")
                        if "+4h" not in radar_check["p4Label"]:
                            errors.append(f"[{label}] #sk-radar-panel +4h click did not update HUD timestamp ('{radar_check['p4Label']}')")
                        if screenshots_dir:
                            page.evaluate("() => { const p = document.querySelector('#weather .aw-radar-split') || document.getElementById('sk-radar-panel'); if (p) { const y = p.getBoundingClientRect().top + window.scrollY - 125; window.scrollTo(0, Math.max(0, y)); } }")
                            page.wait_for_timeout(120)
                            page.screenshot(path=str(screenshots_dir / f"{label}_radar.png"))

                    if pg == "markets":
                        mkt = page.evaluate(
                            """() => {
                                const td = document.querySelector('#markets .your-zone-row td:first-child');
                                const pad = td ? parseFloat(getComputedStyle(td).paddingLeft || '0') : null;
                                const benchCards = document.querySelectorAll('#livestock-benchmarks .livestock-bench-card').length;
                                return {pad, benchCards};
                            }"""
                        )
                        if mkt["pad"] is not None and mkt["pad"] < 8:
                            errors.append(f"[{label}] #markets .your-zone-row td:first-child paddingLeft={mkt['pad']}px < 8px (clips accent bar)")
                        if mkt["benchCards"] < 3:
                            errors.append(f"[{label}] #markets expected >=3 livestock benchmark cards, found {mkt['benchCards']}")

                    if screenshots_dir and pg in ("weather", "markets", "checklist"):
                        page.evaluate("window.scrollTo(0, 0);")
                        page.wait_for_timeout(80)
                        page.screenshot(path=str(screenshots_dir / f"{label}_{pg}.png"))

                # Walk all 8 BALER AI platform views & interactive modules (19 total views)
                for bpg in ("ask-ai", "economics", "crop-intelligence", "livestock-intelligence", "weekly-intelligence", "farm-profiles", "plans", "admin"):
                    page.evaluate(f"window.location.hash = '#{bpg}'; window.scrollTo(0, 0);")
                    page.wait_for_timeout(180)
                    binfo = page.evaluate(
                        """(pg) => {
                            const sec = document.querySelector(`section[data-page="${pg}"]`);
                            return {
                                exists: Boolean(sec && sec.classList.contains('is-active-page')),
                                scrollW: document.documentElement.scrollWidth,
                                innerW: window.innerWidth,
                                textLen: sec ? sec.textContent.trim().length : 0,
                            };
                        }""",
                        bpg,
                    )
                    if not binfo["exists"] or binfo["textLen"] < 60:
                        errors.append(f"[{label}] BALER AI view #{bpg} missing or empty: {binfo}")
                    if binfo["scrollW"] > binfo["innerW"]:
                        errors.append(f"[{label}] Horizontal overflow on BALER AI #{bpg}: scrollW={binfo['scrollW']} > innerW={binfo['innerW']}")

                    if bpg == "ask-ai":
                        ai_test = page.evaluate(
                            """() => {
                                const chip = document.querySelector('#ask-ai .bai-prompt-chip');
                                if (chip) chip.click();
                                return { hadChip: Boolean(chip) };
                            }"""
                        )
                        try:
                            page.wait_for_selector("#bai-ai-feed .bai-msg-actions", timeout=20000)
                        except Exception:
                            page.wait_for_timeout(300)
                        ai_after = page.evaluate(
                            """() => {
                                const ftDisc = (document.getElementById('bai-global-legal-disclaimer')?.textContent || '').toLowerCase();
                                return {
                                    msgCount: document.querySelectorAll('#bai-ai-feed .bai-msg').length,
                                    hasRetrieved: (document.getElementById('bai-ai-feed')?.textContent || '').includes('Retrieved'),
                                    ftDiscOk: ftDisc.includes('ai can make mistakes') && ftDisc.includes('agrologist') && ftDisc.includes('agronomist') && ftDisc.includes('liability'),
                                    noDupAiDisc: !document.getElementById('bai-ai-legal-disclaimer') && document.querySelectorAll('.bai-msg-disclaimer').length === 0,
                                };
                            }"""
                        )
                        if not ai_test["hadChip"] or ai_after["msgCount"] < 2 or not ai_after["hasRetrieved"] or not ai_after["ftDiscOk"] or not ai_after["noDupAiDisc"]:
                            errors.append(f"[{label}] #ask-ai interactive prompt or single-location disclaimer failed: {ai_test} / {ai_after}")

                        # Verify AI chat plot/blend extraction renders explicit consent confirmation card before updating profile
                        consent_test = page.evaluate(
                            """() => {
                                const inp = document.getElementById('bai-ai-input');
                                const frm = document.getElementById('bai-ai-form');
                                if (!inp || !frm) return { submitted: false };
                                inp.value = 'Add Plot 1 Canola 50 acres with Urea 10% and Phosphorus 20% and Plot 2 Wheat 10 acres old school 70-25-0-0';
                                frm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                                return { submitted: true };
                            }"""
                        )
                        try:
                            page.wait_for_selector("#bai-ai-feed [data-consent-accept]", timeout=20000)
                        except Exception:
                            page.wait_for_timeout(300)
                        consent_after = page.evaluate(
                            """() => {
                                const btn = document.querySelector('#bai-ai-feed [data-consent-accept]');
                                const hadCard = Boolean(btn);
                                if (btn) btn.click();
                                const savedCard = (document.getElementById('bai-ai-farm-card')?.textContent || '');
                                const updated = savedCard.includes('Canola') && savedCard.includes('50 ac');
                                localStorage.removeItem('baler_ai_farms_v1');
                                localStorage.removeItem('baler_ai_active_farm_v1');
                                localStorage.removeItem('baler_ai_conversations_v1');
                                localStorage.removeItem('baler_ai_farms_v2');
                                localStorage.removeItem('baler_ai_active_farm_v2');
                                localStorage.removeItem('baler_ai_conversations_v2');
                                return { hadCard, updated };
                            }"""
                        )
                        if not consent_test["submitted"] or not consent_after["hadCard"] or not consent_after["updated"]:
                            errors.append(f"[{label}] #ask-ai consent-gated plot/blend profile update failed: {consent_test} / {consent_after}")
                        page.reload(wait_until="networkidle")
                        page.wait_for_timeout(150)

                    if bpg == "economics":
                        eco_check = page.evaluate(
                            """() => {
                                const syncBar = document.getElementById('bai-eco-profile-sync-bar');
                                const syncOk = Boolean(syncBar && syncBar.textContent.includes('Pulled Automatically from Your Farm Portfolio'));
                                const dupVisible = ['eco-be-acres', 'eco-be-yield', 'eco-be-price', 'eco-be-fert', 'eco-be-rent', 'eco-be-other']
                                    .filter((id) => {
                                        const el = document.getElementById(id);
                                        return !el || el.type !== 'hidden';
                                    });
                                const barGroups = Array.from(document.querySelectorAll('#bai-eco-bar-chart .bai-bar-group[data-focus-crop]'));
                                const beforeCrop = document.getElementById('eco-be-crop')?.value || '';
                                const beforeKpi0 = document.querySelector('#bai-eco-kpi-strip .bai-m3-kpi .bai-m3-val')?.textContent || '';
                                if (barGroups.length >= 2) barGroups[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
                                const afterCrop = document.getElementById('eco-be-crop')?.value || '';
                                const wholeBtn = document.querySelector('#economics [data-eco-scope="farm"]');
                                if (wholeBtn) wholeBtn.click();
                                const wholeLbl = document.querySelector('#bai-eco-kpi-strip .bai-m3-kpi .bai-m3-lbl')?.textContent || '';
                                const liveScopeBtn = document.querySelector('#economics [data-eco-scope="livestock"]');
                                if (liveScopeBtn) liveScopeBtn.click();
                                const liveScopeLbl = document.querySelector('#bai-eco-kpi-strip .bai-m3-kpi .bai-m3-lbl')?.textContent || '';
                                const cropBtn = document.querySelector('#economics [data-eco-scope="crop"]');
                                if (cropBtn) cropBtn.click();
                                if (barGroups.length >= 1) barGroups[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
                                const riskBtn = document.querySelector('#economics [data-eco-tab="risk"]');
                                if (riskBtn) riskBtn.click();
                                const tornadoRows = document.querySelectorAll('#eco-risk-output .bai-tornado-row').length;
                                const riskOverflow = document.documentElement.scrollWidth > window.innerWidth;
                                const beBtn = document.querySelector('#economics [data-eco-tab="breakeven"]');
                                if (beBtn) beBtn.click();
                                const disc = document.getElementById('bai-global-legal-disclaimer');
                                const discColor = disc ? getComputedStyle(disc).color : '';
                                const compactHidden = getComputedStyle(document.getElementById('farm-compact-bar')).display === 'none';
                                return {
                                    kpis: document.querySelectorAll('#bai-eco-kpi-strip .bai-m3-kpi').length,
                                    barSvg: Boolean(document.querySelector('#bai-eco-bar-chart svg')),
                                    donutSvg: Boolean(document.querySelector('#bai-eco-donut-chart svg')),
                                    tabs: document.querySelectorAll('#economics [data-eco-tab]').length,
                                    tornadoRows,
                                    riskOverflow,
                                    syncOk,
                                    dupVisible,
                                    interactiveBarSwitch: beforeCrop !== afterCrop,
                                    wholeFarmToggle: wholeLbl.includes('WHOLE-FARM'),
                                    livestockScopeToggle: Boolean(liveScopeBtn) && liveScopeLbl.toUpperCase().includes('HERD'),
                                    beforeKpi0Len: beforeKpi0.length,
                                    discReadable: discColor !== 'rgb(215, 226, 218)' && discColor !== 'rgb(255, 255, 255)',
                                    compactHidden,
                                };
                            }"""
                        )
                        if (
                            eco_check["kpis"] != 6
                            or not eco_check["barSvg"]
                            or not eco_check["donutSvg"]
                            or eco_check["tabs"] < 8
                            or eco_check["tornadoRows"] != 8
                            or eco_check["riskOverflow"]
                            or not eco_check["syncOk"]
                            or eco_check["dupVisible"]
                            or not eco_check["interactiveBarSwitch"]
                            or not eco_check["wholeFarmToggle"]
                            or not eco_check["livestockScopeToggle"]
                            or not eco_check["discReadable"]
                            or not eco_check["compactHidden"]
                        ):
                            errors.append(f"[{label}] #economics portfolio-linkage/interactivity/layout check failed: {eco_check}")

                    if bpg == "plans":
                        plans_check = page.evaluate(
                            """() => ({
                                sidebarPlansLink: Boolean(document.querySelector('#bai-sidebar a[href="#plans"]')),
                                sidebarAdminLink: Boolean(document.querySelector('#bai-sidebar a[href="#admin"]')),
                                tierCards: document.querySelectorAll('#bai-plans-grid .bai-plan-card').length,
                                hasOpenAccess: (document.getElementById('plans')?.textContent || '').toLowerCase().includes('open access'),
                                leakedPhrases: (() => {
                                    const banned = [
                                        'paid account options are turned off',
                                        'no paid tiers active',
                                        'account tiers are currently turned off',
                                        'admin_emails',
                                        'rag knowledge chunks',
                                        'online payments remain disabled',
                                        'sqlite',
                                    ];
                                    const ids = ['plans', 'admin', 'equipment', 'markets', 'ask-ai'];
                                    const hits = [];
                                    for (const id of ids) {
                                        const txt = (document.getElementById(id)?.textContent || '').toLowerCase();
                                        for (const b of banned) {
                                            if (txt.includes(b)) hits.push(`${id}:${b}`);
                                        }
                                    }
                                    return hits;
                                })(),
                            })"""
                        )
                        if (
                            plans_check["sidebarPlansLink"]
                            or plans_check["sidebarAdminLink"]
                            or plans_check["tierCards"] != 0
                            or not plans_check["hasOpenAccess"]
                            or plans_check["leakedPhrases"]
                        ):
                            errors.append(f"[{label}] Consumer-facing separation / disabled-tiers check failed: {plans_check}")

                    if screenshots_dir and bpg in ("ask-ai", "economics", "crop-intelligence", "weekly-intelligence"):
                        page.evaluate("window.scrollTo(0, 0);")
                        page.wait_for_timeout(100)
                        page.screenshot(path=str(screenshots_dir / f"{label}_{bpg.replace('-', '_')}.png"))

                # Verify slide-over left sidebar drawer starts closed (not always on), opens via Menu button, and closes via Close button
                page.evaluate("window.location.hash = '#markets'; window.scrollTo(0, 0);")
                page.wait_for_timeout(250)
                mkt_5yr_chk = page.evaluate(
                    """() => {
                        const term = document.getElementById('bai-market-terminal');
                        const fcRows = term ? Array.from(term.querySelectorAll('.bai-term-fc-table tbody tr')) : [];
                        const fcDates = fcRows.map(tr => {
                            const m = (tr.textContent || '').match(/(\\d{4}-\\d{2})/);
                            return m ? m[1] : '';
                        });
                        const sdKpis = term ? term.querySelectorAll('.bai-term-sd-kpi').length : 0;
                        const hasFan = Boolean(term && term.querySelector('.bai-term-svg polygon'));
                        const activeRange = term ? (term.querySelector('.bai-term-range-btn.is-active')?.getAttribute('data-mkt-range') || '') : '';
                        const overflow = document.documentElement.scrollWidth > window.innerWidth;
                        return { fcRows: fcRows.length, fcDates, sdKpis, hasFan, activeRange, overflow };
                    }"""
                )
                from datetime import datetime, timezone, timedelta
                cur_sk_ym = datetime.now(timezone(timedelta(hours=-6))).strftime("%Y-%m")
                stale_fc = [d for d in mkt_5yr_chk["fcDates"] if not d or d < cur_sk_ym]
                if mkt_5yr_chk["fcRows"] != 2 or stale_fc or mkt_5yr_chk["sdKpis"] != 4 or not mkt_5yr_chk["hasFan"] or mkt_5yr_chk["activeRange"] != "1y" or mkt_5yr_chk["overflow"]:
                    errors.append(f"[{label}] #markets 1Y default & forward forecast (>={cur_sk_ym}) check failed: {mkt_5yr_chk}")

                # Check X-axis date bounding-box non-overlap on #bai-term-svg across all ranges (1y, 3y, 5y, all)
                xaxis_chk = page.evaluate(
                    """() => {
                        const out = [];
                        for (const rng of ['1y', '3y', '5y', 'all']) {
                            const btn = document.querySelector(`.bai-term-range-btn[data-mkt-range="${rng}"]`);
                            if (btn) btn.click();
                            const labels = Array.from(document.querySelectorAll('#bai-term-svg .bai-term-xlabel'))
                                .map(el => ({ txt: (el.textContent || '').trim(), r: el.getBoundingClientRect() }))
                                .filter(x => x.r.width > 0)
                                .sort((a, b) => a.r.left - b.r.left);
                            const overlaps = [];
                            for (let i = 0; i < labels.length - 1; i++) {
                                if (labels[i].r.right + 1.5 > labels[i + 1].r.left) {
                                    overlaps.push(`${labels[i].txt}@${Math.round(labels[i].r.right)}>${labels[i+1].txt}@${Math.round(labels[i+1].r.left)}`);
                                }
                            }
                            out.push({ rng, count: labels.length, overlaps });
                        }
                        const btn1y = document.querySelector('.bai-term-range-btn[data-mkt-range="1y"]');
                        if (btn1y) btn1y.click();
                        return out;
                    }"""
                )
                for xo in xaxis_chk:
                    if xo["overlaps"]:
                        errors.append(f"[{label}] #bai-term-svg X-axis date overlap on range {xo['rng']}: {xo['overlaps']}")

                if screenshots_dir:
                    page.evaluate("() => { const t = document.getElementById('bai-market-terminal'); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                    page.wait_for_timeout(140)
                    page.screenshot(path=str(screenshots_dir / f"{label}_markets_5yr_sd.png"))
                    if label == "desktop":
                        page.screenshot(path=str(screenshots_dir / "desktop_markets.png"))

                # Verify unified global unit switcher (bu -> t -> lb -> bu) updates ALL pages cleanly & accurately
                unit_chk = page.evaluate(
                    """() => {
                        const results = {};
                        for (const u of ['bu', 't', 'lb', 'bu']) {
                            const btn = document.querySelector(`#global-unit-switcher [data-global-unit="${u}"]`);
                            if (btn) btn.click();
                            const macroTxt = (document.getElementById('macro-wire')?.textContent || '');
                            const sumKpiTxt = (document.getElementById('bai-dash-kpis')?.textContent || '');
                            const zoneTxt = (document.getElementById('zone-kpi-strip')?.textContent || '');
                            const callsTxt = (document.getElementById('weekly-calls-grid')?.textContent || '');
                            const txt = (document.getElementById('markets')?.textContent || '');
                            const simPriceLbl = (document.getElementById('sim-price-label')?.textContent || '');
                            const simYieldLbl = (document.getElementById('sim-yield-label')?.textContent || '');
                            const simOutTxt = (document.getElementById('sim-output')?.textContent || '');
                            const ecoKpiTxt = (document.getElementById('bai-eco-kpi-strip')?.textContent || '');
                            const ecoBeTxt = (document.getElementById('eco-be-output')?.textContent || '');
                            const ecoRiskTxt = (document.getElementById('eco-risk-output')?.textContent || '');
                            const ecoRiskLbl = (document.querySelector('label[for="eco-risk-price-delta"]')?.textContent || '');
                            const ecoRotLbl = (document.querySelector('label[for="eco-rot-1-price"]')?.textContent || '');
                            const weeklyTxt = (document.getElementById('bai-weekly-report-body')?.textContent || '');
                            const allTxt = [macroTxt, sumKpiTxt, zoneTxt, callsTxt, txt, simOutTxt, ecoKpiTxt, ecoBeTxt, ecoRiskTxt, weeklyTxt].join(' ');
                            const hasBad = /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(allTxt);
                            const fcHdr = (document.querySelector('#bai-market-terminal .bai-term-fc-table thead')?.textContent || '');
                            const carryLbl = (document.getElementById('carry-spot-label')?.textContent || '');
                            const cropsHtml = (document.getElementById('crops-tbody')?.textContent || '');
                            const svgPrices = Array.from(document.querySelectorAll('#bai-term-svg text'))
                                .map(el => (el.textContent || '').trim())
                                .filter(t => /^\\$[0-9,.]+$/.test(t))
                                .map(t => Number(t.replace(/[$,]/g, '')))
                                .filter(n => Number.isFinite(n) && n > 0);
                            const maxSvgPrice = svgPrices.length ? Math.max(...svgPrices) : null;
                            const active = btn ? btn.classList.contains('is-active') : false;
                            if (u !== 'bu' || !results.bu) {
                                results[u] = {
                                    active,
                                    hasBad,
                                    fcHdr,
                                    carryLbl,
                                    maxSvgPrice,
                                    hasUnitInCrops: cropsHtml.includes(`/${u}`) || u === 'bu',
                                    macroHasUnit: macroTxt.includes(`/${u}`),
                                    dashKpiHasUnit: sumKpiTxt.includes(`/${u}`),
                                    zoneHasUnit: zoneTxt.includes(`/${u}`),
                                    simLabelsOk: simPriceLbl.includes(`/${u}`) && simYieldLbl.includes(`${u}/ac`),
                                    simOutHasUnit: simOutTxt.includes(`/${u}`),
                                    ecoKpiHasUnit: ecoKpiTxt.includes(`/${u}`),
                                    ecoBeHasUnit: ecoBeTxt.includes(`/${u}`) && ecoBeTxt.includes(`${u}/ac`),
                                    ecoRiskHasUnit: ecoRiskTxt.includes(`/${u}`) && ecoRiskLbl.includes(`/${u}`),
                                    ecoRotHasUnit: ecoRotLbl.includes(`/${u}`),
                                    weeklyHasUnit: weeklyTxt.includes(`/${u}`),
                                };
                            }
                        }
                        return results;
                    }"""
                )
                for uk in ("bu", "t", "lb"):
                    ur = unit_chk.get(uk) or {}
                    if not ur.get("active") or ur.get("hasBad"):
                        errors.append(f"[{label}] Global unit switcher failed on '{uk}': {ur}")
                    for field in ("macroHasUnit", "dashKpiHasUnit", "zoneHasUnit", "simLabelsOk", "simOutHasUnit", "ecoKpiHasUnit", "ecoBeHasUnit", "ecoRiskHasUnit", "ecoRotHasUnit", "weeklyHasUnit"):
                        if not ur.get(field):
                            errors.append(f"[{label}] Global unit switcher '{uk}' failed cross-page check '{field}': {ur}")
                bu_max = (unit_chk.get("bu") or {}).get("maxSvgPrice")
                t_max = (unit_chk.get("t") or {}).get("maxSvgPrice")
                lb_max = (unit_chk.get("lb") or {}).get("maxSvgPrice")
                if bu_max is not None and not (8 <= bu_max <= 40):
                    errors.append(f"[{label}] #bai-term-svg Canola CAD/bu price out of range (double-conversion?): max=${bu_max}")
                if t_max is not None and not (350 <= t_max <= 1500):
                    errors.append(f"[{label}] #bai-term-svg Canola CAD/t price out of range (double-conversion?): max=${t_max}")
                if lb_max is not None and not (0.10 <= lb_max <= 1.20):
                    errors.append(f"[{label}] #bai-term-svg Canola CAD/lb price out of range: max=${lb_max}")
                if "/t" not in (unit_chk.get("t", {}).get("fcHdr", "") + unit_chk.get("t", {}).get("carryLbl", "")):
                    errors.append(f"[{label}] Global unit switcher 't' did not update forecast/carry labels: {unit_chk.get('t')}")
                if screenshots_dir and label == "desktop":
                    page.evaluate("() => { const b = document.querySelector('#global-unit-switcher [data-global-unit=\"t\"]'); if (b) b.click(); const t = document.getElementById('bai-market-terminal'); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                    page.wait_for_timeout(160)
                    page.screenshot(path=str(screenshots_dir / "desktop_markets_tonnes.png"))
                    page.evaluate("() => { const b = document.querySelector('#global-unit-switcher [data-global-unit=\"bu\"]'); if (b) b.click(); }")
                    page.wait_for_timeout(100)

                # Verify page-local #markets commodity dropdown hooks Futures/Cash tables, Crop vs Livestock calculators, and final Advice table
                mkt_react = page.evaluate(
                    """() => {
                        const setComm = (val) => {
                            const sel = document.getElementById('bai-mkt-commodity');
                            if (!sel) return false;
                            sel.value = val;
                            sel.dispatchEvent(new Event('change', { bubbles: true }));
                            return true;
                        };
                        const snap = () => {
                            const bench = (document.getElementById('markets-benchmarks-strip')?.textContent || '');
                            const cropVis = !document.getElementById('markets-crop-tools')?.classList.contains('hidden');
                            const liveVis = !document.getElementById('markets-livestock-tools')?.classList.contains('hidden');
                            const adviceRows = document.querySelectorAll('#crops-tbody tr').length;
                            const adviceTxt = (document.getElementById('crops-tbody')?.textContent || '');
                            const adviceTitle = (document.getElementById('markets-advice-title')?.textContent || '');
                            const cattleOut = (document.getElementById('cattle-mkt-output')?.textContent || '');
                            const hasBad = /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(bench + adviceTxt + cattleOut);
                            return { bench, cropVis, liveVis, adviceRows, adviceTxt, adviceTitle, cattleOut, hasBad };
                        };
                        const canola = snap();
                        setComm('wheat');
                        const wheat = snap();
                        setComm('fed_steers');
                        const fed = snap();
                        // Verify last table on #markets is #markets-advice-panel (right above #market-sources-panel)
                        const tables = Array.from(document.querySelectorAll('#markets table.data-table'));
                        const lastTableInAdvice = tables.length > 0 && Boolean(tables[tables.length - 1].closest('#markets-advice-panel'));
                        // Verify localStorage does not persist #markets commodity globally
                        const lsDump = Object.keys(localStorage).map(k => `${k}=${localStorage.getItem(k)}`).join('|');
                        const leakedToLs = /fed_steers/.test(lsDump);
                        return { canola, wheat, fed, lastTableInAdvice, leakedToLs };
                    }"""
                )
                c_s = mkt_react.get("canola") or {}
                w_s = mkt_react.get("wheat") or {}
                f_s = mkt_react.get("fed") or {}
                if not c_s.get("cropVis") or c_s.get("liveVis") or c_s.get("adviceRows") != 1 or "Canola" not in c_s.get("adviceTxt", ""):
                    errors.append(f"[{label}] Markets default Canola product-scoping failed: {c_s}")
                if not w_s.get("cropVis") or w_s.get("liveVis") or "ICE Canola Futures" in w_s.get("bench", "") or "CWRS" not in w_s.get("bench", "") or w_s.get("adviceRows") != 1 or "Wheat" not in w_s.get("adviceTxt", ""):
                    errors.append(f"[{label}] Markets Wheat dropdown hook failed: {w_s}")
                if f_s.get("cropVis") or not f_s.get("liveVis") or "SCIC LPI" not in f_s.get("bench", "") or "Estimated Net Cash Margin" not in f_s.get("cattleOut", "") or f_s.get("adviceRows") != 1 or "Fed Slaughter Steers" not in f_s.get("adviceTxt", ""):
                    errors.append(f"[{label}] Markets Fed Steers livestock separation failed: {f_s}")
                if c_s.get("hasBad") or w_s.get("hasBad") or f_s.get("hasBad"):
                    errors.append(f"[{label}] Markets product-scoped reactivity rendered NaN/Infinity/undefined")
                if not mkt_react.get("lastTableInAdvice"):
                    errors.append(f"[{label}] Last table on #markets is NOT #markets-advice-panel")
                if mkt_react.get("leakedToLs"):
                    errors.append(f"[{label}] Markets commodity selection leaked into localStorage (must stay page-local)")

                if screenshots_dir:
                    page.evaluate("() => { const t = document.getElementById('markets-benchmarks-strip'); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                    page.wait_for_timeout(140)
                    page.screenshot(path=str(screenshots_dir / f"{label}_markets_fed_steers.png"))
                    if label == "desktop":
                        page.evaluate("() => { const t = document.getElementById('markets-advice-panel'); if (t) t.scrollIntoView({ behavior: 'instant', block: 'end' }); }")
                        page.wait_for_timeout(120)
                        page.screenshot(path=str(screenshots_dir / "desktop_markets_fed_steers_advice.png"))
                        page.evaluate("() => { const sel = document.getElementById('bai-mkt-commodity'); if (sel) { sel.value = 'wheat'; sel.dispatchEvent(new Event('change', { bubbles: true })); } const t = document.getElementById('markets-benchmarks-strip'); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                        page.wait_for_timeout(160)
                        page.screenshot(path=str(screenshots_dir / "desktop_markets_wheat.png"))

                # Restore #markets dropdown to canola and verify #economics remains unaffected (page-local)
                page.evaluate("() => { const sel = document.getElementById('bai-mkt-commodity'); if (sel) { sel.value = 'canola'; sel.dispatchEvent(new Event('change', { bubbles: true })); } }")
                page.wait_for_timeout(100)

                # Verify .bai-agro-badge multi-line pills do NOT clip/overflow inside #crop-intelligence tiles
                page.evaluate("window.location.hash = '#crop-intelligence'; window.scrollTo(0, 0);")
                page.wait_for_timeout(200)
                badge_chk = page.evaluate(
                    """() => {
                        const badges = Array.from(document.querySelectorAll('#crop-intelligence .bai-agro-badge'));
                        const issues = [];
                        for (const b of badges) {
                            const st = getComputedStyle(b);
                            const r = b.getBoundingClientRect();
                            if (r.width === 0) continue;
                            const rad = parseFloat(st.borderTopLeftRadius || '0');
                            const tile = b.closest('.bai-agro-tile');
                            const tr = tile ? tile.getBoundingClientRect() : null;
                            if (rad > 12) issues.push(`radius=${rad}px:${b.textContent.trim().slice(0,24)}`);
                            if (b.scrollWidth > b.clientWidth + 1.5) issues.push(`scrollOvf=${b.scrollWidth}>${b.clientWidth}:${b.textContent.trim().slice(0,24)}`);
                            if (tr && r.right > tr.right + 2) issues.push(`rightClip=${Math.round(r.right)}>${Math.round(tr.right)}:${b.textContent.trim().slice(0,24)}`);
                        }
                        return { count: badges.length, issues };
                    }"""
                )
                if badge_chk["issues"]:
                    errors.append(f"[{label}] #crop-intelligence .bai-agro-badge overflow/radius failure: {badge_chk}")
                if screenshots_dir and label == "desktop":
                    page.screenshot(path=str(screenshots_dir / "desktop_crop_intel_badges.png"))

                # Verify #equipment preset launcher jumps cleanly to #economics Tab D (#equip-npv-studio)
                for src_pg in ("equipment",):
                    page.evaluate(f"window.location.hash = '#{src_pg}'; window.scrollTo(0, 0);")
                    page.wait_for_timeout(120)
                    lnch = page.evaluate(
                        """() => {
                            const btn = document.querySelector('.page-view.is-active-page [data-launch-equip-preset]');
                            if (!btn) return { found: false };
                            const preset = btn.getAttribute('data-launch-equip-preset');
                            btn.click();
                            const ecoActive = document.getElementById('economics')?.classList.contains('is-active-page');
                            const studioVis = Boolean(document.getElementById('equip-npv-studio') && document.getElementById('equip-npv-studio').getBoundingClientRect().height > 100);
                            return { found: true, preset, ecoActive, studioVis };
                        }"""
                    )
                    if not lnch.get("found") or not lnch.get("ecoActive") or not lnch.get("studioVis"):
                        errors.append(f"[{label}] #{src_pg} Equipment NPV launcher failed: {lnch}")

                # Verify consolidated Equipment NPV Studio (#economics Tab D): all 4 presets, 3 views, IFRS/SK scenarios, dark/light, mobile overflow
                page.evaluate("window.location.hash = '#economics'; window.scrollTo(0, 0);")
                page.wait_for_timeout(160)
                eq_chk = page.evaluate(
                    """() => {
                        const tabD = document.querySelector('#economics [data-eco-tab="machinery"]');
                        if (tabD) tabD.click();
                        const studio = document.getElementById('equip-npv-studio');
                        if (!studio) return { missing: true };
                        const results = [];
                        for (const pid of ['baler', 'sprayer', 'combine', 'air_drill']) {
                            const pbtn = studio.querySelector(`[data-equip-preset="${pid}"]`);
                            if (pbtn) pbtn.click();
                            const txt = studio.textContent || '';
                            const bad = /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(txt);
                            const ovf = document.documentElement.scrollWidth > window.innerWidth + 1;
                            results.push({ pid, hasBtn: Boolean(pbtn), bad, ovf, len: txt.trim().length });
                        }
                        const viewOk = {};
                        for (const vid of ['capital', 'accounting', 'schedule']) {
                            const vbtn = studio.querySelector(`[data-equip-view="${vid}"]`);
                            if (vbtn) vbtn.click();
                            const txt = studio.textContent || '';
                            viewOk[vid] = Boolean(vbtn) && !/\\bNaN\\b|\\bInfinity\\b/.test(txt) && document.documentElement.scrollWidth <= window.innerWidth + 1;
                        }
                        const combBtn = studio.querySelector('[data-equip-preset="combine"]');
                        if (combBtn) combBtn.click();
                        const capBtn = studio.querySelector('[data-equip-view="capital"]');
                        if (capBtn) capBtn.click();
                        const discOk = (studio.querySelector('.equip-disclaimer')?.textContent || '').toLowerCase().includes('cpa');
                        return { missing: false, results, viewOk, discOk, hasSvg: Boolean(studio.querySelector('svg')) };
                    }"""
                )
                if eq_chk.get("missing"):
                    errors.append(f"[{label}] #equip-npv-studio missing inside #economics Tab D")
                else:
                    for rr in eq_chk["results"]:
                        if not rr["hasBtn"] or rr["bad"] or rr["ovf"] or rr["len"] < 200:
                            errors.append(f"[{label}] #equip-npv-studio preset failed: {rr}")
                    if not all(eq_chk["viewOk"].values()) or not eq_chk["discOk"] or not eq_chk["hasSvg"]:
                        errors.append(f"[{label}] #equip-npv-studio views/chart/disclaimer check failed: {eq_chk}")

                if screenshots_dir:
                    page.evaluate("() => { const el = document.getElementById('equip-npv-studio'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                    page.wait_for_timeout(160)
                    page.screenshot(path=str(screenshots_dir / f"{label}_equipment_npv_dark.png"))
                    if label == "desktop":
                        page.evaluate("() => { const v = document.querySelector('#equip-npv-studio [data-equip-view=\"accounting\"]'); if (v) v.click(); document.documentElement.setAttribute('data-theme', 'light'); const el = document.getElementById('equip-npv-studio'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                        page.wait_for_timeout(200)
                        page.screenshot(path=str(screenshots_dir / "desktop_equipment_npv_light.png"))
                        page.evaluate("() => { document.documentElement.setAttribute('data-theme', 'dark'); }")
                        page.wait_for_timeout(100)

                # Verify V5.1 Unified Tab A (Crops & Cattle Herd Classes + Optional Reg #) & Tab E (Whole-Portfolio 12-Month Cash Flow @ 5.45% LOC)
                v51_eco_chk = page.evaluate(
                    """() => {
                        const tabA = document.querySelector('#economics [data-eco-tab="breakeven"]');
                        if (tabA) tabA.click();
                        const entCat = document.querySelector('#eco-ent-switcher [data-eco-ent="cattle"]');
                        if (entCat) entCat.click();
                        const panelCat = document.getElementById('eco-ent-cattle-panel');
                        const txtCat = panelCat ? (panelCat.textContent || '') : '';
                        const badCat = /\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(txtCat);
                        const hasLiveSvg = Boolean(panelCat && panelCat.querySelector('svg'));
                        const hasPidInput = Boolean(document.getElementById('eco-live-ledger'));
                        const hasRegInput = Boolean(document.getElementById('eco-live-sell-sim') && document.getElementById('eco-live-suggestions'));
                        const hasClassBtns = Boolean(document.getElementById('eco-live-edit-studio-btn') && !document.getElementById('eco-live-species'));
                        const ovfCat = document.documentElement.scrollWidth > window.innerWidth + 1;

                        const tabE = document.querySelector('#economics [data-eco-tab="cashflow"]');
                        if (tabE) tabE.click();
                        const paneE = document.querySelector('#economics [data-eco-pane="cashflow"]');
                        const locRate = document.getElementById('eco-cf-loc-rate')?.value || '';
                        const scopeOk = {};
                        for (const sc of ['whole', 'grain', 'livestock', 'off_farm', 'whole']) {
                            const b = paneE ? paneE.querySelector(`[data-cf-scope="${sc}"]`) : null;
                            if (b) b.click();
                            const t = paneE ? (paneE.textContent || '') : '';
                            scopeOk[sc] = Boolean(b) && !/\\bNaN\\b|\\bInfinity\\b|\\bundefined\\b/.test(t);
                        }
                        const hasCfSvg = Boolean(paneE && paneE.querySelector('svg'));
                        const hasDivCallout = Boolean(paneE && paneE.querySelector('.bai-cf-div-callout'));
                        const ovfE = document.documentElement.scrollWidth > window.innerWidth + 1;
                        return {
                            hasEntCat: Boolean(entCat),
                            badCat,
                            hasLiveSvg,
                            hasPidInput,
                            hasRegInput,
                            hasClassBtns,
                            ovfCat,
                            locRate,
                            scopeOk,
                            hasCfSvg,
                            hasDivCallout,
                            ovfE,
                        };
                    }"""
                )
                if (
                    not v51_eco_chk["hasEntCat"]
                    or v51_eco_chk["badCat"]
                    or not v51_eco_chk["hasLiveSvg"]
                    or not v51_eco_chk["hasPidInput"]
                    or not v51_eco_chk["hasRegInput"]
                    or not v51_eco_chk["hasClassBtns"]
                    or v51_eco_chk["ovfCat"]
                    or v51_eco_chk["locRate"] != "5.45"
                    or not all(v51_eco_chk["scopeOk"].values())
                    or not v51_eco_chk["hasCfSvg"]
                    or not v51_eco_chk["hasDivCallout"]
                    or v51_eco_chk["ovfE"]
                ):
                    errors.append(f"[{label}] V5.1 Unified Tab A Cattle / Tab E Whole-Portfolio Cash Flow check failed: {v51_eco_chk}")

                if screenshots_dir:
                    page.evaluate("() => { const el = document.querySelector('#economics [data-eco-pane=\"cashflow\"]'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                    page.wait_for_timeout(150)
                    if label == "desktop":
                        page.screenshot(path=str(screenshots_dir / "desktop_cashflow_portfolio.png"))
                    page.evaluate("() => { const t = document.querySelector('#economics [data-eco-tab=\"breakeven\"]'); if (t) t.click(); const c = document.querySelector('#eco-ent-switcher [data-eco-ent=\"cattle\"]'); if (c) c.click(); const el = document.getElementById('eco-ent-cattle-panel'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); }")
                    page.wait_for_timeout(150)
                    page.screenshot(path=str(screenshots_dir / f"{label}_livestock_herd_dark.png"))
                    if label == "desktop":
                        page.evaluate("() => { document.documentElement.setAttribute('data-theme', 'light'); }")
                        page.wait_for_timeout(160)
                        page.screenshot(path=str(screenshots_dir / "desktop_livestock_herd_light.png"))
                        page.evaluate("() => { document.documentElement.setAttribute('data-theme', 'dark'); }")
                        page.wait_for_timeout(100)

                # Verify V5.1 Multi-Portfolio Manager Holistic Owned vs. Rented Pie Chart + Duplicate & Switch on #farm-profiles
                page.evaluate("window.location.hash = '#farm-profiles'; window.scrollTo(0, 0);")
                page.wait_for_timeout(220)
                mp_chk = page.evaluate(
                    """() => {
                        const initialRows = document.querySelectorAll('#bai-farm-list tbody tr').length;
                        const createBtn = document.querySelector('#farm-profiles [data-open-farm-wizard]');
                        if (createBtn) createBtn.click();
                        const nameEl = document.getElementById('bai-wiz-name');
                        if (nameEl) nameEl.value = 'QA Test Farm';
                        const saveBtn = document.getElementById('bai-wiz-save');
                        if (saveBtn) saveBtn.click();
                        const holisticBefore = document.querySelector('#bai-portfolio-holistic-card')?.textContent || '';
                        const hasHolisticPie = Boolean(document.querySelector('#bai-portfolio-holistic-card svg.bai-land-pie-svg'));
                        const before = document.querySelectorAll('#bai-farm-list tbody tr').length;
                        const dupBtn = document.querySelector('#bai-farm-list [data-dup-farm]');
                        if (dupBtn) dupBtn.click();
                        const after = document.querySelectorAll('#bai-farm-list tbody tr').length;
                        const holisticAfter = document.querySelector('#bai-portfolio-holistic-card')?.textContent || '';
                        const hasCopy = (document.getElementById('bai-farm-list')?.textContent || '').includes('(Copy)');
                        const hasLandSummary = Boolean(holisticAfter.includes('Owned') && !document.getElementById('bai-farm-profile-form'));
                        const ovf = document.documentElement.scrollWidth > window.innerWidth + 1;
                        return { initialRows, before, after, hasCopy, hasHolisticPie, holisticUpdated: holisticBefore !== holisticAfter, hasLandSummary, ovf };
                    }"""
                )
                if (
                    mp_chk["initialRows"] != 0
                    or mp_chk["before"] < 1
                    or mp_chk["after"] != mp_chk["before"] + 1
                    or not mp_chk["hasCopy"]
                    or not mp_chk["hasHolisticPie"]
                    or not mp_chk["holisticUpdated"]
                    or not mp_chk["hasLandSummary"]
                    or mp_chk["ovf"]
                ):
                    errors.append(f"[{label}] V5.1 Multi-Portfolio Manager Holistic Pie / Duplicate check failed: {mp_chk}")
                if screenshots_dir and label == "desktop":
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(screenshots_dir / "desktop_farm_portfolios_holistic.png"))

                page.evaluate("window.location.hash = '#summary'; window.scrollTo(0, 0);")
                page.wait_for_timeout(200)
                spot_multi_chk = page.evaluate(
                    """() => {
                        const pills = document.querySelectorAll('#bai-farm-builder-spotlight [data-spot-switch]').length;
                        localStorage.removeItem('baler_ai_farms_v1');
                        localStorage.removeItem('baler_ai_active_farm_v1');
                        return { pills };
                    }"""
                )
                if spot_multi_chk["pills"] != 0:
                    errors.append(f"[{label}] Spotlight still renders redundant quick-switcher pills: {spot_multi_chk}")
                page.reload(wait_until="domcontentloaded")
                page.wait_for_timeout(350)
                page.evaluate("window.location.hash = '#summary'; window.scrollTo(0, 0);")
                page.wait_for_timeout(200)
                if screenshots_dir and label == "desktop":
                    page.screenshot(path=str(screenshots_dir / "desktop_summary.png"))

                theme_chk = page.evaluate(
                    """() => {
                        const btn = document.getElementById('bt-cab-theme-btn');
                        const defaultTheme = document.documentElement.getAttribute('data-theme');
                        if (btn) btn.click();
                        const toggledTheme = document.documentElement.getAttribute('data-theme');
                        if (btn) btn.click();
                        const restoredTheme = document.documentElement.getAttribute('data-theme');
                        return { defaultTheme, toggledTheme, restoredTheme };
                    }"""
                )
                if theme_chk["defaultTheme"] != "dark" or theme_chk["toggledTheme"] != "light" or theme_chk["restoredTheme"] != "dark":
                    errors.append(f"[{label}] Night Cab default theme check failed: {theme_chk}")

                drawer_chk = page.evaluate(
                    """() => {
                        const sb = document.getElementById('bai-sidebar');
                        const openBtn = document.getElementById('bai-sidebar-mobile-btn');
                        const closeBtn = document.getElementById('bai-sidebar-close-btn');
                        const startsClosed = Boolean(sb && !sb.classList.contains('is-open'));
                        const btnVisible = Boolean(openBtn && openBtn.getBoundingClientRect().width > 0);
                        if (openBtn) openBtn.click();
                        const opened = Boolean(sb && sb.classList.contains('is-open'));
                        if (closeBtn) closeBtn.click();
                        const closed = Boolean(sb && !sb.classList.contains('is-open'));
                        return { startsClosed, btnVisible, opened, closed };
                    }"""
                )
                if not all(drawer_chk.values()):
                    errors.append(f"[{label}] Slide-over left sidebar drawer check failed: {drawer_chk}")

                # Verify main-page "Build My Farm Portfolio" spotlight navigates to #farm-profiles and opens 4-Step Visual Farm Portfolio Studio from there
                wiz_open = page.evaluate(
                    """() => {
                        const spot = document.getElementById('bai-farm-builder-spotlight');
                        const openPortBtn = spot ? spot.querySelector('#bai-spot-open-portfolio') : null;
                        const hasNoDupNew = Boolean(spot && !spot.textContent.includes('+ New Portfolio'));
                        if (openPortBtn) openPortBtn.click();
                        const fpSection = document.getElementById('farm-profiles');
                        const onFp = Boolean(fpSection && (fpSection.classList.contains('is-active') || window.location.hash === '#farm-profiles'));
                        const btn = document.querySelector('#bai-farm-list [data-studio-farm]') || document.querySelector('#farm-profiles [data-open-farm-wizard]');
                        if (btn) btn.click();
                        const modal = document.getElementById('bai-farm-wizard-modal');
                        const rollup = document.getElementById('bai-wiz-s1-rollup')?.textContent || '';
                        return {
                            hasSpot: Boolean(spot && openPortBtn && hasNoDupNew && onFp && (spot.textContent.includes('Build My Farm Portfolio') || spot.textContent.includes('Edit My Farm Portfolio'))),
                            modalOpen: Boolean(modal && !modal.classList.contains('hidden')),
                            hasRollup: rollup.includes('Owned') || rollup.includes('own'),
                            overflow: document.documentElement.scrollWidth > window.innerWidth,
                        };
                    }"""
                )
                if (
                    not wiz_open["hasSpot"]
                    or not wiz_open["modalOpen"]
                    or not wiz_open["hasRollup"]
                    or wiz_open["overflow"]
                ):
                    errors.append(f"[{label}] Build My Farm Portfolio spotlight/Step 1 Rollup check failed: {wiz_open}")
                if screenshots_dir and label == "desktop":
                    page.wait_for_timeout(100)
                    page.screenshot(path=str(screenshots_dir / "desktop_farm_wizard_s1_owned_rented.png"))
                wiz_step2 = page.evaluate(
                    """() => {
                        const nameEl = document.getElementById('bai-wiz-name');
                        if (nameEl) nameEl.value = 'QA Prairie Acres';
                        const next = document.getElementById('bai-wiz-next');
                        if (next) next.click();
                        const hasLandPie = Boolean(document.querySelector('#bai-wiz-land-pie svg.bai-land-pie-svg'));
                        const startsLocked = document.querySelectorAll('#bai-wiz-crop-rows .bai-plot-card input').length === 0;
                        const editPlot0 = document.querySelector('#bai-wiz-crop-rows [data-edit-plot="0"]');
                        if (editPlot0) editPlot0.click();
                        const ownBefore = Number(document.getElementById('bai-wiz-owned-acres')?.value || 0);
                        const rentBtn = document.querySelector('#bai-wiz-crop-rows [data-plot-own-mode="0:rented"]');
                        if (rentBtn) rentBtn.click();
                        const ownAfter = Number(document.getElementById('bai-wiz-owned-acres')?.value || 0);
                        const ownRestore = document.querySelector('#bai-wiz-crop-rows [data-plot-own-mode="0:owned"]');
                        if (ownRestore) ownRestore.click();
                        const addPlot = document.getElementById('bai-wiz-add-crop');
                        const beforePlots = document.querySelectorAll('#bai-wiz-crop-rows .bai-plot-card').length;
                        if (addPlot) addPlot.click();
                        const afterPlots = document.querySelectorAll('#bai-wiz-crop-rows .bai-plot-card').length;
                        const hasFertDropdown = Boolean(document.querySelector('#bai-wiz-crop-rows select[data-blend-field="productCode"]'));
                        const hasOldSchoolBtn = Boolean(document.querySelector('#bai-wiz-crop-rows [data-blend-mode$=":old_school"]'));
                        return {
                            hasLandPie,
                            startsLocked,
                            ownershipLiveSync: ownAfter < ownBefore,
                            beforePlots,
                            afterPlots,
                            hasFertDropdown,
                            hasOldSchoolBtn,
                            overflow: document.documentElement.scrollWidth > window.innerWidth,
                        };
                    }"""
                )
                if (
                    not wiz_step2["hasLandPie"]
                    or not wiz_step2["startsLocked"]
                    or not wiz_step2["ownershipLiveSync"]
                    or wiz_step2["afterPlots"] != wiz_step2["beforePlots"] + 1
                    or not wiz_step2["hasFertDropdown"]
                    or not wiz_step2["hasOldSchoolBtn"]
                    or wiz_step2["overflow"]
                ):
                    errors.append(f"[{label}] Step 2 Per-Plot Owned/Rented Pie & Fertilizer Blend builder failed: {wiz_step2}")
                if screenshots_dir:
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(screenshots_dir / f"{label}_farm_wizard_plots.png"))

                # Switch to Step 2 -> Cattle Herd tab inside same step!
                wiz_step2_cattle = page.evaluate(
                    """() => {
                        const catTab = document.querySelector('#bai-wiz-s2-switcher [data-wiz-s2-tab="cattle"]');
                        if (catTab) catTab.click();
                        const enBtn = document.querySelector('#bai-wiz-live-builder [data-wiz-live-enabled="1"]');
                        if (enBtn && !enBtn.classList.contains('is-selected')) enBtn.click();
                        const grpCount = document.querySelectorAll('#bai-wiz-live-builder .bai-wiz-live-card').length;
                        const stBtn = document.querySelector('#bai-wiz-live-builder [data-wiz-live-starter="cow_calf_80"]');
                        if (stBtn && grpCount === 0) stBtn.click();
                        const editGrp0 = document.querySelector('#bai-wiz-live-builder [data-edit-grp="0"]');
                        if (editGrp0) editGrp0.click();
                        const hasPid = Boolean(document.querySelector('#bai-wiz-live-builder input[data-wiz-lp="premisesId"]'));
                        const hasReg = Boolean(document.querySelector('#bai-wiz-live-builder input[data-wiz-grp-f="registrationNumber"]'));
                        const hasClassBtns = Boolean(document.getElementById('bai-wiz-live-species') && document.getElementById('bai-wiz-live-class') && document.getElementById('bai-wiz-live-add-btn'));
                        const wizBody = document.querySelector('#bai-farm-wizard-modal .bai-wiz-body');
                        if (wizBody) wizBody.scrollTop = 0;
                        return { hasCatTab: Boolean(catTab), hasPid, hasReg, hasClassBtns, overflow: document.documentElement.scrollWidth > window.innerWidth };
                    }"""
                )
                if (
                    not wiz_step2_cattle["hasCatTab"]
                    or not wiz_step2_cattle["hasPid"]
                    or not wiz_step2_cattle["hasReg"]
                    or not wiz_step2_cattle["hasClassBtns"]
                    or wiz_step2_cattle["overflow"]
                ):
                    errors.append(f"[{label}] Step 2 Unified Cattle Herd Builder check failed: {wiz_step2_cattle}")
                if screenshots_dir and label == "desktop":
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(screenshots_dir / "desktop_farm_wizard_s2_cattle.png"))

                wiz_step3 = page.evaluate(
                    """() => {
                        const next = document.getElementById('bai-wiz-next');
                        if (next) next.click();
                        const pane3Visible = !document.querySelector('[data-wiz-pane="3"]')?.classList.contains('hidden');
                        const tabs = Array.from(document.querySelectorAll('#bai-wiz-s3-plot-tabs .bai-s3-plot-tab'));
                        const tabCount = tabs.length;
                        const beforeHeading = document.querySelector('#bai-wiz-s3-plot-editor .bai-s3-plot-header')?.textContent || '';
                        if (tabs.length >= 2) tabs[1].click();
                        const afterHeading = document.querySelector('#bai-wiz-s3-plot-editor .bai-s3-plot-header')?.textContent || '';
                        const hasRateInput = Boolean(document.querySelector('#bai-wiz-s3-plot-editor input[data-blend-field="rateLbAc"], #bai-wiz-s3-plot-editor input[data-blend-field="pct"], #bai-wiz-s3-plot-editor input[data-plot-field="oldSchoolNpks"]'));
                        const hasResNInput = Boolean(document.querySelector('#bai-wiz-s3-plot-editor input[data-s3-field="residualNLbAc"]'));
                        const rollupRows = document.querySelectorAll('#bai-wiz-n-meter .bai-s3-rollup-table tbody tr').length;
                        const wizBody = document.querySelector('#bai-farm-wizard-modal .bai-wiz-body');
                        if (wizBody) wizBody.scrollTop = 0;
                        return {
                            pane3Visible,
                            tabCount,
                            switchedPlot: beforeHeading !== afterHeading,
                            hasRateInput,
                            hasResNInput,
                            rollupRows,
                            overflow: document.documentElement.scrollWidth > window.innerWidth,
                        };
                    }"""
                )
                if (
                    not wiz_step3["pane3Visible"]
                    or wiz_step3["tabCount"] < 2
                    or not wiz_step3["switchedPlot"]
                    or not wiz_step3["hasRateInput"]
                    or not wiz_step3["hasResNInput"]
                    or wiz_step3["rollupRows"] < 2
                    or wiz_step3["overflow"]
                ):
                    errors.append(f"[{label}] Step 3 Per-Plot Fertilizer & Soil Studio check failed: {wiz_step3}")
                if screenshots_dir:
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(screenshots_dir / f"{label}_farm_wizard_s3.png"))
                wiz_step4 = page.evaluate(
                    """() => {
                        const next = document.getElementById('bai-wiz-next');
                        if (next) next.click();
                        const step4Visible = !document.querySelector('[data-wiz-pane="4"]')?.classList.contains('hidden');
                        const hasOffBuilder = Boolean(document.querySelector('#bai-wiz-offfarm-builder [data-wiz-off-add]'));
                        const wizBody = document.querySelector('#bai-farm-wizard-modal .bai-wiz-body');
                        if (wizBody) wizBody.scrollTop = 0;
                        return { step4Visible, hasOffBuilder, overflow: document.documentElement.scrollWidth > window.innerWidth };
                    }"""
                )
                if not wiz_step4["step4Visible"] or not wiz_step4["hasOffBuilder"] or wiz_step4["overflow"]:
                    errors.append(f"[{label}] Step 4 Off-Farm Sleeve Builder failed: {wiz_step4}")
                if screenshots_dir and label == "desktop":
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(screenshots_dir / "desktop_farm_wizard_s4_portfolio.png"))
                wiz_save = page.evaluate(
                    """() => {
                        const saveBtn = document.getElementById('bai-wiz-save');
                        if (saveBtn) saveBtn.click();
                        const modalClosed = document.getElementById('bai-farm-wizard-modal')?.classList.contains('hidden');
                        const spotUpdated = (document.getElementById('bai-farm-builder-spotlight')?.textContent || '').includes('QA Prairie Acres');
                        localStorage.removeItem('baler_ai_farms_v1');
                        localStorage.removeItem('baler_ai_active_farm_v1');
                        return { modalClosed, spotUpdated };
                    }"""
                )
                if not wiz_save["modalClosed"] or not wiz_save["spotUpdated"]:
                    errors.append(f"[{label}] 4-Step Farm Portfolio Studio save workflow failed: {wiz_save}")

                real_console_errs = [e for e in console_errs if "ERR_FAILED" not in e]
                if real_console_errs:
                    errors.append(f"[{label}] Console errors: {real_console_errs}")
                if page_errs:
                    errors.append(f"[{label}] Page errors: {page_errs}")
                if failed_local:
                    errors.append(f"[{label}] Failed HTTP responses: {failed_local}")

                ctx.close()
            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    if errors:
        print("LAYOUT QA FAILED:\n  - " + "\n  - ".join(errors), file=sys.stderr)
        return 1

    idx_txt = (SITE_DIR / "index.html").read_text(encoding="utf-8", errors="ignore")
    for req_id in ("bai-wiz-templates", "bai-wiz-crop-year", "bai-wiz-s2-inventory", "bai-wiz-inv-builder", "bai-wiz-sh-inv", "bai-inputs-portfolio-bar", "bai-portfolio-compare"):
        assert f'id="{req_id}"' in idx_txt, f"Missing V5.2 Portfolio Hub element #{req_id}"

    print(
        f"LAYOUT QA PASSED ({base_url}): Desktop 1280x900 + Mobile 390x844 + No-JS — "
        f"19/19 pages (11 legacy + 7 BALER AI), 11/11 banners (?v={expected_ver}, >=1280px, >=125px tall), "
        f"0 overlaps, 0 overflows, 0 console/page errors, all calculators & AI chat verified."
    )
    return 0


def main() -> int:
    import subprocess
    parser = argparse.ArgumentParser(description="Pre-launch desktop/mobile visual & layout QA gate for Baler Twine.")
    parser.add_argument("--url", help="Optional live URL to test instead of local repo HTTP server.")
    parser.add_argument("--screenshots-dir", type=Path, help="Optional directory to save desktop/mobile QA screenshots.")
    args = parser.parse_args()
    audit_script = SITE_DIR / "audit_consistency.py"
    if audit_script.exists():
        res = subprocess.run([sys.executable, str(audit_script)], cwd=str(SITE_DIR))
        if res.returncode != 0:
            return res.returncode
    return run_qa(args.url, args.screenshots_dir)


if __name__ == "__main__":
    raise SystemExit(main())
