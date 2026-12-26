# BALER AI — Authoritative Agricultural Data Source Register (`Phase Zero`)

**Last Audited:** 2026-12-26  
**Compliance Principle:** Never assume an agricultural data source grants a free redistribution API. Every source below documents its access mode, licensing/attribution terms, update cadence, provenance classification, and fallback behaviour. No restricted services are scraped and no authentication is bypassed.

---

## 1. Authoritative Source Inventory

| Source | Domain / Dataset | Access Method | Update Cadence | Licensing / Redistribution Notes | Data Classification |
|---|---|---|---|---|---|
| **Bank of Canada (Valet API)** | `FXUSDCAD` daily exchange rate, overnight target policy rate (`V39079`), BoC prime benchmark | Official public JSON REST API (`bankofcanada.ca/valet/observations/...`) | Daily business days / 8x yr policy dates | Open Government / BoC Terms of Use; attribution required | `CURRENT` / Official Observed |
| **Environment & Climate Change Canada (ECCC)** | SK 7-day forecasts, alerts, GeoMet WMS 1 km radar/HRDPS precipitation layers | Official public Atom/XML & GeoMet OGC WMS (`geo.weather.gc.ca`, `weather.gc.ca`) | Hourly / 10-min radar frames | Open Government Licence – Canada; attribution required | `FORECAST` / `CURRENT` |
| **Saskatchewan Ministry of Agriculture** | 2026 Crop Planning Guide, Weekly Crop Reports, Farm Machinery Custom & Rental Rate Guide, SCIC/Sustainable CAP grants | Public official publications (`saskatchewan.ca`, `publications.saskatchewan.ca`) | Annual (Crop Guide) / Weekly (May–Oct Crop Report) | Government of Saskatchewan Crown Copyright; cite official publication & year (never label 2026 baseline as official 2027 forecast) | `HISTORICAL` / Official Baseline |
| **Saskatchewan Crop Insurance Corp. (SCIC)** | Base insured prices, LPI weekly purchase/claim windows, AgriStability/Crop Insurance deadlines | Official public notices (`scic.ca`, `lpi.ca`) | Seasonal / Weekly LPI | Crown Copyright; link to official SCIC/LPI portal | `CURRENT` / Official Program |
| **Statistics Canada** | Table `32-10-0077-01` (Farm Product Prices), `32-10-0359-01` (Field Crop Areas/Yields) | Open CSV/WDS API (`www150.statcan.gc.ca`) | Monthly / Seasonal | Statistics Canada Open Licence; cite table ID & reference period | `HISTORICAL` / Official Observed |
| **Agriculture & Agri-Food Canada (AAFC)** | Canadian Drought Monitor, Canada Outlook for Principal Field Crops | Official public reports (`agriculture.canada.ca`) | Monthly | Open Government Licence – Canada | `HISTORICAL` / `FORECAST` |
| **Canadian Grain Commission (CGC)** | Grain Statistics Weekly (producer deliveries, exports, visible stocks) | Official public CSV/PDF (`grainscanada.gc.ca`) | Weekly | Open Government Licence – Canada | `RECENT` / Official Observed |
| **Farm Credit Canada (FCC)** | Farmland Values Report, Cost-of-Production & Benchmarking guidance | Public research reports (`fcc-fac.ca`) | Annual / Periodic | Attribution required; methodology reference only (do not republish full tables without permission) | Reference Methodology |
| **Health Canada PMRA** | Registered Pest Control Product Label Search | Official public lookup (`pr-rp.hc-sc.gc.ca`) | Continuous | Regulatory reference only; BALER AI links directly to official PMRA labels and NEVER invents tank-mix or application rates | Official Regulatory |
| **ICE Futures Canada** | ICE Canola Futures (RS front/deferred contracts) | Verified manual/scheduled market-close lookup (`ice.com`) — commercial API license required for automated streaming | Daily market close | Delayed public quotes linked to `ice.com`; never claim real-time exchange feed without license | `RECENT` / Market-Reported |
| **PDQinfo / Western Producer** | Saskatchewan 4-Quadrant (`NW`, `SW`, `NE`, `SE`) cash grain bids | Verified manual/scheduled review (`pdqinfo.ca`, `producer.com`) — no public redistribution API | Daily / Weekly | Display attributed summary benchmark + observation date + direct source link | `RECENT` / Market-Reported |
| **Rayglen Commodities (Saskatoon)** | Saskatchewan pulse & specialty crop cash commentary/bids | Public weekly market report (`rayglen.com/grain-news/`) | Weekly | Cite & link; preserve observation date | `RECENT` / Market-Reported |
| **Canfax / ABP Daily / SLS** | Western feeder/fed cattle benchmarks & Saskatoon Livestock Sales weekly ring reports | Public weekly reports (`abpdaily.com`, `canfax.ca`, `saskatoonlivestocksales.com`) | Weekly | Attribution + ring date + head count; no scraping of paid Canfax member portals | `RECENT` / Market-Reported |
| **DTN Retail Fertilizer Index** | Weekly North American retail fertilizer survey (`USD/short ton`) converted via BoC FX (`× 1.10231`) to est. SK `CAD/metric tonne` | Verified weekly article review (`dtnpf.com`) | Weekly | Explicitly classified as `ESTIMATED` (`U.S. Retail Index (FX Est.)`) with local SK dealer/freight caveat (`±$50–$100/t`) | `ESTIMATED` |
| **User-Submitted Quotes (`/api/inputs`)** | Local SK retailer fertilizer/seed/fuel quotes submitted by growers | Authenticated/public POST to Cloudflare KV (`inputs:user_quotes`) | On demand | Strictly segregated as `UNVERIFIED` (`user_submitted`), queued for moderation, never displayed as verified market data | `UNVERIFIED` |

---

## 2. Freshness & Provenance Classification Standard

Every displayed agricultural metric carries:
1. **Value, Unit & Currency** (`CAD/bu`, `CAD/t`, `CAD/ac`, `USD/short ton`, etc.)
2. **Geographic Coverage** (e.g., `Saskatchewan Dark Brown Zone`, `PDQ SK 4-Quadrant`, `Saskatoon SK`)
3. **Source Name & Source URL**
4. **Observation Date** & **Retrieval / Last Verification Date**
5. **Freshness / Validation Badge:**
   - `CURRENT`: Observed within `<= 2` calendar days (e.g., BoC FX, live ECCC observations)
   - `RECENT`: Market/report observation within `<= 10` calendar days (e.g., weekly DTN, Canfax, PDQ, SLS)
   - `HISTORICAL`: Older than 10 days or annual government baseline (e.g., 2026 SK Crop Planning Guide, StatCan tables)
   - `ESTIMATED`: FX-converted or modelled estimate (e.g., DTN USD/ton converted to SK CAD/t)
   - `FORECAST`: Forward-looking meteorological or market outlook (e.g., ECCC 7-day forecast, AAFC outlook)
   - `UNVERIFIED`: User-submitted quote or unmoderated input
6. **Unavailable Data Fallback:** `"Data temporarily unavailable. Last verified observation: [date]."` — values are NEVER fabricated.

---

## 3. Reconciled Fertilizer Benchmark Discrepancy (`DATA-01`)

| Benchmark | Dec 9, 2026 DTN (Edition 1 — Archived) | Dec 16, 2026 DTN (Edition 0 — Current) | Discrepancy Found in Codebase | Resolution |
|---|---|---|---|---|
| **Urea (46-0-0)** | `~$1,038 CAD/t` (Dec 11 FX) | **`~$1,013 CAD/t`** (`$637 USD/ton`, Dec 18 FX `1.4426`) | `editions.json` `cropBudgets.ureaCadTonne` still `1038`; `inputs` table had `1013` with stale `asOf: Dec 9` | Standardize Edition 0 (`cropBudgets`, `inputBaselines`, prose, `index.html`) to Dec 16 DTN **`$1,013 CAD/t`** (`asOf: Dec 16, 2026 · Dec 18 FX`); leave Edition 1 (`1038`) immutable as historical record. |
| **MAP (11-52-0)** | `~$1,589 CAD/t` (Dec 11 FX) | **`~$1,598 CAD/t`** (`$1,005 USD/ton`, Dec 18 FX `1.4426`) | `editions.json` `cropBudgets.mapCadTonne` still `1589`; `index.html:475` mixed `$1,013` + `$1,589` | Standardize Edition 0 to Dec 16 DTN **`$1,598 CAD/t`** (`asOf: Dec 16, 2026 · Dec 18 FX`); leave Edition 1 (`1589`) immutable. |
| **Potash (0-0-60)** | `~$800 CAD/t` | **`~$808 CAD/t`** (`$508 USD/ton`, Dec 18 FX `1.4426`) | `functions/api/inputs.js:43` seeded `$785/t` with `quoteDate: 2026-12-16` | Update `inputs.js` & `lib/baler-ai.js` Dec 16 Potash seed to **`$808 CAD/t`** matching `editions.json:389`. |
