# BALER AI — Current Architecture Audit (`Phase Zero`)

**Snapshot Date:** 2026-12-26 (`main` @ `cb760b7`)

---

## 1. Technology Stack Inventory

| Layer | Implementation | Key Files |
|---|---|---|
| **Frontend Framework** | Zero-build Vanilla HTML5, CSS3, ES6+ JavaScript | `index.html` (5,121 lines), `styles.css` (6,661 lines), `app.js` (330 KB), `lib/baler-ai.js` (221 KB) |
| **Deterministic Economics** | Dual Browser/Node UMD module (`window.BalerEconomics`) | `lib/economics.js` (520 lines), `lib/market-adapters.js` (5.8 KB) |
| **Maps & Radar** | Self-hosted Leaflet (`assets/vendor/leaflet.min.js`) + ECCC GeoMet WMS + RainViewer | `app.js` (`initSkLiveRadar`, SK agricultural map `49.0°N–54.65°N`) |
| **Backend Runtime** | Cloudflare Pages Functions compiled into Advanced Mode `_worker.js` | `functions/_middleware.js`, `functions/api/*.js` (11 endpoints), `scripts/deploy_cloudflare.py` |
| **Cloud Storage** | Cloudflare KV Namespace `SUBSCRIBERS_KV` (`6206e6054a8148fb9d2813e8cde91182`) | `wrangler.toml` |
| **Relational Historical DB** | SQLite3 local archival & historical export store (29 tables) | `data/bale_twine.db`, `migrations/001_baler_ai_schema.sql`, `scripts/db_store.py`, `scripts/db_migrations.py` |
| **Static Data & RAG Corpus** | Immutable edition JSON array + historical JSON + grounded RAG index | `data/editions.json`, `data/rag_index.json`, `data/history/markets_history.json`, `data/history/weather_history.json` |
| **AI Provider Binding** | Cloudflare Workers AI (`[ai] binding = "AI"`, Llama 3.3 70B FP8 Fast) + OpenAI/Gemini/Anthropic drop-in env support + deterministic fallback | `functions/api/ai-chat.js`, `wrangler.toml`, `.env.example` |
| **Hosting & Routing** | Cloudflare Pages (`baler-twine`) -> `https://balertwine.ca/` (301 redirect from `www` & `.pages.dev`) | `functions/_middleware.js`, `_headers` |
| **Automation & Backup** | Python ETL, Playwright QA (`qa_layout.py`), Google Drive backup (`G:\My Drive\Ruwinda\Bailertwine`) | `scripts/publish_edition.py`, `scripts/sync_static_html.py`, `scripts/build_rag_index.py`, `scripts/backup_site.py` |

---

## 2. API Route Map (`functions/api/`)

| Route | Methods | Storage / Binding | Purpose |
|---|---|---|---|
| `/api/ai-chat` | `GET`, `POST` | `AI`, `SUBSCRIBERS_KV`, static JSON | Multi-turn grounded AI assistant, RAG retrieval, consent-gated profile parser, PMRA & injection guards, rate limit |
| `/api/farms` | `GET`, `POST`, `DELETE` | `SUBSCRIBERS_KV` | Per-user farm profiles (`plots[]`, `soilTest`, `aiSharing`) & saved calculation scenarios |
| `/api/inputs` | `GET`, `POST` | `SUBSCRIBERS_KV` | 4-tier input price intelligence (Verified, User-Submitted, Historical, Estimated FX Index) |
| `/api/directory` | `GET`, `POST` | `SUBSCRIBERS_KV` | Moderated SK equipment & services directory + business profiles + reporting (payments disabled) |
| `/api/subscriptions` | `GET`, `POST` | `SUBSCRIBERS_KV` | Dormant freemium tier scaffolding (`LIVE_PAYMENTS_ENABLED=false`, `PLANS_UI_ENABLED=false`) |
| `/api/admin` | `GET`, `POST` | `SUBSCRIBERS_KV` | Admin moderation queue (listings, quotes, reports) & immutable `audit:admin_log` |
| `/api/subscribe` | `POST` | `SUBSCRIBERS_KV` | Email + PBKDF2-SHA256 (100k iter) account signup & weekly newsletter subscription |
| `/api/login` | `POST` | `SUBSCRIBERS_KV` | Returning member authentication |
| `/api/google-auth` | `POST` | `SUBSCRIBERS_KV` | Google Identity Services ID token verification (`oauth2.googleapis.com/tokeninfo`) |
| `/api/unsubscribe` | `GET`, `POST` | `SUBSCRIBERS_KV` | CASL one-click unsubscribe |
| `/api/track` | `POST` | `SUBSCRIBERS_KV` | First-party anonymized engagement & tab/calculator usage telemetry |

---

## 3. Architectural Bottlenecks & Technical Debt Identified

1. **Duplicate Economic Logic Between Frontend & AI Backend:** `lib/economics.js` runs in the browser while `functions/api/ai-chat.js` re-implements simplified canola break-even and N-ROI formulas inline instead of calling a shared deterministic engine compiled into `_worker.js`.
2. **Monolithic Single-File Economics Module:** `lib/economics.js` (520 lines) mixes all calculators in one file without a `src/economics/` modular structure, shared validation layer, or scenario/risk engine.
3. **Hardcoded Benchmark Fallbacks:** `1013` / `1598` / `785` appear hardcoded across `lib/economics.js`, `lib/baler-ai.js`, `functions/api/inputs.js`, and `functions/api/ai-chat.js`, allowing drift from `data/editions.json` `cropBudgets` (`1038` / `1589`).
4. **Stateless Unsigned Identity Header:** `X-Baler-User` email header is passed from `localStorage` without cryptographic session signing.
5. **Static Asset Bundling Gap:** `scripts/deploy_cloudflare.py` lists `ALLOW_DIRS` without `src/` and compiles `functions/` without injecting shared `src/economics/` modules for server-side Worker execution.
