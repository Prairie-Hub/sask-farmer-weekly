# Baler Twine / BALER AI — Future Plans & Product Roadmap

> **Last Updated:** 2026-12-31  
> **Status:** Active Planning Log (sequenced by founder priority)  
> **Mirrored Locations:** GitHub (`future_plans/FUTURE_PLANS.md`) & Google Drive (`Bailertwine/Future Plans/FUTURE_PLANS.md`)

---

## Priority 1 — Supply-Managed Sectors Rollout (Next Major Milestone)
Expand Baler Twine beyond Saskatchewan grain, pulse, oilseed, and beef enterprises into Canadian / Saskatchewan supply-managed agriculture:
- **Target Sectors & Boards:**
  - **Dairy:** SaskMilk / Western Milk Pool (butterfat/kg pricing, quota valuation, quota lease/transfer tracking, barn utilization, Income Over Feed Cost [IOFC])
  - **Broiler Chicken & Turkey:** Chicken Farmers of Saskatchewan (CFS) & Turkey Farmers of Saskatchewan (cycle quota kg, live-weight pricing, chick + feed conversion break-evens)
  - **Table & Hatching Eggs:** SaskEgg (hen quota, dozen-egg grading/pricing, pullet & layer ration break-evens)
- **Platform Capabilities to Build:**
  - Supply-managed enterprise sleeve inside **Farm Portfolio** (quota holdings, cycle/daily production, ration inputs, barn/debt financing)
  - Dedicated **Supply-Managed Economics Calculators** (IOFC, feed-cost sensitivity, quota expansion ROI / cash-flow impact)
  - **Baler AI Grounding & Official Links:** Verified provincial board pricing benchmarks, quota exchange rules, biosecurity/animal-welfare reference guides, and direct official board application/portal links

---

## Priority 2 — Quarter-Level Land Location (SK LLD) & Agronomy App Integrations *(Lined up after Supply Management rollout)*

### 2A. Saskatchewan Land Location Details (LLD + RM # + GPS)
- **Data Fields (per plot in `Farm Portfolio`, optional):**
  - Saskatchewan Legal Land Description (`QTR-SEC-TWP-RGE-MER`, e.g., `NW 14-36-05 W3`)
  - Rural Municipality (RM name & number, e.g., `RM #344 Corman Park`)
  - Field centroid GPS coordinates (`lat`, `lon`) with automatic **SK Township Grid (ATS) ↔ GPS** conversion
  - Ownership & lease details per quarter (`Owned` vs. `Rented $/ac`)
- **Features Unlocked by Quarter-Level Location:**
  - Quarter-specific **ERA5-Land historical rain, snow, and Growing Degree Days (GDD)** (critical for dry-summer herbicide carryover risk on specific fields)
  - Automatic **Soil Zone** (Brown / Dark Brown / Black / Grey) and **RM** assignment
  - Pre-formatted Legal Land Descriptions ready for **SK Water Security Agency (WSA) wetland drainage applications** and custom spray work orders
- **Non-Negotiable Privacy Guardrails:**
  - Optional per field (never required to use Baler Twine)
  - Strictly private to the signed-in farmer's session-protected account (`KV` isolated)
  - Never exposed in community price sharing (community benchmarks remain anonymized to broad Soil Zone / Region)

### 2B. Agronomy & Precision-Ag App Integrations (Auto-Populate Farm Portfolio)
- **Stage 1 — Universal Farm File Importer (Works with Nutrien Echelon & Every Retail App on Day 1):**
  - Because **Nutrien Echelon**, **FCC AgExpert**, **Croptimistic SWAT**, and **Decisive Farming (TELUS)** are closed retail platforms without public third-party APIs, give farmers a 1-click **"Drop Your Farm Files"** importer supporting:
    - Field boundaries (`.zip` Shapefiles, `.kml`, `.geojson`) → auto-extracts acres, GPS centroid, SK LLD, and RM #
    - Echelon / SWAT / lab soil-test & variable-rate prescription **PDFs** → extracts N-P-K-S, pH, OM%, and blend rates
    - As-applied seeding, fertilizer, spray, and yield **CSV exports** → populates actual crops, yields, fertility costs, and spray history (enabling automatic next-year re-cropping carryover alerts)
  - **Consent-First UX:** Show a structured preview card (*fields, acres, crops, rates detected*) requiring explicit farmer confirmation before updating `Farm Portfolio`.
- **Stage 2 — Live OAuth2 Sync (Open Precision-Ag APIs):**
  - **John Deere Operations Center API** (free developer portal, OAuth2) — 1-click live sync of field boundaries, seeding varieties, as-applied fertilizer/chemical passes, and harvest yields
  - Evaluate **Climate FieldView** and **CNH FieldOps / Raven Slingshot** partner APIs based on farmer demand

---

## Priority 3 — Growth, Data Moats & Monetization Backlog
- **Crowdsourced Farmer Input Price Network:** Expand anonymized farmer-submitted fertilizer and chemical quotes to build a Saskatchewan price-history database that breaks retail information asymmetry and enables seasonal input price-behavior forecasting.
- **Mobile App Packaging:** Evaluate installable PWA (fastest, zero App Store gatekeeping) vs. Capacitor iOS/Android wrapper once user base scales, adding optional push alerts for ECCC severe weather warnings and local cash-bid targets.
- **Stripe Subscriptions & Billing Activation:** Backend billing, webhooks, customer portal, and automatic Canadian tax are built and verified in safe-mode (`SUBSCRIPTION_TIERS_ENABLED = false`, `LIVE_PAYMENTS_ENABLED = false`, `PLANS_UI_ENABLED = false`). Flip live only after customer beta validation.
- **Official Application Portal Links Expansion:** Expand the in-chat clickable **"Official Application & Portal Links"** pattern (launched with 6 verified SK WSA wetland drainage links) to SCIC Crop Insurance, AgriStability / AgriInvest, FRWIP water infrastructure grants, and APP cash-advance portals.
- **Ongoing Regulatory Compliance:** Maintain strict adherence to Saskatchewan's *Agrologists Act* (Baler AI always identifies strictly as an AI farm information/planning tool, never an agrologist, P.Ag., or licensed advisor) and Health Canada PMRA label verification reminders.
