# Bale Twine — Saskatchewan Farm Weekly

**Live Website:** [https://prairie-hub.github.io/sask-farmer-weekly/](https://prairie-hub.github.io/sask-farmer-weekly/)

An automated weekly web application built specifically for Saskatchewan mixed farms (grains, oilseeds, pulses, and cattle/livestock). Designed with semantic HTML5, Vanilla CSS, and Vanilla JavaScript to run cleanly on GitHub Pages, desktop, and mobile devices.

## Key Features
- **Permanent Paper Mode UI**: Clean, high-contrast `#FAF8F3` parchment / crisp `#FFFFFF` surface editorial layout locked by default with zero theme-switch, print, or prompt clutter.
- **Direct Claim, Price & Main Website Links**: Every ticker value, market bid, fertilizer quote, rebate promo, cattle benchmark, policy alert, grant, and checklist task links directly to its verified official Saskatchewan/Canadian source (plus a categorized **Main Websites Directory**).
- **Farm Profile Personalizer**: Filter **Operation Focus** (`Mixed Farm`, `Grain & Pulses`, `Cattle & Forage`) and **SK Soil Zone** (`Brown (SW)`, `Dark Brown (Central)`, `Black (NE/NW)`) with state persisted in `localStorage`.
- **SK Equipment Prices by Dealership & Province Range**: Province-wide CAD Low / Average / High pricing across 10 machinery classes paired with a searchable, filterable **Saskatchewan Dealership Inventory Table** covering Brandt Agriculture, Pattison Agriculture, South Country Equipment, Redhead / E. Bourassa, Rocky Mountain Equipment, Young's Equipment, Western Sales, Nelson Motors, and Canada West Harvest Centre.
- **Soil-Zone Land & Machinery Rental Rates**: Transacted Brown, Dark Brown, and Black cultivated cash rent lows/averages/highs (ExtrAcre & FCC), Crown grazing (`$10.50/AUM`), and SK Ministry of Agriculture 2026–2027 Machinery Custom & Bare Rental Rates plus an interactive **Deal Checker**.
- **DTN Fertilizer Baselines & 2027 Soil-Zone Profit Simulator**: Converts U.S. retail fertilizer quotes to estimated Western Canada CAD/metric tonne (`CAD/t`) alongside interactive break-even math and Urea/MAP barter ratios.
- **Productive Weekly Checklist & Calculators**: Interactive Monday–Friday checklist with 1-click task execution links and a **Hide Done** focus filter, grain Carry vs. Prime Interest calculator, and Cash Prepay vs. Financing calculator.

## Files & Structure
- `index.html` — Streamlined editorial Paper layout, dealership & rental tables, calculators, profit simulator, and Main Websites directory
- `styles.css` — Permanent Paper Mode `#FAF8F3` design tokens and responsive card/table styling
- `app.js` — Cache-busted `data/editions.json` loader, profile personalizer, dealership filter/search, deal checkers, and persistent checklists
- `data/editions.json` — Weekly edition archive starting with Issue #1 (`2026-12-10` — Week of December 10, 2026)
- `scripts/publish_edition.py` — Atomic validator & publisher that prepends each Monday's weekly issue into `data/editions.json`, syncs SEO metadata, and builds the standalone HTML bundle
- `assets/bale-twine-logo.png`, `assets/bale-twine-og.jpg` — Custom festive Bale Twine brand logo and social preview artwork
- `assets/hero-prairie.jpg` — Custom golden-hour Saskatchewan prairie landscape photograph
- `.nojekyll`, `sitemap.xml`, `robots.txt`, `LICENSE` — GitHub Pages static serving, search engine indexing, and proprietary rights files

## Weekly Update Cadence
Editions are published and verified on a recurring schedule every **Monday at 7:00 AM Saskatchewan time (`America/Regina`, CST year-round)** with daily market and weather verification checks so `data/editions.json` and live GitHub Pages stay current automatically.

## Copyright & Proprietary Notice
Copyright © 2026 Bale Twine — Saskatchewan Farm Weekly. All Rights Reserved. See [`LICENSE`](./LICENSE) for full proprietary terms covering source code, visual assets, layout, and original editorial compilation.
