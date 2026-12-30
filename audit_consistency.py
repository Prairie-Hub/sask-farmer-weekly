from pathlib import Path
import json
import re
import subprocess
import sys

chunks = []
for p in Path(".").rglob("*"):
    if p.suffix in {".html", ".js", ".mjs", ".ts", ".json"} and "node_modules" not in p.parts:
        raw = p.read_text(encoding="utf-8", errors="ignore")
        if p.name == "editions.json":
            try:
                data = json.loads(raw)
                if isinstance(data, list) and data:
                    raw = json.dumps(data[0], ensure_ascii=False)
            except Exception:
                pass
        elif p.name == "rag_index.json":
            try:
                data = json.loads(raw)
                if isinstance(data, dict) and isinstance(data.get("documents"), list):
                    raw = json.dumps([d for d in data["documents"] if d.get("isCurrent")], ensure_ascii=False)
            except Exception:
                pass
        chunks.append(raw)
text = "\n".join(chunks)

errors = []
cd = set(re.findall(r"(\d+)\s+[Dd]ays to Dec 31", text))
if len(cd) > 1:
    errors.append(f"Dec 31 countdown mismatch: {sorted(cd)}")
if "-8.3%" in text and "-8.6%" in text:
    errors.append("4WD outlook mismatch: both -8.3% and -8.6% present")
if "-$75,750 (-15.0%)" in text:
    errors.append("Stale Deal Checker math: -$75,750 (-15.0%)")
if 'value="16.40"' in text and "$16.09/bu" in text:
    errors.append("Simulator default 16.40 out of sync with $16.09/bu outputs")
if 'value="16.55"' in text and "+$0.45 / bu" in text:
    errors.append("Carry calculator default 16.55 out of sync with +$0.45/bu spread")

# Cross-page data harmonization & single-calculator checks
index_html = Path("index.html").read_text(encoding="utf-8") if Path("index.html").is_file() else ""
if index_html.count('id="equip-npv-studio"') != 1:
    errors.append(f"Expected exactly 1 consolidated #equip-npv-studio in index.html, found {index_html.count('id=\"equip-npv-studio\"')}")

for req_js in ("assets/js/crop_units.js", "assets/js/equipment_npv.js"):
    jp = Path(req_js)
    if not jp.is_file():
        errors.append(f"Missing required canonical module: {req_js}")
        continue
    if req_js not in index_html:
        errors.append(f"Module not loaded in index.html: {req_js}")
    deploy_py = Path("scripts/deploy_cloudflare.py").read_text(encoding="utf-8")
    if req_js not in deploy_py:
        errors.append(f"Module not bundled in scripts/deploy_cloudflare.py: {req_js}")
    chk = subprocess.run(["node", "--check", str(jp)], capture_output=True, text=True)
    if chk.returncode != 0:
        errors.append(f"Syntax error in {req_js}: {chk.stderr.strip()[:200]}")

stale_patterns = (
    ("expectedPrice: 16.22", "stale Canola $16.22"),
    ("targetPrice: 16.22", "stale Canola $16.22"),
    ("price: 9.75", "stale Durum $9.75"),
    ("expectedPrice: 9.75", "stale Durum $9.75"),
    ("expectedPrice: 8.65", "stale CWRS $8.65"),
    ("expectedPrice: 19.50", "stale Red Lentils $19.50/bu"),
    ("expectedPrice: 5.45", "stale Barley $5.45"),
    ("expectedPrice: 17.50", "stale Flax $17.50"),
    ("$16.09/bu", "stale Canola $16.09/bu"),
)
for target_file in ("lib/baler-ai.js", "functions/api/ai-chat.js", "index.html", "assets/js/equipment_npv.js"):
    tp = Path(target_file)
    if not tp.is_file():
        continue
    tcontent = tp.read_text(encoding="utf-8")
    for pat, label in stale_patterns:
        if pat in tcontent:
            errors.append(f"Contradictory hardcoded default ({label}) found in {target_file}: '{pat}'")

# Verify V5.1 Livestock Enterprise module & canonical 5.45% Operating LOC rate
live_js = Path("src/economics/livestock/index.js")
if not live_js.is_file():
    errors.append("Missing required V5.1 livestock engine: src/economics/livestock/index.js")
else:
    chk = subprocess.run(["node", "--check", str(live_js)], capture_output=True, text=True)
    if chk.returncode != 0:
        errors.append(f"Syntax error in {live_js}: {chk.stderr.strip()[:200]}")
econ_bundle = Path("lib/economics.js").read_text(encoding="utf-8") if Path("lib/economics.js").is_file() else ""
if "calculateLivestockPortfolio" not in econ_bundle or "calculateOffFarmIncomePortfolio" not in econ_bundle:
    errors.append("lib/economics.js is missing bundled V5.1 livestock/off-farm engines (run scripts/bundle_economics.py)")
if 'id="eco-cf-loc-rate"' in index_html and not re.search(r'id="eco-cf-loc-rate"[^>]*value="5\.45"', index_html):
    errors.append("index.html #eco-cf-loc-rate must use canonical 5.45% Operating LOC rate (distinct from 6.45% Equipment APR)")

# Verify editions.json index 0 still exists and carries canonical PDQ/budget data
eds_path = Path("data/editions.json")
if eds_path.is_file():
    ed0 = json.loads(eds_path.read_text(encoding="utf-8"))[0]
    cb = (ed0.get("cropBudgets") or {}).get("crops") or []
    if len(cb) < 6:
        errors.append(f"Expected >= 6 cropBudgets entries in data/editions.json[0], found {len(cb)}")

    # V2.40 Phase 1 Consistency Gate: Zero grammar, FX, or SK/AB livestock contradictions
    ed0_cb = ed0.get("cropBudgets") or {}
    ed0_urea = ed0_cb.get("ureaCadTonne")
    ed0_map = ed0_cb.get("mapCadTonne")
    fert_rows = (ed0.get("inputBaselines") or {}).get("fertilizers") or []
    urea_str = str((fert_rows[0].get("estCadTonne") if len(fert_rows) > 0 else "") or "")
    map_str = str((fert_rows[2].get("estCadTonne") if len(fert_rows) > 2 else "") or "")
    if ed0_urea and f"{int(ed0_urea):,}" not in urea_str:
        errors.append(f"Urea CAD/t mismatch in data/editions.json[0]: cropBudgets={ed0_urea} vs inputBaselines='{urea_str}'")
    if ed0_map and f"{int(ed0_map):,}" not in map_str:
        errors.append(f"MAP CAD/t mismatch in data/editions.json[0]: cropBudgets={ed0_map} vs inputBaselines='{map_str}'")

# Reject broken singular/plural countdown grammar ("1 days") across active files
for fname in ("index.html", "app.js", "lib/baler-ai.js", "data/weekly-issue.json"):
    fp = Path(fname)
    if fp.is_file():
        fraw = fp.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"\b1\s+days\b", fraw, re.I):
            errors.append(f"Grammar defect ('1 days') detected in {fname}")

# Reject mixed Saskatoon SLS + Alberta Direct $485/cwt rail inside a single Nearest Livestock line
if re.search(r"Nearest Livestock:</strong>[^<]*\$485\.00/cwt", index_html):
    errors.append("Mixed SK auction (SLS) and Alberta Direct ($485.00/cwt) detected in a single Nearest Livestock line in index.html")

# Verify cross-module Urea/MAP FX parity against lib/market-adapters.js single FX helper
if Path("lib/market-adapters.js").is_file() and Path("src/economics/fertilizer/index.js").is_file():
    ma_txt = Path("lib/market-adapters.js").read_text(encoding="utf-8", errors="ignore")
    fe_txt = Path("src/economics/fertilizer/index.js").read_text(encoding="utf-8", errors="ignore")
    if "dtnUsdStToCadTonne" not in ma_txt:
        errors.append("lib/market-adapters.js missing single shared dtnUsdStToCadTonne FX helper")
    if eds_path.is_file() and ed0_urea and f"defaultCadTonne: {int(ed0_urea)}" not in fe_txt:
        errors.append(f"src/economics/fertilizer/index.js urea defaultCadTonne out of sync with editions.json[0] ({ed0_urea})")
    if eds_path.is_file() and ed0_map and f"defaultCadTonne: {int(ed0_map)}" not in fe_txt:
        errors.append(f"src/economics/fertilizer/index.js map defaultCadTonne out of sync with editions.json[0] ({ed0_map})")

if errors:
    sys.exit("AUDIT FAILED:\n- " + "\n- ".join(errors))
print("AUDIT PASSED")

