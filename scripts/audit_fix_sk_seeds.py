#!/usr/bin/env python3
"""
Deterministic v2 audit patch for Saskatchewan seed variety catalogs:
  - data/saskseed_2026_varieties.json
  - data/sk_extended_seed_varieties.json

Applies every verified fix returned by the 3 parallel domain audit subagents:
  1. seed_cereals_oilseeds_auditor (VR12-VR22, VR31-VR32, VR36)
  2. seed_pulses_specialty_auditor (VR24-VR30, Potatoes, Dry Beans, Hemp)
  3. seed_canola_corn_forage_auditor (Canola, Corn, Perennial Forages, Sunflowers)
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

REPO = Path(__file__).resolve().parents[1]
SASK_PATH = REPO / "data" / "saskseed_2026_varieties.json"
EXT_PATH = REPO / "data" / "sk_extended_seed_varieties.json"
SASK_PDF_URL = "https://saskseed.ca/wp-content/uploads/2020/12/2026-Varieties-of-Grain-Crops.pdf"


def parse_kv(summary: str) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for part in str(summary or "").split(";"):
        part = part.strip()
        if "=" in part:
            k, v = part.split("=", 1)
            out.append((k.strip(), v.strip()))
    return out


def format_kv(items: list[tuple[str, str]]) -> str:
    return "; ".join(f"{k}={v}" for k, v in items if k and v != "")


def kv_to_dict(items: list[tuple[str, str]]) -> dict[str, str]:
    return {k: v for k, v in items}


def set_kv(summary: str, updates: dict[str, str | None]) -> str:
    items = parse_kv(summary)
    seen = set()
    new_items: list[tuple[str, str]] = []
    for k, v in items:
        if k in updates:
            seen.add(k)
            nv = updates[k]
            if nv is not None and nv != "":
                new_items.append((k, nv))
        else:
            new_items.append((k, v))
    for k, nv in updates.items():
        if k not in seen and nv is not None and nv != "":
            new_items.append((k, nv))
    return format_kv(new_items)


def rename_kv(summary: str, renames: dict[str, str]) -> str:
    return format_kv([(renames.get(k, k), v) for k, v in parse_kv(summary)])


def clean_subcategory(crop: str, sub: str) -> str:
    s = re.sub(r"\s+", " ", str(sub or "")).strip()
    mapping = {
        "CWRS4 Relative to AAC Brandon Relative to AAC Brandon": "CWRS",
        "CWSWS4": "CWSWS",
        "CWSP4": "CWSP",
        "CPSR4 Relative to AAC Brandon Relative to AAC Brandon": "CPSR",
        "CWHWS4": "CWHWS",
        "TBA4,6": "TBA",
        "CWAD -- Relative to AAC Schrader -- Relative to AAC Schrader": "CWAD",
        "TBA7": "TBA",
        "Spring Habit -- Relative to AC Ultima --": "Spring Habit",
        "Winter Habit - Relative to Metzger -": "Winter Habit",
        "Open-Pollinated - Relative to Hazlet - Relative to Hazlet --": "Open-Pollinated",
        "Hybrid Varieties": "Hybrid",
        "CWRW3 Relative to AAC Coldfront Relative to AAC Coldfront": "CWRW",
        "CWSP3 Relative to AAC Coldfront Relative to AAC Coldfront": "CWSP",
        "Other7": "Other",
        "Hulled varieties being tested for adaptability in Western Canada": "Hulled (Adaptability Testing)",
        "Open-Pollinated Yellow -- Relative to Andante -": "Open-Pollinated Yellow",
        "Open-Pollinated Brown Relative to Centennial Brown": "Open-Pollinated Brown",
        "Hybrid Brown Relative to Centennial Brown": "Hybrid Brown",
        "Open-Pollinated Oriental - Relative to Cutlass -": "Open-Pollinated Oriental",
        "Yellow - Relative to CDC Amarillo --": "Yellow",
        "Forage8": "Forage",
        "Coloured Flower (normal tannin)4 (% Fabelle1)": "Coloured Flower (Normal Tannin)",
        "White Flower (low tannin)4 (% Navi2)": "White Flower (Low / Zero Tannin)",
    }
    if s in mapping:
        return mapping[s]
    # Generic cleanup
    s = re.sub(r"\s*-*\s*Relative\s+to\s+[^-]+-*", "", s, flags=re.I).strip()
    s = re.sub(r"([A-Za-z\)])\d+(?:,\d+)*$", r"\1", s).strip()
    return s


def vr_to_pdf_page(page_str: str) -> int:
    m = re.search(r"VR(\d{1,2})", str(page_str or ""), re.I)
    return int(m.group(1)) if m else 0


# Exact VR15 Midge Tolerant VB refuge pairs (32 varieties)
VB_REFUGE_MAP: dict[str, str] = {
    # Durum (3)
    "aac brigham vb": "AAC Schrader",
    "aac succeed vb": "CDC Alloy",
    "aac weyburn vb": "CDC Precision",
    # CWRS (18)
    "cdc adamant vb": "CDC Bradwell",
    "aac ahead vb": "AAC Elie",
    "aac alida vb": "AAC Brandon",
    "aac broadacres vb": "AAC Brandon",
    "aac cameron vb": "Carberry",
    "aac craven vb": "AAC Brandon",
    "aac darby vb": "AAC Hassler",
    "aac hodge vb": "AAC Hockley",
    "cdc landmark vb": "AAC Viewfield",
    "aac leroy vb": "AAC Redberry",
    "aac oakman vb": "AAC Brandon",
    "aac rivers vb": "AAC Westking",
    "aac russell vb": "AAC Brandon",
    "aac starbuck vb": "AAC Brandon",
    "aac stoughton vb": "AAC Westking",
    "cdc succession clplus vb": "CDC Pilar CLPlus",
    "aac walker vb": "AAC Hockley",
    "aac wheatland vb": "AAC Brandon",
    # CWSWS (3)
    "aac galore vb": "AAC Andrew",
    "aac paramount vb": "AC Andrew",
    "sadash vb": "AC Andrew",
    # CWSP (2)
    "aac awesome vb": "AC Andrew",
    "sparrow vb": "Alderon",
    # CPSR (4)
    "aac camrose vb": "AAC Penhold",
    "fierce vb": "Accelerate",
    "aac foray vb": "AAC Penhold",
    "aac rimbey vb": "AAC Penhold",
    # CWHWS (1)
    "aac whitehead vb": "AAC Tomkins",
    # TBA (1)
    "wpb banff vb": "WPB Canmore",
}

CLEARFIELD_CEREALS = {
    "cdc imbue clplus", "cdc pilar clplus", "cdc power clplus",
    "cdc succession clplus vb", "cdc flare",
}
HYBRID_FALL_RYE = {
    "kws bono", "brasetto", "kws daniello", "kws inspirator", "kws pulsor",
    "kws receptor", "kws sandor", "kws serafino", "kws teodor", "kws trebiano",
    "kws propower",
}
HYBRID_MUSTARD = {"aac brown elite", "aac brown 18"}
SOLID_STEM = {"aac oakman vb", "wpb whistler", "aac grainland", "aac stronghold", "aac weyburn vb"}
SEMI_SOLID_STEM = {"cdc adamant vb", "cdc landmark vb"}
MUSTARD_WHITE_RUST = {
    "amigo": ("R", "S"),
    "aac brown 18": ("R", "S"),
    "cutlass": ("R", "S"),
    "aac oriental 200": ("R", "S"),
    "ac vulcan": ("R", "S"),
    "andante": ("R", "R"),
    "aac adagio": ("R", "R"),
    "ac pennant": ("R", "R"),
    "aac yellow 80": ("R", "R"),
    "centennial brown": ("S", "S"),
    "aac brown elite": ("S", "S"),
    "forge": ("S", "S"),
}

# Corn Pioneer AM/AMXT (12) and PCE (10)
PIONEER_AM_SET = {
    "p6910am", "p7202am", "p72068am", "p7211am", "p7389am", "p7527amxt",
    "p7574am", "p7822am", "p7958am", "p8294am", "p8407am", "p8859am",
}
PIONEER_PCE_SET = {
    "p69155pce", "p71231pce", "p74691pce", "p75303pce", "p78052pce",
    "p78150pce", "p80463pce", "p82288pce", "p85199pce", "p87040pce",
}
LATE_CHU_CORN = {
    "p85199pce", "p87040pce", "p8859am", "dkc087-08rib", "dkc088-04rib",
    "dkc35-29rib", "dkc36-48rib",
}
IP_OIL_CANOLA = {
    "invigor health l358hpc", "dk903tf", "dk905tf", "p1590l", "p691l", "p592g",
    "b3017n", "b3018n", "b3901n", "b4970n", "v25-3t", "v25-5t", "v25-6t", "v27-1g",
}
OMITTED_CR_SUSCEPTIBLE_CANOLA = {
    "invigor l233p", "dkll 83 sc", "dktf 99 sc", "dktf 93 sc", "b3010m",
    "by 6211tf", "pv 760 tm", "pv 761 tm", "cp26l2p", "cp21t3p",
}
LEGACY_CANOLA = {
    "44h44", "invigor l233p", "invigor l255pc", "dkll 84 crsc", "dkll 83 sc",
    "dktf 99 sc", "dktf 93 sc", "dktfll 22 crsc", "b3010m",
}
BLOAT_FREE_LEGUMES = {
    "aac mountainview", "ac glenview", "melrose", "oxley ii", "veldt", "leo",
}
CLOVERS_NOT_BLOAT_FREE = {"norgold", "polara", "altaswede"}


def patch_saskseed(sask_data: dict[str, Any]) -> dict[str, Any]:
    varieties = sask_data["varieties"]
    fixed: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()

    for v in varieties:
        crop = v.get("crop", "")
        sub = clean_subcategory(crop, v.get("subCategory", ""))
        name = str(v.get("variety", "")).strip()
        summary = str(v.get("summary", "")).strip()
        page = str(v.get("page", "")).strip()
        check = str(v.get("check", "")).strip()

        # ---- Lentils truncated / shifted rows (VR24) ----
        if crop == "Lentils" and name == "CDC":
            kv = kv_to_dict(parse_kv(summary))
            if kv.get("Herbicide Tol") == "Viceroy":
                name = "CDC Viceroy"
                summary = set_kv(summary, {"Herbicide Tol": None})
            elif kv.get("Herbicide Tol") == "Greenstar":
                name = "CDC Greenstar"
                summary = set_kv(summary, {"Herbicide Tol": None})
        elif crop == "Lentils" and name.lower() == "cdc peridot cl":
            name = "CDC Peridot"
            summary = (
                "Herbicide Tol=CL; Years=8; Yield Area 1&2 (%)=77; Yield Area 3&4 (%)=83; "
                "Height (cm)=37; Days to Flower=48; Maturity=E; Ascochyta=I; "
                "Anthracnose R1=MS; Seed Coat=green marble; Cotyledon=yellow; Seed Wt (g/1000)=38"
            )
        elif name.lower() in ("cdc redmoon", "cdc sienna", "cdc cricket"):
            kv = kv_to_dict(parse_kv(summary))
            if kv.get("Herbicide Tol") in ("{", "~"):
                summary = set_kv(summary, {"Herbicide Tol": None})

        # ---- Durum FHB footnote leak (VR14) ----
        if crop == "Durum Wheat (CWAD)":
            kv = kv_to_dict(parse_kv(summary))
            if kv.get("FHB", "").endswith("6"):
                summary = set_kv(summary, {"FHB": kv["FHB"][:-1]})

        # ---- Winter Triticale column shift (VR15) ----
        if crop == "Triticale" and sub == "Winter Habit":
            summary = rename_kv(summary, {
                "Lodging": "Awns",
                "Sprouting": "Lodging",
                "FHB": "Winter Survival",
            })

        # ---- Spring Wheat class reclassification (VR12 CWSWS/CWSP -> mixed spring wheat bucket) ----
        if crop == "Spring Wheat (CWRS)" and sub in ("CWSWS", "CWSP"):
            crop = "Spring Wheat (CWRS / CPSR / CNHR / CWSWS)"

        # ---- Fall Rye Falling No / Ergot swap (VR16, idempotent) ----
        if crop == "Fall Rye":
            kv_rye = kv_to_dict(parse_kv(summary))
            if "Falling No" in kv_rye and "Ergot" in kv_rye:
                summary = rename_kv(summary, {
                    "Falling No": "__ERGOT_TMP__",
                    "Ergot": "__FALL_TMP__",
                })
                summary = rename_kv(summary, {
                    "__ERGOT_TMP__": "Ergot (%)",
                    "__FALL_TMP__": "Falling No (sec.)",
                })

        # ---- Oats Crown Rust / Stem Rust swap (VR21, idempotent) ----
        if crop == "Oats":
            kv_oat = kv_to_dict(parse_kv(summary))
            # Only swap when unpatched PDF values indicate the original swap (not on re-runs)
            if v.get("check") and "swap_applied" not in str(v.get("auditVersion") or "") and str(sask_data.get("version") or "").find("audited-v2") == -1:
                summary = rename_kv(summary, {
                    "Crown Rust": "__STEM_TMP__",
                    "Stem Rust": "__CROWN_TMP__",
                })
                summary = rename_kv(summary, {
                    "__STEM_TMP__": "Stem Rust",
                    "__CROWN_TMP__": "Crown Rust",
                })

        # ---- Annual Forages / Silage left-shift (VR36) ----
        if crop == "Annual Forages / Silage":
            summary = rename_kv(summary, {
                "Ca (%)": "NEL (Mcal/kg)",
                "P (%)": "Ca (%)",
                "K (%)": "Mg (%)",
                "Mg (%)": "P (%)",
            })

        # ---- Mustard White Rust 2a & 2v (VR32) ----
        if crop == "Mustard":
            nm_l = name.lower()
            if nm_l in MUSTARD_WHITE_RUST:
                r2a, r2v = MUSTARD_WHITE_RUST[nm_l]
                summary = set_kv(summary, {
                    "White Rust": None,
                    "White Rust 2a": r2a,
                    "White Rust 2v": r2v,
                })

        # ---- Field Peas column labels (VR26) ----
        if crop == "Field Peas":
            kv = kv_to_dict(parse_kv(summary))
            if kv.get("Seed Wt (g/1000)") in ("G", "F"):
                summary = rename_kv(summary, {"Seed Wt (g/1000)": "Greenness"})
            summary = rename_kv(summary, {"Fusarium Wilt": "Fusarium Root Rot"})

        # ---- Soybeans column labels (VR28) ----
        if crop == "Soybeans":
            summary = rename_kv(summary, {"Height/Extra": "Days to Mat vs S001-D8X"})
            if name.lower() == "wolf r2x":
                summary = set_kv(summary, {"Type": "RR2X"})
            if not sub or sub == "Soybeans":
                sub = "Herbicide-Tolerant"

        # ---- Fababeans White Flower check (VR30) ----
        if crop == "Fababeans" and "white flower" in sub.lower():
            check = "Check: Navi (100% yield, 3,930 kg/ha / 58 bu/ac)"

        # ---- Winter Wheat stale Radiant check mention (VR16) ----
        if crop == "Winter Wheat (CWRW)":
            check = re.sub(r",?\s*Radiant", "", check, flags=re.I)

        rec: dict[str, Any] = {
            "crop": crop,
            "subCategory": sub,
            "variety": name,
            "page": page,
            "pdfPage": vr_to_pdf_page(page),
            "check": check,
            "summary": summary,
        }

        # ---- Stewardship & Legal Bin-Run Notes ----
        nl = name.lower()
        notes: list[str] = []
        bin_run_blocked = False
        if nl in VB_REFUGE_MAP:
            refuge = VB_REFUGE_MAP[nl]
            notes.append(f"Midge Tolerant (VB / Sm1 gene): 10% interspersed refuge required (official refuge: {refuge}). Signed Stewardship Agreement restricts farm-saved bin-run seed.")
            bin_run_blocked = True
        if nl in CLEARFIELD_CEREALS:
            notes.append("Clearfield (IMI) tolerant — verify registered Group 2 herbicide & follow stewardship rotation rules.")
        if nl in HYBRID_FALL_RYE:
            notes.append("Hybrid Fall Rye (F1 hybrid) — purchase new certified seed annually; do not save bin-run seed.")
            bin_run_blocked = True
        if nl in HYBRID_MUSTARD:
            notes.append("Hybrid Brown Mustard (F1 hybrid) — 2026 SaskSeed Guide requires purchasing new seed annually.")
            bin_run_blocked = True
        if nl in SOLID_STEM:
            notes.append("Solid stem — strong resistance against wheat stem sawfly.")
        elif nl in SEMI_SOLID_STEM:
            notes.append("Semi-solid stem — moderate resistance to wheat stem sawfly.")
        if nl == "aac frontier":
            notes.append("Improved ergot resistance noted in 2026 SaskSeed Guide.")
        if nl == "cdc goldstar":
            notes.append("Malting barley: Prairie Malt / Sapporo closed-loop IP program.")
        if nl in ("sy stanza", "ab dram"):
            notes.append("Non-glycosidic nitrile (non-GN) all-malt / distilling profile.")
        if crop == "Soybeans" and sub == "Herbicide-Tolerant":
            notes.append("Trait-protected / PBR '91 soybean — verify TUA / seed-saving restrictions before planting farm-saved seed.")
            bin_run_blocked = True
        if notes:
            rec["stewardshipNote"] = " | ".join(notes)
        if bin_run_blocked:
            rec["binRunBlocked"] = True

        key = (crop, name.lower())
        if key in seen:
            continue
        seen.add(key)
        fixed.append(rec)

    # ---- Add Missing 2026 SaskSeed Varieties ----
    additions: list[dict[str, Any]] = [
        {
            "crop": "Spring Wheat (CWRS / CPSR / CNHR / CWSWS)",
            "subCategory": "TBA",
            "variety": "WPB Canmore",
            "page": "VR13",
            "pdfPage": 13,
            "check": "Check: AAC Brandon (100% yield)",
            "summary": "Years=1; Yield Area 1&2 (%)=124; Yield Area 3&4 (%)=119; Protein (%)=-2.3; Lodging=G; Stem Rust=I; Leaf Rust=R; Stripe Rust=R; Bunt=MS; FHB=I; Awned=N; Stem Solid=H; Rel Maturity (d)=+2; Seed Wt (mg)=+0.7; Vol Wt (kg/hL)=-3.5; Height (cm)=0",
            "stewardshipNote": "Pending CGC class designation (TBA); designated refuge variety for WPB Banff VB. Commercial seed expected fall 2027.",
        },
        {
            "crop": "Triticale",
            "subCategory": "Winter Habit",
            "variety": "Pika",
            "page": "VR15",
            "pdfPage": 15,
            "check": "Check: Metzger (100% yield)",
            "summary": "Years=6; Yield Area 1&2 (%)=100; Yield Area 3 (%)=101; Test Wt (kg/hL)=+0.5; Seed Wt (mg)=+3.9; Height (cm)=+15; Heading=+1; Maturity=0; Awns=Y; Lodging=P",
        },
        {
            "crop": "Fall Rye",
            "subCategory": "Hybrid",
            "variety": "KWS Trebiano",
            "page": "VR16",
            "pdfPage": 16,
            "check": "Check: Hazlet (100% yield)",
            "summary": "Years=8; Yield Area 1&2 (%)=130; Yield Area 3&4 (%)=127; Winter Survival=VG; Lodging=G; Ergot (%)=-0.4; Heading=0; Maturity=-1; Seed Wt (mg)=-2.2; Test Wt (kg/hL)=-0.5; Height (cm)=-7; Falling No (sec.)=+116",
            "stewardshipNote": "Hybrid Fall Rye (F1 hybrid) — purchase new certified seed annually; do not save bin-run seed.",
            "binRunBlocked": True,
        },
        {
            "crop": "Oats",
            "subCategory": "Oats",
            "variety": "CDC Westgate",
            "page": "VR21",
            "pdfPage": 21,
            "check": "Check: CS Camden (100% yield)",
            "summary": "Years=2; Yield Area 1&2 (%)=92; Yield Area 3&4 (%)=102; Test Wt (g/0.5L)=245; Hull (%)=22.1; Hull Colour=Tan; Plump (%)=86; Protein (%)=16.6; Maturity=VL; Height (cm)=116; Lodging=G",
        },
        {
            "crop": "Mustard",
            "subCategory": "Open-Pollinated Oriental",
            "variety": "AC Vulcan",
            "page": "VR32",
            "pdfPage": 32,
            "check": "Check: Cutlass (100% yield)",
            "summary": "Site Years=14; Yield (%)=98; Height (cm)=+1; Allyl Gluc=+0.8; Oil (%)=-0.4; Protein (%)=+0.4; Seed Wt (g/1000)=+0.1; Maturity=0; White Rust 2a=R; White Rust 2v=S",
        },
        {
            "crop": "Lentils",
            "subCategory": "Green Cotyledon",
            "variety": "CDC QG-4",
            "page": "VR24",
            "pdfPage": 24,
            "check": "Check: CDC Maxim CL (100% yield)",
            "summary": "Herbicide Tol=CL; Years=9; Yield Area 1&2 (%)=86; Yield Area 3&4 (%)=83; Height (cm)=36; Days to Flower=53; Maturity=E/M; Ascochyta=I; Anthracnose R1=MR; Seed Coat=green marble; Cotyledon=green; Seed Wt (g/1000)=33",
            "stewardshipNote": "Clearfield (IMI) tolerant — verify registered Group 2 herbicide & follow stewardship rotation rules.",
        },
        {
            "crop": "Chickpeas",
            "subCategory": "Desi",
            "variety": "CDC Sunset",
            "page": "VR25",
            "pdfPage": 25,
            "check": "Check: CDC Orion / CDC Leader",
            "summary": "Solo ADV Tol=yes; Years=6; Yield Area 1 (%)=93; Yield Area 2 (%)=98; Ascochyta=4.3; Height (cm)=45; Days to Flower=54; Maturity=M; Seed Wt (g/1000)=283; Seed Shape=A/P; Coat Colour=LT",
        },
        {
            "crop": "Soybeans",
            "subCategory": "Conventional",
            "variety": "OAC Prudence",
            "page": "VR29",
            "pdfPage": 29,
            "check": "Check: OAC Prudence (100% yield, 37.5% protein, 117d maturity)",
            "summary": "Distributor=SeCan; MG=00.3; Type=Con; Hilum=Y; Years=8; Yield (%)=100; Protein (%)=37.5; Days to Mat vs OAC Prudence=0; Maturity=117",
        },
        {
            "crop": "Soybeans",
            "subCategory": "Conventional",
            "variety": "CDC Cedar",
            "page": "VR29",
            "pdfPage": 29,
            "check": "Check: OAC Prudence (100% yield, 37.5% protein, 117d maturity)",
            "summary": "Distributor=SeCan; MG=000.5; Type=Con; Hilum=IY; Years=4; Yield (%)=105; Protein (%)=+1.5; Days to Mat vs OAC Prudence=-4; Maturity=113",
        },
        {
            "crop": "Soybeans",
            "subCategory": "Conventional",
            "variety": "AAC Halli",
            "page": "VR29",
            "pdfPage": 29,
            "check": "Check: OAC Prudence (100% yield, 37.5% protein, 117d maturity)",
            "summary": "Distributor=Interlake.org Inc.; MG=000.9; Type=Con; Hilum=Y; Years=5; Yield (%)=101; Protein (%)=-0.2; Days to Mat vs OAC Prudence=-1; Maturity=116",
        },
        {
            "crop": "Soybeans",
            "subCategory": "Conventional",
            "variety": "Liska",
            "page": "VR29",
            "pdfPage": 29,
            "check": "Check: OAC Prudence (100% yield, 37.5% protein, 117d maturity)",
            "summary": "Distributor=Prograin; MG=00.6; Type=Con; Hilum=IY; Years=3; Yield (%)=97; Protein (%)=+3.5; Days to Mat vs OAC Prudence=+1; Maturity=118",
        },
        {
            "crop": "Soybeans",
            "subCategory": "Conventional",
            "variety": "Siberia",
            "page": "VR29",
            "pdfPage": 29,
            "check": "Check: OAC Prudence (100% yield, 37.5% protein, 117d maturity)",
            "summary": "Distributor=Prograin; MG=00.2; Type=Con; Hilum=IY; Years=4; Yield (%)=113; Protein (%)=-1.1; Days to Mat vs OAC Prudence=-2; Maturity=115",
        },
    ]
    for rec in additions:
        k = (rec["crop"], rec["variety"].lower())
        if k not in seen:
            seen.add(k)
            fixed.append(rec)

    return {
        "source": sask_data.get("source", "2026 SaskSeed Guide — Varieties of Grain Crops"),
        "sourceUrl": SASK_PDF_URL,
        "version": "2027-01-01-saskseed-2026-audited-v2",
        "updatedAt": "2027-01-01",
        "ratingKey": sask_data.get("ratingKey", ""),
        "totalVarieties": len(fixed),
        "varieties": fixed,
    }


def patch_extended(ext_data: dict[str, Any]) -> dict[str, Any]:
    varieties = ext_data["varieties"]
    fixed: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()

    for v in varieties:
        crop = str(v.get("crop", "")).strip()
        sub = str(v.get("subCategory", "")).strip()
        name = str(v.get("variety", "")).strip()
        summary = str(v.get("summary", "")).strip()
        page = str(v.get("page", "")).strip()
        source_note = str(v.get("sourceNote", "")).strip()
        nl = name.lower()

        # Drop spurious Finola2 footnote artifact
        if crop == "Industrial Hemp" and nl == "finola2":
            continue

        notes: list[str] = []
        bin_run_blocked = False

        # ---- Canola (Hybrid) ----
        if crop == "Canola (Hybrid)":
            bin_run_blocked = True
            notes.append("F1 hybrid canola — purchase new certified seed each year (TUA / PBR '91 restrictions apply).")
            if nl in IP_OIL_CANOLA:
                notes.append("Specialty / High-Oleic IP oil contract variety — confirm delivery program & identity preservation.")
            if nl in OMITTED_CR_SUSCEPTIBLE_CANOLA:
                kv = kv_to_dict(parse_kv(summary))
                if "Clubroot" not in kv:
                    summary = set_kv(summary, {"Clubroot": "S"})
            if nl == "44h44":
                notes.append("Legacy Roundup Ready (RR) hybrid — verify current SK retail availability vs. TruFlex / Optimum GLY.")
            elif nl in LEGACY_CANOLA:
                notes.append("Older hybrid series — verify current 2026/2027 SK commercial availability with seed retailer.")
            if nl in ("pv 280 clc", "pv 783 tcn"):
                notes.append("Verify exact Clubroot resistance generation & pathotype profile (e.g., 3A/3D/3H) with Nutrien/Proven.")
            if nl in ("dk903tf", "dk905tf"):
                notes.append("Verify specialty oil vs. commodity contract status before seeding.")

        # ---- Corn (Grain & Silage) ----
        elif crop == "Corn (Grain & Silage)":
            bin_run_blocked = True
            if nl in PIONEER_AM_SET:
                summary = set_kv(summary, {"Herbicide Tol": "RR2+LL"})
                notes.append("AcreMax (AM) provides RR2 (glyphosate) + LL (glufosinate) tolerance plus above-ground Bt protection." + (" AMXT adds below-ground Corn Rootworm Bt." if nl == "p7527amxt" else ""))
            elif nl in PIONEER_PCE_SET:
                summary = set_kv(summary, {"Herbicide Tol": "Enlist+RR2+LL+FOP"})
                notes.append("PowerCore Enlist (PCE) tolerates Enlist (2,4-D choline), RR2 (glyphosate), LL (glufosinate), and FOPs, with above-ground Bt protection.")
            else:
                kv = kv_to_dict(parse_kv(summary))
                ht = kv.get("Herbicide Tol", "")
                if ht.upper() == "RR":
                    summary = set_kv(summary, {"Herbicide Tol": "RR2"})
            notes.append("F1 hybrid corn — buy new certified seed annually (TUA / refuge-in-bag stewardship applies).")
            if nl in LATE_CHU_CORN:
                notes.append("Late maturity (2500+ CHU): high frost risk for dryland SK grain corn — best suited for silage or irrigated southern/SE SK.")

        # ---- Potatoes (Seed) ----
        elif crop == "Potatoes (Seed)":
            if nl == "warba":
                sub = "White / Fresh Table"
            notes.append("CFIA Certified Seed Potatoes strongly recommended / required under Canadian Seeds Regulations (Part II) to prevent bacterial ring rot, PVY & late blight.")

        # ---- Perennial Forages & Pasture ----
        elif crop == "Perennial Forages & Pasture":
            if sub == "Bloat-Free Legumes & Clovers":
                if nl in BLOAT_FREE_LEGUMES:
                    sub = "Bloat-Free Legumes"
                elif nl in CLOVERS_NOT_BLOAT_FREE:
                    sub = "Clovers (Sweet & Red)"
            if nl == "polara":
                summary = set_kv(summary, {"Use": "Low-Coumarin White Sweet Clover (Caution: can cause bloat)"})
            if nl in ("norgold", "polara", "altaswede"):
                notes.append("NOT bloat-free — manage pasture grazing carefully to prevent livestock bloat.")
            if any(k in sub.lower() for k in ("legume", "alfalfa", "clover")) or nl in BLOAT_FREE_LEGUMES | CLOVERS_NOT_BLOAT_FREE:
                if nl in ("aac mountainview", "ac glenview", "melrose"):
                    notes.append("Legume inoculant: requires sainfoin-specific Rhizobium inoculant (different from alfalfa).")
                elif nl in ("oxley ii", "veldt"):
                    notes.append("Legume inoculant: requires cicer milkvetch-specific inoculant; slow establishment — plan weed control.")
                elif nl == "leo":
                    notes.append("Legume inoculant: requires birdsfoot trefoil-specific inoculant (Mesorhizobium loti).")
                elif nl == "altaswede":
                    notes.append("Legume inoculant: requires red clover inoculant (R. leguminosarum bv. trifolii).")
                else:
                    notes.append("Legume inoculant: use alfalfa/sweet clover Sinorhizobium meliloti inoculant.")
            if nl in ("spredor 4", "spredor 5", "rangelander", "yellowhead", "rugged", "beaver", "algonquin"):
                notes.append("Standard alfalfa (NOT bloat-free) — use bloat-management protocols when grazing pure stands.")
            if nl == "killarney":
                notes.append("Winterkill risk: Orchardgrass has poor-to-fair winter hardiness across much of SK without reliable snow cover.")
            if nl in ("arthur", "courtney"):
                notes.append("Moderate SK winter hardiness — best on irrigated, moist, or snow-trapping sites; confirm endophyte-free seed.")
            if nl == "revenue":
                notes.append("Slender wheatgrass typically persists 3–5 years (saline pioneer grass).")

        # ---- Industrial Hemp ----
        elif crop == "Industrial Hemp":
            bin_run_blocked = True
            notes.append("Health Canada Industrial Hemp Regulations: licence required, MUST plant pedigreed seed of an active LOAC cultivar (≤0.3% THC). Farm-saved / bin-run seed is NOT permitted.")

        # ---- Sunflowers ----
        elif crop == "Sunflowers":
            bin_run_blocked = True
            if nl == "camaro ii":
                summary = set_kv(summary, {"Use": "NuSun Mid-Oleic Oilseed (verify Clearfield trait)"})
            if nl == "n4h470 cl plus":
                summary = set_kv(summary, {"Herbicide Tol": "CL Plus"})
            if nl == "p64he188":
                notes.append("Later-maturing 64-series hybrid — best confined to SE SK / southern MB.")
            if nl in ("talon", "ld 5009"):
                notes.append("Verify active 2026 Western Canadian commercial registration & distributor before ordering.")
            if sub.lower() == "confection":
                notes.append("Confection sunflower (~115–125 frost-free days): best suited for southern / SE SK.")
            notes.append("F1 hybrid sunflower — buy new certified seed annually.")

        # ---- Dry Beans & Specialty ----
        elif crop == "Dry Beans & Specialty":
            if nl == "nq94pt":
                notes.append("Quinoa — total production contract only; check NorQuin for active SK cultivars (incl. NQ19R, NQ20W, NQ20BL).")
            elif "bean" in sub.lower() or "kidney" in summary.lower() or "great northern" in sub.lower():
                notes.append("Inoculate dry beans with Rhizobium phaseoli (not pea/lentil inoculant).")

        rec: dict[str, Any] = {
            "crop": crop,
            "subCategory": sub,
            "variety": name,
            "page": page,
            "sourceNote": source_note,
            "summary": summary,
        }
        if notes:
            rec["stewardshipNote"] = " | ".join(notes)
        if bin_run_blocked:
            rec["binRunBlocked"] = True

        key = (crop, nl)
        if key in seen:
            continue
        seen.add(key)
        fixed.append(rec)

    # Add missing 2026 SaskSeed VR27 Dry Bean varieties
    vr27_beans = [
        ("CDC Turtle Mountain", "Black", "VR27", "2026 SaskSeed VR27", "Maturity=Mid; Herbicide Tol=Conventional; Use=Black Dry Bean; Lodging=G"),
        ("AAC Shock", "Navy", "VR27", "2026 SaskSeed VR27", "Maturity=Mid; Herbicide Tol=Conventional; Use=Navy Dry Bean; Lodging=G"),
        ("CDC Whitetrack", "Navy", "VR27", "2026 SaskSeed VR27", "Maturity=Mid; Herbicide Tol=Conventional; Use=Navy Dry Bean; Lodging=VG"),
        ("CDC Ray", "Flor de Junio", "VR27", "2026 SaskSeed VR27", "Maturity=Mid-Late; Herbicide Tol=Conventional; Use=Flor de Junio Dry Bean; Lodging=G"),
        ("CDC Sunburst", "Yellow", "VR27", "2026 SaskSeed VR27", "Maturity=Mid; Herbicide Tol=Conventional; Use=Yellow Dry Bean; Lodging=G"),
    ]
    for nm, sub, pg, sn, sm in vr27_beans:
        k = ("Dry Beans & Specialty", nm.lower())
        if k not in seen:
            seen.add(k)
            fixed.append({
                "crop": "Dry Beans & Specialty",
                "subCategory": sub,
                "variety": nm,
                "page": pg,
                "pdfPage": 27,
                "sourceNote": sn,
                "summary": sm,
                "stewardshipNote": "Inoculate dry beans with Rhizobium phaseoli (not pea/lentil inoculant). Verify contract/irrigation suitability.",
            })

    return {
        "source": ext_data.get("source", "SK Commercial Seed Benchmarks — Audited"),
        "version": "2027-01-01-sk-ext-seeds-audited-v2",
        "updatedAt": "2027-01-01",
        "ratingKey": "Commercial trait & maturity summaries (verify exact performance, oil/contract specs & TUA terms with seed supplier; SK class cost estimates in UI).",
        "totalVarieties": len(fixed),
        "varieties": fixed,
    }


def main() -> int:
    sask_raw = json.loads(SASK_PATH.read_text(encoding="utf-8"))
    ext_raw = json.loads(EXT_PATH.read_text(encoding="utf-8"))

    sask_new = patch_saskseed(sask_raw)
    ext_new = patch_extended(ext_raw)

    SASK_PATH.write_text(json.dumps(sask_new, indent=2, ensure_ascii=False), encoding="utf-8")
    EXT_PATH.write_text(json.dumps(ext_new, indent=2, ensure_ascii=False), encoding="utf-8")

    # Integrity Gate
    all_v = sask_new["varieties"] + ext_new["varieties"]
    dups_s = len(sask_new["varieties"]) - len({(v["crop"], v["variety"].lower()) for v in sask_new["varieties"]})
    dups_e = len(ext_new["varieties"]) - len({(v["crop"], v["variety"].lower()) for v in ext_new["varieties"]})
    bad_names = [v["variety"] for v in all_v if v["variety"].strip().lower() in ("cdc", "aac", "sy", "cs", "ac", "finola2")]
    bad_subs = [v["subCategory"] for v in sask_new["varieties"] if "relative to" in v["subCategory"].lower() or re.search(r"\d$", v["subCategory"])]
    bad_pdf = [v["variety"] for v in sask_new["varieties"] if not v.get("pdfPage")]
    empty_sum = [v["variety"] for v in all_v if not str(v.get("summary", "")).strip()]

    print(f"SASKSEED v2 written: {len(sask_new['varieties'])} varieties")
    print(f"EXTENDED v2 written: {len(ext_new['varieties'])} varieties")
    print(f"COMBINED TOTAL: {len(all_v)}")
    print(f"INTEGRITY -> dups_s={dups_s} dups_e={dups_e} bad_names={bad_names} bad_subs={len(bad_subs)} bad_pdf={len(bad_pdf)} empty_sum={len(empty_sum)}")
    if any([dups_s, dups_e, bad_names, bad_subs, bad_pdf, empty_sum]):
        print("SAMPLE bad_subs:", bad_subs[:5])
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
