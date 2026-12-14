# Baler Twine — Saskatchewan Farm Weekly

**Live Website:** [https://baler-twine.pages.dev/](https://baler-twine.pages.dev/)

An automated weekly web application built specifically for Saskatchewan mixed farms (grains, oilseeds, pulses, and cattle/livestock). Designed with semantic HTML5, Vanilla CSS, and Vanilla JavaScript to run cleanly on Cloudflare Pages, desktop, and mobile devices.

## Key Features
- **Permanent Paper Mode UI**: Clean, high-contrast `#FAF8F3` parchment / crisp `#FFFFFF` surface editorial layout with a compact sticky soil-zone/operation filter bar and clean print-ready brief layout (`Print / Save Brief`).
- **Direct Claim, Price & Main Website Links**: Every ticker value, market bid, fertilizer quote, rebate promo, cattle benchmark, policy alert, grant, and checklist task links directly to its verified official Saskatchewan/Canadian source (plus a categorized **Main Websites Directory**).
- **Farm Profile Personalizer**: Filter **Operation Focus** (`Mixed Farm`, `Grain & Pulses`, `Cattle & Forage`) and **SK Soil Zone** (`Brown (SW)`, `Dark Brown (Central)`, `Black (NE/NW)`) with state persisted in `localStorage`.
- **SK Equipment Prices by Dealership & Province Range**: Province-wide CAD Low / Average / High pricing across 10 machinery classes paired with a searchable, filterable **Saskatchewan Dealership Inventory Table** covering Brandt Agriculture, Pattison Agriculture, South Country Equipment, Redhead / E. Bourassa, Rocky Mountain Equipment, Young's Equipment, Western Sales, Nelson Motors, and Canada West Harvest Centre.
- **Soil-Zone Land & Machinery Rental Rates**: Transacted Brown (`$55–$75/ac`), Dark Brown (`$75–$105/ac`), and Black (`$95–$135/ac`) cultivated cash rents, Crown grazing (`$10.50/AUM`), and SK Ministry of Agriculture 2026–2027 Machinery Custom & Bare Rental Rates plus an interactive **Deal Checker**.
- **DTN Fertilizer Baselines & 2027 Soil-Zone Profit Simulator**: Converts U.S. retail fertilizer quotes to estimated Western Canada CAD/metric tonne (`CAD/t`) alongside interactive break-even math and Urea/MAP barter ratios.
- **Productive Weekly Checklist & Calculators**: Interactive Monday–Friday checklist seeded with 8 weekly tasks, `localStorage` persistence, `+ Add Task`, and live calculators for Grain Carry, 2027 Break-Even Margin, Cash Prepay, and Equipment/Rent Deal Checking.

## Files & Structure
- `index.html` — Streamlined editorial Paper layout, dealership & rental tables, calculators, profit simulator, and Main Websites directory
- `styles.css` — Permanent Paper Mode `#FAF8F3` design tokens, sticky filter bar, responsive sticky-column tables, and `@media print` brief layout
- `app.js` — `data/weekly-issue.json` & `data/editions.json` loader with inline fallback, profile personalizer, dealership filter/search, live calculators, and persistent checklists
- `data/weekly-issue.json` — Current weekly issue metadata, weather alert, and grain/cattle/fertilizer/rent datasets
- `data/editions.json` — Weekly edition archive starting with Issue #1 (`2026-12-10` — Week of December 10, 2026)
- `scripts/publish_edition.py` — Atomic validator & publisher that prepends each Monday's weekly issue into `data/editions.json`, syncs SEO metadata, and builds the standalone HTML bundle
- `assets/baler-twine-logo.png`, `assets/baler-twine-og.jpg` — Custom Baler Twine brand logo and social preview artwork
- `assets/hero-prairie.jpg` — Custom golden-hour Saskatchewan prairie landscape photograph
- `_headers`, `sitemap.xml`, `robots.txt`, `LICENSE` — Cloudflare Pages security/caching headers, search engine indexing, and proprietary rights files

## Weekly Update Cadence
Editions are published and verified on a recurring schedule every **Monday at 7:00 AM Saskatchewan time (`America/Regina`, CST year-round)** with daily market and weather verification checks so `data/weekly-issue.json`, `data/editions.json`, and live Cloudflare Pages stay current automatically.

## Copyright & Proprietary Notice
Copyright © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved. See [`LICENSE`](./LICENSE) for full proprietary terms covering source code, visual assets, layout, and original editorial compilation.
