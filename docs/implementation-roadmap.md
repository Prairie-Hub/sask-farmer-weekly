# BALER AI — Implementation Roadmap

**Product Identity:** BALER AI — *"Your farm. Your numbers. Smarter decisions."*  
**Base Platform:** `https://balertwine.ca/` (preserved 100%; all new work developed safely on branch `feat/baler-ai`, checkpointed at tag `checkpoint-pre-baler-ai`)

---

## Milestone 1 — Audit, Brand Identity, Design System, Navigation & Executive Dashboard
- **Deliverables:**
  - `docs/architecture-audit.md`, `docs/implementation-roadmap.md`, `docs/data-source-register.md`, `.env.example`
  - **BALER AI** brand identity (`BALER AI · Farm Intelligence. Smarter Decisions.`) using prairie pine `#1B5235`, off-white `#FAF8F3`, charcoal `#1C221E`, restrained warm amber `#E46B17`
  - New persistent 10-item primary navigation (`Dashboard`, `Ask Baler AI`, `Farm Economics`, `Markets`, `Weather`, `Crop Intelligence`, `Inputs`, `Equipment`, `Grants & Programs`, `Weekly Intelligence`) plus Global Search, Notification Centre, Farm Profile Selector, User Profile / Plan badge, and responsive mobile drawer — preserving all legacy hash routes (`#summary`, `#this-week`, `#checklist`, `#events`, `#websites`, `#subscribe`) seamlessly
  - Upgraded Dashboard answering the 3 core questions immediately (Greeting, Farm Selector, Search, Ask Baler AI quick bar, Market/Weather/Weekly/Economics/Inputs/Grants overview, Saved Calculations, Recent AI Conversations, Upcoming Events)

## Milestone 2 — Baler AI Conversational Assistant, Provider-Independent Backend & RAG
- **Deliverables:**
  - `scripts/build_rag_index.py` & `data/rag_index.json` — verified agricultural knowledge corpus with source metadata (`sourceName`, `url`, `retrievedAt`, `publishedDate`, `documentType`, `validityPeriod`, `verificationStatus`), chunking, BM25 + optional embedding adapter
  - `functions/api/ai-chat.js` — provider-independent AI service layer supporting:
    1. OpenAI-compatible API (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`)
    2. Cloudflare Workers AI (`env.AI`)
    3. Deterministic grounded tool + RAG response synthesizer (zero hallucination fallback when external LLM key is not configured)
  - Full security & compliance controls: KV rate limiting, prompt-injection sanitization, validated deterministic tool calling, source citations with retrieval timestamp, current vs historical labeling, refusal to invent prices/forecasts/grants/chemical rates, per-user conversation history & usage tracking
  - Modern conversational UI (`#ask-ai`): `"Good day. What would you like to know about your farm?"`, 7 suggested prompts, streaming/progressive rendering, conversation sidebar, new chat, copy response, inline tables/charts, citations, live/historical badges, inline farm context editor, suggested follow-ups

## Milestone 3 — Multi-Farm Profiles & Deterministic Farm Economics Engine
- **Deliverables:**
  - `functions/api/farms.js` — user-isolated multi-farm profile & saved scenario CRUD in Cloudflare KV (`farm:<email>`, `scenarios:<email>`) with explicit per-field AI sharing permissions
  - `lib/economics.js` — independently verifiable, deterministic calculation engine (dual Node + Browser module) powering `#economics`:
    - **A. Crop Break-Even Calculator** (13 inputs, 8 outputs, operating margin vs net farm income, sensitivity matrix, saved scenarios)
    - **B. Fertilizer Economics Calculator** (Urea, UAN, MAP, DAP, Ammonium Sulphate, Potash, Custom blends; N-P-K-S analysis, $/t, $/lb nutrient, $/ac, blend comparator)
    - **C. Crop Rotation Economics** (multi-crop comparison, variable/fixed costs, gross margin, yield sensitivity, assumptions disclosure)
    - **D. Machinery Ownership vs Rental / Custom Work** (purchase, financing, depreciation, maintenance, insurance, storage, operating cost, annual hours/acres crossover)
    - **E. Annual Farm Cash Flow Planner** (seasonal revenue, prepayments, operating, loan, rent, machinery + **CSV & printable PDF export**)

## Milestone 4 — Market Intelligence, Weather & Crop Intelligence, Input Intelligence & Weekly Report
- **Deliverables:**
  - Market source adapter architecture (`lib/market-adapters.js`), commodity & location filtering, interactive 30d / 90d / 1y historical SVG charts from verified DB/history observations, Market Intelligence AI button (explicitly displays last verified observation date when live feeds are unavailable)
  - Dedicated **Crop Intelligence** view (`#crop-intelligence`): Growing Degree Day (GDD) tracker, seasonal precipitation summary, soil moisture & crop development outlook, saved farm locations, severe weather notifications, and strict PMRA/registered-label safety policy for crop protection queries
  - Upgraded **Inputs** view (`#inputs`): searchable categories (Fertilizer, Seed, Crop Protection, Fuel, Lubricants, Supplies), user-submitted quotation form (`functions/api/inputs.js`), and explicit visual tier badges distinguishing `Verified Supplier Quotation`, `User-Submitted Quotation`, `Historical Observation`, and `Estimated Price`
  - **Weekly Intelligence** (`#weekly-intelligence`): farm-profile-prioritized report integrating existing Top 5 / Calls / Checklist / Events with Website, Email-ready copy, and Downloadable PDF export + explicit source dates & staleness disclosure

## Milestone 5 — Equipment Marketplace, Business Directory & Grants Database
- **Deliverables:**
  - `functions/api/directory.js` + upgraded `#equipment` directory: searchable categories (Tractors, Combines, Seeders, Sprayers, Headers, Trailers, Parts, Rentals, Custom Services), Business Profile creation, listing submission with expiry date, community reporting & moderation queue (no live payments)
  - Upgraded `#grants` searchable database: filter by Saskatchewan / Federal, Farm Type, Project Category, Funding Purpose; display official source, verification date, status, deadline; plus **Baler AI Grant Eligibility Matcher** (never guarantees approval)

## Milestone 6 — Database Migrations, Monetization Foundations & Admin Dashboard
- **Deliverables:**
  - `migrations/001_baler_ai_schema.sql` & `scripts/db_migrations.py` — idempotent relational migrations adding all 23 BALER AI tables with foreign keys and indexes to `data/bale_twine.db`
  - `functions/api/subscriptions.js` — configurable `FREE` / `PRO` / `BUSINESS` plan catalog, AI request quota tracking, feature gating, payment-provider adapter scaffold (`livePaymentsEnabled: false`)
  - `functions/api/admin.js` + `#admin` Admin Dashboard (RBAC-protected via `ADMIN_EMAILS` + immutable audit logging): manage users, moderate listings & user-submitted input quotes, inspect data source health & refresh logs, review AI errors, manage plans & knowledge corpus

## Milestone 7 — Security, Privacy, Comprehensive Automated Testing & Production Readiness
- **Deliverables:**
  - `docs/privacy-and-security.md` & `docs/setup-and-deployment.md`
  - `tests/test_economics.mjs` — numerical accuracy verification for all 5 calculators
  - `tests/test_baler_ai.py` — automated tests covering DB migrations, RAG retrieval, AI missing/stale/conflicting data & prompt-injection resistance, auth/isolation, input quote tier separation, listing moderation, subscription gating, admin RBAC, and full Playwright Desktop (`1280×900`) + Mobile (`390×844`) + No-JS layout QA (`scripts/qa_layout.py`)
  - Safe branch state ready for explicit user authorization before any production deployment.
