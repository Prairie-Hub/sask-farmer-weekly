# BALER AI — Initial Technical Audit (`Phase Zero`)

**Audit Date:** 2026-12-26  
**Repository:** `/home/antigravity/Prairie-Hub/sask-farmer-weekly` (`Prairie-Hub/sask-farmer-weekly`, branch `main` @ `cb760b7`)  
**Production URL:** `https://balertwine.ca/` (Cloudflare Pages project `baler-twine`)  
**Scope:** Full codebase, data files, deterministic calculation engine, API layer, Cloudflare Worker bundler, SQLite/KV persistence, security posture, and test/QA gates.

---

## 1. Executive Summary

BALER AI is a live Saskatchewan agricultural intelligence and farm economics platform upgraded from *Baler Twine — Saskatchewan Farm Weekly*. It serves **18 views** (11 legacy farm weekly views + 7 BALER AI views) backed by vanilla HTML/CSS/ES6+ on the frontend, **11 Cloudflare Pages Functions** compiled into `_worker.js`, **Cloudflare KV** (`SUBSCRIBERS_KV`) for user/farm/quote/audit state, **Cloudflare Workers AI** (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) for conversational AI, and **SQLite** (`data/bale_twine.db`) + static JSON (`data/editions.json`, `data/rag_index.json`, `data/history/*.json`) for verified market, weather, and RAG corpora.

### Baseline Verification Before Changes
- `node tests/test_economics.mjs`: **6/6** legacy economics suites passing.
- `python3 tests/test_baler_ai.py`: **17/17** backend/DB/RAG/RBAC/AI safety tests passing.
- `python3 scripts/qa_layout.py`: **18/18** desktop (`1280×900`) and mobile (`390×844`) views passing (`0` overlaps, `0` horizontal overflows, `0` console/page errors).

### Summary of Reproduced Audit Findings
| Severity | Count | Key Verified Issues |
|---|---:|---|
| **CRITICAL** | 2 | `SEC-01`: Trusting unsigned `X-Baler-User` header on `/api/farms`, `/api/ai-chat`, `/api/admin`; `SEC-02`: Passwordless Gmail accounts accepted by `/api/login` without Google ID token verification. |
| **HIGH** | 7 | `DATA-01`: Conflicting Edition 0 fertilizer benchmarks (`$1,013` vs `$1,038` Urea; `$1,598` vs `$1,589` MAP; `$808` vs `$785` Potash; stale `asOf: Dec 9` on Dec 16 rows); `ECON-01..06`: Incomplete economic cost separation, missing metric/elemental `P`/`K` fertilizer economics & marginal ROI, single-year rotation only, machinery financing/principal/PV/downtime gaps, quarterly-only cash flow (missing 12-month LOC & financing), and missing Financial Risk & Stress Simulator. |
| **MEDIUM** | 4 | `DATA-02`: Missing centralized freshness badges (`CURRENT`/`RECENT`/`HISTORICAL`/`ESTIMATED`/`FORECAST`/`UNVERIFIED`); `AI-01`: `/api/ai-chat` not invoking unified deterministic shock/machinery/cash-flow engine functions; `EXPORT-01`: Missing unified CSV/printable PDF farm economics report; `SEC-03`: Missing Content-Security-Policy & user data export/delete API endpoint. |
| **LOW** | 2 | `DOC-01`: Missing standardized Phase Zero & Final Deliverable documentation suite; `BUNDLER-01`: `scripts/deploy_cloudflare.py` does not yet bundle `src/economics/` into `_worker.js` or static asset manifest. |

---

## 2. Prioritized Implementation Plan

1. **Stage 1 — Data Integrity & Freshness Reconciliation (`DATA-01`, `DATA-02`):** Reconcile Edition 0 (`data/editions.json` index `0` only; keep archived index `1+` immutable) fertilizer benchmarks to Dec 16, 2026 DTN (`Urea $1,013/t`, `MAP $1,598/t`, `Potash $808/t`, `asOf: Dec 16, 2026 (Dec 18 FX)`), sync `functions/api/inputs.js` and `lib/baler-ai.js`, and add centralized freshness/provenance classification.
2. **Stage 2 — Modular Deterministic Farm Economics Engine (`src/economics/`, `ECON-01..06`):** Build validated modules for `crop-profitability`, `fertilizer` (incl. elemental `P`/`K` & separate marginal ROI), `crop-rotation` (5-yr & 10-yr NPV), `machinery` (capital recovery without depreciation/principal double-counting, PV, downtime, sensitivity), `cashflow` (12-month monthly model with LOC, shortfall months, Base/Optimistic/Adverse, CSV/PDF), `sensitivity` (Farm Financial Risk Simulator + Tornado chart), and `validation` (input validation & boundary guards). Preserve 100% compatibility via `lib/economics.js` facade.
3. **Stage 3 — Automated Economic Validation & Regression Suite (`tests/test_economics.mjs`):** Add comprehensive unit, boundary, edge-case, unit-conversion, duplicate-cost, invalid-blend, and exact Canola 640-acre reference regression tests.
4. **Stage 4 — Security Hardening (`SEC-01`, `SEC-02`, `SEC-03`):** Add HMAC-SHA256 signed session tokens (`functions/api/_session.js`) issued by `/api/login`, `/api/subscribe`, and `/api/google-auth`, block passwordless Gmail bypass on `/api/login`, add user-controlled data export & full deletion in `/api/farms`, and harden `_headers`.
5. **Stage 5 — BALER AI 4-Layer Decision-Support Integration (`AI-01`) & UI/Reporting Upgrade:** Wire `_worker.js` and `functions/api/ai-chat.js` directly to `src/economics/` so multi-factor questions (e.g., *"+12% fertilizer and -$1/bu canola"*, delayed grain deliveries, interest-rate shocks, own-vs-rent machinery) execute real deterministic calculations with dated citations, plus upgrade `#economics` UI with Monthly Cash Flow, 5/10-Year Rotation, Fertilizer ROI, Financial Risk Simulator, and Print/PDF + CSV reporting.
6. **Stage 6 — Final Documentation, Full Verification & Production Deployment:** Produce all 8 final `/docs/*.md` deliverables, run `test_economics.mjs`, `test_baler_ai.py`, `audit_consistency.py`, `qa_layout.py` (desktop + mobile + visual screenshot inspection), push to `main`, deploy via `scripts/deploy_cloudflare.py`, and verify live on `https://balertwine.ca/`.
