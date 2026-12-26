# BALER AI — Agricultural Data Source Register

All agricultural intelligence, pricing, weather, and program data used by **BALER AI** must trace to a verified, dated source below. **No prices, bids, weather forecasts, grant amounts, or chemical application rates may ever be fabricated.**

---

## 1. Grain, Oilseed & Pulse Market Sources

| Source | Domain / Endpoint | Data Type | Refresh Cadence | Status / Licensing Notes |
|---|---|---|---|---|
| **ICE Futures Canada (Canola)** | `ice.com/products/251/Canola-Futures/data` | Canola futures settlement (CAD/tonne) | Daily market close | Delayed public settlement; display exact settlement date |
| **PDQinfo (Alberta Wheat / Sask Commissions)** | `pdqinfo.ca` / Western Producer PDQ tables | 4-quadrant SK cash bids (NW, SW, NE, SE) & basis | Daily close | Public daily summaries; respect attribution & no bulk scraping |
| **Rayglen Commodities (Saskatoon)** | `rayglen.com/grain-news/` | SK pulse & specialty crop spot bids (lentils, peas, flax, oats) | Weekly / Daily commentary | Public market report; cite report date |
| **Canadian Grain Commission (CGC)** | `grainscanada.gc.ca` | Grain grades, weekly deliveries, exports | Weekly | Open Government Licence — Canada |
| **Statistics Canada (Table 32-10-0077-01)** | `statcan.gc.ca` | Farm product prices, seeded area, yield statistics | Monthly / Seasonal | Open Government Licence — Canada |
| **Agriculture and Agri-Food Canada (AAFC)** | `agriculture.canada.ca` | Canada: Outlook for Principal Field Crops, balance sheets | Monthly | Open Government Licence — Canada |

## 2. Livestock & Insurance Sources

| Source | Domain / Endpoint | Data Type | Refresh Cadence | Status / Licensing Notes |
|---|---|---|---|---|
| **Saskatoon Livestock Sales (SLS)** | `saskatoonlivestocksales.com/market-report/` | Weekly feeder/fed cattle weight-class ring prices | Weekly sale days | Public auction market report; cite sale date |
| **Canfax / ABP Daily** | `canfax.ca`, `abpdaily.com` | Western Canada direct rail/live benchmarks | Weekly | Public weekly summary; cite week |
| **SCIC Livestock Price Insurance (LPI)** | `scic.ca/livestock-price-insurance`, `lpi.ca` | SK purchase windows, claim periods, policy terms | Seasonal / Daily window | Official Crown corporation portal |

## 3. Macro, FX & Input Cost Sources

| Source | Domain / Endpoint | Data Type | Refresh Cadence | Status / Licensing Notes |
|---|---|---|---|---|
| **Bank of Canada Valet API** | `bankofcanada.ca/valet/` (`FXUSDCAD`, `FXCADUSD`, `V39079`) | Official daily CAD/USD exchange rate & Policy Interest Rate | Daily / Rate dates | Free official REST API; live-verified via `scripts/verify_markets.py` |
| **DTN Retail Fertilizer Index** | `dtnpf.com` | Weekly North American retail fertilizer averages (converted to SK CAD/t via BoC FX × `1.10231`) | Weekly | Explicitly labeled `U.S. Retail Index (FX Est.)` — never presented as verified SK dealer quote |
| **Saskatchewan Crop Planning Guide** | `saskatchewan.ca/business/agriculture-natural-resources-and-industry` | Regional per-acre production cost baselines by soil zone | Annual | Open Government Licence — Saskatchewan |
| **FCC Farmland Values & Rental Rates** | `fcc-fac.ca` | Provincial farmland values and cash rent benchmarks | Annual | Official Crown corporation report |

## 4. Weather, Radar & Soil Moisture Sources

| Source | Domain / Endpoint | Data Type | Refresh Cadence | Status / Licensing Notes |
|---|---|---|---|---|
| **Environment and Climate Change Canada (ECCC) MSC GeoMet WMS** | `https://geo.weather.gc.ca/geomet` | 1 km Live Radar (`Radar_1km_SfcPrecipType`, `RADAR_1KM_RSNO`, `RADAR_1KM_RRAI`), 1 km Extrapolation (`Radar_1km_*PrecipRate-Extrapolation`, `Radar_1km_dBZ-Extrapolation`), 2.5 km HRDPS Hourly Forecast (`HRDPS-WEonG_2.5km_Precip-Prob`) | 6-min radar / Hourly HRDPS | Open Government Licence — Canada; `INTERPOLATION=TRUE`, `512px` tiles |
| **ECCC Public Forecasts & Alerts** | `weather.gc.ca/?alertTableFilterProv=SK` | Official SK 7-day forecasts, warnings, watches | Real-time / Daily | Open Government Licence — Canada |
| **Open-Meteo Weather API** | `api.open-meteo.com` | Supplementary 7-day daily/hourly forecast & GDD estimation | Hourly | Free non-commercial / open weather API; clearly distinguished from official ECCC warnings |
| **AAFC Canadian Drought Monitor & SK Crop Report** | `agriculture.canada.ca`, `saskatchewan.ca` | Regional topsoil moisture & seasonal drought maps | Weekly (in-season) / Monthly | Open Government Licence |

## 5. Grants, Programs & Regulatory Sources

| Source | Domain / Endpoint | Data Type | Refresh Cadence | Status / Licensing Notes |
|---|---|---|---|---|
| **Saskatchewan Ministry of Agriculture / Sustainable CAP** | `saskatchewan.ca` | Provincial cost-share grants, FRIP, Resilient Ag Landscapes, Farm & Ranch Water | Ongoing | Official government portal; always show verification date & never guarantee eligibility |
| **SCIC (Saskatchewan Crop Insurance Corp.)** | `scic.ca` | Crop Insurance, AgriStability, AgriInvest, Wildlife Damage deadlines | Seasonal | Official Crown corporation |
| **Agriculture and Agri-Food Canada (AAFC)** | `agriculture.canada.ca` | Federal programs (ACT, AgriInnovate, Advance Payments Program) | Ongoing | Official federal portal |
| **Health Canada PMRA Label Search** | `pr-rp.hc-sc.gc.ca` | Registered Canadian crop protection product labels | Authoritative reference | Required reference for all crop protection queries — AI never invents rates/mixing |
| **Saskatchewan Guide to Crop Protection** | `saskatchewan.ca` (`data/sk_crop_protection_pests.json`) | SK insect thresholds, disease/weed management & registered herbicide/fungicide/insecticide mode-of-action groups | Annual | Indexed in `data/rag_index.json` + `/api/pests` |
| **Prairie Pest Monitoring Network (PPMN / AAFC Saskatoon)** | `prairiepest.ca` (`data/sk_crop_protection_pests.json`) | Official Prairie insect scouting protocols, economic thresholds & risk maps (flea beetle, grasshopper, wheat midge, bertha armyworm, diamondback moth, cutworms) | Seasonal / Annual | Indexed in `data/rag_index.json` + `/api/pests` |
| **SaskSeed Guide 2026 (*Varieties of Grain Crops*)** | `saskseed.ca` (`data/sk_input_benchmarks.json`) | SK CWRS/CWAD wheat, canola, pea, lentil & barley variety performance & disease resistance (VB midge, FHB, Blackleg, Clubroot) | Annual | Indexed in `data/rag_index.json` + `/api/pests` |
| **Alberta Agriculture Farm Input Prices & StatCan FIPI (18-10-0258-01)** | `agric.gov.ab.ca`, `statcan.gc.ca` (`data/sk_input_benchmarks.json`) | Western Canada retail fertilizer/fuel cost benchmarks & quarterly Farm Input Price Index | Monthly / Quarterly | Indexed in `data/rag_index.json` + `/api/pests` |

## 6. Quotation & Knowledge Verification Tiers

Every input price or knowledge record in BALER AI is tagged with an explicit verification tier:
1. **`verified_official`** — Government agency, exchange, or official publication (eligible for RAG citations)
2. **`verified_supplier`** — Confirmed supplier quotation with date, location, and product specs
3. **`user_submitted`** — Farmer-submitted quote; **never** auto-promoted to verified market data or RAG knowledge
4. **`historical_observation`** — Verified past snapshot clearly labeled with observation date
5. **`estimated_fx_index`** — Derived estimate (e.g., DTN U.S. retail index converted via BoC FX) with formula disclosed
