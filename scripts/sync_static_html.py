#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Capture rendered innerHTML for all static fallback containers and inject into index.html."""

from __future__ import annotations

import functools
import http.server
import socketserver
import sys
import threading
from html.parser import HTMLParser
from pathlib import Path
from playwright.sync_api import sync_playwright

SITE_DIR = Path(__file__).resolve().parent.parent

TARGET_IDS = [
    "issue-select",
    "macro-wire",
    "zone-kpi-strip",
    "zone-summary-grid",
    "top-five-grid",
    "weekly-calls-grid",
    "checklist-items",
    "weather-forecast-hero",
    "weather-daily-strip",
    "weather-local-region-body",
    "weather-farm-indices",
    "weather-actions-list",
    "weather-seasonal-grid",
    "statcan-note",
    "markets-benchmarks-strip",
    "crops-tbody",
    "grain-playbook",
    "carry-presets",
    "carry-output",
    "livestock-summary-date",
    "sls-weights-tbody",
    "livestock-benchmarks",
    "specialty-livestock-benchmarks",
    "upcoming-sales-list",
    "lpi-winter-note",
    "lpi-claim-window",
    "lpi-purchase-window",
    "lpi-calf-window",
    "market-sources-grid",
    "inputs-pulse-grid",
    "input-baselines-note",
    "fertilizers-tbody",
    "per-acre-baselines",
    "sim-crop",
    "sim-output",
    "promos-tbody",
    "prepay-output",
    "equip-pulse-grid",
    "rental-zones-note",
    "crown-grazing-badge",
    "rental-zones-grid",
    "equipment-rentals-tbody",
    "equipment-note",
    "equipment-prices-tbody",
    "dealership-prices-tbody",
    "equipment-auctions-list",
    "checker-equip-class",
    "checker-output",
    "deadlines-tbody",
    "policy-alerts-list",
    "grants-tbody",
    "global-news-grid",
    "events-grid",
    "main-websites-grid",
]


class SpanFinder(HTMLParser):
    def __init__(self, target_ids: list[str], text: str) -> None:
        super().__init__(convert_charrefs=False)
        self.targets = set(target_ids)
        self.lines = text.splitlines(keepends=True)
        self.line_offsets: list[int] = []
        off = 0
        for ln in self.lines:
            self.line_offsets.append(off)
            off += len(ln)
        self.stack: list[tuple[str, str | None, int]] = []
        self.spans: dict[str, tuple[int, int]] = {}

    def _idx(self, pos: tuple[int, int]) -> int:
        line, col = pos
        return self.line_offsets[line - 1] + col

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        eid = dict(attrs).get("id")
        start_tag_text = self.get_starttag_text() or ""
        pos = self._idx(self.getpos())
        inner_start = pos + len(start_tag_text)
        self.stack.append((tag, eid if eid in self.targets else None, inner_start))

    def handle_endtag(self, tag: str) -> None:
        end_pos = self._idx(self.getpos())
        for i in range(len(self.stack) - 1, -1, -1):
            t, cid, inner_start = self.stack[i]
            if t == tag:
                self.stack = self.stack[:i]
                if cid is not None:
                    self.spans[cid] = (inner_start, end_pos)
                break


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def main() -> int:
    handler = functools.partial(_QuietHandler, directory=str(SITE_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    try:
        base_url = f"http://127.0.0.1:{port}/"
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # 1. Render offline from INLINE_WEEKLY_ISSUE + local assets and capture innerHTML
            ctx = browser.new_context(java_script_enabled=True)
            page = ctx.new_page()
            page.route(
                "**/*",
                lambda r: r.continue_() if r.request.url.startswith(base_url) else r.abort(),
            )
            page.goto(base_url, wait_until="domcontentloaded")
            page.wait_for_timeout(150)
            captured = {
                eid: page.eval_on_selector(f"#{eid}", "el => el.innerHTML")
                for eid in TARGET_IDS
            }
            ctx.close()

            # 2. Inject captured HTML into index.html (keeping #sk-real-map & #checklist-progress-fill untouched)
            idx_path = SITE_DIR / "index.html"
            html_text = idx_path.read_text(encoding="utf-8")
            finder = SpanFinder(TARGET_IDS, html_text)
            finder.feed(html_text)
            missing = set(TARGET_IDS) - set(finder.spans.keys())
            if missing:
                print(f"ERROR: Missing container IDs in index.html: {sorted(missing)}", file=sys.stderr)
                browser.close()
                return 1

            replacements = sorted(
                [(finder.spans[eid][0], finder.spans[eid][1], captured[eid]) for eid in TARGET_IDS],
                key=lambda x: x[0],
                reverse=True,
            )
            for s, e, content in replacements:
                html_text = html_text[:s] + content + html_text[e:]
            idx_path.write_text(html_text, encoding="utf-8")

            # 3. Assert 0 empty containers in No-JS mode
            ctx_nojs = browser.new_context(java_script_enabled=False)
            p_nojs = ctx_nojs.new_page()
            p_nojs.goto(base_url, wait_until="domcontentloaded")
            empty_nojs = [
                eid
                for eid in TARGET_IDS
                if not p_nojs.eval_on_selector(
                    f"#{eid}", "el => (el.innerText.trim().length || el.children.length)"
                )
            ]
            ctx_nojs.close()

            # 4. Assert 0 empty containers & 0 errors in JS mode (DOMContentLoaded + networkidle)
            ctx_js = browser.new_context(java_script_enabled=True)
            p_js = ctx_js.new_page()
            errs: list[str] = []
            p_js.on("pageerror", lambda e: errs.append(str(e)))
            p_js.on(
                "console",
                lambda m: errs.append(m.text)
                if m.type == "error" and "ERR_FAILED" not in m.text
                else None,
            )
            p_js.route(
                "**/*",
                lambda r: r.continue_() if r.request.url.startswith(base_url) else r.abort(),
            )
            p_js.goto(base_url, wait_until="domcontentloaded")
            empty_dcl = [
                eid
                for eid in TARGET_IDS
                if not p_js.eval_on_selector(
                    f"#{eid}", "el => (el.innerText.trim().length || el.children.length)"
                )
            ]
            p_js.wait_for_load_state("networkidle")
            empty_idle = [
                eid
                for eid in TARGET_IDS
                if not p_js.eval_on_selector(
                    f"#{eid}", "el => (el.innerText.trim().length || el.children.length)"
                )
            ]
            ctx_js.close()
            browser.close()

        if empty_nojs or empty_dcl or empty_idle or errs:
            print(
                f"ERROR: Static HTML verification failed | empty_nojs={empty_nojs} "
                f"empty_dcl={empty_dcl} empty_idle={empty_idle} errs={errs}",
                file=sys.stderr,
            )
            return 1

        print(f"Synced and verified {len(TARGET_IDS)} static containers in index.html (No-JS & JS clean).")
        return 0
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    raise SystemExit(main())
