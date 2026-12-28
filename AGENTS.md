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
     - Keep clickable `.bai-bar-group[data-focus-crop]` bars, `Selected Crop` | `Whole Farm` KPI Scope toggle (`[data-eco-scope]`), complete 100% per-acre Expense Donut (all non-zero items including Paid Labour & Cash Land Rental), and Tool A `#bai-eco-profile-sync-bar` displaying the 6 profile-owned fields read-only (`Acres`, `Target Yield`, `Target Price`, `Profile Fert Blend`, `Cash Land Rent`, `Other Expenses` kept as `type="hidden"` synced inputs) so the Tool A questionnaire ONLY asks for the 11 non-profile operating & ownership costs.
   - **Site-Wide Layout Polish, Contrast & Anti-Repetition:**
     - **Single-Location High-Contrast Footer Disclaimer (`#bai-global-legal-disclaimer`):** Keep ONE prominent, high-contrast parchment disclaimer card (dark charcoal text + forest-green left border — NEVER white-on-cream) in the global site footer explicitly stating **"AI can make mistakes"**, referring farmers to a **licensed Professional Agrologist (P.Ag.) / agronomist**, requiring independent verification of all figures/official sources/PMRA labels, and disclaiming warranties & legal liability. Do NOT duplicate it across panels or chat messages.
     - Keep balanced 8-card Grants grid (`VERIFIED_GRANTS` including `SWEAP / OFCAF`) + 2×2 Policy Reality Checks + 2×2 `60-Second Calls`, full-width `.desk-stack` tables on `#markets`/`#inputs`/`#grants`, mobile-first Ask Baler AI chat pane (`.bai-ai-main-card { order: -1 }`), clean non-overflowing `#summary` PDQ badge, and zero duplicate cattle benchmark cards.
     - **Subscription Tiers Turned Off (`SUBSCRIPTION_TIERS_ENABLED = false`):** Do NOT display Free, Pro (Paid), or Business account tier cards, upgrade buttons, or a sidebar `#plans` link until the user explicitly requests turning billing on (`functions/api/subscriptions.js` stays dormant with `LIVE_PAYMENTS_ENABLED=false` and `PLANS_UI_ENABLED=false`).
   - All 7 BALER AI views MUST stay intact and functional: `#ask-ai`, `#economics`, `#crop-intelligence`, `#weekly-intelligence`, `#farm-profiles`, `#plans` (Open Access notice), `#admin`.
   - All 11 legacy views + 53 static fallback containers (`scripts/sync_static_html.py`) + 11 unique weekly 16:9 banners MUST stay intact.
   - Compact half-page **4-Hour FutureCast HD Radar** split (`#weather .aw-radar-split`: `#sk-radar-panel` `-1h → LIVE → +4h` ECCC GeoMet HD + `#weather-indices-panel` side-by-side) MUST stay intact.
2. **Baler AI 70B LLM + Full Historical Price & Weather Access:**
   - Keep `[ai]\nbinding = "AI"` and `SUBSCRIBERS_KV` in `wrangler.toml`.
   - Keep all Cloudflare Pages Functions in `functions/api/`: `ai-chat.js` (Llama 3.3 70B Workers AI + Gemini/OpenAI drop-in, multi-turn memory, full current+historical `editions.json` + `data/history/markets_history.json` + `data/history/weather_history.json` + `data/rag_index.json` + marginal N-ROI math + `plots[]`/`soilTest` personalization + consent-gated `proposedProfileUpdate` parser + PMRA/injection guards), `farms.js` (with `plots[]`, `soilTest`, `ownedPct`, `crops[].targetPrice`, `?export=1` & `delete_all_user_data`), `inputs.js`, `directory.js`, `pests.js`, `subscriptions.js` (`LIVE_PAYMENTS_ENABLED=false`, `PLANS_UI_ENABLED=false`), `admin.js`, `_session.js` (HMAC-SHA256 signed sessions).
   - Keep `src/economics/` (modular deterministic engines: `validation`, `crop-profitability`, `fertilizer`, `crop-rotation`, `machinery`, `cashflow`, `sensitivity`), `scripts/bundle_economics.py`, `scripts/fetch_statcan_history.py` + `data/history/statcan_5yr_prices.json` (official Statistics Canada Table `32-10-0077-01` 5+ yr SK price database & 2-month cross-validated precision `±1 SD`/`±2 SD` forecast fan in `#markets` and RAG), `data/sk_crop_protection_pests.json`, `data/sk_input_benchmarks.json`, `lib/economics.js`, `lib/market-adapters.js` (centralized freshness badges), and `lib/baler-ai.js`.
3. **Mandatory Sync, Cache-Bust, Test & Deploy Commands for Every Automation Run:**
   - Always start with `git pull --ff-only origin main`.
   - Never edit archived editions (`data/editions.json` index `1+`); only update or prepend index `0`.
   - Keep SHA-256 content-hash asset cache-busting intact in `scripts/publish_edition.py` (`--sync-seo`) so browsers always fetch updated CSS/JS after deploy.
   - After any data or economics update, run:
     ```bash
     python3 scripts/bundle_economics.py
     python3 scripts/publish_edition.py --sync-seo
     python3 scripts/sync_static_html.py
     python3 scripts/db_store.py --ingest --with-live-boc --export-history
     python3 scripts/db_migrations.py
     python3 scripts/build_rag_index.py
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
     (`deploy_cloudflare.py` compiles `_worker.js` with all APIs, deploys `lib/` + `modern-prairie.css` + `modern-prairie.js` + `data/rag_index.json` + `data/sk_crop_protection_pests.json` + `data/sk_input_benchmarks.json` + `data/history/`, and runs automatic rolling Google Drive backup.)
   - **Mandatory Versioned Backup for Every Major ("Hard") Website Update:** After every major UI, feature, or structural website update, ALWAYS run:
     ```bash
     python3 scripts/backup_site.py --version-bump
     ```
     This inspects existing version folders (`V2.0`, `V3.0`, `V4.0`, …) inside `G:\My Drive\My Stuff\Projects\Bailertwine\Website backup` (Drive Folder ID `13QKKnFAe4RjUfPeVGxxA3mZC9_YHcsjN`), automatically creates the next sequential `V{N}.0` folder, and uploads a complete immutable snapshot (`01_Latest_Live_Snapshot/`, `02_Daily_Archives/`, `03_Disaster_Recovery/`).
   - Keep `google0f2696c92750283a.html` and `wrangler.toml` untouched, never commit `.wrangler/`, and keep chat updates minimal (send the summary via email to `ruwindafdo@gmail.com`).
