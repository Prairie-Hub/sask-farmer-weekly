# BALER AI — Economic Calculation Methodology

**Engine Version:** `src/economics/` Modular Deterministic Suite (bundled to `lib/economics.js` & `_worker.js`)  
**Rule:** All financial and agronomic math is computed deterministically by unit-tested functions — AI NEVER fabricates or guesses financial outputs.

---

## 1. Unit & Stoichiometric Constants (`src/economics/validation/index.js`)
- `LB_PER_METRIC_TONNE = 2204.62262`
- `KG_PER_METRIC_TONNE = 1000`
- `LB_PER_KG = 2.20462262`
- `SHORT_TON_TO_METRIC_TONNE = 1.10231131`
- `P2O5_TO_ELEMENTAL_P = 0.4364` (atomic weight ratio `2P / P2O5`)
- `K2O_TO_ELEMENTAL_K = 0.8301` (atomic weight ratio `2K / K2O`)
- `CAD/metric tonne = USD/short ton × FX_USDCAD × 1.10231131`

---

## 2. Crop Profitability & Multi-Tier Break-Even (`src/economics/crop-profitability/index.js`)
- `Gross Revenue / ac = Expected Yield × Expected Price`
- `Cash Variable Costs / ac = Seed + Fertilizer + Crop Protection + Fuel + Repairs + Custom Application + Crop Insurance + Operating Interest + Drying/Storage + Transportation + Marketing + Other`
- `Cash Fixed Costs / ac = Machinery Ownership + Paid Labour + Effective Cash Land Rental`
- `Imputed Economic Costs / ac = Effective Owned-Land Opportunity Cost + Unpaid Operator/Family Labour`
- **Three Distinct Profit Layers:**
  1. `Cash Operating Margin / ac = Gross Revenue − Cash Variable Costs`
  2. `Accounting Net Cash Return / ac = Gross Revenue − (Cash Variable + Cash Fixed)`
  3. `Full Economic Margin / ac = Gross Revenue − (Cash Variable + Cash Fixed + Imputed Economic Costs)`
- **Break-Even Prices & Yield:**
  - `Operating Break-Even Price = Cash Variable Costs / Yield`
  - `Accounting Break-Even Price = (Cash Variable + Cash Fixed) / Yield`
  - `Full Economic Break-Even Price = Full Economic Cost / Yield`
  - `Break-Even Yield = Full Economic Cost / Expected Price` (returns `null` when price = `0`)
  - `ROIC (%) = (Full Economic Margin / ac ÷ Invested Capital / ac) × 100`
- **Reference Reconciliation (640 ac SK Dark Brown Canola):**
  `42 bu/ac × $16.09/bu = $675.78/ac` revenue; `$390/ac` variable + `$165/ac` fixed = `$555.00/ac` cost; Full BE = `$13.21/bu` (`$555 ÷ 42`); Net Margin = `$120.78/ac`; Whole-Farm = `$77,299.20`.

---

## 3. Fertilizer Nutrient-Cost Intelligence & Marginal ROI (`src/economics/fertilizer/index.js`)
- `Delivered Cost / t = Product Price / t + Transport & Handling / t + Blending / t`
- `Cost / kg Product = Delivered Cost / t ÷ 1000`
- `Cost / kg Nutrient = Delivered Cost / t ÷ (1000 × Nutrient% / 100)`
- `Cost / kg Elemental P = Cost / kg P2O5 ÷ 0.4364`
- `Cost / kg Elemental K = Cost / kg K2O ÷ 0.8301`
- `Cost / ac = Application Rate (lb/ac) × (Delivered Cost / t ÷ 2204.62262) + Custom Application ($/ac)`
- **Blend Consistency:** Rejects any single product where `N + P2O5 + K2O + S > 100%` and flags any `%`-mode blend where component shares do not sum to `100% ± 0.5%`.
- **Marginal Fertilizer ROI (`calculateFertilizerRoi`):**
  - `Marginal Cost / ac = Extra Nutrient (lb/ac) × Nutrient Cost ($/lb) + Extra Application ($/ac)`
  - `Break-Even Yield Gain (bu/ac) = Marginal Cost / ac ÷ Expected Crop Price ($/bu)`
  - `Net Incremental Return / ac = (User Hypothetical Yield Gain × Crop Price) − Marginal Cost / ac`
  - Explicitly labelled **HYPOTHETICAL USER-DEFINED RESPONSE SCENARIO**; never fabricates local agronomic yield curves.

---

## 4. Multi-Year Crop Rotation Economics (`src/economics/crop-rotation/index.js`)
- Supports **5-year** and **10-year** (configurable 1–20 yr) sequences cycling through entered crops.
- `Year t Net Return / ac = (Effective Yield_t × Price_t) − Effective Variable_t − Fixed_t`
- `Year t Discounted NPV / ac = Net Return_t ÷ (1 + r)^t`
- Cumulative Net, Cumulative NPV, Annualized Averages, and `-15% Yield` / `-10% Price` stress totals.
- Agronomic rotation effects (e.g., Pulse N Credit or Back-to-Back Canola yield risk) default strictly to `0` unless explicitly configured by the user.

---

## 5. Machinery Ownership vs Custom Rental (`src/economics/machinery/index.js`)
- **Economic Capital Cost (Zero Double-Counting):**
  - `Annual Depreciation = (Purchase Cost − Salvage Value) ÷ Useful Life`
  - `Annual Financing / Opportunity Cost = ((Purchase Cost + Salvage Value) ÷ 2) × Interest Rate`
  - `Total Annual Ownership = Depreciation + Financing Cost + Repairs/Maint + Insurance + Storage + Downtime + (Operating $/unit × Annual Usage)`
- **Cash-Flow Debt Service (Reported Separately):**
  - `Annual Loan Payment = Financed Principal × r ÷ (1 − (1 + r)^(-Term))`
  - Loan principal is NEVER added on top of depreciation.
- **Present Value (PV) over Useful Life:**
  - `PV(Ownership) = Purchase Cost + PV_Annuity(Annual Cash Fixed & Operating) − Salvage ÷ (1 + d)^Life`
  - `PV(Rental) = PV_Annuity(Annual Custom Rental)`
- **Break-Even Utilization:** `(Total Annual Fixed Ownership − Rental Fixed Fee) ÷ (Custom Rate − Operating $/unit)`.

---

## 6. 12-Month Farm Cash Flow (`src/economics/cashflow/index.js`) & Risk Simulator (`src/economics/sensitivity/index.js`)
- Models all 12 calendar months (`Jan–Dec`) using Saskatchewan seasonal cash-timing weights summing strictly to `1.00`, supporting `0–6` month grain delivery delays, monthly Operating LOC interest (`|priorNegativeCash| × LOC_Rate / 12`), peak LOC requirement, and shortfall month tracking.
- Risk Simulator evaluates **BASE**, **OPTIMISTIC**, **ADVERSE**, and **USER-DEFINED** cases across 8 drivers and ranks single-factor whole-farm swings descending in a Tornado sensitivity chart (explicitly disclosed as illustrative stress scenarios, not statistical probabilities).
