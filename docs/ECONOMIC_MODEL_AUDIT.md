# BALER AI — Economic Model Audit (`Phase Zero`)

**Audit Date:** 2026-12-26  
**Audited Code:** `lib/economics.js` (520 lines), `data/editions.json` (`cropBudgets`), `app.js` (legacy SK Crop Budget Simulator), `lib/baler-ai.js` (`#economics` UI), `functions/api/ai-chat.js` (inline deterministic helpers).

---

## 1. Arithmetic Verification of Published Canola Example

Located in `data/editions.json` (`cropBudgets.crops[0].zones.dark_brown`) and rendered in `#inputs` (`index.html:2119-2154`):
- **Inputs:** `Acres = 640`, `Yield = 42 bu/ac`, `Price = $16.09/bu`
- **Cost Breakdown in `cropBudgets`:** `Seed $85 + Fertilizer $132 + Chemical $75 + Other Variable $98 = $390/ac` variable + `Fixed $165/ac` = **`$555/ac` total**.

| Metric | Formula | Exact Result | Published Rounded Display | Status |
|---|---|---|---|---|
| **Gross Revenue / ac** | `42 × $16.09` | `$675.78/ac` | `$676/ac` | Verified exact |
| **Total Production Cost / ac** | `$390 + $165` | `$555.00/ac` | `$555/ac` | Verified exact |
| **Break-Even Price / bu** | `$555.00 ÷ 42` | `$13.2143/bu` | `$13.21/bu` | Verified exact |
| **Break-Even Yield (bu/ac)** | `$555.00 ÷ $16.09` | `34.4935 bu/ac` | `34.49 bu/ac` | Verified exact |
| **Net Margin / ac** | `$675.78 − $555.00` | `$120.78/ac` | `$121/ac` | Verified exact |
| **Whole-Farm Margin (640 ac)** | `$120.78 × 640` | `$77,299.20` | `$77,299` | Verified exact |

### Critical Economic Completeness Finding
While the arithmetic reconciles exactly, **`$555/ac` is a partial planning-guide budget**, NOT guaranteed full economic cost for every farm:
1. It collapses **fuel, repairs, crop insurance, custom application, operating interest, drying/storage, trucking, and marketing** into a single `$98/ac` `otherVar` bucket.
2. It collapses **machinery ownership depreciation, land rent, owned-land opportunity cost, and unpaid operator/family labour** into a single `$165/ac` `fixed` bucket.
3. Calling `$120.78/ac` "Net Margin" without explicitly distinguishing **Cash Operating Margin** (revenue minus cash variable costs), **Accounting / Net Cash Margin** (minus cash fixed costs), and **Full Economic Profit** (also deducting imputed owned-land opportunity cost & unpaid family labour) risks overstating true economic profit.

---

## 2. Module-by-Module Formula Audit (`lib/economics.js`)

| Module | Current Formula Coverage | Audited Omissions & Risks | Required Upgrade (`src/economics/`) |
|---|---|---|---|
| **A. Crop Break-Even** (`calculateCropBreakEven`) | 9 inputs, operating margin, 3×3 yield×price grid | Missing repairs, custom application, owned-land opportunity cost, unpaid labour, interest, drying/storage, freight/marketing, ROIC; no Cash vs Accounting vs Full Economic margin separation; no duplicate-expense guard | `src/economics/crop-profitability/index.js` with full 16-item cost taxonomy, 3 profit layers, owned vs rented land, unpaid labour imputation, double-counting warning, and exact Canola 640-ac regression test |
| **B. Fertilizer Economics** (`calculateFertilizerEconomics`) | 6 products (`urea`, `uan`, `map`, `dap`, `ams`, `potash`) + custom; `$/lb` N-P-K-S & `$/ac` | Missing `$/kg` metrics; treats `P2O5` as `P` and `K2O` as `K` without distinguishing elemental `P` (`×0.4364`) & elemental `K` (`×0.8301`); missing `NH3 (82-0-0)`, `ESN`, `MESZ`, `Elemental S`; omits transport/handling/blending/application costs; no equal-nutrient-target comparison; no blend percentage validation (`sum > 100%` not flagged); **no Fertilizer ROI Marginal Response model** | `src/economics/fertilizer/index.js` with guaranteed analyses, `$/kg` & `$/lb`, `P2O5` vs elemental `P` & `K2O` vs elemental `K`, delivery/application fees, equal-target comparison, blend validation, agronomic caveats, AND separate `calculateFertilizerRoi` marginal response model (hypothetical user-defined response curves, never fabricated) |
| **C. Crop Rotation** (`calculateCropRotation`) | Single-year multi-crop weighted summary + ±15% yield scenario | No 5-year or 10-year horizon, no discount rate / NPV, no cumulative profitability, no alternative sequence comparison, no transparent agronomic effect switches | `src/economics/crop-rotation/index.js` with 5-yr & 10-yr multi-year projection, NPV discounting, cumulative & average returns, yield/price sensitivity, and sequence comparison |
| **D. Machinery Own vs Rent** (`calculateMachineryOwnVsRent`) | Straight-line depreciation + avg investment interest + maintenance/insurance/storage + single operating unit cost | Omits down payment, explicit financing principal vs economic capital cost separation (to prevent double-counting), fuel vs labour breakdown, downtime cost, present value (PV) of ownership, dual per-acre & per-hour output, and 4-driver sensitivity | `src/economics/machinery/index.js` with strict separation of loan principal from economic financing cost, PV of ownership, fuel/labour/downtime, break-even utilization, and 4-driver sensitivity |
| **E. Farm Cash Flow** (`calculateFarmCashFlow`) | 4 quarterly periods (`Q1–Q4`) with fixed SK weights | Too aggregated: omits monthly (Jan–Dec) timing, livestock receipts, government payments, payroll, operating line of credit (LOC) interest & peak utilization, machinery capex, taxes, shortfall month count, and Base/Optimistic/Adverse scenarios | `src/economics/cashflow/index.js` with 12-month monthly model, LOC utilization & monthly interest, peak financing need, shortfall months, Base/Optimistic/Adverse cases, plus CSV & printable PDF export |
| **F. Financial Risk & Stress Simulator** | **Missing** | No unified multi-factor stress testing or Tornado sensitivity chart | `src/economics/sensitivity/index.js` with Base/Optimistic/Adverse/User-Defined 8-driver shocks, Tornado impact chart, working-capital impact, and illustrative-scenario disclaimer |
| **G. Validation & Units** | Inline `nonNeg()` helper | No centralized input validation errors/warnings, invalid negative/zero/extreme checks, or unit/currency conversion helpers | `src/economics/validation/index.js` with strict validation, warnings, unit conversions (`t <-> short ton <-> lb <-> kg`, `P2O5 <-> P`, `K2O <-> K`, `USD <-> CAD`), and double-counting detection |
