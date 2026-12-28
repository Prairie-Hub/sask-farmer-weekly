# BALER AI — Mandatory Automation & Retention Contract (`https://balertwine.ca/`)

> **CRITICAL FOR ALL SCHEDULED AUTOMATIONS (Every-2-Day Market Close & Weekly Sunday Auto-Update):**
> This repository is **BALER AI** (*"Your farm. Your numbers. Smarter decisions."*), upgraded from Baler Twine — Saskatchewan Farm Weekly.
> **NEVER revert, remove, overwrite, or downgrade any BALER AI component, API, AI binding, 5+ yr StatCan DB, profile-linked Economics, layout polish, or 4-hour HD radar upgrade**, even if an older scheduled trigger prompt mentions pre-AI wording.

## Mandatory Retention Checklist (Enforced by `scripts/qa_layout.py` & `tests/test_baler_ai.py`)

1. **BALER AI SaaS Workspace Shell, Slide-Over Navigation, Build My Farm Profile Studio & All 18 Views (11 Legacy + 7 BALER AI):**
   - Collapsible slide-over left navigation drawer (`#bai-sidebar`, **closed by default** on desktop & mobile — slides open via `#bai-sidebar-mobile-btn` and closes via `#bai-sidebar-close-btn`, backdrop, link click, or `Escape`) + white top utility bar (`Search ⌘K`, Farm selector, Edition selector, Notification Centre, Export, `+ Ask Baler AI`, User profile) + **single consolidated sticky filter bar** (`#sticky-filter-bar` housing Soil Zone, Operation, `Show All SK`, and `Change Farm Map`; redundant `#farm-compact-bar` stays hidden).
   - Main-page **"Build My Farm Profile" Spotlight Card (`#bai-farm-builder-spotlight`)** at the top of `#summary`, deduplicated Overview KPIs (`#bai-dash-kpis` synced to Active Farm Plan + StatCan 5-Yr Mean/SD & +2m Precision Forecast + Break-Even — never repeating the top wire ribbon), and the **4-Step Visual Farm Profile Studio (`#bai-farm-wizard-modal`)** MUST stay intact and functional, including:
     - **Step 2 & Step 3 Per-Plot Field, Fertilizer Application Rate & Soil-Test Studio (`plots[]`):** Multiple plots with custom acres (e.g., Plot 1 Canola 50 ac, Plot 2 Wheat 10 ac), per-plot **Soil Residual Nitrate (0-24")**, **Field Moisture**, **Application Method**, and a **3-Mode Accurate Fertilizer Mix Builder** (`Exact lb/ac` per product with auto `%` share, `Blend %` of total rate, and `Old-School` actual `N-P-K-S` lb/ac) across 10 Saskatchewan fertilizers (Urea, MAP/Phosphorus, DAP, AMS, Potash, NH3, UAN, ESN, Elemental S, MESZ) with live N-P-K-S, `$/ac`, total plot spend, and an **All-Plots Fertilizer & Nitrogen Comparison Rollup** (`#bai-wiz-n-meter`) synced to Baler AI and `#economics`.
     - **AI Chat Consent-Gated Profile Updates:** Baler AI can parse plot acres, exact `lb/ac` product rates, `%` blends, and old-school `N-P-K-S` shared in chat (`extractProfileUpdateProposal` / `proposedProfileUpdate`) and display a **Consent Confirmation Card (`.bai-consent-card`)** that updates the user's farm profile ONLY after they explicitly click **"Yes, Update My Farm Profile"**.
   - **Direct Farm Profile ↔ Farm Economics Live Linkage (`#economics`):**
     - `buildFarmEconomicPortfolio` and `syncFarmToEconomics` MUST derive all 6 top KPIs, the `Revenue & Expenses` bar chart, `Primary Crop Focus` dropdown, Expense Breakdown donut, Tool C Rotation, and Tool E Cash Flow directly from the active Farm Profile (`farm.plots[]`, `farm.crops[]`, and exact `farm.totalAcres` reconciliation — never hardcoded 3,200/3,600 acre defaults).
     - Keep clickable `.bai-bar-group[data-focus-crop]` bars, `Selected Crop` | `Whole Farm` KPI Scope toggle (`[data-eco-scope]`), complete 100% per-acre Expense Donut (all non-zero items including Paid Labour & Cash Land Rental), Tool A `#bai-eco-profile-sync-bar` displaying the 6 profile-owned fields read-only (`Acres`, `Target Yield`, `Target Price`, `Profile Fert Blend`, `Cash Land Rent`, `Other Expenses` kept as `type="hidden"` synced inputs) so the Tool A questionnaire ONLY asks for the 11 non-profile operating & ownership costs, and the collapsible **SK Operator Hourly Wage Estimator (`#bai-wage-helper`)** (`$/hr × hr/ac → $/ac`, SK Ag 2026–27 Guide `$28/hr` default).
   - **Inputs Accuracy & Official Canadian Benchmark Retention (`#inputs`):**
     - Keep the **Official Statistics Canada Saskatchewan FIPI (`18-10-0258-01`) panel (`#bai-fipi-panel`)**, strict **marked/dyed farm diesel vs. clear retail pump diesel** separation, explicit **USD & CAD `$/lb N`** labels across fertilizer displays, and single-source price sync across `data/editions.json` index `0`, `functions/api/inputs.js`, `src/economics/fertilizer/index.js`, `lib/market-adapters.js`, `functions/api/ai-chat.js`, and `lib/baler-ai.js` (keeping `verified_supplier` empty until real verified dealer quotes exist).
   - **Site-Wide Layout Polish, Contrast & Anti-Repetition:**
     - **Single-Location High-Contrast Footer Disclaimer (`#bai-global-legal-disclaimer`):** Keep ONE prominent, high-contrast parchment disclaimer card (dark charcoal text + forest-green left border — NEVER white-on-cream) in the global site footer explicitly stating **"AI can make mistakes"**, referring farmers to a **licensed Professional Agrologist (P.Ag.) / agronomist**, requiring independent verification of all figures/official sources/PMRA labels, and disclaiming warranties & legal liability. Do NOT duplicate it across panels or chat messages.
     - Keep balanced 8-card Grants grid (`VERIFIED_GRANTS` including `SWEAP / OFCAF`) + 2×2 Policy Reality Checks + 2×2 `60-Second Calls`, full-width `.desk-stack` tables on `#markets`/`#inputs`/`#grants`, mobile-first Ask Baler AI chat pane (`.bai-ai-main-card { order: -1 }`), clean non-overflowing `#summary` PDQ badge, and zero duplicate cattle benchmark cards.
     - **Subscription Tiers Turned Off (`SUBSCRIPTION_TIERS_ENABLED = false`):** Do NOT display Free, Pro (Paid), or Business account tier cards, upgrade buttons, or a sidebar `#plans` link until the user explicitly requests turning billing on (`functions/api/subscriptions.js` stays dormant with `LIVE_PAYMENTS_ENABLED=false` and `PLANS_UI_ENABLED=false`).
   - All 7 BALER AI views MUST stay intact and functional: `#ask-ai`, `#economics`, `#crop-intelligence`, `#weekly-intelligence`, `#farm-profiles`, `#plans` (Open Access notice), `#admin`.
   - All 11 legacy views + 53 static fallback containers (`scripts/sync_static_html.py`) + 11 unique weekly 16:9 banners MUST stay intact.
   - Compact half-page **4-Hour FutureCast HD Radar** split (`#weather .aw-radar-split`: `#sk-radar-panel` `-1h → LIVE → +4h` ECCC GeoMet HD + `#weather-indices-panel` side-by-side) MUST stay intact.
2. **Baler AI 70B LLM + Full Historical Price & Weather Access:**
   - Keep `[ai]\nbinding = "AI"` and `SUBSCRIBERS_KV` in `wrangler.toml`.
   - Keep all Cloudflare Pages Functions in `functions/api/`: `ai-chat.js` (Llama 3.3 70B Workers AI + Gemini/OpenAI drop-in, multi-turn memory, full current+historical `editions.json` + `data/history/markets_history.json` + `data/history/weather_history.json` + `data/rag_index.json` + marginal N-ROI math + `plots[]`/`soilTest` personalization + consent-gated `proposedProfileUpdate` parser + PMRA/injection guards), `agro-climate.js` (live Saskatchewan Agro-Climate API: ERA5-Land + ECCC GEM, 100% SK coverage, 10-yr High/Low/Avg indicators, backed by `migrations/002_customer_agro_climate.sql`), `farms.js` (with `plots[]`, `soilTest`, `ownedPct`, `crops[].targetPrice`, `?export=1` & `delete_all_user_data`), `inputs.js`, `directory.js`, `pests.js`, `subscriptions.js` (`LIVE_PAYMENTS_ENABLED=false`, `PLANS_UI_ENABLED=false`), `admin.js`, `_session.js` (HMAC-SHA256 signed sessions).
   - Keep V4.0 UI/UX protections intact: **Night Cab Dark Mode (`data-theme="dark"`) as the default website theme** across all 18 views (with Daylight toggle via `#bt-cab-theme-btn` + zero-FOUC `<head>` script), **Markets price graph defaulting to `1Y` (`activeMarketRange: '1y'`)**, interactive **Notification Centre**, and compact clickable superscript **Vancouver citations** with click-to-reveal popover in Ask Baler AI.
   - **Consumer-Only Site vs. Private Signed-Session Admin Console:** Keep public views strictly farmer-facing (no backend jargon, disabled-tier chatter, traffic/reading counts, or static `#admin` sidebar link). Keep `functions/api/admin.js` strictly requiring a cryptographically verified `BalerSession` HMAC token (`baler_session` cookie / `X-Baler-Session`, zero `X-Baler-User` fallback) and keep `functions/api/logout.js` clearing the `HttpOnly` cookie on sign-out.
   - Keep `src/economics/` (modular deterministic engines: `validation`, `crop-profitability`, `fertilizer`, `crop-rotation`, `machinery`, `cashflow`, `sensitivity`), `scripts/bundle_economics.py`, `scripts/fetch_statcan_history.py` + `data/history/statcan_5yr_prices.json` (official Statistics Canada Table `32-10-0077-01` 5+ yr SK price database & 2-month cross-validated precision `±1 SD`/`±2 SD` forecast fan in `#markets` and RAG), `scripts/fetch_inputs_benchmarks.py` + `data/history/statcan_fipi_sk.json` (official Statistics Canada Table `18-10-0258-01` SK FIPI, reading real `Price index` column), `scripts/inputs_normalizer.py` + `data/inputs_agent/` (`quotes_master.csv`, `balertwine_inputs_tab.csv`, `QA_AUDIT_REPORT.md`, `data/history/balertwine_inputs_tab.json` — deterministic Python port of Master Spec v2.0), `scripts/send_weekly_emails.py` (dual-email HTML builder & 2× antialiased Pillow chart generator writing `assets/email/*.png`), `data/sk_crop_protection_pests.json`, `data/sk_input_benchmarks.json`, `lib/economics.js`, `lib/market-adapters.js` (centralized freshness badges), and `lib/baler-ai.js`.
3. **Mandatory Sync, Cache-Bust, Test & Deploy Commands for Every Automation Run:**
   - Always start with `git pull --ff-only origin main`.
   - Never edit archived editions (`data/editions.json` index `1+`); only update or prepend index `0`.
   - Keep SHA-256 content-hash asset cache-busting intact in `scripts/publish_edition.py` (`--sync-seo`) so browsers always fetch updated CSS/JS after deploy.
   - Any optional **Stage 0 SK flyer checks** (Co-op Agro, UFA, AgraCity, Flaman, etc.) are strictly **best-effort with preserve-on-failure**: never block scheduled deploys on flipbook/bot-gated flyers, never auto-promote flyer/user rows to `verified_supplier`, discard expired flyers (`valid_to < current_date`), and flag any `>15%` single-run input swings in the summary email to `ruwindafdo@gmail.com`.
   - After any data or economics update, run:
     ```bash
     python3 scripts/fetch_inputs_benchmarks.py
     python3 scripts/inputs_normalizer.py
     python3 scripts/bundle_economics.py
     python3 scripts/publish_edition.py --sync-seo
     python3 scripts/sync_static_html.py
     python3 scripts/db_store.py --ingest --with-live-boc --export-history
     python3 scripts/db_migrations.py
     python3 scripts/build_rag_index.py
     python3 scripts/send_weekly_emails.py --build-charts
     python3 check_alignment.py
     python3 audit_consistency.py
     node tests/test_economics.mjs
     python3 tests/test_baler_ai.py
     python3 scripts/qa_layout.py --screenshots-dir /tmp/bt_qa
     ```
   - Deploy ONLY after all tests & 18-page QA pass using:
     ```bash
     python3 scripts/deploy_cloudflare.py
     ```
     (`deploy_cloudflare.py` compiles `_worker.js` with all APIs including `/api/admin` and `/api/logout`, deploys `assets/email/*.png` + `lib/` + `modern-prairie.css` + `modern-prairie.js` + `data/rag_index.json` + `data/sk_crop_protection_pests.json` + `data/sk_input_benchmarks.json` + `data/history/`, and runs automatic rolling Google Drive backup.)
   - **Mandatory Dual-Email Contract (`scripts/send_weekly_emails.py`):**
     - **Weekly Sunday Auto-Update:** Run `python3 scripts/send_weekly_emails.py --send-all --deploy-id <id> --qa-summary "<summary>"` so customers receive **ONLY** the business-formatted, chart-illustrated **Customer Weekly Brief** (BCC, strictly farm-only content — zero internal/admin/traffic/billing info), while site admins (`ruwindafdo@gmail.com`) receive **BOTH** the Customer Weekly Brief AND the separate **Admin Technical & Performance Report**.
     - **Every-2-Day Market Close Automation:** Run `python3 scripts/send_weekly_emails.py --send-admin --deploy-id <id> --qa-summary "<summary>"` (sends **ONLY** the Admin Technical & Performance Report to `ruwindafdo@gmail.com`; never emails customers mid-week).
   - **Mandatory Versioned Backup for Every Major ("Hard") Website Update:** After every major UI, feature, or structural website update, ALWAYS run:
     ```bash
     python3 scripts/backup_site.py --version-bump
     ```
     This inspects existing version folders (`V2.0`, `V3.0`, `V4.0`, …) inside `G:\My Drive\My Stuff\Projects\Bailertwine\Website backup` (Drive Folder ID `13QKKnFAe4RjUfPeVGxxA3mZC9_YHcsjN`), automatically creates the next sequential `V{N}.0` folder, and uploads a complete immutable snapshot (`01_Latest_Live_Snapshot/`, `02_Daily_Archives/`, `03_Disaster_Recovery/`). Rolling backups from `deploy_cloudflare.py` write cleanly inside `Website backup/Live_Rolling/` (`14aQ1OkHNJlFNa_a_Rna3ACzFz5Kg8MJ-`).
   - Keep `google0f2696c92750283a.html` and `wrangler.toml` untouched, never commit `.wrangler/`, and keep chat updates minimal (send the summary via email to `ruwindafdo@gmail.com`).

4. **Mandatory Continuity, Clean 4-Folder Google Drive Layout & Single-Source-of-Truth Git Contract:**
   - **GitHub `main` is the Single Source of Truth:** Every session and scheduled automation MUST start with `git pull --ff-only origin main` and push all published changes (`git push origin main`) to `Prairie-Hub/sask-farmer-weekly` so automators never overwrite manual work or fall out of sync with live `https://balertwine.ca/`. If an automation session lacks GitHub push permissions (HTTP 403), it must clearly flag the stranded commit in its summary email and Google Drive backup manifest so a project-connected session can sync it immediately.
   - **Clean 4-Folder Google Drive Root (`Bailertwine/`, `1Y_H-5xCtPhIcKvTijm84wh3Qv5zQMxUY`) — Keep Root Tidy (Zero Loose Files):**
     - `Agent updates/` (`119ax0K7cnKFh28cUqlkrEQlA1lnEQjLa`): `AGENT_WORK_LOG.md` (`1cK00d7mDP_ekADqHaozQMb503P4Mp7Gn`), `AGENTS.md` (`19AW9DRfbJcSwmpgCi0lZa9AhmZIFU80V`), and `Admin monthly report/` (`1ma_LxnaQMskdovb_YCR4HacHxKMvCTiK`).
     - `Website backup/` (`13QKKnFAe4RjUfPeVGxxA3mZC9_YHcsjN`): `Live_Rolling/` (`14aQ1OkHNJlFNa_a_Rna3ACzFz5Kg8MJ-` housing `01_Latest_Live_Snapshot`, `02_Daily_Archives`, `03_Disaster_Recovery`) and immutable `V2.0/`, `V3.0/`, `V4.0/`, ….
     - `Updates and Planning/` (`1q67030Qls6bVRX65HF0UP2aKLRDTcbH2`): Master specification PDFs.
     - `Customer details/` (`19tWT9Jk1qZ1npV5jWiGn3YT6Bt_HSxvT`): Contacts workbook & reference media.
   - **Mandatory `AGENT_WORK_LOG.md` Update on Google Drive:** After EVERY session, deploy, weekly edition publish, or milestone, update `AGENT_WORK_LOG.md` (`1cK00d7mDP_ekADqHaozQMb503P4Mp7Gn`, located inside `Agent updates/`) in-place:
     1. `gdrive readonly download 1cK00d7mDP_ekADqHaozQMb503P4Mp7Gn --out /tmp/AGENT_WORK_LOG.md`
     2. Update **Section 1 (Instant Session Handoff table)** if a deployment, edition, or backup changed, and append a dated entry to **Section 7 (Ongoing Session Logs)**.
     3. `gdrive mutate update 1cK00d7mDP_ekADqHaozQMb503P4Mp7Gn /tmp/AGENT_WORK_LOG.md` (always update in-place — never `mutate upload`, which creates a duplicate).
   - **Strict Secrets Hygiene:** NEVER write plaintext API keys, Cloudflare tokens, OAuth secrets, or passwords to `AGENT_WORK_LOG.md`, Google Drive, PDFs, or this public GitHub repository.

5. **Month-End & Year-End Executive Admin Report Contract (`ANTIGRAVITY_ADMIN_REPORT_SPEC.pdf` v1.1):**
   - **Monthly Trigger:** Final calendar day of every month at **23:00 CST (America/Regina)** → `python3 scripts/build_admin_report.py --period YYYY-MM --upload-drive`.
   - **Annual Trigger:** Every **December 31 at 23:30 CST (America/Regina)** → `python3 scripts/build_admin_report.py --annual YYYY --upload-drive`.
   - **Strict Confidentiality:** `Admin monthly report/` and `temp/` MUST stay in `.gitignore`, excluded from `deploy_cloudflare.py`, and listed in `backup_site.EXCLUDE_TOP` so internal executive reports never deploy publicly to `https://balertwine.ca/`.
   - **Deterministic Math & No-Fabrication Rule:** All Years 0–5 Pro Forma Cash Flow, Project NPV, Equity NPV, IRR, MIRR, PI, ROA/ROE, Payback, and 2-Way Sensitivity metrics execute deterministically in `scripts/admin_report/financial_model.py`. Unavailable external feeds (e.g., Cloudflare `Zone:Analytics:Read` or `Admin monthly report/inputs/gsc_export.json`) MUST be labeled `Data Feed Pending — Verify Credentials` — never fabricated. Compiled PDFs must pass the **≥ 50 pages**, 0 broken images, and 0 `NaN`/placeholder gate before uploading to Drive `Agent updates/Admin monthly report/` (`1ma_LxnaQMskdovb_YCR4HacHxKMvCTiK`).

