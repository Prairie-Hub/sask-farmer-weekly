# Prairie Dispatch — Saskatchewan Farm Weekly

**Live Website:** [https://prairie-hub.github.io/sask-farmer-weekly/](https://prairie-hub.github.io/sask-farmer-weekly/)

An auto-updating, zero-build static web application built specifically for Saskatchewan mixed farms (grains, oilseeds, pulses, and cattle/livestock). Designed with semantic HTML5, Vanilla CSS, and Vanilla JavaScript to run cleanly on GitHub Pages, desktop, and mobile devices.

## Key Features
- **Farm Profile Personalizer**: Filter **Operation Focus** (`Mixed Farm`, `Grain & Pulses`, `Cattle & Forage`) and **SK Soil Zone** (`Brown (SW)`, `Dark Brown (Central)`, `Black (NE/NW)`) with state persisted in `localStorage`.
- **60-Second Calls Board**: Plain-English weekly market, cattle/LPI, fertilizer, weather, and deadline action cards prioritized for your farm focus.
- **Saskatchewan Weather & Soil Moisture Outlook**: Environment Canada active storm alerts, four soil-zone forecast cards, Strong El Niño winter outlook, and AAFC/SK topsoil moisture carry-in.
- **DTN Fertilizer Baselines & 2027 Soil-Zone Profit / Barter Simulator**: Converts U.S. retail fertilizer quotes to estimated Western Canada CAD/metric tonne (`CAD/t`) alongside interactive break-even prices (`$/bu` and `$/lb`), SCIC 2026 insured base comparisons, net margin per acre, and Urea/MAP barter ratios.
- **Persistent Weekly Checklist & Calculators**: Interactive Monday–Friday action checklist, grain Carry vs. Prime Interest calculator, and input Cash Prepay vs. Financing calculator.
- **Issue Archive & Markdown Importer**: Switch between published editions or click **+ Add Edition** in the header to paste a custom Markdown briefing or import/export `editions.json`.

## Files & Structure
- `index.html` — Responsive editorial layout, interactive desks, weather outlook, 2027 profit simulator, Saskatchewan resource directory, and importer/scheduler dialogs
- `styles.css` — Light wheat-paper editorial theme + warm dark cab-mode theme + print stylesheet
- `app.js` — Cache-busted `data/editions.json` loader, profile personalizer, simulator math, XSS-safe Markdown parser, persistent checklists, and archive JSON export
- `data/editions.json` — Weekly edition archive starting with Issue #1 (`2026-12-10` — Week of December 10, 2026)
- `scripts/publish_edition.py` — Atomic stdlib validator & publisher that prepends each Monday's new weekly issue into `data/editions.json` and builds the standalone HTML bundle
- `assets/hero-prairie.jpg` — Custom golden-hour Saskatchewan prairie landscape photograph
- `.nojekyll` — Disables Jekyll processing on GitHub Pages

## Publishing on GitHub Pages
Live website URL:
- `https://prairie-hub.github.io/sask-farmer-weekly/`

1. Push the `main` branch of this repository to GitHub (`Prairie-Hub/sask-farmer-weekly`).
2. Open **Settings → Pages** in the GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**, pick **`main`** and **`/ (root)`**, and save.

## Automatic Weekly Updates
Scheduled updates (`Trigger ID: f6c2b0b7-3cc6-5a98-802c-0a15a7e286d5`) run every **Monday at 7:00 AM Saskatchewan time (`America/Regina`, CST year-round)**:
1. Gathers live Saskatchewan grain/pulse cash bids, Canfax/SK auction cattle prices, SCIC LPI windows, Environment Canada weather/soil moisture alerts, DTN fertilizer CAD/t baselines, upcoming deadlines, and 2027 input promotions.
2. Validates and prepends the new weekly issue into `data/editions.json` via `python3 scripts/publish_edition.py /tmp/new_edition.json` while keeping all prior editions accessible in the header **Issue Switcher**.
3. Commits and pushes `data/editions.json` to `main` so GitHub Pages updates automatically.
