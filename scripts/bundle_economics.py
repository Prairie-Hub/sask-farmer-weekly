#!/usr/bin/env python3
# © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
"""Bundle modular /src/economics/* modules into single-request UMD /lib/economics.js."""

from __future__ import annotations

from pathlib import Path
import subprocess

SITE_DIR = Path(__file__).resolve().parent.parent
MODULE_ORDER = [
    "src/economics/validation/index.js",
    "src/economics/crop-profitability/index.js",
    "src/economics/fertilizer/index.js",
    "src/economics/crop-rotation/index.js",
    "src/economics/machinery/index.js",
    "src/economics/livestock/index.js",
    "src/economics/cashflow/index.js",
    "src/economics/sensitivity/index.js",
    "src/economics/grain-marketing/index.js",
    "src/economics/harvest/index.js",
    "src/economics/brrm/index.js",
    "src/economics/land/index.js",
    "src/economics/tax/index.js",
    "src/economics/index.js",
]


def build_bundle() -> Path:
    parts = [
        "// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.",
        "// AUTO-GENERATED single-request browser + Node + Worker bundle from /src/economics/*.",
        "// Edit modular sources under /src/economics/ and run: python3 scripts/bundle_economics.py",
        "",
        "(function (root) {",
        "  if (typeof module === 'object' && module.exports) {",
        "    module.exports = require('../src/economics/index.js');",
        "    return;",
        "  }",
    ]
    for rel in MODULE_ORDER:
        src = (SITE_DIR / rel).read_text(encoding="utf-8")
        parts.append(f"  // --- BEGIN {rel} ---")
        parts.append(src)
        parts.append(f"  // --- END {rel} ---")
    parts.append("})(typeof globalThis !== 'undefined' ? globalThis : this);")
    parts.append("")

    out_path = SITE_DIR / "lib" / "economics.js"
    out_path.write_text("\n".join(parts), encoding="utf-8")
    subprocess.run(["node", "--check", str(out_path)], check=True)
    return out_path


if __name__ == "__main__":
    p = build_bundle()
    print(f"Bundled {len(MODULE_ORDER)} modular economics engines -> {p}")
