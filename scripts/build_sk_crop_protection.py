#!/usr/bin/env python3
"""
Build verified Saskatchewan Crop Protection & Pesticide JSON catalogs directly from
the official 2026 Saskatchewan Guide to Crop Protection PDF (SK-G2CP-2026.pdf).

Outputs:
  - data/sk_crop_protection_catalog.json   (verified monographs + Stored Grain + PGR + fertilizerReference)
  - data/sk_extended_crop_protection.json  (verified brand variants + SK Adjuvants pp.40-42 + Inoculants)
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import pymupdf

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PDF = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "6bccc675-98d9-4b01-89b2-9efa75aaf218/scratch/SK-G2CP-2026.pdf"
)
BASE_OUT = REPO_ROOT / "data" / "sk_crop_protection_catalog.json"
EXT_OUT = REPO_ROOT / "data" / "sk_extended_crop_protection.json"

RUNNING_HEADERS = {
    "weed control",
    "product pages",
    "foliar fungicides",
    "foliar fungicide product pages",
    "seed treatments",
    "seed treatment product pages",
    "insect control",
    "insecticide product pages",
    "plant growth regulator",
    "disease control",
    "notes",
    "introduction",
}

# Known adjuvant / surfactant / crop oil names — NEVER classify as active pesticide brands or Herbicide PCP#s
ADJUVANT_CO_PACK_RE = re.compile(
    r"\b(adjuvant|crop\s*oil|oil\s*concentrate|surfactant|amigo|merge|turbocharge|agral|"
    r"assist|score\s*adjuvant|gateway|enhance|hasten|interlock|masterlock|strikelock|"
    r"liberate|li\s*700|compa\s*n?ero|surf-act|x-act|patron\s*adjuvant|x-surf|"
    r"citowett|cornerstone|sylgard|carrier|super\s*spreader|addit|adigor|cohere|"
    r"marengo|hiactivate|journey\s*hsoc|ag-?surf|ag surf|icon|sentry|companion|impress|"
    r"pro-surf|sure-mix|soya?\s*oil|mso\b|cropoil)\b",
    re.I,
)

KNOWN_COMPANY_PREFIXES = (
    "ADAMA", "AgraCity", "Albaugh", "AMVAC", "BASF", "Bayer", "Belchim",
    "Cattleland", "Corteva", "Degesch", "Engelhard", "Farmers Business",
    "Farmer's Business", "Federated", "FMC", "Gowan", "Hedley", "Interprovincial",
    "IPCO", "Loveland", "Maxunitech", "NewAgco", "Nippon", "NM Bartlett",
    "N.M. Bartlett", "Nufarm", "Nutrien", "Orkin", "Parijat", "Sharda",
    "Sipcam", "Syngenta", "UPL", "Valent", "Vincere", "W. Neudorff",
    "WinField", "Woodstream", "Bioprotec", "Heads Up", "AEF Global",
    "MustGrow", "Premier", "Certis", "Marrone", "Plant Products",
)

# Canonical crop rules (applied ONLY on masked, exclusion-filtered registered-use text)
MASK_NON_CROP_PHRASES = re.compile(
    r"\b("
    r"wild\s+oats?|volunteer\s+(?:oats?|wheat|barley|canola|flax|mustard|corn|soybeans?|peas?|lentils?|rye|canary\s*seed|cereals?)|"
    r"tame\s+mustard\s+volunteer|"
    r"wild\s+mustard|hedge\s+mustard|ball\s+mustard|dog\s+mustard|wormseed\s+mustard|"
    r"wild\s+buckwheat|tartary\s+buckwheat|"
    r"foxtail\s+barley|"
    r"hemp[-\s]?nettle|"
    r"corn\s+spurry|"
    r"(?:european\s+)?corn\s+borer|corn\s+earworm|corn\s+rootworm|corn\s+leaf\s+aphid|"
    r"pea\s+aphid|pea\s+leaf\s+weevil|"
    r"alfalfa\s+(?:looper|weevil|plant\s+bug|blotch\s+leafminer)|"
    r"sweet\s+clover\s+weevil|lesser\s+clover\s+leaf\s+weevil|"
    r"wheat\s+(?:midge|stem\s+sawfly|curl\s+mite|bran|bulb\s+fly)|"
    r"soy\s+(?:bean\s+oil|lecithin)|"
    r"forage\s+koch[ia]+|"
    r"canary\s+grass|"
    r"field\s+violet|corn\s+oil|canola\s+oil|soybean\s+oil"
    r")\b",
    re.I,
)

CROP_RULES: list[tuple[str, re.Pattern[str]]] = [
    ("Barley", re.compile(r"\bbarley\b", re.I)),
    ("Oats", re.compile(r"\boats?\b", re.I)),
    ("Fall Rye", re.compile(r"\b(fall\s+rye|winter\s+rye|rye\s*\(fall)\b", re.I)),
    ("Spring Rye", re.compile(r"\bspring\s+rye\b", re.I)),
    ("Rye", re.compile(r"\brye\b", re.I)),
    ("Triticale", re.compile(r"\btriticale\b", re.I)),
    ("Canola", re.compile(r"\b(canola|rapeseed)\b", re.I)),
    ("Flax", re.compile(r"\b(flax|solin)\b", re.I)),
    ("Mustard", re.compile(r"\bmustard\b", re.I)),
    ("Field Peas", re.compile(r"\b(field\s+peas?|dry\s+peas?|peas?)\b", re.I)),
    ("Lentils", re.compile(r"\blentils?\b", re.I)),
    ("Chickpeas", re.compile(r"\bchickpeas?\b", re.I)),
    ("Fababeans", re.compile(r"\b(faba\s*beans?|fababeans?)\b", re.I)),
    ("Dry Beans", re.compile(r"\b(dry\s+beans?|white\s+beans?|pinto\s*beans?|kidney\s+beans?|navy\s+beans?|black\s+beans?|Phaseolus\s+vulgaris|beans\s*\(dry|\bdry,\s*snap|(?<!faba\s)(?<!faba)(?<!soy)(?<!soy\s)\bbeans?\b)\b", re.I)),
    ("Soybeans", re.compile(r"\bsoy\s*beans?\b", re.I)),
    ("Corn", re.compile(r"\b(field\s+corn|silage\s+corn|sweet\s+corn|grain\s+corn|corn)\b", re.I)),
    ("Potatoes", re.compile(r"\bpotato(es)?\b", re.I)),
    ("Sunflowers", re.compile(r"\bsunflowers?\b", re.I)),
    ("Canary Seed", re.compile(r"\bcanary\s*seed\b", re.I)),
    ("Industrial Hemp", re.compile(r"\b(industrial\s+hemp|hemp)\b", re.I)),
    ("Quinoa", re.compile(r"\bquinoa\b", re.I)),
    ("Buckwheat", re.compile(r"\bbuckwheat\b", re.I)),
    ("Millet", re.compile(r"\bmillet\b", re.I)),
    ("Safflower", re.compile(r"\bsafflower\b", re.I)),
    ("Borage", re.compile(r"\bborage\b", re.I)),
    ("Camelina", re.compile(r"\bcamelina\b", re.I)),
    ("Carinata", re.compile(r"\bcarinata\b", re.I)),
    ("Coriander", re.compile(r"\bcoriander\b", re.I)),
    ("Caraway", re.compile(r"\bcaraway\b", re.I)),
    ("Lupins", re.compile(r"\blupins?\b", re.I)),
    ("Sugar Beets", re.compile(r"\bsugar\s*beets?\b", re.I)),
    ("Alfalfa & Clovers", re.compile(r"\b(alfalfa|clover|trefoil|sainfoin|vetch)\b", re.I)),
    ("Forages & Grasses", re.compile(r"\b(forage\s+grass(?:es)?|seedling\s+grasses|creeping\s+red\s+fescue|bromegrass|fescue|timothy|wheatgrass|orchardgrass|perennial\s+ryegrass|established\s+grasses|turf|sod)\b", re.I)),
    ("Pastures & Rangeland", re.compile(r"\b(pastures?|rangelands?)\b", re.I)),
]

# Rich target dictionary across Weeds, Insects, Diseases, and PGR
TARGET_RULES: list[tuple[str, str, re.Pattern[str]]] = [
    # Weeds
    ("Wild Oats", "weed", re.compile(r"\bwild\s+oats?\b", re.I)),
    ("Kochia", "weed", re.compile(r"\bkochia\b", re.I)),
    ("Cleavers", "weed", re.compile(r"\bcleavers?\b", re.I)),
    ("Canada Thistle", "weed", re.compile(r"\bcanada\s+thistle\b", re.I)),
    ("Green Foxtail", "weed", re.compile(r"\b(green\s+foxtail|foxtail\s*\([^)]*green)\b", re.I)),
    ("Yellow Foxtail", "weed", re.compile(r"\b(yellow\s+foxtail|foxtail\s*\([^)]*yellow)\b", re.I)),
    ("Foxtail Barley", "weed", re.compile(r"\bfoxtail\s+barley\b", re.I)),
    ("Barnyard Grass", "weed", re.compile(r"\bbarnyard\s*grass\b", re.I)),
    ("Wild Buckwheat", "weed", re.compile(r"\bwild\s+buckwheat\b", re.I)),
    ("Lamb's-quarters", "weed", re.compile(r"\blamb['’]?s[-\s]?quarters?\b", re.I)),
    ("Redroot Pigweed", "weed", re.compile(r"\bredroot\s+pigweed\b", re.I)),
    ("Volunteer Canola", "weed", re.compile(r"\bvolunteer\s+canola\b", re.I)),
    ("Volunteer Cereals", "weed", re.compile(r"\bvolunteer\s+(?:cereals?|wheat|barley|oats|rye|canary\s*seed)\b", re.I)),
    ("Wild Mustard", "weed", re.compile(r"\bwild\s+mustard\b", re.I)),
    ("Stinkweed", "weed", re.compile(r"\bstinkweed\b", re.I)),
    ("Shepherd's-purse", "weed", re.compile(r"\bshepherd['’]?s[-\s]?purse\b", re.I)),
    ("Flixweed", "weed", re.compile(r"\bflixweed\b", re.I)),
    ("Dandelion", "weed", re.compile(r"\bdandelion\b", re.I)),
    ("Perennial Sow-thistle", "weed", re.compile(r"\bperennial\s+sow[-\s]?thistle\b", re.I)),
    ("Annual Sow-thistle", "weed", re.compile(r"\b(?:annual|spiny(?:\s+annual)?)\s+sow[-\s]?thistle\b", re.I)),
    ("Quackgrass", "weed", re.compile(r"\bquack\s*grass\b", re.I)),
    ("Chickweed", "weed", re.compile(r"\bchickweed\b", re.I)),
    ("Hemp-nettle", "weed", re.compile(r"\bhemp[-\s]?nettle\b", re.I)),
    ("Smartweed / Lady's-thumb", "weed", re.compile(r"\b(smartweed|lady['’]?s[-\s]?thumb)\b", re.I)),
    ("Cow Cockle", "weed", re.compile(r"\bcow\s+cockle\b", re.I)),
    ("Russian Thistle", "weed", re.compile(r"\brussian\s+thistle\b", re.I)),
    ("Round-leaved Mallow", "weed", re.compile(r"\bround[-\s]?leaved\s+mallow\b", re.I)),
    ("Scentless Chamomile", "weed", re.compile(r"\bscentless\s+chamomile\b", re.I)),
    ("Narrow-leaved Hawk's-beard", "weed", re.compile(r"\bnarrow[-\s]?leaved\s+hawk['’]?s[-\s]?beard\b", re.I)),
    ("Downy Brome", "weed", re.compile(r"\bdowny\s+brome\b", re.I)),
    ("Japanese Brome", "weed", re.compile(r"\bjapanese\s+brome\b", re.I)),
    ("Persian Darnel", "weed", re.compile(r"\bpersian\s+darnel\b", re.I)),
    ("Night-flowering Catchfly", "weed", re.compile(r"\bnight[-\s]?flowering\s+catchfly\b", re.I)),
    ("White Cockle", "weed", re.compile(r"\bwhite\s+cockle\b", re.I)),
    ("Prickly / Blue Lettuce", "weed", re.compile(r"\b(prickly\s+lettuce|blue\s+lettuce)\b", re.I)),
    ("Ragweed", "weed", re.compile(r"\bragweed\b", re.I)),
    ("Nightshade", "weed", re.compile(r"\bnightshade\b", re.I)),
    ("Volunteer Flax", "weed", re.compile(r"\bvolunteer\s+flax\b", re.I)),
    ("Biennial Wormwood", "weed", re.compile(r"\bbiennial\s+wormwood\b", re.I)),
    ("Pre-seed / Burndown", "weed", re.compile(r"\b(pre[-\s]?seed|burn[\s-]?down|burn[\s-]?off|prior\s+to\s+seeding|pre[-\s]?emergent)\b", re.I)),
    ("Desiccation / Harvest Aid", "weed", re.compile(r"\b(desiccat\w*|harvest\s+aid|pre[-\s]?harvest(?:\s+application)?)\b", re.I)),
    # Insects
    ("Flea Beetles", "insect", re.compile(r"\bflea\s+beetles?\b", re.I)),
    ("Cutworms", "insect", re.compile(r"\bcutworms?\b", re.I)),
    ("Grasshoppers", "insect", re.compile(r"\bgrasshoppers?\b", re.I)),
    ("Wheat Midge", "insect", re.compile(r"\bwheat\s+midge\b", re.I)),
    ("Bertha Armyworm", "insect", re.compile(r"\bbertha\s+armyworm\b", re.I)),
    ("Armyworms", "insect", re.compile(r"\b(?:fall\s+|true\s+)?(?<!bertha\s)armyworms?\b", re.I)),
    ("Diamondback Moth", "insect", re.compile(r"\bdiamondback\s+moth\b", re.I)),
    ("Lygus Bug / Tarnished Plant Bug", "insect", re.compile(r"\b(lygus|tarnished\s+plant\s+bug)\b", re.I)),
    ("Pea Leaf Weevil", "insect", re.compile(r"\bpea\s+leaf\s+weevil\b", re.I)),
    ("Alfalfa Weevil / Plant Bug", "insect", re.compile(r"\b(alfalfa\s+weevil|alfalfa\s+plant\s+bug|alfalfa\s+blotch\s+leafminer)\b", re.I)),
    ("Clover Weevils (Sweet / Lesser)", "insect", re.compile(r"\b(?:sweet\s+clover|lesser\s+clover\s+leaf)\s+weevil\b", re.I)),
    ("Wireworms", "insect", re.compile(r"\bwireworms?\b", re.I)),
    ("Aphids", "insect", re.compile(r"\baphids?\b", re.I)),
    ("Cabbage Seedpod Weevil", "insect", re.compile(r"\bcabbage\s+seedpod\s+weevil\b", re.I)),
    ("Colorado Potato Beetle", "insect", re.compile(r"\bcolorado\s+potato\s+beetle\b", re.I)),
    ("Potato Psyllid", "insect", re.compile(r"\bpotato\s+psyllid\b", re.I)),
    ("European Corn Borer", "insect", re.compile(r"\bcorn\s+borer\b", re.I)),
    ("Corn Earworm / Rootworm", "insect", re.compile(r"\b(corn\s+earworm|corn\s+rootworm)\b", re.I)),
    ("Seedcorn Maggot", "insect", re.compile(r"\bseedcorn\s+maggot\b", re.I)),
    ("Thrips", "insect", re.compile(r"\bthrips\b", re.I)),
    ("Spider Mites / Mites", "insect", re.compile(r"\b(spider\s+mites?|twospotted\s+mite|wheat\s+curl\s+mite|grain\s+mite|mites?)\b", re.I)),
    ("Leafhoppers", "insect", re.compile(r"\bleafhoppers?\b", re.I)),
    ("Loopers / Imported Cabbageworm", "insect", re.compile(r"\b(cabbage\s+looper|alfalfa\s+looper|imported\s+cabbageworm|cabbageworm)\b", re.I)),
    ("Beet Webworm / Beet Armyworm", "insect", re.compile(r"\b(beet\s+webworm|beet\s+armyworm|goosefoot\s+groundling)\b", re.I)),
    ("Sunflower Moth / Beetle / Weevil", "insect", re.compile(r"\b(sunflower\s+moth|sunflower\s+beetle|sunflower\s+seed\s+weevil|banded\s+sunflower)\b", re.I)),
    ("Cereal Leaf Beetle", "insect", re.compile(r"\bcereal\s+leaf\s+beetle\b", re.I)),
    ("Slugs & Snails", "insect", re.compile(r"\b(slugs?|snails?)\b", re.I)),
    ("Rusty Grain Beetle", "insect", re.compile(r"\brusty\s+grain\s+beetle\b", re.I)),
    ("Red / Confused Flour Beetle", "insect", re.compile(r"\b(?:red|confused)\s+flour\s+beetle\b", re.I)),
    ("Granary / Saw-toothed Grain Beetle", "insect", re.compile(r"\b(granary\s+weevil|saw[-\s]?toothed\s+grain\s+beetle|flat\s+grain\s+beetle|lesser\s+grain\s+borer|indian\s+meal\s+moth)\b", re.I)),
    # Diseases
    ("Sclerotinia / White Mould", "disease", re.compile(r"\b(sclerotinia|white\s+mould)\b", re.I)),
    ("Fusarium Head Blight (FHB)", "disease", re.compile(r"\b(fusarium\s+head\s+blight|head\s+blight|fhb)\b", re.I)),
    ("Fusarium Root / Seedling Rot", "disease", re.compile(r"\b(?:fusarium\s+(?:root|seed|crown|wilt)|root\s+rot\s*\([^)]*fusarium|damping-off\s*\([^)]*fusarium|seedling\s+blight\s*\([^)]*fusarium|sudden\s+death\s+syndrome)\b", re.I)),
    ("Pink Rot (Potato)", "disease", re.compile(r"\bpink\s+rot\b", re.I)),
    ("Sudden Death Syndrome (SDS)", "disease", re.compile(r"\bsudden\s+death\s+syndrome\b", re.I)),
    ("Ascochyta Blight", "disease", re.compile(r"\bascochyta\b", re.I)),
    ("Mycosphaerella Blight", "disease", re.compile(r"\bmycosphaerella\b", re.I)),
    ("Anthracnose", "disease", re.compile(r"\banthracnose\b", re.I)),
    ("Blackleg", "disease", re.compile(r"\bblackleg\b", re.I)),
    ("Alternaria / Black Spot", "disease", re.compile(r"\balternaria\b", re.I)),
    ("Leaf Rust", "disease", re.compile(r"\b(?:leaf\s+rust|brown\s+rust|rusts?\s*[–-]\s*[^.;]*leaf)\b", re.I)),
    ("Stripe Rust", "disease", re.compile(r"\b(?:stripe\s+rust|yellow\s+rust|rusts?\s*[–-]\s*[^.;]*stripe)\b", re.I)),
    ("Stem / Crown Rust", "disease", re.compile(r"\b(?:stem\s+rust|crown\s+rust|rusts?\s*[–-]\s*[^.;]*stem)\b", re.I)),
    ("Tan Spot", "disease", re.compile(r"\b(?<!botrytis\s)tan\s+spot\b", re.I)),
    ("Septoria Leaf Blotch", "disease", re.compile(r"\b(septoria|stagonospora)\b", re.I)),
    ("Net Blotch / Spot Blotch / Scald", "disease", re.compile(r"\b(net\s+blotch|spot\s+blotch|scald)\b", re.I)),
    ("Powdery Mildew", "disease", re.compile(r"\bpowdery\s+mildew\b", re.I)),
    ("Grey Mould / Chocolate Spot", "disease", re.compile(r"\b(grey\s+mould|gray\s+mould|botrytis|chocolate\s+spot)\b", re.I)),
    ("Pythium Damping-Off", "disease", re.compile(r"\bpythium\b", re.I)),
    ("Rhizoctonia Root Rot / Stem Rot", "disease", re.compile(r"\brhizoctonia\b", re.I)),
    ("Phytophthora Root Rot", "disease", re.compile(r"\bphytophthora\b", re.I)),
    ("Downy Mildew", "disease", re.compile(r"\bdowny\s+mildew\b", re.I)),
    ("Frogeye Leaf Spot", "disease", re.compile(r"\bfrogeye\s+leaf\s+spot\b", re.I)),
    ("Northern Corn Leaf Blight / Common Rust", "disease", re.compile(r"\b(northern\s+(?:corn\s+)?leaf\s+blight|common\s+rust|grey\s+leaf\s+spot|eyespot|tar\s+spot)\b", re.I)),
    ("Bacterial Blight / Ring Rot", "disease", re.compile(r"\b(bacterial\s+blight|halo\s+blight|bacterial\s+ring\s+rot)\b", re.I)),
    ("Bunt / Loose Smut", "disease", re.compile(r"\b(bunt|smut)\b", re.I)),
    ("Ergot", "disease", re.compile(r"\bergot\b", re.I)),
    ("Aphanomyces Root Rot", "disease", re.compile(r"\baphanomyces\b", re.I)),
    ("Early / Late Blight (Potato)", "disease", re.compile(r"\b(early\s+blight|late\s+blight|pink\s+rot|white\s+mold)\b", re.I)),
    ("Silver Scurf / Black Scurf", "disease", re.compile(r"\b(silver\s+scurf|black\s+scurf)\b", re.I)),
    ("Verticillium Stripe", "disease", re.compile(r"\bverticillium\b", re.I)),
]

GROUP_OVERRIDES = {
    "Denali CM": "Herbicide Group 2 - flucarbazone | Herbicide Group 4 - fluroxypyr, clopyralid, MCPA ester (PDF p.169 print typo corrected)",
    "Chlorothalonil": "Fungicide Group M5 - chlorothalonil",
    "Copper": "Fungicide Group M1 - copper",
    "Gavel DF Fungicide": "Fungicide Group 22, M3 - zoxamide + mancozeb",
    "LALSTOP Contans WG": "Fungicide Group Not classified (bio-fungicide - Coniothyrium minitans)",
    "LifeGard WG": "Fungicide Group P 06 - Bacillus mycoides isolate J",
    "Mancozeb": "Fungicide Group M3 - mancozeb",
    "Minuet": "Fungicide Group BM02 - Bacillus subtilis strain QST 713",
    "OxiDate FC": "Fungicide Group NC - hydrogen peroxide / peroxyacetic acid",
    "Regalia Maxx": "Fungicide Group P 05 / Not classified (bio-fungicide - Reynoutria sachalinensis)",
    "Ridomil Gold Products": "Fungicide Group 4 (metalaxyl-M) + Fungicide Group M5 (chlorothalonil in Bravo mixes)",
    "Serifel": "Fungicide Group BM02 - Bacillus amyloliquefaciens strain MBI 600",
    "EverGol Energy Fungicide Seed Treatment": "Fungicide Group 3, 4, 7 - prothioconazole, metalaxyl, penflufen",
    "Heads Up Plant Protectant": "Fungicide Group NC - saponins of Chenopodium quinoa",
    "Intego Suite Cereals OF": "Fungicide Group 3, 4, 22 (metconazole, metalaxyl, ethaboxam) | Insecticide Group 4A (clothianidin)",
    "StorOx": "Fungicide Group NC - hydrogen peroxide / peroxyacetic acid",
    "Teraxxa F4": "Fungicide Group 3, 4, 7, 11 | Insecticide Group 30 - broflanilide",
    "Vayantis IV (Co-pack)": "Fungicide Group U17, 7, 4, 12 - picarbutrazox, sedaxane, metalaxyl-M, fludioxonil",
    "Vibrance Total": "Fungicide Group 1, 4, 7, 12, U17 - thiabendazole, metalaxyl-M, sedaxane, fludioxonil, picarbutrazox",
    "Vitaflo Brands": "Fungicide Group 7, M3 - carbathiin + thiram",
    "BioTitan WP": "Insecticide Group UNF - Beauveria bassiana",
    "Minecto Duo 40WG": "Insecticide Group 4A + 28 - thiamethoxam + cyantraniliprole",
    "Minecto Pro": "Insecticide Group 6 + 28 - abamectin + cyantraniliprole",
    "Sivanto Energy": "Insecticide Group 3A + 4D - deltamethrin + flupyradifurone",
    "Sluggo Professional": "Molluscicide (No IRAC Group) - ferric phosphate",
    "Superior 70 Oil": "Insecticide Group UNM - mineral oil",
    "Voliam Xpress": "Insecticide Group 3A, 28 - lambda-cyhalothrin + chlorantraniliprole",
    "Eptam Liquid EC": "Herbicide Group 15 (formerly Group 8) - EPTC",
    "Triallate": "Herbicide Group 15 (formerly Group 8) - triallate",
    "AXXE Broad Spectrum Herbicide": "Herbicide Group N/A - ammoniated soap of fatty acids",
    "Triallate + Trifluralin": "Herbicide Group 15 (triallate) + 3 (trifluralin)",
}

# Only exact top-level monograph headings switch the parser bucket
TOP_HEADING_EXACT = {
    "company": "company",
    "company and formulation": "company",
    "company and formulations": "company",
    "product names, company, formulation and package sizes": "company",
    "formulation": "formulation",
    "formulations": "formulation",
    "formulation characteristics": "formulation",
    "active ingredient": "formulation",
    "active ingredients": "formulation",
    "crops": "crops",
    "crops and staging": "crops",
    "crops, and staging": "crops",
    "crops, rates and staging": "crops",
    "crops, staging and rates": "crops",
    "crops and diseases": "crops_and_targets",
    "crops, diseases and timing": "crops_and_targets",
    "crops, diseases timing": "crops_and_targets",
    "crops, diseases and rates": "crops_and_targets",
    "crops, diseases, rates and timing": "crops_and_targets",
    "crops, insects and rates": "crops_and_targets",
    "crops, diseases, insects and rates": "crops_and_targets",
    "formulations, crops, insects, rates": "crops_and_targets",
    "weeds and staging": "targets",
    "weeds, and staging": "targets",
    "weeds staging": "targets",
    "weeds, rates and staging": "targets",
    "weeds, staging and rates": "targets",
    "weeds rates and staging": "targets",
    "rates": "crops",
    "rate": "crops",
    "application rates": "crops",
    "application": "application",
    "application information": "application",
    "rate and application information": "application",
    "timing": "application",
    "how it works": "how_it_works",
    "effects of growing conditions": "weather",
    "effects of weather": "weather",
    "tank mixes": "tank_mixes",
    "restrictions": "restrictions",
    "restrictions (different from the components)": "restrictions",
    "precautions": "restrictions",
    "storage": "restrictions",
    "sprayer cleaning": "cleaning",
    "tank cleaning": "cleaning",
    "equipment cleaning": "cleaning",
    "environmental hazards": "env_hazards",
    "hazard rating": "hazards",
}

CROSS_REF_STUBS = {
    "Authority 480",
    "Axial Xtreme",
    "Exhilarate",
    "Korrex II",
    "Simplicity",
    "NipsIt INSIDE 600 Insecticide",
}

_PAGE_DICT_CACHE: dict[int, dict[str, Any]] = {}


def norm_ws(text: str) -> str:
    if not text:
        return ""
    s = text.replace("\xa0", " ").replace("\u200b", "")
    # Guarantee clean whitespace around bullet chars so \b regexes never concatenate ºBarley -> Barley
    s = re.sub(r"\s*([•\u00ba])\s*", r" \1 ", s)
    return re.sub(r"\s+", " ", s).strip()


def clean_bullets_for_display(text: str) -> str:
    if not text:
        return ""
    s = norm_ws(text)
    s = re.sub(r"(\s*[•\u00ba]\s*)+", " • ", s).strip(" •")
    return s


def get_page_dict(pdf: pymupdf.Document, pno: int) -> dict[str, Any]:
    if pno not in _PAGE_DICT_CACHE:
        _PAGE_DICT_CACHE[pno] = pdf[pno].get_text("dict")
    return _PAGE_DICT_CACHE[pno]


def is_running_header(txt: str, y0: float, page_num: int, x0: float = 0.0) -> bool:
    t = norm_ws(txt)
    if not t:
        return True
    tl = t.lower()
    if (x0 > 540 or x0 < 24) and tl in RUNNING_HEADERS:
        return True
    if y0 < 56:
        if t == str(page_num) or tl in RUNNING_HEADERS:
            return True
    return False


def section_for_page(pno: int) -> str:
    if 74 <= pno <= 466:
        return "Herbicide"
    if 467 <= pno <= 471:
        return "PGR"
    if 472 <= pno <= 616:
        return "Fungicide"
    if 617 <= pno <= 696:
        return "Seed Treatment"
    return "Insecticide"


def detect_monographs(pdf: pymupdf.Document) -> list[dict[str, Any]]:
    raw_hits: list[dict[str, Any]] = []
    # Respect exact product page ranges (467-471 PGR, 74-466 Herb, 491-616 Fung, 624-696 ST, 752-807 Insect)
    for pno in range(74, 808):
        if 472 <= pno <= 490 or 617 <= pno <= 623 or 697 <= pno <= 751:
            continue
        d = get_page_dict(pdf, pno)
        page_lines: list[tuple[float, float, str]] = []
        for b in d.get("blocks", []):
            for l in b.get("lines", []):
                spans = [sp for sp in l.get("spans", []) if sp.get("text", "").strip()]
                if not spans:
                    continue
                mx = max(sp["size"] for sp in spans)
                txt = norm_ws("".join(sp["text"] for sp in spans))
                y0 = float(l["bbox"][1])
                if mx >= 17.5 and txt and not is_running_header(txt, y0, pno):
                    if txt.lower() == "seed treatment fungicide":
                        continue
                    page_lines.append((y0, mx, txt))
        page_lines.sort()
        grouped: list[dict[str, Any]] = []
        for y0, sz, txt in page_lines:
            if grouped and abs(y0 - grouped[-1]["yLast"]) < 36 and abs(sz - grouped[-1]["sz"]) < 2.2:
                grouped[-1]["title"] = norm_ws(grouped[-1]["title"] + " " + txt)
                grouped[-1]["yLast"] = y0
            else:
                grouped.append({"page": pno, "y0": y0, "yLast": y0, "sz": sz, "title": txt})
        raw_hits.extend(grouped)
    return raw_hits


def extract_monograph_lines(
    pdf: pymupdf.Document,
    start_page: int,
    start_y: float,
    end_page: int,
    end_y: float,
) -> dict[str, Any]:
    lines: list[dict[str, Any]] = []
    # Cap page span at the natural section ceiling to avoid bleeding into tables/intros
    sec_ceil = 472 if start_page <= 471 else (617 if start_page <= 616 else (697 if start_page <= 696 else 808))
    effective_end_page = min(end_page, sec_ceil - 1) if end_page >= sec_ceil else end_page

    for pno in range(start_page, effective_end_page + 1):
        d = get_page_dict(pdf, pno)
        for b in d.get("blocks", []):
            for l in b.get("lines", []):
                spans = [sp for sp in l.get("spans", []) if sp.get("text", "").strip()]
                if not spans:
                    continue
                y0 = float(l["bbox"][1])
                x0 = float(l["bbox"][0])
                if pno == start_page and y0 < start_y - 2:
                    continue
                if end_page < sec_ceil and pno == end_page and y0 >= end_y - 4:
                    continue
                # Join spans preserving word space cleanly
                txt = norm_ws(" ".join(sp["text"].strip() for sp in spans))
                if is_running_header(txt, y0, pno, x0):
                    continue
                mx = max(sp["size"] for sp in spans)
                is_bold = any(
                    any(w in sp.get("font", "") for w in ("Bold", "Heavy", "Black", "Semibold"))
                    for sp in spans
                )
                lines.append({
                    "page": pno,
                    "y0": y0,
                    "x0": x0,
                    "sz": mx,
                    "bold": is_bold,
                    "txt": txt,
                })

    lines.sort(key=lambda r: (r["page"], round(r["y0"], 1), round(r["x0"], 1)))

    heading_aliases = {
        "product names company formulation and package sizes": "formulation",
        "company and formulation": "formulation",
        "crops rates and staging": "crops",
        "crops diseases rates and timing": "crops",
        "crops diseases and rate": "crops",
        "crops diseases and rates": "crops",
        "crops diseases controlled and rates": "crops",
        "crops insects diseases and rates": "crops",
        "crops insects and rates": "crops",
        "crops weeds rates and staging": "crops",
        "weeds rates and staging": "targets",
        "weeds and staging": "targets",
        "weeds and rates": "targets",
        "weeds controlled and rates": "targets",
        "insects and rates": "targets",
        "insects controlled and rates": "targets",
        "diseases and rates": "targets",
        "diseases controlled and rates": "targets",
    }

    group_lines: list[str] = []
    preface_lines: list[str] = []
    sections: dict[str, list[str]] = {}
    raw_lines_by_bucket: dict[str, list[str]] = {}
    raw_meta_by_bucket: dict[str, list[dict[str, Any]]] = {}
    current_bucket = "preface"
    seen_first_subhead = False

    for ln in lines:
        sz = ln["sz"]
        txt = ln["txt"]

        if not seen_first_subhead and not group_lines and sz >= 17.5:
            continue
        if txt.lower() == "seed treatment fungicide" and not seen_first_subhead:
            continue

        # Capture group badge text (12.0–15.5pt lines between title and Company:)
        if not seen_first_subhead and sz >= 11.8 and not txt.startswith("*") and not txt.endswith(":"):
            t_low = txt.lower().rstrip(" ,.")
            if t_low not in TOP_HEADING_EXACT and t_low not in heading_aliases and not t_low.startswith("product name") and not t_low.startswith("only available"):
                group_lines.append(txt)
                continue

        # Check exact whitelisted top-level monograph subheadings ONLY
        clean_key = txt.rstrip(" :,.").lower()
        norm_key = norm_ws(re.sub(r"[,.]", " ", re.sub(r"\([^)]*\)", "", txt).strip().rstrip(" :,.")).lower())
        matched_bucket = TOP_HEADING_EXACT.get(clean_key) or TOP_HEADING_EXACT.get(norm_key) or heading_aliases.get(norm_key)
        is_table_header = any(w in norm_key for w in ("crops", "weeds", "diseases", "insects")) and " " in norm_key
        if matched_bucket and (sz >= 10.8 or (is_table_header and sz >= 8.5 and ln["bold"])):
            seen_first_subhead = True
            current_bucket = matched_bucket
            sections.setdefault(current_bucket, [])
            raw_lines_by_bucket.setdefault(current_bucket, [])
            raw_meta_by_bucket.setdefault(current_bucket, [])
            continue

        # Check inline heading like "Formulation: 280 g/L..." or "Company: Syngenta..."
        m_inl = re.match(r"^([A-Za-z][A-Za-z0-9,\s/\(\)-]{2,54}?)\s*:\s*(.+)$", txt)
        if m_inl and ln["bold"] and sz >= 10.5:
            inl_raw = m_inl.group(1).strip().rstrip(" :,.")
            inl_key = inl_raw.lower()
            inl_norm = norm_ws(re.sub(r"[,.]", " ", re.sub(r"\([^)]*\)", "", inl_raw)).lower())
            inl_bucket = TOP_HEADING_EXACT.get(inl_key) or TOP_HEADING_EXACT.get(inl_norm) or heading_aliases.get(inl_norm)
            if inl_bucket:
                seen_first_subhead = True
                current_bucket = inl_bucket
                sections.setdefault(current_bucket, [])
                raw_lines_by_bucket.setdefault(current_bucket, [])
                raw_meta_by_bucket.setdefault(current_bucket, [])
                rem = m_inl.group(2).strip()
                if rem:
                    sections[current_bucket].append(rem)
                    raw_lines_by_bucket[current_bucket].append(rem)
                    raw_meta_by_bucket[current_bucket].append(ln)
                continue

        if not seen_first_subhead:
            preface_lines.append(txt)
        else:
            sections.setdefault(current_bucket, []).append(txt)
            raw_lines_by_bucket.setdefault(current_bucket, []).append(txt)
            raw_meta_by_bucket.setdefault(current_bucket, []).append(ln)

    # Assemble clean multi-part group header
    group_joined: list[str] = []
    i = 0
    while i < len(group_lines):
        cur = group_lines[i]
        if re.search(r"(?:Group|regulator)$", cur, re.I) and i + 1 < len(group_lines):
            nxt = group_lines[i + 1]
            nxt_parts = [nxt]
            i += 2
            # Consume wrapped active ingredient continuations (13pt lines before next * Group header)
            while i < len(group_lines) and not re.search(r"\b(Herbicide|Fungicide|Insecticide|Plant\s+growth\s+regulator)\b", group_lines[i], re.I):
                nxt_parts.append(group_lines[i])
                i += 1
            group_joined.append(f"{cur} {' '.join(nxt_parts)}")
        else:
            group_joined.append(cur)
            i += 1

    return {
        "group": norm_ws(" | ".join(group_joined)),
        "preface": norm_ws(" ".join(preface_lines)),
        "sections": {k: clean_bullets_for_display(" ".join(v)) for k, v in sections.items()},
        "raw_lines": raw_lines_by_bucket,
        "raw_meta": raw_meta_by_bucket,
    }


def strip_raw_dosage(text: str) -> str:
    """Strip per-acre dosage prescriptions cleanly while preserving decimal concentrations & container units cleanly."""
    if not text:
        return ""
    s = re.sub(
        r"\b(?:applied|apply|at|from|up\s+to|of)\s+(?:a\s+)?(?:rates?\s+(?:of|from)\s+)?"
        r"\d+(?:\.\d+)?(?:\s*(?:to|-|–)\s*\d+(?:\.\d+)?)?\s*"
        r"(?:mL|ml|L|g|kg|grams?|fl\.?\s*oz|oz|lbs?|pounds?|pt|pints?|qt|quarts?|gal(?:lons?)?)"
        r"\s*(?:(?:a\.?[ei]\.?|active|product|formulated)\s*)?"
        r"(?:per\s*(?:acre|ac|ha|hectare|100\s*L|1000\s*L|100\s*kg|bushel|bu|tonne|t|seed)|"
        r"\s*/\s*(?:ac|acre|ha|100\s*L|1000\s*L|100\s*kg|bu|t))\b",
        "",
        text,
        flags=re.I,
    )
    # Catch standalone rates, g a.e./ac, g a.i./ac, acres/jug, ac/case, GPA, and rate rows
    s = re.sub(
        r"\b\d+(?:\.\d+)?(?:\s*(?:to|-|–)\s*\d+(?:\.\d+)?)?\s*"
        r"(?:mL|ml|L|g|kg|grams?|fl\.?\s*oz|oz|lbs?|pounds?|pt|pints?|qt|quarts?|gal(?:lons?)?)"
        r"\s*(?:(?:a\.?[ei]\.?|active|product|formulated)\s*)?"
        r"(?:per\s*(?:acre|ac|ha|hectare|100\s*L|1000\s*L|100\s*kg|bushel|bu|tonne|t|seed)|"
        r"\s*/\s*(?:ac|acre|ha|100\s*L|1000\s*L|100\s*kg|bu|t))\b"
        r"|\b\d+(?:\.\d+)?(?:\s*(?:to|-|–)\s*\d+(?:\.\d+)?)?\s*(?:acres?\s*/\s*jug|ac\s*/\s*case|gpa)\b"
        r"|\brate\s+\d+(?:\.\d+)?\s*(?:mL|ml|L|g|kg|oz|fl\.?\s*oz|lbs?)(?:\s*(?:up\s+to|to|–|-)\s*\d+(?:\.\d+)?\s*(?:mL|ml|L|g|kg|oz|fl\.?\s*oz|lbs?))*"
        r"|(?:Maximum\s+Safe\s+Rate|Application\s+Rate|Use\s+Rate|Rate)(?:\s+[A-Za-z][A-Za-z0-9\s/-]{0,20})?\s*\([^)]*(?:per\s+acre|/ac|/ha|g\s*a\.?[ei]\.?)[^)]*\)(?:\s+\d+(?:\.\d+)?)?",
        "[see PMRA label]",
        s,
        flags=re.I,
    )
    # Remove Container size bullet/notes WITHOUT stopping inside decimal numbers like 3.2 L!
    s = re.sub(r"\bContainer\s+sizes?(?:\s+available)?\s*[-–:]?[^•\n]+", "", s, flags=re.I)
    return clean_bullets_for_display(s)


def strip_excluded_crops(text: str) -> str:
    """Remove negative crop statements, exclusion parentheticals, and re-cropping bans before matching crops."""
    if not text:
        return ""
    # Strip explicit "(not including durum)", "(excluding durum)", "(not durum)", split "NOT durum)", etc.
    s = re.sub(
        r"\(\s*(?:not\s+including|excluding|except|do\s+not\s+apply\s+to|not)\s+durum[^)]*\)|"
        r"\b(?:not\s+including|excluding|do\s+not\s+use\s+on)\s+durum\b|"
        r"\bnot\s+durum\b\)?",
        " ",
        text,
        flags=re.I,
    )
    s = re.sub(
        r"\b(?:do\s+not\s+apply\s+to|do\s+not\s+use\s+on|do\s+not\s+seed\s+to|not\s+registered\s+for)\s+[^.;•]+",
        " ",
        s,
        flags=re.I,
    )
    sents = re.split(r"(?<=[.!?])\s+|\s*•\s*", s)
    kept = []
    for sent in sents:
        sl = sent.lower()
        # Allow "no [spring] re-cropping restrictions" (e.g., Blackhawk EVO) while dropping true plant-back bans
        has_recrop_ban = ("re-crop" in sl or "recrop" in sl) and not re.search(
            r"\bno\s+(?:\w+\s+)?re[-\s]?crop\w*\s+restriction", sl
        )
        if has_recrop_ban or any(
            bad in sl
            for bad in (
                "do not seed",
                "do not plant",
                "do not replant",
                "months after",
                "months following",
                "year following",
                "treated areas",
                "do not apply to",
                "do not spray",
                "manitoba only",
                "red river valley",
                "may be applied to crops under-seeded",
            )
        ):
            continue
        kept.append(sent)
    return " ".join(kept)


def _column_ordered_text(meta_lines: list[dict[str, Any]], fallback_text: str) -> str:
    """Re-order table / multi-column spans by (page, x-column bin, y0) so wrapped cells like 'Wheat (spring, winter, durum)' stay intact."""
    if not meta_lines or len(meta_lines) < 3:
        return fallback_text
    # Check if there are multiple columns on the same page
    x_bins = {round(float(ln.get("x0", 36.0)) / 55.0) for ln in meta_lines}
    if len(x_bins) <= 1:
        return fallback_text
    ordered = sorted(
        meta_lines,
        key=lambda ln: (int(ln.get("page", 0)), round(float(ln.get("x0", 36.0)) / 55.0), float(ln.get("y0", 0.0))),
    )
    return clean_bullets_for_display(" ".join(str(ln.get("txt", "")) for ln in ordered))


def extract_crops(parsed: dict[str, Any], name: str, section: str) -> list[str]:
    secs = parsed["sections"]
    meta = parsed.get("raw_meta", {})
    chunks = []
    for key in ("crops", "crops_and_targets"):
        if secs.get(key):
            col_txt = _column_ordered_text(meta.get(key, []), secs[key])
            chunks.append(strip_excluded_crops(col_txt))
    if not chunks and secs.get("targets"):
        col_txt = _column_ordered_text(meta.get("targets", []), secs["targets"])
        chunks.append(strip_excluded_crops(col_txt))
    if not chunks and secs.get("application"):
        chunks.append(strip_excluded_crops(secs["application"]))
    if secs.get("application") and section in ("Herbicide", "Insecticide"):
        chunks.append(strip_excluded_crops(secs["application"][:350]))

    raw_blob = norm_ws(" ".join(chunks))
    if not raw_blob and parsed.get("preface"):
        raw_blob = strip_excluded_crops(parsed["preface"])

    # Mask multi-word pests/weeds/carriers before matching crops!
    blob = MASK_NON_CROP_PHRASES.sub(" ", raw_blob)

    matched: list[str] = []
    has_spring_w = bool(re.search(r"\b(?:spring\s+wheat|wheat\s*\([^)]*spring|cwrs|cpsr|cnhr|cwsws|all\s+types(?:\s+of\s+wheat)?)\b", blob, re.I))
    has_durum_w = bool(re.search(r"\b(?:durum|cwad)\b", blob, re.I))
    has_winter_w = bool(re.search(r"\b(?:winter\s+wheat|wheat\s*\([^)]*winter|cwrw|all\s+types(?:\s+of\s+wheat)?)\b", blob, re.I))
    has_any_wheat = bool(re.search(r"\bwheats?\b", blob, re.I))

    # Also detect "Wheat (spring, durum, winter)" or "Small grain cereals (wheat, barley, oats)"
    if re.search(r"\bcereals?\b", blob, re.I) and not (has_spring_w or has_any_wheat):
        has_any_wheat = True

    if has_spring_w:
        matched.append("Spring Wheat")
    if has_durum_w:
        matched.append("Durum Wheat")
    if has_winter_w:
        matched.append("Winter Wheat")
    if has_any_wheat and not (has_spring_w or has_durum_w or has_winter_w):
        matched.append("Wheat (Spring / Durum)")
    elif has_any_wheat and (has_durum_w and not has_spring_w and not re.search(r"\bdurum\s+wheat\s+only\b", blob, re.I)):
        # Guard against "Wheat (spring and durum)" where regex already matched durum -> also include Spring Wheat if "wheat" appears right before
        if re.search(r"\bwheat\s*\([^)]*durum", blob, re.I):
            if "Spring Wheat" not in matched:
                matched.insert(0, "Spring Wheat")

    for crop_name, rx in CROP_RULES:
        if crop_name in ("Fall Rye", "Spring Rye", "Rye"):
            if crop_name == "Rye" and rx.search(blob):
                if "Fall Rye" not in matched and "Spring Rye" not in matched:
                    matched.append("Rye")
            elif crop_name != "Rye" and rx.search(blob):
                matched.append(crop_name)
                if "Rye" not in matched:
                    matched.append("Rye")
            continue
        if rx.search(blob) and crop_name not in matched:
            matched.append(crop_name)

    return list(dict.fromkeys(matched))


def extract_targets(parsed: dict[str, Any], section: str, name: str) -> tuple[list[str], list[str], list[str]]:
    secs = parsed["sections"]
    if section in ("Fungicide", "Seed Treatment"):
        blob = norm_ws(" ".join(x for x in (secs.get("crops_and_targets", ""), secs.get("targets", ""), secs.get("crops", "")) if x))
    elif section == "Insecticide":
        blob = norm_ws(" ".join(x for x in (secs.get("crops_and_targets", ""), secs.get("targets", ""), secs.get("crops", ""), secs.get("application", "")[:400]) if x))
    else:
        blob = norm_ws(" ".join(x for x in (secs.get("targets", ""), secs.get("crops_and_targets", ""), secs.get("crops", "")[:700], name, parsed.get("preface", "")) if x))

    weeds: list[str] = []
    insects: list[str] = []
    diseases: list[str] = []

    for label, kind, rx in TARGET_RULES:
        # Strict section safety boundaries so herbicides don't invent insect tags and insecticides don't invent weeds!
        if kind == "weed" and section in ("Fungicide", "Seed Treatment", "Insecticide", "PGR"):
            continue
        if kind == "disease" and section in ("Herbicide", "Insecticide", "PGR"):
            continue
        if kind == "insect" and section in ("Herbicide", "Fungicide", "PGR"):
            continue
        if rx.search(blob):
            if kind == "weed":
                weeds.append(label)
            elif kind == "insect":
                insects.append(label)
            else:
                diseases.append(label)

    return weeds, insects, diseases


def extract_key_restrictions(restr_text: str, env_text: str = "", app_text: str = "") -> dict[str, str]:
    combined = clean_bullets_for_display(" • ".join(x for x in (restr_text, app_text, env_text) if x))
    if not combined:
        return {}
    bullets = [norm_ws(b) for b in re.split(r"\s*•\s*", combined) if norm_ws(b)]

    out: dict[str, str] = {}
    def after_colon(s: str) -> str:
        return s.split(":", 1)[1].strip() if ":" in s else s

    for b in bullets:
        bl = b.lower()
        if not out.get("rainfall") and re.match(r"^(?:rainfall|rainfast(?:ness)?)\s*:", bl):
            out["rainfall"] = after_colon(b)[:360]
        elif not out.get("rei") and re.match(r"^(?:restricted\s+entry\s+interval|re-?entry(?:\s+interval)?)\s*:", bl):
            out["rei"] = after_colon(b)[:360]
        elif not out.get("phi") and re.match(r"^pre-?harvest\s+interval\b", bl):
            out["phi"] = after_colon(b)[:480]
        elif not out.get("grazing") and re.match(r"^grazing(?:\s+restrictions?)?\s*:", bl):
            out["grazing"] = after_colon(b)[:420]
        elif not out.get("recropping") and re.match(r"^re-?cropping(?:\s+interval)?\s*:", bl):
            out["recropping"] = after_colon(b)[:520]
        elif not out.get("buffers") and re.match(r"^(?:spray\s+)?buffer\s+zones?\s*:", bl):
            out["buffers"] = after_colon(b)[:420]
        elif not out.get("inoculantCompat") and ("rhizobia" in bl or "rhizobium" in bl or "inoculant" in bl):
            out["inoculantCompat"] = (b.split(":", 1)[1].strip() if ":" in b[:42] else b)[:460]
        elif not out.get("fluencyAgent") and ("fluency agent" in bl or "talc" in bl or "graphite" in bl):
            out["fluencyAgent"] = b[:320]

    # Fallback regex across full string if headers appeared mid-bullet
    if not out.get("phi"):
        m = re.search(r"Pre-?harvest\s+interval(?:s)?\s*[:\-]\s*([^•]+)", combined, re.I)
        if m:
            out["phi"] = m.group(1).strip()[:440]
    if not out.get("recropping"):
        m = re.search(r"Re-?cropping(?:\s+Interval)?\s*:\s*([^•]+)", combined, re.I)
        if m:
            out["recropping"] = m.group(1).strip()[:480]
    if not out.get("grazing"):
        m = re.search(r"Grazing(?:\s+Restrictions?)?\s*:\s*([^•]+)", combined, re.I)
        if m:
            out["grazing"] = m.group(1).strip()[:380]
    return out


def parse_clean_pcp_and_brands(
    company_lines: list[str],
    form_lines: list[str],
    parent_name: str,
    title_clean: str,
    section: str,
) -> tuple[list[str], list[dict[str, str]]]:
    company_txt = "\n".join(company_lines)
    form_txt = "\n".join(form_lines)
    combined = f"{company_txt}\n{form_txt}"

    # Extract 4- or 5-digit PCP# numbers EXCLUDING known adjuvants
    pcp_nums: list[str] = []
    seen_pcp: set[str] = set()
    for m in re.finditer(r"([^;\n•]{0,55}?PCP\s*#?\s*(\d{4,6})|\b([1-3]\d{4})\b)", combined, re.I):
        ctx = m.group(1) or ""
        num = m.group(2) or m.group(3)
        if not num:
            continue
        if m.group(3) and not re.search(r"PCP#|^\s*\d{4,6}|Product Name", combined[:250], re.I):
            # Ignore 5-digit year/CFU numbers in formulation descriptions unless inside a PCP table
            continue
        if ADJUVANT_CO_PACK_RE.search(ctx):
            continue
        p_str = f"PCP#{num}"
        if p_str not in seen_pcp:
            seen_pcp.add(p_str)
            pcp_nums.append(p_str)

    brands: list[dict[str, str]] = []
    seen_b: set[tuple[str, str]] = set()
    parent_low = title_clean.lower()

    def add_brand(raw_b: str, pcp_num: str, comp: str, disc: bool = False) -> None:
        if ADJUVANT_CO_PACK_RE.search(raw_b):
            return
        # Clean common prefixes/container sizes attached with dashes
        b = norm_ws(raw_b.replace("*", "")).strip(" ,.;:()•-–—'\"")
        b = re.sub(r"^(?:see\s+component|co-?pack\s+contains[^A-Z]*)", "", b, flags=re.I).strip()
        # Strip trailing container size fragments like "- 2 x 8.9 L" or "- 9.12 kg" attached before actual name
        m_cs = re.match(r"^[A-Za-z0-9\s]+?\s*[-–]\s*\d+(?:\.\d+)?\s*(?:x\s*\d+(?:\.\d+)?)?\s*(?:L|kg|g|mL)\s+(.+)$", b, re.I)
        if m_cs:
            b = m_cs.group(1).strip()
        # Fix missing spaces in PDF span concatenation like IPCOBrotex / VikingGlufosinate / AdvantageGlufosinate / FumitoxinPellets
        b = re.sub(r"\b(IPCO|Viking|Advantage|Fumitoxin|Phostoxin)(Brotex|Glufosinate|Pellets)\b", r"\1 \2", b)
        b = b.replace("Gufosinate", "Glufosinate")
        if re.fullmatch(r"Oil", b, re.I) and "superior" in parent_low:
            b = 'Superior "70" Oil'
        if not b or len(b) < 3 or len(b) > 46:
            return
        if not re.search(r"[A-Za-z]{2,}", b):
            return
        if ADJUVANT_CO_PACK_RE.search(b):
            return
        if b.lower() == parent_low or b.lower() == parent_name.lower():
            return
        if re.match(r"^(Container|See\s|Note:|Co-pack|Product\s|Other\s)", b, re.I):
            return
        comp_clean = norm_ws(comp).strip(" ,;:")
        if not comp_clean or len(comp_clean) < 2:
            comp_clean = "Registered Supplier"
        # Clean common truncated company names
        comp_clean = re.sub(r"^Products Canada", "Loveland Products Canada", comp_clean)
        comp_clean = re.sub(r"^Business Networks", "Farmers Business Network", comp_clean)
        comp_clean = re.sub(r"^(?:Weed Control|Foliar Fungicides|Seed Treatments|Insect Control)\s+", "", comp_clean)
        comp_clean = re.sub(r"\s+(?:Weed Control|Foliar Fungicides|Seed Treatments|Insect Control)$", "", comp_clean)

        key = (f"PCP#{pcp_num}", b.lower())
        if key in seen_b:
            return
        seen_b.add(key)
        brands.append({
            "brand": b,
            "pcp": f"PCP#{pcp_num}",
            "company": comp_clean[:68],
            "discontinued": "yes" if disc else "",
        })

    # Line-by-line & segment-by-segment Company parsing (accurate company attribution!)
    cur_comp = ""
    for line in company_lines:
        # Check if Glyphosate table row: "Product Name (PCP#12345)" then next lines/columns hold Company
        # Or standard format: "Company Name (Brand – PCP#12345; Brand2* – PCP#67890)"
        # Or swapped Fungicide format: "Company Name (Quasi) (PCP#33807)" / "ADAMA Canada (Spade PCP#32927)"
        m_gly = re.match(r"^([A-Za-z0-9][A-Za-z0-9\s\-\./®™\+&'’\*]{2,42}?)\s*\(\s*PCP\s*#?\s*(\d{4,6})\s*\)\s+([A-Z][A-Za-z\.\s,&']{2,50}?)(?:\s+(?:IPA|K\+|MA|DA|DMA)\b.*)?$", line)
        if m_gly:
            add_brand(m_gly.group(1), m_gly.group(2), m_gly.group(3), "*" in m_gly.group(1))
            continue

        # Standard Company (Brand - PCP#12345, Brand2 - PCP#23456)
        # Iterate parenthesized groups cleanly
        pos = 0
        for pm in re.finditer(r"([A-Z][A-Za-z0-9\.\s,&'’/-]{2,64}?)\s*\(([^()]{4,220})\)", line):
            comp_candidate = norm_ws(pm.group(1)).strip(" ,;:-")
            inside = pm.group(2)
            # Only update cur_comp if candidate looks like a company, not a brand/product spec
            if any(comp_candidate.lower().startswith(p.lower()) for p in KNOWN_COMPANY_PREFIXES) or not re.search(r"PCP#", inside, re.I):
                cur_comp = comp_candidate
            elif comp_candidate and "PCP#" in inside:
                cur_comp = comp_candidate

            # Split multiple brands inside parentheses (e.g. "Pardner – PCP#18001; Starbuck* – PCP#33919")
            for bm in re.finditer(r"([A-Za-z0-9][A-Za-z0-9\s\-\./®™\+&'’\*“”\"]{1,46}?)\s*[–—-]?\s*PCP\s*#?\s*(\d{4,6})(\*?)", inside):
                bname = bm.group(1)
                if bname.strip().endswith("("):
                    bname = bname.rsplit("(", 1)[-1]
                has_star = "*" in bname or bm.group(3) == "*"
                # Handle "Company only" fallback where inside was just "PCP#12345"
                if not norm_ws(bname) and cur_comp:
                    continue
                add_brand(bname, bm.group(2), cur_comp or comp_candidate, has_star)

        # Fallback inside Company line when brand + PCP# appears without enclosing parens
        if "(" not in line and re.search(r"PCP\s*#?\s*\d{4,6}", line, re.I):
            for bm in re.finditer(r"([A-Za-z0-9][A-Za-z0-9\s\-\./®™\+&'’\*]{2,44}?)\s*[–—-]\s*PCP\s*#?\s*(\d{4,6})(\*?)", line):
                add_brand(bm.group(1), bm.group(2), cur_comp or "Registered Supplier", "*" in bm.group(1) or bm.group(3) == "*")

    # Catch Formulation lines that define PCP# for un-numbered Company entries (e.g. Pardner on Bromoxynil p.117)
    for line in form_lines:
        for bm in re.finditer(r"([A-Za-z0-9][A-Za-z0-9\s\-\./®™\+&'’\*]{2,42}?)\s*\(\s*PCP\s*#?\s*(\d{4,6})\s*\)", line):
            bname = bm.group(1)
            # Recover owning company from Company text if mentioned alongside
            owner = ""
            b_root = re.sub(r"[^a-z0-9]+", " ", bname.lower()).strip()
            for cl in company_lines:
                if b_root and b_root in re.sub(r"[^a-z0-9]+", " ", cl.lower()):
                    m_owner = re.match(r"([A-Z][A-Za-z0-9\.\s,&'-]{2,56}?)\s*\(", cl)
                    if m_owner:
                        owner = m_owner.group(1)
                        break
            add_brand(bname, bm.group(2), owner or "Registered Supplier", "*" in bname)

    return pcp_nums, brands


def parse_adjuvants_from_pdf(pdf: pymupdf.Document) -> list[dict[str, Any]]:
    """Extract ALL Adjuvants from official pp. 40, 41, and 42 of SK-G2CP-2026.pdf cleanly."""
    adj_rows: list[dict[str, Any]] = []
    seen_adj: set[str] = set()
    last_type = "Spray adjuvant"
    last_pairings = "See adjuvant label"

    for pno in (40, 41, 42):
        tabs = pdf[pno].find_tables()
        for t in tabs.tables:
            rows = t.extract()
            for r in rows:
                if len(r) < 4:
                    continue
                trade_col = norm_ws(str(r[0] or ""))
                comp_col = norm_ws(str(r[1] or ""))
                type_col = norm_ws(str(r[2] or ""))
                pesticides_col = norm_ws(str(r[3] or ""))

                if not trade_col or trade_col.lower().startswith("trade name"):
                    continue
                if type_col:
                    last_type = type_col
                else:
                    type_col = last_type
                if pesticides_col:
                    last_pairings = pesticides_col
                else:
                    pesticides_col = last_pairings

                # Fix PDF p.42 cell bleed where "Impress Adjuvant (PCP#34900)" bled into "MSO Concentrate with Leci-Tech (PCP#28385)"
                if "MSO Concentrate with Leci-Tech" in trade_col:
                    trade_col = re.sub(r"Impress Adjuvant\s*\(\s*PCP\s*#?\s*34900\s*\)", "", trade_col).strip()

                matches = list(re.finditer(r"([A-Za-z0-9][A-Za-z0-9\s\-\./®™\+&']{2,50}?)\s*\(\s*PCP\s*#?\s*(\d{4,6})\s*\)", trade_col))
                for m in matches:
                    nm = norm_ws(m.group(1)).strip(" ,;")
                    pcp = f"PCP#{m.group(2)}"
                    key = f"{nm.lower()}::{pcp}"
                    if key in seen_adj:
                        continue
                    seen_adj.add(key)
                    adj_rows.append({
                        "name": nm,
                        "active": type_col,
                        "section": "Adjuvant",
                        "group": f"Adjuvant – {type_col}",
                        "company": f"Registered Spray Adjuvant ({pcp})",
                        "pcp": pcp,
                        "pcpNumbers": [pcp],
                        "formulation": comp_col,
                        "registeredCrops": ["Verify paired pesticide label"],
                        "targets": {"weeds": [], "insects": [], "diseases": []},
                        "tankMixes": f"Registered pesticides listed on adjuvant label: {pesticides_col}",
                        "restrictions": "All products may not be registered with all adjuvants. Verify registered pesticide + adjuvant pairing on both product labels.",
                        "howItWorks": f"{type_col}: {comp_col}",
                        "page": pno,
                        "pdfPage": pno + 1,
                        "excerpt": f"Adjuvant Type: {type_col}. Composition: {comp_col}. Registered Pesticides (Adjuvant label only): {pesticides_col}. Confirm tank-mix pairing on both PMRA labels.",
                        "isAdjuvantFromGuide": True,
                    })
    return adj_rows


def extract_stored_grain_insecticides() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Build exact verified entries for Stored Grain Insecticides on SK Guide pp. 750-751."""
    stored_crops = [
        "Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats",
        "Rye", "Triticale", "Field Peas", "Lentils", "Corn", "Millet",
        "Soybeans", "Sunflowers", "Forages & Grasses",
    ]
    base_sg = [
        {
            "name": "Phostoxin / Fumitoxin (Aluminum Phosphide)",
            "section": "Insecticide",
            "group": "Insecticide Group 24A - aluminum phosphide (Stored Grain Fumigant)",
            "company": "Degesch America Inc. (Phostoxin round tablets – PCP#15736; Phostoxin pellets – PCP#15735; Fumitoxin tablets – PCP#19227; Fumitoxin Pellets – PCP#19226)",
            "pcpNumbers": ["PCP#15736", "PCP#15735", "PCP#19227", "PCP#19226"],
            "formulation": "55% aluminum phosphide tablets (3 g) and pellets (0.6 g).",
            "registeredCrops": stored_crops,
            "targets": {
                "weeds": [],
                "insects": ["Rusty Grain Beetle", "Red / Confused Flour Beetle", "Granary / Saw-toothed Grain Beetle"],
                "diseases": [],
            },
            "staging": "Stored grains, dried peas, lentils, millet, oats, rye, soybeans, sunflower seeds, triticale, wheat, barley, corn, straw and hay. Bins must be well sealed; DO NOT fumigate below 5°C grain temperature.",
            "targetsNotes": "Rusty grain beetle, red flour beetle, saw-toothed grain beetle, granary weevil, yellow mealworm, lesser grain borer, spider beetles, hairy fungus beetles, Indian meal moth, Hessian fly, mice and rodents.",
            "restrictions": "RESTRICTED PRODUCT: Sale and use restricted to licensed applicators possessing a valid Saskatchewan fumigation license (or Manitoba stored agricultural products license). Must follow a detailed fumigation management plan. Ventilate storage at least 24 hours after required exposure period (3–10 days depending on grain temp above 5°C).",
            "keyRestrictions": {
                "rei": "Ventilate storage for at least 24 hours after minimum 3–10 day fumigation period before entry.",
                "grazing": "Stored grain/forage use — aeration & residue clearance required per label.",
            },
            "environmentalHazards": "Toxic to birds and mammals. Inspect inside and outside of structure prior to application to ensure no nesting or roosting birds.",
            "hazardRating": "DANGER – Poison / Flammable / Restricted Fumigant Gas (Aluminum phosphide)",
            "provinceWarning": "Restricted Product — Valid Saskatchewan fumigation license required.",
            "page": 750,
            "pdfPage": 751,
        },
        {
            "name": "Diatomaceous Earth (Protect-It)",
            "section": "Insecticide",
            "group": "Insecticide Group UNM - silicon dioxide (Diatomaceous Earth)",
            "company": "Hedley Technologies Ltd. (Protect-It – PCP#24259)",
            "pcpNumbers": ["PCP#24259"],
            "formulation": "74% silicon dioxide, 10% silica aerogel dust.",
            "registeredCrops": ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats", "Rye", "Flax", "Buckwheat", "Corn", "Field Peas", "Soybeans"],
            "targets": {
                "weeds": [],
                "insects": ["Rusty Grain Beetle", "Red / Confused Flour Beetle", "Granary / Saw-toothed Grain Beetle"],
                "diseases": [],
            },
            "staging": "Stored feed grains, seed, wheat, barley, buckwheat, corn, oats, rye, flax, peas, soybeans, sorghum, and structural treatment of empty grain storage containers.",
            "howItWorks": "Mechanical desiccant mode of action: damages insect cuticle causing dehydration. Requires 6 weeks above 20°C for maximum efficacy.",
            "restrictions": "DE will lower test weight measurement of treated grain (usually not to downgrading; can dilute with untreated grain if excessive). Non-toxic to humans and animals.",
            "hazardRating": "Low mammalian toxicity (wear dust mask/respirator to avoid silica dust inhalation).",
            "page": 750,
            "pdfPage": 751,
        },
        {
            "name": "Malathion Grain Protector Dust",
            "section": "Insecticide",
            "group": "Insecticide Group 1B - malathion (Stored Grain Dust)",
            "company": "Loveland Products Canada (PCP#15896)",
            "pcpNumbers": ["PCP#15896"],
            "formulation": "2% malathion grain dust (also see Malathion 85E for empty bins).",
            "registeredCrops": ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats", "Rye"],
            "targets": {
                "weeds": [],
                "insects": ["Rusty Grain Beetle", "Granary / Saw-toothed Grain Beetle"],
                "diseases": [],
            },
            "staging": "Stored wheat, rye, barley, and oats (apply while loading truck/wagon prior to binning or rake into top 15 cm of grain). Empty bin spray via Malathion 85E.",
            "targetsNotes": "Confused flour beetles, flat grain beetles, granary weevil, Indian meal moth, lesser grain borer, rusty grain beetle, saw-toothed grain beetle.",
            "restrictions": "Pre-harvest / Sale Interval: DO NOT apply to grain within 7 days of sale (Canadian Grain Commission 8 ppm malathion residue limit). IMPORTANT: Do NOT store canola in bins recently treated with malathion (residues can linger up to 6 months and violate export tolerances). Products >1 year old lose potency and should not be used.",
            "keyRestrictions": {
                "phi": "DO NOT apply to grain within 7 days of sale (CGC limit 8 ppm); wait 6 months before storing export canola in treated bins.",
            },
            "page": 751,
            "pdfPage": 752,
        },
    ]
    for b in base_sg:
        b.setdefault("howItWorks", "")
        b.setdefault("tankMixes", "")
        b.setdefault("weatherNotes", "")
        b.setdefault("sprayerCleaning", "")
        b.setdefault("environmentalHazards", "")
        b.setdefault("discontinuedNote", "")
        b.setdefault("provinceWarning", "")
        b.setdefault("keyRestrictions", {})
        b["excerpt"] = build_clean_summary(b)

    variants_sg = [
        ("Phostoxin round tablets", "PCP#15736", "Degesch America Inc.", base_sg[0]),
        ("Phostoxin pellets", "PCP#15735", "Degesch America Inc.", base_sg[0]),
        ("Fumitoxin tablets", "PCP#19227", "Degesch America Inc.", base_sg[0]),
        ("Fumitoxin Pellets", "PCP#19226", "Degesch America Inc.", base_sg[0]),
        ("Protect-It", "PCP#24259", "Hedley Technologies Ltd.", base_sg[1]),
    ]
    ext_sg = []
    for nm, pcp, comp, parent in variants_sg:
        v = dict(parent)
        v.update({
            "name": nm,
            "active": parent["name"],
            "company": f"{comp} ({pcp})",
            "pcp": pcp,
            "pcpNumbers": [pcp] if pcp else [],
            "isBrandVariant": True,
        })
        ext_sg.append(v)
    return base_sg, ext_sg


def curated_inoculants() -> list[dict[str, Any]]:
    rows = [
        ("TagTeam BioniQ", "Novozymes / Bayer", "Rhizobium leguminosarum + Penicillium bilaiae (Peas/Lentils SKU)", ["Field Peas", "Lentils"],
         "Dual biological combining N-fixing R. leguminosarum with phosphate-solubilizing P. bilaiae for peas and lentils (Soybeans require separate Bradyrhizobium SKU). Not a PMRA pesticide — verify seed-treatment planting window and drying time before seeding."),
        ("Nodulator Duo", "BASF Canada", "Rhizobium leguminosarum + Bacillus subtilis bio-booster", ["Field Peas", "Lentils"],
         "Dual biological formulation combining R. leguminosarum with Bacillus bio-booster for field peas and lentils; check BASF seed-treatment compatibility charts and planting windows before combining on treated seed."),
        ("Nodulator XL", "BASF Canada", "Liquid Rhizobium leguminosarum (Peas & Lentils)", ["Field Peas", "Lentils"],
         "Self-adhering liquid peat/liquid inoculant for SK peas and lentils (for granular use SCG formulations); verify seed-treatment drying time and on-seed survival window."),
        ("Nodulator N/T", "BASF Canada", "Bradyrhizobium japonicum (Soybeans)", ["Soybeans"],
         "High-count soybean Bradyrhizobium japonicum liquid/peat inoculant with flow enhancer. Verify fungicide/insecticide seed-treatment compatibility and planting-window hours."),
        ("Cell-Tech Liquid", "Novozymes / Bayer", "Liquid Rhizobium leguminosarum (Peas/Lentils) & Bradyrhizobium SKU (Soybeans)", ["Field Peas", "Lentils", "Fababeans", "Soybeans"],
         "Liquid nitrogen-fixing inoculant (crop-specific SKUs for Peas/Lentils/Fababeans vs. Soybeans; Chickpeas require separate Mesorhizobium ciceri SKU). Verify seed-treatment compatibility and recalibrate drill."),
        ("Cell-Tech Granular", "Novozymes / Bayer", "In-Furrow Peat Granular Rhizobium (crop-specific SKUs)", ["Field Peas", "Lentils", "Chickpeas", "Fababeans", "Soybeans"],
         "In-furrow granular inoculant keeping bacteria separate from on-seed chemical treatments; select the exact crop SKU (M. ciceri for Chickpeas, R. leguminosarum for Peas/Lentils/Fababeans, B. japonicum for Soybeans)."),
        ("Primo GX2", "Verdesian Life Sciences", "In-Furrow Granular Pulse Rhizobium (crop-specific SKUs)", ["Field Peas", "Lentils", "Chickpeas", "Fababeans"],
         "Peat-based in-furrow granular inoculant built for air-seeder flow and separation from seed-applied fungicides/insecticides; order Chickpea M. ciceri SKU specifically when seeding chickpeas."),
        ("JumpStart", "Novozymes / Bayer", "Penicillium bilaiae (Phosphate Biological)", ["Spring Wheat", "Durum Wheat", "Barley", "Canola", "Field Peas", "Lentils", "Chickpeas", "Soybeans", "Corn"],
         "Seed-applied Penicillium bilaiae fungus improving soil phosphorus availability in cool SK spring soils. Live fungal spores are sensitive to fungicide seed treatments — check official Novozymes compatibility & planting-window charts before treating."),
        ("Agtiv Reach", "Premier Tech Agriculture", "Endomycorrhizal Glomus intraradices + Rhizobium (Legume SKU)", ["Field Peas", "Lentils", "Soybeans"],
         "Dual mycorrhizal + rhizobium biological for mycorrhizal host legumes (Peas, Lentils, Soybeans; NOT Canola, which is non-mycorrhizal). Verify seed-treatment fungicide compatibility to protect beneficial mycorrhizal fungi."),
        ("LALFIX ProYield", "Lallemand Plant Care", "Liquid Rhizobium (crop-specific SKUs)", ["Field Peas", "Lentils", "Chickpeas", "Soybeans"],
         "High-concentration liquid inoculant (use crop-specific SKUs: Mesorhizobium ciceri for Chickpeas, R. leguminosarum for Peas/Lentils). Verify treated-seed planting window and never tank-mix with incompatible seed treatments."),
        ("LALFIX Start", "Lallemand Plant Care", "In-Furrow Granular Rhizobium (crop-specific SKUs)", ["Field Peas", "Lentils", "Chickpeas", "Fababeans"],
         "In-furrow granular peat inoculant separating live rhizobia from chemical seed treatments in cool SK springs; choose Chickpea M. ciceri SKU separately."),
        ("Vault HP", "BASF Canada", "Bradyrhizobium japonicum + Bio-Extender (Soybeans)", ["Soybeans"],
         "High-potency liquid soybean inoculant with built-in extender to help bacteria survive alongside compatible on-seed treatments; confirm planting-window limits."),
        ("HiStick N/T", "BASF Canada", "Sterile Peat Bradyrhizobium japonicum (Soybeans)", ["Soybeans"],
         "Sterile peat-based Bradyrhizobium japonicum inoculant for Soybeans; follow label sequential-application / planting-window rules when using treated soybean seed."),
        ("Optimize ST", "Novozymes / Bayer", "LCO Promoter + Rhizobium (crop-specific Soybean / Pulse SKUs)", ["Soybeans", "Field Peas", "Lentils"],
         "Lipo-chitooligosaccharide (LCO) signal-molecule inoculant (use B. japonicum SKU for Soybeans and R. leguminosarum SKU for Peas/Lentils); verify chemical seed-treatment planting window."),
        ("N-Prove", "Verdesian Life Sciences", "Liquid Rhizobium (crop-specific Pulse / Soybean SKUs)", ["Field Peas", "Lentils", "Soybeans"],
         "Easy-flow liquid inoculant (select crop-specific Pulse vs. Soybean strain SKU); check Verdesian compatibility chart before applying over fungicide/insecticide seed treatments."),
        ("Envita", "Azotic North America", "Endophytic N-Fixing Bacteria (Gluconacetobacter diazotrophicus)", ["Canola", "Spring Wheat", "Durum Wheat", "Barley", "Corn", "Potatoes", "Soybeans"],
         "Nitrogen-fixing endophytic bacteria applied as foliar spray or in-furrow with starter fertilizer (not a seed-applied rhizobium). Check sprayer cleanout & liquid-fertilizer/tank-mix compatibility guidelines."),
        ("Verdesian N-Charge", "Verdesian Life Sciences", "On-Seed Peat Rhizobium (crop-specific SKUs)", ["Field Peas", "Lentils", "Chickpeas", "Fababeans", "Soybeans"],
         "Fine sterile peat powder inoculant for strong on-seed adhesion (use M. ciceri SKU for Chickpeas); check seed-treatment compatibility and seed-drill flow recalibration."),
    ]
    out = []
    for nm, comp, grp, crops, desc in rows:
        is_foliar = nm == "Envita"
        out.append({
            "name": nm,
            "active": grp,
            "section": "Inoculant",
            "group": f"Biological Inoculant – {grp}",
            "company": f"{comp} ({'Foliar / In-Furrow Biological' if is_foliar else 'CFIA Biological Inoculant'})",
            "pcp": "",
            "pcpNumbers": [],
            "formulation": grp,
            "registeredCrops": crops,
            "targets": {"weeds": [], "insects": [], "diseases": []},
            "restrictions": (
                "Check liquid-fertilizer & pesticide tank-mix compatibility before applying."
                if is_foliar
                else "Not a PMRA pesticide. Check fungicide/insecticide seed-treatment compatibility charts, on-seed planting window hours, drying time, and recalibrate air-drill metering."
            ),
            "keyRestrictions": {
                "inoculantCompat": (
                    "Apply foliar or in-furrow per Azotic tank-mix guide."
                    if is_foliar
                    else "Match exact strain SKU to crop (Chickpeas require M. ciceri; Soybeans require B. japonicum); do NOT tank-mix with incompatible seed treatments."
                ),
            },
            "page": 0,
            "pdfPage": 0,
            "excerpt": desc,
            "isExtendedCategory": True,
        })
    return out


def build_clean_summary(item: dict[str, Any]) -> str:
    parts = [f"Company: {item['company']}."]
    if item.get("provinceWarning"):
        parts.append(f"REGIONAL NOTICE: {item['provinceWarning']}")
    if item.get("formulation"):
        parts.append(f"Formulation: {item['formulation'][:280]}.")
    if item.get("registeredCrops"):
        parts.append(f"Registered Crops: {', '.join(item['registeredCrops'])}.")
    t_all = (
        item["targets"].get("weeds", [])
        + item["targets"].get("insects", [])
        + item["targets"].get("diseases", [])
    )
    if t_all:
        parts.append(f"Targets Controlled/Suppressed: {', '.join(t_all)}.")
    kr = item.get("keyRestrictions", {})
    r_bits = []
    for k, lbl in (("rainfall", "Rainfall"), ("rei", "REI"), ("phi", "PHI"), ("grazing", "Grazing"), ("recropping", "Re-cropping"), ("inoculantCompat", "Inoculants")):
        if kr.get(k):
            r_bits.append(f"{lbl}: {kr[k][:150]}")
    if r_bits:
        parts.append("Restrictions: " + " | ".join(r_bits) + ".")
    if item.get("hazardRating"):
        parts.append(f"Hazard Rating: {item['hazardRating'][:160]}.")
    return norm_ws(" ".join(parts))


def main() -> int:
    pdf_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PDF
    if not pdf_path.is_file():
        print(f"ERROR: PDF not found at {pdf_path}", file=sys.stderr)
        return 1

    existing_base = json.loads(BASE_OUT.read_text(encoding="utf-8"))
    pdf = pymupdf.open(pdf_path)

    hits = detect_monographs(pdf)
    base_products: list[dict[str, Any]] = []
    brand_variants: list[dict[str, Any]] = []
    seen_monograph_names: set[str] = set()
    seen_variant_keys: set[tuple[str, str]] = set()

    for idx, h in enumerate(hits):
        title = h["title"].strip()
        title_clean = title.rstrip("*").strip()
        if title in CROSS_REF_STUBS or title_clean in CROSS_REF_STUBS:
            continue

        start_page = h["page"]
        start_y = h["y0"]
        if idx + 1 < len(hits):
            end_page = hits[idx + 1]["page"]
            end_y = hits[idx + 1]["y0"]
        else:
            end_page = 807
            end_y = 9999.0

        parsed = extract_monograph_lines(pdf, start_page, start_y, end_page, end_y)
        secs = parsed["sections"]
        raw_lines = parsed["raw_lines"]
        preface = parsed["preface"]

        # Apply strict page-range section classification (fixes p.169 Denali CM typo)
        section = section_for_page(start_page)
        group_str = GROUP_OVERRIDES.get(title) or GROUP_OVERRIDES.get(title_clean) or parsed["group"] or section
        if title == "Denali CM":
            group_str = GROUP_OVERRIDES["Denali CM"]

        # Skip pure cross-reference stub pages if encountered dynamically
        if not secs.get("company") and not secs.get("formulation") and len(preface) < 160 and re.search(r"\bsee\s+[A-Z]", preface):
            continue

        company_lines = raw_lines.get("company", [])
        form_lines = raw_lines.get("formulation", [])
        company_raw = secs.get("company", "") or "See 2026 SK Guide"
        form_raw = strip_raw_dosage(secs.get("formulation", ""))
        full_flags_blob = f"{title} {preface} {company_raw[:500]} {secs.get('crops', '')[:500]}"

        # Accurate regional / discontinued detection (avoid over-flagging SK-valid uses)
        province_warning = ""
        if title_clean in ("Callisto 480 SC", "Option 2.25 OD"):
            province_warning = "Registered for Manitoba use only — NOT registered in Saskatchewan."
        elif title_clean in ("Flexstar GT", "Reflex"):
            province_warning = "Red River Valley of Manitoba only — NOT registered in Saskatchewan."
        elif title_clean == "Rimsulfuron":
            province_warning = "Irrigated potatoes registered in SK; Field Corn (Hinge / Sharda Rimsulfuron) restricted to Red River Valley of Manitoba only."
        elif title_clean == "Bentazon":
            province_warning = "Registered across SK; Bentazon + Reflex dry bean tank mix is Red River Valley of Manitoba only."
        elif title_clean == "Imazethapyr":
            province_warning = "Registered across SK on listed pulse/forage crops; Soybean claim is Manitoba only."
        elif title_clean == "Trifluralin":
            province_warning = "Registered across SK; spring granular formulations recommended for Manitoba only."
        elif re.search(r"red river valley of manitoba", preface, re.I):
            province_warning = "Red River Valley of Manitoba restriction noted — check SK Guide before use."
        elif re.search(r"for use(?:\s+only)?\s+in\s+manitoba\s+only", preface, re.I):
            province_warning = "Registered for Manitoba use only — check SK registration on PMRA."

        discontinued_note = ""
        if re.search(r"no longer manufactured", full_flags_blob, re.I):
            discontinued_note = "Note: Certain discontinued brand formulations under this active are marked 'no longer manufactured' (existing inventories remain)."

        reg_crops = extract_crops(parsed, title, section)
        weeds, insects, diseases = extract_targets(parsed, section, title)

        # Apply auditor-verified structural & trait fixes for specific multi-page / chart-only SK Guide entries
        if title_clean == "Sluggo Professional":
            reg_crops = ["Canola", "Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats"]
            insects = ["Slugs & Snails"]
            province_warning = province_warning or "See Insect Control Charts (p.713 Canola, p.743 Small Grain Cereals) for field crop rates and crop safety."
        elif title_clean == "Trilex EverGol Shield Seed Treatment":
            reg_crops = ["Field Peas", "Lentils", "Chickpeas", "Fababeans", "Dry Beans"]
            diseases = ["Ascochyta Blight", "Fusarium Root / Seedling Rot", "Pythium Damping-Off", "Rhizoctonia Root Rot / Stem Rot", "Grey Mould / Chocolate Spot"]
            insects = ["Wireworms", "Pea Leaf Weevil", "Aphids", "Leafhoppers"]
        elif title_clean == "Copper":
            reg_crops = ["Potatoes", "Dry Beans", "Soybeans", "Field Peas", "Lentils", "Chickpeas"]
            diseases = ["Early / Late Blight (Potato)", "Septoria Leaf Blotch", "Anthracnose", "Downy Mildew", "Bacterial Blight / Ring Rot", "Ascochyta Blight", "Powdery Mildew"]
        elif title_clean == "Tebuconazole":
            reg_crops = ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats", "Soybeans"]
            diseases = ["Fusarium Head Blight (FHB)", "Tan Spot", "Septoria Leaf Blotch", "Leaf Rust", "Stripe Rust", "Stem / Crown Rust", "Powdery Mildew", "Net Blotch / Spot Blotch / Scald", "Frogeye Leaf Spot"]
        elif title_clean == "Manipulator 620":
            reg_crops = ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats"]
        elif title_clean == "Moddus":
            if "Durum Wheat" not in reg_crops:
                reg_crops.insert(1, "Durum Wheat")
        elif title_clean == "Roundup Xtend 2":
            reg_crops = ["Soybeans", "Corn"]
        elif title_clean == "Permethrin":
            for mc in ("Spring Wheat", "Durum Wheat", "Barley", "Oats", "Rye"):
                if mc not in reg_crops:
                    reg_crops.append(mc)

        # Trait-specific warnings so SK farmers are never misled
        crop_trait_note = ""
        if title_clean in ("Ares SN", "Odyssey Ultra Q", "Solo ADV", "Solo Ultra Q", "Davai Q Plus", "Imazamox", "Imazamox/Bentazon", "Imazethapyr"):
            if "Canola" in reg_crops or "Lentils" in reg_crops:
                crop_trait_note = "Herbicide-tolerant trait required (Clearfield canola / Clearfield lentils only) — kills conventional varieties."
        elif "Glufosinate" in title_clean or "Liberty" in title_clean:
            if "Canola" in reg_crops or "Soybeans" in reg_crops:
                crop_trait_note = "LibertyLink (glufosinate-tolerant) varieties required for in-crop application; kills conventional crops."
        elif title_clean == "Roundup Xtend 2":
            crop_trait_note = "Roundup Ready 2 Xtend soybeans & Roundup Ready Corn 2 ONLY — severe injury on non-Xtend varieties."
        elif title_clean in ("Lambda-cyhalothrin", "Voliam Xpress"):
            crop_trait_note = "PMRA Re-evaluation Notice: Livestock feed, forage, grazing, silage & screenings uses are cancelled."
        elif title_clean == "Malathion":
            crop_trait_note = "PMRA Advisory: Do not use malathion products >1 year old; observe 6-month bin hold before export canola."

        restr_full = strip_raw_dosage(secs.get("restrictions", ""))
        env_hazards = strip_raw_dosage(norm_ws(secs.get("env_hazards", "")))
        hazards_main = strip_raw_dosage(norm_ws(secs.get("hazards", "")))
        combined_hazards = strip_raw_dosage(norm_ws(" ".join(x for x in (hazards_main, env_hazards) if x)))
        key_restr = extract_key_restrictions(restr_full, env_hazards, secs.get("application", ""))

        # Insecticides defer many crop PHIs to Insect Management Charts (pp. 703–748, typo in PDF p.752 says pp.638-677)
        if section == "Insecticide" and not key_restr.get("phi") and not re.search(r"pre-?harvest interval", restr_full, re.I):
            key_restr["phi"] = "Check Crop Insect Management Charts (SK Guide pp. 703–748) & PMRA label for exact crop PHI."

        pcp_nums, brands = parse_clean_pcp_and_brands(company_lines, form_lines, title, title_clean, section)

        staging_raw = strip_raw_dosage(secs.get("crops") or secs.get("crops_and_targets") or "")
        targets_text = strip_raw_dosage(secs.get("targets") or secs.get("crops_and_targets") or "")
        tank_mixes = strip_raw_dosage(secs.get("tank_mixes", ""))
        how_it_works = strip_raw_dosage(norm_ws(secs.get("how_it_works", "")))
        weather_notes = strip_raw_dosage(norm_ws(secs.get("weather", "")))
        cleaning = strip_raw_dosage(norm_ws(secs.get("cleaning", "")))
        company_san = strip_raw_dosage(company_raw)

        item: dict[str, Any] = {
            "name": title,
            "section": section,
            "group": group_str,
            "company": company_san,
            "pcpNumbers": pcp_nums,
            "formulation": form_raw,
            "registeredCrops": reg_crops,
            "cropTraitNote": crop_trait_note,
            "targets": {
                "weeds": weeds,
                "insects": insects,
                "diseases": diseases,
            },
            "staging": staging_raw[:1500],
            "targetsNotes": targets_text[:1500],
            "howItWorks": how_it_works[:650],
            "tankMixes": tank_mixes[:1400],
            "restrictions": restr_full[:2600],
            "keyRestrictions": key_restr,
            "weatherNotes": weather_notes[:650],
            "sprayerCleaning": cleaning[:450],
            "hazardRating": hazards_main[:450] or combined_hazards[:450],
            "environmentalHazards": env_hazards[:600],
            "provinceWarning": province_warning,
            "discontinuedNote": discontinued_note,
            "page": start_page,
            "pdfPage": start_page + 1,
        }
        item["excerpt"] = build_clean_summary(item)
        base_products.append(item)
        seen_monograph_names.add(title.lower())
        seen_monograph_names.add(title_clean.lower())

        is_multi_parent = (
            "+" in title_clean
            or "/" in title_clean
            or " and " in title_clean.lower()
            or len(re.findall(r"\bGroup\b", str(item.get("group") or ""))) > 1
        )
        single_partner_re = re.compile(
            r"\b(mcpa|2,4-d|fluroxypyr|quizalofop|azoxystrobin|tebuconazole|pyraclostrobin|"
            r"glyphosate|clethodim|imazamox|clopyralid|bromoxynil|thifensulfuron|tribenuron|metsulfuron)\b",
            re.I,
        )
        for b in brands:
            bn = b["brand"]
            if bn.lower() in seen_monograph_names:
                continue
            # Avoid turning a single-active tank-mix partner inside a co-pack monograph into a multi-group clone
            if is_multi_parent and single_partner_re.search(bn) and ("+" not in bn and "/" not in bn):
                continue
            vkey = (b["pcp"], bn.lower())
            if vkey in seen_variant_keys:
                continue
            seen_variant_keys.add(vkey)
            # Only tag discontinued when THAT brand carries `*` (never pollute active sibling brands like Ally / Pardner!)
            b_disc = (
                "Marked 'no longer manufactured' in 2026 SK Guide — check remaining stock / PMRA label."
                if b["discontinued"] == "yes"
                else ""
            )
            variant = dict(item)
            variant.update({
                "name": bn,
                "active": title_clean,
                "company": f"{b['company']} ({b['pcp']})",
                "pcp": b["pcp"],
                "pcpNumbers": [b["pcp"]] if b["pcp"] else [],
                "discontinuedNote": b_disc,
                "isBrandVariant": True,
            })
            brand_variants.append(variant)

    def _refresh_summary_and_variants(parent: dict[str, Any]) -> None:
        parent["excerpt"] = build_clean_summary(parent)
        p_clean = parent["name"].rstrip("*").strip().lower()
        for v in brand_variants:
            if (v.get("active") or "").rstrip("*").strip().lower() == p_clean:
                v["registeredCrops"] = list(parent["registeredCrops"])
                v["targets"] = {k: list(vals) for k, vals in parent["targets"].items()}
                v["targetsNotes"] = parent.get("targetsNotes", "")
                v["cropTraitNote"] = parent.get("cropTraitNote", "")
                v["excerpt"] = build_clean_summary(v)

    base_lookup = {p["name"].rstrip("*").strip().lower(): p for p in base_products}

    # 1. Verified Non-Cropland, Aquatic, Harvest Aid, PGR & Edge-case Crop/Target Overrides
    special_crop_overrides = {
        "arsenal powerline": ["Non-Cropland / Industrial Sites Only (Do NOT apply to cropland)"],
        "casoron": ["Non-Cropland / Industrial Sites Only (Do NOT apply to cropland)"],
        "telar xp": ["Non-Cropland / Industrial Sites Only (Do NOT apply to cropland)"],
        "reward": ["Aquatic / Pond & Industrial Sites Only (Non-Cropland)"],
        "triallate": [
            "Spring Wheat", "Durum Wheat", "Barley", "Canola", "Flax", "Mustard",
            "Field Peas", "Lentils", "Canary Seed", "Sugar Beets", "Triticale", "Forages & Grasses",
        ],
        "prosaro pro": ["Spring Wheat", "Durum Wheat", "Winter Wheat", "Barley", "Oats", "Triticale"],
    }
    commodity_company_clean = {
        "glyphosate": "Multiple Registrants — Bayer (Roundup), Nufarm (Credit), ADAMA, Corteva, Loveland, IPCO/FCL, Sharda, UPL, WinField & others (31+ SK brand variants / PCP#s)",
        "mcpa": "Multiple Registrants — ADAMA, Albaugh, Corteva, FCL/IPCO, Loveland, NewAgco, Nufarm, Sharda, WinField (SK Amine 500/600, Ester 500/600 & Na 300 PCP# variants)",
        "2,4-d": "Multiple Registrants — ADAMA, Albaugh, Corteva, FCL/IPCO, Loveland, NewAgco, Nufarm, WinField (SK 600 Amine & 700 Ester PCP# variants)",
    }
    for p in base_products:
        pk = p["name"].rstrip("*").strip().lower()
        if pk in commodity_company_clean:
            p["company"] = commodity_company_clean[pk]
        if pk in special_crop_overrides:
            p["registeredCrops"] = list(special_crop_overrides[pk])
        if pk == "focus":
            p["registeredCrops"] = [c for c in p["registeredCrops"] if c != "Durum Wheat"]
            if "NOT durum" not in (p.get("cropTraitNote") or ""):
                p["cropTraitNote"] = (
                    (p.get("cropTraitNote", "") + " | ").lstrip(" | ")
                    + "Wheat registration is Spring & Winter Wheat ONLY (NOT Durum wheat)."
                )
        if pk == "reward":
            if "Aquatic / Pond & Industrial Weed Control" not in p["targets"]["weeds"]:
                p["targets"]["weeds"].append("Aquatic / Pond & Industrial Weed Control")
        if pk == "diquat":
            if "Desiccation / Harvest Aid" not in p["targets"]["weeds"]:
                p["targets"]["weeds"].insert(0, "Desiccation / Harvest Aid")
        if p["section"] == "PGR":
            p["targets"].setdefault("pgr", [])
            if "Lodging Reduction / Straw Strength" not in p["targets"]["pgr"]:
                p["targets"]["pgr"].append("Lodging Reduction / Straw Strength")
            if not p.get("targetsNotes"):
                p["targetsNotes"] = "Plant growth regulator for stem shortening, straw strength & reduced crop lodging."
        _refresh_summary_and_variants(p)

    # 2. Resolve Co-Pack / Prepackaged Tank-Mix Monographs referencing Component Products
    copack_components = {
        "anaconda": ["imazamox/bentazon", "quizalofop"],
        "axial maxx": ["pinoxaden", "fluroxypyr"],
        "axial xtreme ipak": ["pinoxaden", "fluroxypyr", "mcpa"],
        "boa iq": ["imazamox/bentazon", "quizalofop"],
        "clethodim + imazamox": ["clethodim", "imazamox"],
        "denali cm": ["flucarbazone", "fluroxypyr", "clopyralid + mcpa ester", "clopyralid", "mcpa"],
        "fluroxypyr + 2,4-d": ["fluroxypyr", "2,4-d"],
        "imazamox + clethodim": ["imazamox", "clethodim"],
        "imazamox/imazethapyr + clethodim": ["imazamox/imazethapyr", "clethodim"],
        "thifensulfuron/tribenuron + fluroxypyr + clopyralid": ["thifensulfuron/tribenuron", "fluroxypyr", "clopyralid"],
        "traxostwo": ["pinoxaden/clodinafop", "fluroxypyr + 2,4-d", "fluroxypyr", "2,4-d"],
    }
    for p in base_products:
        pk = p["name"].rstrip("*").strip().lower()
        comp_keys = copack_components.get(pk)
        if not comp_keys:
            continue
        if not p["targets"]["weeds"]:
            merged_w: list[str] = []
            for ck in comp_keys:
                comp = base_lookup.get(ck)
                if not comp:
                    # Fallback prefix match
                    comp = next((v for k, v in base_lookup.items() if k.startswith(ck)), None)
                if comp:
                    for w in comp["targets"].get("weeds", []):
                        if w not in merged_w:
                            merged_w.append(w)
            if merged_w:
                p["targets"]["weeds"] = merged_w
                if not p.get("targetsNotes"):
                    p["targetsNotes"] = "Controls weeds listed on constituent component labels (verify registered crops on this co-pack label)."
                _refresh_summary_and_variants(p)

    # 3. Extract multi-column Brand & PCP# tables for Glyphosate (pp.256-258), MCPA (p.303), 2,4-D (p.74)
    def _rows_on_page(pno: int) -> list[list[tuple[float, str]]]:
        d = get_page_dict(pdf, pno)
        items: list[tuple[float, float, str]] = []
        for b in d.get("blocks", []):
            for l in b.get("lines", []):
                spans = [sp for sp in l.get("spans", []) if sp.get("text", "").strip()]
                if not spans:
                    continue
                txt = norm_ws(" ".join(sp["text"].strip() for sp in spans))
                y0, x0 = float(l["bbox"][1]), float(l["bbox"][0])
                if not is_running_header(txt, y0, pno, x0):
                    items.append((y0, x0, txt))
        items.sort(key=lambda r: (round(r[0] / 3.8), r[1]))
        grouped: list[list[tuple[float, str]]] = []
        cur_y = -999.0
        for y0, x0, txt in items:
            if abs(y0 - cur_y) > 4.2:
                grouped.append([(x0, txt)])
                cur_y = y0
            else:
                grouped[-1].append((x0, txt))
        return grouped

    # Glyphosate table (pp.256-258)
    gly_parent = base_lookup.get("glyphosate")
    if gly_parent:
        for pno in range(256, 259):
            for row in _rows_on_page(pno):
                col1 = " ".join(t for x, t in row if x < 195).strip()
                col2 = " ".join(t for x, t in row if 195 <= x < 340).strip()
                m_pcp = re.search(r"^(.+?)\s*\(PCP#?\s*(\d+)\)", col1, re.I)
                if m_pcp and col2 and "product name" not in col1.lower():
                    bn = norm_ws(m_pcp.group(1)).rstrip("*† ")
                    pcp_s = f"PCP#{m_pcp.group(2)}"
                    vkey = (pcp_s, bn.lower())
                    if bn.lower() not in seen_monograph_names and vkey not in seen_variant_keys:
                        seen_variant_keys.add(vkey)
                        v = dict(gly_parent)
                        v.update({
                            "name": bn,
                            "active": "Glyphosate",
                            "company": f"{col2} ({pcp_s})",
                            "pcp": pcp_s,
                            "pcpNumbers": [pcp_s],
                            "discontinuedNote": "Marked '*' in 2026 SK Guide — check Formulation/Notes." if "*" in m_pcp.group(1) else "",
                            "isBrandVariant": True,
                        })
                        brand_variants.append(v)

    # MCPA (p.303) and 2,4-D (p.74) PCP matrix tables
    matrix_specs = [
        ("mcpa", 303, [(195, 250, "Na 300"), (250, 320, "Amine 500"), (320, 390, "Amine 600"), (390, 460, "Ester 500"), (460, 540, "Ester 600")]),
        ("2,4-d", 74, [(195, 295, "600 Amine"), (295, 420, "700 Ester")]),
    ]
    for parent_key, pno, col_bands in matrix_specs:
        parent = base_lookup.get(parent_key)
        if not parent:
            continue
        p_disp = parent["name"].rstrip("*").strip()
        for row in _rows_on_page(pno):
            co = " ".join(t for x, t in row if x < 190).strip()
            if not co or any(skip in co.lower() for skip in ("company", "pcp#", "600 amine", "700 ester", "na 300", "product pages")):
                continue
            for x, t in row:
                if x < 190:
                    continue
                grade = next((lbl for x_lo, x_hi, lbl in col_bands if x_lo <= x < x_hi), "")
                if not grade:
                    continue
                for m_cell in re.finditer(r"\b(\d{5})\b(?:\s*\(\s*([^)]+)\s*\))?", t):
                    pcp_s = f"PCP#{m_cell.group(1)}"
                    explicit_nm = norm_ws(m_cell.group(2)) if m_cell.group(2) else f"{co.split('(')[0].strip()} {p_disp} {grade}"
                    vkey = (pcp_s, explicit_nm.lower())
                    if explicit_nm.lower() not in seen_monograph_names and vkey not in seen_variant_keys:
                        seen_variant_keys.add(vkey)
                        v = dict(parent)
                        v.update({
                            "name": explicit_nm,
                            "active": p_disp,
                            "company": f"{co} ({pcp_s})",
                            "pcp": pcp_s,
                            "pcpNumbers": [pcp_s],
                            "discontinuedNote": "",
                            "isBrandVariant": True,
                        })
                        brand_variants.append(v)

    # Append official Stored Grain Insecticides (pp. 750–751)
    base_sg, ext_sg = extract_stored_grain_insecticides()
    for bsg in base_sg:
        base_products.append(bsg)
        seen_monograph_names.add(bsg["name"].lower())

    adjuvants = parse_adjuvants_from_pdf(pdf)
    inoculants = curated_inoculants()

    # Add known cross-referenced brands verified by auditors (e.g. NipsIt INSIDE 600 under Clothianidin, Rorvik under Chlorantraniliprole, Carbine & Beleaf 50SG, Double Nickel 55, Malathion 85E)
    extra_brand_links = [
        ("NipsIt INSIDE 600 Insecticide", "PCP#28975", "Valent Canada", "Clothianidin"),
        ("Double Nickel 55", "PCP#31888", "Certis Biologicals", "Double Nickel LC/Double Nickel 55"),
        ("Carbine", "PCP#34659", "FMC of Canada", "Carbine/Beleaf 50SG"),
        ("Beleaf 50SG", "PCP#29796", "ISK Biosciences", "Carbine/Beleaf 50SG"),
        ("Rorvik", "", "FMC / Viking / Sector Co-pack (verify PCP# on PMRA label)", "Chlorantraniliprole"),
    ]
    explicit_variants: list[dict[str, Any]] = []
    base_by_clean = {p["name"].rstrip("*").lower(): p for p in base_products}
    for b_nm, b_pcp, b_co, parent_clean in extra_brand_links:
        p_rec = base_by_clean.get(parent_clean.lower())
        if p_rec:
            v = dict(p_rec)
            v.update({
                "name": b_nm,
                "active": parent_clean,
                "company": f"{b_co} ({b_pcp})" if b_pcp else b_co,
                "pcp": b_pcp,
                "pcpNumbers": [b_pcp] if b_pcp else [],
                "discontinuedNote": "",
                "isBrandVariant": True,
            })
            explicit_variants.append(v)

    ext_products: list[dict[str, Any]] = []
    seen_ext: set[str] = set()
    seen_ext_pcp: set[str] = set()
    for entry in explicit_variants + brand_variants + ext_sg + adjuvants + inoculants:
        kl = entry["name"].strip().lower()
        p0 = (entry.get("pcpNumbers") or [""])[0]
        if not kl or kl in seen_monograph_names or kl in seen_ext:
            continue
        if p0 and p0 in seen_ext_pcp:
            continue
        seen_ext.add(kl)
        if p0:
            seen_ext_pcp.add(p0)
        ext_products.append(entry)

    base_out_obj = {
        "version": "2027-01-01-sk-g2cp-2026-audited-v3",
        "sources": existing_base.get("sources", []),
        "productCount": len(base_products),
        "products": base_products,
        "fertilizerReference": existing_base.get("fertilizerReference", {}),
    }

    ext_out_obj = {
        "source": "Audited SK Guide Brand Variants, Official Adjuvants (pp.40-42), Stored Grain & CFIA Inoculants",
        "updatedAt": "2027-01-01",
        "totalProducts": len(ext_products),
        "products": ext_products,
    }

    BASE_OUT.write_text(json.dumps(base_out_obj, indent=2, ensure_ascii=False), encoding="utf-8")
    EXT_OUT.write_text(json.dumps(ext_out_obj, indent=2, ensure_ascii=False), encoding="utf-8")

    # Always run Crown catalog sanitizer so rebuilds cannot reintroduce bulk prose or raw rates
    import sanitize_crown_catalogs
    sanitize_crown_catalogs.main()

    print(f"Base monographs written: {len(base_products)}")
    print("Base by section:", dict(Counter(p["section"] for p in base_products)))
    print(f"Extended written: {len(ext_products)}")
    print("Extended by section:", dict(Counter(p["section"] for p in ext_products)))
    combined = Counter(p["section"] for p in base_products + ext_products)
    print("Combined totals:", dict(combined), "TOTAL:", sum(combined.values()))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
