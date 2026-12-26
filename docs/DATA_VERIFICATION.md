# BALER AI — Data Verification, Provenance & Freshness Methodology

**Last Updated:** 2026-12-26

---

## 1. Centralized Provenance Standard (`lib/market-adapters.js`)

Every key displayed agricultural observation in BALER AI tracks:
- Value, unit, currency (`CAD`, `USD`), and geographic scope (`Saskatchewan`, `PDQ 4-Quadrant`, `Dark Brown Zone`, etc.)
- Authoritative source name & direct URL (`DATA_SOURCE_REGISTER.md`)
- Observation date (`observedDate` / `asOf`), retrieval date (`retrievedAt`), and verification tier
- Standardized freshness badge (`classifyFreshness()`):
  - **`CURRENT`** — verified observation within `<= 2` calendar days
  - **`RECENT`** — weekly market/report observation within `<= 10` calendar days
  - **`HISTORICAL`** — >10 days old or annual government baseline (e.g., 2026 SK Crop Planning Guide)
  - **`ESTIMATED`** — FX-converted index or modelled estimate (e.g., DTN USD/short ton -> SK CAD/t)
  - **`FORECAST`** — meteorological or market outlook (never presented as observed fact)
  - **`UNVERIFIED`** — user-submitted quote (`functions/api/inputs.js` forces `verificationTier = 'user_submitted'`)

When an upstream feed is temporarily unavailable, BALER AI renders `formatUnavailableObservation(lastVerifiedDate)`:
> *"Data temporarily unavailable. Last verified observation: [date]."*

---

## 2. Fertilizer Benchmark Reconciliation Record (`DATA-01` Resolved)

During Phase Zero audit, conflicting Dec 9 vs Dec 16 DTN fertilizer benchmarks were identified inside Edition 0 (`data/editions.json` index `0`), `index.html`, `functions/api/inputs.js`, and `lib/baler-ai.js`. All Edition 0 references were reconciled cleanly to **Dec 16, 2026 DTN Retail Fertilizer Index** converted at **Dec 18, 2026 BoC FX (`1.4426 USD/CAD × 1.10231131`)**:

| Fertilizer Product | Guaranteed Analysis | Dec 16 DTN (USD/short ton) | Reconciled SK Est. (CAD/tonne) | Classification |
|---|---|---:|---:|---|
| Granular Urea | `46-0-0` | `$637` | **`~$1,013`** | `ESTIMATED` |
| Anhydrous Ammonia (NH3) | `82-0-0` | `$1,013` | **`~$1,611`** | `ESTIMATED` |
| MAP Phosphate | `11-52-0` | `$1,005` | **`~$1,598`** | `ESTIMATED` |
| DAP Phosphate | `18-46-0` | `$943` | **`~$1,499`** | `ESTIMATED` |
| Potash (MOP) | `0-0-60` | `$508` | **`~$808`** | `ESTIMATED` |
| UAN 28% Liquid | `28-0-0` | `$431` | **`~$685`** | `ESTIMATED` |

*Archived editions (`data/editions.json` index `1+`, e.g. Dec 14 Edition 1 containing Dec 9 DTN Urea `$1,038` and MAP `$1,589`) were kept 100% immutable as verified historical records.*

---

## 3. Automated Data Verification Pipeline
Every scheduled automation run enforces:
1. `scripts/verify_markets.py --verify --baseline-git HEAD` (blocks unverified or fabricated price jumps)
2. `scripts/verify_links.py --offline` (validates URL integrity)
3. `scripts/publish_edition.py --validate --offline --verify-markets`
4. `scripts/sync_static_html.py` (syncs all 53 static containers)
5. `scripts/build_rag_index.py` (rebuilds grounded `data/rag_index.json` with source provenance)
6. `audit_consistency.py` (checks edition/index/asset consistency)
