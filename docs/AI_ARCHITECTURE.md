# BALER AI — 4-Layer Decision-Support AI Architecture

**Endpoint:** `POST/GET /api/ai-chat` (`functions/api/ai-chat.js`)  
**Primary Model:** Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) with provider-independent OpenAI / Gemini / Anthropic / Deterministic fallback abstraction.

---

## 1. Layered Decision-Support Architecture (Directive §6)

1. **LAYER 1 — VERIFIED DATA & USER CONTEXT:**
   - Full current + historical `data/editions.json`, `data/history/markets_history.json`, `data/history/weather_history.json`, and 62-chunk `data/rag_index.json` (carrying `sourceName`, `url`, `publishedDate`, `retrievedAt`, `isCurrent`, `verificationStatus`).
   - Privacy-filtered farm context (`sanitizeFarmContext()`): includes ONLY fields the farmer explicitly enabled via `aiSharing` checkboxes (including per-plot `plots[]`, `blendMode`, `residualNLbAc`, `fieldMoisture`, `applicationMethod`, and `estFertCostPerAc`). Never claims to have analyzed an unauthorized profile.
2. **LAYER 2 — DETERMINISTIC ECONOMIC ENGINE (`globalThis.BalerEconomics`):**
   - Compiled directly from `/src/economics/*` into `_worker.js` by `scripts/deploy_cloudflare.py`.
   - Automatically dispatches real deterministic tools before LLM synthesis:
     - `financial_risk_simulator`: multi-factor shocks (e.g., *"+12% fertilizer and -$1.00/bu canola"*, interest-rate changes, yield drops)
     - `crop_breakeven_calculator`: multi-tier Cash Variable / Full Economic break-even & margin
     - `marginal_nitrogen_economics`: reconciled Dec 16 DTN unit nutrient costs (`$/lb N`, `$/kg N`, `$/lb P2O5`, `$/lb elemental P`) & break-even yield response
     - `machinery_own_vs_rent`: PV of ownership vs rental & separate cash debt service
     - `monthly_cash_flow_simulator`: 12-month LOC impact of delayed grain deliveries
3. **LAYER 3 — NATURAL-LANGUAGE AI INTERFACE & CONSENT-GATED UPDATES:**
   - Multi-turn conversation memory, conversation history (`ai_convs:<email>`), copyable answers, structured calculation tables, suggested follow-ups.
   - Consent-gated farm profile parser (`extractProfileUpdateProposal` / `proposedProfileUpdate`): parses plot acres, exact `lb/ac` product rates, `%` blends, and old-school `N-P-K-S`, displaying a Confirmation Card (`.bai-consent-card`) and mutating farm storage ONLY after explicit user consent.
4. **LAYER 4 — SOURCE VERIFICATION & SAFETY GUARDRAILS:**
   - Strict no-fabrication refusal on unsupported topics (`"no verified source document... will not fabricate"`).
   - Health Canada PMRA chemical safety guard blocking chemical mixing/application rates and linking directly to `pr-rp.hc-sc.gc.ca`.
   - Prompt-injection & SQLi blocker logged to `logs:ai_events`.
   - Single prominent global footer AI accuracy & legal disclaimer (`#bai-global-legal-disclaimer`) referring producers to licensed Professional Agrologists (P.Ag.) and independent verification.
