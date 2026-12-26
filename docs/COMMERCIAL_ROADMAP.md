# BALER AI — Commercialization & Product Roadmap

**Status:** Monetization architecture is built and dormant (`SUBSCRIPTION_TIERS_ENABLED = false`, `LIVE_PAYMENTS_ENABLED = false`, `PLANS_UI_ENABLED = false`) per owner instruction. No live charges or paywalls are active.

---

## 1. Freemium Architecture Ready to Activate (`functions/api/subscriptions.js`)

| Tier | Intended Producer Value | Proposed Test Pricing *(Unvalidated Experiments)* |
|---|---|---|
| **Free Account (Always Open)** | Weekly SK agricultural intelligence, public markets & weather (4-hour HD radar), basic Crop Intelligence, basic Break-Even calculator, public grants directory, limited daily AI queries (`15/day`) | `$0/mo` |
| **BALER AI Premium (Pro)** | Personalized multi-plot Farm Profiles, Full Economic Break-Even & Risk Simulator (Tornado), 5/10-Year NPV Rotation, 12-Month LOC Cash Flow, Machinery PV, expanded AI queries (`200/day`), saved scenario library, PDF/CSV farm reports | Test cohorts at **`$19/mo`**, **`$29/mo`**, and **`$49/mo`** *(proposed experiments, not established market prices)* |
| **B2B / Agronomy & Business** | Verified directory profile (equipment, custom applicators, agronomists, grain haulers), authorized multi-client report generation, listing management & privacy-safe aggregate analytics (zero individual producer financial exposure) | Custom annual / per-seat pilot |

---

## 2. Commercial Integrity Rules
1. **Strict Separation of Sponsored Listings & Independent Economics:** Directory listings or dealer sponsorships MUST NEVER influence fertilizer comparisons, break-even calculations, or AI recommendations.
2. **Producer Data Sovereignty:** Individual farm financials (`farms:<email>`, `scenarios:<email>`) are never sold or exposed to commercial partners or advertisers.
3. **Commercial Analytics Foundation:** Privacy-conscious telemetry (`/api/track`, `fetch_subscribers.py --analytics`, `/api/admin`) tracks active sessions, tab adoption, calculator runs, saved scenarios, and AI engagement to measure product-market fit before turning on Stripe/Paddle checkout.

---

## 3. Prairie Expansion Roadmap (Post-Saskatchewan Validation)
1. **Phase A (Current — Saskatchewan Core):** Deepen SK producer activation via Build My Farm Profile + Per-Plot Fertilizer Studio + Financial Risk Simulator.
2. **Phase B (Billing Pilot):** Enable Stripe Checkout behind `LIVE_PAYMENTS_ENABLED=true` & `PLANS_UI_ENABLED=true`, run A/B pricing test (`$19`/`$29`/`$49/mo`), and activate Cloudflare D1 relational storage.
3. **Phase C (Canadian Prairies Expansion):** Add Alberta Agriculture & Manitoba Agriculture Crop Planning Guides, regional soil zones (Peace River, Parkland, Red River Valley), and provincial crop insurance/grant feeds (AFSC, MASC).
