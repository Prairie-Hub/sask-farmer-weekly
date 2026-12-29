# Baler Twine Executive Admin Report Standard (`v1.2`)

**Live Platform:** `https://balertwine.ca/` (`Prairie-Hub/sask-farmer-weekly`, `main`)  
**Storage Vault (Confidential):** Google Drive `Bailertwine/Agent updates/Admin monthly report/` (`1ma_LxnaQMskdovb_YCR4HacHxKMvCTiK`)  
**Public Repo Protection:** `Admin monthly report/` and `temp/` MUST stay listed in `.gitignore`, excluded from `scripts/deploy_cloudflare.py`, and listed in `backup_site.EXCLUDE_TOP`.

## 1. Cadence & Triggers
- **Month-End Executive Audit:** Final calendar day of each month at **23:00 CST (America/Regina)**  
  ```bash
  python3 scripts/build_admin_report.py --period YYYY-MM --upload-drive
  ```
- **Year-End Annual Review:** Every **December 31 at 23:30 CST (America/Regina)**  
  ```bash
  python3 scripts/build_admin_report.py --annual YYYY --upload-drive
  ```

## 2. Length & Quality Gate (Uncapped Detailed Depth)
- **Minimum Page Floor:** `>= 50` verified rendered PDF pages (NO upper page cap — comprehensive reports exceeding 50–70+ pages are encouraged).
- **Zero Broken Assets:** `brokenImgs == 0`.
- **Zero Placeholder / Undefined Numeric Tokens:** Zero unrendered template markers and zero invalid numeric overflow tokens (`NaN`/`Infinity`) anywhere in prose or tables.
- **Zero Overflowing Tables:** `overflowTables == 0` under Chromium PDF print media layout.
- **Deterministic Financial Math:** Years 0–5 Pro Forma Cash Flow, Project NPV, Equity NPV, IRR, MIRR, PI, ROA/ROE, Payback, and 2-Way Sensitivity execute deterministically in `scripts/admin_report/financial_model.py`. Unavailable external feeds (e.g. Cloudflare `Zone:Analytics:Read` or `gsc_export.json`) MUST be labeled `Data Feed Pending — Verify Credentials` — never fabricated.

## 3. Mandatory `v1.2` Evidence Additions
1. **Farm Equipment Capital Budgeting Studio (`#economics` Tab D / `#equip-npv-studio`):**
   - High-DPI Playwright screenshots across Desktop (`1440×900`) Night Cab (`dark`), Mobile (`390×844`) Night Cab (`dark`), and Desktop Daylight (`light`, Accounting vs. Economic comparison view).
   - Live deterministic benchmark table for all 4 SK equipment presets (*High-Density Large Square Baler*, *SP High-Clearance Sprayer*, *Class 8/9 Combine*, *60-ft Air Drill & Cart*) pulled straight from `assets/js/equipment_npv.js`: Project NPV/IRR/MIRR/PI, Equity NPV/IRR, Break-Even Acres/Hours, CRA CCA Class (`8`/`10`/`16`) & Bill C-15 RII / Half-Year Tax Shield, and IFRS IAS 16 (Straight-Line / Declining Balance / Units-of-Production) vs. SK Ministry of Agriculture 2026–27 Guide Economic Capital Recovery cost.
   - Live Cloudflare KV usage counter **`calcs.equipment_npv`** (exact count or `0 — Newly Deployed`, zero fabrication).
2. **Unified SCIC / CGC Crop Unit System (`bu` | `t` | `lb`) & Data Harmonization Audit:**
   - High-DPI screenshot of `#markets` switched to Metric Tonnes (`desktop_markets_tonnes_dark.png`) confirming StatCan graph, 2-month forecast table below the graph, PDQ table, Canola Deferred Curve chips, ICE table, Grain Benchmarks table, and Carry Calculator all convert uniformly.
   - Official SCIC / CGC crop test-weight table verifying Canadian Imperial Oats (`34 lb/bu`, NOT US `32 lb/bu`).
   - Before/after harmonization audit confirming zero cross-page contradictions (`Canola`, `CWRS`, `CWAD Durum`, `Yellow Peas`, `Red Lentils`, `Barley`, `Flax`, `Dark Brown Rent`, `Equipment APR 6.45%`, and marked vs. SK Guide diesel references).
   - X-axis chart date collision check confirming zero overlapping date labels on `#bai-term-svg`.
3. **Baler AI Equipment Tooling & Consent Governance:**
   - Verification that `/api/ai-chat` bundles both `assets/js/crop_units.js` and `assets/js/equipment_npv.js`, runs deterministic equipment budgeting math, and requires explicit user consent via `.bai-consent-card` (`equipmentPatch`) before mutating Farm Profile or calculator variables.
