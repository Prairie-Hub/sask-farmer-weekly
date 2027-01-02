# BALER AI — Known Defects & Gaps Register (`Phase Zero`)

**Audit Date:** 2026-12-26  
Every defect below was reproduced directly from repository files, formulas, and runtime tests.

---

## CRITICAL Severity

### `SEC-01` — Unsigned Client-Supplied `X-Baler-User` Identity Header
- **Affected Functionality:** `/api/farms`, `/api/ai-chat`, `/api/admin`.
- **Evidence:** `functions/api/farms.js:21`, `functions/api/admin.js:25`, `functions/api/ai-chat.js` accept `request.headers.get('X-Baler-User')` without verifying a server-signed cryptographic session token. While mismatched header vs body email returns `403`, any caller supplying a victim's email in both header and query/body could impersonate that email if `ADMIN_API_KEY` or signed sessions are absent.
- **Recommended Correction:** Implement `functions/api/_session.js` issuing HMAC-SHA256 signed session tokens (`HttpOnly; Secure; SameSite=Lax` cookie + `X-Baler-Session` header) upon `/api/login`, `/api/subscribe`, and `/api/google-auth`; enforce token verification when a session secret/cookie is active and reject forged/expired tokens with `401`.
- **Dependencies:** `functions/api/login.js`, `functions/api/subscribe.js`, `functions/api/google-auth.js`, `functions/api/farms.js`, `functions/api/admin.js`, `scripts/deploy_cloudflare.py`.
- **Testing Requirement:** Unit tests verifying valid signed token succeeds, tampered signature returns `401`, expired token returns `401`, and cross-user access still returns `403`.

### `SEC-02` — Passwordless Gmail Login Bypass on `/api/login`
- **Affected Functionality:** Member sign-in (`functions/api/login.js`).
- **Evidence:** `functions/api/login.js:68-88` only checks a password when `record.passwordHash && record.passwordSalt` exist. For a user who registered via Google OAuth (`passwordHash: null`), sending `POST /api/login` with `{ "email": "victim@gmail.com", "authMethod": "gmail" }` returns `200 OK` and profile metadata without verifying a Google ID token!
- **Recommended Correction:** Reject passwordless/Google-only accounts on `POST /api/login` with `401` and require authentication via `POST /api/google-auth` (which cryptographically verifies Google's ID token).
- **Dependencies:** `functions/api/login.js`, `functions/api/google-auth.js`.
- **Testing Requirement:** Automated unit test confirming passwordless Google account cannot authenticate through `/api/login` (`401`).

---

## HIGH Severity

### `DATA-01` — Conflicting Fertilizer Benchmarks & Stale Observation Dates in Edition 0
- **Affected Functionality:** `#inputs`, `#summary`, `#economics`, `/api/inputs`, `/api/ai-chat`.
- **Evidence:**
  - `data/editions.json:337,363` shows Dec 16 DTN: **Urea `~$1,013 CAD/t`**, **MAP `~$1,598 CAD/t`**, **Potash `~$808 CAD/t`**, yet `asOf` on lines `343,356,369,382,395,408` still reads `"Dec 9, 2026 (Dec 11 FX)"`.
  - `data/editions.json:461-462` (`cropBudgets`) still carries Dec 9 values: `ureaCadTonne: 1038`, `mapCadTonne: 1589`.
  - `data/editions.json:1186,1713,1722` (Edition 0 checklist/inputs cards) still reference `$1,038` / `$1,589`.
  - `index.html:475` mixes both dates in one string (`Urea ~$1,013 CAD/t · MAP ~$1,589`), and `index.html:2170` shows `$1,038` for Urea barter right beneath `$1,013` on line `1978`.
  - `functions/api/inputs.js:43` seeds Dec 16 Potash as `$785/t` instead of `$808/t`.
- **Recommended Correction:** Reconcile Edition 0 (`data/editions.json` index `0` ONLY — never altering archived index `1+`) so all Dec 16 DTN references use unified figures (`Urea $1,013/t`, `MAP $1,598/t`, `Potash $808/t`, `asOf: Dec 16, 2026 (Dec 18 FX)`), re-sync `index.html` via `scripts/sync_static_html.py`, and align `functions/api/inputs.js` & `lib/baler-ai.js` to a centralized benchmark provenance object.
- **Testing Requirement:** `audit_consistency.py`, `verify_markets.py`, and regression check confirming zero conflicting Dec 16 fertilizer benchmarks in Edition 0.

### `ECON-01` — Crop Break-Even Lacks Full Economic vs Cash Operating Separation & Cost Omissions
- **Affected Functionality:** `lib/economics.js:47-140`, `#economics`.
- **Evidence:** Combines variable and fixed expenses into a single `operatingMarginPerAc`; omits dedicated inputs for `repairs`, `customApplication`, `ownedLandOppCost`, `unpaidLabour`, `interest`, `dryingStorage`, `transportation`, `marketing`, and `roic`; does not distinguish **Cash Operating Margin**, **Accounting Profit**, and **Full Economic Margin**.
- **Recommended Correction:** Build modular `src/economics/crop-profitability/index.js` implementing full cost taxonomy, cash vs accounting vs full economic profit/break-even, owned vs rented land treatment, zero double-counting guard, and exact regression test reproducing the published `640 ac` Canola example (`$675.78/ac`, `$13.21/bu`, `$120.78/ac`, `$77,299.20`).

### `ECON-02` — Fertilizer Calculator Lacks Metric/Elemental `P`/`K` Analysis, Delivery Costs & Marginal ROI Model
- **Affected Functionality:** `lib/economics.js:146-226`, `#economics`.
- **Evidence:** Missing `$/kg` nutrient math, `P2O5 -> elemental P (×0.4364)` and `K2O -> elemental K (×0.8301)` conversions, `NH3`/`ESN`/`MESZ`/`Elemental S` in core catalog, transport/handling/blending/application costs, equal-nutrient-target comparison, blend percentage sum consistency checks, and a separate **Fertilizer ROI Marginal Response Model** with break-even yield response.
- **Recommended Correction:** Build `src/economics/fertilizer/index.js` covering full nutrient-cost intelligence, stoichiometric conversions, equal-target comparisons, agronomic caveats, and user-defined hypothetical ROI scenarios (never fabricating response curves).

### `ECON-03` — Crop Rotation Limited to Single-Year Snapshot
- **Affected Functionality:** `lib/economics.js:231-301`, `#economics`.
- **Evidence:** No 5-year or 10-year sequence horizon, no discount rate / NPV calculation, no cumulative profitability or alternative sequence comparison, and no configurable agronomic constraint flags.
- **Recommended Correction:** Build `src/economics/crop-rotation/index.js` supporting 5-yr & 10-yr multi-year rotation projections, discounted NPV, cumulative & annualized averages, price/yield sensitivity, and sequence comparison.

### `ECON-04` — Machinery Own-vs-Rent Lacks Financing/Principal Separation, PV, Fuel/Labour & Downtime
- **Affected Functionality:** `lib/economics.js:306-377`, `#economics`.
- **Evidence:** Omits down payment, loan amortization vs economic capital recovery (risk of double-counting depreciation + principal), fuel/labour separation, downtime cost, present value of ownership, cost per acre AND per hour, and 4-driver sensitivity.
- **Recommended Correction:** Build `src/economics/machinery/index.js` separating cash loan principal from economic depreciation + opportunity cost of capital, adding PV of ownership, downtime, and 4-way sensitivity.

### `ECON-05` — Farm Cash Flow Is Quarterly-Only Without Monthly LOC Financing or Scenarios
- **Affected Functionality:** `lib/economics.js:382-489`, `#economics`.
- **Evidence:** Only models 4 quarters (`Q1–Q4`), omits monthly timing (Jan–Dec), livestock receipts, government payments, payroll, operating line of credit (LOC) utilization & monthly interest cost, tax obligations, shortfall months, and Base/Optimistic/Adverse scenarios.
- **Recommended Correction:** Build `src/economics/cashflow/index.js` implementing full 12-month cash-flow forecasting with LOC tracking, peak financing requirement, shortfall detection, scenario comparison, and CSV/PDF export (retaining quarterly rollup for backward compatibility).

### `ECON-06` — Missing Farm Financial Risk & Stress Simulator
- **Affected Functionality:** `#economics`, `/api/ai-chat`.
- **Evidence:** No dedicated scenario engine exists to shock grain prices, yields, fertilizer, fuel, interest rates, land rent, crop protection, and machinery simultaneously across Base / Optimistic / Adverse / User-Defined cases with Tornado sensitivity ranking.
- **Recommended Correction:** Build `src/economics/sensitivity/index.js` with 8-driver shock engine, Tornado impact ranking, working-capital impact, and explicit illustrative-scenario disclosure.

---

## MEDIUM Severity

### `DATA-02` — Missing Centralized Data Freshness Classification
- **Affected Functionality:** `#summary`, `#markets`, `#inputs`, `#weather`, `#grants`, `#crop-intelligence`.
- **Evidence:** Dates appear as free-text strings (`asOf`) without uniform `CURRENT` / `RECENT` / `HISTORICAL` / `ESTIMATED` / `FORECAST` / `UNVERIFIED` badges or explicit stale-data flagging.
- **Recommended Correction:** Add centralized freshness classifier in `lib/market-adapters.js` and render standardized badges + honest unavailable message (`"Data temporarily unavailable. Last verified observation: [date]."`).

### `AI-01` — `/api/ai-chat` Not Directly Executing Full Deterministic Engine
- **Affected Functionality:** `functions/api/ai-chat.js`.
- **Evidence:** AI chat calculates simplified inline canola break-even & N-ROI, but does not invoke deterministic multi-factor shock scenarios (e.g., *"+12% fertilizer and -$1/bu canola"*), machinery own-vs-rent, delayed-delivery cash flow, or interest-rate sensitivity.
- **Recommended Correction:** Bundle `src/economics/` into `_worker.js` via `scripts/deploy_cloudflare.py` and wire `functions/api/ai-chat.js` Layer 2 tool dispatcher to execute deterministic engine functions with explicit assumption disclosures and dated citations.

### `EXPORT-01` — Missing Comprehensive Printable PDF / CSV Economics Report
- **Affected Functionality:** `#economics`.
- **Evidence:** Only quarterly cash-flow CSV export exists; users cannot export a complete farm economics summary (assumptions, break-even, fertilizer, machinery, monthly cash flow, sensitivity, observation dates, modelled-estimate disclosure).
- **Recommended Correction:** Add structured CSV + clean printable PDF report generator in `#economics` clearly labelled as modelled farm estimates (not an official government or bank publication).

### `SEC-03` — Missing User-Controlled Data Export / Full Deletion API & CSP Header
- **Affected Functionality:** `functions/api/farms.js`, `_headers`.
- **Evidence:** Users can delete individual farm IDs, but lack a one-click "Export My Farm Data (JSON)" and "Delete All My Cloud Data" workflow supporting PIPEDA access/erasure expectations; `_headers` lacks a `Content-Security-Policy` header.
- **Recommended Correction:** Add `action: 'export_all'` and `action: 'delete_all_user_data'` in `/api/farms` + UI buttons in `#farm-profiles`, and add a safe non-breaking CSP header in `_headers`.

---

## LOW Severity

### `DOC-01` — Missing Standardized Phase Zero & Final Directive Documentation Suite
- **Recommended Correction:** Produce all 7 Phase Zero audit docs and all 8 Final Deliverable docs in `/docs/`.

### `BUNDLER-01` — `scripts/deploy_cloudflare.py` Asset & Worker Bundling Scope
- **Evidence:** `scripts/deploy_cloudflare.py:37-48` does not include `"src"` in `ALLOW_DIRS` and `_build_worker_js()` does not embed shared deterministic `src/economics/` utilities.
- **Recommended Correction:** Include `"src"` in `ALLOW_DIRS` and inject the deterministic economics engine into `_worker.js` cleanly with `node --check` validation.

## 2027-01-02 — Resolved & Open Compliance Items (`1ed9c84` / `ad5a341`)
- **Resolved:** All P0 #1–#2, P1 #4–#17, P2 #1–#14, P3 #1–#7 technical defects resolved (0 FAIL in 4-agent re-audit). Includes `/api/subscribe` auth bypass fix, CASL regressions, `Copper.company` 2,828-char Crown rate dump, Carryover `Canola` → `Non-Clearfield canola` bug, `equipment_npv.js` `half_year` default, Stripe partial-refund/dispute/customer-deleted bugs, OCR `0-6"` depth regex + `proposedProfileUpdate` warning key, quote modal attestation enforcement, vet regex parity, CSP `connect-src` parity, ABP-linked LPI provenance downgrade, NASA GIBS satellite maps + RM cursor hover, Weather Radar readability, and decluttered `(i)` OCR privacy notice.
- **Open (Owner Decision / Config):**
  1. **P0 #3 (`data/guide_images.json`, `assets/guide-images/*`):** Intentionally untouched pending owner decision (Option A: written permission; Option B: text citations + outbound links; Option C: open-licensed AAFC/USDA-ARS photos).
  2. **`BALERTWINE_MAILING_ADDRESS` & `/terms/` legal mailing address:** Physical/PO Box address required before live non-draft commercial email blasts.
  3. **Minor non-blocking notes:** `#mkt-sms-alert-form` combines email+SMS in one checkbox; immutable archive `data/editions.json` index `2` retains historical sourceTier wording; configure SMTP credentials for RFC 8058 headers on `send_weekly_emails.py`.

### 2027-01-02 — P0 #3 RESOLVED (Option C: Open-Licensed / Public Domain Replacement Photos)
- Deleted all 9 copyrighted *Canola Disease Field Guide* `.jpg` plates from `assets/guide-images/` (`blackleg_id.jpg`, `blackleg_severity_scale.jpg`, `canola_minor_diseases.jpg`, `clubroot_canola.jpg`, `verticillium_id.jpg`, plus overwritten `sclerotinia_stem_rot.jpg`, `blackleg_canola.jpg`, `verticillium_stripe.jpg`, `clubroot_field_patches.jpg`).
- Replaced with 9 verified **Public Domain / CC BY / CC BY-SA** Wikimedia Commons / Colorado State University / Bugwood.org / DLR photos in `data/guide_images.json` (with `author`, `license`, `licenseUrl`, `sourceUrl`, `referenceUrl`), surfaced directly in AI chat cards & lightbox (`functions/api/ai-chat.js`, `lib/baler-ai.js`).
- **All 3 P0 items (#1, #2, #3) are now RESOLVED (0 FAIL across P0–P3).**
