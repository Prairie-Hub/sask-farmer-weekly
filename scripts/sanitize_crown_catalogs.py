#!/usr/bin/env python3
"""Idempotent sanitizer for Saskatchewan crop protection JSON catalogs (P1 #14 / P1 #5).

Removes bulk verbatim Crown PDF narrative prose and raw application-rate tables from:
  - data/sk_crop_protection_catalog.json (also removes driveLibraryUrl)
  - data/sk_extended_crop_protection.json
  - data/sk_recropping_restrictions.json (replaces verbatim p.70 prose with concise original summary)

Preserves all structured factual fields (name, section, group, company, pcpNumbers,
registeredCrops, targets, cropTraitNote, provinceWarning, discontinuedNote, page, pdfPage, etc.).
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

RATE_RE = re.compile(
    r"\b\d+(?:\.\d+)?(?:\s*(?:to|–|-)\s*\d+(?:\.\d+)?)?\s*"
    r"(?:mL|ml|L|g|kg|grams?|fl\.?\s*oz|oz|lbs?|pounds?|pt|pints?|qt|quarts?|gal(?:lons?)?)"
    r"\s*(?:(?:a\.?[ei]\.?|active|product|formulated)\s*)?"
    r"(?:per\s*(?:acre|ac|ha|hectare|100\s*L|1000\s*L|100\s*kg|bushel|bu|tonne|t|seed)|"
    r"\s*/\s*(?:ac|acre|ha|100\s*L|1000\s*L|100\s*kg|bu|t))\b"
    r"|\b\d+(?:\.\d+)?(?:\s*(?:to|–|-)\s*\d+(?:\.\d+)?)?\s*(?:acres?\s*/\s*jug|ac\s*/\s*case|gpa)\b",
    re.IGNORECASE,
)
PCT_VV_RE = re.compile(r"\b\d+(?:\.\d+)?(?:\s*(?:to|–|-)\s*\d+(?:\.\d+)?)?\s*%\s*(?:v/v|w/v|w/w)\b", re.IGNORECASE)
HEADER_RATE_RE = re.compile(
    r"(?:Maximum\s+Safe\s+Rate|Application\s+Rate|Use\s+Rate|Rate)(?:\s+[A-Za-z][A-Za-z0-9\s/-]{0,20})?\s*"
    r"\([^)]*(?:per\s+acre|/ac|/ha|g\s*a\.?[ei]\.?)[^)]*\)(?:\s+\d+(?:\.\d+)?)?",
    re.IGNORECASE,
)
PRODUCT_RATE_ROW_RE = re.compile(
    r"\brate\s+\d+(?:\.\d+)?\s*(?:mL|ml|L|g|kg|oz|fl\.?\s*oz|lbs?)(?:\s*(?:up\s+to|to|–|-)\s*\d+(?:\.\d+)?\s*(?:mL|ml|L|g|kg|oz|fl\.?\s*oz|lbs?))*",
    re.IGNORECASE,
)
COMPANY_PROSE_RE = re.compile(
    r"formulations,\s*crops|crops,\s*(?:diseases|insects|rates)|rates\s+and\s+timing|"
    r"apply\s+(?:at|prior|before|early|late)|early\s+blight|tuber\s+blight|per\s+acre|\b(?:kg|g|mL|ml|L)\s*/\s*(?:ac|acre|ha)|"
    r"\b(?:acres?\s*/\s*jug|ac\s*/\s*case|gpa)\b",
    re.IGNORECASE,
)
FALLBACK_COMPANY_MSG = "See official Health Canada PMRA label for registrant & rate details."


def redact_rates(text: str) -> str:
    s = str(text or "")
    s = PRODUCT_RATE_ROW_RE.sub("[see PMRA label]", s)
    s = RATE_RE.sub("[see PMRA label]", s)
    s = PCT_VV_RE.sub("[see PMRA label]", s)
    s = HEADER_RATE_RE.sub("Rate [see PMRA label]", s)
    return re.sub(r"\s+", " ", s).strip()


def clean_short(text: str, max_len: int = 160) -> str:
    s = redact_rates(text)
    if not s:
        return ""
    if len(s) <= max_len:
        return s
    cut = s[:max_len].rsplit(" ", 1)[0].rstrip(" ,;:-•·")
    return f"{cut}…"


def sanitize_company(company: str) -> str:
    raw = re.sub(r"\s+", " ", str(company or "")).strip()
    if not raw:
        return ""
    if len(raw) <= 120 and not COMPANY_PROSE_RE.search(raw) and not RATE_RE.search(raw):
        return redact_rates(raw)
    # Try cutting cleanly before a prose/table heading if present
    cut = re.split(
        r"\b(?:Formulations,\s*Crops|Crops,\s*(?:Diseases|Insects|Rates)|Rates\s+and\s+Timing|Application\s+Information)\b",
        raw,
        maxsplit=1,
        flags=re.I,
    )[0].strip(" ,;:-")
    if cut and len(cut) <= 120 and not COMPANY_PROSE_RE.search(cut) and not RATE_RE.search(cut):
        return redact_rates(cut)
    # Otherwise extract a clean leading registrant prefix (up to first parenthetical list) if short and clean
    m = re.match(r"^([A-Za-z0-9&.,'\-\s/]+?)(?:\s*\(|;|\s{2,}|$)", cut or raw)
    if m:
        lead = m.group(1).strip(" ,;:-")
        if 3 <= len(lead) <= 80 and not COMPANY_PROSE_RE.search(lead) and not RATE_RE.search(lead):
            if "multiple registrants" in raw.lower():
                return f"{lead} (see official PMRA label for full registrant list)"[:120]
            return f"{lead} — see official PMRA label for registrants & rates."[:120]
    return FALLBACK_COMPANY_MSG


def sanitize_product(p: dict) -> dict:
    name = str(p.get("name") or "Product").strip()
    section = str(p.get("section") or "Crop Protection").strip()
    group = str(p.get("group") or "").strip()
    company = sanitize_company(str(p.get("company") or ""))
    p["company"] = company
    page = p.get("page")
    page_ref = f"2026 SK Guide to Crop Protection (p. {page})" if page else "2026 SK Guide to Crop Protection"

    # Trim formulation to concise factual label (avoid copied table dumps)
    form_raw = str(p.get("formulation") or "").strip()
    if len(form_raw) > 140 or re.search(r"risk of vapour drift|maximum safe rate", form_raw, re.I):
        p["formulation"] = "See official Health Canada PMRA label for formulation details."
    else:
        p["formulation"] = clean_short(form_raw, 140)

    # Keep keyRestrictions concise & rate-free
    kr = p.get("keyRestrictions")
    if isinstance(kr, dict):
        new_kr = {}
        for k, v in kr.items():
            if v:
                new_kr[k] = clean_short(str(v), 175)
        p["keyRestrictions"] = new_kr

    # Replace bulk copied narrative prose fields with concise original PMRA/SK Guide references
    p["staging"] = f"See {page_ref} and the official Health Canada PMRA label for registered crop staging and application rates."
    p["targetsNotes"] = f"Refer to {page_ref} and the official PMRA label for target-specific timing and rate details."
    p["howItWorks"] = (
        f"Mode of action: {group}. See {page_ref} and official PMRA label for resistance management details."
        if group
        else f"See {page_ref} and official PMRA label for mode-of-action details."
    )
    p["tankMixes"] = f"Confirm registered tank-mix partners and adjuvant requirements directly on the official Health Canada PMRA label ({page_ref})."
    p["restrictions"] = f"Verify REI, PHI, grazing, buffer zone, and recropping intervals on the official Health Canada PMRA label ({page_ref})."
    p["weatherNotes"] = "Follow wind, temperature, humidity, and rainfastness conditions listed on the official Health Canada PMRA label."
    p["sprayerCleaning"] = "Follow sprayer tank-cleanout procedures specified on the official Health Canada PMRA label."
    p["hazardRating"] = "Check the signal words, pictograms, and PPE requirements on the official Health Canada PMRA label."
    p["environmentalHazards"] = "Observe all aquatic/terrestrial buffer zones and environmental precautions on the official Health Canada PMRA label."

    # Build concise original factual excerpt (zero copied paragraphs or rates)
    crops = p.get("registeredCrops") if isinstance(p.get("registeredCrops"), list) else []
    targets = p.get("targets") if isinstance(p.get("targets"), dict) else {}
    t_counts = []
    for tk, lbl in (("weeds", "weeds"), ("insects", "insects"), ("diseases", "diseases"), ("pgr", "PGR uses")):
        arr = targets.get(tk)
        if isinstance(arr, list) and arr:
            t_counts.append(f"{len(arr)} {lbl}")
    pcp_list = p.get("pcpNumbers") if isinstance(p.get("pcpNumbers"), list) else []
    parts = [f"{name} ({section})"]
    if group:
        parts.append(group)
    if company:
        parts.append(clean_short(company, 100))
    if pcp_list:
        parts.append(", ".join(str(x) for x in pcp_list[:4]) + (f" (+{len(pcp_list)-4} more)" if len(pcp_list) > 4 else ""))
    if crops:
        parts.append(f"Registered crops: {', '.join(str(c) for c in crops[:8])}" + (f" (+{len(crops)-8} more)" if len(crops) > 8 else ""))
    if t_counts:
        parts.append(f"Listed targets: {', '.join(t_counts)}")
    parts.append(f"Reference: {page_ref} & Health Canada PMRA label lookup.")
    p["excerpt"] = clean_short(" | ".join(parts), 520)
    return p


def sanitize_catalog(path: Path) -> int:
    data = json.loads(path.read_text(encoding="utf-8"))
    data.pop("driveLibraryUrl", None)
    prods = data.get("products") if isinstance(data.get("products"), list) else []
    for p in prods:
        if isinstance(p, dict):
            sanitize_product(p)
    data["contentNotice"] = (
        "Structured factual index only — bulk monograph prose and application rates are omitted. "
        "Verify all directions on official Health Canada PMRA product labels and the Saskatchewan Guide to Crop Protection."
    )
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(prods)


def sanitize_recropping(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    data["soilBreakdownSummary"] = (
        "Residual herbicide breakdown in Saskatchewan soils depends primarily on microbial activity, chemical degradation, "
        "moisture, temperature, organic matter, and soil pH. Cool or dry growing seasons (<125–150 mm rain), eroded low-OM knolls, "
        "high-pH zones, and sprayer overlaps can slow degradation and extend carryover risk into the following season. "
        "Always verify official crop rotation intervals and bioassay guidance in the Saskatchewan Ministry of Agriculture "
        "2026 Guide to Crop Protection (pp. 70–73) and on the registered Health Canada PMRA product label."
    )
    # Fix known product label typos in recropping rows
    typo_fixes = {
        "Flextstar GT": "Flexstar GT",
        "Metsulfuron (pH less than 7, Brown and Dark Brown": "Metsulfuron (pH less than 7, Brown and Dark Brown soils)",
    }
    for key in ("herbicides", "products", "rows"):
        items = data.get(key)
        if isinstance(items, list):
            for row in items:
                if isinstance(row, dict) and isinstance(row.get("product"), str):
                    if row["product"] in typo_fixes:
                        row["product"] = typo_fixes[row["product"]]
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> int:
    n1 = sanitize_catalog(DATA / "sk_crop_protection_catalog.json")
    n2 = sanitize_catalog(DATA / "sk_extended_crop_protection.json")
    sanitize_recropping(DATA / "sk_recropping_restrictions.json")
    print(f"Sanitized {n1} primary + {n2} extended products and updated recropping summary.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
