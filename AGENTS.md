# BALER AI — Mandatory Automation & Retention Contract (`https://balertwine.ca/`)

> **CRITICAL FOR ALL SCHEDULED AUTOMATIONS (Every-2-Day Market Close & Weekly Sunday Auto-Update):**
> This repository is **BALER AI** (*"Your farm. Your numbers. Smarter decisions."*), upgraded from Baler Twine — Saskatchewan Farm Weekly.
> **NEVER revert, remove, overwrite, or downgrade any BALER AI component, API, AI binding, or 4-hour HD radar upgrade**, even if an older scheduled trigger prompt mentions pre-AI wording.

## Mandatory Retention Checklist (Enforced by `scripts/qa_layout.py` & `tests/test_baler_ai.py`)

1. **BALER AI SaaS Workspace Shell, Build My Farm Profile Studio & All 18 Views (11 Legacy + 7 BALER AI):**
   - Collapsible slide-over left navigation drawer (`#bai-sidebar`, closed by default on desktop & mobile — slides open via `#bai-sidebar-mobile-btn` and closes via `#bai-sidebar-close-btn`, backdrop, link click, or `Escape`) + white top utility bar (`Search ⌘K`, Farm selector, Edition selector, Notification Centre, Export, `+ Ask Baler AI`, User profile).
   - Main-page **"Build My Farm Profile" Spotlight Card (`#bai-farm-builder-spotlight`)** at the top of `#summary` + the **4-Step Visual Farm Profile Studio (`#bai-farm-wizard-modal`)** MUST stay intact and functional, including:
     - **Step 2 & Step 3 Per-Plot Field, Fertilizer Application Rate & Soil-Test Studio (`plots[]`):** Multiple plots with custom acres (e.g., Plot 1 Canola 50 ac, Plot 2 Wheat 10 ac), per-plot **Soil Residual Nitrate (0-24")**, **Field Moisture**, **Application Method**, and a **3-Mode Accurate Fertilizer Mix Builder** (`Exact lb/ac` per product with auto `%` share, `Blend %` of total rate, and `Old-School` actual `N-P-K-S` lb/ac) across 10 Saskatchewan fertilizers (Urea, MAP/Phosphorus, DAP, AMS, Potash, NH3, UAN, ESN, Elemental S, MESZ) with live N-P-K-S, `$/ac`, total plot spend, and an **All-Plots Fertilizer & Nitrogen Comparison Rollup** (`#bai-wiz-n-meter`) synced to Baler AI and `#economics`.
     - **AI Chat Consent-Gated Profile Updates:** Baler AI can parse plot acres, exact `lb/ac` product rates, `%` blends, and old-school `N-P-K-S` shared in chat (`extractProfileUpdateProposal` / `proposedProfileUpdate`) and display a **Consent Confirmation Card (`.bai-consent-card`)** that updates the user's farm profile ONLY after they explicitly click **"Yes, Update My Farm Profile"**.
   - **Subscription Tiers Turned Off (`SUBSCRIPTION_TIERS_ENABLED = false`):** Do NOT display Free, Pro (Paid), or Business account tier cards, upgrade buttons, or a sidebar `#plans` link on the website until the user explicitly requests turning billing on (`functions/api/subscriptions.js` stays preserved as a dormant backend scaffold with `LIVE_PAYMENTS_ENABLED=false` and `PLANS_UI_ENABLED=false`).
   - **Single-Location AI Accuracy & Legal Liability Disclaimer:** Keep ONE prominent, non-repetitive disclaimer (`#bai-global-legal-disclaimer` in the global site footer visible across all pages) explicitly stating **"AI can make mistakes"**, referring farmers to a **licensed Professional Agrologist (P.Ag.) / agronomist**, requiring independent verification of all figures/official sources/PMRA labels, and disclaiming warranties & legal liability. Do NOT duplicate it repetitively across every panel or chat message.
   - All 7 BALER AI views MUST stay intact and functional: `#ask-ai`, `#economics`, `#crop-intelligence`, `#weekly-intelligence`, `#farm-profiles`, `#plans` (Open Access notice), `#admin`.
   - All 11 legacy views + 53 static fallback containers (`scripts/sync_static_html.py`) + 11 unique weekly 16:9 banners MUST stay intact.
   - Compact half-page **4-Hour FutureCast HD Radar** split (`#weather .aw-radar-split`: `#sk-radar-panel` `-1h → LIVE → +4h` ECCC GeoMet HD + `#weather-indices-panel` side-by-side) MUST stay intact.
2. **Baler AI 70B LLM + Full Historical Price & Weather Access:**
   - Keep `[ai]\nbinding = "AI"` and `SUBSCRIBERS_KV` in `wrangler.toml`.
   - Keep all 6 BALER AI Cloudflare Pages Functions in `functions/api/`: `ai-chat.js` (Llama 3.3 70B Workers AI + Gemini/OpenAI drop-in, multi-turn memory, full current+historical `editions.json` + `data/history/markets_history.json` + `data/history/weather_history.json` + `data/rag_index.json` + marginal N-ROI math + `plots[]`/`soilTest` personalization + consent-gated `proposedProfileUpdate` parser + PMRA/injection guards), `farms.js` (with `plots[]`, `soilTest`, `ownedPct`, `crops[].targetPrice`), `inputs.js`, `directory.js`, `subscriptions.js` (`LIVE_PAYMENTS_ENABLED=false`, `PLANS_UI_ENABLED=false`), `admin.js`.
   - Keep `src/economics/` (modular deterministic engines: `validation`, `crop-profitability`, `fertilizer`, `crop-rotation`, `machinery`, `cashflow`, `sensitivity`), `scripts/bundle_economics.py`, `scripts/fetch_statcan_history.py` + `data/history/statcan_5yr_prices.json` (official Statistics Canada Table `32-10-0077-01` 5+ yr SK price database & 6-month `±1 SD`/`±2 SD` forecast fan in `#markets`), `functions/api/_session.js`, `lib/economics.js`, `lib/market-adapters.js` (with centralized freshness badges), and `lib/baler-ai.js` (with 6-tool `#economics` including Risk Simulator & Tornado Chart).
3. **Mandatory Sync, Test & Deploy Commands for Every Automation Run:**
   - Always start with `git pull --ff-only origin main`.
   - Never edit archived editions (`data/editions.json` index `1+`); only update or prepend index `0`.
   - After any data or economics update, run:
     ```bash
     python3 scripts/bundle_economics.py
     python3 scripts/publish_edition.py --sync-seo
     python3 scripts/sync_static_html.py
     python3 scripts/db_store.py --ingest --with-live-boc --export-history
     python3 scripts/db_migrations.py
     python3 scripts/build_rag_index.py
     python3 audit_consistency.py
     node tests/test_economics.mjs
     python3 tests/test_baler_ai.py
     python3 scripts/qa_layout.py --screenshots-dir /tmp/bt_qa
     ```
   - Deploy ONLY after all tests & 18-page QA pass using:
     ```bash
     python3 scripts/deploy_cloudflare.py
     ```
     (`deploy_cloudflare.py` compiles `_worker.js` with all 11 APIs, deploys `lib/` + `data/rag_index.json` + `data/history/`, and runs automatic Google Drive backup to `G:\My Drive\Ruwinda\Bailertwine`.)
   - Keep `google0f2696c92750283a.html` and `wrangler.toml` untouched, never commit `.wrangler/`, and keep chat updates minimal (send the summary via email to `ruwindafdo@gmail.com`).
