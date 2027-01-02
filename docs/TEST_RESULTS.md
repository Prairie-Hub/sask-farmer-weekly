# BALER AI — Automated Validation & QA Test Results

**Test Run Date:** 2026-12-26  
**Repository:** `/home/antigravity/Prairie-Hub/sask-farmer-weekly`

---

## 1. Economic Calculation & Provenance Test Suite (`node tests/test_economics.mjs`)
**Result:** **12 / 12 SUITES PASSED**
1. Legacy Crop Break-Even regression (`1,000 ac`, `$500/ac`, `$12.50/bu BE`, `+$100k` margin) — **PASS**
2. **Published Canola 640-ac Reference Check (Directive Page 11):** `42 bu/ac × $16.09/bu = $675.78/ac (~$676)`, `$555/ac` cost, Full BE `$13.21/bu`, Cash Var BE `$9.29/bu`, Net Margin `$120.78/ac (~$121)`, Whole-Farm `$77,299.20 (~$77,299)` + Full Economic layer (`ownedLandOppCost`, `unpaidLabour`, `roicPct`) — **PASS**
3. Fertilizer Economics (`$/kg`, `P2O5 -> elemental P × 0.4364`, `K2O -> elemental K × 0.8301`, `NH3`, delivery & application fees) — **PASS**
4. Equal-Nutrient-Target comparison & Custom Blend validation (rejecting `>100%` analysis & inconsistent `%` sum) — **PASS**
5. Separate Fertilizer ROI Marginal Response Model (break-even yield response & hypothetical 3×3 matrix) — **PASS**
6. Single-Year & Multi-Year Crop Rotation (5-year & 10-year NPV discounting, sequence comparison, opt-in pulse credit) — **PASS**
7. Machinery Ownership vs Custom Rental (down payment, separate cash debt service vs depreciation, PV, 4-driver sensitivity) — **PASS**
8. 12-Month Farm Cash Flow Forecast (LOC utilization & interest, 2-month grain delivery delay shock, Base/Optimistic/Adverse, 12-month CSV export) — **PASS**
9. **Farm Financial Risk & Stress Simulator (Directive Page 15 Example):** `+12%` fertilizer & `-$1.00/bu` canola = `-$57.84/ac` (`-$37,017.60` whole-farm), 4 cases, 8-driver Tornado ranking — **PASS**
10. Boundary, Zero/Negative, Currency (`USD/short ton -> CAD/t`), Unit (`lb <-> kg`) & Duplicate-Cost Guard tests — **PASS**
11. Centralized Freshness & Provenance Classifier (`CURRENT`/`RECENT`/`HISTORICAL`/`ESTIMATED`/`UNVERIFIED` + reconciled benchmarks `$1,013` / `$1,598` / `$808`) — **PASS**
12. Growing Degree Days (Base 5°C) — **PASS**

---

## 2. Backend API, Security, DB, RAG & Worker Compilation Suite (`python3 tests/test_baler_ai.py`)
**Result:** **20 / 20 TESTS PASSED**
- `TestDatabaseMigrations`: Schema & 29-table row count checks + idempotency — **PASS**
- `TestRagCorpusIntegrity`: 62 grounded chunks with URL, date, verification metadata & PMRA reference — **PASS**
- `TestWorkerCompilation`: `_worker.js` compiles cleanly via `node --check` with `src/economics/`, `_session.js`, `_middleware.js`, and all 11 API routes — **PASS**
- `TestAiChatApi`: Grounded canola query, unsupported topic no-fabrication refusal, prompt-injection block, PMRA chemical guard, `429` quota limit, `403` cross-user isolation, consent-gated `%` blend & exact `lb/ac` profile proposals — **PASS**
- `TestFarmsApi`: CRUD, per-plot `exact_lb`/`residualNLbAc`/`applicationMethod` persistence, `403` cross-user isolation — **PASS**
- `TestInputsApi`: 4-tier separation & anti-spoofing — **PASS**
- `TestDirectoryApi`: Pending moderation queue, business registration, reporting, `paymentsEnabled: false` — **PASS**
- `TestSubscriptionsApi`: Dormant plans & safe checkout block — **PASS**
- `TestAdminApi`: RBAC `403`/`401`, moderation actions, immutable `audit:admin_log` — **PASS**
- `TestDirectiveSecurityAndAiEngine`:
  - `test_ai_multi_factor_risk_shock_deterministic` (`-$57.84/ac`, `-$37,017.6` whole-farm via `/api/ai-chat`) — **PASS**
  - `test_login_blocks_passwordless_google_and_session_tamper_401` — **PASS**
  - `test_farms_privacy_export_and_full_erasure` — **PASS**

---

## 3. Data Consistency & End-to-End Desktop/Mobile Playwright QA (`audit_consistency.py` & `qa_layout.py`)
- `audit_consistency.py`: **AUDIT PASSED**
- `qa_layout.py` (Local + Live `https://balertwine.ca/`): Desktop `1280×900` + Mobile `390×844` + No-JS — **18/18 pages**, **11/11 banners**, **6/6 Economics tools (incl. Risk Simulator Tornado Chart)**, **4-Step Farm Studio (Step 2 & Step 3 Per-Plot Fert & Soil)**, **Single-Location Legal Disclaimer**, **Subscription Tiers OFF**, **0 overlaps**, **0 horizontal overflows**, **0 console/page errors**.

## 2027-01-02 — P0–P3 Compliance Remediation & Satellite Map Verification (`1ed9c84` / `ad5a341`)
- `python3 check_alignment.py`: **PASS**
- `python3 audit_consistency.py`: **AUDIT PASSED**
- `node --test tests/test_economics.mjs`: **27/27 PASS**
- `python3 tests/test_baler_ai.py`: **52/52 PASS** (including new `TestP0CaslCompliance` & `TestP1P3RemediationRegression`)
- `python3 scripts/send_weekly_emails.py --render-only --skip-charts`: **PASS**
- `python3 scripts/check_price_alerts.py --dry-run` & `check_agro_alerts.py --dry-run`: **PASS** (zero `"Reply STOP"`, intact compact opt-out URLs)
- `python3 scripts/qa_layout.py`: **19/19 pages PASS** (0 overlaps, 0 overflows, 0 console/page errors)
- Visual Playwright verification: `dash_check.png` (NASA GIBS Blue Marble + RM cursor pin) & `radar_check_v2.png` (non-overlapping legend/attribution + crisp city pills) **PASS**
- Live smoke tests on `https://balertwine.ca/`: **12/12 PASS**
- Google Drive rolling backup (`Live_Rolling`): **6.18 MB (300 files, 61 KV keys)** verified
