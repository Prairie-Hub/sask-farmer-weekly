# BALER AI — Existing Feature Inventory (`Phase Zero`)

**Inventory Date:** 2026-12-26  
**Constraint:** All 18 views, 53 static SEO fallback containers, 11 weekly unique banners, single-location legal disclaimer (`#bai-global-legal-disclaimer`), disabled subscription tier UI (`SUBSCRIPTION_TIERS_ENABLED = false`), and 4-hour HD radar split MUST be preserved.

---

## 1. Navigation & Workspace Shell
- **Collapsible Left Sidebar (`#bai-sidebar`)** + mobile drawer toggle + white top utility bar (`Search ⌘K`, Farm selector, Edition selector, Notification Centre, Export, `+ Ask Baler AI`, User profile).
- **Single-Location Global Legal & AI Disclaimer (`#bai-global-legal-disclaimer`):** Located once in the global site footer across all views (no repetitive duplicates).

## 2. BALER AI Views (7 Views)
| Hash | View | Current Functional Status | Key Gaps Identified |
|---|---|---|---|
| `#ask-ai` | **Ask Baler AI** | Working (Llama 3.3 70B + RAG + history + copy + consent-gated profile update card + PMRA/injection guards) | Needs direct deterministic tool execution for multi-factor shocks (+12% fert & -$1/bu canola), machinery own-vs-rent, delayed-delivery cash flow, and interest-rate sensitivity. |
| `#economics` | **Farm Economics** | Working 5-tab calculator (Break-Even, Fertilizer, Rotation, Machinery, Quarterly Cash Flow) + save scenario | Needs Full Economic vs Cash Operating margin separation, elemental `P`/`K` + Fertilizer ROI, 5/10-yr NPV rotation, upgraded Machinery (down payment/PV/downtime), 12-Month Monthly Cash Flow with LOC, Risk Simulator & Tornado Chart, and unified PDF/CSV report export. |
| `#crop-intelligence` | **Crop Intelligence** | Working GDD tracker (Base 5°C), precipitation summary, topsoil moisture carry-in, crop stage benchmarks | Needs explicit freshness badges (`CURRENT`/`RECENT`/`HISTORICAL`/`FORECAST`) and honest unavailable states. |
| `#weekly-intelligence` | **Weekly Intelligence** | Working farm-personalized weekly briefing, email-ready preview, printable view | Needs freshness badges and explicit modelled-vs-observed source attribution. |
| `#farm-profiles` | **Farm Profiles** | Working multi-farm manager + **Build My Farm Profile** spotlight (`#bai-farm-builder-spotlight`) + 4-Step Visual Studio (`#bai-farm-wizard-modal`) with **Step 2 & Step 3 Per-Plot Fertilizer Application Rate & Soil-Test Studio** (`Exact lb/ac` / `Blend %` / `Old-School`) + AI privacy checkboxes | Needs user-controlled JSON data export & full server-side account data deletion + signed session sync. |
| `#plans` | **Open Access Notice** | Subscription tiers intentionally turned OFF (`SUBSCRIPTION_TIERS_ENABLED = false`); backend scaffold dormant | Preserve Open Access UI until user requests activating billing; document commercial roadmap & test pricing tiers cleanly. |
| `#admin` | **Admin Dashboard** | Working RBAC moderation queue (quotes, listings, reports) & audit log | Harden auth with signed session tokens + commercial usage analytics summary. |

## 3. Legacy Saskatchewan Farm Weekly Views (11 Views — All Preserved)
1. `#summary` — Executive Summary, Build My Farm Profile Spotlight, Top 5 Stories, Wire Ribbon, Audio Briefing Player (with scrubbable progress bar & natural voice selector), Market Pulse, Quick Actions.
2. `#checklist` — Seasonal 14-day & 60-day Farm Operations Checklist.
3. `#weather` — AccuWeather-style 4-Hub Forecast Hub (`Swift Current`, `Saskatoon`, `Regina`, `Yorkton`), compact half-page **4-Hour FutureCast HD Radar** (`-1h → LIVE → +4h`) side-by-side with Farm & Field Indices, enlarged SK-only satellite map, ENSO & AAFC moisture notes.
4. `#markets` — ICE Canola, PDQ 4-Quadrant SK grain bids, Rayglen pulse/specialty bids, BoC FX/policy rates, Canfax/SLS/LPI livestock benchmarks, 30d/90d/1y historical charts.
5. `#inputs` — DTN Fertilizer Index (FX-converted CAD/t), 4-tier Input Price Intelligence explorer & user quote submission, legacy SK Crop Budget simulator (`$555/ac` canola example) & fertilizer barter table.
6. `#equipment` — SK dealership iron benchmarks + moderated Equipment & Custom Services Directory + business registration & listing reporting.
7. `#grants` — Filterable SK & Federal grants/programs database (SCIC, Sustainable CAP, FRWIP, SWEAP) + AI eligibility helper.
8. `#events` — 90-day Saskatchewan ag events & auction mart schedules.
9. `#websites` — Verified official Saskatchewan & Canadian agriculture portals.
10. `#subscribe` — Account sign-in/sign-up (Google One-Tap OAuth + PBKDF2 password accounts) & CASL unsubscribe.
11. `#archive` — Immutable past weekly editions (`data/editions.json` index `1+`).
