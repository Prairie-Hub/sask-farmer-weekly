from pathlib import Path
import re

ROOT = Path(".")
EXTS = {".html", ".js", ".mjs", ".ts", ".json"}

REPLACEMENTS = [
    ("21 Days to Dec 31 SCIC Cutoff", "17 Days to Dec 31 SCIC Cutoff"),
    ("(-8.6% 2027 new)", "(-8.3% 2027 new)"),
    ('value="16.40"', 'value="16.09"'),
    ('value="16.55"', 'value="16.02"'),
    ('value="17.05"', 'value="16.47"'),
    ("-$75,750 (-15.0%)", "-$125,000 (-24.8%)"),
]

CHECK_SCRIPT = '''from pathlib import Path
import json, re, sys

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
        chunks.append(raw)
text = "\\n".join(chunks)

errors = []
cd = set(re.findall(r"(\\d+)\\s+[Dd]ays to Dec 31", text))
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

if errors:
    sys.exit("AUDIT FAILED:\\n- " + "\\n- ".join(errors))
print("AUDIT PASSED")
'''

for p in ROOT.rglob("*"):
    if p.suffix in EXTS and "node_modules" not in p.parts and p.name != "audit_consistency.py":
        src = p.read_text(encoding="utf-8", errors="ignore")
        out = src
        for old, new in REPLACEMENTS:
            out = out.replace(old, new)
        if out != src:
            p.write_text(out, encoding="utf-8")
            print(f"updated: {p}")

Path("audit_consistency.py").write_text(CHECK_SCRIPT, encoding="utf-8")

pkg = Path("package.json")
if pkg.exists():
    raw = pkg.read_text(encoding="utf-8")
    if "audit_consistency.py" not in raw:
        raw = re.sub(
            r'("build"\s*:\s*")([^"]*)(")',
            r'\1python3 audit_consistency.py && \2\3',
            raw,
            count=1,
        )
        pkg.write_text(raw, encoding="utf-8")
        print("hooked: package.json build")

for wf in Path(".github/workflows").glob("*.y*ml") if Path(".github/workflows").exists() else []:
    w = wf.read_text(encoding="utf-8")
    if "audit_consistency.py" not in w:
        wf.write_text(w + "\n      - run: python3 audit_consistency.py\n", encoding="utf-8")
        print(f"hooked: {wf}")
