# BALER AI — Repository Architecture Audit

**Date:** 2026-12-26  
**Baseline Commit / Checkpoint:** `checkpoint-pre-baler-ai` (`5f49f70`) on branch `feat/baler-ai`  
**Production Domain:** https://balertwine.ca/  
**Hosting:** Cloudflare Pages (`baler-twine`) + Cloudflare KV (`SUBSCRIBERS_KV`)

---

## 1. Current Technology Stack

| Layer | Technology | Evidence / Files |
|---|---|---|
| **Frontend** | Zero-build HTML5 + Vanilla ES2020 JavaScript + Custom CSS Design System (`Plus Jakarta Sans`, `Fraunces`, `JetBrains Mono`) | `index.html` (4,326 lines), `app.js` (7,330 lines), `styles.css` (4,550 lines) |
| **Maps & Visualization** | Self-hosted Leaflet (`assets/vendor/leaflet.min.js`, `leaflet.min.css`), Esri ArcGIS Retina tiles, ECCC GeoMet WMS (`512px`, `INTERPOLATION=TRUE`), custom SVG/CSS meters | `assets/vendor/`, `initSkLiveRadar()`, `#sk-real-map` |
| **Backend / Serverless** | Cloudflare Pages Functions (ES Modules) + compiled `_worker.js` via direct Cloudflare REST API deployer | `functions/_middleware.js`, `functions/api/{google-auth,login,subscribe,track,unsubscribe}.js`, `scripts/deploy_cloudflare.py` |
| **Database & Storage** | SQLite (`data/bale_twine.db` — 31 tables, 1,340 rows across 7 snapshot dates) + Cloudflare KV (`SUBSCRIBERS_KV` `6206e6054a8148fb9d2813e8cde91182`) + JSON static editions (`data/editions.json`, `data/history/*.json`) | `scripts/db_store.py`, `wrangler.toml`, `data/` |
| **Authentication** | Official Google Identity Services (OAuth 2.0 / One-Tap ID token verified via `oauth2.googleapis.com/tokeninfo`) + PBKDF2-SHA256 (100,000 iterations) Email/Password accounts stored in Cloudflare KV | `functions/api/google-auth.js`, `functions/api/login.js`, `functions/api/subscribe.js` |
| **Hosting & Security Headers** | Cloudflare Pages (`baler-twine`), HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, canonical 301 redirects (`www` / `pages.dev` → `balertwine.ca`) | `_headers`, `wrangler.toml`, `functions/_middleware.js` |
| **Backup & Disaster Recovery** | Automated Google Drive off-cloud backups (`G:\My Drive\Ruwinda\Bailertwine`), hot SQLite copy, KV JSON/CSV dump, 1-command Cloudflare rollback & archive restore | `scripts/backup_site.py`, `scripts/restore_balertwine.py` |
| **AI Integrations (Pre-Audit)** | None on `main` (Workers AI binding `AI` is configured on Cloudflare Pages production and ready for provider-independent integration) | Ready for `functions/api/ai-chat.js` |

---

## 2. Existing Pages, Components & Calculators (All Preserved)

### Existing SPA Views (`11` hash-routed sections in `index.html`)
1. `#summary` — Soil-zone executive summary, Main SK Portals quick-launch bar, KPI strip, zone summary grid, macro wire ribbon
2. `#this-week` — Weekly editorial hero, Top 5 stories, Weekly Calls
3. `#checklist` — Actionable weekly farm desk checklist with hide-done & reset state
4. `#weather` — Dual weather/news banners, AccuWeather-style Forecast Hub (4 SK city tabs: Saskatoon, Swift Current, Regina, Yorkton; RealFeel hero; 5-day ECCC + Open-Meteo strip), half-page side-by-side `.aw-radar-split` pairing the compact HD 4-hr FutureCast Radar (`#sk-radar-panel`) with Farm & Field Conditions Outlook (`#weather-indices-panel`), weather alerts, regional & seasonal soil moisture outlook
5. `#markets` — Benchmarks strip, 7-crop SK cash/PDQ table, Grain Playbook, **Carry / Storage Calculator** (`#carry-output`), SLS single-line cattle weight table + Canfax `#livestock-benchmarks`, upcoming auctions, SCIC LPI windows
6. `#inputs` — Input pulse cards, DTN fertilizer baselines (CAD/t FX estimate), per-acre baselines, **2027 Soil-Zone Crop Profit Simulator** (`#sim-output`), supplier promos, **Prepay vs Operating Line Calculator** (`#prepay-output`)
7. `#equipment` — Equipment pulse, Brown/Dark Brown/Black land & Crown grazing rentals, machinery rental rates, province/dealership machinery prices, SK auctions, **Machinery Deal / Price Checker** (`#checker-output`)
8. `#grants` — Deadlines table, policy alerts, Sustainable CAP & federal/provincial grants table, global macro news
9. `#events` — 90-day Saskatchewan agricultural shows & events
10. `#websites` — Categorized directory of verified SK agricultural portals
11. `#subscribe` (+ `#auth-modal` first-visit popup) — Google OAuth / Email+Password member account management & preferences

### Static Fallback Architecture
- `scripts/sync_static_html.py` pre-renders **53 static containers** into `index.html` so the site is 100% readable with JavaScript disabled (SEO + rural slow-connection resilience).

---

## 3. Identified Gaps, Technical Debt & Upgrade Opportunities

1. **Monolithic `app.js` (7,330 lines):** All routing, rendering, calculators, map/radar, auth, and analytics live in one IIFE. New **BALER AI** capabilities should be authored in clean, independently testable modules (`lib/economics.js`, `lib/rag.js`, `lib/baler-ai-ui.js`, and dedicated Cloudflare Functions under `functions/api/`) rather than inflating the legacy monolith.
2. **No Dedicated Conversational AI Assistant or RAG Layer:** Farmers cannot yet ask natural-language questions backed by verified dated SK agricultural sources with citations, tool calls, rate limiting, and conversation history.
3. **Basic Profile Only (Single Soil Zone + Operation):** Current profile only stores `soilZone`, `operation`, and `region`. Farmers cannot save multiple farm profiles, exact acres, rotations, yields, fertilizer programs, or choose which fields are shared with Baler AI.
4. **Calculators Need Deterministic Expansion:** Existing 4 micro-calculators are useful, but farmers need a unified **Farm Economics Engine** covering full Crop Break-Even (13 inputs, operating margin vs net farm income, saved scenarios), Fertilizer N-P-K-S blend economics, Crop Rotation comparisons, Machinery Ownership vs Rental crossover analysis, and Annual Farm Cash Flow with CSV & PDF export.
5. **No Market History Charts / Source Adapter Abstraction:** Historical snapshots exist in `data/bale_twine.db` and `data/history/markets_history.json`, but 30d/90d/1y interactive trend charts and a formal source adapter registry are missing.
6. **No Structured Input Quotation Tiers, Equipment Listing Moderation, Subscription Tiers, or Admin Console:** Need clear separation of Verified vs User-Submitted vs Historical vs Estimated quotes; business directory with moderation/reporting; configurable `FREE` / `PRO` / `BUSINESS` plan gating; and authenticated RBAC Admin Dashboard with audit logs.
7. **Database Schema Expansion:** Existing 31 SQLite tables track weekly edition snapshots, but lack normalized platform tables (`users`, `farms`, `farm_crops`, `conversations`, `messages`, `saved_calculations`, `input_quotes`, `equipment_listings`, `business_profiles`, `subscriptions`, `audit_logs`, etc.) managed via formal SQL migrations.
8. **Testing Scope:** Existing QA (`scripts/qa_layout.py`, `audit_consistency.py`, `verify_links.py`, `verify_markets.py`) validates layout, static sync, and edition integrity well, but lacks unit/integration tests for deterministic calculators, RAG retrieval, AI prompt-injection/missing-data guardrails, privacy isolation, and admin RBAC.

---

## 4. Architecture Decision: Preserve & Extend the Zero-Build Stack

- **Decision:** Keep the proven Cloudflare Pages + Vanilla ES Modules + Cloudflare Pages Functions + Cloudflare KV + SQLite stack.
- **Rationale:** Zero external build-chain breakage, instant global edge execution on Cloudflare Pages, full preservation of all 53 No-JS static containers and existing QA gates, and clean modular separation via `lib/*.js` (dual browser/Node modules for deterministic unit testing), `functions/api/*.js` (secure server-side APIs), and `migrations/*.sql` + `scripts/*.py` (relational schema, RAG indexing, and test automation).
