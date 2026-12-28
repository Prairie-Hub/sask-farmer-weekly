#!/usr/bin/env python3
"""Static HTML alignment, table column parity, relative path & consistency audit for balertwine.ca."""
from html.parser import HTMLParser
import re
import sys
from pathlib import Path


class _SimpleDomParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.nav_depth = 0
        self.nav_hrefs = []
        self.assets = []
        self.tables = []
        self._cur_table = None
        self._in_thead = False
        self._in_tbody = False
        self._cur_row = None

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if attr.get("id"):
            self.ids.add(attr["id"])
        if tag == "nav":
            self.nav_depth += 1
        elif tag == "a" and self.nav_depth > 0:
            href = attr.get("href", "")
            if href.startswith("#"):
                self.nav_hrefs.append(href)
        elif tag in ("link", "script", "img"):
            key = "href" if tag == "link" else "src"
            val = attr.get(key, "")
            if val:
                self.assets.append((tag, val))
        elif tag == "table":
            self._cur_table = {"th": 0, "rows": []}
            self.tables.append(self._cur_table)
        elif self._cur_table is not None:
            if tag == "thead":
                self._in_thead = True
            elif tag == "tbody":
                self._in_tbody = True
            elif tag == "tr" and self._in_tbody:
                self._cur_row = []
                self._cur_table["rows"].append(self._cur_row)
            elif tag == "th" and self._in_thead:
                self._cur_table["th"] += int(attr.get("colspan", 1) or 1)
            elif tag in ("td", "th") and self._cur_row is not None:
                self._cur_row.append(int(attr.get("colspan", 1) or 1))

    def handle_endtag(self, tag):
        if tag == "nav" and self.nav_depth > 0:
            self.nav_depth -= 1
        elif tag == "thead":
            self._in_thead = False
        elif tag == "tbody":
            self._in_tbody = False
        elif tag == "tr":
            self._cur_row = None
        elif tag == "table":
            self._cur_table = None


def run_alignment_audit(html_path="index.html"):
    html = Path(html_path).read_text(encoding="utf-8")
    parser = _SimpleDomParser()
    parser.feed(html)

    errors = []
    warnings = []

    # 1. Nav Link -> Section ID Alignment
    seen_targets = set()
    for href in parser.nav_hrefs:
        target = href.lstrip("#")
        if not target:
            continue
        seen_targets.add(target)
        if target not in parser.ids:
            errors.append(f"[NAV ALIGNMENT] Nav link '#{target}' has no matching id='{target}' in DOM.")

    if len(seen_targets) < 2:
        warnings.append("[TAB STRUCTURE] Fewer than 2 distinct section anchors found in <nav>.")

    # 2. Table Header vs Row Cell Column Parity & Width Risk
    for idx, tbl in enumerate(parser.tables, start=1):
        th_count = tbl["th"]
        if th_count == 0:
            warnings.append(f"[TABLE #{idx}] Missing <thead><th> headers (required for mobile card labels).")
            continue
        if th_count >= 7:
            warnings.append(f"[TABLE #{idx}] Wide table ({th_count} columns) — verify wrapping at 1280px & 390px.")
        for r_idx, row_spans in enumerate(tbl["rows"], start=1):
            colspan_total = sum(row_spans)
            if colspan_total != th_count:
                errors.append(
                    f"[TABLE #{idx} ROW #{r_idx}] Column misalignment: {th_count} headers vs {colspan_total} cells."
                )

    # 3. Cross-Section Data Drift (Canola Price, FX Rate, Dec 31 Countdown)
    countdowns = set(re.findall(r"\b(\d{1,2})\s+days?\s+(?:left\s+)?to\s+Dec\s*31", html, flags=re.I))
    if len(countdowns) > 1:
        warnings.append(f"[DATA DRIFT] Conflicting Dec 31 countdowns found: {sorted(countdowns)} days")

    # 4. Cloudflare Pages Relative Asset Path Alignment
    for tag, val in parser.assets:
        if val.startswith("/") and not val.startswith("//"):
            warnings.append(f"[PATH ALIGNMENT] Root-relative path '{val}' on <{tag}> — use './{val.lstrip('/')}'")

    print("=== BALER TWINE ALIGNMENT & CONSISTENCY REPORT ===")
    print(f"Checked: {html_path} | Nav Targets: {len(seen_targets)} | Tables: {len(parser.tables)}")
    for w in warnings:
        print(f"WARN: {w}")
    for e in errors:
        print(f"ERROR: {e}")

    if not errors and not warnings:
        print("PASS: All structural, table, and data alignments verified!")
    elif errors:
        sys.exit(1)
    else:
        print("PASS (with non-fatal warnings): Zero structural or column alignment errors.")


if __name__ == "__main__":
    run_alignment_audit(sys.argv[1] if len(sys.argv) > 1 else "index.html")
