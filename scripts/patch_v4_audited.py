#!/usr/bin/env python3
"""
Apply verified v4 clinical/agronomic audit fixes from the 3 domain subagents
(Herbicide/Adjuvant, Fungicide/Seed/PGR, Insecticide/Inoculant) to:
  - data/sk_crop_protection_catalog.json
  - data/sk_extended_crop_protection.json

Keeps every change deterministic, auditable, and re-runnable after build_sk_crop_protection.py.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
BASE_PATH = REPO / "data" / "sk_crop_protection_catalog.json"
EXT_PATH = REPO / "data" / "sk_extended_crop_protection.json"


def norm_ws(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def rebuild_excerpt(item: dict) -> str:
    parts = [f"Company: {item.get('company', '')}."]
    if item.get("provinceWarning"):
        parts.append(f"REGIONAL NOTICE: {item['provinceWarning']}")
    if item.get("cropTraitNote"):
        parts.append(f"NOTE: {item['cropTraitNote']}")
    if item.get("formulation"):
        parts.append(f"Formulation: {str(item['formulation'])[:280]}.")
    if item.get("registeredCrops"):
        parts.append(f"Registered Crops: {', '.join(item['registeredCrops'])}.")
    t = item.get("targets") or {}
    t_all = list(t.get("weeds") or []) + list(t.get("insects") or []) + list(t.get("diseases") or []) + list(t.get("pgr") or [])
    if t_all:
        parts.append(f"Targets Controlled/Suppressed: {', '.join(t_all)}.")
    kr = item.get("keyRestrictions") or {}
    r_bits = []
    for k, lbl in (
        ("rainfall", "Rainfall"),
        ("rei", "REI"),
        ("phi", "PHI"),
        ("grazing", "Grazing"),
        ("recropping", "Re-cropping"),
        ("inoculantCompat", "Inoculants"),
    ):
        if kr.get(k):
            r_bits.append(f"{lbl}: {str(kr[k])[:180]}")
    if r_bits:
        parts.append("Restrictions: " + " | ".join(r_bits) + ".")
    if item.get("hazardRating"):
        parts.append(f"Hazard Rating: {str(item['hazardRating'])[:160]}.")
    return norm_ws(" ".join(parts))


def add_unique(lst: list[str], vals: list[str]) -> list[str]:
    out = list(lst or [])
    for v in vals:
        if v not in out:
            out.append(v)
    return out


def remove_vals(lst: list[str], bad: set[str]) -> list[str]:
    return [x for x in (lst or []) if x not in bad]


def main() -> int:
    base_data = json.loads(BASE_PATH.read_text(encoding="utf-8"))
    ext_data = json.loads(EXT_PATH.read_text(encoding="utf-8"))
    base_prods = base_data["products"]
    ext_prods = ext_data["products"]

    # Map base products by normalized clean name (and page for disambiguated duplicates like Minuet)
    by_clean: dict[str, dict] = {}
    for p in base_prods:
        ck = p["name"].rstrip("*").strip().lower()
        by_clean.setdefault(ck, p)

    # ---- 1. HERBICIDE & ADJUVANT CRITICAL FIXES ----
    if p := by_clean.get("quizalofop"):
        p["registeredCrops"] = remove_vals(p["registeredCrops"], {"Spring Wheat", "Winter Wheat", "Durum Wheat"})
    if p := by_clean.get("dicamba/fluroxypyr"):
        p["registeredCrops"] = ["Spring Wheat", "Durum Wheat", "Barley"]
    for k in ("intruvix*/intruvix ii", "intruvix/intruvix ii"):
        if p := by_clean.get(k):
            p["registeredCrops"] = remove_vals(p["registeredCrops"], {"Mustard", "Alfalfa & Clovers"})
    if p := by_clean.get("bentazon"):
        p["registeredCrops"] = remove_vals(p["registeredCrops"], {"Winter Wheat"})
    if p := by_clean.get("vanquish"):
        p["registeredCrops"] = ["Non-Cropland / Industrial Sites Only (Do NOT apply to cropland)"]
    if p := by_clean.get("glyphosate"):
        p["registeredCrops"] = add_unique(
            p["registeredCrops"],
            ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Mustard", "Fababeans", "Dry Beans", "Lupins"],
        )
    for k in ("mcpa", "2,4-d"):
        if p := by_clean.get(k):
            if "Fall Rye" in p["registeredCrops"] and "Spring Rye" in p["registeredCrops"]:
                p["registeredCrops"] = remove_vals(p["registeredCrops"], {"Rye"})
    if p := by_clean.get("2,4-d"):
        kr = p.setdefault("keyRestrictions", {})
        if not kr.get("rainfall"):
            kr["rainfall"] = "Amine formulations: ~4 hours | Ester formulations: ~2 hours (verify exact product label)."
    for k, note in (
        ("diquat", "Note: Certain discontinued brand formulations (e.g., Craven*) are marked 'no longer manufactured' in the 2026 SK Guide."),
        ("glufosinate 150, 180, 280 sn", "Note: Certain discontinued brand formulations (e.g., Justice*) are marked 'no longer manufactured' in the 2026 SK Guide."),
    ):
        if p := by_clean.get(k):
            if not p.get("discontinuedNote"):
                p["discontinuedNote"] = note

    # ---- 2. FUNGICIDE, SEED TREATMENT & PGR FIXES ----
    for k in ("roxar", "tilmor 240 ec"):
        if p := by_clean.get(k):
            p["registeredCrops"] = add_unique(p["registeredCrops"], ["Spring Wheat", "Durum Wheat", "Winter Wheat"])
    if p := by_clean.get("moddus"):
        p["registeredCrops"] = ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats", "Forages & Grasses"]
    if p := by_clean.get("evergol rise"):
        p["registeredCrops"] = add_unique(p["registeredCrops"], ["Fababeans"])
    if p := by_clean.get("metalaxyl"):
        p["registeredCrops"] = add_unique(p["registeredCrops"], ["Forages & Grasses"])
    if p := by_clean.get("teraxxa f4"):
        p["company"] = re.sub(r"^\d+\s+", "", p.get("company", ""))
    if p := by_clean.get("vibrance total"):
        p.setdefault("keyRestrictions", {})["inoculantCompat"] = (
            "Seed-applied fungicides may impact live Rhizobia inoculants — verify compatibility and planting-window hours, "
            "and recalibrate air-drill metering after treating seed."
        )
    if p := by_clean.get("storox"):
        p["targets"]["diseases"] = add_unique(p["targets"]["diseases"], ["Fusarium Root / Seedling Rot", "Bacterial Blight / Ring Rot"])

    # Minuet specifically on Seed Treatment p.662
    for p in base_prods:
        if p["name"].rstrip("*").strip().lower() == "minuet" and p.get("page") == 662:
            p["registeredCrops"] = remove_vals(p["registeredCrops"], {"Spring Wheat", "Winter Wheat"})
            p["registeredCrops"] = add_unique(p["registeredCrops"], ["Lupins"])
            p["targets"]["diseases"] = remove_vals(p["targets"]["diseases"], {"Early / Late Blight (Potato)"})
            if "product company active ingredient" in p.get("formulation", "").lower():
                p["formulation"] = "Bacillus subtilis strain QST 713 biological fungicide (verify concentration & PCP# on PMRA label)."

    # Restore Fusarium Root / Seedling Rot on the 21 verified Seed Treatments
    seed_fusarium_names = {
        "cruiser maxx corn", "cruiser maxx potato extreme", "emesto complete",
        "emesto silver fungicide seed treatment", "evergol rise", "helix vibrance",
        "intego suite cereals of", "maxim quattro", "mertect sc",
        "prosper evergol seed treatment", "raxil rise", "sharda meteb 11st",
        "stadium", "straxan", "storox", "tarian md", "teraxxa f4",
        "trifloxystrobin + metalaxyl", "vayantis iv (co-pack)", "vibrance total",
        "vibrance ultra potato",
    }
    for p in base_prods:
        if p["section"] == "Seed Treatment" and p["name"].rstrip("*").strip().lower() in seed_fusarium_names:
            p["targets"]["diseases"] = add_unique(p["targets"]["diseases"], ["Fusarium Root / Seedling Rot"])

    # Remove false "Phytophthora Root Rot" from foliar/tuber late-blight & pink-rot products
    false_phyto_names = {
        "azoxystrobin", "boscalid", "chlorothalonil", "curzate", "evito 480",
        "fluazinam", "forum", "gavel df fungicide", "lifegard wg", "mancozeb",
        "orondis ultra", "phosphorous acid", "phostrol", "pyraclostrobin",
        "ranman 400sc", "reason 500sc", "revus", "ridomil gold products",
        "serifel", "tanos", "zampro", "vibrance ultra potato",
    }
    for p in base_prods:
        if p["name"].rstrip("*").strip().lower() in false_phyto_names:
            p["targets"]["diseases"] = remove_vals(p["targets"]["diseases"], {"Phytophthora Root Rot"})

    # Remove false "Early / Late Blight (Potato)" from non-potato/non-blight products
    false_blight_names = {
        "azoxystrobin and prothioconazole", "dyax", "elatus era", "gauntlet",
        "maxentis", "miravis neo 300se", "oxidate fc", "propiconazole + azoxystrobin",
    }
    for p in base_prods:
        if p["name"].rstrip("*").strip().lower() in false_blight_names:
            p["targets"]["diseases"] = remove_vals(p["targets"]["diseases"], {"Early / Late Blight (Potato)"})

    # ---- 3. INSECTICIDE MRL / PHI SAFETY & MISSING TARGETS/CROPS ----
    phi_fixes = {
        "voliam xpress": {
            "phi": "Canola / Mustard / Potatoes: 7 days | Pulses (Peas, Lentils, Chickpeas, Dry Beans, Fababeans) & Corn Silage: 14 days | Soybeans & Field Corn Grain: 21 days",
            "rei": "24 hours (see PMRA lambda-cyhalothrin re-evaluation restrictions).",
        },
        "sivanto prime": {
            "phi": "Pulses / Canola / Potatoes / Alfalfa: 7 days | Corn Grain/Stover & Soybean Grain: 21 days",
            "grazing": "Potatoes: DO NOT graze | Corn, Pulses, Soybeans & Alfalfa: 7 days.",
        },
        "sivanto energy": {
            "phi": "Do not apply after 6-leaf stage of crop development (100 days). Brassica carinata: NOT for food or feed.",
        },
        "deltamethrin": {
            "phi": "3–100 days depending on crop — verify exact crop PHI on PMRA label.",
            "rei": "12 hours (red clover & field crops).",
            "grazing": "Red clover: DO NOT feed or graze treated crop.",
        },
        "rimon 10 ec": {"phi": "14 days"},
        "success insecticide": {"phi": "7 days"},
        "thimet 20g": {"phi": "90 days after planting"},
        "admire 240": {"phi": "7 days"},
        "acetamiprid": {"phi": "1–7 days depending on crop — verify PMRA label."},
        "carbine/beleaf 50sg": {"phi": "7 days"},
        "cypermethrin": {"phi": "5–70 days depending on crop — verify PMRA label."},
        "intrepid": {"phi": "3–21 days depending on crop — verify PMRA label."},
        "permethrin": {"phi": "1–30 days depending on crop — verify PMRA label."},
        "scorpio ant and insect bait": {"phi": "7–28 days depending on crop — verify PMRA label."},
        "silencer duo": {"phi": "1–28 days depending on crop — verify PMRA label."},
    }
    for k, kv in phi_fixes.items():
        if p := by_clean.get(k):
            p.setdefault("keyRestrictions", {}).update(kv)

    if p := by_clean.get("silencer duo"):
        p["cropTraitNote"] = (
            "PMRA lambda-cyhalothrin re-evaluation: livestock-feed / grazing / silage / aftermath feeding restrictions apply — verify current PMRA label before feeding treated crops."
        )

    insect_additions = {
        "chlorantraniliprole": ["Diamondback Moth", "Colorado Potato Beetle"],
        "actara": ["Colorado Potato Beetle"],
        "deltamethrin": ["Colorado Potato Beetle", "Cabbage Seedpod Weevil"],
        "imidan wp insecticide": ["Colorado Potato Beetle"],
        "permethrin": ["Colorado Potato Beetle"],
        "silencer duo": ["Cabbage Seedpod Weevil", "European Corn Borer"],
        "verimark": ["Flea Beetles"],
        "malathion": ["European Corn Borer"],
    }
    for k, ins in insect_additions.items():
        if p := by_clean.get(k):
            p["targets"]["insects"] = add_unique(p["targets"]["insects"], ins)

    crop_additions = {
        "carbine/beleaf 50sg": ["Field Peas"],
        "scorpio ant and insect bait": ["Fababeans"],
        "lambda-cyhalothrin": ["Rye"],
    }
    for k, crs in crop_additions.items():
        if p := by_clean.get(k):
            p["registeredCrops"] = add_unique(p["registeredCrops"], crs)

    if p := by_clean.get("permethrin"):
        if "Spring Wheat" in p["registeredCrops"] and "Durum Wheat" in p["registeredCrops"]:
            p["registeredCrops"] = remove_vals(p["registeredCrops"], {"Wheat (Spring / Durum)"})

    # Rebuild excerpts for all base monographs
    for p in base_prods:
        p["excerpt"] = rebuild_excerpt(p)

    # Re-index after updates
    base_by_clean = {p["name"].rstrip("*").strip().lower(): p for p in base_prods}

    # ---- 4. EXTENDED BRAND VARIANTS CLEANUP & PROPAGATION ----
    drop_ext_names = {"l of vayantis", "and 54.72l of vibrance trio", "480ec"}
    rename_ext = {
        "263 120 as": "AC 299,263 120 AS",
        "or adama mcpa ester": "ADAMA MCPA Ester",
        "4-d ester 700": "2,4-D Ester 700",
        "4-d ester 700 ii": "2,4-D Ester 700 II",
        "c anuck": "Canuck",
        "s pitfire 50 sc": "Spitfire 50 SC",
        "and double trouble": "Double Trouble",
        "and adama quizalofop": "ADAMA Quizalofop",
        "ad a ma fluroxypyr 180 ec": "ADAMA Fluroxypyr 180 EC",
        "ad a ma mcpa 2 eh ester 600": "ADAMA MCPA 2 EH Ester 600",
        "or viking fluroxypyr": "Viking Fluroxypyr",
        "maxunitech gufosinate 200 sn": "Maxunitech Glufosinate 200 SN",
    }
    discontinued_ext_names = {
        "craven", "starbuck", "ipco brotex 480", "leader",
        "accent", "pinnacle sg toss-n-go", "intruvix a", "justice",
    }

    cleaned_ext: list[dict] = []
    for v in ext_prods:
        nl = v["name"].strip().lower()
        if nl in drop_ext_names:
            continue
        if nl in rename_ext:
            v["name"] = rename_ext[nl]
            nl = v["name"].lower()
        # Fix Rorvik wrong PCP#35005 (belongs to Cosayr)
        if nl == "rorvik":
            v["pcp"] = ""
            v["pcpNumbers"] = [x for x in (v.get("pcpNumbers") or []) if x != "PCP#35005"]
            v["company"] = "FMC / Viking / Sector Co-pack (verify PCP# on PMRA label)"
        # Fix Clethodim owner typo
        if nl in ("ipco graminx complete", "co-op patron complete"):
            pcp = v.get("pcp", "")
            v["company"] = f"Interprovincial Cooperative Ltd. ({pcp})" if pcp else "Interprovincial Cooperative Ltd."
        # Mark discontinued variants accurately
        if nl in discontinued_ext_names:
            v["discontinuedNote"] = "Marked 'no longer manufactured' in 2026 SK Guide — check remaining stock / PMRA label."
        # Propagate audited parent crops, targets, keyRestrictions & cropTraitNote
        act_k = (v.get("active") or "").rstrip("*").strip().lower()
        parent = base_by_clean.get(act_k)
        if parent and v.get("section") not in ("Adjuvant", "Inoculant"):
            v["registeredCrops"] = list(parent["registeredCrops"])
            v["targets"] = {tk: list(tv) for tk, tv in parent["targets"].items()}
            v["keyRestrictions"] = dict(parent.get("keyRestrictions") or {})
            if parent.get("cropTraitNote"):
                v["cropTraitNote"] = parent["cropTraitNote"]
            v["excerpt"] = rebuild_excerpt(v)
        cleaned_ext.append(v)

    base_data["version"] = "2027-01-01-sk-g2cp-2026-audited-v4"
    base_data["productCount"] = len(base_prods)
    ext_data["totalProducts"] = len(cleaned_ext)
    ext_data["products"] = cleaned_ext

    BASE_PATH.write_text(json.dumps(base_data, indent=2, ensure_ascii=False), encoding="utf-8")
    EXT_PATH.write_text(json.dumps(ext_data, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"PATCHED v4 -> base: {len(base_prods)}, ext: {len(cleaned_ext)}, total: {len(base_prods) + len(cleaned_ext)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
