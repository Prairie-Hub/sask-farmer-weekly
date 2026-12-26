# BALER AI — Setup, Integrations & Production Deployment Guide

**Last Updated:** 2026-12-26  
**Repository:** `Prairie-Hub/sask-farmer-weekly`  
**Production Domain:** `https://balertwine.ca/`  
**Cloudflare Pages Project:** `baler-twine`  
**Safe Pre-Upgrade Baseline Tag:** `checkpoint-pre-baler-ai` (`5f49f70`)

---

## 1. Prerequisites & Local Development Setup

### 1.1 Runtime Requirements
- **Python 3.10+** (standard library `sqlite3`, `unittest`, `urllib`, `subprocess`; optional `playwright` for headless layout QA)
- **Node.js 20+** (native ES modules, `fetch`, `Request`/`Response`, `crypto.subtle` for running calculators, tests, and local API verification)
- **Wrangler CLI** (optional, for local Cloudflare Pages Functions emulation: `npx wrangler pages dev .`)

### 1.2 Environment Configuration
1. Copy the template without ever committing real secrets:
   ```bash
   cp .env.example .env
   ```
2. Populate only the values needed for your environment (see Section 3 for the complete variable reference). Note that BALER AI runs **100% locally in Grounded Verification Engine mode** with zero external LLM keys required (`AI_PROVIDER=deterministic`).

### 1.3 Core Local Development & Verification Commands

| Task | Command | What It Verifies / Builds |
|---|---|---|
| **Farm Economics Unit Tests** | `node tests/test_economics.mjs` | Deterministic numerical verification across all 5 calculators (Crop Break-Even, Fertilizer N-P-K-S, Crop Rotation, Machinery Own vs Rent, Annual Cash Flow + CSV export) and GDD base-5°C series. |
| **SQLite Schema Migrations & Seeding** | `python3 scripts/db_migrations.py` | Idempotently applies `migrations/001_baler_ai_schema.sql` (23 BALER AI tables + indexes) to `data/bale_twine.db` while preserving all legacy snapshot tables, and seeds verified reference rows from `data/editions.json`. |
| **Build Verified RAG Index** | `python3 scripts/build_rag_index.py` | Compiles dated, verified Saskatchewan & federal agricultural knowledge chunks with BM25/TF-IDF term statistics into `data/rag_index.json` (never auto-ingests unverified user quotes). |
| **BALER AI Full Automated Test Suite** | `python3 tests/test_baler_ai.py` | End-to-end automated suite validating DB migration idempotency & row counts, RAG corpus integrity, `_worker.js` compilation, and live execution of all 6 new Cloudflare Pages API handlers (`/api/ai-chat`, `/api/farms`, `/api/inputs`, `/api/directory`, `/api/subscriptions`, `/api/admin`) against mock KV + real `data/rag_index.json`. |
| **Desktop, Mobile & No-JS Layout QA** | `python3 scripts/qa_layout.py` | Headless Playwright audit verifying Desktop (`1280×900`), Mobile (`390×844`), zero horizontal overflow, console cleanliness, and static No-JS fallback integrity. |
| **Edition & Consistency Audits** | `python3 scripts/publish_edition.py --validate --offline && python3 audit_consistency.py` | Validates weekly edition schema, source links, and static HTML sync parity across all 53 pre-rendered containers. |
| **Local Preview Server** | `npx wrangler pages dev .` (or `python3 -m http.server 8788` for static-only) | Serves static assets and emulates Cloudflare Pages Functions + `SUBSCRIBERS_KV` locally. |

---

## 2. External Integrations Register

| Integration | Component / Script | Purpose | Auth / Config | Failure & Safety Mode |
|---|---|---|---|---|
| **OpenAI-Compatible LLM API** | `functions/api/ai-chat.js`, `scripts/build_rag_index.py` | Provider-independent chat synthesis (OpenAI, OpenRouter, Azure, Together, Ollama) & optional embeddings | `AI_PROVIDER=openai_compatible`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_EMBEDDING_MODEL` | Gracefully falls back to Cloudflare Workers AI or Deterministic Grounded RAG Engine; never hallucinates prices/rates. |
| **Cloudflare Workers AI** | `functions/api/ai-chat.js` (`env.AI`) | Edge LLM synthesis using `@cf/meta/llama-3.1-8b-instruct` (overridable via `CF_AI_MODEL`) | Cloudflare Pages `AI` binding (`AI_PROVIDER=cloudflare_ai` or fallback when OpenAI key absent) | Falls back cleanly to Deterministic Grounded RAG Engine on binding absence or runtime error. |
| **Cloudflare KV (`SUBSCRIBERS_KV`)** | `wrangler.toml`, `functions/api/*.js`, `scripts/backup_site.py`, `scripts/restore_balertwine.py` | Edge key-value persistence for subscribers (`sub:*`), user farms (`farms:*`), saved scenarios (`scenarios:*`), AI chats (`conv:*`), rate limits (`ratelimit:ai:*`), user quotes (`inputs:user_quotes`), directory (`directory:*`), plans (`plan:*`, `config:subscription_plans`), AI telemetry (`logs:ai_events`), admin audit log (`audit:admin_log`), and analytics (`beh:day:*`) | `SUBSCRIBERS_KV` Pages binding + `CLOUDFLARE_KV_NAMESPACE_ID` + `CLOUDFLARE_API_TOKEN` (for backups/restore) | API handlers return graceful `local_only` / `503` responses if KV binding is absent in local dev. |
| **Google Identity Services (OAuth 2.0)** | `functions/api/google-auth.js`, frontend sign-in modal | One-Tap / Sign-in with Google; server-side ID token verification via `https://oauth2.googleapis.com/tokeninfo` | `GOOGLE_CLIENT_ID` | Rejects mismatched `aud`, invalid `iss`, unverified emails, or expired tokens with `401`. |
| **ECCC GeoMet WMS & Weather** | Weather Radar (`#sk-real-map`), `data/editions.json`, `scripts/build_rag_index.py` | Live 1 km Saskatchewan precipitation radar, 4-hr FutureCast extrapolation, 2.5 km HRDPS forecast tiles, and official ECCC weather warnings (`weather.gc.ca`) | Public Open Government Licence — Canada (no API key) | Supplementary Open-Meteo API clearly distinguished from official ECCC warnings; displays forecast uncertainty notice. |
| **Bank of Canada Valet API** | `scripts/verify_markets.py`, `data/editions.json` | Official daily CAD/USD exchange rates (`FXUSDCAD`, `FXCADUSD`) and Policy Interest Rate (`V39079`) | Public official REST API (no API key) | Last verified observation date is always displayed; fertilizer FX estimates disclose conversion formula. |
| **Google Drive Off-Cloud Backup** | `scripts/backup_site.py`, `scripts/deploy_cloudflare.py` | Automated post-deploy and scheduled off-cloud backup of site archive, hot SQLite snapshot, KV JSON/CSV dump, and DR runbook | `BALERTWINE_DRIVE_FOLDER_ID` + authenticated `gdrive` CLI | Non-blocking warning on deploy if backup is skipped (`--skip-backup`) or Drive CLI unavailable. |
| **Stripe Payment Scaffold** | `functions/api/subscriptions.js` | Configurable freemium tier architecture (`FREE` / `PRO` / `BUSINESS`) and checkout adapter stub | `LIVE_PAYMENTS_ENABLED=false`, `PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | **Disabled by default (`LIVE_PAYMENTS_ENABLED=false`)** — upgrade requests return `checkoutBlocked: true` and never charge cards. |

---

## 3. Environment Variables Reference (Matches `.env.example`)

Never commit populated `.env` files or real credentials to Git. Configure production secrets in Cloudflare Pages (**Settings → Environment Variables → Production / Preview**).

| Variable | Example / Default in `.env.example` | Scope | Required? | Purpose |
|---|---|---|---|---|
| `AI_PROVIDER` | `openai_compatible` | Server (Pages) | Optional | AI backend mode: `openai_compatible`, `cloudflare_ai`, or `deterministic`. |
| `AI_BASE_URL` | `https://api.openai.com/v1` | Server (Pages) | Optional | Base URL for any OpenAI-compatible chat completions endpoint. |
| `AI_API_KEY` | `your_openai_compatible_api_key_here` | Secret (Pages) | Optional | Bearer token for `AI_BASE_URL`. Omit to use Workers AI or Deterministic Grounded RAG mode. |
| `AI_MODEL` | `gpt-4o-mini` | Server (Pages) | Optional | Model identifier sent to `AI_BASE_URL/chat/completions`. |
| `AI_EMBEDDING_MODEL` | `text-embedding-3-small` | Local / CI | Optional | Optional embedding model for semantic RAG indexing (`scripts/build_rag_index.py`). |
| `CLOUDFLARE_ACCOUNT_ID` | `your_cloudflare_account_id` | Deploy / Ops | Required for deploy | Cloudflare account ID targeted by `scripts/deploy_cloudflare.py` and `scripts/restore_balertwine.py`. |
| `CLOUDFLARE_API_TOKEN` | `your_cloudflare_api_token` | Secret (Deploy / Ops) | Required for deploy | Scoped Cloudflare API token (Pages Edit + KV Read/Write for backup/restore). |
| `CLOUDFLARE_PAGES_PROJECT` | `baler-twine` | Deploy / Ops | Required for deploy | Target Cloudflare Pages project name. |
| `CLOUDFLARE_KV_NAMESPACE_ID` | `your_kv_namespace_id` | Deploy / Ops | Required for backup/restore | Target `SUBSCRIBERS_KV` namespace ID for off-cloud dumps & restores. |
| `GOOGLE_CLIENT_ID` | `your_google_oauth_client_id.apps.googleusercontent.com` | Server & Public Web | Required for Google Auth | Google OAuth 2.0 Web Client ID verified against ID token `aud` claim. |
| `ADMIN_EMAILS` | `admin@example.com` | Server (Pages) | Recommended | Comma-separated allowlist of administrator email addresses authorized for `/api/admin`. |
| `SESSION_SECRET` | `replace_with_32_byte_random_hex` | Secret (Pages) | Recommended | 32-byte random hex secret reserved for session/header signing. |
| `LIVE_PAYMENTS_ENABLED` | `false` | Server (Pages) | Required (`false` default) | Master safety switch for billing. Keep `false` until payment gateway & webhooks are explicitly approved. |
| `PAYMENT_PROVIDER` | `stripe` | Server (Pages) | Optional | Configured payment provider adapter identifier. |
| `STRIPE_SECRET_KEY` | *(empty)* | Secret (Pages) | Only if live billing enabled | Stripe server secret key (leave blank while `LIVE_PAYMENTS_ENABLED=false`). |
| `STRIPE_WEBHOOK_SECRET` | *(empty)* | Secret (Pages) | Only if live billing enabled | Stripe webhook signing secret (leave blank while `LIVE_PAYMENTS_ENABLED=false`). |
| `BALERTWINE_DRIVE_FOLDER_ID` | `your_google_drive_folder_id` | Ops / Backup | Optional | Destination Google Drive folder ID for `scripts/backup_site.py`. |

> **Additional Optional Server Variables:**
> - `CF_AI_MODEL`: Overrides the default Cloudflare Workers AI model (`@cf/meta/llama-3.1-8b-instruct`) in `functions/api/ai-chat.js`.
> - `ADMIN_API_KEY`: When set in Cloudflare Pages Secrets, `functions/api/admin.js` enforces an additional `X-Admin-Key` header check on top of `ADMIN_EMAILS`.

---

## 4. Safe Production Deployment & Rollback Guide

### 4.1 Pre-Deployment Verification Checklist
Do **not** deploy to production until every check below exits with status `0` on the target branch (`feat/baler-ai` merged to `main` after explicit approval):

```bash
# 1. Verify farm economics deterministic math
node tests/test_economics.mjs

# 2. Verify idempotent SQLite migrations & reference data
python3 scripts/db_migrations.py

# 3. Rebuild verified RAG index from dated sources
python3 scripts/build_rag_index.py

# 4. Run full BALER AI automated test suite (DB, RAG, _worker.js, all 6 API endpoints)
python3 tests/test_baler_ai.py

# 5. Run Desktop/Mobile/No-JS layout QA
python3 scripts/qa_layout.py

# 6. Verify static HTML sync & edition schema
python3 scripts/publish_edition.py --validate --offline
```

### 4.2 Production Deployment (`scripts/deploy_cloudflare.py`)
`scripts/deploy_cloudflare.py` deploys directly to Cloudflare Pages via the official Cloudflare REST API without requiring a remote build container:
1. Calls `_build_worker_js()` to compile `functions/_middleware.js` and every `functions/api/*.js` handler into an isolated ES module `_worker.js`.
2. Validates the compiled `_worker.js` syntax locally via `node --check`.
3. Collects allowed web assets (`index.html`, `styles.css`, `app.js`, `assets/`, `data/`, `lib/`, etc.) while explicitly excluding `bale_twine.db`, `.sqlite`, `.py`, and hidden dotfiles.
4. Uploads only missing/changed hashed assets, submits `_worker.js` + `_headers`, and publishes the new deployment to `https://balertwine.ca/`.
5. Automatically invokes `scripts/backup_site.py` for an off-cloud Google Drive snapshot (pass `--skip-backup` only for dry/rapid re-deploys).

```bash
# Standard production deployment + off-cloud Google Drive backup
python3 scripts/deploy_cloudflare.py

# Deploy without triggering post-deploy Drive backup
python3 scripts/deploy_cloudflare.py --skip-backup
```

### 4.3 Instant Production Rollback & Disaster Recovery

#### Option A — ~5-Second Cloudflare Pages Rollback (Fastest)
Instantly promotes the previous verified green production deployment on `https://balertwine.ca/`:
```bash
python3 scripts/restore_balertwine.py --rollback-cloudflare

# Or target a specific known-good Cloudflare deployment ID:
python3 scripts/restore_balertwine.py --rollback-cloudflare --deployment-id <DEPLOYMENT_ID>
```

#### Option B — Git Rollback to Pre-BALER AI Checkpoint Tag
The clean pre-BALER AI state is permanently tagged at `checkpoint-pre-baler-ai`:
```bash
git checkout checkpoint-pre-baler-ai
python3 scripts/deploy_cloudflare.py --skip-backup
```

#### Option C — Full Off-Cloud Archive & KV Restoration
Restore the complete site + Functions from a Google Drive `baler-twine-*.tar.gz` archive, or bulk-restore Cloudflare KV from `subscribers-kv-*.json`:
```bash
# 1. Re-validate and redeploy site + Functions from backup archive
python3 scripts/restore_balertwine.py --from-archive /path/to/baler-twine-full-site-latest.tar.gz

# 2. Preview KV restore safely before writing
python3 scripts/restore_balertwine.py --restore-kv /path/to/subscribers-kv-latest.json --dry-run

# 3. Execute bulk KV restore into SUBSCRIBERS_KV
python3 scripts/restore_balertwine.py --restore-kv /path/to/subscribers-kv-latest.json
```
