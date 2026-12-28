/* © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved. */
(function () {
  'use strict';

  const CANONICAL_SITE_URL = 'https://balertwine.ca/';
  const CHECKS_PREFIX = 'baler_twine_checks_';
  const LEGACY_CHECKS_PREFIX = 'bale_twine_checks_';
  const CUSTOM_TASKS_PREFIX = 'baler_twine_custom_tasks_';
  const LEGACY_CUSTOM_TASKS_PREFIX = 'bale_twine_custom_tasks_';
  const PROFILE_KEY = 'baler_twine_profile_v1';
  const LEGACY_PROFILE_KEY = 'bale_twine_profile_v1';

  // Inline fallback weekly issue so all containers & calculators render immediately on DOMContentLoaded even offline
  const INLINE_WEEKLY_ISSUE = {
    "meta": {
      "id": "2026-12-21",
      "issueNumber": 3,
      "type": "structured",
      "publishedAt": "2026-12-21T13:05:28Z",
      "weekLabel": "Week of December 21, 2026",
      "seasonLabel": "2026/27 Crop Year · Winter Solstice & Year-End Cutoff",
      "headline": "Blizzard Grips SK Highways, ICE Canola Rebounds +$40/t Off Lows, and 10 Days to Dec 31",
      "deck": "Environment Canada winter storm warnings span AB-to-MB with 15–30 cm snow and 60–70 km/h gusts Mon–Tue, ICE Mar canola snapped back +$9.90/t on the week to $784.60/t, DTN urea eased to ~$1,013 CAD/t while MAP ticked up to ~$1,598 CAD/t, and SCIC's Dec 31 cutoff is 10 days away.",
      "heroCaption": "Saskatchewan Mixed-Farm Desk · ECCC blizzard warnings across Central & Southern SK Mon–Tue; ICE Mar canola closed $784.60/t Dec 18 (+$9.90/t WoW); SLS 805-head Dec 15 sale led by $6,000–$7,200 good bred cows.",
      "images": {
        "version": "2026-12-21",
        "season": "Winter Solstice · Holiday Cutoff Week",
        "summary": {
          "path": "./assets/summary-prairie-sk.jpg?v=2026-12-21",
          "theme": "Winter Solstice twilight Saskatchewan farmstead snowdrifts & warm glowing shop lights",
          "alt": "Saskatchewan prairie farmstead at Winter Solstice twilight blue hour with wind-carved snowdrifts beside a spruce shelterbelt and warm glowing farm shop lights"
        },
        "hero": {
          "path": "./assets/hero-prairie.jpg?v=2026-12-21",
          "theme": "Blowing Dec 21 snow sweeping past SK hopper grain bins & red barn under low solstice sun",
          "alt": "Blowing December snow sweeping across a Saskatchewan farmyard past galvanized hopper grain bins and a weathered red barn under low Winter Solstice sunlight"
        },
        "checklist": {
          "path": "./assets/checklist-farm-desk.jpg?v=2026-12-21",
          "theme": "Farmhouse kitchen table year-end ledger, kraft tax folders & coffee by frosted window",
          "alt": "Warm wooden Saskatchewan farmhouse kitchen table at winter dawn with open farm ledger book, brass pen, kraft tax folders, and coffee mug beside a frosted window"
        },
        "weather": {
          "path": "./assets/weather-sk-outlook.jpg?v=2026-12-21",
          "theme": "Dec 21-22 SK winter blizzard blowing snow across rural grid road & snow fences",
          "caption": "Dec 21–22 SK Blizzard (15–30 cm) → Arctic Chill & White Christmas",
          "alt": "Heavy blowing snow drifting across a Saskatchewan rural gravel grid road beside wooden slat snow fences and frosted power poles under a slate-grey blizzard sky"
        },
        "weather_news": {
          "path": "./assets/weather-weekly-news.jpg?v=2026-12-21",
          "theme": "SK canola crush plant & concrete grain silos gleaming in crisp December winter sun",
          "caption": "ICE Canola Rebounds +$40/t Off Lows & 10 Days to Dec 31 Cutoff",
          "alt": "Modern Saskatchewan canola crushing facility and concrete grain storage silos steaming gently in crisp December winter sunlight under a clear prairie sky"
        },
        "markets": {
          "path": "./assets/markets-grain-cattle.jpg?v=2026-12-21",
          "theme": "Snow-dusted SK cattle auction loading chutes & tandem grain truck under winter sky",
          "alt": "Saskatchewan livestock auction mart yard in December winter with snow-dusted wooden cattle loading chutes, steel corrals, and a parked white tandem grain truck"
        },
        "inputs": {
          "path": "./assets/inputs-seeding-sk.jpg?v=2026-12-21",
          "theme": "Heated SK farm shop with stacked 2027 seed totes & bulk fertilizer bins by frosty bay door",
          "alt": "Heated Saskatchewan farm shop interior with stacked white bulk seed totes on pallets beside galvanized fertilizer bins and an open frost-rimmed bay door"
        },
        "equipment": {
          "path": "./assets/equipment-iron-sk.jpg?v=2026-12-21",
          "theme": "Warm-lit SK farm shop interior with articulated 4WD tractor & red tool chests in winter",
          "alt": "Warm-lit Saskatchewan steel farm maintenance shop in winter with a large articulated four-wheel-drive tractor parked beside red rolling tool chests"
        },
        "grants": {
          "path": "./assets/grants-policy-sk.jpg?v=2026-12-21",
          "theme": "Snow-covered SK spruce shelterbelt bordering frozen slough & winter cattle hay paddock",
          "alt": "Snow-covered Saskatchewan spruce and caragana shelterbelt bordering a frozen prairie slough and winter cattle grazing paddock with round hay bales at golden hour"
        },
        "events": {
          "path": "./assets/events-agshow-sk.jpg?v=2026-12-21",
          "theme": "Snowy winter dusk walkway into glowing SK agricultural exhibition & convention centre",
          "alt": "Snow-dusted walkway at winter dusk leading into the glowing glass lobby entrance of a modern Saskatchewan agricultural exhibition and convention centre"
        },
        "websites": {
          "path": "./assets/websites-portals-sk.jpg?v=2026-12-21",
          "theme": "Overhead oak farm desk with market chart tablet, leather notebook, caliper & work gloves",
          "alt": "Overhead view of a rustic oak Saskatchewan farm desk with a tablet showing abstract market trend lines, leather field notebook, brass caliper, and leather work gloves"
        }
      }
    },
    "issue_date": "2026-12-21",
    "boc_policy_rate": {
      "rate": 2.75,
      "bankRate": 3.0,
      "changeBps": 25,
      "asOf": "2026-12-09",
      "nextDecision": "Jan 27",
      "sourceLabel": "Bank of Canada",
      "sourceUrl": "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/"
    },
    "prime_rate": {
      "rate": 4.95,
      "locSpread": 0.5,
      "locRate": 5.45,
      "asOf": "2026-12-16",
      "sourceLabel": "Bank of Canada Prime",
      "sourceUrl": "https://www.bankofcanada.ca/rates/banking-and-financial-statistics/posted-interest-rates-offered-by-chartered-banks/"
    },
    "cad_usd": {
      "usdPerCad": 0.6932,
      "cadPerUsd": 1.4426,
      "asOf": "2026-12-18",
      "sourceLabel": "Bank of Canada FX",
      "sourceUrl": "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/"
    },
    "ice_canola_par": {
      "contract": "Mar '27 (RSH27)",
      "futuresCadTonne": 784.6,
      "futuresCadBu": 17.79,
      "changePct": "+0.73%",
      "skSpotLowBu": 16.1,
      "skSpotHighBu": 16.34,
      "skSpotMidBu": 16.22,
      "asOf": "2026-12-18",
      "sourceLabel": "ICE Futures / Western Producer",
      "sourceUrl": "https://www.producer.com/market-update/ice-review-canola-ends-week-on-firm-footing/"
    },
    "sk_diesel": {
      "retailCadLitre": 1.98,
      "guideFarmCadLitre": 1.257,
      "asOf": "2026-12-11",
      "note": "Dec 11 Kalibrate: Regina $1.91, Saskatoon $1.98 (Brent $84.77, WTI $77.20)",
      "sourceLabel": "SK Fuel Tax",
      "sourceUrl": "https://sets.saskatchewan.ca/rptp/portal/footer/taxinformation/fuel_tax_exemptions"
    },
    "weather_alerts": {
      "active": true,
      "badge": "Winter Storm Warning",
      "severity": "error",
      "asOf": "2026-12-21",
      "headline": "Major SK Winter Storm Mon–Tue (15–30 cm Snow, 60–70 km/h Gusts) → Mid-Week Arctic Chill",
      "triggerSummary": "ECCC Winter Storm Warning · 15–30 cm · Whiteout Hwy 1/11/16 · Wed -20°C",
      "summary": "Updated Dec 21 (ECCC): Winter Storm Warnings stretch across Central and Southern Saskatchewan from the AB border to MB border (Saskatoon, Regina, Swift Current, Moose Jaw, Yorkton, Melfort, Humboldt, Prince Albert; excluding SE corner Weyburn/Estevan). Expect 15–30 cm snow and 60–70 km/h gusts with near-zero visibility on Highways 1, 11, and 16 through Tuesday afternoon before clearing into bitter -15°C to -22°C mid-week cold and a calmer White Christmas.",
      "sourceLabel": "Env. Canada SK",
      "sourceUrl": "https://weather.gc.ca/?alertTableFilterProv=SK"
    },
    "macroTicker": [
      {
        "label": "BoC Policy / Prime",
        "value": "2.75% / 4.95%",
        "note": "Prime 4.95% confirmed Dec 16 · Nov CPI 2.4% (next Jan 27)",
        "tone": "warning",
        "sourceLabel": "Bank of Canada",
        "sourceUrl": "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/",
        "liveKey": "boc_policy"
      },
      {
        "label": "CAD / USD (BoC Dec 18)",
        "value": "0.6932 (1.4426)",
        "note": "+0.0011 Fri · weak loonie supports Prairie export basis",
        "tone": "success",
        "sourceLabel": "Bank of Canada FX",
        "sourceUrl": "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/",
        "liveKey": "cad_usd"
      },
      {
        "label": "ICE Canola / PDQ SK (Dec 18)",
        "value": "$784.60/t · $16.10–$16.34/bu",
        "note": "Mar '27 +$5.70 Fri (+$9.90 WoW, +$40 off Dec 15 low)",
        "tone": "success",
        "sourceLabel": "Western Producer / PDQ",
        "sourceUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-18/"
      },
      {
        "label": "AB Direct Cattle (Canfax Dec 14)",
        "value": "$474.50–$477.50/cwt rail",
        "note": "Live avg ~$285 · U.S. FOB $293 · SLS 805 hd Dec 15",
        "tone": "primary",
        "sourceLabel": "Canfax / ABP Daily",
        "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
      },
      {
        "label": "DTN Urea / MAP (Dec 16 FX Est.)",
        "value": "~$1,013 / ~$1,598 CAD/t",
        "note": "Urea -$18 USD/ton WoW ($637); MAP +1% ($1,005 USD/ton)",
        "tone": "success",
        "sourceLabel": "DTN Fertilizer Index",
        "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher"
      },
      {
        "label": "SCIC LPI & Year-End Cutoff",
        "value": "10 Days to Dec 31",
        "note": "LPI 3 PM–Midnight SK CST · Note Dec 24–25 holiday hours",
        "tone": "error",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/livestock-price-insurance"
      }
    ],
    "topFive": [
      {
        "num": "01",
        "tag": "Urgent Cutoff",
        "title": "10 Days to Dec 31 SCIC Premiums, Claims & Tax Year-End",
        "summary": "With Christmas Eve/Day closures ahead, finalize 2026 SCIC Crop Insurance premium payments, unharvested/yield claims, calendar-year input prepays, and CCA machinery deliveries this week before Dec 31.",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "num": "02",
        "tag": "Blizzard Warning",
        "title": "Major SK Winter Storm Drops 15–30 cm Snow Mon–Tue",
        "summary": "Environment Canada Winter Storm Warnings span AB-to-MB (Saskatoon, Regina, Swift Current, Yorkton, Melfort) with 60–70 km/h gusts and whiteouts on Hwys 1, 11 & 16. Pause grain hauling until Wed clearing.",
        "sourceLabel": "Env. Canada SK",
        "sourceUrl": "https://weather.gc.ca/?alertTableFilterProv=SK"
      },
      {
        "num": "03",
        "tag": "Canola Rebound",
        "title": "ICE Mar Canola Jumps +$40/t Off Dec 15 Lows to $784.60/t",
        "summary": "End-user bargain hunting and +87% WoW weekly exports (153,900 t; YTD 3.5 MMT, +1.0 MMT YoY) lifted PDQ SK spot bids back to $16.10–$16.34/bu with May–Jul carry reaching $16.57–$17.03/bu.",
        "sourceLabel": "ICE Review Dec 18",
        "sourceUrl": "https://www.producer.com/market-update/ice-review-canola-ends-week-on-firm-footing/"
      },
      {
        "num": "04",
        "tag": "Fertilizer Mixed",
        "title": "DTN Urea Eases to ~$1,013 CAD/t; MAP & NH3 Edge Higher",
        "summary": "Dec 16 DTN index saw Urea dip to $637 USD/ton (~$1,013 CAD/t) and DAP soften to $943 (~$1,499 CAD/t), while MAP ($1,005 / ~$1,598 CAD/t), Potash ($508 / ~$808 CAD/t) and NH3 ($1,013 / ~$1,611 CAD/t) ticked up +1%.",
        "sourceLabel": "DTN Dec 16 Index",
        "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher"
      },
      {
        "num": "05",
        "tag": "Cattle & Holiday Hours",
        "title": "Fed Cattle Steady at $474.50–$477.50 Rail; Auction Holiday Pause",
        "summary": "Canfax reports AB fed cattle steady (~$285 live / $293 U.S. FOB) while heavy feeders softened $6–$9/cwt into year-end. SLS sold 805 head Dec 15 ($6,000–$7,200 good bred cows); verify holiday mart & LPI schedules.",
        "sourceLabel": "Canfax / ABP Daily",
        "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
      }
    ],
    "weeklyCalls": [
      {
        "topic": "Grain (Canola, Wheat & Pulses)",
        "focus": "grain",
        "badge": "Grain",
        "action": "SCALE TARGETS ON RALLY / HOLD CARRY",
        "tone": "success",
        "trigger": "PDQ Canola $16.10–$16.34 · May–Jul $16.57–$17.03",
        "why": "Canola bounced +$40/t off Tuesday's 8-month low on strong 3.5 MMT YTD exports. Scale Jan–Jul targets ($16.50–$17.00/bu); yellow peas hold $10.00–$10.50 FOB and #1 CWRS $8.00–$8.52/bu.",
        "sourceLabel": "PDQ Dec 18 Canola",
        "sourceUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-18/"
      },
      {
        "topic": "Cattle & LPI (Fed, Feeder & Breds)",
        "focus": "cattle",
        "badge": "Cattle",
        "action": "WATCH JAN–MAR LPI / PROTECT FEEDERS",
        "tone": "primary",
        "trigger": "AB Rail $474.50–$477.50 · SLS 500-lb Steers $590–$704",
        "why": "December seasonal pressure pulled heavy feeders -$6 to -$9/cwt while Mar/Apr electronic 900–975 lb steers hold $450–$462/cwt premium. Check LPI before holiday hours.",
        "sourceLabel": "Canfax Dec 14",
        "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
      },
      {
        "topic": "Inputs & 2027 Fertilizer Prepays",
        "focus": "mixed",
        "badge": "Inputs",
        "action": "LAYER UREA DIP / CAP YEAR-END TAX",
        "tone": "warning",
        "trigger": "DTN Urea ~$1,013 CAD/t (-$25 WoW) · MAP ~$1,598 CAD/t",
        "why": "Urea eased to $637 USD/ton ($0.69/lb N) — good window to finish 2026 tax-year N prepays before Dec 31 while staying patient on high-priced MAP ($1,005 USD/ton).",
        "sourceLabel": "DTN Dec 16",
        "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher"
      },
      {
        "topic": "Cashflow, Credit & Dec 31 Cutoff",
        "focus": "mixed",
        "badge": "Cashflow",
        "action": "CLEAR SCIC & TAX BEFORE DEC 24",
        "tone": "error",
        "trigger": "10 Days to Dec 31 · Prime 4.95% · BoC FX 1.4426",
        "why": "Holiday banking hours shorten the last 10 days of 2026. Pay SCIC premiums, confirm APP 0% interest-free advances ($250k/$500k canola), and finalize CCA equipment invoices.",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      }
    ],
    "weather": {
      "alertTitle": "ECCC Winter Storm Warning (Dec 21–22): 15–30 cm Snow & 60–70 km/h Gusts Across Central & Southern SK",
      "alertBody": "Environment Canada winter storm warnings stretch from the Alberta border to Manitoba border across Saskatoon, Regina, Swift Current, Moose Jaw, Yorkton, Melfort, Humboldt, and Prince Albert (excluding Weyburn/Estevan SE corner). Heavy snow and blowing snow create near-zero visibility on Highways 1, 11, and 16 Monday into Tuesday afternoon, followed by -15°C to -22°C Arctic cold Wed–Thu and calmer -7°C to -12°C White Christmas Friday.",
      "farmActions": [
        "Hold all Monday–Tuesday grain truck & cattle liner dispatches on Highways 1, 11, and 16 until plows clear drifts Wednesday.",
        "Check livestock waterers, windbreaks, and extra straw bedding before 60–70 km/h blizzard gusts and Wednesday's -20°C plunge.",
        "Fuel snow-clearing loaders/tractors with winter-blended diesel and verify standby generator & shop heater lines ahead of potential rural power outages.",
        "Keep grain bin aeration fans shut during blowing snow to prevent moisture/snow ingestion into ducts."
      ],
      "regions": [
        {
          "name": "Southwest (Swift Current / Maple Creek)",
          "zone": "brown",
          "zoneLabel": "Brown Soil Zone",
          "range": "Mon -11°C (heavy snow 15–25 cm, 65 km/h gusts) → Tue -13°C (blowing snow tapering, low -20°C) → Wed -14°C (clearing, low -21°C) → Thu -9°C (partly cloudy, low -15°C) → Fri -6°C (White Christmas)",
          "impact": "Heavy snow & whiteouts hit Trans-Canada Hwy 1 Monday morning; secure cattle windbreaks and delay grain hauling until Wednesday morning.",
          "sourceLabel": "Env. Canada SW",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=50.28,-107.79"
        },
        {
          "name": "Central (Saskatoon / Rosetown)",
          "zone": "dark_brown",
          "zoneLabel": "Dark Brown Soil Zone",
          "range": "Mon -14°C (blizzard 15–30 cm, 60 km/h gusts, WC -25) → Tue -15°C (snow ending PM, low -22°C) → Wed -16°C (sunny/cold, low -23°C) → Thu -11°C (mix sun/cloud, low -17°C) → Fri -8°C (calm, Christmas)",
          "impact": "Near-zero visibility along Hwy 11 & Yellowhead Hwy 16 Mon–Tue; clear yards Wednesday ahead of -22°C/-23°C overnight lows.",
          "sourceLabel": "Env. Canada Central",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=52.13,-106.67"
        },
        {
          "name": "South-Central & SE (Regina / Moose Jaw / Weyburn)",
          "zone": "dark_brown",
          "zoneLabel": "Dark Brown / SE Transition",
          "range": "Mon -12°C (15–25 cm Regina/MJ, lighter SE, 60 km/h gusts) → Tue -14°C (blowing snow AM, low -21°C) → Wed -15°C (bright/cold, low -22°C) → Thu -10°C (low -16°C) → Fri -7°C (Christmas Day)",
          "impact": "Regina–Moose Jaw corridor under Winter Storm Warning (Weyburn/Estevan lighter snow but drifting); expect highway closures Mon night.",
          "sourceLabel": "Env. Canada Regina",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=50.45,-104.62"
        },
        {
          "name": "East & Northeast (Yorkton / Melfort / Tisdale)",
          "zone": "black",
          "zoneLabel": "Black Soil Zone",
          "range": "Mon -15°C (heavy snow developing, 15–30 cm, 60 km/h gusts) → Tue -16°C (blizzard AM tapering PM, low -24°C) → Wed -17°C (Arctic sun, low -24°C) → Thu -12°C (low -18°C) → Fri -9°C (Christmas Day)",
          "impact": "Storm peaks Mon night through Tue afternoon along Hwy 16 & Hwy 3 with heavy drifting; top off livestock waterers and bedding before -24°C lows.",
          "sourceLabel": "Env. Canada East/NE",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=51.21,-102.46"
        }
      ],
      "seasonal": {
        "ensoTitle": "2026–27 Winter Outlook: Strong / 'Super' El Niño (ECCC & AAFC Dec 11)",
        "ensoBody": "AAFC climate specialist Trevor Hadwen warned Dec 11 that 'fairly strong' El Niño warmth risks winter rain and freeze-thaw cycles that shrink insulating snowpack and reduce spring dugout runoff—despite brief Arctic plunges like this morning.",
        "moistureTitle": "Soil Moisture Carry-In & 2027 Spring Watch (AAFC Drought Monitor & SK Final Crop Report)",
        "moistureBody": "Strong carry-in: 83% of SK cropland topsoil entered winter with adequate moisture (only 11% short, 1% very short after a stormy summer). Preserve tall stubble to catch blowing snow and apply early for FRWIP 50% water infrastructure rebates.",
        "ensoLabel": "Env. Canada Outlook",
        "ensoUrl": "https://weather.gc.ca/forecast/canada/index_e.html?id=SK",
        "moistureLabel": "SK Drought Plan",
        "moistureUrl": "https://publications.saskatchewan.ca/#/products/113089"
      },
      "alertUrl": "https://weather.gc.ca/?alertTableFilterProv=SK",
      "forecastUrl": "https://weather.gc.ca/forecast/canada/index_e.html?id=SK"
    },
    "inputBaselines": {
      "note": "DTN Weekly Retail Fertilizer Index (Dec 16, 2026) converted from USD/short ton to Est. Western Canada CAD/metric tonne at Dec 18 BoC FX (1.4426 USD/CAD × 1.10231; local SK freight/dealer basis varies ±$50–$100/t). Urea & DAP eased while MAP, Potash, NH3 & UAN ticked up +1%.",
      "fertilizers": [
        {
          "nutrient": "Urea (46-0-0)",
          "usdShortTon": "$637 USD/ton ($0.69/lb N)",
          "estCadTonne": "~$1,013 CAD/t",
          "yoy": "-1% WoW (softer)",
          "tone": "success",
          "expectation": "Sideways-to-mixed winter; better crop-value ratio than MAP — layer 25–40% on dips.",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher",
          "asOf": "Dec 16, 2026 (Dec 18 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-16"
        },
        {
          "nutrient": "Anhydrous Ammonia (82-0-0)",
          "usdShortTon": "$1,013 USD/ton",
          "estCadTonne": "~$1,611 CAD/t",
          "yoy": "+1% WoW",
          "tone": "warning",
          "expectation": "Lowest cost per lb of N despite 2026 Iran/Hormuz jump; book fall/spring allocation early if equipped.",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher",
          "asOf": "Dec 16, 2026 (Dec 18 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-16"
        },
        {
          "nutrient": "MAP Phosphate (11-52-0)",
          "usdShortTon": "$1,005 USD/ton",
          "estCadTonne": "~$1,598 CAD/t",
          "yoy": "+1% WoW (firm)",
          "tone": "error",
          "expectation": "Tightest nutrient into Q1 2027, though Argus Dec 11 reports sulphur halved off Q3 highs — soil-test to trim excess P.",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher",
          "asOf": "Dec 16, 2026 (Dec 18 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-16"
        },
        {
          "nutrient": "DAP Phosphate (18-46-0)",
          "usdShortTon": "$943 USD/ton",
          "estCadTonne": "~$1,499 CAD/t",
          "yoy": "-1% WoW",
          "tone": "warning",
          "expectation": "Elevated alongside MAP; compare starter P efficiency vs. broadcast.",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher",
          "asOf": "Dec 16, 2026 (Dec 18 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-16"
        },
        {
          "nutrient": "Potash MOP (0-0-60)",
          "usdShortTon": "$508 USD/ton",
          "estCadTonne": "~$808 CAD/t",
          "yoy": "+1% WoW",
          "tone": "neutral",
          "expectation": "SK-mined supply stable; new India CEPA could support incremental potash shipments.",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher",
          "asOf": "Dec 16, 2026 (Dec 18 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-16"
        },
        {
          "nutrient": "UAN28 / UAN32 Liquid",
          "usdShortTon": "$431 USD/ton",
          "estCadTonne": "~$685 CAD/t",
          "yoy": "+1% WoW",
          "tone": "neutral",
          "expectation": "Highest $/lb N; reserve for top-dress/split-N passes (watch Feb 3 SWEAP split-N rebate).",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher",
          "asOf": "Dec 16, 2026 (Dec 18 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-16"
        }
      ],
      "perAcreBaselines": [
        {
          "label": "Canola Hybrid Seed",
          "value": "$84.35 – $87.00 / ac",
          "note": "2026 SK Crop Planning Guide; offset with BrettYoung $25–$50/bag or Bayer/BASF/Corteva stacking.",
          "sourceLabel": "SK Seed Guide",
          "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner"
        },
        {
          "label": "Cereal / Pulse / Flax Seed",
          "value": "$17.32 – $36.67 / ac",
          "note": "Barley ~$17–$22, Wheat ~$21–$27, Flax ~$28, Peas/Lentils ~$28–$37; test farm-saved germ/disease.",
          "sourceLabel": "SK Seed Guide",
          "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner"
        },
        {
          "label": "Crop Protection (Chem)",
          "value": "$55 – $95 / ac",
          "note": "Varies by soil zone & fungicide pass; compare generic actives vs. stacked rebates.",
          "sourceLabel": "SK Ag Info",
          "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner"
        },
        {
          "label": "Hail & SCIC Multi-Peril",
          "value": "Hail ~$14.00/ac ($400 @ 3.5%)",
          "note": "SCIC 60% gov cost-share (2026 SCIC base: Canola $14.06, Flax $16.52, CWRS $6.92, Peas $7.67, Barley $4.79).",
          "sourceLabel": "SCIC 2026 Prices",
          "sourceUrl": "https://www.scic.ca/crop-insurance/prices"
        },
        {
          "label": "Farm Diesel (Marked)",
          "value": "Regina $1.91 · Saskatoon $1.98/L (Dec 11)",
          "note": "Dropped after 7% weekly crude/ULSD slide; purple farm fuel saves SK provincial tax.",
          "sourceLabel": "SK Fuel Tax",
          "sourceUrl": "https://sets.saskatchewan.ca/rptp/portal/footer/taxinformation/fuel_tax_exemptions"
        },
        {
          "label": "Operating Credit",
          "value": "~4.95% Big-Bank Prime",
          "note": "+25 bps Dec 9 vs 0% APP Cash Advance ($250k non-canola / $500k canola).",
          "sourceLabel": "BoC Policy Rate",
          "sourceUrl": "https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/"
        }
      ],
      "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/09/fertilizer-prices-remain-varied-5-8",
      "skGuideUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner"
    },
    "cropBudgets": {
      "ureaCadTonne": 1013,
      "mapCadTonne": 1598,
      "crops": [
        {
          "id": "canola",
          "name": "Canola",
          "unit": "bu",
          "currentBid": 16.09,
          "scicBase": 14.06,
          "zones": {
            "brown": {
              "yield": 34,
              "seed": 85,
              "fert": 105,
              "chem": 65,
              "otherVar": 92,
              "fixed": 150
            },
            "dark_brown": {
              "yield": 42,
              "seed": 85,
              "fert": 132,
              "chem": 75,
              "otherVar": 98,
              "fixed": 165
            },
            "black": {
              "yield": 50,
              "seed": 87,
              "fert": 160,
              "chem": 88,
              "otherVar": 109,
              "fixed": 180
            }
          }
        },
        {
          "id": "cwrs",
          "name": "CWRS Spring Wheat",
          "unit": "bu",
          "currentBid": 8.34,
          "scicBase": 6.92,
          "zones": {
            "brown": {
              "yield": 40,
              "seed": 22,
              "fert": 82,
              "chem": 54,
              "otherVar": 84,
              "fixed": 150
            },
            "dark_brown": {
              "yield": 50,
              "seed": 24,
              "fert": 104,
              "chem": 64,
              "otherVar": 90,
              "fixed": 165
            },
            "black": {
              "yield": 62,
              "seed": 26,
              "fert": 128,
              "chem": 76,
              "otherVar": 98,
              "fixed": 180
            }
          }
        },
        {
          "id": "flax",
          "name": "Brown Flax",
          "unit": "bu",
          "currentBid": 16.38,
          "scicBase": 16.52,
          "zones": {
            "brown": {
              "yield": 22,
              "seed": 26,
              "fert": 64,
              "chem": 54,
              "otherVar": 80,
              "fixed": 150
            },
            "dark_brown": {
              "yield": 27,
              "seed": 28,
              "fert": 80,
              "chem": 60,
              "otherVar": 85,
              "fixed": 165
            },
            "black": {
              "yield": 33,
              "seed": 29,
              "fert": 96,
              "chem": 66,
              "otherVar": 88,
              "fixed": 180
            }
          }
        },
        {
          "id": "peas",
          "name": "Yellow Peas",
          "unit": "bu",
          "currentBid": 10.31,
          "scicBase": 7.67,
          "zones": {
            "brown": {
              "yield": 34,
              "seed": 33,
              "fert": 34,
              "chem": 62,
              "otherVar": 82,
              "fixed": 150
            },
            "dark_brown": {
              "yield": 42,
              "seed": 35,
              "fert": 40,
              "chem": 68,
              "otherVar": 86,
              "fixed": 165
            },
            "black": {
              "yield": 50,
              "seed": 36,
              "fert": 46,
              "chem": 74,
              "otherVar": 92,
              "fixed": 180
            }
          }
        },
        {
          "id": "lentils",
          "name": "Red Lentils",
          "unit": "lb",
          "currentBid": 0.21,
          "scicBase": 0.24,
          "zones": {
            "brown": {
              "yield": 1350,
              "seed": 30,
              "fert": 30,
              "chem": 70,
              "otherVar": 82,
              "fixed": 150
            },
            "dark_brown": {
              "yield": 1650,
              "seed": 32,
              "fert": 36,
              "chem": 78,
              "otherVar": 86,
              "fixed": 165
            },
            "black": {
              "yield": 1800,
              "seed": 34,
              "fert": 42,
              "chem": 86,
              "otherVar": 92,
              "fixed": 180
            }
          }
        },
        {
          "id": "barley",
          "name": "Feed Barley",
          "unit": "bu",
          "currentBid": 5.0,
          "scicBase": 4.79,
          "zones": {
            "brown": {
              "yield": 56,
              "seed": 19,
              "fert": 74,
              "chem": 48,
              "otherVar": 82,
              "fixed": 150
            },
            "dark_brown": {
              "yield": 70,
              "seed": 20,
              "fert": 92,
              "chem": 55,
              "otherVar": 88,
              "fixed": 165
            },
            "black": {
              "yield": 84,
              "seed": 22,
              "fert": 112,
              "chem": 62,
              "otherVar": 94,
              "fixed": 180
            }
          }
        }
      ],
      "benchmarkAsOf": "2026-12-16",
      "benchmarkNote": "2026 SK Crop Planning Guide base costs paired with Dec 16, 2026 DTN FX-converted fertilizer baselines (Urea ~,013 CAD/t, MAP ~,598 CAD/t at Dec 18 BoC FX). Separate official 2026 guide baselines from BALER modelled assumptions."
    },
    "rentalRates": {
      "note": "Cultivated cash rent ranges synthesized from 750+ transacted SK leases across 92 RMs (ExtrAcre 2025/26), FCC 2025/26 SK rent-to-price ratio (2.90%; land +9.4% in 2025, +6.7% YoY H1 2026), and 2026 SK Crop Planning Guide. Machinery custom & bare rental rates from SK Ministry of Agriculture 2026–2027 Farm Machinery Custom and Rental Rate Guide ($28/hr labour, $1.257/L farm diesel, 6.25% interest, 15% margin).",
      "crownGrazing": "$10.50 / AUM (2026 SK Crown formula; +20%/yr cap)",
      "zones": [
        {
          "zone": "brown",
          "zoneLabel": "Brown Soil Zone (Southwest & West-Central)",
          "regions": "Swift Current · Maple Creek · Kindersley",
          "rentLow": 55,
          "rentAvg": 65,
          "rentHigh": 75,
          "fccModelRent": 91,
          "landValue": "$2,600 – $3,136 / ac",
          "grazing": "$10.50 / AUM Crown (private varies locally)",
          "equipFieldworkLow": 113,
          "equipFieldworkAvg": 120,
          "equipFieldworkHigh": 126,
          "equipNote": "Wide 66–86 ft air drills ($31.98–$33.84/ac), 40 ft swathers ($12.62/ac) & Class 9–10 combines ($44.79–$45.41/ac) on big square fields keep per-acre fieldwork near the lower SK guide end.",
          "sourceLabel": "ExtrAcre & FCC Rent",
          "sourceUrl": "https://auction.extracre.com/page/post-2026-07-03"
        },
        {
          "zone": "dark_brown",
          "zoneLabel": "Dark Brown Soil Zone (Central & South-Central)",
          "regions": "Saskatoon · Rosetown · Regina · Moose Jaw",
          "rentLow": 75,
          "rentAvg": 90,
          "rentHigh": 105,
          "fccModelRent": 105,
          "landValue": "$3,000 – $3,800 / ac",
          "grazing": "$10.50 / AUM Crown (private varies locally)",
          "equipFieldworkLow": 120,
          "equipFieldworkAvg": 127,
          "equipFieldworkHigh": 133,
          "equipNote": "Tracks SK 2026–27 guide midpoint (~$127/ac full custom fieldwork: $37.31 air drill + 3x$9.34 spray + $13.27 swath + $48.48 Class 8 combine); heavy Regina clay lifts tractor draft.",
          "sourceLabel": "ExtrAcre & FCC Rent",
          "sourceUrl": "https://auction.extracre.com/page/post-2026-07-03"
        },
        {
          "zone": "black",
          "zoneLabel": "Black Soil Zone (Northeast, Northwest & East-Central)",
          "regions": "Melfort · Tisdale · Yorkton · Humboldt · SE",
          "rentLow": 95,
          "rentAvg": 115,
          "rentHigh": 135,
          "fccModelRent": 98,
          "landValue": "$3,371 – $4,800+ / ac",
          "grazing": "$10.50 / AUM Crown (private varies locally)",
          "equipFieldworkLow": 126,
          "equipFieldworkAvg": 135,
          "equipFieldworkHigh": 143,
          "equipNote": "Heavier crop volume, sloughs & shorter runs push fieldwork to upper SK guide band ($37.31–$43.82/ac seeding, $48.48–$54.83/ac combining, $13.27–$15.84/ac swathing); budget hourly if fields are broken.",
          "sourceLabel": "ExtrAcre & FCC Rent",
          "sourceUrl": "https://auction.extracre.com/page/post-2026-07-03"
        }
      ],
      "machineryRentals": [
        {
          "operation": "Rotary Combining (Class 6–10 + 30 ft Flex Header)",
          "brownLow": "$44.79 / ac",
          "darkBrownMid": "$48.48 / ac",
          "blackHigh": "$54.83 / ac",
          "hourly": "$505.89 – $898.10 / hr + header",
          "note": "Guide example: Class 8 ($684.79/hr) + flex hdr ($42.43/hr) @ 15 ac/hr = $48.48/ac.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "Air Drill Seeding — Independent Openers (25–86 ft)",
          "brownLow": "$33.84 / ac",
          "darkBrownMid": "$37.31 / ac",
          "blackHigh": "$43.82 / ac",
          "hourly": "$613.47 – $1,015.12 / hr",
          "note": "Includes matching air cart & 4WD tractor; 66–86 ft lowest/ac, 25–45 ft highest/ac.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "Air Hoe Drill Seeding (27–72 ft + Cart + 4WD)",
          "brownLow": "$31.98 / ac",
          "darkBrownMid": "$34.07 / ac",
          "blackHigh": "$36.16 / ac",
          "hourly": "$511.73 – $867.79 / hr",
          "note": "Verify tractor HP/hydraulics match clay/Black soil draft before signing.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "Air Disc Drill Seeding (30–70 ft + Cart + 4WD)",
          "brownLow": "$35.11 / ac",
          "darkBrownMid": "$36.80 / ac",
          "blackHigh": "$38.49 / ac",
          "hourly": "$731.30 – $983.12 / hr",
          "note": "Minimal disturbance seeding; adjust for stones & wet residue.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "High-Clearance Spraying (800–1,600 gal, 90–130 ft)",
          "brownLow": "$9.34 / ac",
          "darkBrownMid": "$9.56 / ac",
          "blackHigh": "$9.78 / ac",
          "hourly": "$684.80 – $984.70 / hr",
          "note": "Machine, fuel & operator only (excludes chemical); commercial custom applicators run higher.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "Self-Propelled Draper Swathing (25–40 ft)",
          "brownLow": "$12.62 / ac",
          "darkBrownMid": "$13.27 / ac",
          "blackHigh": "$15.84 / ac",
          "hourly": "$205.98 – $264.94 / hr",
          "note": "40 ft @ 21 ac/hr = $12.62/ac vs 25 ft @ 13 ac/hr = $15.84/ac.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "4WD Tractor w/ Operator (450–549 HP Custom)",
          "brownLow": "Hourly basis",
          "darkBrownMid": "$342.07 / hr",
          "blackHigh": "Hourly basis",
          "hourly": "$342.07 / hr",
          "note": "Includes $28/hr operator & $1.257/L farm diesel; bare tractor rental subtracts fuel & labour.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        },
        {
          "operation": "Combine Header Bare Rental (Machine Only)",
          "brownLow": "$20.38 / hr",
          "darkBrownMid": "$42.43 – $74.97 / hr",
          "blackHigh": "$252.93 / hr",
          "hourly": "$20.38 – $252.93 / hr",
          "note": "30–35 ft rigid $20.38/hr · 30 ft flex $42.43/hr · 30 ft draper $74.97/hr · 12-row corn $252.93/hr.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        }
      ],
      "fccUrl": "https://www.fcc-fac.ca/en/knowledge/economics/2025-farmland-rental-rates",
      "extracreUrl": "https://auction.extracre.com/page/post-2026-07-03",
      "skGuideUrl": "https://publications.saskatchewan.ca/#/products/76527",
      "crownUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/crown-lands/agricultural-crown-land/lease-crown-land"
    },
    "equipment": {
      "note": "Saskatchewan dealer & marketplace CAD pricing benchmarked Dec 10, 2026 across 25+ SK towns on AgDealer (Swift Current, Maple Creek, Weyburn, Estevan, Radville, Assiniboia, Regina, Emerald Park, Southey, Moose Jaw, Davidson, Dundurn, Saskatoon, Watrous, Humboldt, Rosthern, Wynyard, Kelvington, Yorkton, Moosomin, Redvers, Balcarres, Kamsack, Kindersley, Kyle, North Battleford, Prince Albert, Melfort, Nipawin, Paradise Hill), paired with FCC's Dec 9, 2026 Farm Equipment Outlook.",
      "pulseCards": [
        {
          "title": "FCC 2027 Machinery Floor",
          "badge": "Dec 9 Outlook",
          "tone": "warning",
          "body": "FCC projects Canadian new machinery sales stabilizing within ±2% in 2027 (4WD -8.3%, Combines -0.6%, 100+ HP +0.2%) — still 10–30% below 5-year averages.",
          "advice": "Late-model used (<5 yrs) is gaining share; ask your accountant about the federal Productivity Mega Deduction.",
          "sourceLabel": "FCC Economics",
          "sourceUrl": "https://www.fcc-fac.ca/en/knowledge/economics/farm-equipment-outlook-2027"
        },
        {
          "title": "SK Farmland Rent Spread",
          "badge": "$40 – $163 / ac",
          "tone": "primary",
          "body": "Across 750+ SK leases in 92 RMs, cultivated cash rent averages ~$82–$85/ac (FCC 2.90% rent-to-price ratio) — from $45/ac Brown SW to $160+/ac NE Black soil.",
          "advice": "Crown grazing is $10.50/AUM in 2026 (20% annual cap); always request SAMA soil class before bidding rent.",
          "sourceLabel": "ExtrAcre SK Rent",
          "sourceUrl": "https://auction.extracre.com/page/post-2026-07-03"
        },
        {
          "title": "Own vs. Custom Fieldwork",
          "badge": "~$127 / ac Guide",
          "tone": "success",
          "body": "SK's 2026–27 Guide sums full custom grain fieldwork (air drill + 3x spray + swath + Class 8 combine) to ~$127/ac before inputs or trucking.",
          "advice": "Compare your per-acre depreciation + interest + repairs against ~$127/ac before financing $800k–$1M new iron.",
          "sourceLabel": "SK Rental Guide",
          "sourceUrl": "https://publications.saskatchewan.ca/#/products/76527"
        }
      ],
      "rows": [
        {
          "id": "4wd-tractors",
          "name": "4WD & Track Tractors (350–640 HP)",
          "category": "Tractors",
          "models": "JD 9300–9RX 640 · Case IH Steiger · Versatile 620DT · NH T9",
          "low": 98000,
          "lowNote": "1998 JD 9300 · Avonlea",
          "avg": 505000,
          "high": 925000,
          "highNote": "2024 JD 9RX 640 · Maple Creek",
          "trend": "Softening (-8.3% 2027 new)",
          "tone": "success",
          "advice": "3–5 yr used ($520k–$700k in Regina/Dundurn/Swift Current) avoids top-end $815k–$925k new sticker shock.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/tractors/region/saskatchewan"
        },
        {
          "id": "mfwd-tractors",
          "name": "MFWD & Utility/Loader Tractors (125–380 HP)",
          "category": "Tractors",
          "models": "JD 6145M–8R 370 · Case IH Maxxum/Magnum · NH T8 · MF 6616",
          "low": 134500,
          "lowNote": "2014 MF 6616 · Swift Current",
          "avg": 321300,
          "high": 780000,
          "highNote": "2024 JD 8R 370 · Saskatoon",
          "trend": "Firm (+0.2% 100+ HP)",
          "tone": "warning",
          "advice": "Strong cattle cashflow supports 125–215 HP loader tractors ($170k–$355k across Rosthern/Humboldt/PA).",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/tractors/region/saskatchewan"
        },
        {
          "id": "combines",
          "name": "Rotary Combines (Class 7–9)",
          "category": "Harvest",
          "models": "JD S680–S7 900 · Case IH 8250/9250 · NH CR",
          "low": 155000,
          "lowNote": "2014 JD S680 · Assiniboia",
          "avg": 442400,
          "high": 908600,
          "highNote": "2025 JD S7 900 · Southey",
          "trend": "Buyer's Market (-0.6%)",
          "tone": "success",
          "advice": "Abundant 2019–2022 S780 & 8250 units ($315k–$605k in Weyburn/Regina/Saskatoon); negotiate winter inspections & 0% carry.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/harvesting-equipment/subcategory/combines/region/saskatchewan"
        },
        {
          "id": "sprayers",
          "name": "High-Clearance Self-Propelled Sprayers",
          "category": "Seeding & Spray",
          "models": "JD 4730–616R · Case IH Patriot 4420/4450 (90–132 ft)",
          "low": 60900,
          "lowNote": "2010 Patriot 4420 · Swift Current",
          "avg": 578000,
          "high": 1053800,
          "highNote": "2026 JD 616R · Swift Current",
          "trend": "Widest SK Spread",
          "tone": "error",
          "advice": "$993k low-to-high gap; clean 2015–2020 R4038–4060 units ($221k–$450k) save 50%+ vs. $895k–$1.05M new units.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/applicators/region/saskatchewan"
        },
        {
          "id": "air-drills",
          "name": "Air Drills & Seeding Systems (55–86 ft)",
          "category": "Seeding & Spray",
          "models": "Bourgault 3320 / 3320QDA + 7700 Carts (200+ SK listings)",
          "low": 104900,
          "lowNote": "2013 Bourgault 3320 · Swift Current",
          "avg": 281900,
          "high": 376400,
          "highNote": "Bourgault 3320 76-ft pkg · Wynyard/Redvers",
          "trend": "Pre-Spring Firming",
          "tone": "warning",
          "advice": "Inspect openers, packer bearings & meter rolls now before Feb–Mar auction demand ramps up.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/planting-seeding/subcategory/air-drills/region/saskatchewan"
        },
        {
          "id": "swathers",
          "name": "Self-Propelled Swathers / Windrowers",
          "category": "Harvest",
          "models": "MacDon 9352i/M100/M155 · JD W150/W170/W235",
          "low": 42700,
          "lowNote": "2005 MacDon 9352i · Moosomin",
          "avg": 188100,
          "high": 430200,
          "highNote": "2024 JD W170 · Humboldt",
          "trend": "Off-Season Value",
          "tone": "success",
          "advice": "Straight-cutting canola keeps 2009–2014 MacDon M100/M155 & JD W150 units reasonable ($83k–$130k).",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/harvesting-equipment/subcategory/windrowers/region/saskatchewan"
        },
        {
          "id": "grain-carts",
          "name": "Grain Carts (850–2,500 bu)",
          "category": "Harvest",
          "models": "Brent 1282–2598 · Elmer's HM2000/2300 · Brandt XT · Unverferth",
          "low": 25900,
          "lowNote": "2009 Demco 850 · Emerald Park",
          "avg": 160500,
          "high": 300100,
          "highNote": "2024 Brent 2598 · Humboldt",
          "trend": "Steady Demand",
          "tone": "neutral",
          "advice": "Tracked 2,000+ bu carts command $205k–$300k; 1,000–1,500 bu wheeled carts ($59k–$137k) stretch combine hours fast.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/grain-storage-handling/subcategory/grain-carts/region/saskatchewan"
        },
        {
          "id": "round-balers",
          "name": "Round Balers (5×6 Pull-Type Net Wrap)",
          "category": "Hay & Cattle",
          "models": "JD 560R/560M · Vermeer 605N · NH Roll-Belt 560",
          "low": 42900,
          "lowNote": "2018 NH Roll-Belt 560 · SK",
          "avg": 63200,
          "high": 83900,
          "highNote": "2023 JD 560M · Moosomin (ZR5 SP $209.7k)",
          "trend": "Cattle-Driven Firm",
          "tone": "warning",
          "advice": "Strong beef margins keep 2021–2023 560M & 605N pull-types tight at $57k–$84k; verify bale count & belts.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/hay-forage/subcategory/round-balers/region/saskatchewan"
        },
        {
          "id": "bale-processors",
          "name": "Bale Processors (Winter Feeding)",
          "category": "Hay & Cattle",
          "models": "Highline CFR650/BP660/BP965 · Bale King 5200/5300 · Haybuster",
          "low": 9500,
          "lowNote": "2003 Haybuster 2650 · Paradise Hill",
          "avg": 28900,
          "high": 63500,
          "highNote": "2023 Highline BP 965 · Melfort",
          "trend": "Peak Winter Demand",
          "tone": "warning",
          "advice": "Most 2012–2022 Highline CFR650/BP660 units cluster at $19k–$30k across Humboldt, Radville, Estevan & Emerald Park.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/hay-forage/subcategory/bale-processors/region/saskatchewan"
        },
        {
          "id": "skid-steers",
          "name": "Skid Steers (Cattle & Yard Loaders)",
          "category": "Hay & Cattle",
          "models": "JD 324G/330G/332G/333E · Bobcat S76",
          "low": 62500,
          "lowNote": "2016 JD 333E · Prince Albert",
          "avg": 81800,
          "high": 102200,
          "highNote": "2025 Bobcat S76 · Maple Creek",
          "trend": "Active Yard Demand",
          "tone": "neutral",
          "advice": "Clean 2023–2024 JD 324G units cluster at $68k–$75k (Regina/Saskatoon/Melfort); high-flow 332G/S76 push $95k–$102k.",
          "sourceLabel": "Live SK Listings",
          "sourceUrl": "https://www.agdealer.com/listings/category/construction-industrial/subcategory/skid-steers/region/saskatchewan"
        }
      ],
      "auctions": [
        {
          "text": "Dec 14–16, 2026 — Ritchie Bros. Edmonton/Nisku Prairie Sale (THIS WEEK — benchmark winter pricing for SK tractors & harvest iron)",
          "sourceLabel": "Ritchie Bros.",
          "sourceUrl": "https://www.rbauction.com/heavy-equipment-auctions"
        },
        {
          "text": "Dec 15–16 & Dec 22, 2026 — Indian Head Yellow/Tools Timed Online & Bodnarus Saskatoon Timed Online Auction",
          "sourceLabel": "Bodnarus Live Auctions",
          "sourceUrl": "https://bodnarus.liveauctiongroup.com/"
        },
        {
          "text": "Jan 12, 2027 — Pilot Butte / Regina Mid-Monthly Vehicles & Equipment Auction",
          "sourceLabel": "McDougall Auctioneers",
          "sourceUrl": "https://mcdougallauction.com/"
        },
        {
          "text": "Feb–Mar 2027 — Ritchie Bros. / Kramer Spring SK Farm Auctions (North Battleford, Melfort, Saskatoon, Regina, Rockglen & Leader)",
          "sourceLabel": "Ritchie Bros. Ag",
          "sourceUrl": "https://www.rbauction.com/heavy-equipment-auctions"
        }
      ],
      "fccUrl": "https://www.fcc-fac.ca/en/knowledge/economics/farm-equipment-outlook-2027",
      "agdealerUrl": "https://www.agdealer.com/listings/region/saskatchewan",
      "dealerships": [
        {
          "name": "Brandt Agriculture",
          "brandGroup": "John Deere",
          "brands": "John Deere · Brandt",
          "locations": "Saskatoon · Prince Albert · Melfort · Watrous · Rosthern",
          "combinesRange": "$43,000 – $945,000",
          "combinesNote": "2004 9760 STS ($43k) · 2010–11 9770/9870 ($94.9k–$98k) · 2009 T670 ($112k) · 2022–24 X9 1000 ($774k–$945k) in Saskatoon.",
          "tractorsRange": "$244,900 – $1,125,000",
          "tractorsNote": "2010 9630 ($244.9k) · 2022–23 6175M/6R 155–175 ($343k–$438k) · 2025 9R 540 ($869k) · 2024 9RX 590 ($1,125k). Compact 2025R/4044M $38k–$65k.",
          "otherNote": "Broad northern & central SK used Deere fleet with dealer service histories.",
          "websiteUrl": "https://more.brandt.ca/john-deere/",
          "listingsUrl": "https://www.agdealer.com/dealer/brandt-agriculture/region/saskatchewan"
        },
        {
          "name": "Pattison Agriculture",
          "brandGroup": "John Deere",
          "brands": "John Deere · Bourgault · MacDon",
          "locations": "Swift Current · Yorkton · Humboldt · N. Battleford · Kindersley · Maple Creek · Wynyard · Kelvington · Kyle · Moosomin",
          "combinesRange": "$188,200 – $854,000",
          "combinesNote": "2015 S690 Kelvington ($188.2k) · 2016 S680 Wynyard ($215.1k) · $461.8k–$854k Humboldt · 2023 Case IH 9250 Kyle ($648k).",
          "tractorsRange": "$134,500 – $970,000",
          "tractorsNote": "2014 MF 6616 Swift Current ($134.5k) · 2025 Versatile 620DT ($820k) · 2024 JD 9RX 640 ($925k–$970k).",
          "otherNote": "1,440+ SK listings: SP Sprayers $60.9k–$1,053.8k (2010 Patriot 4420 to 2026 JD 616R); Air Drills $127.5k–$376.4k.",
          "websiteUrl": "https://www.pattisonag.com/",
          "listingsUrl": "https://www.agdealer.com/listings/dealer/pattison-agriculture/region/saskatchewan"
        },
        {
          "name": "South Country Equipment Ltd.",
          "brandGroup": "John Deere",
          "brands": "John Deere · MacDon · Brandt",
          "locations": "Emerald Park (Regina) · Weyburn · Southey · Raymore · Mossbank · Montmartre · Assiniboia",
          "combinesRange": "$99,000 – $928,600",
          "combinesNote": "2012–15 S680 ($99k–$176.5k) · Deep 2018–22 S780/S790 fleet ($310.7k–$605k) · 2025 S7 900 ($908.6k) · 2023 X9 1100 ($928.6k).",
          "tractorsRange": "$200,000 – $1,035,000",
          "tractorsNote": "2013 9460RT ($200k) · 2021–22 6155M ($236.9k–$256.9k) · 2020 9520RX ($710k) · 2022–25 9RX 590/640 ($815.9k–$1,035k).",
          "otherNote": "2023–25 JD HD45F/HD50F Flex Draper headers $166.5k–$189k across Emerald Park & Southey.",
          "websiteUrl": "https://www.southcountry.ca/",
          "listingsUrl": "https://www.agdealer.com/dealer/south-country-equipment-ltd"
        },
        {
          "name": "Redhead Equipment / E. Bourassa & Sons",
          "brandGroup": "Case IH / New Holland",
          "brands": "Case IH · New Holland · Bourgault",
          "locations": "Regina · Saskatoon · Swift Current · Weyburn · Radville · Estevan · Carlyle · Melfort · Humboldt · N. Battleford · PA · Assiniboia",
          "combinesRange": "$134,900 – $750,000",
          "combinesNote": "2016 S690 Carlyle ($134.9k) · 2021–23 Case IH 8250/9250 ($337k–$611.9k) · 2020–25 NH CR8.90/CR9.90 ($390k–$750k).",
          "tractorsRange": "$168,000 – $499,000+",
          "tractorsNote": "100+ SK tractors incl. Case IH Magnum/Steiger, New Holland T7–T9 & 2017 JD 9570R Regina ($499k).",
          "otherNote": "NH SP300R/SP365F sprayers $171.9k–$189k; Bourgault air drills $56.9k–$519.9k; 2022 NH Roll-Belt 560 $72k.",
          "websiteUrl": "https://www.redheadequipment.ca/",
          "listingsUrl": "https://www.agdealer.com/listings/dealer/redhead-equipment"
        },
        {
          "name": "Rocky Mountain Equipment (RME)",
          "brandGroup": "Case IH / New Holland",
          "brands": "Case IH · New Holland",
          "locations": "Saskatoon · Kindersley · Outlook · Preeceville · Shaunavon · Unity · Yorkton · Moosomin",
          "combinesRange": "$430,700 – $812,700",
          "combinesNote": "2023 Case IH 8250 Kindersley ($673.4k) · 2024–25 NH CR8.90 ($706.2k–$800k) · Featured SK harvest iron $430.7k–$812.7k.",
          "tractorsRange": "$203,600 – $893,000",
          "tractorsNote": "2010 Case IH 485W Preeceville ($203.6k) · 2011 NH T9.615 Saskatoon ($283.8k) · Late-model high-HP units up to $893k.",
          "otherNote": "Large Western Canadian CNH inventory with cross-branch Saskatchewan transfers.",
          "websiteUrl": "https://rockymtn.com/used-equipment/",
          "listingsUrl": "https://www.marketbook.ca/listings/for-sale/rocky-mountain-equipment-saskatoon-saskatchewan/equipment/?LocationID=350013316070"
        },
        {
          "name": "Young's Equipment Inc.",
          "brandGroup": "Case IH / New Holland",
          "brands": "Case IH · Bourgault · MacDon",
          "locations": "Regina · Moose Jaw · Assiniboia · Davidson · Raymore · Watrous · Weyburn · Windthorst · Chamberlin",
          "combinesRange": "$335,500 – $479,000+",
          "combinesNote": "2019 Case IH 9250 Watrous ($335.5k) · 2021 Case IH 9250 Watrous ($479k) · 2026 Case IH 8260 (Call Regina).",
          "tractorsRange": "Call / Case IH Full Line",
          "tractorsNote": "9 Saskatchewan Case IH stores carrying Steiger 4WD, Magnum & Maxxum tractors plus winter inspection specials.",
          "otherNote": "Premier Bourgault air drill hub: $143k–$654.5k (2018–24 3320/3330/3420 w/ carts); Seed Hawk $278k; MacDon FD145 $98k–$106.5k.",
          "websiteUrl": "https://youngs.ca/sales/used-equipment",
          "listingsUrl": "https://www.agdealer.com/dealer/youngs-equipment-inc/region/saskatchewan"
        },
        {
          "name": "Western Sales (1986) Ltd.",
          "brandGroup": "John Deere",
          "brands": "John Deere · Bourgault · Agrifac",
          "locations": "Rosetown · Biggar · Central Butte · Davidson · Elrose · Outlook",
          "combinesRange": "$289,600 – $723,100",
          "combinesNote": "Deep West-Central S780 pool: 2018–21 JD S780 Rosetown ($289.6k–$485.3k) · 2022 S780 ($498.7k–$530.9k) · 2024 S780 ($702.5k–$723.1k).",
          "tractorsRange": "Call / West-Central JD Fleet",
          "tractorsNote": "6 West-Central SK branches serving the Rosetown–Outlook–Davidson corridor.",
          "otherNote": "2020 Agrifac Condor Endurance sprayer ($375k Davidson); 2014 Bourgault 3320-60 ($100k); JD HDF 50 platform ($185k).",
          "websiteUrl": "https://www.westernsales.ca/usedequipment",
          "listingsUrl": "https://www.marketbook.ca/listings/for-sale/western-sales-1986-ltd-dot/equipment/?DSCompanyID=8960"
        },
        {
          "name": "Nelson Motors & Equipment",
          "brandGroup": "John Deere",
          "brands": "John Deere · Bourgault",
          "locations": "Avonlea · Estevan · Oxbow · Radville · Redvers (SE SK)",
          "combinesRange": "139+ SE SK JD Listings",
          "combinesNote": "Southeast SK John Deere harvest pool plus pre-season inspection bays.",
          "tractorsRange": "$194,000 – $909,000",
          "tractorsNote": "2008 JD 9630T Avonlea ($194k) · 2013 9560RT Radville ($239k) · 2021 6195M Redvers ($251.9k) · 2023 9RX 590 Estevan ($909k).",
          "otherNote": "Deep seeding selection: 2018 JD 1830 ($45k) · 2019 JD 1895 ($329k) · 2018 Bourgault 3320QDA ($375.9k) · 2023 JD P670 ($688k).",
          "websiteUrl": "https://nelsonmotors.com/",
          "listingsUrl": "https://www.agdealer.com/listings/manufacturer/john-deere/dealer/nelson-motors-and-equipment/region/saskatchewan"
        },
        {
          "name": "Canada West Harvest Centre",
          "brandGroup": "CLAAS",
          "brands": "CLAAS · Horsch · MacDon",
          "locations": "Emerald Park (Regina) · Saskatoon · Swift Current · Yorkton · Kindersley",
          "combinesRange": "$600,000 – $1,050,000",
          "combinesNote": "2020–21 CLAAS LEXION 8700TT ($600k–$645k) · 2022–24 LEXION 8700TT ($700k–$985k) · 2025 8700TT ($1,050k).",
          "tractorsRange": "CLAAS XERION / AXION",
          "tractorsNote": "5 dedicated SK locations for CLAAS harvesters, forage choppers, high-HP tractors & CEMOS support.",
          "otherNote": "Specialized high-throughput LEXION Terra Trac & Horsch/MacDon lineup.",
          "websiteUrl": "https://cawhc.com/",
          "listingsUrl": "https://cawhc.com/inventory/used-inventory/"
        }
      ]
    },
    "checklist": [
      {
        "id": "m1",
        "day": "Mon",
        "category": "Livestock",
        "title": "Check SCIC LPI Claim Window (3:00 PM–12:00 AM SK CST)",
        "detail": "Review active fed/feeder policies in their final 4 weeks (Mar 8 Fed $282 / SKMan Feeder $438; Aug 23 $446).",
        "actionLabel": "SCIC LPI Connect",
        "actionUrl": "https://www.scic.ca/livestock-price-insurance"
      },
      {
        "id": "m2",
        "day": "Mon",
        "category": "Grain",
        "title": "Reprice Yellow Peas & Lentils Post-India CEPA + Dec 11 PDQ",
        "detail": "Compare Dec 11 CWRS jump (+$0.14–$0.16/bu) and check elevator pulse bids after Dec 12 India–Canada talks.",
        "actionLabel": "PDQinfo.ca",
        "actionUrl": "https://www.pdqinfo.ca/"
      },
      {
        "id": "t1",
        "day": "Tue",
        "category": "Livestock",
        "title": "Price Tue–Thu LPI Floors & Follow SLS / Heartland Dec 15 Rings",
        "detail": "Quote LPI Feeder/Fed protection (3 PM–Midnight CST) and watch Tuesday Saskatoon/Swift Current cattle ring results.",
        "actionLabel": "SLS Market Report",
        "actionUrl": "https://www.saskatoonlivestocksales.com/market-report/"
      },
      {
        "id": "t2",
        "day": "Tue",
        "category": "Grain",
        "title": "Set Canola GTC Carry Targets Ahead of Dec 18 AAFC S&D",
        "detail": "Hold canola past Friday's crude-driven -$20.90/t dip where May–Jul PDQ carry beats ~4.95% prime (~$0.11/bu/mo).",
        "actionLabel": "PDQ Canola Dec 11",
        "actionUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-11/"
      },
      {
        "id": "w1",
        "day": "Wed",
        "category": "Inputs",
        "title": "Price Bulk Purple Diesel After 7% ULSD Slide & Audit P Rates",
        "detail": "Retail SK diesel fell to $1.91–$1.98/L; request bulk winter-blend quotes and trim excess MAP ($1,598/t est · Dec 16 DTN).",
        "actionLabel": "DTN Oil Update",
        "actionUrl": "https://www.dtnpf.com/agriculture/web/ag/news/world-policy/article/2026/12/11/oil-futures-7-week-amid-middle-east"
      },
      {
        "id": "th1",
        "day": "Thu",
        "category": "Inputs",
        "title": "Check 0% APP Advance Room Before Year-End Cash Prepays",
        "detail": "Run 2027 input prepay discounts against ~5.45% LOC or 0% APP ($250k non-canola / $500k canola).",
        "actionLabel": "CCGA APP Portal",
        "actionUrl": "https://www.ccga.ca/cash-advance"
      },
      {
        "id": "f1",
        "day": "Fri",
        "category": "Deadlines",
        "title": "URGENT (17 Days): Clear Dec 31 SCIC Premiums, Claims & Tax",
        "detail": "Pay 2026 SCIC balances, file final yield/unharvested claims, and settle year-end tax/CCA purchases.",
        "actionLabel": "SCIC Calendar",
        "actionUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "id": "f2",
        "day": "Fri",
        "category": "Grain",
        "title": "Review Dec 18 AAFC Report & Aerate Bins in Dry Cold Air",
        "detail": "Check AAFC's Dec 18 canola/wheat/pulse S&D update and monitor bin cables during dry Wed–Fri weather.",
        "actionLabel": "AAFC Crop Outlook",
        "actionUrl": "https://agriculture.canada.ca/en/sector/crops/reports-statistics/canada-outlook-principal-field-crops-2026-11-19"
      }
    ],
    "crops": {
      "statcanNote": "StatCan Final 2026 (Dec 4): SK canola 11.65 MMT (38.8 bu/ac); SK wheat 17.9 MMT; Canada barley 10.59 MMT. USDA Dec 10 WASDE cut Canadian canola ending stocks 27% to 1.6 MMT while lifting world barley to 163.2 MMT. Next AAFC S&D report: Fri Dec 18.",
      "rows": [
        {
          "crop": "Canola (#1 Canada)",
          "bid": "PDQ SK Spot $16.10–$16.34/bu ($710–$720/t) · May $16.57–$16.89 · Jul $16.68–$17.03",
          "asOf": "Dec 18, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "ICE Mar '27 settled $784.60/t (+$5.70 Fri, +$9.90 WoW, +$40/t off Dec 15 8-mo low). CGC Wk 19 canola exports jumped +87% WoW to 153,900 t (YTD 3.5 MMT, +1.0 MMT YoY).",
          "officialRef": "AAFC 2026/27 avg forecast: $805/t Track Vancouver (next AAFC S&D Dec 18).",
          "advice": "Solid +$0.54/bu weekly cash recovery; scale deferred Mar–Jul targets ($16.50–$17.00/bu) into post-holiday crusher demand.",
          "signal": "Rebound / Scale Targets",
          "tone": "success",
          "sourceLabel": "PDQ Dec 18 Canola",
          "sourceUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-18/"
        },
        {
          "crop": "Spring Wheat (1 CWRS 13.5%)",
          "bid": "PDQ SK $289.89–$312.89/t ($7.89–$8.52/bu) · CPSR 11.5% $6.57–$6.99/bu",
          "asOf": "Dec 16, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "Rayglen Dec 16 indicates CWRS $8.00–$8.25/bu FOB SK (stronger for high protein), CPSR $7.50/bu del Central SK (Apr), Soft White $7.25/bu Jan; large Aussie/Argentine harvest caps futures.",
          "officialRef": "AAFC 2026/27 SK producer spot forecast: $295/t ($8.03/bu).",
          "advice": "Bids pulled back -$4.50 to -$5/t Monday across SK quadrants—test bins for protein & fusarium to capture top-2 premiums.",
          "signal": "Eased -$0.13/bu",
          "tone": "warning",
          "sourceLabel": "Rayglen Dec 16",
          "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
        },
        {
          "crop": "Durum (1 CWAD 13.0%)",
          "bid": "PDQ SK $295.51–$300.50/t ($8.04–$8.18/bu) · Spring del $8.50–$9.00+ FOB",
          "asOf": "Dec 16, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "Rayglen Dec 16 notes #1 Durum securing $9.00/bu FOB farm for summer movement; Feed Durum $6.00–$6.25/bu FOB depending on specs.",
          "officialRef": "AAFC 2026/27 SK producer spot forecast: $290/t ($7.89/bu).",
          "advice": "Avoid Dec–Jan spot discounts ($1.00–$1.50/bu under spring); target deferred spring/summer contracts for top-2 high-protein durum.",
          "signal": "Spring Deferral",
          "tone": "success",
          "sourceLabel": "Rayglen Dec 16",
          "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
        },
        {
          "crop": "Yellow & Green Peas (#2)",
          "bid": "Rayglen Yellow Peas $10.00–$10.50/bu FOB · Green $9.00/bu · Maple $9.00–$9.50/bu",
          "asOf": "Dec 16, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "Yellow peas remain the primary buyer focus into winter with strong 2027 certified seed demand; green & maple pea trade quiet into holidays.",
          "officialRef": "Verified across PDQ Dec 11 elevator averages, Rayglen broker desk & Dec 12 India CEPA talks.",
          "advice": "Yellows hold a ~$1.50/bu premium over greens (~$9.00 FOB); watch commercial buyer repricing this week following the Dec 12 Canada–India CEPA breakthrough.",
          "signal": "India CEPA Watch",
          "tone": "primary",
          "sourceLabel": "Rayglen Dec 16",
          "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
        },
        {
          "crop": "Brown Flax (#1 CW)",
          "bid": "Rayglen #1 Brown Flax $16.00–$17.00/bu FOB farm (Jan–Feb) · Yellow $19–$20 targets",
          "asOf": "Dec 16, 2026",
          "sourceTier": "Licensed SK Broker",
          "sourceTierTone": "primary",
          "basisNote": "Selective buyer demand; Canadian flax export pace remains >65% below last year, keeping bids range-bound near $16–$17/bu.",
          "officialRef": "Cross-checked: Rayglen Saskatoon FOB farm ($16.00–$16.75) vs Moose Jaw elevator Q1 ($16.78).",
          "advice": "Capture Q1 deferred carry where offered rather than spot discounting; post firm FOB farm targets near $16.75–$17.00/bu.",
          "signal": "Q1 Carry / Firm Targets",
          "tone": "success",
          "sourceLabel": "Rayglen Dec 16",
          "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
        },
        {
          "crop": "Feed & Malt Barley",
          "bid": "Rayglen Feed Barley $5.00–$5.25/bu FOB SK (W SK $5.25 · Central $5.15 · E SK $5.00)",
          "asOf": "Dec 16, 2026",
          "sourceTier": "Licensed SK Broker / WP",
          "sourceTierTone": "primary",
          "basisNote": "Slipped on ample StatCan barley supply, open early-Dec grazing, and lower USDA U.S. corn export outlook; check bushel weight before pricing.",
          "officialRef": "StatCan Dec 4 raised Canada barley to 10.59 MMT; Dec 11 Western Producer Feed Grain Weekly.",
          "advice": "Feedlots remain well covered Dec–Jan limiting feed barley upside—submit malt samples early to capture the $0.75–$1.70/bu malt premium.",
          "signal": "Test Malt First",
          "tone": "warning",
          "sourceLabel": "Rayglen Dec 16",
          "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
        },
        {
          "crop": "Lentils, Oats, Mustard & Chickpeas",
          "bid": "LGL $0.28–$0.30/lb (top $0.305) · #2 SGL $0.18 · Oats $4.75–$5.00 del · Y. Mustard $0.40–$0.41",
          "asOf": "Dec 16, 2026",
          "sourceTier": "Licensed SK Broker / WP",
          "sourceTierTone": "primary",
          "basisNote": "Chickpeas #2 (30% 9mm) $0.29–$0.30/lb; Canaryseed flat $0.20–$0.21/lb; Red lentils stationary on large Australian crop; spot Oats shipping quicker Jan–Feb.",
          "officialRef": "Rayglen Dec 9 FOB bids + WP Dec 11 EU mustard analysis + Dec 12 India–Canada CEPA (lentils currently face 10–11% Indian duty).",
          "advice": "Sell into firm #2 large green ($0.30/lb) and rising brown mustard ($0.38–$0.40/lb) targets; watch lentil buyer bids after the Dec 12 India CEPA conclusion.",
          "signal": "EU Mustard / CEPA",
          "tone": "primary",
          "sourceLabel": "Rayglen Dec 16",
          "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
        }
      ],
      "carryPresets": [
        {
          "label": "SW SK PDQ Canola (Spot→May)",
          "spot": 15.75,
          "deferred": 16.23,
          "months": 5
        },
        {
          "label": "SE SK PDQ Canola (Spot→May)",
          "spot": 15.78,
          "deferred": 16.29,
          "months": 5
        },
        {
          "label": "NW SK PDQ Canola (Spot→May)",
          "spot": 15.56,
          "deferred": 16.01,
          "months": 5
        },
        {
          "label": "NE SK PDQ Canola (Spot→Jul)",
          "spot": 15.62,
          "deferred": 16.25,
          "months": 7
        },
        {
          "label": "Moose Jaw Flax (Dec→Feb)",
          "spot": 15.51,
          "deferred": 16.78,
          "months": 2
        }
      ],
      "playbook": [
        "Set GTC target orders ahead of holiday elevator slowdowns (Dec 24–Jan 2) and Friday's Dec 18 AAFC S&D report.",
        "At ~4.95% big-bank prime, holding $16.10/bu canola costs ~$0.066/bu/mo in interest plus ~$0.04/bu bin/aeration (~$0.11/bu/mo). Defer when PDQ 4-quadrant carry (+$0.45 to +$0.64/bu May–Jul) exceeds ~$0.11/bu/mo or use 0% APP.",
        "Track the BoC CAD/USD rate (0.6958 / 1.4371 Dec 11 official avg) alongside ICE futures when judging local SK basis spreads and protein premiums."
      ],
      "statcanUrl": "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3210007701",
      "aafcUrl": "https://agriculture.canada.ca/en/sector/crops/reports-statistics/canada-outlook-principal-field-crops-2026-11-19",
      "iceUrl": "https://www.ice.com/products/251/Canola-Futures/data",
      "pdqDailyUrl": "https://www.producer.com/market-update/daily-grain-prices-in-western-canada-112/",
      "pdqCanolaUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-18/",
      "iceFutures": {
        "asOf": "Dec 18, 2026 (Close)",
        "sourceLabel": "ICE Futures / Western Producer",
        "sourceTier": "Official Exchange",
        "sourceUrl": "https://www.producer.com/market-update/ice-review-canola-ends-week-on-firm-footing/",
        "contracts": [
          {
            "contract": "Mar '27",
            "cadTonne": 784.6,
            "cadBu": 17.79,
            "changePct": "+0.73%",
            "volume": "85,587 total"
          },
          {
            "contract": "Jan '27 (Dec 16 Rayglen)",
            "cadTonne": 739.3,
            "cadBu": 16.77,
            "changePct": "Rebounded",
            "volume": "Expiring"
          },
          {
            "contract": "May '27 (Dec 16 ref)",
            "cadTonne": 758.0,
            "cadBu": 17.19,
            "changePct": "Firm WoW",
            "volume": "—"
          },
          {
            "contract": "Jul '27 (PDQ carry)",
            "cadTonne": 795.0,
            "cadBu": 18.03,
            "changePct": "+$0.58–$0.72/bu carry",
            "volume": "—"
          }
        ]
      },
      "pdqRegional": {
        "asOf": "Dec 18, 2026 (Canola) · Dec 14, 2026 (Cereals/Peas)",
        "sourceLabel": "PDQ (Alberta Grains / SaskCanola / SaskWheat)",
        "sourceTier": "Producer Commission Index",
        "sourceUrl": "https://www.pdqinfo.ca/",
        "dailyReportUrl": "https://www.producer.com/market-update/daily-grain-prices-in-western-canada-112/",
        "canolaCurveUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-18/",
        "quadrants": {
          "nw": {
            "label": "NW Sask",
            "areas": "Saskatoon, Battleford & Lloydminster",
            "canolaTonne": 709.89,
            "canolaBu": 16.1,
            "canolaCurve": {
              "spot": 16.1,
              "jan": 16.14,
              "feb": 16.3,
              "mar": 16.33,
              "may": 16.6,
              "jul": 16.68,
              "sep": 15.37
            },
            "cwrsTonne": 312.89,
            "cwrsBu": 8.52,
            "cwadTonne": 295.51,
            "cwadBu": 8.04,
            "cpsrTonne": 256.69,
            "cpsrBu": 6.99,
            "peasTonne": 380.81,
            "peasBu": 10.36
          },
          "sw": {
            "label": "SW Sask",
            "areas": "Swift Current, Kindersley & Maple Creek",
            "canolaTonne": 717.38,
            "canolaBu": 16.27,
            "canolaCurve": {
              "spot": 16.27,
              "jan": 16.29,
              "feb": 16.45,
              "mar": 16.45,
              "may": 16.81,
              "jul": 16.98,
              "sep": 15.75
            },
            "cwrsTonne": 296.45,
            "cwrsBu": 8.07,
            "cwadTonne": 295.64,
            "cwadBu": 8.05,
            "cpsrTonne": 251.97,
            "cpsrBu": 6.86,
            "peasTonne": 383.04,
            "peasBu": 10.42
          },
          "ne": {
            "label": "NE Sask",
            "areas": "Melfort, Tisdale & Prince Albert",
            "canolaTonne": 710.77,
            "canolaBu": 16.12,
            "canolaCurve": {
              "spot": 16.12,
              "jan": 16.16,
              "feb": 16.32,
              "mar": 16.32,
              "may": 16.57,
              "jul": 16.84,
              "sep": 15.49
            },
            "cwrsTonne": 307.93,
            "cwrsBu": 8.38,
            "cwadTonne": null,
            "cwadBu": null,
            "cpsrTonne": 241.31,
            "cpsrBu": 6.57,
            "peasTonne": 380.63,
            "peasBu": 10.36
          },
          "se": {
            "label": "SE Sask",
            "areas": "Regina, Moose Jaw, Weyburn & Yorkton",
            "canolaTonne": 720.47,
            "canolaBu": 16.34,
            "canolaCurve": {
              "spot": 16.34,
              "jan": 16.41,
              "feb": 16.53,
              "mar": 16.54,
              "may": 16.89,
              "jul": 17.03,
              "sep": 15.91
            },
            "cwrsTonne": 289.89,
            "cwrsBu": 7.89,
            "cwadTonne": 300.5,
            "cwadBu": 8.18,
            "cpsrTonne": 246.26,
            "cpsrBu": 6.7,
            "peasTonne": 370.98,
            "peasBu": 10.1
          }
        }
      },
      "sourceGuide": [
        {
          "title": "ICE Futures U.S. — Canola (RS)",
          "tier": "Official Exchange",
          "tierTone": "success",
          "cadence": "Daily / 15-min delayed",
          "covers": "Global canola price discovery (Jan '27 – Mar '28 contracts, CAD/tonne).",
          "url": "https://www.ice.com/products/251/Canola-Futures/data",
          "linkLabel": "ICE Canola Futures"
        },
        {
          "title": "PDQ (Price & Data Quotes)",
          "tier": "Producer Commission Index",
          "tierTone": "success",
          "cadence": "Daily elevator close",
          "covers": "4-quadrant Saskatchewan regional elevator cash averages (CWRS, CWAD, CPSR, Canola, Yellow Peas).",
          "url": "https://www.pdqinfo.ca/",
          "linkLabel": "PDQinfo Portal"
        },
        {
          "title": "AAFC, CGC & Statistics Canada",
          "tier": "Government / Crown",
          "tierTone": "success",
          "cadence": "Monthly & seasonal",
          "covers": "Crop-year SK spot averages, Harvest Sample grade/protein surveys, & Table 32-10-0077-01 farm prices.",
          "url": "https://agriculture.canada.ca/en/sector/crops/reports-statistics/canada-outlook-principal-field-crops-2026-11-19",
          "linkLabel": "AAFC Field Crop Outlook"
        },
        {
          "title": "Rayglen Commodities (Saskatoon)",
          "tier": "Licensed SK Broker",
          "tierTone": "primary",
          "cadence": "Weekly SK trade report",
          "covers": "Non-futures FOB farm bids for lentils, peas, flax, mustard, chickpeas, canaryseed & barley.",
          "url": "https://www.rayglen.com/rayglen-market-comments-december-9-2026/",
          "linkLabel": "Rayglen Market Report"
        },
        {
          "title": "Canfax & SCIC LPI Connect",
          "tier": "Industry & Crown Index",
          "tierTone": "success",
          "cadence": "Daily / Weekly cattle",
          "covers": "Western Canadian fed steer/heifer settlements, cull cows, boxed beef cutouts & LPI floor indices.",
          "url": "https://abpdaily.com/cattle-report/",
          "linkLabel": "Canfax Weekly Report"
        },
        {
          "title": "SLS Saskatoon & Heartland SK",
          "tier": "Direct SK Auction Ring",
          "tierTone": "primary",
          "cadence": "Sale-day auction results",
          "covers": "Actual Saskatchewan ring weights and head counts across Saskatoon, Yorkton, Swift Current & Moose Jaw.",
          "url": "https://www.saskatoonlivestocksales.com/market-report/",
          "linkLabel": "SLS Ring Report"
        }
      ]
    },
    "livestock": {
      "summaryDate": "SLS Dec 15, 2026 (805 head) · Canfax Dec 14 / ABP Dec 18",
      "slsWeights": [
        {
          "weight": "300 lb",
          "steers": "$6.35 – $8.04",
          "heifers": "$6.91 – $7.50"
        },
        {
          "weight": "400 lb",
          "steers": "$6.85 – $8.04",
          "heifers": "$5.90 – $6.91"
        },
        {
          "weight": "500 lb",
          "steers": "$5.90 – $7.04",
          "heifers": "$5.21 – $6.21"
        },
        {
          "weight": "600 lb",
          "steers": "$5.20 – $6.07",
          "heifers": "$4.58 – $5.33"
        },
        {
          "weight": "700 lb",
          "steers": "$4.84 – $5.58",
          "heifers": "$4.40 – $4.98"
        },
        {
          "weight": "800 lb",
          "steers": "$4.30 – $4.61",
          "heifers": "$4.00 – $4.40"
        },
        {
          "weight": "900 lb",
          "steers": "$4.00 – $4.25",
          "heifers": "$3.82 – $4.20"
        },
        {
          "weight": "1000 lb",
          "steers": "$3.60 – $3.85",
          "heifers": "$3.79 – $3.98"
        }
      ],
      "benchmarks": [
        {
          "label": "AB Direct Fed Cattle — Dressed & Live Trend",
          "value": "$474.50–$477.50/cwt rail FOB · $293.00/cwt live FOB (U.S. sales)",
          "asOf": "Dec 14, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "Canfax / ABP Daily",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
        },
        {
          "label": "AB Fed Steers & Heifers (Official Canfax Avg)",
          "value": "Live avg ~$285.00/cwt (mostly steady WoW) · 1st-half Jan delivery",
          "asOf": "Wk of Dec 14, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "Canfax / ABP Daily",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
        },
        {
          "label": "SCIC / Western LPI Coverage Index",
          "value": "Mar 8: Fed $282 / SKMan Feeder $438 · May 31: Fed $302 · Aug 23: SKMan $446",
          "asOf": "Dec 10, 2026",
          "sourceTier": "Government / Crown",
          "sourceTierTone": "success",
          "sourceLabel": "LPI Index (ABP / SCIC)",
          "sourceUrl": "https://abpdaily.com/cattle-report/"
        },
        {
          "label": "D1 / D2 Cull Cows (SLS Ring & Canfax)",
          "value": "SLS D1/D2 Cows $1.90–$2.20/lb · Mature Bulls $2.20–$2.40/lb · AB D2 Avg $202.50/cwt (-$4 WoW)",
          "asOf": "Dec 15, 2026",
          "sourceTier": "Industry & SK Ring",
          "sourceTierTone": "primary",
          "sourceLabel": "ABP / SLS Report",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
        },
        {
          "label": "Mature Bulls & Bred Females (SLS & Canfax)",
          "value": "SLS Good Bred Cows $6,000–$7,200/hd (Med $4,700–$5,900) · Canfax AB Avg $5,450 / Bred Heifers $6,300",
          "asOf": "Dec 15, 2026",
          "sourceTier": "Industry & SK Ring",
          "sourceTierTone": "primary",
          "sourceLabel": "Canfax / ABP Daily",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
        },
        {
          "label": "U.S. Trade & Cutout Trend",
          "value": "US Live $208–$212 NE/IA (-$8–$10), $215–$216 TX/KS (-$4–$5) · Rail $328–$335 (-$12–$15)",
          "asOf": "Dec 14, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "ABP Cattle Report",
          "sourceUrl": "https://abpdaily.com/cattle-report/"
        },
        {
          "label": "Western Feeder Tone",
          "value": "Canfax feeders -$7–$9/cwt WoW · AB 850-lb steers -$6 (annual lows) · Elec 900–975 lb Mar/Apr $450–$462/cwt",
          "asOf": "Wk of Dec 14, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "Canfax / ABP Daily",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
        }
      ],
      "upcomingSales": [
        {
          "text": "SLS (Saskatoon Livestock Sales): Tue Regular & Presort Cattle Sales (Sun 1–9 PM drop-off) · Fri Bred Cow & Heifer Specials.",
          "sourceLabel": "SLS Saskatoon",
          "sourceUrl": "https://www.saskatoonlivestocksales.com/"
        },
        {
          "text": "Heartland Livestock Services: Tue Swift Current (9:00 AM) · Wed Yorkton & Moose Jaw · Thu Prince Albert regular cattle rings.",
          "sourceLabel": "Heartland Livestock",
          "sourceUrl": "https://www.hls.ca/"
        },
        {
          "text": "Johnstone Auction Mart (Moose Jaw): Regular weekly feeder/slaughter sales + Saturday Bred Cow & Heifer feature rings.",
          "sourceLabel": "Johnstone Auction",
          "sourceUrl": "https://www.johnstoneauction.ca/"
        },
        {
          "text": "Northern Livestock Sales (Lloydminster / Prince Albert / Meadow Lake): Tue–Thu weekly presort, feeder & bred cattle rings (CCIA RFID mandatory).",
          "sourceLabel": "Northern Livestock",
          "sourceUrl": "https://www.northernlivestocksales.ca/"
        }
      ],
      "lpi": {
        "winterNote": "LPI runs on Alberta Mountain Time (ABT). Because Saskatchewan stays on CST year-round, winter hours (Nov–Mar) shift +1 hour in Saskatchewan.",
        "claimWindow": "Monday: 3:00 PM – 12:00 AM SK CST (Winter) / 2:00–11:00 PM SK CST (Summer). Final 4 weeks of policy; auto-settles in week 4 if in claim position (hogs auto-trigger).",
        "purchaseWindow": "Tue / Wed / Thu: 3:00 PM – 12:00 AM SK CST (Winter) / 2:00–11:00 PM SK CST (Summer). Feeder & Fed open year-round (12–36 wks; 60 continuous days ownership).",
        "calfWindow": "LPI Calf Seasonal Window: February to mid-June 2027 (covers calves marketed Sept–Feb) via LPI Connect."
      },
      "slsUrl": "https://www.saskatoonlivestocksales.com/market-report/",
      "canfaxUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/",
      "lpiUrl": "https://www.scic.ca/livestock-price-insurance"
    },
    "inputs": {
      "pulseCards": [
        {
          "title": "Nitrogen (Urea / NH3 / UAN)",
          "badge": "Better Value Ratio",
          "tone": "success",
          "body": "DTN Dec 16 survey shows urea (~,013 CAD/t at Dec 18 FX, -5 vs Dec 9) holds a better crop-value ratio than phosphate despite 2026 Hormuz disruptions.",
          "advice": "Layer spring N needs on dips or match partial tons with forward grain sales; prep for Feb 3 SWEAP split-N rebate.",
          "sourceLabel": "DTN Dec 16",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher"
        },
        {
          "title": "Phosphate (MAP/DAP) & Sulphur Relief",
          "badge": "Sulphur -50% Off Peak",
          "tone": "warning",
          "body": "MAP remains tight (~$1,598 CAD/t est), but Argus reported Dec 11 that global sulphur fell by half from Q3 2026 highs (Mosaic/Nutrien curbed P runs), pointing to gradual 2027 relief.",
          "advice": "Review 2026 soil lab results before locking full-rate MAP; trim P on high-testing fields and evaluate starter bands.",
          "sourceLabel": "Western Producer",
          "sourceUrl": "https://www.producer.com/markets/sulphur-prices-plummeting/"
        },
        {
          "title": "Farm Fuel & Excise Watch",
          "badge": "SK Diesel $1.91–$1.98/L",
          "tone": "success",
          "body": "Brent fell 6% Friday to $84.77 & WTI hit $77.20 (-7% WoW), pulling Kalibrate Dec 11 pump diesel down to $1.91/L in Regina and $1.98/L in Saskatoon.",
          "advice": "Price bulk winter purple diesel dips now while keeping SK Fuel Tax Exemption permits current ahead of Apr 1, 2027 federal excise expiry.",
          "sourceLabel": "SK Fuel Exemption",
          "sourceUrl": "https://sets.saskatchewan.ca/rptp/portal/footer/taxinformation/fuel_tax_exemptions"
        }
      ],
      "promos": [
        {
          "program": "BayerValue West & Early Book",
          "window": "Oct 1, 2026 – Mar 12, 2027",
          "offer": "Trait rewards (TruFlex/DEKALB) + rebates on Raxil PRO, Huskie PRE, Prosaro PRO, Delaro Complete (select promos up to 50%)",
          "tip": "Stack DEKALB seed + crop protection tiers before Mar 12 Early Book cutoff (GrowerPrograms.ca).",
          "sourceLabel": "BayerValue / GrowerPrograms",
          "sourceUrl": "https://www.cropscience.bayer.ca/rewards/bayervalue"
        },
        {
          "program": "BrettYoung 2027 Canola Early Book",
          "window": "Bonus 2 ends Mar 5, 2027",
          "offer": "$25/bag (15–39 bags), $35/bag (40–79), $50/bag (80+) + draw for 3 × $5,000 Milwaukee tool vouchers (to Jun 30)",
          "tip": "Bonus 1 closed Nov 13; ask retailer about BY 6217TF special pricing before Bonus 2 closes Mar 5.",
          "sourceLabel": "BrettYoung Early Book",
          "sourceUrl": "https://brettyoung.ca/2027canola/"
        },
        {
          "program": "BASF Ag Rewards Western 2027",
          "window": "Opened Oct 1, 2026",
          "offer": "Tiered grower rewards across qualifying BASF herbicides, fungicides & seed treatments",
          "tip": "Run the BASF Reward Calculator and compare InVigor + chem stacking against generic actives.",
          "sourceLabel": "BASF AgSolutions West",
          "sourceUrl": "https://agriculture.basf.ca/west/programs/ag-rewards.html"
        },
        {
          "program": "Corteva Flex+ & Range/Pasture",
          "window": "2027 Season Open",
          "offer": "Canola/corn/soy seed + crop protection stacking tiers; 8% rebate on $1,400+ Range & Pasture products",
          "tip": "Don't overlook the 8% Range & Pasture Partner rebate for cattle pasture brush/weed control (corteva.com/ca-en).",
          "sourceLabel": "Corteva Flex+ West",
          "sourceUrl": "https://www.corteva.ca/en/offers/flex-rewards.html"
        },
        {
          "program": "Syngenta Partner Program West",
          "window": "Buy Nov 1, 2026 – Oct 31, 2027 · Reg Sep 30, 2027",
          "offer": "Portfolio crop protection & seed care rebates (auto-enrolled if paid a 2026 cheque)",
          "tip": "Ask your Syngenta rep about family-farm householding to group purchases into higher reward tiers.",
          "sourceLabel": "Syngenta Canada",
          "sourceUrl": "https://www.syngenta.ca/partnerprogram/westindex"
        }
      ]
    },
    "deadlines": [
      {
        "date": "2026-12-31",
        "label": "Dec 31, 2026",
        "program": "SCIC Crop Insurance Premiums & Claims + Tax Year-End",
        "action": "Pay 2026 premiums in full & submit final claims; complete calendar-year tax prepays & CCA purchases.",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "date": "2027-01-12",
        "label": "Jan 12–14, 2027",
        "program": "Sask Crops Forum (FREE Producers) & Crop Production Show",
        "action": "Saskatoon (WDM & Prairieland Park) — commodity AGMs & market outlook sessions.",
        "sourceLabel": "SaskCrops & CPS",
        "sourceUrl": "https://www.saskcrops.com/"
      },
      {
        "date": "2027-01-26",
        "label": "Jan 26, 2027",
        "program": "Saskatchewan Cattle Association AGM & Beef Tech Breakfast",
        "action": "WDM Saskatoon (replaces paused multi-day 2027 SBIC).",
        "sourceLabel": "SCA Events",
        "sourceUrl": "https://www.saskbeef.com/"
      },
      {
        "date": "2027-02-03",
        "label": "Feb 3, 2027",
        "program": "SWEAP / OFCAF Intake Reopens (SK Watersheds)",
        "action": "Apply early for cost-share on split-N equipment, soil testing/mapping & cover crops.",
        "sourceLabel": "SWEAP Portal",
        "sourceUrl": "https://saskwatersheds.ca/programs/"
      },
      {
        "date": "2027-02-15",
        "label": "Feb – mid-June 2027",
        "program": "SCIC LPI Calf Seasonal Window",
        "action": "Buy calf price insurance policies (Tue–Thu) for calves marketed Sept–Feb.",
        "sourceLabel": "SCIC LPI",
        "sourceUrl": "https://www.scic.ca/livestock-price-insurance"
      },
      {
        "date": "2027-03-05",
        "label": "Mar 5, 2027",
        "program": "BrettYoung Canola Early Book Bonus 2",
        "action": "Lock $25–$50/bag canola seed rebates before Bonus 2 closes.",
        "sourceLabel": "BrettYoung",
        "sourceUrl": "https://brettyoung.ca/2027canola/"
      },
      {
        "date": "2027-03-12",
        "label": "Mar 12, 2027",
        "program": "BayerValue West Early Book Deadline",
        "action": "Complete qualifying seed treatment, herbicide & fungicide orders (GrowerPrograms.ca).",
        "sourceLabel": "BayerValue",
        "sourceUrl": "https://www.cropscience.bayer.ca/rewards/bayervalue"
      },
      {
        "date": "2027-03-31",
        "label": "Mar 31, 2027",
        "program": "SCIC Crop Insurance Contract Change Deadline",
        "action": "Apply, reinstate, cancel, or modify 2027 Crop Insurance contracts & coverage levels.",
        "sourceLabel": "SCIC Crop Ins.",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "date": "2027-04-01",
        "label": "Apr 1, 2027",
        "program": "Federal Fuel Excise Relief Expiry & 2027 APP Opening",
        "action": "Check bulk fuel rates before excise relief ends; apply for 2027 APP cash advances.",
        "sourceLabel": "CCGA APP · SK Tax",
        "sourceUrl": "https://www.ccga.ca/cash-advance/dates-and-deadlines"
      },
      {
        "date": "2027-04-30",
        "label": "Apr 30, 2027",
        "program": "2027 AgriStability Enrolment + FRWIP Dam Pre-Approval",
        "action": "Enrol for 2027 AgriStability; submit FRWIP small-dam & water project pre-approval applications.",
        "sourceLabel": "AAFC / FRWIP",
        "sourceUrl": "https://agriculture.canada.ca/en/programs/agristability"
      },
      {
        "date": "2027-05-31",
        "label": "May 15–31, 2027",
        "program": "SCIC Bee (15), Camelina/Chickpea (21), Corn (30), Contract Price Option (31)",
        "action": "Lock Contract Price Option on eligible contracted acres by May 31.",
        "sourceLabel": "SCIC Contracts",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "date": "2027-06-25",
        "label": "Jun 20 & Jun 25, 2027",
        "program": "SCIC Final Seeding (Jun 20) & Seeded Acreage Report (Jun 25)",
        "action": "Submit Seeded Acreage Report & Stored Grain Declaration by Jun 25 to protect claim eligibility.",
        "sourceLabel": "SCIC Acreage",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "date": "2027-06-30",
        "label": "Jun 30, 2027",
        "program": "2026 AgriStability & AgriInvest Statement A (No Penalty)",
        "action": "Submit via AgConnect/SCIC without penalty ($500/mo late penalty starts Jul 1; final cutoff Sep 30).",
        "sourceLabel": "AAFC AgriStability",
        "sourceUrl": "https://agriculture.canada.ca/en/programs/agristability"
      },
      {
        "date": "2027-09-30",
        "label": "Sep 30, 2027",
        "program": "SCIC Forage Report + Final 2026 AgriStability + Syngenta Reg",
        "action": "Final 2026 tax/AgriStability filing deadline & Syngenta Partner online registration.",
        "sourceLabel": "SCIC · Syngenta",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "date": "2027-11-15",
        "label": "Nov 15, 2027",
        "program": "SCIC Harvest Production Declaration & Fall Seeded Report",
        "action": "Submit 2027 harvest yields & fall rye/winter wheat seeded acres.",
        "sourceLabel": "SCIC Harvest",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "date": "2028-02-01",
        "label": "Feb 1, 2028",
        "program": "Sustainable CAP Final Rebate Claim Deadline",
        "action": "Submit final paid claims for 2023–2028 FRWIP, RALP & Biosecurity projects.",
        "sourceLabel": "SK CAP Programs",
        "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers"
      }
    ],
    "grants": [
      {
        "program": "Advance Payments Program (APP)",
        "status": "Open",
        "tone": "success",
        "benefit": "Up to $1,000,000 total; 2026 program year sets $250,000 interest-free (non-canola) & $500,000 interest-free (canola)",
        "rules": "Up to 18 months repayment (crops) / 24 months (cattle & bison) via CCGA, ACC, etc.",
        "sourceLabel": "CCGA APP Portal",
        "sourceUrl": "https://www.ccga.ca/cash-advance"
      },
      {
        "program": "FRWIP (Water Infrastructure)",
        "status": "Open",
        "tone": "success",
        "benefit": "50% rebate up to $75,000 (wells, dugouts, buried pipelines, small dams); 90% up to $10,000/project well decommissioning",
        "rules": "Build-then-claim for wells/dugouts/pipelines; small dams require pre-approval by Apr 30, 2027. Claims due Feb 1, 2028.",
        "sourceLabel": "SK Water Rebate",
        "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers/farm-and-ranch-water-infrastructure-program"
      },
      {
        "program": "RALP (Resilient Ag Landscapes)",
        "status": "Pre-Approval First",
        "tone": "primary",
        "benefit": "Grazing cross-fencing (60%, $3,231/km, to $20k); cropland to tame forage (50%, $30k–$60k); wintering sites (60%, to $50k)",
        "rules": "Must obtain pre-approval BEFORE starting work (old boundary fence replacements excluded).",
        "sourceLabel": "SK Ag Programs",
        "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers/resilient-agricultural-landscapes-program"
      },
      {
        "program": "Animal Health & Biosecurity",
        "status": "Open",
        "tone": "success",
        "benefit": "Cost-share rebate on livestock handling systems, RFID readers & biosecurity fencing",
        "rules": "Build-then-claim; new-entrant path under $50k income available via SK Ag Knowledge Centre (1-866-457-2377).",
        "sourceLabel": "SK Ag Portal",
        "sourceUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers/animal-health-and-biosecurity-program"
      },
      {
        "program": "SWEAP / OFCAF (Watersheds)",
        "status": "Reopens Feb 3, 2027",
        "tone": "warning",
        "benefit": "Cost-share (up to 85% OFCAF) on split-N application equipment, soil testing/mapping & cover crops",
        "rules": "Prepare equipment quotes and agronomy plans in January for the Feb 3 reopening.",
        "sourceLabel": "SWEAP Portal",
        "sourceUrl": "https://saskwatersheds.ca/programs/"
      },
      {
        "program": "AgriStability & AgriInvest",
        "status": "2026/27 Cycle",
        "tone": "success",
        "benefit": "Whole-farm margin protection (AgriStability) + 1% matching savings up to $10,000/yr (AgriInvest)",
        "rules": "AgriInvest match & SK CAP programs require the free online Agri-Environmental Risk Assessment.",
        "sourceLabel": "AAFC Programs",
        "sourceUrl": "https://agriculture.canada.ca/en/programs/agriinvest"
      }
    ],
    "policyAlerts": [
      {
        "title": "EFP Decommissioned → Online Agri-Environmental Risk Assessment",
        "body": "Saskatchewan retired the old Environmental Farm Plan on Dec 31, 2024. Complete the free online Agri-Environmental Risk Assessment before applying for FRWIP, RALP, or AgriInvest matching funds.",
        "sourceLabel": "SK Risk Assessment",
        "sourceUrl": "https://agriculture.canada.ca/en/programs/agriinvest/resources/agriinvest-fact-sheets"
      },
      {
        "title": "Federal Fuel Charge & Carbon Rebate Ended",
        "body": "Federal consumer carbon pricing ended Apr 1, 2025 (repealed Mar 2026). 2024–25 was the final Return of Fuel Charge Proceeds to Farmers Tax Credit. Watch Apr 1, 2027 for scheduled return of full federal fuel excise tax rates.",
        "sourceLabel": "SK Fuel Tax Info",
        "sourceUrl": "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-carbon-rebate/what-changed.html"
      },
      {
        "title": "SaskCanola + SaskFlax Amalgamated into SaskOilseeds",
        "body": "Merged Aug 2024 to represent SK canola and flax growers jointly. SaskOilseeds' AGM runs Jan 13, 2027 at Sask Crops Forum in Saskatoon.",
        "sourceLabel": "SaskCrops Forum",
        "sourceUrl": "https://saskoilseeds.com/"
      },
      {
        "title": "SK Fall Sitting Wraps: Research Farms & Farmland Security Review",
        "body": "SK Ag Minister David Marit targets an early-January agreement with Ottawa on transferring Indian Head and Scott research farms, plus a Farmland Security Board public consultation report ahead of the March 8 spring session.",
        "sourceLabel": "DiscoverMooseJaw",
        "sourceUrl": "https://www.discovermoosejaw.com/articles/the-fall-sitting-of-saskatchewan-legislature-ends-while-work-continues-on-key-agriculture-issues"
      }
    ],
    "globalNews": [
      {
        "title": "ICE Canola Rebounds +$40/t Off 8-Month Lows as Exports Surge +87% WoW",
        "body": "CGC Week 19 data showed 153,900 t of weekly canola exports (YTD 3.5 MMT, +1.0 MMT ahead of last year) and 8.5 MMT YTD producer deliveries, lifting Mar '27 canola to $784.60/t Dec 18.",
        "sourceLabel": "Western Producer",
        "sourceUrl": "https://www.producer.com/market-update/ice-review-canola-ends-week-on-firm-footing/"
      },
      {
        "title": "U.S. Launches Compliance Review of JBS & National Beef Amid Record Carcass Weights",
        "body": "Canfax flags a newly announced U.S. government compliance review of JBS Foods and National Beef alongside record-heavy Western Canadian steer carcass weights and larger Dec 1 AB/SK cattle-on-feed.",
        "sourceLabel": "Canfax / ABP Daily",
        "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-14-2026/"
      },
      {
        "title": "Canada–India CEPA Pulse Framework & Rising 2027 Canola Acreage Expectations",
        "body": "Post-Dec 12 Canada–India trade talks continue to anchor 2027 yellow pea seed interest ($10.00–$10.50 FOB) while analysts project higher 2027 Western Canadian canola acres despite Southern Hemisphere wheat competition.",
        "sourceLabel": "Rayglen / WP",
        "sourceUrl": "https://www.rayglen.com/rayglen-market-comments-december-16-2026/"
      },
      {
        "title": "BoC Prime Confirmed 4.95% (Dec 16) With Nov CPI at 2.4% & Loonie at 0.6932",
        "body": "Following December's 25-bps rate hike to 2.75% (next decision Jan 27, 2027), chartered bank prime sits at 4.95% while USD/CAD at 1.4426 cushions Prairie grain & cattle basis.",
        "sourceLabel": "Bank of Canada",
        "sourceUrl": "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/"
      }
    ],
    "events": [
      {
        "date": "Jan 8–9, 2027",
        "name": "Crop Production Week Early AGMs",
        "location": "Saskatoon, SK",
        "category": "Crops",
        "cost": "Member AGMs / Varies",
        "note": "Sask Mustard & specialty commission meetings (cropweek.com).",
        "sourceLabel": "CropWeek.com",
        "sourceUrl": "https://www.cropweek.com/"
      },
      {
        "date": "Jan 12–13, 2027",
        "name": "Sask Crops Forum",
        "location": "Western Development Museum, Saskatoon",
        "category": "Crops",
        "cost": "FREE (Reg. Producers) / $125 Gen",
        "note": "Joint AGMs & keynotes for SaskWheat, SaskBarley, SaskOats, SaskOilseeds & Sask Pulse Growers (saskcrops.com).",
        "sourceLabel": "SaskCrops.com",
        "sourceUrl": "https://www.saskcrops.com/"
      },
      {
        "date": "Jan 12–14, 2027",
        "name": "Western Canadian Crop Production Show",
        "location": "WTC Saskatoon at Prairieland Park",
        "category": "Expo",
        "cost": "Admission / Passes",
        "note": "Flagship prairie crop production & equipment trade show (cropproductionshow.com).",
        "sourceLabel": "CropProductionShow",
        "sourceUrl": "https://www.cropproductionshow.com/"
      },
      {
        "date": "Jan 19–21, 2027",
        "name": "Manitoba Ag Days",
        "location": "Brandon, MB",
        "category": "Expo",
        "cost": "Ticketed",
        "note": "Major border equipment & input showcase for Eastern Saskatchewan farms.",
        "sourceLabel": "AgDays.com",
        "sourceUrl": "https://www.agdays.com/"
      },
      {
        "date": "Jan 26, 2027",
        "name": "SCA AGM & Beef Tech Breakfast",
        "location": "Western Development Museum, Saskatoon",
        "category": "Livestock",
        "cost": "TBA (saskbeef.com)",
        "note": "Focused 1-day cattle producer event replacing the paused 2027 multi-day SBIC.",
        "sourceLabel": "SaskBeef.com",
        "sourceUrl": "https://www.saskbeef.com/"
      },
      {
        "date": "Feb 9–11, 2027",
        "name": "29th Western Canada Feedlot Management School",
        "location": "Saskatoon, SK (SCFA)",
        "category": "Livestock",
        "cost": "Registration (saskcattle.com)",
        "note": "Low-stress handling, bunk/ration management & feedlot economics.",
        "sourceLabel": "SaskCattle.com",
        "sourceUrl": "https://www.saskcattle.com/"
      },
      {
        "date": "Feb 26, 2027",
        "name": "Saskatchewan Stock Growers (SSGA) Semi-Annual Meeting",
        "location": "Saskatchewan (skstockgrowers.com)",
        "category": "Livestock",
        "cost": "FREE",
        "note": "10:00 AM – 10:00 PM; cattle policy, forage & grazing updates.",
        "sourceLabel": "SKStockGrowers",
        "sourceUrl": "https://skstockgrowers.com/"
      },
      {
        "date": "Mar 9–11, 2027",
        "name": "SARM Annual Convention & Trade Show",
        "location": "Prairieland Park, Saskatoon",
        "category": "Expo",
        "cost": "Delegate / Trade Show",
        "note": "Rural municipal policy, roads, bridges, pest control & infrastructure.",
        "sourceLabel": "SARM.ca",
        "sourceUrl": "https://sarm.ca/"
      },
      {
        "date": "Mar 16–18, 2027",
        "name": "Canada's Farm Show Regina (Presented by Bunge)",
        "location": "REAL District, Regina",
        "category": "Expo",
        "cost": "Show Passes (realdistrict.ca)",
        "note": "9 AM – 4 PM daily; dryland farming, Innovation Alley & global buyers.",
        "sourceLabel": "REAL District",
        "sourceUrl": "https://www.realdistrict.ca/canadas-farm-show/"
      },
      {
        "date": "Jul 20–22, 2027",
        "name": "Ag in Motion (#AIM27)",
        "location": "Discovery Farm, Langham, SK",
        "category": "Expo",
        "cost": "Show Tickets (aginmotion.ca)",
        "note": "Western Canada's largest outdoor farm expo (live demos & plots). Also watch July Agri-ARM & SaskCrops field tours.",
        "sourceLabel": "AgInMotion.ca",
        "sourceUrl": "https://aginmotion.ca/"
      },
      {
        "date": "Nov 9–10, 2027",
        "name": "SARM Midterm Convention",
        "location": "Regina, SK",
        "category": "Expo",
        "cost": "Delegate Reg",
        "note": "Fall RM resolutions & provincial policy briefings.",
        "sourceLabel": "SARM.ca",
        "sourceUrl": "https://sarm.ca/"
      },
      {
        "date": "Nov 22–27, 2027",
        "name": "Canadian Western Agribition (#CWA27)",
        "location": "REAL District, Regina",
        "category": "Livestock",
        "cost": "Passes (agribition.com)",
        "note": "International livestock genetics, purebred bull/female sales & commercial cattle showcase.",
        "sourceLabel": "Agribition.com",
        "sourceUrl": "https://www.agribition.com/"
      }
    ],
    "mainWebsites": [
      {
        "category": "Grain, Oilseed & Pulse Cash Prices",
        "badge": "Daily Cash Bids",
        "tone": "success",
        "links": [
          {
            "name": "PDQinfo.ca",
            "desc": "Official Saskatchewan regional elevator cash bids & basis (NW/NE/SW/SE)",
            "url": "https://www.pdqinfo.ca/"
          },
          {
            "name": "Farmbucks",
            "desc": "Real-time Prairie elevator & crusher cash bid comparison",
            "url": "https://farmbucks.com/"
          },
          {
            "name": "Rayglen Commodities",
            "desc": "SK peas, lentils, flax, oats & mustard specialty broker bids",
            "url": "https://www.rayglen.com/"
          },
          {
            "name": "StatPub Specialty Pulses",
            "desc": "Global & Prairie pulse, canaryseed, mustard & flax market pricing",
            "url": "https://www.statpub.com/"
          },
          {
            "name": "Statistics Canada Agriculture",
            "desc": "Production of principal field crops, seeded acres & grain stocks",
            "url": "https://www.statcan.gc.ca/"
          },
          {
            "name": "USDA WASDE Report",
            "desc": "Monthly global soybean, corn, wheat & oilseed supply/demand estimates",
            "url": "https://www.usda.gov/about-usda/general-information/staff-offices/office-chief-economist/commodity-markets/wasde-report"
          }
        ]
      },
      {
        "category": "Cattle, LPI & Auction Marts",
        "badge": "Livestock Markets",
        "tone": "warning",
        "links": [
          {
            "name": "Canfax Cattle Market Reports",
            "desc": "Weekly Alberta/Prairie fed steers, heifers, cutouts & fall run volume",
            "url": "https://canfax.ca/resources/reports/daily-cattle-report.html"
          },
          {
            "name": "SCIC Livestock Price Insurance (LPI)",
            "desc": "Monday claims & Tue–Thu feeder/fed/calf coverage login",
            "url": "https://www.scic.ca/livestock-price-insurance"
          },
          {
            "name": "Saskatoon Livestock Sales (SLS)",
            "desc": "Weekly cattle weight-class reports, presorts & bred cow sales",
            "url": "https://www.saskatoonlivestocksales.com/"
          },
          {
            "name": "Heartland Livestock Services",
            "desc": "Swift Current (Tue), Yorkton (Wed), Moose Jaw & PA auction results",
            "url": "https://www.hls.ca/"
          },
          {
            "name": "Johnstone Auction Mart (Moose Jaw)",
            "desc": "Special bred cow/heifer sales & commercial cattle catalogues",
            "url": "https://www.johnstoneauction.ca/"
          }
        ]
      },
      {
        "category": "SK Machinery Dealers & Auctions",
        "badge": "Used & New Iron",
        "tone": "primary",
        "links": [
          {
            "name": "AgDealer Saskatchewan",
            "desc": "Province-wide dealer inventory across 25+ SK towns & categories",
            "url": "https://www.agdealer.com/listings/region/saskatchewan"
          },
          {
            "name": "MarketBook Saskatchewan",
            "desc": "CAD pricing for combines, tractors, drills, sprayers & grain carts",
            "url": "https://www.marketbook.ca/listings/farm-equipment-for-sale-in-saskatchewan/?Category=464&State=SASKATCHEWAN"
          },
          {
            "name": "Brandt Agriculture (Deere)",
            "desc": "Used John Deere iron across Saskatoon, PA, Melfort, Watrous & Rosthern",
            "url": "https://more.brandt.ca/john-deere/"
          },
          {
            "name": "Pattison Agriculture (Deere)",
            "desc": "SW & East-Central SK used iron portfolio (1,440+ SK listings)",
            "url": "https://www.pattisonag.com/"
          },
          {
            "name": "South Country Equipment (Deere)",
            "desc": "Regina, Weyburn, Southey, Raymore, Mossbank & Assiniboia Deere iron",
            "url": "https://www.southcountry.ca/"
          },
          {
            "name": "Redhead Equipment / E. Bourassa (CNH)",
            "desc": "Case IH, New Holland & Bourgault inventory across 12+ SK branches",
            "url": "https://www.redheadequipment.ca/"
          },
          {
            "name": "Rocky Mountain Equipment (CNH)",
            "desc": "Case IH & New Holland used finder across SK & Western Canada",
            "url": "https://rockymtn.com/used-equipment/"
          },
          {
            "name": "Ritchie Bros. Agriculture Auctions",
            "desc": "Upcoming Western Canada & SK farm machinery auctions",
            "url": "https://www.rbauction.com/heavy-equipment-auctions"
          }
        ]
      },
      {
        "category": "Inputs, Soil-Zone Rent & Finance",
        "badge": "Costs & Rates",
        "tone": "neutral",
        "links": [
          {
            "name": "Bank of Canada Policy Rate & FX",
            "desc": "2.75% policy interest rate decision (Dec 9) & daily USD/CAD FX",
            "url": "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/"
          },
          {
            "name": "DTN Retail Fertilizer Trends",
            "desc": "Weekly Urea, NH3, MAP, DAP, Potash & UAN retail fertilizer index",
            "url": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/09/fertilizer-prices-remain-varied-5-8"
          },
          {
            "name": "SK Custom & Machinery Rental Guide",
            "desc": "Official SK Ministry of Agriculture 2026–27 custom & bare rental rates",
            "url": "https://publications.saskatchewan.ca/#/products/76527"
          },
          {
            "name": "ExtrAcre SK Land Rent Benchmarks",
            "desc": "Transacted Brown / Dark Brown / Black cash rent averages across 92 RMs",
            "url": "https://auction.extracre.com/page/post-2026-07-03"
          },
          {
            "name": "FCC Farmland & Rental Reports",
            "desc": "Farm Credit Canada provincial land values & 2.90% rent-to-price ratios",
            "url": "https://www.fcc-fac.ca/en/knowledge/economics/2025-farmland-rental-rates"
          },
          {
            "name": "BayerValue West Rebates",
            "desc": "GrowerPrograms (Bayer), BrettYoung Bonus 2, BASF & Corteva Flex+ links",
            "url": "https://www.cropscience.bayer.ca/rewards/bayervalue"
          }
        ]
      },
      {
        "category": "Weather, Grants & Farm Shows",
        "badge": "Claims & Shows",
        "tone": "error",
        "links": [
          {
            "name": "Environment Canada SK Alerts & Forecast",
            "desc": "Active Special Weather Statements, wind warnings & 7-day town forecasts",
            "url": "https://weather.gc.ca/?alertTableFilterProv=SK"
          },
          {
            "name": "Saskatchewan Crop Insurance (SCIC)",
            "desc": "Dec 31 premium/claim cutoff, 2026 base prices & Hail/Crop portal",
            "url": "https://www.scic.ca/crop-insurance/prices"
          },
          {
            "name": "CCGA Advance Payments Program (APP)",
            "desc": "0% interest-free cash advance applications ($250k / $500k canola)",
            "url": "https://www.ccga.ca/cash-advance"
          },
          {
            "name": "SK Ministry of Agriculture CAP Programs",
            "desc": "FRWIP water rebates, RALP, Animal Health & Knowledge Centre (1-866-457-2377)",
            "url": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers"
          },
          {
            "name": "AAFC AgriStability & AgriInvest",
            "desc": "Whole-farm margin protection, 1% match & environmental risk rules",
            "url": "https://agriculture.canada.ca/en/programs/agriinvest"
          },
          {
            "name": "SWEAP / OFCAF (SK Watersheds)",
            "desc": "Split-N/soil-mapping cost share (Feb 3) plus Jan Saskatoon show passes",
            "url": "https://saskwatersheds.ca/programs/"
          }
        ]
      }
    ]
  };

  // Anti-iframe / clickjacking guard for live web origins (skipped on localhost / standalone embed)
  try {
    const isHttp = window.location.protocol.startsWith('http');
    const host = window.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if (isHttp && !isLocal && !window.__EMBEDDED_EDITIONS__ && window.top !== window.self) {
      try {
        window.top.location = window.self.location;
      } catch (frameErr) {
        document.addEventListener('DOMContentLoaded', () => {
          const banner = document.createElement('div');
          banner.className = 'frame-guard-banner';
          banner.innerHTML = `You are viewing Baler Twine inside an external frame. <a href="${CANONICAL_SITE_URL}" target="_top" rel="noopener noreferrer">Open official Baler Twine site &#8599;</a>`;
          document.body.prepend(banner);
        });
      }
    }
  } catch (err) {}

  if (typeof console !== 'undefined' && typeof console.info === 'function') {
    console.info('© 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.');
  }

  document.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest('.brand-logo-img')) {
      e.preventDefault();
    }
  });
  const SK_REGIONS = {
    sw: {
      id: 'sw',
      zone: 'brown',
      label: 'Southwest SK',
      shortLabel: 'SW · Brown Soil',
      zoneTitle: 'Brown Soil Zone',
      towns: 'Swift Current & Maple Creek',
      center: [50.288, -107.794],
      color: '#9F6A1F',
      fillColor: '#C68B3C',
      polygon: [
        [49.00, -110.00],
        [51.62, -110.00],
        [51.52, -109.10],
        [51.35, -108.10],
        [51.20, -107.10],
        [50.82, -106.35],
        [50.20, -106.05],
        [49.65, -105.55],
        [49.00, -104.85]
      ],
      weatherMatch: /Southwest|Swift Current|Maple Creek/i,
      pdqQuadrant: 'sw',
      dealerMatch: /Swift Current|Maple Creek|Shaunavon|Assiniboia|Kyle|Kindersley/i,
      martMatch: /Heartland|Swift Current|Moose Jaw|Johnstone/i
    },
    central: {
      id: 'central',
      zone: 'dark_brown',
      label: 'Central SK',
      shortLabel: 'Central · Dark Brown',
      zoneTitle: 'Dark Brown Soil Zone',
      towns: 'Saskatoon, Rosetown & Outlook',
      center: [52.133, -106.670],
      color: '#7A4E1D',
      fillColor: '#966224',
      polygon: [
        [51.62, -110.00],
        [52.68, -110.00],
        [52.52, -108.45],
        [52.38, -106.60],
        [52.00, -105.25],
        [51.42, -104.65],
        [51.08, -105.60],
        [50.82, -106.35],
        [51.20, -107.10],
        [51.35, -108.10],
        [51.52, -109.10]
      ],
      weatherMatch: /Central.*Saskatoon|Rosetown/i,
      pdqQuadrant: 'nw',
      dealerMatch: /Saskatoon|Rosetown|Biggar|Davidson|Watrous|Rosthern|Outlook|Central Butte|Elrose|Kindersley|Unity|Humboldt/i,
      martMatch: /Saskatoon Livestock Sales|\bSLS\b/i
    },
    south_central: {
      id: 'south_central',
      zone: 'dark_brown',
      label: 'South-Central & SE SK',
      shortLabel: 'South-Central / SE · Dark Brown',
      zoneTitle: 'Dark Brown Soil Zone',
      towns: 'Regina, Moose Jaw & Weyburn',
      center: [50.445, -104.619],
      color: '#633F16',
      fillColor: '#7A4E1D',
      polygon: [
        [50.82, -106.35],
        [51.08, -105.60],
        [51.42, -104.65],
        [50.70, -103.85],
        [50.05, -102.75],
        [49.65, -102.05],
        [49.35, -101.39],
        [49.00, -101.36],
        [49.00, -104.85],
        [49.65, -105.55],
        [50.20, -106.05]
      ],
      weatherMatch: /South-Central|Regina|Moose Jaw/i,
      pdqQuadrant: 'se',
      dealerMatch: /Regina|Emerald Park|Moose Jaw|Weyburn|Raymore|Southey|Mossbank|Montmartre|Avonlea|Estevan|Oxbow|Radville|Redvers|Carlyle|Windthorst|Chamberlin|Moosomin/i,
      martMatch: /Johnstone|Moose Jaw|Heartland/i
    },
    ne_east: {
      id: 'ne_east',
      zone: 'black',
      label: 'East / NE SK',
      shortLabel: 'East / NE · Black Soil',
      zoneTitle: 'Black Soil Zone',
      towns: 'Yorkton, Melfort & PA',
      center: [51.214, -102.463],
      color: '#1B5235',
      fillColor: '#2B6A45',
      polygon: [
        [52.68, -110.00],
        [54.15, -110.00],
        [54.25, -108.30],
        [53.75, -106.10],
        [53.60, -103.80],
        [52.90, -101.68],
        [51.00, -101.52],
        [49.35, -101.39],
        [49.65, -102.05],
        [50.05, -102.75],
        [50.70, -103.85],
        [51.42, -104.65],
        [52.00, -105.25],
        [52.38, -106.60],
        [52.52, -108.45]
      ],
      weatherMatch: /East|Northeast|Yorkton|Melfort|Black/i,
      pdqQuadrant: 'ne',
      dealerMatch: /Yorkton|Melfort|Prince Albert|Humboldt|Wynyard|Kelvington|Preeceville|Moosomin|N\. Battleford|PA/i,
      martMatch: /Yorkton|Prince Albert|Northern Livestock/i
    }
  };
  const DEFAULT_PROFILE = { focus: 'mixed', zone: 'dark_brown', region: 'central', localOnly: true, pinLatLng: null };

  const PAGES = [
    { id: 'summary', label: 'Dashboard', title: 'Dashboard — Farm Intelligence Overview' },
    { id: 'ask-ai', label: 'Ask Baler AI', title: 'Ask Baler AI — Farm Assistant' },
    { id: 'economics', label: 'Farm Economics', title: 'Farm Economics Engine' },
    { id: 'markets', label: 'Markets', title: 'Grain & Livestock Market Intelligence' },
    { id: 'weather', label: 'Weather', title: 'Weather & 4-Hour FutureCast Radar' },
    { id: 'crop-intelligence', label: 'Crop Intelligence', title: 'Crop Intelligence & Growing Degree Days' },
    { id: 'inputs', label: 'Inputs', title: 'Input Price Intelligence & 2027 Budgets' },
    { id: 'equipment', label: 'Equipment', title: 'Equipment Marketplace & Rentals' },
    { id: 'grants', label: 'Grants & Programs', title: 'Grants, Deadlines & Government Programs' },
    { id: 'weekly-intelligence', label: 'Weekly Intelligence', title: 'Personalized Weekly Farm Intelligence' },
    { id: 'this-week', label: 'This Week', title: 'This Week Briefing' },
    { id: 'checklist', label: 'Checklist', title: 'Mon–Fri Farm Checklist' },
    { id: 'events', label: 'Events', title: '2027 Farm Shows & AGMs' },
    { id: 'websites', label: 'Main Websites', title: 'Main SK Farm Websites' },
    { id: 'farm-profiles', label: 'Build My Farm Profile', title: 'Build My Farm Profile & AI Privacy' },
    { id: 'plans', label: 'Open Access', title: 'BALER AI — Open Access' },
    { id: 'admin', label: 'Admin Console', title: 'Administration & Moderation' },
    { id: 'subscribe', label: 'Account', title: 'Account & Member Sign-In' }
  ];
  const SUB_ANCHOR_TO_PAGE = {
    'top-five-wrap': 'this-week',
    'weekly-calls-wrap': 'this-week',
    'carry-calc': 'markets',
    'profit-sim': 'inputs',
    'prepay-calc': 'inputs',
    'dealership-prices-panel': 'equipment',
    'equip-checker': 'equipment'
  };

  let baseEditions = [];
  let allEditions = [];
  let activeEditionId = null;
  let activePageId = 'summary';
  let checklistFilter = 'all';
  let hideDoneTasks = false;
  let eventFilter = 'all';
  let equipFilter = 'all';
  let dealerBrandFilter = 'all';
  let dealerSearchQuery = '';
  let checkerMode = 'equip';
  let profile = { ...DEFAULT_PROFILE };
  let skMap = null;
  let skMapFitted = false;
  let skPolygonLayers = {};
  let skFarmPin = null;
  let farmMapExpanded = false;

  let els = {};

  function resolveElements() {
    els = {
      issueSelect: document.getElementById('issue-select'),
      macroWire: document.getElementById('macro-wire'),
      heroIssue: document.getElementById('hero-issue'),
      heroSeason: document.getElementById('hero-season'),
      heroHeadline: document.getElementById('hero-headline'),
      heroDeck: document.getElementById('hero-deck'),
      topFiveWrap: document.getElementById('top-five-wrap'),
      topFiveGrid: document.getElementById('top-five-grid'),
      topFiveBadge: document.getElementById('top-five-badge'),
      structuredBody: document.getElementById('structured-issue-body'),
      checklistItems: document.getElementById('checklist-items'),
      checklistProgressText: document.getElementById('checklist-progress-text'),
      checklistProgressFill: document.getElementById('checklist-progress-fill'),
      statcanNote: document.getElementById('statcan-note'),
      cropsTbody: document.getElementById('crops-tbody'),
      grainPlaybook: document.getElementById('grain-playbook'),
      carryPresets: document.getElementById('carry-presets'),
      carrySpot: document.getElementById('carry-spot'),
      carryDef: document.getElementById('carry-def'),
      carryMonths: document.getElementById('carry-months'),
      carryRate: document.getElementById('carry-rate'),
      carryStorage: document.getElementById('carry-storage'),
      carryOutput: document.getElementById('carry-output'),
      livestockSummaryDate: document.getElementById('livestock-summary-date'),
      slsWeightsTbody: document.getElementById('sls-weights-tbody'),
      livestockBenchmarks: document.getElementById('livestock-benchmarks'),
      upcomingSalesList: document.getElementById('upcoming-sales-list'),
      lpiWinterNote: document.getElementById('lpi-winter-note'),
      lpiClaimWindow: document.getElementById('lpi-claim-window'),
      lpiPurchaseWindow: document.getElementById('lpi-purchase-window'),
      lpiCalfWindow: document.getElementById('lpi-calf-window'),
      inputsPulseGrid: document.getElementById('inputs-pulse-grid'),
      promosTbody: document.getElementById('promos-tbody'),
      prepDisc: document.getElementById('prep-disc'),
      prepMonths: document.getElementById('prep-months'),
      prepRate: document.getElementById('prep-rate'),
      prepayOutput: document.getElementById('prepay-output'),
      deadlinesTbody: document.getElementById('deadlines-tbody'),
      policyAlertsList: document.getElementById('policy-alerts-list'),
      grantsTbody: document.getElementById('grants-tbody'),
      globalNewsGrid: document.getElementById('global-news-grid'),
      eventsGrid: document.getElementById('events-grid'),
      mainWebsitesGrid: document.getElementById('main-websites-grid'),
      mobileDrawer: document.getElementById('mobile-drawer'),
      mobileMenuBtn: document.getElementById('mobile-menu-btn')
    };
  }
  resolveElements();

  function safeReadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function readStorageWithLegacy(primaryKey, legacyKey, fallback) {
    try {
      const primaryRaw = localStorage.getItem(primaryKey);
      if (primaryRaw !== null) return JSON.parse(primaryRaw);
      if (legacyKey) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (legacyRaw !== null) return JSON.parse(legacyRaw);
      }
      return fallback;
    } catch (err) {
      return fallback;
    }
  }

  function safeWriteStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (err) {}
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toneBadgeClass(tone) {
    if (tone === 'success') return 'badge-success';
    if (tone === 'warning') return 'badge-warning';
    if (tone === 'error') return 'badge-error';
    if (tone === 'primary') return 'badge-primary';
    return 'badge-neutral';
  }

  function isSafeUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
  }

  function renderSourceLink(url, label, pill = false) {
    if (!isSafeUrl(url)) return '';
    const cls = pill ? 'source-pill' : 'source-link';
    return `<a class="${cls}" href="${escHtml(url.trim())}" target="_blank" rel="noopener noreferrer">${escHtml(label || 'Source')} &#8599;</a>`;
  }

  function credTierClass(tierText, tone) {
    const t = String(tierText || '').toLowerCase();
    if (t.includes('u.s.') || t.includes('est') || tone === 'warning') return 'tier-estimate';
    if (t.includes('commission')) return 'tier-commission';
    if (t.includes('broker') || t.includes('auction') || t.includes('ring')) return 'tier-broker';
    return 'tier-official';
  }

  function renderCredibilityMeta(item) {
    if (!item) return '';
    const tier = item.sourceTier
      ? `<span class="cred-tier ${credTierClass(item.sourceTier, item.sourceTierTone)}">${escHtml(item.sourceTier)}</span>`
      : '';
    const asOf = item.asOf ? `<span class="cred-date">As of ${escHtml(item.asOf)}</span>` : '';
    const src = isSafeUrl(item.sourceUrl) ? renderSourceLink(item.sourceUrl, item.sourceLabel || 'Source') : '';
    if (!tier && !asOf && !src) return '';
    return `<div class="cred-meta">${tier}${asOf}${src}</div>`;
  }

  function upsertLinkRow(parentEl, rowId, linksHtml, extraStyle = 'margin-top:6px;') {
    if (!parentEl) return;
    let row = document.getElementById(rowId);
    if (!linksHtml) {
      if (row) row.remove();
      return;
    }
    if (!row) {
      row = document.createElement('div');
      row.id = rowId;
      row.className = 'preset-row';
      row.style.cssText = extraStyle;
      parentEl.appendChild(row);
    }
    row.innerHTML = linksHtml;
  }

  function getActiveEdition() {
    return allEditions.find((e) => e.meta.id === activeEditionId) || allEditions[0];
  }

  function rebuildArchive() {
    allEditions = baseEditions.filter((ed) => ed && ed.meta && ed.meta.id && ed.meta.type !== 'markdown');
    if (!activeEditionId || !allEditions.some((e) => e.meta.id === activeEditionId)) {
      activeEditionId = allEditions[0]?.meta?.id || null;
    }
    renderIssueSelect();
  }

  function renderIssueSelect() {
    const shortMonths = {
      January: 'Jan',
      February: 'Feb',
      March: 'Mar',
      April: 'Apr',
      May: 'May',
      June: 'Jun',
      July: 'Jul',
      August: 'Aug',
      September: 'Sep',
      October: 'Oct',
      November: 'Nov',
      December: 'Dec'
    };
    const compactWeekLabel = (label) => {
      const s = String(label || '');
      const m = s.match(/^Week of\s+([A-Za-z]+)\s+(.+)$/);
      if (!m) return s;
      const abbr = shortMonths[m[1]] || m[1].slice(0, 3);
      return `${abbr} ${m[2]}`;
    };
    els.issueSelect.innerHTML = '';
    allEditions.forEach((ed) => {
      const opt = document.createElement('option');
      opt.value = ed.meta.id;
      const num = ed.meta.issueNumber ? `#${ed.meta.issueNumber} · ` : '';
      const badge = ed.meta.isCustom ? ' (Custom)' : '';
      opt.textContent = `${num}${compactWeekLabel(ed.meta.weekLabel)}${badge}`;
      if (ed.meta.id === activeEditionId) opt.selected = true;
      els.issueSelect.appendChild(opt);
    });
  }

  function getCoreMetrics(ed) {
    const issueDate = ed?.issue_date || ed?.meta?.id || '';
    const bocObj = ed?.boc_policy_rate || {};
    const primeObj = ed?.prime_rate || {};
    const fxObj = ed?.cad_usd || {};
    const canolaObj = ed?.ice_canola_par || {};
    const dieselObj = ed?.sk_diesel || {};
    const weatherAlertObj = ed?.weather_alerts || {};
    const firstIce = ed?.crops?.iceFutures?.contracts?.[0] || {};
    const bocRate = Number.isFinite(Number(bocObj.rate)) ? Number(bocObj.rate) : 2.75;
    const primeRate = Number.isFinite(Number(primeObj.rate))
      ? Number(primeObj.rate)
      : Number((bocRate + 2.20).toFixed(2));
    const locSpread = Number.isFinite(Number(primeObj.locSpread)) ? Number(primeObj.locSpread) : 0.50;
    const locRate = Number.isFinite(Number(primeObj.locRate))
      ? Number(primeObj.locRate)
      : Number((primeRate + locSpread).toFixed(2));
    const cadPerUsd = Number.isFinite(Number(fxObj.cadPerUsd)) ? Number(fxObj.cadPerUsd) : 1.4378;
    const usdPerCad = Number.isFinite(Number(fxObj.usdPerCad))
      ? Number(fxObj.usdPerCad)
      : Number((1 / cadPerUsd).toFixed(4));
    const futuresCadTonne = Number.isFinite(Number(canolaObj.futuresCadTonne))
      ? Number(canolaObj.futuresCadTonne)
      : Number(firstIce.cadTonne || 783.60);
    const futuresCadBu = Number.isFinite(Number(canolaObj.futuresCadBu))
      ? Number(canolaObj.futuresCadBu)
      : Number(firstIce.cadBu || (futuresCadTonne / 44.09245).toFixed(2));
    return {
      issueDate,
      bocPolicy: {
        rate: bocRate,
        bankRate: Number.isFinite(Number(bocObj.bankRate)) ? Number(bocObj.bankRate) : Number((bocRate + 0.25).toFixed(2)),
        changeBps: Number.isFinite(Number(bocObj.changeBps)) ? Number(bocObj.changeBps) : 25,
        asOf: bocObj.asOf || issueDate,
        nextDecision: bocObj.nextDecision || '',
        sourceLabel: bocObj.sourceLabel || 'Bank of Canada',
        sourceUrl: bocObj.sourceUrl || 'https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/'
      },
      prime: {
        rate: primeRate,
        locSpread,
        locRate,
        asOf: primeObj.asOf || issueDate,
        sourceLabel: primeObj.sourceLabel || 'Bank of Canada Prime',
        sourceUrl: primeObj.sourceUrl || 'https://www.bankofcanada.ca/rates/banking-and-financial-statistics/posted-interest-rates-offered-by-chartered-banks/'
      },
      fx: {
        cadPerUsd,
        usdPerCad,
        asOf: fxObj.asOf || issueDate,
        liveNote: fxObj.liveNote || '',
        sourceLabel: fxObj.sourceLabel || 'Bank of Canada FX',
        sourceUrl: fxObj.sourceUrl || 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/'
      },
      canola: (() => {
        const skSpotLowBu = Number.isFinite(Number(canolaObj.skSpotLowBu)) ? Number(canolaObj.skSpotLowBu) : 16.40;
        const skSpotHighBu = Number.isFinite(Number(canolaObj.skSpotHighBu)) ? Number(canolaObj.skSpotHighBu) : 16.60;
        const skSpotMidBu = Number.isFinite(Number(canolaObj.skSpotMidBu))
          ? Number(canolaObj.skSpotMidBu)
          : Number(((skSpotLowBu + skSpotHighBu) / 2).toFixed(2));
        return {
          contract: canolaObj.contract || firstIce.contract || "Jan '27",
          futuresCadTonne,
          futuresCadBu,
          changePct: canolaObj.changePct || firstIce.changePct || '',
          skSpotLowBu,
          skSpotHighBu,
          skSpotMidBu,
          asOf: canolaObj.asOf || issueDate,
          sourceLabel: canolaObj.sourceLabel || 'ICE Futures',
          sourceUrl: canolaObj.sourceUrl || ed?.crops?.iceUrl || 'https://www.ice.com/products/251/Canola-Futures/data'
        };
      })(),
      diesel: {
        retailCadLitre: Number.isFinite(Number(dieselObj.retailCadLitre)) ? Number(dieselObj.retailCadLitre) : 2.16,
        guideFarmCadLitre: Number.isFinite(Number(dieselObj.guideFarmCadLitre)) ? Number(dieselObj.guideFarmCadLitre) : 1.257,
        asOf: dieselObj.asOf || issueDate,
        note: dieselObj.note || '',
        sourceLabel: dieselObj.sourceLabel || 'SK Fuel Tax',
        sourceUrl: dieselObj.sourceUrl || 'https://sets.saskatchewan.ca/rptp/portal/footer/taxinformation/fuel_tax_exemptions'
      },
      weatherAlerts: {
        active: Boolean(weatherAlertObj.active ?? true),
        badge: weatherAlertObj.badge || 'SK Weather',
        severity: weatherAlertObj.severity || 'warning',
        asOf: weatherAlertObj.asOf || issueDate,
        headline: weatherAlertObj.headline || ed?.weather?.alertTitle || 'Environment Canada Farm Weather Advisory',
        triggerSummary: weatherAlertObj.triggerSummary || '',
        summary: weatherAlertObj.summary || ed?.weather?.alertBody || '',
        sourceLabel: weatherAlertObj.sourceLabel || 'Env. Canada SK',
        sourceUrl: weatherAlertObj.sourceUrl || ed?.weather?.alertUrl || 'https://weather.gc.ca/?alertTableFilterProv=SK'
      }
    };
  }

  function renderMacroWire(ed) {
    const core = getCoreMetrics(ed);
    const items = (ed.macroTicker || []).map((item) => {
      const copy = { ...item };
      if (copy.liveKey === 'boc_policy' || /^BoC Policy/i.test(copy.label || '')) {
        copy.value = `${core.bocPolicy.rate.toFixed(2)}% / ~${core.prime.rate.toFixed(2)}%`;
        if (core.bocPolicy.liveNote) copy.note = core.bocPolicy.liveNote;
      } else if (copy.liveKey === 'boc_fx' || /^CAD \/ USD/i.test(copy.label || '')) {
        copy.label = `CAD / USD (BoC ${core.fx.asOf})`;
        copy.value = `${core.fx.usdPerCad.toFixed(4)} (${core.fx.cadPerUsd.toFixed(4)})`;
        if (core.fx.liveNote) {
          copy.note = core.fx.liveNote;
          copy.tone = core.fx.cadPerUsd >= 1.38 ? 'success' : 'neutral';
        }
      } else if (/^ICE Canola/i.test(copy.label || '')) {
        copy.value = `$${core.canola.futuresCadTonne.toFixed(2)}/t · $${core.canola.skSpotLowBu.toFixed(2)}–$${core.canola.skSpotHighBu.toFixed(2)}/bu`;
      } else if (/^SK Retail Diesel/i.test(copy.label || '')) {
        copy.value = `~$${core.diesel.retailCadLitre.toFixed(2)} / L`;
      }
      return copy;
    });

    els.macroWire.innerHTML = items
      .map((item) => {
        const cls = item.tone ? ` tone-${escHtml(item.tone)}` : '';
        const hasUrl = isSafeUrl(item.sourceUrl);
        const tag = hasUrl ? 'a' : 'div';
        const attrs = hasUrl
          ? ` class="wire-item" href="${escHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="Open ${escHtml(item.sourceLabel || 'source')}"`
          : ' class="wire-item"';
        return `
          <${tag}${attrs}>
            <span class="wire-label">${escHtml(item.label)}${hasUrl ? ' &#8599;' : ''}</span>
            <span class="wire-value">${escHtml(item.value)}</span>
            <span class="wire-note${cls}">${escHtml(item.note)}</span>
          </${tag}>
        `;
      })
      .join('');
  }

  function renderChecklist(ed) {
    const edId = ed.meta.id;
    const checks = readStorageWithLegacy(CHECKS_PREFIX + edId, LEGACY_CHECKS_PREFIX + edId, {});
    const customTasks = readStorageWithLegacy(CUSTOM_TASKS_PREFIX + edId, LEGACY_CUSTOM_TASKS_PREFIX + edId, []);
    const tasks = [...(ed.checklist || []), ...customTasks];

    const doneCount = tasks.filter((t) => !!checks[t.id]).length;
    const total = tasks.length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    els.checklistProgressText.textContent = `${doneCount} / ${total} (${pct}%)`;
    els.checklistProgressFill.style.width = `${pct}%`;

    const visible = tasks.filter((t) => {
      const matchesCategory = checklistFilter === 'all' || t.day === checklistFilter || t.category === checklistFilter;
      if (!matchesCategory) return false;
      if (hideDoneTasks && checks[t.id]) return false;
      return true;
    });

    els.checklistItems.innerHTML = '';
    if (!visible.length) {
      els.checklistItems.innerHTML = hideDoneTasks
        ? '<p class="section-sub">All tasks in this filter are complete. Toggle <strong>Hide Done</strong> off to review checked items.</p>'
        : '<p class="section-sub">No checklist items match this filter.</p>';
      return;
    }

    const catTone = (cat) => {
      if (cat === 'Grain') return 'badge-success';
      if (cat === 'Livestock') return 'badge-warning';
      if (cat === 'Inputs') return 'badge-primary';
      return 'badge-error';
    };

    visible.forEach((task) => {
      const done = !!checks[task.id];
      const row = document.createElement('div');
      row.className = `task-row${done ? ' done' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = `task-${task.id}`;
      cb.checked = done;
      cb.addEventListener('change', () => {
        const current = safeReadStorage(CHECKS_PREFIX + edId, {});
        current[task.id] = cb.checked;
        safeWriteStorage(CHECKS_PREFIX + edId, current);
        renderChecklist(ed);
        renderZoneSummary(ed);
      });

      const label = document.createElement('label');
      label.className = 'task-label';
      label.htmlFor = cb.id;
      label.innerHTML = `
        <div class="task-meta">
          <span class="badge badge-neutral">${escHtml(task.day)}</span>
          <span class="badge ${catTone(task.category)}">${escHtml(task.category)}</span>
        </div>
        <div class="task-title">${escHtml(task.title)}</div>
        ${task.detail ? `<div class="task-detail">${escHtml(task.detail)}</div>` : ''}
      `;

      row.appendChild(cb);
      row.appendChild(label);

      const hasActionLink = isSafeUrl(task.actionUrl);
      const isCustom = String(task.id).startsWith('custom_');
      if (hasActionLink || isCustom) {
        const actions = document.createElement('div');
        actions.className = 'task-actions';
        if (hasActionLink) {
          actions.innerHTML = renderSourceLink(task.actionUrl, task.actionLabel || 'Open Portal', true);
        }
        if (isCustom) {
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'btn btn-ghost';
          del.style.padding = '4px 8px';
          del.style.fontSize = '12px';
          del.textContent = 'Remove';
          del.addEventListener('click', () => {
            const updated = customTasks.filter((c) => c.id !== task.id);
            safeWriteStorage(CUSTOM_TASKS_PREFIX + edId, updated);
            renderChecklist(ed);
            renderZoneSummary(ed);
          });
          actions.appendChild(del);
        }
        row.appendChild(actions);
      }

      els.checklistItems.appendChild(row);
    });
  }

  function updateCarryCalc() {
    const spot = parseFloat(els.carrySpot.value) || 0;
    const def = parseFloat(els.carryDef.value) || 0;
    const months = parseFloat(els.carryMonths.value) || 0;
    const rate = parseFloat(els.carryRate.value) || 0;
    const storage = parseFloat(els.carryStorage.value) || 0;

    const grossCarry = def - spot;
    const interestCost = spot * (rate / 100) * (months / 12);
    const storageCost = storage * months;
    const netPerBu = grossCarry - interestCost - storageCost;
    const net10k = netPerBu * 10000;
    const ok = netPerBu >= 0;

    els.carryOutput.innerHTML = `
      <div class="calc-row"><span>Gross Deferred Carry</span><span class="mono">${grossCarry >= 0 ? '+' : ''}$${grossCarry.toFixed(2)} / bu</span></div>
      <div class="calc-row"><span>Interest Cost (${months} mo @ ${rate.toFixed(2)}%)</span><span class="mono" style="color:var(--error);">-$${interestCost.toFixed(2)} / bu</span></div>
      <div class="calc-row"><span>Bin Storage / Shrink</span><span class="mono" style="color:var(--error);">-$${storageCost.toFixed(2)} / bu</span></div>
      <div class="calc-row calc-total">
        <span>Net Advantage</span>
        <span class="mono" style="color:${ok ? 'var(--success)' : 'var(--error)'};">
          ${ok ? '+' : ''}$${netPerBu.toFixed(2)}/bu (${ok ? '+' : ''}$${Math.round(net10k).toLocaleString()} / 10k bu)
        </span>
      </div>
      <div><span class="badge ${ok ? 'badge-success' : 'badge-error'}">${ok ? 'DEFER / CAPTURE CARRY (Beats Holding Cost)' : 'SELL SPOT (Carry Below Interest + Storage)'}</span></div>
    `;
  }

  function updatePrepayCalc() {
    const disc = parseFloat(els.prepDisc.value) || 0;
    const months = parseFloat(els.prepMonths.value) || 1;
    const rate = parseFloat(els.prepRate.value) || 0;

    const annualized = disc * (12 / months);
    const borrowCostPct = rate * (months / 12);
    const netPct = disc - borrowCostPct;
    const net100k = 100000 * (netPct / 100);
    const ok = netPct > 0;

    els.prepayOutput.innerHTML = `
      <div class="calc-row"><span>Annualized Prepay Yield</span><span class="mono">${annualized.toFixed(2)}% / yr</span></div>
      <div class="calc-row"><span>Financing Cost (${months} mo @ ${rate.toFixed(2)}%)</span><span class="mono" style="color:var(--error);">-${borrowCostPct.toFixed(2)}%</span></div>
      <div class="calc-row calc-total">
        <span>Net Advantage per $100k Inputs</span>
        <span class="mono" style="color:${ok ? 'var(--success)' : 'var(--error)'};">
          ${ok ? '+' : ''}$${Math.round(net100k).toLocaleString()} (${netPct.toFixed(2)}%)
        </span>
      </div>
      <div><span class="badge ${ok ? 'badge-success' : 'badge-warning'}">${ok ? 'LOCK CASH PREPAY (Beats Financing Cost)' : 'SKIP CASH PREPAY (Use 0% APP or 0% Terms)'}</span></div>
    `;
  }

  function renderEvents(ed) {
    const list = (ed.events || []).filter((ev) => eventFilter === 'all' || ev.category === eventFilter);
    els.eventsGrid.innerHTML = list
      .map((ev) => {
        const tone = ev.category === 'Crops' ? 'badge-success' : ev.category === 'Livestock' ? 'badge-warning' : 'badge-primary';
        const srcHtml = renderSourceLink(ev.sourceUrl, ev.sourceLabel || 'Event Site', true);
        return `
          <article class="event-card">
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="event-date">${escHtml(ev.date)}</span>
                <span class="badge ${tone}">${escHtml(ev.category)}</span>
              </div>
              <h3>${escHtml(ev.name)}</h3>
              <div class="event-loc">${escHtml(ev.location)}</div>
              <p class="dispatch-body">${escHtml(ev.note)}</p>
            </div>
            <div class="event-foot" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
              <span>Admission: ${escHtml(ev.cost)}</span>
              ${srcHtml}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function focusLabel(f) {
    if (f === 'grain') return 'Grain & Pulses';
    if (f === 'cattle') return 'Cattle & Forage';
    return 'Mixed Farm';
  }

  function zoneLabel(z) {
    if (z === 'brown') return 'Brown Soil Zone (SW)';
    if (z === 'black') return 'Black Soil Zone (NE/NW)';
    return 'Dark Brown Soil Zone (Central)';
  }

  function pointInPolygon(latlng, poly) {
    const x = Number(latlng.lat);
    const y = Number(latlng.lng);
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function resolveRegionFromLatLng(latlng) {
    const regions = Object.values(SK_REGIONS);
    for (let i = 0; i < regions.length; i++) {
      if (pointInPolygon(latlng, regions[i].polygon)) {
        return regions[i];
      }
    }
    let best = SK_REGIONS.central;
    let bestDist = Infinity;
    regions.forEach((reg) => {
      const dLat = latlng.lat - reg.center[0];
      const dLng = latlng.lng - reg.center[1];
      const dist = dLat * dLat + dLng * dLng;
      if (dist < bestDist) {
        bestDist = dist;
        best = reg;
      }
    });
    return best;
  }

  const SK_PROVINCE_BORDER = [
    [49.0, -110.005],
    [54.65, -110.005],
    [54.65, -101.88],
    [54.0, -101.88],
    [53.0, -101.85],
    [52.0, -101.62],
    [51.0, -101.55],
    [50.0, -101.45],
    [49.0, -101.362]
  ];
  const SK_FIT_BOUNDS = [
    [48.92, -110.08],
    [54.72, -101.30]
  ];

  function refreshMapSize() {
    if (!skMap) return;
    setTimeout(() => {
      try {
        skMap.invalidateSize();
        const mapEl = document.getElementById('sk-real-map');
        if (mapEl && mapEl.offsetWidth > 0) {
          skMap.fitBounds(SK_FIT_BOUNDS, { padding: [8, 8], animate: false });
          skMapFitted = true;
        }
      } catch (err) {}
    }, 50);
  }

  function syncRealSkMap() {
    if (!skMap) return;
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    Object.entries(skPolygonLayers).forEach(([id, layer]) => {
      const base = SK_REGIONS[id];
      const active = id === reg.id;
      layer.setStyle({
        color: active ? '#F6B05B' : '#FFFFFF',
        weight: active ? 3.2 : 2.0,
        opacity: active ? 1 : 0.88,
        dashArray: active ? null : '5 4',
        fillColor: base.fillColor,
        fillOpacity: active ? 0.34 : 0.16
      });
      if (active && layer.bringToFront) layer.bringToFront();
    });
    const targetLatLng = Array.isArray(profile.pinLatLng) && profile.pinLatLng.length === 2 ? profile.pinLatLng : reg.center;
    if (skFarmPin && targetLatLng) {
      skFarmPin.setLatLng(targetLatLng);
      if (skFarmPin.bringToFront) skFarmPin.bringToFront();
    }
  }

  function initRealSkMap() {
    if (skMap || typeof window.L === 'undefined') return;
    const mapEl = document.getElementById('sk-real-map');
    if (!mapEl) return;

    skMap = window.L.map(mapEl, {
      zoomControl: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
      zoomSnap: 0.05,
      minZoom: 4,
      maxZoom: 9,
      attributionControl: true
    });
    if (skMap.attributionControl && skMap.attributionControl.setPrefix) {
      skMap.attributionControl.setPrefix(false);
    }

    // Layered panes: satellite (200) -> SK-only mask (420) -> soil zones (450) -> pin (470)
    const maskPane = skMap.createPane('skMaskPane');
    maskPane.style.zIndex = 420;
    maskPane.style.pointerEvents = 'none';

    const zonesPane = skMap.createPane('skZonesPane');
    zonesPane.style.zIndex = 450;

    const pinPane = skMap.createPane('skPinPane');
    pinPane.style.zIndex = 470;
    pinPane.style.pointerEvents = 'none';

    const esriSatTiles = window.L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 18,
        attribution: 'Imagery &copy; Esri'
      }
    ).addTo(skMap);

    let streetFallbackAdded = false;
    esriSatTiles.on('tileerror', () => {
      if (streetFallbackAdded || !skMap) return;
      streetFallbackAdded = true;
      window.L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          attribution: 'Tiles &copy; Esri'
        }
      ).addTo(skMap);
    });

    // Inverted mask completely hides Alberta, Manitoba, U.S. states, and northern boreal forest outside farmed SK
    const worldOuter = [
      [85, -180],
      [85, 180],
      [-85, 180],
      [-85, -180]
    ];
    window.L.polygon([worldOuter, SK_PROVINCE_BORDER], {
      pane: 'skMaskPane',
      stroke: false,
      fillColor: '#FAF8F3',
      fillOpacity: 1,
      interactive: false
    }).addTo(skMap);

    // Crisp Agricultural Saskatchewan border outline
    window.L.polygon(SK_PROVINCE_BORDER, {
      pane: 'skMaskPane',
      color: '#1B5235',
      weight: 2.2,
      opacity: 0.95,
      fill: false,
      interactive: false
    }).addTo(skMap);

    // Well-spaced Saskatchewan agricultural hubs so farmers can pinpoint their RM & soil-zone cutoff
    [
      ['Swift Current', [50.28, -107.80]],
      ['Kindersley', [51.47, -109.16]],
      ['Saskatoon', [52.13, -106.67]],
      ['N. Battleford', [52.78, -108.30]],
      ['Prince Albert', [53.20, -105.75]],
      ['Melfort', [52.86, -104.61]],
      ['Regina', [50.45, -104.62]],
      ['Weyburn', [49.66, -103.85]],
      ['Yorkton', [51.21, -102.46]]
    ].forEach(([name, coords]) => {
      window.L.marker(coords, {
        interactive: false,
        keyboard: false,
        icon: window.L.divIcon({
          className: 'sk-city-label',
          html: `<span><i></i>${escHtml(name)}</span>`,
          iconSize: [0, 0]
        })
      }).addTo(skMap);
    });

    Object.values(SK_REGIONS).forEach((reg) => {
      const poly = window.L.polygon(reg.polygon, {
        pane: 'skZonesPane',
        color: '#FFFFFF',
        weight: 2.0,
        opacity: 0.88,
        dashArray: '5 4',
        fillColor: reg.fillColor,
        fillOpacity: 0.16
      }).addTo(skMap);

      poly.bindTooltip(`${reg.label} · ${reg.zoneTitle} (Click to select)`, {
        sticky: true,
        className: 'sk-map-tooltip',
        direction: 'top',
        opacity: 0.96
      });

      poly.on('click', (e) => {
        window.L.DomEvent.stopPropagation(e);
        const ll = e.latlng;
        profile.region = reg.id;
        profile.zone = reg.zone;
        profile.pinLatLng = ll ? [Number(ll.lat.toFixed(4)), Number(ll.lng.toFixed(4))] : null;
        activeWeatherHub = null;
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
      });

      skPolygonLayers[reg.id] = poly;
    });

    const initialReg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const startLatLng = Array.isArray(profile.pinLatLng) && profile.pinLatLng.length === 2 ? profile.pinLatLng : initialReg.center;
    skFarmPin = window.L.circleMarker(startLatLng, {
      pane: 'skPinPane',
      radius: 7,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#E46B17',
      fillOpacity: 1,
      interactive: false
    }).addTo(skMap);

    skMap.on('click', (e) => {
      if (!e || !e.latlng) return;
      const { lat, lng } = e.latlng;
      if (lat < 49.0 || lat > 54.65 || lng < -110.01 || lng > -101.35) return;
      const picked = resolveRegionFromLatLng(e.latlng);
      profile.region = picked.id;
      profile.zone = picked.zone;
      profile.pinLatLng = [Number(lat.toFixed(4)), Number(lng.toFixed(4))];
      activeWeatherHub = null;
      applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
    });

    if (mapEl.offsetWidth > 0) {
      skMap.fitBounds(SK_FIT_BOUNDS, { padding: [8, 8], animate: false });
      skMapFitted = true;
    } else {
      skMap.setView([51.8, -105.7], 5.6);
    }
    syncRealSkMap();
    refreshMapSize();
  }

  function resolvePageId(rawId) {
    const clean = String(rawId || '')
      .replace(/^#/, '')
      .trim();
    if (!clean) return 'summary';
    if (SUB_ANCHOR_TO_PAGE[clean]) return SUB_ANCHOR_TO_PAGE[clean];
    if (PAGES.some((p) => p.id === clean)) return clean;
    return 'summary';
  }

  function syncHeaderOffset() {
    const hdr = document.querySelector('.site-header');
    if (hdr) {
      document.documentElement.style.setProperty('--header-h', `${Math.ceil(hdr.getBoundingClientRect().height)}px`);
    }
  }

  function updateFarmSelectorShell() {
    const shell = document.getElementById('farm-selector-shell');
    const toggleBtn = document.getElementById('farm-map-toggle-btn');
    if (!shell) return;
    const isNarrow = window.innerWidth <= 900;
    const isSummary = activePageId === 'summary' && !isNarrow;
    if (isSummary) {
      shell.classList.remove('is-compact', 'is-expanded');
      farmMapExpanded = false;
    } else {
      shell.classList.add('is-compact');
      shell.classList.toggle('is-expanded', farmMapExpanded);
    }
    if (toggleBtn) {
      toggleBtn.textContent = farmMapExpanded ? 'Hide Farm Map' : 'Change Farm Map';
      toggleBtn.setAttribute('aria-expanded', farmMapExpanded ? 'true' : 'false');
    }
  }

  function setActivePage(rawId, options = {}) {
    const targetId = resolvePageId(rawId);
    const idx = Math.max(0, PAGES.findIndex((p) => p.id === targetId));
    const pageMeta = PAGES[idx] || PAGES[0];
    const changed = activePageId !== pageMeta.id;
    activePageId = pageMeta.id;

    if (changed && activePageId !== 'summary') {
      farmMapExpanded = false;
    }

    document.body.dataset.activePage = pageMeta.id;
    const wireBar = document.querySelector('.wire-bar');
    if (wireBar) {
      wireBar.hidden = pageMeta.id !== 'summary';
    }

    document.querySelectorAll('.page-view').forEach((sec) => {
      const isMatch = sec.dataset.page === pageMeta.id;
      sec.classList.toggle('is-active-page', isMatch);
      sec.classList.toggle('is-hidden', !isMatch);
      sec.classList.toggle('bt-page-hidden', !isMatch);
    });

    document.querySelectorAll('.main-nav a, #mobile-drawer a, .bai-sidebar-nav a').forEach((link) => {
      const target = (link.getAttribute('href') || '').replace(/^#/, '');
      const isCurrent = target === pageMeta.id;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    const topbarTitle = document.getElementById('bai-topbar-title');
    if (topbarTitle) {
      topbarTitle.textContent = pageMeta.label === 'Dashboard' ? 'Overview' : pageMeta.label;
    }

    const websitesBtn = document.getElementById('nav-websites-btn');
    if (websitesBtn) {
      const isWebsites = pageMeta.id === 'websites';
      websitesBtn.classList.toggle('active', isWebsites);
      if (isWebsites) {
        websitesBtn.setAttribute('aria-current', 'page');
      } else {
        websitesBtn.removeAttribute('aria-current');
      }
    }

    updateFarmSelectorShell();
    if (pageMeta.id === 'summary') {
      refreshMapSize();
    }

    const prevBtn = document.getElementById('pager-prev');
    const nextBtn = document.getElementById('pager-next');
    const statusEl = document.getElementById('pager-status');
    if (prevBtn) {
      const prevPage = PAGES[idx - 1];
      if (prevPage) {
        prevBtn.href = `#${prevPage.id}`;
        prevBtn.textContent = `\u2190 Previous: ${prevPage.label}`;
        prevBtn.classList.remove('is-hidden');
      } else {
        prevBtn.classList.add('is-hidden');
      }
    }
    if (nextBtn) {
      const nextPage = PAGES[idx + 1];
      if (nextPage) {
        nextBtn.href = `#${nextPage.id}`;
        nextBtn.textContent = `Next: ${nextPage.label} \u2192`;
        nextBtn.classList.remove('is-hidden');
      } else {
        nextBtn.classList.add('is-hidden');
      }
    }
    if (statusEl) {
      statusEl.textContent = `Page ${idx + 1} of ${PAGES.length} · ${pageMeta.label}`;
    }

    document.title = `${pageMeta.title} — Baler Twine`;
    try {
      window.dispatchEvent(new CustomEvent('baler:pagechange', { detail: { pageId: pageMeta.id, pageMeta } }));
    } catch {
      // Ignore in restricted environments
    }

    if (options.updateHash !== false) {
      try {
        const nextHash = `#${pageMeta.id}`;
        if (window.location.hash !== nextHash) {
          history.pushState(null, '', nextHash);
        }
      } catch (err) {}
    }

    if (options.scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function renderMarketsBenchmarks(ed) {
    const stripEl = document.getElementById('markets-benchmarks-strip');
    const sourcesEl = document.getElementById('market-sources-grid');
    const crops = (ed && ed.crops) || {};
    const ice = crops.iceFutures || null;
    const pdq = crops.pdqRegional || null;
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const activeQuadKey = reg.pdqQuadrant || 'nw';

    if (stripEl) {
      const iceCard = ice && Array.isArray(ice.contracts)
        ? `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>ICE Canola Futures (#1 RS)</h3>
                ${renderCredibilityMeta(ice)}
              </div>
              <span class="badge badge-success">Exchange Curve</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>Contract</th>
                    <th class="num-col">CAD / t</th>
                    <th class="num-col">CAD / bu</th>
                    <th class="num-col">Chg</th>
                    <th class="num-col">Vol</th>
                  </tr>
                </thead>
                <tbody>
                  ${ice.contracts
                    .map(
                      (c) => `
                      <tr>
                        <td><strong>${escHtml(c.contract)}</strong></td>
                        <td class="mono num-col">$${Number(c.cadTonne).toFixed(2)}</td>
                        <td class="mono num-col">$${Number(c.cadBu).toFixed(2)}</td>
                        <td class="mono num-col" style="color:var(--success);">${escHtml(c.changePct)}</td>
                        <td class="mono num-col">${escHtml(c.volume)}</td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <p class="section-sub" style="margin-top:8px;font-size:12px;">World canola futures benchmark. Subtract your local elevator's basis (typically -$52 to -$66/t across SK) against Spot/Jan to verify cash bids.</p>
          </article>
        `
        : '';

      let pdqCard = '';
      if (pdq && pdq.quadrants) {
        const quadKeys = ['nw', 'sw', 'ne', 'se'];
        const activeQuad = pdq.quadrants[activeQuadKey] || pdq.quadrants.nw;
        const fmtPdqCell = (bu, tonne) => {
          if (bu == null || tonne == null) return '<span class="muted">N/A</span>';
          return `<div><strong>$${Number(bu).toFixed(2)}</strong><span class="pdq-sub">($${Number(tonne).toFixed(0)}/t)</span></div>`;
        };
        const curve = (activeQuad && activeQuad.canolaCurve) || {};
        const curvePairs = [
          ['Spot', curve.spot],
          ['Jan', curve.jan],
          ['Feb', curve.feb],
          ['Mar', curve.mar],
          ['May', curve.may],
          ['Jul', curve.jul],
          ['Sep', curve.sep]
        ].filter((pair) => Number.isFinite(Number(pair[1])));

        pdqCard = `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>PDQ Saskatchewan Regional Cash Index (CAD/bu &amp; $/t)</h3>
                <div class="cred-meta">
                  <span class="cred-tier tier-commission">${escHtml(pdq.sourceTier || 'Producer Commission Index')}</span>
                  <span class="cred-date">As of ${escHtml(pdq.asOf || getCoreMetrics(ed).issueDate)}</span>
                  ${renderSourceLink(pdq.sourceUrl, 'PDQinfo.ca')}
                  ${renderSourceLink(pdq.dailyReportUrl, 'PDQ Grain Table')}
                  ${renderSourceLink(pdq.canolaCurveUrl, 'PDQ Canola Curve')}
                </div>
              </div>
              <span class="badge badge-primary">${escHtml(activeQuad?.label || reg.label)} Focus</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>SK Quadrant</th>
                    <th class="num-col">1 CWRS 13.5</th>
                    <th class="num-col">1 CWAD 13.0</th>
                    <th class="num-col">1 CPSR 11.5</th>
                    <th class="num-col">#1 Canola</th>
                    <th class="num-col">#2 Y. Peas</th>
                  </tr>
                </thead>
                <tbody>
                  ${quadKeys
                    .map((qk) => {
                      const q = pdq.quadrants[qk];
                      if (!q) return '';
                      const isMatch = qk === activeQuadKey;
                      return `
                        <tr class="${isMatch ? 'your-zone-row' : ''}">
                          <td>
                            <div>${escHtml(q.label)}${isMatch ? ' <span class="badge badge-primary" style="margin-left:4px;font-size:10px;padding:1px 6px;">Your Region</span>' : ''}</div>
                            <div class="pdq-sub">${escHtml(q.areas || '')}</div>
                          </td>
                          <td class="mono num-col">${fmtPdqCell(q.cwrsBu, q.cwrsTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.cwadBu, q.cwadTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.cpsrBu, q.cpsrTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.canolaBu, q.canolaTonne)}</td>
                          <td class="mono num-col">${fmtPdqCell(q.peasBu, q.peasTonne)}</td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
            ${
              curvePairs.length
                ? `
              <div class="canola-curve-bar">
                <span class="canola-curve-title">${escHtml(activeQuad.label)} PDQ Canola Deferred Curve:</span>
                <div class="canola-curve-chips">
                  ${curvePairs
                    .map(([mo, val]) => `<span class="curve-chip"><span>${escHtml(mo)}</span> <strong class="mono">$${Number(val).toFixed(2)}</strong></span>`)
                    .join('')}
                </div>
              </div>
            `
                : ''
            }
          </article>
        `;
      }

      stripEl.innerHTML = `${iceCard}${pdqCard}`;
      stripEl.style.display = iceCard || pdqCard ? '' : 'none';
    }

    if (sourcesEl) {
      const guide = Array.isArray(crops.sourceGuide) ? crops.sourceGuide : [];
      sourcesEl.innerHTML = guide
        .map(
          (g) => `
          <div class="source-guide-card">
            <div class="source-guide-top">
              <strong>${escHtml(g.title)}</strong>
              <span class="cred-tier ${credTierClass(g.tier, g.tierTone)}">${escHtml(g.tier)}</span>
            </div>
            <div class="source-guide-cadence">${escHtml(g.cadence)}</div>
            <p class="source-guide-covers">${escHtml(g.covers)}</p>
            ${g.url ? `<div style="margin-top:auto;padding-top:4px;">${renderSourceLink(g.url, g.linkLabel || 'Open Official Feed', true)}</div>` : ''}
          </div>
        `
        )
        .join('');
    }
  }

  function renderZoneSummary(ed) {
    const headingEl = document.getElementById('zone-summary-heading');
    const subEl = document.getElementById('zone-summary-sub');
    const issueBadgeEl = document.getElementById('zone-summary-issue-badge');
    const alertBadgeEl = document.getElementById('zone-summary-alert-badge');
    const kpiEl = document.getElementById('zone-kpi-strip');
    const gridEl = document.getElementById('zone-summary-grid');
    if (!kpiEl || !gridEl || !ed) return;

    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const focusText = focusLabel(profile.focus);
    const core = getCoreMetrics(ed);
    const crownLabel = ed.rentalRates?.crownGrazing ? String(ed.rentalRates.crownGrazing).split('(')[0].trim() : '';

    if (headingEl) {
      headingEl.textContent = `${reg.zoneTitle} Summary — ${reg.label}`;
    }
    if (subEl) {
      subEl.textContent = `${reg.towns} · ${focusText} · ${
        profile.localOnly ? 'Filtered for Your Soil Zone' : 'Comparing All Saskatchewan'
      }`;
    }
    if (issueBadgeEl) {
      issueBadgeEl.textContent = ed.meta?.issueNumber
        ? `Issue #${ed.meta.issueNumber} · ${ed.meta.weekLabel}`
        : ed.meta?.weekLabel || core.issueDate;
    }
    if (alertBadgeEl) {
      alertBadgeEl.textContent = core.weatherAlerts.badge;
      alertBadgeEl.className = `badge ${toneBadgeClass(core.weatherAlerts.severity)}`;
    }

    const wRegions = ed.weather?.regions || [];
    const matchedWeather =
      wRegions.find((r) => reg.weatherMatch.test(r.name || '') || reg.weatherMatch.test(r.zoneLabel || '')) ||
      wRegions.find((r) => r.zone === profile.zone) ||
      wRegions[0] ||
      {};
    const weatherShort = String(matchedWeather.range || 'See regional forecast').split('→').slice(0, 2).join('→').trim();

    const rentalZones = ed.rentalRates?.zones || [];
    const rz = rentalZones.find((z) => z.zone === profile.zone) || rentalZones[0] || {};

    const cb = ed.cropBudgets || {};
    const cropMetrics = (cb.crops || [])
      .map((c) => {
        const zb = (c.zones && (c.zones[profile.zone] || c.zones.dark_brown)) || {};
        const yld = Number(zb.yield) || 0;
        const bid = Number(c.currentBid) || 0;
        const varC = (Number(zb.seed) || 0) + (Number(zb.fert) || 0) + (Number(zb.chem) || 0) + (Number(zb.otherVar) || 0);
        const totC = varC + (Number(zb.fixed) || 0);
        const net = yld * bid - totC;
        const be = yld > 0 ? totC / yld : 0;
        return {
          name: c.name,
          unit: c.unit || 'bu',
          yield: yld,
          bid,
          net,
          beStr: be.toFixed(c.unit === 'lb' ? 3 : 2)
        };
      })
      .sort((a, b) => b.net - a.net);

    const topCrop = cropMetrics[0] || { name: 'Canola', unit: 'bu', yield: 42, bid: core.canola.skSpotMidBu, net: 0, beStr: '13.50' };
    const runnerCrop = cropMetrics[1] || null;
    const topCropSign = topCrop.net >= 0 ? '+' : '-';

    const dealers = ed.equipment?.dealerships || [];
    const localDealers = dealers.filter((d) => reg.dealerMatch.test(d.locations || ''));
    const dealerList = (localDealers.length ? localDealers : dealers).slice(0, 3);

    const sales = ed.livestock?.upcomingSales || [];
    const localSales = sales.filter((s) => {
      const txt = typeof s === 'object' ? `${s.text || ''} ${s.sourceLabel || ''}` : String(s);
      return reg.martMatch.test(txt);
    });
    const topSale = localSales[0] || sales[0];
    const topSaleText = typeof topSale === 'object' ? topSale.text : String(topSale || 'Check livestock calendar');
    const nearestMartName = typeof topSale === 'object' && topSale.sourceLabel ? topSale.sourceLabel : 'SK Marts';

    const edId = ed.meta?.id || 'latest';
    const checks = readStorageWithLegacy(CHECKS_PREFIX + edId, LEGACY_CHECKS_PREFIX + edId, {});
    const customTasks = readStorageWithLegacy(CUSTOM_TASKS_PREFIX + edId, LEGACY_CUSTOM_TASKS_PREFIX + edId, []);
    const allTasks = [...(ed.checklist || []), ...customTasks];
    const doneTasks = allTasks.filter((t) => !!checks[t.id]).length;
    const pctTasks = allTasks.length ? Math.round((doneTasks / allTasks.length) * 100) : 0;

    const topCanola = (ed.crops?.rows || [])[0] || {};
    const topWheat = (ed.crops?.rows || [])[1] || {};
    const quadKey = reg.pdqQuadrant || 'nw';
    const quad = ed.crops?.pdqRegional?.quadrants?.[quadKey] || null;
    const iceJan = ed.crops?.iceFutures?.contracts?.[0] || null;
    const pdqAsOf = ed.crops?.pdqRegional?.asOf || core.issueDate;
    const fedSteer = (ed.livestock?.benchmarks || [])[0] || {};
    const firstDeadline = (ed.deadlines || [])[0] || {};
    const firstGrant = (ed.grants || [])[0] || {};
    const firstEvent = (ed.events || [])[0] || {};
    const ureaLine = (ed.inputBaselines?.fertilizers || [])[0] || {};
    const firstCall = (ed.weeklyCalls || [])[0] || {};

    const marketsCardBody = quad
      ? `
          <li><strong>Canola (${escHtml(quad.label)} PDQ):</strong> $${Number(quad.canolaBu).toFixed(2)}/bu spot ($${Number(quad.canolaTonne).toFixed(0)}/t) · May $${Number(quad.canolaCurve?.may || quad.canolaBu).toFixed(2)}${iceJan ? ` · ICE Jan $${Number(iceJan.cadTonne).toFixed(0)}/t` : ''}</li>
          <li><strong>Wheat &amp; Peas (${escHtml(quad.label)} PDQ):</strong> 1 CWRS $${Number(quad.cwrsBu).toFixed(2)}/bu · ${quad.cwadBu ? `Durum $${Number(quad.cwadBu).toFixed(2)}/bu · ` : ''}Yellow Peas $${Number(quad.peasBu).toFixed(2)}/bu</li>
          <li><strong>Nearest Livestock:</strong> ${escHtml(topSaleText)} (${escHtml(fedSteer.value || 'Canfax active')})</li>
        `
      : `
          <li><strong>Canola:</strong> ${escHtml(topCanola.signal || 'Check Basis')} — ${escHtml(topCanola.bid || '')}</li>
          <li><strong>CWRS Wheat:</strong> ${escHtml(topWheat.signal || '')} — ${escHtml(topWheat.bid || '')}</li>
          <li><strong>Nearest Livestock:</strong> ${escHtml(topSaleText)} (${escHtml(fedSteer.value || 'Canfax active')})</li>
        `;

    kpiEl.innerHTML = `
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Cropland Cash Rent</span>
        <span class="zone-kpi-val">${fmtCad(rz.rentLow)} – ${fmtCad(rz.rentHigh)} / ac</span>
        <span class="zone-kpi-sub">Zone avg ${fmtCad(rz.rentAvg)}/ac · Land ${escHtml(rz.landValue || 'SK Avg')}</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Top 2027 Zone Margin</span>
        <span class="zone-kpi-val" style="color:${topCrop.net >= 0 ? 'var(--success)' : 'var(--warning)'};">${escHtml(topCrop.name)}: ${topCropSign}$${Math.abs(Math.round(topCrop.net))}/ac</span>
        <span class="zone-kpi-sub">Break-even $${escHtml(topCrop.beStr)}/${escHtml(topCrop.unit)} at ${topCrop.yield} ${escHtml(topCrop.unit)}/ac</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">${escHtml(reg.label)} Weather</span>
        <span class="zone-kpi-val" style="font-size:0.92rem;">${escHtml(weatherShort)}</span>
        <span class="zone-kpi-sub">${escHtml(core.weatherAlerts.active ? core.weatherAlerts.badge : reg.towns)}</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Nearby Dealers &amp; Mart</span>
        <span class="zone-kpi-val">${localDealers.length} Local Dealers</span>
        <span class="zone-kpi-sub">Fieldwork ${fmtCad(rz.equipFieldworkLow)}–${fmtCad(rz.equipFieldworkHigh)}/ac · ${escHtml(nearestMartName)}</span>
      </div>
    `;

    gridEl.innerHTML = `
      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Weather &amp; Moisture</span>
          <span class="badge badge-warning">Regional</span>
        </div>
        <h3>${escHtml(matchedWeather.name || reg.label)}</h3>
        <p class="zone-card-body">${escHtml(matchedWeather.range || '')}</p>
        <ul class="zone-card-list">
          <li><strong>Zone Impact:</strong> ${escHtml(matchedWeather.impact || core.weatherAlerts.summary || '')}</li>
          <li><strong>2027 Moisture Carry-In:</strong> ${escHtml(ed.weather?.seasonal?.moistureTitle || 'Check zone moisture Outlook')}</li>
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">${escHtml(reg.zoneTitle)}</span>
          <a href="#weather" class="btn btn-sm btn-primary">Open Weather Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">2027 Soil-Zone Budgets &amp; Inputs</span>
          <span class="badge badge-success">Zone Math</span>
        </div>
        <h3>Best Return: ${escHtml(topCrop.name)}</h3>
        <ul class="zone-card-list">
          <li><strong>#1 Net Margin:</strong> ${topCropSign}$${Math.abs(Math.round(topCrop.net))}/ac (BE $${escHtml(topCrop.beStr)}/${escHtml(topCrop.unit)} at $${topCrop.bid.toFixed(2)})</li>
          ${runnerCrop ? `<li><strong>#2 Zone Crop:</strong> ${escHtml(runnerCrop.name)} (${runnerCrop.net >= 0 ? '+' : '-'}$${Math.abs(Math.round(runnerCrop.net))}/ac · BE $${escHtml(runnerCrop.beStr)})</li>` : ''}
          <li><strong>Fertilizer Baseline:</strong> ${escHtml(ureaLine.nutrient || 'Urea 46-0-0')} at ${escHtml(ureaLine.estCadTonne || `~$${cb.ureaCadTonne || 1032} CAD/t`)} · MAP ~$${Number(cb.mapCadTonne || 1580).toLocaleString()}</li>
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">2027 Simulator Loaded</span>
          <a href="#inputs" class="btn btn-sm btn-primary">Open Inputs Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Markets &amp; Local Auction</span>
          <span class="badge badge-primary">${quad ? `PDQ &middot; ${escHtml(String(pdqAsOf || '').split('(')[0].replace(/,\s*20\d\d/, '').trim() || 'Verified')}` : 'Verified Bids'}</span>
        </div>
        <h3>Grain Carry &amp; ${escHtml(nearestMartName)}</h3>
        <ul class="zone-card-list">
          ${marketsCardBody}
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">${localSales.length || sales.length} Listed Sales</span>
          <a href="#markets" class="btn btn-sm btn-primary">Open Markets Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Rentals &amp; Dealership Iron</span>
          <span class="badge badge-primary">${localDealers.length} Local Dealers</span>
        </div>
        <h3>Land Rent &amp; Local Dealers</h3>
        <ul class="zone-card-list">
          <li><strong>Cropland Rent:</strong> ${fmtCad(rz.rentLow)}–${fmtCad(rz.rentHigh)}/ac (FCC 2.9% guide ${fmtCad(rz.fccModelRent)}/ac)</li>
          <li><strong>Custom Fieldwork:</strong> ${fmtCad(rz.equipFieldworkLow)}–${fmtCad(rz.equipFieldworkHigh)}/ac${rz.grazing || crownLabel ? ` · Grazing ${escHtml(rz.grazing || crownLabel)}` : ''}</li>
          <li><strong>Nearby Networks:</strong> ${escHtml(dealerList.map((d) => d.name).join(' · ') || 'Full SK Directory')}</li>
        </ul>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">${escHtml(reg.shortLabel)}</span>
          <a href="#equipment" class="btn btn-sm btn-primary">Open Equipment Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Action &amp; Weekly Brief</span>
          <span class="badge badge-neutral">${doneTasks}/${allTasks.length} Done</span>
        </div>
        <h3>Checklist (${pctTasks}%) &amp; This Week</h3>
        <ul class="zone-card-list">
          <li><strong>Weekly Checklist:</strong> ${doneTasks} of ${allTasks.length} tasks completed (${escHtml(focusText)} filter active)</li>
          <li><strong>Lead Desk Call:</strong> ${escHtml(firstCall.topic || 'Desk Call')} — ${escHtml(firstCall.action || '')}${firstCall.trigger ? ` · ${escHtml(firstCall.trigger)}` : ''}</li>
          <li><strong>Issue Headline:</strong> ${escHtml(ed.meta?.headline || 'Weekly Briefing')}</li>
        </ul>
        <div class="zone-card-foot">
          <a href="#this-week" class="btn btn-sm">This Week &rarr;</a>
          <a href="#checklist" class="btn btn-sm btn-primary">Open Checklist &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Deadlines, Grants &amp; Shows</span>
          <span class="badge badge-error">${escHtml(firstDeadline.label || 'Upcoming')}</span>
        </div>
        <h3>Compliance &amp; Ag Calendar</h3>
        <ul class="zone-card-list">
          <li><strong>Next Cutoff:</strong> ${escHtml(firstDeadline.program || 'SCIC / Tax Year-End')} (${escHtml(firstDeadline.label || '')})</li>
          <li><strong>Grant Highlight:</strong> ${escHtml(firstGrant.program || 'Sustainable CAP')} — ${escHtml(firstGrant.benefit || '')}</li>
          <li><strong>Next SK Event:</strong> ${escHtml(firstEvent.name || 'Crop Week')} (${escHtml(firstEvent.date || '')} · ${escHtml(firstEvent.location || 'SK')})</li>
        </ul>
        <div class="zone-card-foot">
          <a href="#events" class="btn btn-sm">Events &rarr;</a>
          <a href="#grants" class="btn btn-sm btn-primary">Open Grants &rarr;</a>
        </div>
      </article>
    `;
  }

  function formatColonLead(str) {
    const raw = String(str || '');
    const idx = raw.indexOf(':');
    if (idx > 0 && idx < 40) {
      return `<strong>${escHtml(raw.slice(0, idx + 1))}</strong>${escHtml(raw.slice(idx + 1))}`;
    }
    return escHtml(raw);
  }

  function syncFocusChecklist(focus, ed) {
    const mapped = focus === 'grain' ? 'Grain' : focus === 'cattle' ? 'Livestock' : 'all';
    checklistFilter = mapped;
    document.querySelectorAll('#checklist-filters .pill').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.filter === mapped ? 'true' : 'false');
    });
    if (ed) renderChecklist(ed);
  }

  function renderWeeklyCalls(ed) {
    const wrap = document.getElementById('weekly-calls-wrap');
    const grid = document.getElementById('weekly-calls-grid');
    const badge = document.getElementById('weekly-calls-badge');
    if (!wrap || !grid) return;

    const calls = Array.isArray(ed && ed.weeklyCalls) ? ed.weeklyCalls : [];
    if (!calls.length) {
      wrap.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }

    const core = getCoreMetrics(ed);
    wrap.classList.remove('hidden');
    const focus = profile.focus || 'mixed';
    if (badge) {
      badge.textContent =
        focus === 'grain'
          ? 'Grain & Inputs Priority'
          : focus === 'cattle'
          ? 'Cattle & Forage Priority'
          : 'All Farm Desk Calls';
    }

    const matchesFocus = (c) => {
      const cf = String(c.focus || c.segment || c.audience || c.category || 'mixed').toLowerCase();
      if (focus === 'mixed' || cf === 'all' || cf === 'mixed' || cf === 'both') return true;
      if (focus === 'grain') return cf.includes('grain') || cf.includes('crop') || cf.includes('pulse') || cf.includes('input');
      if (focus === 'cattle') return cf.includes('cattle') || cf.includes('livestock') || cf.includes('forage') || cf.includes('beef');
      return true;
    };

    const ordered =
      focus === 'mixed'
        ? calls.map((c) => ({ c, match: false, dim: false }))
        : [
            ...calls.filter(matchesFocus).map((c) => ({ c, match: true, dim: false })),
            ...calls.filter((c) => !matchesFocus(c)).map((c) => ({ c, match: false, dim: true }))
          ];

    grid.innerHTML = ordered
      .map(({ c, match, dim }) => {
        const cf = String(c.focus || '').toLowerCase();
        const focusBadge =
          cf === 'cattle'
            ? 'Cattle & Forage'
            : cf === 'grain'
            ? 'Grain Market'
            : cf === 'inputs'
            ? 'Inputs & Finance'
            : cf === 'mixed' || cf === 'all'
            ? 'Whole Farm'
            : c.focus || 'This Week';
        const badgeText = c.badge || c.tag || c.focusLabel || c.category || focusBadge;
        const titleText = c.title || c.headline || c.topic || '';
        const callText = c.call || c.action || c.verdict || c.stance || '';
        let triggerText = c.trigger || c.numbers || c.threshold || c.metric || '';
        let whyText = c.why || c.rationale || c.reason || c.detail || c.summary || '';
        if (/^Canola$/i.test(titleText)) {
          triggerText = `ICE Jan $${core.canola.futuresCadTonne.toFixed(2)}/t · PDQ SK $${core.canola.skSpotLowBu.toFixed(2)}–$${core.canola.skSpotHighBu.toFixed(2)}`;
          whyText = String(whyText).replace(/~\d+\.\d+% prime/, `~${core.prime.rate.toFixed(2)}% prime`);
        } else if (/^Weather/i.test(titleText) && core.weatherAlerts.triggerSummary) {
          triggerText = core.weatherAlerts.triggerSummary;
        }
        const srcHtml = renderSourceLink(c.sourceUrl, c.sourceLabel, true);
        return `
          <article class="call-card${match ? ' call-highlight' : ''}${dim ? ' call-dimmed' : ''}">
            <div class="call-top">
              <span class="badge ${toneBadgeClass(c.tone || 'neutral')}">${escHtml(badgeText)}</span>
              ${match ? '<span class="badge badge-primary">Focus Match</span>' : ''}
            </div>
            <h3 class="call-title">${escHtml(titleText)}</h3>
            ${callText ? `<p class="call-verdict">${escHtml(callText)}</p>` : ''}
            ${triggerText ? `<div class="call-trigger">${escHtml(triggerText)}</div>` : ''}
            ${whyText ? `<p class="call-why">${escHtml(whyText)}</p>` : ''}
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
  }

  const AW_SK_HUBS = {
    central: {
      key: 'central',
      city: 'Saskatoon & Rosetown, SK',
      shortLabel: 'Saskatoon · Central',
      zoneLabel: 'Dark Brown Soil Zone',
      lat: 52.1332,
      lon: -106.67,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=52.131,-106.659',
      match: /central|saskatoon|rosetown/i
    },
    sw: {
      key: 'sw',
      city: 'Swift Current & Maple Creek, SK',
      shortLabel: 'Swift Current · SW',
      zoneLabel: 'Brown Soil Zone',
      lat: 50.2881,
      lon: -107.7939,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=50.28,-107.79',
      match: /southwest|swift current|maple creek/i
    },
    south_central: {
      key: 'south_central',
      city: 'Regina & Moose Jaw, SK',
      shortLabel: 'Regina · South-Central',
      zoneLabel: 'Dark Brown Soil Zone',
      lat: 50.4452,
      lon: -104.6189,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=50.450,-104.617',
      match: /south-central|regina|moose jaw/i
    },
    ne_east: {
      key: 'ne_east',
      city: 'Yorkton & Melfort, SK',
      shortLabel: 'Yorkton / Melfort · East',
      zoneLabel: 'Black Soil Zone',
      lat: 51.2139,
      lon: -102.4628,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=51.210,-102.449',
      match: /east|northeast|yorkton|melfort/i
    }
  };

  let activeWeatherHub = null;
  const liveWeatherCache = {};

  function weatherIconSvg(kind, size = 38) {
    const s = Number(size) || 38;
    const sunColor = '#F59E0B';
    const sunCore = '#E46B17';
    const cloudFill = '#E2E8F0';
    const cloudStroke = '#64748B';
    const stormFill = '#CBD5E1';
    const snowColor = '#38BDF8';
    const rainColor = '#2563EB';
    if (kind === 'sun') {
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="6.8" fill="${sunColor}" stroke="${sunCore}" stroke-width="1.6"/><path d="M18 4.2v3.2M18 28.6v3.2M4.2 18h3.2M28.6 18h3.2M8.2 8.2l2.3 2.3M25.5 25.5l2.3 2.3M27.8 8.2l-2.3 2.3M10.5 25.5l-2.3 2.3" stroke="${sunColor}" stroke-width="2.1" stroke-linecap="round"/></svg>`;
    }
    if (kind === 'partly') {
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="13.5" cy="13.5" r="5" fill="${sunColor}" stroke="${sunCore}" stroke-width="1.4"/><path d="M13.5 4.8v2.2M5.8 13.5H8M7.8 7.8l1.6 1.6M19.2 7.8l-1.6 1.6" stroke="${sunColor}" stroke-width="1.8" stroke-linecap="round"/><path d="M12.5 26.5h13.8a4.7 4.7 0 0 0 .5-9.3 6.2 6.2 0 0 0-11.8-1.4 4.6 4.6 0 0 0-2.5 10.7z" fill="${cloudFill}" stroke="${cloudStroke}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    }
    if (kind === 'rain_snow') {
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M9.5 22.5h16.5a4.5 4.5 0 0 0 .5-9 6 6 0 0 0-11.4-1.4 4.5 4.5 0 0 0-5.6 10.4z" fill="${stormFill}" stroke="${cloudStroke}" stroke-width="1.5"/><path d="M12.5 25.5l-1.5 4M18 25.8v4.2M16.2 27.9h3.6M23.5 25.5l-1.5 4" stroke="${rainColor}" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="27.9" r="1.4" fill="${snowColor}"/></svg>`;
    }
    if (kind === 'snow' || kind === 'flurries') {
      const heavy = kind === 'snow';
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M9.5 22h16.5a4.5 4.5 0 0 0 .5-9 6 6 0 0 0-11.4-1.4A4.5 4.5 0 0 0 9.5 22z" fill="${heavy ? stormFill : cloudFill}" stroke="${cloudStroke}" stroke-width="1.5"/><circle cx="12.5" cy="26.5" r="1.6" fill="${snowColor}"/><circle cx="18" cy="28.5" r="1.7" fill="${snowColor}"/><circle cx="23.5" cy="26.5" r="1.6" fill="${snowColor}"/>${heavy ? `<path d="M10 31.5h14" stroke="${snowColor}" stroke-width="1.6" stroke-linecap="round"/>` : ''}</svg>`;
    }
    if (kind === 'cold') {
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M18 5v26M6.7 11.5l22.6 13M29.3 11.5l-22.6 13" stroke="#7DD3FC" stroke-width="2" stroke-linecap="round"/><path d="M15 8l3 2.8L21 8M15 28l3-2.8L21 28M9.5 16l2.5-2-1.8-2.6M26.5 20l-2.5 2 1.8 2.6" stroke="#E0F2FE" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    }
    return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M9.5 24.5h16.8a4.7 4.7 0 0 0 .5-9.3 6.2 6.2 0 0 0-11.8-1.4 4.7 4.7 0 0 0-5.5 10.7z" fill="${cloudFill}" stroke="${cloudStroke}" stroke-width="1.5"/></svg>`;
  }

  function mapWmoCode(code) {
    const c = Number(code);
    if (c === 0) return { icon: 'sun', label: 'Clear Sky', precipHint: 0 };
    if (c <= 2) return { icon: 'partly', label: 'Partly Cloudy', precipHint: 10 };
    if (c === 3) return { icon: 'cloud', label: 'Overcast', precipHint: 20 };
    if (c === 45 || c === 48) return { icon: 'cloud', label: 'Freezing Fog', precipHint: 25 };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { icon: 'rain_snow', label: 'Rain / Freezing Mix', precipHint: 65 };
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { icon: 'snow', label: 'Snow / Flurries', precipHint: 70 };
    if (c >= 95) return { icon: 'snow', label: 'Storm Conditions', precipHint: 80 };
    return { icon: 'partly', label: 'Variable Clouds', precipHint: 20 };
  }

  function inferConditionFromText(txt) {
    const s = String(txt || '').toLowerCase();
    if (/rain.*snow|freezing|mix/.test(s)) return { icon: 'rain_snow', label: 'Rain Turning to Snow', precipPct: 70 };
    if (/storm|heavy snow|blizzard|blowing snow/.test(s)) return { icon: 'snow', label: 'Snow & Blowing Wind', precipPct: 80 };
    if (/snow|flurr/.test(s)) {
      const m = s.match(/(\d+)\s*%/);
      return { icon: 'flurries', label: 'Snow Flurries', precipPct: m ? Number(m[1]) : 60 };
    }
    if (/frostbite|wc\s*-\d+|arctic|bitter/.test(s)) return { icon: 'cold', label: 'Bitter Arctic Chill', precipPct: 10 };
    if (/sun|clear/.test(s)) return { icon: 'sun', label: 'Mostly Sunny & Cold', precipPct: 10 };
    if (/wind/.test(s)) return { icon: 'partly', label: 'Breezy & Partly Cloudy', precipPct: 20 };
    return { icon: 'partly', label: 'Seasonal Prairie Sky', precipPct: 15 };
  }

  function parseSignedTemp(str) {
    const m = String(str || '').match(/([+-]?\d+(?:\.\d+)?)\s*°?C/i);
    return m ? Math.round(parseFloat(m[1])) : null;
  }

  function buildWeeklyForecastModel(hubKey, ed) {
    const hub = AW_SK_HUBS[hubKey] || AW_SK_HUBS.central;
    const w = (ed && ed.weather) || {};
    const regions = w.regions || [];
    const regObj = regions.find((r) => hub.match.test(r.name || '')) || regions[0] || {};
    const rangeStr = String(regObj.range || '');

    // Base calendar date from edition issue_date (YYYY-MM-DD)
    const rawId = String((ed && (ed.issue_date || ed.meta?.id)) || '2026-12-14');
    const [yy, mm, dd] = rawId.split('-').map((n) => parseInt(n, 10));
    const baseDate = new Date(Date.UTC(yy || 2026, (mm || 12) - 1, dd || 14, 12, 0, 0));
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Parse "→"-separated forecast segments from ECCC weekly region summary
    const rawSegments = rangeStr.split(/\s*→\s*/).map((s) => s.trim()).filter(Boolean);
    const parsedDays = [];

    rawSegments.forEach((seg) => {
      const multiMatch = seg.match(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*[–-]\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/i);
      const singleMatch = seg.match(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/i);
      const temps = [...seg.matchAll(/([+-]?\d+)\s*°C/gi)].map((m) => parseInt(m[1], 10));
      const wcMatch = seg.match(/(?:WC|wind\s*chill)\s*([+-]?\d+)/i);
      const lowMatch = seg.match(/(?:night|lows?|overnight)\s*(?:to\s*)?([+-]?\d+)\s*°?C/i);
      const pctMatch = seg.match(/(\d+)\s*%/);
      const condInfo = inferConditionFromText(seg);
      const precipPct = pctMatch ? parseInt(pctMatch[1], 10) : condInfo.precipPct;

      if (multiMatch) {
        const d1 = multiMatch[1].slice(0, 3);
        const d2 = multiMatch[2].slice(0, 3);
        const hi1 = temps.length ? temps[0] : -5;
        const hi2 = temps.length >= 2 ? temps[1] : hi1;
        const loVal = lowMatch ? parseInt(lowMatch[1], 10) : Math.min(hi1, hi2) - 7;
        parsedDays.push({
          day: d1,
          high: hi1,
          low: Math.min(hi1 - 2, loVal),
          icon: condInfo.icon,
          cond: condInfo.label,
          precipPct,
          windChill: wcMatch ? parseInt(wcMatch[1], 10) : hi1 - 7,
          note: seg.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[^-+0-9]*/i, '').slice(0, 44)
        });
        parsedDays.push({
          day: d2,
          high: hi2,
          low: Math.min(hi2 - 2, loVal),
          icon: condInfo.icon === 'flurries' ? 'partly' : condInfo.icon,
          cond: condInfo.label,
          precipPct: Math.max(10, precipPct - 5),
          windChill: hi2 - 7,
          note: lowMatch ? `Dry cold · Low ${loVal}°C` : 'Dry seasonal prairie air'
        });
      } else {
        const dName = singleMatch ? singleMatch[1].slice(0, 3) : dayNames[(baseDate.getUTCDay() + parsedDays.length) % 7];
        const hi = temps.length ? temps[0] : -6;
        const lo = lowMatch
          ? parseInt(lowMatch[1], 10)
          : temps.length >= 2 && temps[1] < hi
            ? temps[1]
            : hi - 7;
        const cleanParen = (seg.match(/\(([^)]+)\)/) || [])[1];
        const strippedSeg = seg
          .replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w*\s*[+-]?\d+\s*°?C?\s*/i, '')
          .replace(/^\(([^)]+)\)$/, '$1')
          .trim();
        const rawNote =
          cleanParen && cleanParen.length >= 8 && !/^[+-]?\d+\s*°?C?$/i.test(cleanParen.trim())
            ? cleanParen.trim()
            : strippedSeg.length >= 6 && !/^[+-]?\d+\s*°?C?$/i.test(strippedSeg)
              ? strippedSeg
              : condInfo.label;
        const niceNote = rawNote.charAt(0).toUpperCase() + rawNote.slice(1);
        parsedDays.push({
          day: dName,
          high: hi,
          low: Math.min(hi - 1, lo),
          icon: condInfo.icon,
          cond: condInfo.label,
          precipPct,
          windChill: wcMatch ? parseInt(wcMatch[1], 10) : hi - 8,
          note: niceNote.slice(0, 44)
        });
      }
    });

    // Ensure 5 crisp daily cards with calendar dates attached
    const days = parsedDays.slice(0, 5).map((d, idx) => {
      const dt = new Date(baseDate.getTime() + idx * 86400000);
      return {
        ...d,
        day: d.day || dayNames[dt.getUTCDay()],
        dateLabel: `${monNames[dt.getUTCMonth()]} ${dt.getUTCDate()}`
      };
    });

    const today = days[0] || {
      day: 'Mon',
      dateLabel: `${monNames[baseDate.getUTCMonth()]} ${baseDate.getUTCDate()}`,
      high: -9,
      low: -16,
      icon: 'cold',
      cond: 'Arctic Chill',
      precipPct: 10,
      windChill: -27,
      note: 'Frostbite risk AM'
    };

    return {
      isLive: false,
      sourceTag: 'ECCC Weekly Outlook',
      updatedLabel: `Week of ${monNames[baseDate.getUTCMonth()]} ${baseDate.getUTCDate()}, ${baseDate.getUTCFullYear()} · ECCC`,
      hub,
      regObj,
      currentTemp: today.high,
      realFeel: today.windChill,
      condition: today.cond,
      icon: today.icon,
      windText: /wind|gust/i.test(rangeStr) ? 'NW 25–40 km/h' : 'NW 18–25 km/h',
      windSub: /wind/i.test(rangeStr) ? 'Blowing snow risk Tue PM' : 'Steady prairie breeze',
      precipPct: today.precipPct,
      precipSub: days.some((d) => d.precipPct >= 50) ? 'Mid-week clipper flurries' : 'Mostly dry stretch',
      highToday: today.high,
      lowToday: today.low,
      days
    };
  }

  function buildFarmWeatherIndices(model) {
    const days = model.days || [];
    const minWc = Math.min(model.realFeel, ...days.map((d) => (Number.isFinite(d.windChill) ? d.windChill : d.low - 7)));
    const hasMix = days.some((d) => d.icon === 'rain_snow') || /rain.*snow|refreeze/i.test(model.regObj?.range || '');
    const maxPrecip = Math.max(model.precipPct || 0, ...days.map((d) => d.precipPct || 0));
    const minLow = Math.min(model.lowToday, ...days.map((d) => d.low));

    const hauling = hasMix
      ? { rating: 'Caution', tone: 'warning', pct: 58, desc: 'Watch Tue night rain-to-snow refreeze on grid roads; clear hauling Wed–Fri.' }
      : maxPrecip >= 60
        ? { rating: 'Fair', tone: 'warning', pct: 68, desc: 'Plan elevator loads around clipper snow/flurries; strong dry mid-week window.' }
        : { rating: 'Good', tone: 'success', pct: 86, desc: 'Dry cold prairie roads support steady Super-B grain & livestock hauling.' };

    const livestock = minWc <= -25
      ? { rating: 'Extreme Chill', tone: 'error', pct: 92, desc: `Wind chills near ${minWc}°C — double-check heated waterers & straw windbreaks.` }
      : minWc <= -15
        ? { rating: 'Caution', tone: 'warning', pct: 66, desc: `Brisk ${minWc}°C wind chills — keep calf/cow bedding fresh behind shelterbelts.` }
        : { rating: 'Favourable', tone: 'success', pct: 82, desc: 'Seasonal winter temps with low thermal stress on beef herds.' };

    const aeration = minLow <= -5 && minLow >= -22
      ? { rating: 'Ideal', tone: 'success', pct: 88, desc: `Dry ${minLow}°C to ${model.highToday}°C air ideal for cooling tough 2026 bin grain.` }
      : { rating: 'Fair', tone: 'warning', pct: 62, desc: 'Wait for dry post-clipper air before running bin cooling fans.' };

    const yard = minLow <= -15 || minWc <= -24
      ? { rating: 'Plug In', tone: 'warning', pct: 76, desc: 'Use winter anti-gel diesel, block heaters & battery tenders overnight.' }
      : { rating: 'Normal', tone: 'success', pct: 84, desc: 'Routine winter cold-start prep for yard tractors and feed trucks.' };

    return [
      { name: 'Grain Hauling & Roads', ...hauling },
      { name: 'Livestock & Waterers', ...livestock },
      { name: 'Bin Aeration Window', ...aeration },
      { name: 'Diesel & Cold-Start', ...yard }
    ];
  }

  function renderWeatherForecastHub(model) {
    const heroEl = document.getElementById('weather-forecast-hero');
    const stripEl = document.getElementById('weather-daily-strip');
    const idxEl = document.getElementById('weather-farm-indices');
    const statusEl = document.getElementById('weather-live-status');
    const dailyHeadEl = document.getElementById('weather-daily-heading');
    const dailyBadgeEl = document.getElementById('weather-daily-badge');

    document.querySelectorAll('.aw-city-tab').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.awRegion === model.hub.key ? 'true' : 'false');
    });

    if (statusEl) {
      statusEl.textContent = model.sourceTag;
      statusEl.classList.toggle('is-weekly', !model.isLive);
    }

    const fmtT = (v) => `${v > 0 ? '+' : ''}${Math.round(v)}°C`;
    const fmtShortT = (v) => `${v > 0 ? '+' : ''}${Math.round(v)}°`;

    if (heroEl) {
      const frostLabel = model.realFeel <= -25 ? 'High AM Risk' : model.realFeel <= -15 ? 'Moderate' : 'Low';
      const impactText = model.regObj?.impact || 'Check Environment Canada for local RM road & storm updates.';
      heroEl.innerHTML = `
        <div class="aw-hero-main">
          <div class="aw-hero-eyebrow">
            <span>${escHtml(model.hub.zoneLabel)}</span>
            <span>&middot;</span>
            <span>${escHtml(model.updatedLabel)}</span>
          </div>
          <h3 class="aw-hero-location">${escHtml(model.hub.city)}</h3>
          <div class="aw-hero-temp-row">
            <div class="aw-hero-icon">${weatherIconSvg(model.icon, 48)}</div>
            <div class="aw-hero-temp">${fmtShortT(model.currentTemp)}</div>
            <div class="aw-hero-realfeel">
              <span class="aw-realfeel-badge">RealFeel&reg; ${fmtT(model.realFeel)}</span>
              <span class="aw-hero-cond">${escHtml(model.condition)}</span>
            </div>
          </div>
          <p class="aw-hero-summary">${escHtml(impactText)}</p>
        </div>
        <div class="aw-metrics-grid">
          <div class="aw-metric-tile">
            <span class="aw-metric-label">High / Low</span>
            <span class="aw-metric-val">${fmtShortT(model.highToday)} / ${fmtShortT(model.lowToday)}</span>
            <span class="aw-metric-sub">24-hr prairie swing</span>
          </div>
          <div class="aw-metric-tile">
            <span class="aw-metric-label">Wind / Gusts</span>
            <span class="aw-metric-val">${escHtml(model.windText)}</span>
            <span class="aw-metric-sub">${escHtml(model.windSub)}</span>
          </div>
          <div class="aw-metric-tile">
            <span class="aw-metric-label">Precip Chance</span>
            <span class="aw-metric-val">${model.precipPct}%</span>
            <span class="aw-metric-sub">${escHtml(model.precipSub)}</span>
          </div>
          <div class="aw-metric-tile">
            <span class="aw-metric-label">Wind Chill Risk</span>
            <span class="aw-metric-val">${escHtml(frostLabel)}</span>
            <span class="aw-metric-sub">Feels like ${fmtT(model.realFeel)}</span>
          </div>
          <div class="aw-metric-tile">
            <span class="aw-metric-label">Topsoil Carry-In</span>
            <span class="aw-metric-val">83% Adequate</span>
            <span class="aw-metric-sub">AAFC / SK Crop Rpt</span>
          </div>
          <div class="aw-metric-tile">
            <span class="aw-metric-label">Official Feed</span>
            <span class="aw-metric-val"><a href="${escHtml(model.regObj?.sourceUrl || model.hub.ecccUrl)}" target="_blank" rel="noopener noreferrer" style="color:#FFE1B5;text-decoration:underline;">ECCC Town &#8599;</a></span>
            <span class="aw-metric-sub">Env. Canada SK</span>
          </div>
        </div>
      `;
    }

    const days = model.days || [];
    if (dailyHeadEl) {
      dailyHeadEl.textContent = `${days.length}-Day Forecast — ${model.hub.city.split(',')[0]}`;
    }
    if (dailyBadgeEl) {
      dailyBadgeEl.textContent = model.isLive ? 'Live Open-Meteo · SK CST' : 'Verified ECCC Weekly';
      dailyBadgeEl.className = `badge ${model.isLive ? 'badge-success' : 'badge-neutral'}`;
    }

    if (stripEl && days.length) {
      const weekMin = Math.min(...days.map((d) => d.low));
      const weekMax = Math.max(...days.map((d) => d.high));
      const span = Math.max(1, weekMax - weekMin);
      stripEl.innerHTML = days
        .map((d, i) => {
          const leftPct = Math.max(0, Math.min(82, ((d.low - weekMin) / span) * 100));
          const widthPct = Math.max(18, Math.min(100 - leftPct, ((d.high - d.low) / span) * 100));
          return `
            <article class="aw-day-card${i === 0 ? ' is-today' : ''}">
              <div class="aw-day-head">
                <span class="aw-day-name">${i === 0 ? 'Today' : escHtml(d.day)}</span>
                <span class="aw-day-date">${escHtml(d.dateLabel || '')}</span>
              </div>
              <div class="aw-day-icon">${weatherIconSvg(d.icon, 36)}</div>
              <div class="aw-day-precip" title="Precipitation probability">
                <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5C8 1.5 3 7.1 3 10.5a5 5 0 0 0 10 0C13 7.1 8 1.5 8 1.5z"/></svg>
                <span>${Math.round(d.precipPct || 0)}%</span>
              </div>
              <div class="aw-day-temps">
                <span class="aw-temp-hi">${fmtShortT(d.high)}</span>
                <span class="aw-temp-lo">${fmtShortT(d.low)}</span>
              </div>
              <div class="aw-temp-bar-track" aria-hidden="true">
                <span class="aw-temp-bar-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;"></span>
              </div>
              <div class="aw-day-note">${escHtml(d.note || d.cond || '')}</div>
            </article>
          `;
        })
        .join('');
    }

    if (idxEl) {
      const indices = buildFarmWeatherIndices(model);
      idxEl.innerHTML = indices
        .map(
          (idx) => `
          <article class="aw-index-card">
            <div class="aw-index-top">
              <span class="aw-index-name">${escHtml(idx.name)}</span>
              <span class="badge badge-${idx.tone}">${escHtml(idx.rating)}</span>
            </div>
            <div class="aw-index-meter" aria-hidden="true">
              <div class="aw-index-meter-fill tone-${idx.tone}" style="width:${idx.pct}%;"></div>
            </div>
            <p class="aw-index-desc">${escHtml(idx.desc)}</p>
          </article>
        `
        )
        .join('');
    }
  }

  async function hydrateLiveWeatherForHub(hubKey, ed) {
    const hub = AW_SK_HUBS[hubKey] || AW_SK_HUBS.central;
    const cached = liveWeatherCache[hub.key];
    if (cached && Date.now() - cached.fetchedAt < 600000) {
      if ((activeWeatherHub || profile.region) === hub.key) {
        renderWeatherForecastHub(cached.model);
      }
      return;
    }
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${hub.lat}&longitude=${hub.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=America%2FRegina&forecast_days=7`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.current || !data.daily || !Array.isArray(data.daily.time)) return;

      const curWmo = mapWmoCode(data.current.weather_code);
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const monNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const fallback = buildWeeklyForecastModel(hub.key, ed);

      const liveDays = data.daily.time.slice(0, 7).map((iso, i) => {
        const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
        const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
        const wmo = mapWmoCode(data.daily.weather_code[i]);
        const hi = Math.round(data.daily.temperature_2m_max[i]);
        const lo = Math.round(data.daily.temperature_2m_min[i]);
        const pop = data.daily.precipitation_probability_max?.[i] ?? wmo.precipHint;
        const maxW = Math.round(data.daily.wind_speed_10m_max?.[i] ?? 20);
        return {
          day: dayNames[dt.getUTCDay()],
          dateLabel: `${monNames[dt.getUTCMonth()]} ${dt.getUTCDate()}`,
          high: hi,
          low: lo,
          icon: wmo.icon,
          cond: wmo.label,
          precipPct: pop,
          windChill: lo - Math.round(maxW * 0.25),
          note: `${wmo.label} · Wind ${maxW} km/h`
        };
      });

      const nowTime = String(data.current.time || '').slice(11, 16) || 'Live';
      const windSpd = Math.round(data.current.wind_speed_10m ?? 18);
      const windGst = Math.round(data.current.wind_gusts_10m ?? windSpd + 8);
      const rh = Math.round(data.current.relative_humidity_2m ?? 72);

      const liveModel = {
        ...fallback,
        isLive: true,
        sourceTag: `Live SK · ${nowTime} CST`,
        updatedLabel: `Live Conditions (${nowTime} SK CST) · Humidity ${rh}%`,
        currentTemp: Math.round(data.current.temperature_2m),
        realFeel: Math.round(data.current.apparent_temperature),
        condition: curWmo.label,
        icon: curWmo.icon,
        windText: `${windSpd} km/h`,
        windSub: `Gusts up to ${windGst} km/h`,
        precipPct: liveDays[0]?.precipPct ?? curWmo.precipHint,
        precipSub: `Humidity ${rh}% · 7-day live`,
        highToday: liveDays[0]?.high ?? fallback.highToday,
        lowToday: liveDays[0]?.low ?? fallback.lowToday,
        days: liveDays
      };

      liveWeatherCache[hub.key] = { fetchedAt: Date.now(), model: liveModel };
      if ((activeWeatherHub || profile.region) === hub.key) {
        renderWeatherForecastHub(liveModel);
      }
    } catch (err) {
      // Offline / blocked network: keep verified ECCC weekly forecast silently
    }
  }

  function renderWeather(ed) {
    const core = getCoreMetrics(ed);
    const w = (ed && ed.weather) || {};
    const titleEl = document.getElementById('weather-alert-title');
    const summaryEl = document.getElementById('weather-alert-summary');
    const badgeEl = document.getElementById('weather-badge');
    const actionsEl = document.getElementById('weather-actions-list');
    const regionsEl = document.getElementById('weather-regions-grid');
    const seasonalEl = document.getElementById('weather-seasonal-grid');
    const alertBox = document.getElementById('weather-alert-box');

    const hubKey = AW_SK_HUBS[activeWeatherHub] ? activeWeatherHub : (AW_SK_HUBS[profile.region] ? profile.region : 'central');
    const fallbackModel = buildWeeklyForecastModel(hubKey, ed);
    renderWeatherForecastHub(liveWeatherCache[hubKey]?.model || fallbackModel);
    if (!(Array.isArray(window.__EMBEDDED_EDITIONS__) && window.__EMBEDDED_EDITIONS__.length)) {
      hydrateLiveWeatherForHub(hubKey, ed);
    }

    if (titleEl) titleEl.textContent = core.weatherAlerts.headline;
    if (summaryEl) summaryEl.textContent = core.weatherAlerts.summary;
    if (badgeEl) {
      badgeEl.textContent = core.weatherAlerts.badge;
      badgeEl.className = `badge ${toneBadgeClass(core.weatherAlerts.severity)}`;
    }
    if (alertBox) {
      const links = [
        renderSourceLink(core.weatherAlerts.sourceUrl || w.alertUrl, 'Active SK Weather Alerts', true),
        renderSourceLink(w.forecastUrl, 'SK 7-Day Town Forecasts', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(alertBox, 'weather-alert-link-row', links, 'margin-top:2px;');
    }
    if (actionsEl) {
      actionsEl.innerHTML = (w.farmActions || []).map((a) => `<li>${formatColonLead(a)}</li>`).join('');
    }
    if (regionsEl) {
      const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
      const allRegions = w.regions || [];
      let shownRegions = allRegions;
      if (profile.localOnly) {
        const localMatches = allRegions.filter(
          (r) => reg.weatherMatch.test(r.name || '') || reg.weatherMatch.test(r.zoneLabel || '')
        );
        const zoneFallback = allRegions.filter((r) => r.zone === profile.zone);
        shownRegions = localMatches.length ? localMatches : zoneFallback.length ? zoneFallback : allRegions;
      }
      regionsEl.classList.toggle('single-focus', profile.localOnly && shownRegions.length === 1);
      regionsEl.innerHTML = shownRegions
        .map((r) => {
          const isMatch = profile.localOnly || reg.weatherMatch.test(r.name || '') || r.zone === profile.zone;
          const srcHtml = renderSourceLink(r.sourceUrl, r.sourceLabel || 'Forecast', true);
          const firstSeg = (r.range || '').split(/→|->/)[0] || r.range || '';
          const cond = inferConditionFromText(firstSeg);
          const firstT = parseSignedTemp(firstSeg);
          const tempBadge = firstT !== null ? `${firstT > 0 ? '+' : ''}${firstT}°C` : '';
          return `
            <article class="weather-region${isMatch ? ' active-zone' : ''}">
              <div class="weather-region-head-row">
                <strong style="font-size:14px;">${escHtml(r.name)}</strong>
                <span class="weather-region-temp">${weatherIconSvg(cond.icon, 24)}<span>${escHtml(tempBadge)}</span></span>
              </div>
              <div class="call-top">
                <span class="badge ${isMatch ? 'badge-primary' : 'badge-neutral'}">${isMatch ? 'Your Area · ' : ''}${escHtml(r.zoneLabel)}</span>
                <span class="badge badge-neutral">${escHtml(cond.label)}</span>
              </div>
              <div class="weather-range">${escHtml(r.range)}</div>
              <p class="weather-impact">${escHtml(r.impact)}</p>
              ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
            </article>
          `;
        })
        .join('');
    }
    if (seasonalEl) {
      const s = w.seasonal || {};
      const ensoLink = renderSourceLink(s.ensoUrl, s.ensoLabel || 'Env. Canada', true);
      const moistLink = renderSourceLink(s.moistureUrl, s.moistureLabel || 'SK Drought Plan', true);
      seasonalEl.innerHTML = `
        <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
          <div>
            <span class="badge badge-warning" style="margin-bottom:8px;">Winter Pattern</span>
            <h3 style="margin-bottom:6px;">${escHtml(s.ensoTitle || 'Winter Outlook')}</h3>
            <p class="dispatch-body">${escHtml(s.ensoBody || '')}</p>
          </div>
          ${ensoLink ? `<div class="card-foot-link">${ensoLink}</div>` : ''}
        </article>
        <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
          <div>
            <span class="badge badge-success" style="margin-bottom:8px;">Topsoil &amp; Moisture</span>
            <h3 style="margin-bottom:6px;">${escHtml(s.moistureTitle || 'Soil Moisture Carry-In')}</h3>
            <p class="dispatch-body">${escHtml(s.moistureBody || '')}</p>
          </div>
          ${moistLink ? `<div class="card-foot-link">${moistLink}</div>` : ''}
        </article>
      `;
    }
  }

  function renderInputBaselines(ed) {
    const ib = (ed && ed.inputBaselines) || {};
    const noteEl = document.getElementById('input-baselines-note');
    const tbody = document.getElementById('fertilizers-tbody');
    const strip = document.getElementById('per-acre-baselines');

    if (noteEl) {
      noteEl.textContent = ib.note || '';
      const links = [
        renderSourceLink(ib.sourceUrl, 'DTN Retail Fertilizer Trends', true),
        renderSourceLink(ib.skGuideUrl, 'SK Crop Planning Guide', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(noteEl.parentElement, 'input-baselines-links', links, 'margin-top:6px;');
    }
    if (tbody) {
      tbody.innerHTML = (ib.fertilizers || [])
        .map(
          (f) => `
          <tr>
            <td>
              <strong>${escHtml(f.nutrient)}</strong>
              ${renderCredibilityMeta(f)}
            </td>
            <td class="mono">${escHtml(f.usdShortTon)}</td>
            <td class="mono"><strong>${escHtml(f.estCadTonne)}</strong></td>
            <td><span class="badge ${toneBadgeClass(f.tone)}">${escHtml(f.yoy)}</span></td>
            <td>${escHtml(f.expectation)}</td>
          </tr>
        `
        )
        .join('');
    }
    if (strip) {
      strip.innerHTML = (ib.perAcreBaselines || [])
        .map(
          (b) => `
          <div class="baseline-card">
            <span class="baseline-label">${escHtml(b.label)}</span>
            <span class="baseline-val">${escHtml(b.value)}</span>
            <p class="baseline-note">${escHtml(b.note)}</p>
            ${b.sourceUrl ? `<div style="margin-top:auto;padding-top:4px;">${renderSourceLink(b.sourceUrl, b.sourceLabel || 'Source')}</div>` : ''}
          </div>
        `
        )
        .join('');
    }
  }

  function loadSimBaseline(ed, zone, cropId) {
    const cb = (ed && ed.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    const zoneEl = document.getElementById('sim-zone');
    const cropEl = document.getElementById('sim-crop');
    if (!crops.length || !zoneEl || !cropEl) return;

    const targetZone = ['brown', 'dark_brown', 'black'].includes(zone) ? zone : 'dark_brown';
    const crop = crops.find((c) => c.id === cropId) || crops[0];
    const zb = (crop.zones && (crop.zones[targetZone] || crop.zones.dark_brown)) || {};

    zoneEl.value = targetZone;
    cropEl.value = crop.id;

    const yieldLabel = document.getElementById('sim-yield-label');
    const priceLabel = document.getElementById('sim-price-label');
    const yieldInput = document.getElementById('sim-yield');
    const priceInput = document.getElementById('sim-price');

    if (yieldLabel) yieldLabel.textContent = `Target Yield (${crop.unit}/ac)`;
    if (priceLabel) priceLabel.textContent = `Target Price ($/${crop.unit})`;
    if (yieldInput) {
      yieldInput.step = crop.unit === 'lb' ? '25' : '1';
      yieldInput.value = zb.yield ?? 40;
    }
    if (priceInput) {
      priceInput.step = crop.unit === 'lb' ? '0.01' : '0.05';
      priceInput.value = Number(crop.currentBid ?? 10).toFixed(2);
    }

    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v ?? 0;
    };
    setVal('sim-seed', zb.seed);
    setVal('sim-fert', zb.fert);
    setVal('sim-chem', zb.chem);
    setVal('sim-other', zb.otherVar);
    setVal('sim-fixed', zb.fixed);

    updateProfitSim(ed);
  }

  function updateProfitSim(ed) {
    const targetEd = ed || getActiveEdition();
    const cb = (targetEd && targetEd.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    const outEl = document.getElementById('sim-output');
    if (!outEl) return;

    const cropId = document.getElementById('sim-crop')?.value;
    const crop = crops.find((c) => c.id === cropId) || crops[0] || { id: 'canola', name: 'Canola', unit: 'bu', scicBase: 14.06 };
    const unit = crop.unit || 'bu';

    const readNum = (id, fallback = 0) => {
      const n = parseFloat(document.getElementById(id)?.value);
      return Number.isFinite(n) ? n : fallback;
    };

    const acres = Math.max(1, readNum('sim-acres', 640));
    const yieldVal = Math.max(0, readNum('sim-yield', 0));
    const priceVal = Math.max(0, readNum('sim-price', 0));
    const seed = Math.max(0, readNum('sim-seed', 0));
    const fert = Math.max(0, readNum('sim-fert', 0));
    const chem = Math.max(0, readNum('sim-chem', 0));
    const otherVar = Math.max(0, readNum('sim-other', 0));
    const fixed = Math.max(0, readNum('sim-fixed', 0));

    const varCost = seed + fert + chem + otherVar;
    const totalCost = varCost + fixed;
    const grossRev = yieldVal * priceVal;
    const cashMargin = grossRev - varCost;
    const netMargin = grossRev - totalCost;
    const totalFarmNet = netMargin * acres;
    const beTotal = yieldVal > 0 ? totalCost / yieldVal : 0;
    const beVar = yieldVal > 0 ? varCost / yieldVal : 0;

    const fmtUnit = (v, decimals) => `$${v.toFixed(decimals)}/${unit}`;
    const beDecimals = unit === 'lb' ? 3 : 2;
    const signedDollar = (v) => `${v >= 0 ? '+' : '-'}$${Math.abs(Math.round(v)).toLocaleString()}`;

    const scicBase = Number(crop.scicBase) || 0;
    const scicDiff = priceVal - scicBase;
    const scicDiffStr = `${scicDiff >= 0 ? '+' : '-'}$${Math.abs(scicDiff).toFixed(2)}/${unit}`;

    const ureaCad = Number(cb.ureaCadTonne) || 1032;
    const mapCad = Number(cb.mapCadTonne) || 1580;
    const ureaBarter = priceVal > 0 ? `${Math.round(ureaCad / priceVal).toLocaleString()} ${unit}/t` : 'n/a';
    const mapBarter = priceVal > 0 ? `${Math.round(mapCad / priceVal).toLocaleString()} ${unit}/t` : 'n/a';

    const ok = netMargin >= 0;
    const cashOk = cashMargin >= 0;

    outEl.innerHTML = `
      <div class="sim-metrics">
        <div class="sim-kpi">
          <div class="sim-kpi-label">Full Break-Even (${escHtml(crop.name)})</div>
          <div class="sim-kpi-val">${fmtUnit(beTotal, beDecimals)}</div>
          <div class="sim-kpi-sub">Cash var. only: ${fmtUnit(beVar, beDecimals)}</div>
        </div>
        <div class="sim-kpi">
          <div class="sim-kpi-label">Net Margin / Acre</div>
          <div class="sim-kpi-val" style="color:${ok ? 'var(--success)' : 'var(--error)'};">${signedDollar(netMargin)}/ac</div>
          <div class="sim-kpi-sub">Cost $${Math.round(totalCost).toLocaleString()}/ac &middot; Rev $${Math.round(grossRev).toLocaleString()}/ac</div>
        </div>
        <div class="sim-kpi">
          <div class="sim-kpi-label">Total Farm Net (${acres.toLocaleString()} ac)</div>
          <div class="sim-kpi-val" style="color:${ok ? 'var(--success)' : 'var(--error)'};">${signedDollar(totalFarmNet)}</div>
          <div class="sim-kpi-sub">Cash over variable: ${signedDollar(cashMargin)}/ac (${cashOk ? 'covers cash costs' : 'below var. cost'})</div>
        </div>
        <div class="sim-kpi">
          <div class="sim-kpi-label">SCIC 2026 Insured Base</div>
          <div class="sim-kpi-val">${fmtUnit(scicBase, 2)}</div>
          <div class="sim-kpi-sub">Target bid is ${scicDiffStr} vs. SCIC base</div>
        </div>
      </div>
      <div class="sim-barter-box">
        <strong>Fertilizer Barter Cost at $${priceVal.toFixed(2)}/${escHtml(unit)}</strong>
        <div class="calc-row">
          <span>1 metric tonne Urea ($${ureaCad.toLocaleString()} CAD/t)</span>
          <strong class="mono">${ureaBarter}</strong>
        </div>
        <div class="calc-row">
          <span>1 metric tonne MAP ($${mapCad.toLocaleString()} CAD/t)</span>
          <strong class="mono">${mapBarter}</strong>
        </div>
      </div>
      <div>
        <span class="badge ${ok ? 'badge-success' : cashOk ? 'badge-warning' : 'badge-error'}">
          ${ok ? `POSITIVE MARGIN (${signedDollar(netMargin)}/ac after $${Math.round(fixed)}/ac fixed)` : cashOk ? `COVERS VARIABLE ONLY (Short $${Math.abs(Math.round(netMargin))}/ac on full cost)` : `NEGATIVE CASH MARGIN (${signedDollar(cashMargin)}/ac before fixed)`}
        </span>
      </div>
    `;
  }

  function initProfitSimulator(ed, forceZoneSync) {
    const cb = (ed && ed.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    const cropEl = document.getElementById('sim-crop');
    const zoneEl = document.getElementById('sim-zone');
    if (!cropEl || !zoneEl || !crops.length) return;

    const prevCrop = cropEl.value;
    const isNewEdition = cropEl.dataset.editionId !== ed.meta.id;
    if (isNewEdition || !cropEl.options.length) {
      cropEl.innerHTML = crops
        .map((c) => `<option value="${escHtml(c.id)}">${escHtml(c.name)} ($/${escHtml(c.unit)})</option>`)
        .join('');
      cropEl.dataset.editionId = ed.meta.id;
      const chosenCrop = crops.some((c) => c.id === prevCrop) ? prevCrop : 'canola';
      loadSimBaseline(ed, profile.zone, chosenCrop);
    } else if (forceZoneSync) {
      loadSimBaseline(ed, profile.zone, prevCrop || 'canola');
    } else {
      updateProfitSim(ed);
    }
  }

  function renderLivestockSales(ed) {
    if (!els.upcomingSalesList) return;
    const liv = (ed && ed.livestock) || {};
    const sales = liv.upcomingSales || [];
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;

    const isLocalSale = (s) => {
      const txt = typeof s === 'object' ? `${s.text || ''} ${s.sourceLabel || ''}` : String(s);
      return reg.martMatch.test(txt);
    };
    // Always display all 4 SK auction marts (SLS, Heartland, Johnstone, Northern), sorting nearest first
    const shown = [...sales.filter(isLocalSale), ...sales.filter((s) => !isLocalSale(s))];

    els.upcomingSalesList.innerHTML = shown
      .map((s) => {
        if (s && typeof s === 'object') {
          const isLocal = isLocalSale(s);
          const tag = isLocal ? ' <span class="badge badge-primary">Nearest Mart</span>' : '';
          return `<li>${escHtml(s.text)}${tag} ${renderSourceLink(s.sourceUrl, s.sourceLabel || 'Mart')}</li>`;
        }
        return `<li>${escHtml(s)}</li>`;
      })
      .join('');
  }

  function applyProfile(ed, options = {}) {
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    profile.region = reg.id;
    profile.zone = reg.zone;
    safeWriteStorage(PROFILE_KEY, profile);

    document.querySelectorAll('#profile-focus-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.focus === profile.focus ? 'true' : 'false');
    });
    document.querySelectorAll('#profile-region-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.region === reg.id ? 'true' : 'false');
    });
    document.querySelectorAll('#profile-scope-pills .pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.scope === (profile.localOnly ? 'local' : 'all') ? 'true' : 'false');
    });

    const stickyZoneEl = document.getElementById('sticky-zone-select');
    if (stickyZoneEl) stickyZoneEl.value = profile.zone;
    const stickyFocusEl = document.getElementById('sticky-focus-select');
    if (stickyFocusEl) stickyFocusEl.value = profile.focus;
    const stickyStatusEl = document.getElementById('sticky-filter-status');
    if (stickyStatusEl) {
      stickyStatusEl.textContent = `${reg.zoneTitle.replace(' Soil Zone', '')} · ${focusLabel(profile.focus)}`;
    }

    syncRealSkMap();

    const weatherBtn = document.getElementById('weather-scope-btn');
    if (weatherBtn) {
      weatherBtn.textContent = profile.localOnly ? 'Show All 4 SK Regions' : 'My Farm Area Only';
      weatherBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }
    const rentalBtn = document.getElementById('rental-scope-btn');
    if (rentalBtn) {
      rentalBtn.textContent = profile.localOnly ? 'Show All 3 SK Zones' : 'My Farm Area Only';
      rentalBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }
    const dealerBtn = document.getElementById('dealer-scope-btn');
    if (dealerBtn) {
      dealerBtn.textContent = profile.localOnly ? 'Show All 9 SK Dealers' : 'My Farm Area Only';
      dealerBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }

    const summaryEl = document.getElementById('profile-summary');
    if (summaryEl) {
      summaryEl.textContent = `Customized for ${focusLabel(profile.focus)} · ${reg.label} (${reg.zoneTitle} · ${reg.towns}) · ${
        profile.localOnly ? 'Local View' : 'All Saskatchewan'
      }`;
    }

    const compactTextEl = document.getElementById('farm-compact-text');
    if (compactTextEl) {
      compactTextEl.textContent = `${reg.label} · ${reg.zoneTitle} (${reg.towns}) · ${focusLabel(profile.focus)} · ${
        profile.localOnly ? 'Local View' : 'All SK'
      }`;
    }
    const compactScopeBtn = document.getElementById('farm-compact-scope-btn');
    if (compactScopeBtn) {
      compactScopeBtn.textContent = profile.localOnly ? 'Show All SK' : 'My Farm Area Only';
      compactScopeBtn.setAttribute('aria-pressed', !profile.localOnly ? 'true' : 'false');
    }

    if (options.syncChecklist) {
      syncFocusChecklist(profile.focus, ed);
    }
    renderWeeklyCalls(ed);
    renderWeather(ed);
    renderCropsTable(ed);
    renderLivestockSales(ed);
    renderRentalZones(ed);
    renderEquipmentRentals(ed);
    renderEquipmentPrices(ed);
    renderDealershipPrices(ed);
    renderDeadlinesAndGrants(ed);
    if (options.syncSimulator) {
      initProfitSimulator(ed, true);
      const rentZoneEl = document.getElementById('checker-rent-zone');
      if (rentZoneEl) {
        rentZoneEl.value = profile.zone;
        updateEquipChecker(ed);
      }
      syncCalculatorDefaults(ed, false);
    }
    renderMarketsBenchmarks(ed);
    renderZoneSummary(ed);
  }

  function fmtCad(n) {
    const v = Number(n);
    return Number.isFinite(v) ? `$${Math.round(v).toLocaleString()}` : 'n/a';
  }

  function renderRangeBar(low, avg, high) {
    const l = Number(low) || 0;
    const a = Number(avg) || 0;
    const h = Number(high) || l + 1;
    const span = Math.max(1, h - l);
    const pct = Math.max(4, Math.min(96, Math.round(((a - l) / span) * 100)));
    return `
      <div class="range-bar-wrap">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
          <strong class="mono">${fmtCad(a)}</strong>
          <span class="price-sub" style="margin-top:0;">${pct}% up spread</span>
        </div>
        <div class="range-track" title="SK Low ${fmtCad(l)} · SK Avg ${fmtCad(a)} · SK High ${fmtCad(h)}">
          <div class="range-fill" style="width:${pct}%;"></div>
          <span class="range-marker" style="left:${pct}%;"></span>
        </div>
      </div>
    `;
  }

  function renderRentalZones(ed) {
    const rr = (ed && ed.rentalRates) || {};
    const noteEl = document.getElementById('rental-zones-note');
    const gridEl = document.getElementById('rental-zones-grid');
    const crownEl = document.getElementById('crown-grazing-badge');
    if (noteEl) {
      noteEl.textContent = rr.note || '';
      const links = [
        renderSourceLink(rr.extracreUrl, 'ExtrAcre SK Rent', true),
        renderSourceLink(rr.fccUrl, 'FCC Rental Report', true),
        renderSourceLink(rr.skGuideUrl, 'SK 2026–27 Rental Guide', true),
        renderSourceLink(rr.crownUrl, 'Crown Grazing Info', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(noteEl.parentElement, 'rental-zones-links', links, 'margin-top:6px;');
    }
    if (crownEl && rr.crownGrazing) crownEl.textContent = `Crown Grazing: ${rr.crownGrazing}`;
    if (!gridEl) return;

    const allZones = rr.zones || [];
    const finalZones = allZones;
    gridEl.classList.remove('single-focus');

    gridEl.innerHTML = finalZones
      .map((z) => {
        const isMatch = z.zone === profile.zone;
        const srcHtml = [
          renderSourceLink(z.sourceUrl, z.sourceLabel || 'ExtrAcre & FCC', true),
          renderSourceLink(rr.fccUrl, 'FCC Ratio', false)
        ]
          .filter(Boolean)
          .join('');
        return `
          <article class="rental-zone-card${isMatch ? ' active-zone' : ''}">
            <div class="call-top">
              <div>
                <strong style="font-size:14.5px;">${escHtml(z.zoneLabel)}</strong>
                <div style="font-size:12px;color:var(--muted);">${escHtml(z.regions)}</div>
              </div>
              ${isMatch ? '<span class="badge badge-primary">Your Zone</span>' : ''}
            </div>
            <div>
              <div class="baseline-label" style="margin-bottom:4px;">Cropland Cash Rent ($ / Cultivated Acre)</div>
              <div class="rent-trio">
                <div class="rent-stat">
                  <span class="rent-stat-label">SK Low</span>
                  <span class="rent-stat-val">${fmtCad(z.rentLow)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">Avg</span>
                  <span class="rent-stat-val accent">${fmtCad(z.rentAvg)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">High</span>
                  <span class="rent-stat-val">${fmtCad(z.rentHigh)}</span>
                </div>
              </div>
              <div class="price-sub" style="margin-top:5px;">FCC 2.9% model rent: ${fmtCad(z.fccModelRent)}/ac · Land ${escHtml(z.landValue)}</div>
            </div>
            <div>
              <div class="baseline-label" style="margin-bottom:4px;">Full Custom Fieldwork Band ($ / Acre)</div>
              <div class="rent-trio">
                <div class="rent-stat">
                  <span class="rent-stat-label">Low</span>
                  <span class="rent-stat-val">${fmtCad(z.equipFieldworkLow)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">Guide Mid</span>
                  <span class="rent-stat-val accent">${fmtCad(z.equipFieldworkAvg)}</span>
                </div>
                <div class="rent-stat">
                  <span class="rent-stat-label">High</span>
                  <span class="rent-stat-val">${fmtCad(z.equipFieldworkHigh)}</span>
                </div>
              </div>
              <p class="weather-impact" style="margin-top:6px;">${escHtml(z.equipNote)}</p>
            </div>
            <div class="kv-row" style="font-size:12px;padding-bottom:0;border-bottom:none;">
              <span>Pasture / Grazing</span>
              <strong class="mono">${escHtml(z.grazing)}</strong>
            </div>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
  }

  function renderEquipmentRentals(ed) {
    const rr = (ed && ed.rentalRates) || {};
    const tbody = document.getElementById('equipment-rentals-tbody');
    if (!tbody) return;
    document.querySelectorAll('th[data-zone-col]').forEach((th) => {
      th.classList.toggle('your-zone-col', th.dataset.zoneCol === profile.zone);
    });
    tbody.innerHTML = (rr.machineryRentals || [])
      .map(
        (m) => `
        <tr>
          <td>
            <strong>${escHtml(m.operation)}</strong>
            ${m.sourceUrl ? `<div style="margin-top:3px;">${renderSourceLink(m.sourceUrl, m.sourceLabel || 'SK Rental Guide')}</div>` : ''}
          </td>
          <td class="mono${profile.zone === 'brown' ? ' your-zone-col' : ''}">${escHtml(m.brownLow)}</td>
          <td class="mono${profile.zone === 'dark_brown' ? ' your-zone-col' : ''}"><strong>${escHtml(m.darkBrownMid)}</strong></td>
          <td class="mono${profile.zone === 'black' ? ' your-zone-col' : ''}">${escHtml(m.blackHigh)}</td>
          <td class="mono" style="white-space:nowrap;">${escHtml(m.hourly)}</td>
          <td>${escHtml(m.note)}</td>
        </tr>
      `
      )
      .join('');
  }

  function renderEquipmentPrices(ed) {
    const eq = (ed && ed.equipment) || {};
    const tbody = document.getElementById('equipment-prices-tbody');
    if (!tbody) return;
    let rows = (eq.rows || []).filter((r) => equipFilter === 'all' || r.category === equipFilter);
    const focus = profile.focus || 'mixed';
    const isEqFocusMatch = (r) => {
      if (focus === 'cattle') return r.category === 'Hay & Cattle';
      if (focus === 'grain') return r.category === 'Harvest' || r.category === 'Seeding & Spray' || r.category === 'Tractors';
      return false;
    };
    if (equipFilter === 'all' && focus !== 'mixed') {
      rows = [...rows.filter(isEqFocusMatch), ...rows.filter((r) => !isEqFocusMatch(r))];
    }
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="section-sub">No machinery price classes available.</td></tr>';
      return;
    }
    tbody.innerHTML = rows
      .map((r) => {
        const matched = focus !== 'mixed' && isEqFocusMatch(r);
        return `
        <tr class="${matched ? 'focus-match-row' : ''}">
          <td>
            <strong>${escHtml(r.name)}</strong>${matched ? ' <span class="badge badge-primary" style="font-size:10px;padding:1px 6px;">Focus Match</span>' : ''}
            <span class="price-sub">${escHtml(r.models)}</span>
          </td>
          <td class="mono" style="white-space:nowrap;">
            <strong>${fmtCad(r.low)}</strong>
            <span class="price-sub">${escHtml(r.lowNote)}</span>
          </td>
          <td>${renderRangeBar(r.low, r.avg, r.high)}</td>
          <td class="mono" style="white-space:nowrap;">
            <strong>${fmtCad(r.high)}</strong>
            <span class="price-sub">${escHtml(r.highNote)}</span>
          </td>
          <td>
            <span class="badge ${toneBadgeClass(r.tone)}" style="margin-bottom:4px;">${escHtml(r.trend)}</span>
            <div>${escHtml(r.advice)}</div>
            ${r.sourceUrl ? `<div style="margin-top:4px;">${renderSourceLink(r.sourceUrl, r.sourceLabel || 'Live SK Listings')}</div>` : ''}
          </td>
        </tr>
      `;
      })
      .join('');
  }

  function renderDealershipPrices(ed) {
    const eq = (ed && ed.equipment) || {};
    const dealers = Array.isArray(eq.dealerships) ? eq.dealerships : [];
    const tbody = document.getElementById('dealership-prices-tbody');
    const regBadge = document.getElementById('dealer-region-badge');
    if (!tbody) return;

    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const q = dealerSearchQuery.trim().toLowerCase();
    const applyLocalScope = profile.localOnly && !q;

    let filtered = dealers.filter((d) => {
      const brandMatch = dealerBrandFilter === 'all' || d.brandGroup === dealerBrandFilter;
      if (!brandMatch) return false;
      if (applyLocalScope && !reg.dealerMatch.test(d.locations || '')) {
        return false;
      }
      if (!q) return true;
      const haystack = `${d.name} ${d.brands} ${d.locations} ${d.combinesNote} ${d.tractorsNote} ${d.otherNote}`.toLowerCase();
      return haystack.includes(q);
    });

    if (regBadge) {
      regBadge.textContent = applyLocalScope
        ? `${filtered.length} dealer${filtered.length === 1 ? '' : 's'} in ${reg.label}`
        : `All ${dealers.length} SK dealer networks`;
    }

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="section-sub">No Saskatchewan dealerships match this filter/search. Clear search, switch brand filter, or click Show All 9 SK Dealers.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (d) => `
        <tr>
          <td>
            <strong>${escHtml(d.name)}</strong>
            <div style="margin-top:3px;"><span class="badge badge-neutral">${escHtml(d.brands)}</span></div>
            <span class="price-sub">${escHtml(d.locations)}</span>
          </td>
          <td>
            <strong class="mono">${escHtml(d.combinesRange)}</strong>
            <span class="price-sub">${escHtml(d.combinesNote)}</span>
          </td>
          <td>
            <strong class="mono">${escHtml(d.tractorsRange)}</strong>
            <span class="price-sub">${escHtml(d.tractorsNote)}</span>
          </td>
          <td>${escHtml(d.otherNote)}</td>
          <td>
            <div class="dealer-links">
              ${renderSourceLink(d.websiteUrl, 'Dealer Site', true)}
              ${renderSourceLink(d.listingsUrl, 'SK Inventory', true)}
            </div>
          </td>
        </tr>
      `
      )
      .join('');
  }

  function updateEquipChecker(ed) {
    const targetEd = ed || getActiveEdition();
    const outEl = document.getElementById('checker-output');
    if (!outEl || !targetEd) return;

    if (checkerMode === 'rent') {
      const rr = targetEd.rentalRates || {};
      const zones = rr.zones || [];
      const zId = document.getElementById('checker-rent-zone')?.value || profile.zone;
      const z = zones.find((x) => x.zone === zId) || zones[0];
      if (!z) return;
      const asked = Math.max(0, parseFloat(document.getElementById('checker-rent-quote')?.value) || 0);
      const diff = asked - z.rentAvg;
      const pct = z.rentAvg > 0 ? (diff / z.rentAvg) * 100 : 0;
      const sign = diff >= 0 ? '+' : '-';

      let badgeCls = 'badge-success';
      let verdict = `BELOW ${z.zoneLabel.toUpperCase()} AVG (${fmtCad(z.rentAvg)}/ac)`;
      if (asked > z.rentHigh) {
        badgeCls = 'badge-error';
        verdict = `ABOVE SK HIGH FOR ZONE (${fmtCad(z.rentHigh)}/ac)`;
      } else if (asked > z.rentAvg) {
        badgeCls = 'badge-warning';
        verdict = `ABOVE ZONE BENCHMARK AVG (${fmtCad(z.rentAvg)}/ac)`;
      } else if (asked < z.rentLow) {
        badgeCls = 'badge-success';
        verdict = `BELOW TYPICAL ZONE LOW (${fmtCad(z.rentLow)}/ac)`;
      }

      const srcPill = renderSourceLink(z.sourceUrl || rr.extracreUrl, 'Verify ExtrAcre & FCC Rent', true);
      outEl.innerHTML = `
        <div class="calc-row"><span>Zone Cash Rent Range (Low / Avg / High)</span><strong class="mono">${fmtCad(z.rentLow)} / ${fmtCad(z.rentAvg)} / ${fmtCad(z.rentHigh)} / ac</strong></div>
        <div class="calc-row"><span>FCC 2.9% Land-Value Guide</span><strong class="mono">${fmtCad(z.fccModelRent)} / ac</strong></div>
        <div class="calc-row calc-total">
          <span>Your Ask vs. Zone Avg</span>
          <strong class="mono" style="color:${diff <= 0 ? 'var(--success)' : 'var(--warning)'};">${sign}${fmtCad(Math.abs(diff))}/ac (${diff >= 0 ? '+' : ''}${pct.toFixed(1)}%)</strong>
        </div>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
          <span class="badge ${badgeCls}">${escHtml(verdict)}</span>
          ${srcPill}
        </div>
      `;
      return;
    }

    const eq = targetEd.equipment || {};
    const rows = eq.rows || [];
    const clsId = document.getElementById('checker-equip-class')?.value;
    const item = rows.find((r) => r.id === clsId) || rows[0];
    if (!item) return;

    const quote = Math.max(0, parseFloat(document.getElementById('checker-equip-quote')?.value) || 0);
    const diff = quote - item.avg;
    const pct = item.avg > 0 ? (diff / item.avg) * 100 : 0;
    const sign = diff >= 0 ? '+' : '-';

    let badgeCls = 'badge-success';
    let verdict = `BELOW SK AVG (${fmtCad(item.avg)}) — Competitive Deal`;
    if (quote > item.high) {
      badgeCls = 'badge-error';
      verdict = `ABOVE SK HIGH (${fmtCad(item.high)})`;
    } else if (quote > item.avg) {
      badgeCls = 'badge-warning';
      verdict = `ABOVE SK AVG (${fmtCad(item.avg)}) — Upper-Tier / Low Hours`;
    } else if (quote < item.low) {
      badgeCls = 'badge-success';
      verdict = `BELOW SK LISTED LOW (${fmtCad(item.low)}) — Inspect Hours/Wear`;
    }

    const srcPill = renderSourceLink(item.sourceUrl || eq.agdealerUrl, `Browse ${item.name} in SK`, true);
    outEl.innerHTML = `
      <div class="calc-row"><span>SK Listed Spread (Low / Avg / High)</span><strong class="mono">${fmtCad(item.low)} / ${fmtCad(item.avg)} / ${fmtCad(item.high)}</strong></div>
      <div class="calc-row calc-total">
        <span>Your Quote vs. SK Province Avg</span>
        <strong class="mono" style="color:${diff <= 0 ? 'var(--success)' : 'var(--warning)'};">${sign}${fmtCad(Math.abs(diff))} (${diff >= 0 ? '+' : ''}${pct.toFixed(1)}%)</strong>
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
        <span class="badge ${badgeCls}">${escHtml(verdict)}</span>
        ${srcPill}
      </div>
    `;
  }

  function initEquipChecker(ed) {
    const eq = (ed && ed.equipment) || {};
    const rows = eq.rows || [];
    const clsEl = document.getElementById('checker-equip-class');
    const quoteEl = document.getElementById('checker-equip-quote');
    const rentZoneEl = document.getElementById('checker-rent-zone');
    const rentQuoteEl = document.getElementById('checker-rent-quote');
    if (clsEl && rows.length && clsEl.dataset.editionId !== ed.meta.id) {
      const prev = clsEl.value;
      clsEl.innerHTML = rows.map((r) => `<option value="${escHtml(r.id)}">${escHtml(r.name)}</option>`).join('');
      clsEl.dataset.editionId = ed.meta.id;
      clsEl.value = rows.some((r) => r.id === prev) ? prev : (rows.some((r) => r.id === 'combines') ? 'combines' : rows[0].id);
      if (quoteEl && !quoteEl.value) {
        const sel = rows.find((r) => r.id === clsEl.value);
        if (sel) quoteEl.value = Math.round(sel.avg * 0.85);
      }
    }
    if (rentZoneEl && rentZoneEl.dataset.editionId !== ed.meta.id) {
      rentZoneEl.dataset.editionId = ed.meta.id;
      rentZoneEl.value = profile.zone || 'dark_brown';
      const zones = (ed.rentalRates && ed.rentalRates.zones) || [];
      const zb = zones.find((z) => z.zone === rentZoneEl.value);
      if (zb && rentQuoteEl) rentQuoteEl.value = zb.rentAvg;
    }
    updateEquipChecker(ed);
  }

  function renderEquipmentSection(ed) {
    const eq = (ed && ed.equipment) || {};
    const pulseEl = document.getElementById('equip-pulse-grid');
    const noteEl = document.getElementById('equipment-note');
    const auctionsEl = document.getElementById('equipment-auctions-list');

    if (pulseEl) {
      pulseEl.innerHTML = (eq.pulseCards || [])
        .map((c) => {
          const srcHtml = renderSourceLink(c.sourceUrl, c.sourceLabel, true);
          return `
            <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <h3>${escHtml(c.title)}</h3>
                  <span class="badge ${toneBadgeClass(c.tone)}">${escHtml(c.badge)}</span>
                </div>
                <p class="dispatch-body" style="margin-bottom:8px;">${escHtml(c.body)}</p>
                <p style="font-size:13px;font-weight:600;margin:0;">${escHtml(c.advice)}</p>
              </div>
              ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
            </article>
          `;
        })
        .join('');
    }
    if (noteEl) {
      noteEl.textContent = eq.note || '';
      const links = [
        renderSourceLink(eq.agdealerUrl, 'AgDealer SK Inventory', true),
        renderSourceLink(eq.fccUrl, 'FCC Reports', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(noteEl.parentElement, 'equipment-note-links', links, 'margin-top:6px;');
    }
    if (auctionsEl) {
      auctionsEl.innerHTML = (eq.auctions || [])
        .map((a) => {
          if (a && typeof a === 'object') {
            return `<li>${escHtml(a.text)} ${renderSourceLink(a.sourceUrl, a.sourceLabel || 'Auction')}</li>`;
          }
          return `<li>${escHtml(a)}</li>`;
        })
        .join('');
    }

    renderRentalZones(ed);
    renderEquipmentRentals(ed);
    renderEquipmentPrices(ed);
    renderDealershipPrices(ed);
    initEquipChecker(ed);
  }

  function renderMainWebsites(ed) {
    if (!els.mainWebsitesGrid) return;
    const cats = (ed && ed.mainWebsites) || [];
    els.mainWebsitesGrid.innerHTML = cats
      .map(
        (cat) => `
        <article class="website-cat-card">
          <div class="call-top">
            <h3>${escHtml(cat.category)}</h3>
            <span class="badge ${toneBadgeClass(cat.tone || 'neutral')}">${escHtml(cat.badge || 'Links')}</span>
          </div>
          <div class="website-link-list">
            ${(cat.links || [])
              .map((lnk) => {
                if (!isSafeUrl(lnk.url)) return '';
                return `
                  <a class="website-link-row" href="${escHtml(lnk.url)}" target="_blank" rel="noopener noreferrer">
                    <span class="website-link-title">
                      <span>${escHtml(lnk.name)}</span>
                      <span aria-hidden="true">&#8599;</span>
                    </span>
                    <span class="website-link-desc">${escHtml(lnk.desc)}</span>
                  </a>
                `;
              })
              .join('')}
          </div>
        </article>
      `
      )
      .join('');
  }

  function syncCalculatorDefaults(ed, forceReset = false) {
    const core = getCoreMetrics(ed);
    const primeVal = core.prime.rate;
    const locVal = core.prime.locRate;
    const spreadVal = core.prime.locSpread;

    const carrySubEl = document.getElementById('carry-calc-sub');
    if (carrySubEl) {
      carrySubEl.textContent = `Test whether deferred delivery beats selling spot against current ~${primeVal.toFixed(2)}% prime interest (BoC ${core.bocPolicy.rate.toFixed(2)}%).`;
    }
    if (els.carryRate && (forceReset || els.carryRate.dataset.userEdited !== 'true')) {
      els.carryRate.value = primeVal.toFixed(2);
    }

    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const quad = ed?.crops?.pdqRegional?.quadrants?.[reg.pdqQuadrant || 'nw'] || null;
    const firstPreset = (ed?.crops?.carryPresets || [])[0] || {};
    const defaultSpot = quad?.canolaCurve?.spot ?? firstPreset.spot ?? core.canola.skSpotMidBu;
    const defaultDef = quad?.canolaCurve?.may ?? firstPreset.deferred ?? Number((defaultSpot + 0.50).toFixed(2));
    const defaultMonths = firstPreset.months ?? 5;

    if (els.carrySpot && (forceReset || els.carrySpot.dataset.userEdited !== 'true')) {
      els.carrySpot.value = Number(defaultSpot).toFixed(2);
    }
    if (els.carryDef && (forceReset || els.carryDef.dataset.userEdited !== 'true')) {
      els.carryDef.value = Number(defaultDef).toFixed(2);
    }
    if (els.carryMonths && (forceReset || els.carryMonths.dataset.userEdited !== 'true')) {
      els.carryMonths.value = String(defaultMonths);
    }

    const prepLabelEl = document.getElementById('prep-rate-label');
    if (prepLabelEl) {
      prepLabelEl.textContent = `Financing Rate (%) — Prime ~${primeVal.toFixed(2)}%`;
    }
    const prepPresetEl = document.getElementById('prep-loc-preset');
    if (prepPresetEl) {
      prepPresetEl.dataset.rate = locVal.toFixed(2);
      prepPresetEl.textContent = `LOC (Prime+${spreadVal.toFixed(2)}% = ${locVal.toFixed(2)}%)`;
    }
    if (els.prepRate && (forceReset || els.prepRate.dataset.userEdited !== 'true')) {
      els.prepRate.value = locVal.toFixed(2);
    }

    updateCarryCalc();
    updatePrepayCalc();
  }

  function renderCropsTable(ed) {
    if (!els.cropsTbody) return;
    const crops = (ed && ed.crops) || {};
    const rows = Array.isArray(crops.rows) ? crops.rows : [];
    const focus = profile.focus || 'mixed';
    const isCattleCrop = (r) => /barley|feed|oats/i.test(r.crop || '');
    const ordered =
      focus === 'cattle'
        ? [...rows.filter(isCattleCrop), ...rows.filter((r) => !isCattleCrop(r))]
        : rows;

    els.cropsTbody.innerHTML = ordered
      .map((r) => {
        const matched = focus === 'cattle' && isCattleCrop(r);
        return `
        <tr class="${matched ? 'focus-match-row' : ''}">
          <td><strong>${escHtml(r.crop)}</strong>${matched ? ' <span class="badge badge-warning" style="font-size:10px;padding:1px 6px;">Feed Match</span>' : ''}</td>
          <td class="mono">
            <div>${escHtml(r.bid)}</div>
            ${renderCredibilityMeta(r)}
          </td>
          <td>
            <div>${escHtml(r.basisNote)}</div>
            ${r.officialRef ? `<div class="official-ref-line"><strong>Official ref:</strong> ${escHtml(r.officialRef)}</div>` : ''}
          </td>
          <td>
            <span class="badge ${toneBadgeClass(r.tone)}" style="margin-bottom:4px;">${escHtml(r.signal)}</span>
            <div>${escHtml(r.advice)}</div>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  function renderDeadlinesAndGrants(ed) {
    const core = getCoreMetrics(ed);
    const focus = profile.focus || 'mixed';
    const baseIso = core.issueDate || ed?.meta?.id || '2026-12-10';
    const refBase = new Date(`${baseIso}T00:00:00`);
    const now = new Date();
    const refDate = now > refBase ? now : refBase;

    const isDeadlineFocusMatch = (d) => {
      const txt = `${d.program || ''} ${d.action || ''}`;
      if (focus === 'cattle') return /LPI|Cattle|Livestock|Forage|FRWIP|RALP|Animal/i.test(txt);
      if (focus === 'grain') return /SCIC Crop|Crops|BrettYoung|Bayer|BASF|Corteva|SWEAP|4R|Seed/i.test(txt);
      return false;
    };

    if (els.deadlinesTbody) {
      els.deadlinesTbody.innerHTML = (ed.deadlines || [])
        .map((d) => {
          const target = new Date(`${d.date}T00:00:00`);
          const diff = Math.ceil((target - refDate) / (1000 * 60 * 60 * 24));
          const badgeCls = diff <= 30 ? 'badge-error' : diff <= 90 ? 'badge-warning' : 'badge-neutral';
          const diffLabel = diff < 0 ? 'Passed' : `${diff} days`;
          const matched = focus !== 'mixed' && isDeadlineFocusMatch(d);
          return `
          <tr class="${matched ? 'focus-match-row' : ''}">
            <td class="mono" style="white-space:nowrap;">${escHtml(d.label)}</td>
            <td style="white-space:nowrap;"><span class="badge ${badgeCls}">${diffLabel}</span></td>
            <td>
              <strong>${escHtml(d.program)}</strong>${matched ? ' <span class="badge badge-primary" style="font-size:10px;padding:1px 6px;">Focus Match</span>' : ''}
              ${d.sourceUrl ? `<div style="margin-top:3px;">${renderSourceLink(d.sourceUrl, d.sourceLabel || 'Program Portal')}</div>` : ''}
            </td>
            <td>${escHtml(d.action)}</td>
          </tr>
        `;
        })
        .join('');
    }

    const isGrantFocusMatch = (g) => {
      const txt = `${g.program || ''} ${g.benefit || ''} ${g.rules || ''}`;
      if (focus === 'cattle') return /FRWIP|RALP|Animal|Livestock|Water|LPI/i.test(txt);
      if (focus === 'grain') return /SWEAP|OFCAF|4R|AgriInvest|APP|SCIC/i.test(txt);
      return false;
    };

    if (els.grantsTbody) {
      els.grantsTbody.innerHTML = (ed.grants || [])
        .map((g) => {
          const matched = focus !== 'mixed' && isGrantFocusMatch(g);
          return `
          <tr class="${matched ? 'focus-match-row' : ''}">
            <td>
              <strong>${escHtml(g.program)}</strong>${matched ? ' <span class="badge badge-primary" style="font-size:10px;padding:1px 6px;">Focus Match</span>' : ''}
              ${g.sourceUrl ? `<div style="margin-top:4px;">${renderSourceLink(g.sourceUrl, g.sourceLabel || 'Apply / Rules')}</div>` : ''}
            </td>
            <td><span class="badge ${toneBadgeClass(g.tone)}">${escHtml(g.status)}</span></td>
            <td>${escHtml(g.benefit)}</td>
            <td>${escHtml(g.rules)}</td>
          </tr>
        `;
        })
        .join('');
    }
  }

  function renderStructuredIssue(ed) {
    els.topFiveWrap.classList.remove('hidden');
    els.structuredBody.classList.remove('hidden');

    // Reset calculator manual-edit guards when switching editions
    ['carry-spot', 'carry-def', 'carry-months', 'carry-rate', 'prep-rate'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) delete el.dataset.userEdited;
    });

    renderInputBaselines(ed);
    initProfitSimulator(ed, false);
    renderEquipmentSection(ed);

    // Top 5
    els.topFiveGrid.innerHTML = (ed.topFive || [])
      .map((d) => {
        const srcHtml = renderSourceLink(d.sourceUrl, d.sourceLabel, true);
        return `
          <article class="dispatch-item">
            <div class="dispatch-top">
              <span class="dispatch-num">${escHtml(d.num)}</span>
              <span class="dispatch-tag">${escHtml(d.tag)}</span>
            </div>
            <h3 class="dispatch-title">${escHtml(d.title)}</h3>
            <p class="dispatch-body">${escHtml(d.summary)}</p>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');

    // Checklist
    renderChecklist(ed);

    // Crops
    const crops = ed.crops || {};
    els.statcanNote.textContent = crops.statcanNote || '';
    if (els.statcanNote) {
      const cropHeaderLinks = [
        renderSourceLink(crops.iceUrl || 'https://www.ice.com/products/251/Canola-Futures/data', 'ICE Canola Futures', true),
        renderSourceLink('https://www.pdqinfo.ca/', 'PDQinfo Cash Index', true),
        renderSourceLink(crops.aafcUrl || 'https://agriculture.canada.ca/en/sector/crops/reports-statistics/canada-outlook-principal-field-crops-2026-11-19', 'AAFC Field Crop Outlook', true),
        renderSourceLink(crops.statcanUrl, 'StatCan Table 32-10-0077', true),
        renderSourceLink('https://www.rayglen.com/rayglen-market-comments-december-9-2026/', 'Rayglen Pulses', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(els.statcanNote.parentElement, 'statcan-note-links', cropHeaderLinks, 'margin-top:6px;');
    }

    renderCropsTable(ed);
    els.grainPlaybook.innerHTML = (crops.playbook || []).map((p) => `<li>${escHtml(p)}</li>`).join('');

    els.carryPresets.innerHTML = '';
    (crops.carryPresets || []).forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill';
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        els.carrySpot.value = Number(p.spot).toFixed(2);
        els.carryDef.value = Number(p.deferred).toFixed(2);
        els.carryMonths.value = p.months;
        els.carrySpot.dataset.userEdited = 'true';
        els.carryDef.dataset.userEdited = 'true';
        els.carryMonths.dataset.userEdited = 'true';
        updateCarryCalc();
      });
      els.carryPresets.appendChild(btn);
    });

    // Livestock
    const liv = ed.livestock || {};
    els.livestockSummaryDate.textContent = liv.summaryDate || '';
    if (els.livestockSummaryDate) {
      const livLinks = [
        renderSourceLink(liv.slsUrl, 'SLS Market Report', true),
        renderSourceLink(liv.canfaxUrl, 'Canfax Weekly Report', true),
        renderSourceLink('https://www.hls.ca/Yorkton/Yorkton.html', 'Heartland Yorkton', true),
        renderSourceLink('https://www.hls.ca/SwiftCurrent/SwiftCurrent.html', 'Heartland Swift Current', true),
        renderSourceLink(liv.lpiUrl || 'https://www.scic.ca/livestock-price-insurance', 'SCIC LPI Connect', true)
      ]
        .filter(Boolean)
        .join('');
      upsertLinkRow(els.livestockSummaryDate.parentElement, 'livestock-source-links', livLinks, 'margin-top:6px;');
    }
    els.slsWeightsTbody.innerHTML = (liv.slsWeights || [])
      .map(
        (w) => `
        <tr>
          <td><strong>${escHtml(w.weight)}</strong></td>
          <td class="mono num-col">${escHtml(w.steers)}</td>
          <td class="mono num-col">${escHtml(w.heifers)}</td>
        </tr>
      `
      )
      .join('');
    els.livestockBenchmarks.innerHTML = (liv.benchmarks || [])
      .map((b) => {
        const parts = String(b.value || '')
          .split(/\s*·\s*/)
          .map((p) => p.trim())
          .filter(Boolean);
        const valHtml = parts.length
          ? parts.map((p) => `<div class="livestock-bench-line">${escHtml(p)}</div>`).join('')
          : `<div class="livestock-bench-line">${escHtml(b.value)}</div>`;
        return `
        <article class="livestock-bench-card">
          <div class="livestock-bench-title">${escHtml(b.label)}</div>
          <div class="livestock-bench-vals mono">${valHtml}</div>
          ${renderCredibilityMeta(b)}
        </article>
      `;
      })
      .join('');
    renderLivestockSales(ed);
    if (liv.lpi) {
      els.lpiWinterNote.textContent = liv.lpi.winterNote || '';
      els.lpiClaimWindow.textContent = liv.lpi.claimWindow || '';
      els.lpiPurchaseWindow.textContent = liv.lpi.purchaseWindow || '';
      els.lpiCalfWindow.textContent = liv.lpi.calfWindow || '';
      const lpiBox = document.querySelector('.lpi-box');
      if (lpiBox) {
        const lpiUrl = liv.lpiUrl || 'https://www.scic.ca/livestock-price-insurance';
        upsertLinkRow(
          lpiBox,
          'lpi-portal-link-row',
          `<a class="btn btn-primary" href="${escHtml(lpiUrl)}" target="_blank" rel="noopener noreferrer">Open SCIC LPI Connect Portal &#8599;</a>`,
          'margin-top:6px;'
        );
      }
    }

    // Inputs
    const inp = ed.inputs || {};
    els.inputsPulseGrid.innerHTML = (inp.pulseCards || [])
      .map((c) => {
        const srcHtml = renderSourceLink(c.sourceUrl, c.sourceLabel, true);
        return `
          <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <h3>${escHtml(c.title)}</h3>
                <span class="badge ${toneBadgeClass(c.tone)}">${escHtml(c.badge)}</span>
              </div>
              <p class="dispatch-body" style="margin-bottom:8px;">${escHtml(c.body)}</p>
              <p style="font-size:13px;font-weight:600;margin:0;">${escHtml(c.advice)}</p>
            </div>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
    els.promosTbody.innerHTML = (inp.promos || [])
      .map(
        (p) => `
        <tr>
          <td>
            <strong>${escHtml(p.program)}</strong>
            ${p.sourceUrl ? `<div style="margin-top:4px;">${renderSourceLink(p.sourceUrl, p.sourceLabel || 'Official Program')}</div>` : ''}
          </td>
          <td class="mono">${escHtml(p.window)}</td>
          <td>${escHtml(p.offer)}</td>
          <td>${escHtml(p.tip)}</td>
        </tr>
      `
      )
      .join('');

    // Policy Alerts
    els.policyAlertsList.innerHTML = (ed.policyAlerts || [])
      .map(
        (a) => `
        <div class="callout-box">
          <strong>${escHtml(a.title)}</strong>
          <span>${escHtml(a.body)}</span>
          ${a.sourceUrl ? `<div style="margin-top:6px;">${renderSourceLink(a.sourceUrl, a.sourceLabel || 'Official Notice', true)}</div>` : ''}
        </div>
      `
      )
      .join('');

    // Global News
    els.globalNewsGrid.innerHTML = (ed.globalNews || [])
      .map((n) => {
        const srcHtml = renderSourceLink(n.sourceUrl, n.sourceLabel, true);
        return `
          <article class="panel" style="display:flex;flex-direction:column;gap:8px;">
            <div>
              <h3 style="margin-bottom:6px;">${escHtml(n.title)}</h3>
              <p class="dispatch-body">${escHtml(n.body)}</p>
            </div>
            ${srcHtml ? `<div class="card-foot-link">${srcHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');

    // Sync single-source calculators, profile filters, events & links
    syncCalculatorDefaults(ed, true);
    renderEvents(ed);
    renderMainWebsites(ed);
    applyProfile(ed, { syncChecklist: false, syncSimulator: false });
  }

  function renderActiveEdition() {
    const ed = getActiveEdition();
    if (!ed) return;

    const issueText = ed.meta.issueNumber
      ? `Issue #${ed.meta.issueNumber} · ${ed.meta.weekLabel}`
      : ed.meta.weekLabel;
    els.heroIssue.textContent = issueText;
    els.heroSeason.textContent = ed.meta.seasonLabel || 'Saskatchewan Mixed Farm';
    els.heroHeadline.textContent = ed.meta.headline || 'Saskatchewan Weekly Farm Briefing';
    els.heroDeck.textContent = ed.meta.deck || '';

    renderMacroWire(ed);
    renderStructuredIssue(ed);
  }

  // Event Wiring
  function bindEvents() {
    els.issueSelect.addEventListener('change', () => {
      activeEditionId = els.issueSelect.value;
      renderActiveEdition();
    });

    // Equipment Category Filters
    document.querySelectorAll('#equipment-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        equipFilter = btn.dataset.eqfilter || 'all';
        document.querySelectorAll('#equipment-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderEquipmentPrices(getActiveEdition());
      });
    });

    // Dealership Brand Filters & Search
    document.querySelectorAll('#dealer-brand-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        dealerBrandFilter = btn.dataset.brand || 'all';
        document.querySelectorAll('#dealer-brand-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderDealershipPrices(getActiveEdition());
      });
    });
    const dealerSearchEl = document.getElementById('dealer-search-input');
    if (dealerSearchEl) {
      dealerSearchEl.addEventListener('input', () => {
        dealerSearchQuery = dealerSearchEl.value || '';
        renderDealershipPrices(getActiveEdition());
      });
    }

    // Equipment & Land Rent Deal Checker
    const tabEquip = document.getElementById('checker-tab-equip');
    const tabRent = document.getElementById('checker-tab-rent');
    const equipInputs = document.getElementById('checker-equip-inputs');
    const rentInputs = document.getElementById('checker-rent-inputs');
    const setCheckerMode = (mode) => {
      checkerMode = mode;
      if (tabEquip) tabEquip.setAttribute('aria-pressed', mode === 'equip' ? 'true' : 'false');
      if (tabRent) tabRent.setAttribute('aria-pressed', mode === 'rent' ? 'true' : 'false');
      if (equipInputs) equipInputs.classList.toggle('hidden', mode !== 'equip');
      if (rentInputs) rentInputs.classList.toggle('hidden', mode !== 'rent');
      updateEquipChecker(getActiveEdition());
    };
    if (tabEquip && tabRent) {
      tabEquip.addEventListener('click', () => setCheckerMode('equip'));
      tabRent.addEventListener('click', () => setCheckerMode('rent'));
    }
    const checkerEquipCls = document.getElementById('checker-equip-class');
    const checkerEquipQuote = document.getElementById('checker-equip-quote');
    if (checkerEquipCls) {
      checkerEquipCls.addEventListener('change', () => {
        const ed = getActiveEdition();
        const item = (ed?.equipment?.rows || []).find((r) => r.id === checkerEquipCls.value);
        if (item && checkerEquipQuote) checkerEquipQuote.value = Math.round(item.avg * 0.85);
        updateEquipChecker(ed);
      });
    }
    if (checkerEquipQuote) {
      ['input', 'change'].forEach((evt) => {
        checkerEquipQuote.addEventListener(evt, () => updateEquipChecker(getActiveEdition()));
      });
    }
    const checkerRentZone = document.getElementById('checker-rent-zone');
    const checkerRentQuote = document.getElementById('checker-rent-quote');
    if (checkerRentZone) {
      checkerRentZone.addEventListener('change', () => {
        const ed = getActiveEdition();
        const zb = (ed?.rentalRates?.zones || []).find((z) => z.zone === checkerRentZone.value);
        if (zb && checkerRentQuote) checkerRentQuote.value = zb.rentAvg;
        updateEquipChecker(ed);
      });
    }
    if (checkerRentQuote) {
      ['input', 'change'].forEach((evt) => {
        checkerRentQuote.addEventListener(evt, () => updateEquipChecker(getActiveEdition()));
      });
    }

    // Print / Save Brief Buttons
    document.querySelectorAll('[data-print-brief]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (els.mobileDrawer && els.mobileDrawer.classList.contains('open')) {
          els.mobileDrawer.classList.remove('open');
          if (els.mobileMenuBtn) els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
        }
        window.print();
      });
    });

    // Compact Sticky Top Filter Bar (Soil Zone + Operation)
    const stickyZoneEl = document.getElementById('sticky-zone-select');
    if (stickyZoneEl) {
      stickyZoneEl.addEventListener('change', () => {
        const z = stickyZoneEl.value;
        const mappedRegion = z === 'brown' ? 'sw' : z === 'black' ? 'ne_east' : 'central';
        profile.region = mappedRegion;
        profile.zone = (SK_REGIONS[mappedRegion] || SK_REGIONS.central).zone;
        profile.pinLatLng = null;
        activeWeatherHub = null;
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
      });
    }
    const stickyFocusEl = document.getElementById('sticky-focus-select');
    if (stickyFocusEl) {
      stickyFocusEl.addEventListener('change', () => {
        profile.focus = ['mixed', 'grain', 'cattle'].includes(stickyFocusEl.value) ? stickyFocusEl.value : 'mixed';
        applyProfile(getActiveEdition(), { syncChecklist: true, syncSimulator: false });
      });
    }

    // AccuWeather-style SK City Hub Selector
    document.querySelectorAll('#aw-city-tabs .aw-city-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.awRegion;
        if (!key || !AW_SK_HUBS[key]) return;
        activeWeatherHub = key;
        renderWeather(getActiveEdition());
      });
    });

    els.mobileMenuBtn.addEventListener('click', () => {
      const open = els.mobileDrawer.classList.toggle('open');
      els.mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Global Multi-Page Tab & Internal Link Router
    document.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (href.length < 2) return;
      const rawTarget = href.slice(1);
      const resolvedPage = resolvePageId(rawTarget);
      if (!PAGES.some((p) => p.id === resolvedPage)) return;
      e.preventDefault();
      setActivePage(resolvedPage, { updateHash: true, scrollTop: true });
      if (SUB_ANCHOR_TO_PAGE[rawTarget]) {
        setTimeout(() => {
          const subEl = document.getElementById(rawTarget);
          if (subEl) subEl.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 20);
      }
      if (els.mobileDrawer.classList.contains('open')) {
        els.mobileDrawer.classList.remove('open');
        els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    window.addEventListener('hashchange', () => {
      const rawHash = window.location.hash.replace(/^#/, '');
      setActivePage(resolvePageId(rawHash), { updateHash: false, scrollTop: true });
    });

    window.addEventListener('popstate', () => {
      const rawHash = window.location.hash.replace(/^#/, '');
      setActivePage(resolvePageId(rawHash), { updateHash: false, scrollTop: true });
    });

    // Farm Location Map Toggle on Sub-Pages
    const mapToggleBtn = document.getElementById('farm-map-toggle-btn');
    if (mapToggleBtn) {
      mapToggleBtn.addEventListener('click', () => {
        farmMapExpanded = !farmMapExpanded;
        updateFarmSelectorShell();
        if (farmMapExpanded) refreshMapSize();
      });
    }

    // Profile Farm Location, Operation Focus & Local/All Scope
    const selectRegion = (regionId) => {
      const reg = SK_REGIONS[regionId];
      if (!reg) return;
      profile.region = reg.id;
      profile.zone = reg.zone;
      profile.pinLatLng = null;
      activeWeatherHub = null;
      applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
    };

    document.querySelectorAll('#profile-focus-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.focus = btn.dataset.focus || 'mixed';
        applyProfile(getActiveEdition(), { syncChecklist: true, syncSimulator: false });
      });
    });

    document.querySelectorAll('#profile-region-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => selectRegion(btn.dataset.region));
    });

    document.querySelectorAll('#profile-scope-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.localOnly = btn.dataset.scope !== 'all';
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: false });
      });
    });

    document.querySelectorAll('[data-toggle-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profile.localOnly = !profile.localOnly;
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: false });
      });
    });

    // 2027 Profit & Fertilizer Barter Simulator
    const simZoneEl = document.getElementById('sim-zone');
    const simCropEl = document.getElementById('sim-crop');
    const simResetBtn = document.getElementById('sim-reset-btn');
    if (simZoneEl && simCropEl) {
      simZoneEl.addEventListener('change', () => {
        loadSimBaseline(getActiveEdition(), simZoneEl.value, simCropEl.value);
      });
      simCropEl.addEventListener('change', () => {
        loadSimBaseline(getActiveEdition(), simZoneEl.value, simCropEl.value);
      });
    }
    if (simResetBtn && simZoneEl && simCropEl) {
      simResetBtn.addEventListener('click', () => {
        loadSimBaseline(getActiveEdition(), simZoneEl.value, simCropEl.value);
      });
    }
    ['sim-acres', 'sim-yield', 'sim-price', 'sim-seed', 'sim-fert', 'sim-chem', 'sim-other', 'sim-fixed'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        ['input', 'change'].forEach((evt) => {
          el.addEventListener(evt, () => updateProfitSim(getActiveEdition()));
        });
      }
    });

    // Checklist Filters & Hide Done Toggle
    document.querySelectorAll('#checklist-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        checklistFilter = btn.dataset.filter;
        document.querySelectorAll('#checklist-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderChecklist(getActiveEdition());
      });
    });

    const hideDoneBtn = document.getElementById('toggle-hide-done-btn');
    if (hideDoneBtn) {
      hideDoneBtn.addEventListener('click', () => {
        hideDoneTasks = !hideDoneTasks;
        hideDoneBtn.setAttribute('aria-pressed', hideDoneTasks ? 'true' : 'false');
        renderChecklist(getActiveEdition());
      });
    }

    document.getElementById('reset-checklist-btn').addEventListener('click', () => {
      const ed = getActiveEdition();
      safeWriteStorage(CHECKS_PREFIX + ed.meta.id, {});
      renderChecklist(ed);
      renderZoneSummary(ed);
    });

    document.getElementById('custom-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('custom-task-input');
      const title = input.value.trim();
      if (!title) return;
      const day = document.getElementById('custom-task-day').value;
      const category = document.getElementById('custom-task-cat').value;
      const ed = getActiveEdition();
      const customTasks = readStorageWithLegacy(CUSTOM_TASKS_PREFIX + ed.meta.id, LEGACY_CUSTOM_TASKS_PREFIX + ed.meta.id, []);
      customTasks.push({ id: `custom_${Date.now()}`, day, category, title, detail: 'Custom farm task' });
      safeWriteStorage(CUSTOM_TASKS_PREFIX + ed.meta.id, customTasks);
      input.value = '';
      renderChecklist(ed);
      renderZoneSummary(ed);
    });

    // Calculators (live input + change)
    ['carry-spot', 'carry-def', 'carry-months', 'carry-rate', 'carry-storage'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        ['input', 'change'].forEach((evt) => {
          el.addEventListener(evt, () => {
            el.dataset.userEdited = 'true';
            updateCarryCalc();
          });
        });
      }
    });
    ['prep-disc', 'prep-months', 'prep-rate'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        ['input', 'change'].forEach((evt) => {
          el.addEventListener(evt, () => {
            el.dataset.userEdited = 'true';
            updatePrepayCalc();
          });
        });
      }
    });
    document.querySelectorAll('.prep-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.prepRate.value = btn.dataset.rate;
        els.prepRate.dataset.userEdited = 'true';
        updatePrepayCalc();
      });
    });

    // Event Filters
    document.querySelectorAll('#event-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        eventFilter = btn.dataset.evfilter;
        document.querySelectorAll('#event-filters .pill').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderEvents(getActiveEdition());
      });
    });
  }

  async function hydrateLiveBoCRates(ed) {
    if (!ed || !Array.isArray(ed.macroTicker)) return;
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') return;
    if (typeof fetch !== 'function' || typeof AbortController !== 'function') return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let changed = false;
    try {
      const fxResp = await fetch('https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1', {
        signal: controller.signal
      });
      if (fxResp.ok) {
        const fxJson = await fxResp.json();
        const obsList = Array.isArray(fxJson.observations) ? fxJson.observations : [];
        const obs = obsList.reduce((best, cur) => (!best || (cur.d && cur.d > best.d) ? cur : best), null);
        const rawVal = obs && obs.FXUSDCAD && Number(obs.FXUSDCAD.v);
        const obsDate = obs && obs.d;
        if (obsDate && Number.isFinite(rawVal) && rawVal > 0.5 && rawVal < 2.5) {
          const cadUsd = Number((1 / rawVal).toFixed(4));
          const usdCad = Number(rawVal.toFixed(4));
          ed.cad_usd = {
            ...(ed.cad_usd || {}),
            usdPerCad: cadUsd,
            cadPerUsd: usdCad,
            asOf: obsDate,
            liveNote: 'Live Bank of Canada Valet API · supports export cash bids'
          };
          changed = true;
        }
      }

      const polResp = await fetch('https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1', {
        signal: controller.signal
      });
      if (polResp.ok) {
        const polJson = await polResp.json();
        const polList = Array.isArray(polJson.observations) ? polJson.observations : [];
        const pObs = polList.reduce((best, cur) => (!best || (cur.d && cur.d > best.d) ? cur : best), null);
        const polRate = pObs && pObs.V39079 && Number(pObs.V39079.v);
        const pDate = pObs && pObs.d;
        // Dec 9 press release set 2.75%; V39079 effective series lags until > 2026-12-09
        if (pDate && pDate > '2026-12-09' && Number.isFinite(polRate)) {
          const estPrime = Number((polRate + 2.20).toFixed(2));
          const spread = Number(ed.prime_rate?.locSpread ?? 0.50);
          ed.boc_policy_rate = {
            ...(ed.boc_policy_rate || {}),
            rate: polRate,
            asOf: pDate,
            liveNote: `Live BoC Valet (${pDate}) · overnight target / est. prime`
          };
          ed.prime_rate = {
            ...(ed.prime_rate || {}),
            rate: estPrime,
            locSpread: spread,
            locRate: Number((estPrime + spread).toFixed(2)),
            asOf: pDate
          };
          changed = true;
        }
      }
    } catch (err) {
      // Fail silently if offline, CORS-blocked, or timed out
    } finally {
      clearTimeout(timer);
    }

    if (changed && getActiveEdition()?.meta?.id === ed.meta?.id) {
      renderMacroWire(ed);
      renderWeeklyCalls(ed);
      syncCalculatorDefaults(ed, false);
    }
  }

  function mergeWeeklyIssue(baseEd, weeklyData) {
    if (!weeklyData || typeof weeklyData !== 'object') return baseEd;
    return {
      ...baseEd,
      ...weeklyData,
      meta: { ...(baseEd.meta || {}), ...(weeklyData.meta || {}) },
      weather: { ...(baseEd.weather || {}), ...(weeklyData.weather || {}) },
      crops: { ...(baseEd.crops || {}), ...(weeklyData.crops || {}) },
      livestock: { ...(baseEd.livestock || {}), ...(weeklyData.livestock || {}) },
      inputBaselines: { ...(baseEd.inputBaselines || {}), ...(weeklyData.inputBaselines || {}) },
      cropBudgets: { ...(baseEd.cropBudgets || {}), ...(weeklyData.cropBudgets || {}) },
      rentalRates: { ...(baseEd.rentalRates || {}), ...(weeklyData.rentalRates || {}) }
    };
  }

  async function init() {
    resolveElements();
    const savedProfile = readStorageWithLegacy(PROFILE_KEY, LEGACY_PROFILE_KEY, null);
    if (savedProfile && typeof savedProfile === 'object') {
      if (['mixed', 'grain', 'cattle'].includes(savedProfile.focus)) profile.focus = savedProfile.focus;
      if (savedProfile.region && SK_REGIONS[savedProfile.region]) {
        profile.region = savedProfile.region;
      } else if (savedProfile.zone === 'brown') {
        profile.region = 'sw';
      } else if (savedProfile.zone === 'black') {
        profile.region = 'ne_east';
      } else {
        profile.region = 'central';
      }
      profile.zone = (SK_REGIONS[profile.region] || SK_REGIONS.central).zone;
      if (typeof savedProfile.localOnly === 'boolean') {
        profile.localOnly = savedProfile.localOnly;
      }
      if (
        Array.isArray(savedProfile.pinLatLng) &&
        savedProfile.pinLatLng.length === 2 &&
        Number.isFinite(Number(savedProfile.pinLatLng[0])) &&
        Number.isFinite(Number(savedProfile.pinLatLng[1]))
      ) {
        profile.pinLatLng = [Number(savedProfile.pinLatLng[0]), Number(savedProfile.pinLatLng[1])];
      }
    }
    syncFocusChecklist(profile.focus, null);

    // 1. Immediate synchronous render from inline fallback so zero containers or calculators are ever empty
    baseEditions = Array.isArray(window.__EMBEDDED_EDITIONS__) && window.__EMBEDDED_EDITIONS__.length
      ? window.__EMBEDDED_EDITIONS__
      : [JSON.parse(JSON.stringify(INLINE_WEEKLY_ISSUE))];

    const rawHash = window.location.hash.replace(/^#/, '');
    const initialPage = resolvePageId(rawHash);
    syncHeaderOffset();
    setActivePage(initialPage, { updateHash: false, scrollTop: false });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncHeaderOffset();
        updateFarmSelectorShell();
        refreshMapSize();
      }, 90);
    });

    bindEvents();
    initSubscribeModule();
    rebuildArchive();
    renderActiveEdition();
    updateCarryCalc();
    updateProfitSim(getActiveEdition());
    updatePrepayCalc();
    updateEquipChecker(getActiveEdition());
    initRealSkMap();

    // 2. Fetch external JSON (data/weekly-issue.json + data/editions.json) and hydrate cleanly
    if (!(Array.isArray(window.__EMBEDDED_EDITIONS__) && window.__EMBEDDED_EDITIONS__.length)) {
      const bust = Date.now();
      const [weeklyRes, editionsRes] = await Promise.allSettled([
        fetch(`./data/weekly-issue.json?v=${bust}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
        fetch(`./data/editions.json?v=${bust}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
      ]);
      const weeklyJson = weeklyRes.status === 'fulfilled' ? weeklyRes.value : null;
      const editionsJson = editionsRes.status === 'fulfilled' ? editionsRes.value : null;
      const loadedList = Array.isArray(editionsJson)
        ? editionsJson
        : (editionsJson && Array.isArray(editionsJson.editions) ? editionsJson.editions : null);

      if (loadedList && loadedList.length) {
        const mergedFirst = weeklyJson ? mergeWeeklyIssue(loadedList[0], weeklyJson) : loadedList[0];
        baseEditions = [mergedFirst, ...loadedList.slice(1)];
        rebuildArchive();
        renderActiveEdition();
      } else if (weeklyJson) {
        baseEditions = [mergeWeeklyIssue(JSON.parse(JSON.stringify(INLINE_WEEKLY_ISSUE)), weeklyJson)];
        rebuildArchive();
        renderActiveEdition();
      }
    }

    if (allEditions[0]) {
      hydrateLiveBoCRates(allEditions[0]);
    }

    if (initialPage && SUB_ANCHOR_TO_PAGE[rawHash]) {
      setTimeout(() => {
        const subEl = document.getElementById(rawHash);
        if (subEl) subEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 60);
    } else if (rawHash) {
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'auto' }), 80);
    }
  }

  function initSubscribeModule() {
    const STORAGE_KEY = 'bt_subscriber_v1';
    const DISMISS_KEY = 'bt_auth_modal_dismissed_v1';

    const authView = document.getElementById('sub-auth-view');
    const memberView = document.getElementById('sub-member-view');
    const form = document.getElementById('subscribe-form');
    const emailInput = document.getElementById('sub-email');
    const pwWrap = document.getElementById('sub-password-wrap');
    const pwInput = document.getElementById('sub-password');
    const nameInput = document.getElementById('sub-name');
    const zoneSelect = document.getElementById('sub-zone');
    const opSelect = document.getElementById('sub-operation');
    const consentInput = document.getElementById('sub-consent');
    const joinFields = document.getElementById('sub-join-fields');
    const submitBtn = document.getElementById('sub-submit-btn');
    const feedback = document.getElementById('sub-feedback');
    const dividerLabel = document.getElementById('sub-divider-label');
    const modeTabs = document.querySelectorAll('.sub-mode-tab[data-sub-mode]');
    const providerBtns = document.querySelectorAll('[data-sub-provider]');

    const memberEmailEl = document.getElementById('sub-member-email');
    const memberBadge = document.getElementById('sub-member-status-badge');
    const memberNameInput = document.getElementById('sub-member-name');
    const memberZoneSelect = document.getElementById('sub-member-zone');
    const memberOpSelect = document.getElementById('sub-member-op');
    const prefsForm = document.getElementById('sub-prefs-form');
    const memberFeedback = document.getElementById('sub-member-feedback');
    const signOutBtn = document.getElementById('sub-signout-btn');
    const unsubBtn = document.getElementById('sub-unsub-btn');

    // First-visit popup modal elements
    const modal = document.getElementById('auth-modal');
    const modalForm = document.getElementById('auth-modal-form');
    const modalEmail = document.getElementById('modal-email');
    const modalPwWrap = document.getElementById('modal-password-wrap');
    const modalPw = document.getElementById('modal-password');
    const modalJoinExtra = document.getElementById('modal-join-extra');
    const modalZone = document.getElementById('modal-zone');
    const modalOp = document.getElementById('modal-op');
    const modalScale = document.getElementById('modal-scale');
    const modalTown = document.getElementById('modal-town');
    const modalConsent = document.getElementById('modal-consent');
    const modalFeedback = document.getElementById('modal-feedback');
    const modalSubmit = document.getElementById('modal-submit-btn');
    const modalDivider = document.getElementById('modal-divider-label');
    const modalModeTabs = document.querySelectorAll('[data-modal-mode]');
    const modalProviderBtns = document.querySelectorAll('[data-modal-provider]');

    if (!authView || !memberView || !form) return;

    let mode = 'join';
    let provider = 'account';
    let modalMode = 'join';
    let modalProvider = 'account';
    let currentMember = null;
    const GOOGLE_CLIENT_ID = '635729868191-91j47k3rt4cqsqfggf9b9o79hj1r7n0e.apps.googleusercontent.com';
    let googleInitialized = false;

    async function handleGoogleCredential(response) {
      if (!response || !response.credential) return;
      const isModalOpen = Boolean(modal && !modal.classList.contains('hidden'));
      const activeFeedback = isModalOpen ? modalFeedback : feedback;
      clearFeedback(activeFeedback);
      try {
        const res = await fetch('/api/google-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            credential: response.credential,
            soilZone: (isModalOpen ? modalZone?.value : zoneSelect?.value) || profile.zone || 'dark_brown',
            operation: (isModalOpen ? modalOp?.value : opSelect?.value) || profile.focus || 'mixed',
            farmScale: modalScale ? modalScale.value : '',
            town: modalTown ? modalTown.value.trim() : '',
            signupSource: isModalOpen ? 'google_popup' : 'google_onetap_or_tab',
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Google sign-in verification failed.');
        }
        currentMember = data.subscriber;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
          localStorage.setItem(DISMISS_KEY, '1');
        } catch { /* ignore */ }
        applyMemberToSiteProfile(currentMember);
        renderState();
        closeModal(true);
        showFeedback(
          memberFeedback,
          `Verified with Google! Signed in as ${currentMember.email} — Sunday 9:00 PM SK CST briefs are active.`,
          false
        );
      } catch (err) {
        showFeedback(activeFeedback, err.message || 'Unable to verify Google sign-in right now.', true);
      }
    }

    function initGoogleIdentity(attempt = 0) {
      if (googleInitialized) return;
      if (window.google && window.google.accounts && window.google.accounts.id) {
        googleInitialized = true;
        try {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCredential,
            auto_select: false,
            cancel_on_tap_outside: true,
          });
          const modalSlot = document.getElementById('modal-google-btn');
          if (modalSlot) {
            modalSlot.innerHTML = '';
            window.google.accounts.id.renderButton(modalSlot, {
              type: 'standard',
              theme: 'outline',
              size: 'large',
              text: 'continue_with',
              shape: 'rectangular',
              width: Math.min(360, Math.max(260, (modalSlot.parentElement?.clientWidth || 340))),
            });
          }
          const tabSlot = document.getElementById('tab-google-btn');
          if (tabSlot) {
            tabSlot.innerHTML = '';
            window.google.accounts.id.renderButton(tabSlot, {
              type: 'standard',
              theme: 'outline',
              size: 'large',
              text: 'continue_with',
              shape: 'rectangular',
              width: Math.min(360, Math.max(260, (tabSlot.parentElement?.clientWidth || 340))),
            });
          }
          if (!currentMember && !navigator.webdriver) {
            window.google.accounts.id.prompt();
          }
        } catch { /* ignore offline GSI errors */ }
      } else if (attempt < 30) {
        setTimeout(() => initGoogleIdentity(attempt + 1), 200);
      }
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) currentMember = JSON.parse(raw);
    } catch {
      currentMember = null;
    }

    function showFeedback(el, msg, isError) {
      if (!el) return;
      el.textContent = msg;
      el.classList.remove('hidden', 'is-success', 'is-error');
      el.classList.add(isError ? 'is-error' : 'is-success');
    }

    function clearFeedback(el) {
      if (!el) return;
      el.textContent = '';
      el.classList.add('hidden');
      el.classList.remove('is-success', 'is-error');
    }

    function applyMemberToSiteProfile(sub) {
      if (!sub) return;
      const z = sub.soilZone || 'dark_brown';
      const op = sub.operation || 'mixed';
      const reg = sub.region || (z === 'brown' ? 'sw' : z === 'black' ? 'ne_east' : 'central');
      if (SK_REGIONS[reg]) {
        profile.region = reg;
        profile.zone = SK_REGIONS[reg].zone;
      }
      if (op === 'mixed' || op === 'grain' || op === 'cattle') {
        profile.focus = op;
      }
      try {
        localStorage.setItem('sfw_profile_v1', JSON.stringify(profile));
      } catch { /* ignore */ }
      if (typeof renderActiveEdition === 'function') {
        renderActiveEdition();
      }
    }

    function updateNavLabel() {
      const navLink = document.querySelector('.main-nav a.nav-subscribe-link');
      if (!navLink) return;
      navLink.textContent = currentMember && currentMember.status === 'active' ? 'Member ✓' : 'Sign In';
    }

    function closeModal(markDismissed) {
      if (!modal) return;
      modal.classList.add('hidden');
      document.body.style.overflow = '';
      if (markDismissed) {
        try {
          localStorage.setItem(DISMISS_KEY, '1');
        } catch { /* ignore */ }
      }
    }

    function openModal() {
      if (!modal) return;
      if (modalZone) modalZone.value = profile.zone || 'dark_brown';
      if (modalOp) modalOp.value = profile.focus || 'mixed';
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }

    function renderState() {
      if (zoneSelect) zoneSelect.value = profile.zone || 'dark_brown';
      if (opSelect) opSelect.value = profile.focus || 'mixed';

      if (currentMember && currentMember.email) {
        authView.classList.add('hidden');
        memberView.classList.remove('hidden');
        if (memberEmailEl) memberEmailEl.textContent = currentMember.email;
        if (memberNameInput) memberNameInput.value = currentMember.name || '';
        if (memberZoneSelect) memberZoneSelect.value = currentMember.soilZone || profile.zone || 'dark_brown';
        if (memberOpSelect) memberOpSelect.value = currentMember.operation || profile.focus || 'mixed';
        if (memberBadge) {
          const isActive = currentMember.status !== 'unsubscribed';
          memberBadge.textContent = isActive ? 'Subscribed · Weekly Email Active' : 'Paused · Unsubscribed';
          memberBadge.className = `badge ${isActive ? 'badge-success' : 'badge-warning'}`;
        }
        if (unsubBtn) {
          unsubBtn.textContent = currentMember.status === 'unsubscribed' ? 'Re-Subscribe' : 'Unsubscribe';
        }
      } else {
        authView.classList.remove('hidden');
        memberView.classList.add('hidden');
      }
      updateNavLabel();
    }

    function syncTabFormLabels() {
      if (pwWrap) pwWrap.classList.toggle('hidden', provider !== 'account');
      if (joinFields) joinFields.classList.toggle('hidden', mode === 'login');
      if (dividerLabel) {
        dividerLabel.textContent =
          provider === 'gmail' ? 'Continue with your Gmail address' : 'Sign in or register with a Baler Twine account';
      }
      if (emailInput) {
        emailInput.placeholder = provider === 'gmail' ? 'yourname@gmail.com' : 'you@farmdomain.ca';
      }
      if (submitBtn) {
        if (mode === 'login') {
          submitBtn.textContent = provider === 'gmail' ? 'Sign In with Gmail' : 'Sign In to Baler Twine';
        } else {
          submitBtn.textContent = provider === 'gmail' ? 'Continue with Gmail & Subscribe Free' : 'Create Baler Twine Account & Subscribe';
        }
      }
    }

    function syncModalLabels() {
      if (modalPwWrap) modalPwWrap.classList.toggle('hidden', modalProvider !== 'account');
      if (modalJoinExtra) modalJoinExtra.classList.toggle('hidden', modalMode === 'login');
      if (modalDivider) {
        modalDivider.textContent =
          modalProvider === 'gmail' ? 'Continue with your Gmail address' : 'Use your own Baler Twine email & password';
      }
      if (modalEmail) {
        modalEmail.placeholder = modalProvider === 'gmail' ? 'yourname@gmail.com' : 'you@farmdomain.ca';
      }
      if (modalSubmit) {
        if (modalMode === 'login') {
          modalSubmit.textContent = modalProvider === 'gmail' ? 'Sign In with Gmail' : 'Sign In to Baler Twine';
        } else {
          modalSubmit.textContent = modalProvider === 'gmail' ? 'Continue with Gmail & Subscribe Free' : 'Create Account & Subscribe Free';
        }
      }
    }

    function setMode(nextMode) {
      mode = nextMode === 'login' ? 'login' : 'join';
      modeTabs.forEach((btn) => {
        const active = btn.dataset.subMode === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      syncTabFormLabels();
      clearFeedback(feedback);
    }

    function setProvider(nextProvider) {
      provider = nextProvider === 'account' ? 'account' : 'gmail';
      providerBtns.forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.subProvider === provider);
      });
      syncTabFormLabels();
    }

    function setModalMode(nextMode) {
      modalMode = nextMode === 'login' ? 'login' : 'join';
      modalModeTabs.forEach((btn) => {
        const active = btn.dataset.modalMode === modalMode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      syncModalLabels();
      clearFeedback(modalFeedback);
    }

    function setModalProvider(nextProvider) {
      modalProvider = nextProvider === 'account' ? 'account' : 'gmail';
      modalProviderBtns.forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.modalProvider === modalProvider);
      });
      syncModalLabels();
    }

    async function handleAuthSubmit(opts) {
      const {
        isLogin,
        authMethod,
        email,
        password,
        name,
        soilZone,
        operation,
        farmScale,
        town,
        consent,
        signupSource,
        feedbackEl,
        btnEl,
        onNeedsPassword,
        onNotFound,
        onSuccess,
      } = opts;

      clearFeedback(feedbackEl);
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(cleanEmail)) {
        showFeedback(feedbackEl, 'Please enter a valid email address.', true);
        return;
      }
      if (authMethod === 'account' && (!password || password.length < 6)) {
        showFeedback(feedbackEl, 'Please enter a password of at least 6 characters.', true);
        return;
      }
      if (!isLogin && !consent) {
        showFeedback(feedbackEl, 'Please check the consent box to receive the free Sunday weekly brief.', true);
        return;
      }

      if (btnEl) btnEl.disabled = true;
      try {
        const endpoint = isLogin ? '/api/login' : '/api/subscribe';
        const payload = isLogin
          ? { email: cleanEmail, password: password || '', authMethod }
          : {
              email: cleanEmail,
              password: password || '',
              authMethod,
              name: name || '',
              soilZone: soilZone || profile.zone,
              operation: operation || profile.focus,
              region: soilZone === 'brown' ? 'sw' : soilZone === 'black' ? 'ne_east' : 'central',
              farmScale: farmScale || '',
              town: town || '',
              signupSource,
              consent: true,
            };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);

        if (!res.ok || !data || !data.ok) {
          if (data && data.needsPassword && onNeedsPassword) {
            onNeedsPassword(data.error);
            return;
          }
          if (data && data.notFound && onNotFound) {
            onNotFound(data.error);
            return;
          }
          throw new Error((data && data.error) || 'Could not reach account service.');
        }

        currentMember = data.subscriber;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
          localStorage.setItem(DISMISS_KEY, '1');
        } catch { /* ignore */ }
        applyMemberToSiteProfile(currentMember);
        renderState();
        if (onSuccess) onSuccess(currentMember);
      } catch (err) {
        showFeedback(feedbackEl, err.message || 'Unable to sign in right now. Please try again.', true);
      } finally {
        if (btnEl) btnEl.disabled = false;
      }
    }

    modeTabs.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.subMode)));
    providerBtns.forEach((btn) =>
      btn.addEventListener('click', () => {
        setProvider(btn.dataset.subProvider);
        if (emailInput) emailInput.focus();
      })
    );

    modalModeTabs.forEach((btn) => btn.addEventListener('click', () => setModalMode(btn.dataset.modalMode)));
    modalProviderBtns.forEach((btn) =>
      btn.addEventListener('click', () => {
        setModalProvider(btn.dataset.modalProvider);
        if (modalEmail) modalEmail.focus();
      })
    );

    document.querySelectorAll('[data-close-auth-modal]').forEach((el) => {
      el.addEventListener('click', () => closeModal(true));
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
        closeModal(true);
      }
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      handleAuthSubmit({
        isLogin: mode === 'login',
        authMethod: provider,
        email: emailInput ? emailInput.value : '',
        password: pwInput ? pwInput.value : '',
        name: nameInput ? nameInput.value.trim() : '',
        soilZone: zoneSelect ? zoneSelect.value : profile.zone,
        operation: opSelect ? opSelect.value : profile.focus,
        consent: consentInput ? consentInput.checked : true,
        signupSource: 'tab',
        feedbackEl: feedback,
        btnEl: submitBtn,
        onNeedsPassword: (msg) => {
          setProvider('account');
          showFeedback(feedback, msg, true);
          if (pwInput) pwInput.focus();
        },
        onNotFound: (msg) => {
          setMode('join');
          showFeedback(feedback, msg, true);
        },
        onSuccess: (sub) => {
          showFeedback(
            memberFeedback,
            mode === 'login'
              ? `Welcome back! Loaded your saved farm profile for ${sub.email}.`
              : `Account created & subscribed! Weekly Sunday briefs will go to ${sub.email}.`,
            false
          );
        },
      });
    });

    if (modalForm) {
      modalForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        handleAuthSubmit({
          isLogin: modalMode === 'login',
          authMethod: modalProvider,
          email: modalEmail ? modalEmail.value : '',
          password: modalPw ? modalPw.value : '',
          soilZone: modalZone ? modalZone.value : profile.zone,
          operation: modalOp ? modalOp.value : profile.focus,
          farmScale: modalScale ? modalScale.value : '',
          town: modalTown ? modalTown.value.trim() : '',
          consent: modalConsent ? modalConsent.checked : true,
          signupSource: 'popup',
          feedbackEl: modalFeedback,
          btnEl: modalSubmit,
          onNeedsPassword: (msg) => {
            setModalProvider('account');
            showFeedback(modalFeedback, msg, true);
            if (modalPw) modalPw.focus();
          },
          onNotFound: (msg) => {
            setModalMode('join');
            showFeedback(modalFeedback, msg, true);
          },
          onSuccess: () => {
            closeModal(true);
          },
        });
      });
    }

    if (prefsForm) {
      prefsForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!currentMember || !currentMember.email) return;
        clearFeedback(memberFeedback);
        try {
          const soilZone = memberZoneSelect ? memberZoneSelect.value : 'dark_brown';
          const operation = memberOpSelect ? memberOpSelect.value : 'mixed';
          const region = soilZone === 'brown' ? 'sw' : soilZone === 'black' ? 'ne_east' : 'central';
          const res = await fetch('/api/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: currentMember.email,
              name: memberNameInput ? memberNameInput.value.trim() : '',
              soilZone,
              operation,
              region,
              authMethod: currentMember.authMethod || 'gmail',
              updateOnly: true,
              consent: true,
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) {
            throw new Error((data && data.error) || 'Could not update preferences.');
          }
          currentMember = data.subscriber;
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
          } catch { /* ignore */ }
          applyMemberToSiteProfile(currentMember);
          renderState();
          showFeedback(memberFeedback, 'Preferences saved and synced to your farm profile.', false);
        } catch (err) {
          showFeedback(memberFeedback, err.message || 'Unable to update preferences.', true);
        }
      });
    }

    if (signOutBtn) {
      signOutBtn.addEventListener('click', () => {
        currentMember = null;
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch { /* ignore */ }
        clearFeedback(memberFeedback);
        renderState();
      });
    }

    if (unsubBtn) {
      unsubBtn.addEventListener('click', async () => {
        if (!currentMember || !currentMember.email) return;
        clearFeedback(memberFeedback);
        const isResub = currentMember.status === 'unsubscribed';
        try {
          const endpoint = isResub ? '/api/subscribe' : '/api/unsubscribe';
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              isResub
                ? {
                    email: currentMember.email,
                    name: currentMember.name || '',
                    soilZone: currentMember.soilZone || 'dark_brown',
                    operation: currentMember.operation || 'mixed',
                    updateOnly: true,
                    consent: true,
                  }
                : { email: currentMember.email }
            ),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) {
            throw new Error((data && data.error) || 'Request failed.');
          }
          currentMember = isResub ? data.subscriber : { ...currentMember, status: 'unsubscribed' };
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
          } catch { /* ignore */ }
          renderState();
          showFeedback(
            memberFeedback,
            isResub ? 'Welcome back! Weekly Sunday emails are active again.' : 'You have been unsubscribed from weekly emails.',
            false
          );
        } catch (err) {
          showFeedback(memberFeedback, err.message || 'Could not update subscription status.', true);
        }
      });
    }

    // Open popup when clicking Sign In in header/mobile drawer if not signed in yet
    document.querySelectorAll('.main-nav a.nav-subscribe-link, #mobile-drawer a[href="#subscribe"]').forEach((link) => {
      link.addEventListener('click', (ev) => {
        if (!currentMember) {
          ev.preventDefault();
          const drawer = document.getElementById('mobile-drawer');
          const menuBtn = document.getElementById('mobile-menu-btn');
          if (drawer) drawer.classList.remove('open');
          if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
          openModal();
        }
      });
    });

    setProvider('account');
    setMode('join');
    setModalProvider('account');
    setModalMode('join');
    renderState();
    initGoogleIdentity();

    // Auto-open welcome popup on first visit for non-signed-in visitors
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === '1';
    } catch { /* ignore */ }
    const skipByQuery = new URLSearchParams(window.location.search).get('no_modal') === '1';
    if (!currentMember && !dismissed && !skipByQuery && activePageId !== 'subscribe' && !navigator.webdriver) {
      setTimeout(() => {
        if (!currentMember) {
          openModal();
          initGoogleIdentity();
        }
      }, 350);
    }

    initBehaviorTracker();
  }

  function initBehaviorTracker() {
    if (navigator.webdriver) return;
    const VID_KEY = 'bt_visitor_id_v1';
    let visitorId = '';
    try {
      visitorId = localStorage.getItem(VID_KEY) || '';
      if (!visitorId) {
        visitorId = 'v_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem(VID_KEY, visitorId);
      }
    } catch {
      visitorId = 'v_anon';
    }

    const queue = [];
    let flushTimer = null;

    function getSignedInEmail() {
      try {
        const raw = localStorage.getItem('bt_subscriber_v1');
        if (!raw) return '';
        const parsed = JSON.parse(raw);
        return (parsed && parsed.email) || '';
      } catch {
        return '';
      }
    }

    function flush() {
      if (!queue.length) return;
      const batch = queue.splice(0, 40);
      const payload = JSON.stringify({
        visitorId,
        email: getSignedInEmail(),
        events: batch,
      });
      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/track', blob);
          return;
        }
      } catch { /* fallback below */ }
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }

    function record(type, target, extra) {
      queue.push({ type, target: target || '', ...(extra || {}), ts: Date.now() });
      if (queue.length >= 10) {
        flush();
      } else if (!flushTimer) {
        flushTimer = setTimeout(() => {
          flushTimer = null;
          flush();
        }, 8000);
      }
    }

    // Initial landing tab
    record('tab_view', activePageId || 'summary');

    // Track tab switches via hashchange
    window.addEventListener('hashchange', () => {
      const pg = resolvePageId(window.location.hash.replace(/^#/, ''));
      if (pg) record('tab_view', pg);
    });

    // Track Soil Zone & Operation filter changes
    ['sticky-zone-select', 'sticky-focus-select'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => {
          record('filter_change', id, { zone: profile.zone, operation: profile.focus });
        });
      }
    });

    // Track issue archive switches
    const issueSel = document.getElementById('issue-select');
    if (issueSel) {
      issueSel.addEventListener('change', () => record('issue_switch', issueSel.value));
    }

    // Track calculator interactions (debounced per calc)
    const calcSeen = new Set();
    ['carry-calc', 'profit-sim', 'prepay-calc', 'equip-checker'].forEach((cid) => {
      const el = document.getElementById(cid);
      if (el) {
        el.addEventListener('change', () => {
          if (!calcSeen.has(cid)) {
            calcSeen.add(cid);
            record('calc_use', cid);
          }
        });
      }
    });

    // Track outbound link clicks & print brief clicks
    document.addEventListener('click', (ev) => {
      const printBtn = ev.target.closest('[data-print-brief]');
      if (printBtn) {
        record('print_brief', activePageId || 'summary');
        return;
      }
      const link = ev.target.closest('a[href^="http"]');
      if (link) {
        try {
          const host = new URL(link.href).hostname.replace(/^www\./, '');
          if (host && host !== window.location.hostname) {
            record('outbound_click', host);
          }
        } catch { /* ignore */ }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
    window.addEventListener('pagehide', flush);
  }

  function initSkLiveRadar() {
    const mapEl = document.getElementById('sk-live-radar-map');
    if (!mapEl) return;

    const stageEl = document.getElementById('sk-radar-stage');
    const tsPill = document.getElementById('radar-timestamp');
    const tsTextEl = document.getElementById('radar-ts-text');
    const playBtn = document.getElementById('radar-play-btn');
    const slider = document.getElementById('radar-slider');
    const resetBtn = document.getElementById('radar-reset-btn');
    const themeBtn = document.getElementById('radar-theme-btn');
    const expandBtn = document.getElementById('radar-expand-btn');
    const jumpBtn = document.getElementById('jump-to-radar-btn');
    const modeBtns = Array.from(document.querySelectorAll('[data-radar-mode]'));
    const stepBtns = Array.from(document.querySelectorAll('[data-radar-offset]'));

    const GEOMET_WMS = 'https://geo.weather.gc.ca/geomet';
    const SK_CENTER = [51.35, -106.0];
    const SK_ZOOM = 5.65;
    const HUB_COORDS = {
      central: [52.13, -106.67, 7],
      sw: [50.28, -107.79, 7],
      south_central: [50.45, -104.62, 7],
      ne_east: [51.95, -103.5, 7],
    };

    const hasLeaflet = typeof window.L !== 'undefined';
    let radarMap = null;
    let baseLayer = null;
    let labelLayer = null;
    let isDarkBasemap = true;
    let currentMode = 'futurecast';
    let frameIdx = 2; // Default to LIVE NOW
    let playTimer = null;
    const layerCache = new Map();
    let activeLayerKey = null;

    // Official ECCC GeoMet temporal dimension bounds (refined dynamically from GetCapabilities)
    const capBounds = {
      obs: null,
      extrap: null,
      hrdps: null,
    };

    function roundDown6Min(ms) {
      const step = 6 * 60 * 1000;
      return Math.floor(ms / step) * step;
    }

    function roundToUtcHour(ms) {
      const hr = 60 * 60 * 1000;
      return Math.round(ms / hr) * hr;
    }

    function toIsoUtc(ms) {
      return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
    }

    function clampToRange(ms, range, stepMs) {
      if (!range) return ms;
      let clamped = Math.max(range.startMs, Math.min(range.endMs, ms));
      if (stepMs > 0) {
        const offset = Math.round((clamped - range.startMs) / stepMs) * stepMs;
        clamped = Math.max(range.startMs, Math.min(range.endMs, range.startMs + offset));
      }
      return clamped;
    }

    function formatSkClock(ms) {
      try {
        return new Date(ms).toLocaleTimeString('en-CA', {
          timeZone: 'America/Regina',
          hour: 'numeric',
          minute: '2-digit',
        });
      } catch {
        return 'SK CST';
      }
    }

    // Build 8-frame FutureCast timeline: -1h, -30m, LIVE NOW, +30m, +1h, +2h, +3h, +4h ahead from current time
    function buildTimeline() {
      const nowMs = Date.now();
      const liveObsMs = capBounds.obs ? capBounds.obs.endMs : roundDown6Min(nowMs - 6 * 60 * 1000);
      const nextUtcHourMs = Math.ceil(nowMs / 3600000) * 3600000;

      const obsMinus60 = clampToRange(liveObsMs - 60 * 60 * 1000, capBounds.obs, 6 * 60 * 1000);
      const obsMinus30 = clampToRange(liveObsMs - 30 * 60 * 1000, capBounds.obs, 6 * 60 * 1000);
      const extrap30Target = capBounds.extrap
        ? clampToRange(nowMs + 30 * 60 * 1000, capBounds.extrap, 6 * 60 * 1000)
        : roundDown6Min(nowMs + 30 * 60 * 1000);

      const hrdpsTimes = [1, 2, 3, 4].map((h) => {
        const target = nextUtcHourMs + (h - 1) * 3600000;
        const displayMs = nowMs + h * 3600000;
        const wmsMs = capBounds.hrdps
          ? clampToRange(roundToUtcHour(displayMs), capBounds.hrdps, 3600000)
          : roundToUtcHour(Math.max(target, displayMs));
        return { h, displayMs, wmsMs };
      });

      return [
        { key: 'm60', offsetMin: -60, kind: 'past', tag: 'PAST -1h', displayMs: obsMinus60, wmsMs: obsMinus60, source: 'obs' },
        { key: 'm30', offsetMin: -30, kind: 'past', tag: 'PAST -30m', displayMs: obsMinus30, wmsMs: obsMinus30, source: 'obs' },
        { key: 'now', offsetMin: 0, kind: 'live', tag: 'LIVE', displayMs: liveObsMs, wmsMs: liveObsMs, source: 'obs' },
        { key: 'p30', offsetMin: 30, kind: 'future', tag: 'FUTURE +30m', displayMs: nowMs + 30 * 60 * 1000, wmsMs: extrap30Target, source: 'extrap' },
        { key: 'p60', offsetMin: 60, kind: 'future', tag: 'FUTURE +1h', displayMs: hrdpsTimes[0].displayMs, wmsMs: hrdpsTimes[0].wmsMs, source: 'hrdps' },
        { key: 'p120', offsetMin: 120, kind: 'future', tag: 'FUTURE +2h', displayMs: hrdpsTimes[1].displayMs, wmsMs: hrdpsTimes[1].wmsMs, source: 'hrdps' },
        { key: 'p180', offsetMin: 180, kind: 'future', tag: 'FUTURE +3h', displayMs: hrdpsTimes[2].displayMs, wmsMs: hrdpsTimes[2].wmsMs, source: 'hrdps' },
        { key: 'p240', offsetMin: 240, kind: 'future', tag: 'FUTURE +4h', displayMs: hrdpsTimes[3].displayMs, wmsMs: hrdpsTimes[3].wmsMs, source: 'hrdps' },
      ];
    }

    let frames = buildTimeline();

    function getWmsLayerForFrame(frame, mode) {
      if (frame.source === 'hrdps') {
        // Official ECCC 2.5 km HRDPS hourly precipitation forecast (+1h to +4h ahead)
        return 'HRDPS-WEonG_2.5km_Precip-Prob';
      }
      if (frame.source === 'extrap') {
        if (mode === 'eccc_snow') return 'Radar_1km_SnowPrecipRate-Extrapolation';
        if (mode === 'eccc_rain') return 'Radar_1km_RainPrecipRate-Extrapolation';
        return 'Radar_1km_dBZ-Extrapolation';
      }
      if (mode === 'eccc_snow') return 'RADAR_1KM_RSNO';
      if (mode === 'eccc_rain') return 'RADAR_1KM_RRAI';
      // Mainstream AccuWeather / Weather Network composite (Rain + Mix + Snow in 1 km HD)
      return 'Radar_1km_SfcPrecipType';
    }

    function getOrCreateLayer(frame, mode) {
      if (!radarMap) return null;
      const layerName = getWmsLayerForFrame(frame, mode);
      const wmsTime = toIsoUtc(frame.wmsMs);
      const cacheKey = `${mode}:${frame.key}:${layerName}:${wmsTime}`;
      if (layerCache.has(cacheKey)) {
        return { key: cacheKey, layer: layerCache.get(cacheKey) };
      }
      const wmsParams = {
        layers: layerName,
        format: 'image/png',
        transparent: true,
        opacity: 0,
        version: '1.3.0',
        tileSize: 512,
        zIndex: 6,
        INTERPOLATION: 'TRUE',
        attribution: 'Radar &amp; Forecast &copy; ECCC GeoMet',
      };
      // Include explicit ISO-8601 UTC TIME dimension for forecast & historical frames
      if (frame.key !== 'now' || capBounds.obs) {
        wmsParams.time = wmsTime;
      }
      const layer = window.L.tileLayer.wms(GEOMET_WMS, wmsParams).addTo(radarMap);
      layerCache.set(cacheKey, layer);
      // Bound cache size cleanly
      if (layerCache.size > 24) {
        const oldestKey = layerCache.keys().next().value;
        if (oldestKey && oldestKey !== activeLayerKey) {
          const oldLayer = layerCache.get(oldestKey);
          if (oldLayer) radarMap.removeLayer(oldLayer);
          layerCache.delete(oldestKey);
        }
      }
      return { key: cacheKey, layer };
    }

    let geoVectorGroup = null;
    let currentViewCenter = SK_CENTER;
    let currentViewZoom = SK_ZOOM;

    function buildSkGeoOverlay(dark) {
      if (!radarMap || !window.L) return;
      if (geoVectorGroup) {
        radarMap.removeLayer(geoVectorGroup);
        geoVectorGroup = null;
      }
      const group = window.L.layerGroup();

      const borderStroke = dark ? '#7DD3FC' : '#143D26';
      const borderFill = dark ? '#132033' : '#EEF3EC';
      const hwyColor = dark ? 'rgba(248, 250, 252, 0.34)' : 'rgba(30, 58, 42, 0.34)';
      const waterColor = dark ? 'rgba(56, 189, 248, 0.48)' : 'rgba(37, 99, 235, 0.45)';
      const subLabelColor = dark ? 'rgba(203, 213, 225, 0.58)' : 'rgba(51, 65, 85, 0.58)';

      // Saskatchewan provincial boundary polygon (accurate 49°N–60°N, 110°W–101.36°W stepped eastern border)
      const skBoundary = [
        [49.0, -110.0],
        [49.0, -101.36],
        [50.45, -101.42],
        [52.0, -101.55],
        [53.5, -101.72],
        [55.0, -101.95],
        [57.5, -102.0],
        [60.0, -102.0],
        [60.0, -110.0],
      ];
      window.L.polygon(skBoundary, {
        color: borderStroke,
        weight: 2.2,
        opacity: 0.92,
        fill: false,
        interactive: false,
      }).addTo(group);

      // Major Saskatchewan water corridors (South SK River / Lake Diefenbaker, North SK River, Last Mountain Lake)
      const rivers = [
        [[50.72, -110.0], [50.93, -109.1], [50.68, -107.85], [51.02, -106.82], [51.5, -106.72], [52.13, -106.67], [52.85, -105.9], [53.23, -105.05], [53.65, -103.3]],
        [[53.55, -110.0], [53.15, -109.1], [52.77, -108.3], [52.52, -107.15], [53.2, -105.75], [53.23, -105.05]],
        [[50.72, -104.95], [51.08, -105.22], [51.38, -105.28]],
      ];
      rivers.forEach((pts) => {
        window.L.polyline(pts, {
          color: waterColor,
          weight: 2,
          opacity: 0.85,
          interactive: false,
        }).addTo(group);
      });

      // Major Saskatchewan agricultural highway corridors (Hwy 1, Hwy 16, Hwy 11, Hwy 2, Hwy 7, Hwy 39)
      const highways = [
        // Hwy 1 (Trans-Canada): Maple Creek -> Swift Current -> Moose Jaw -> Regina -> Moosomin
        [[49.98, -110.0], [50.28, -107.79], [50.39, -105.53], [50.45, -104.62], [50.14, -101.67]],
        // Hwy 16 (Yellowhead): Lloydminster -> N. Battleford -> Saskatoon -> Yorkton -> MB border
        [[53.28, -110.0], [52.77, -108.3], [52.13, -106.67], [51.78, -104.88], [51.21, -102.46], [50.95, -101.48]],
        // Hwy 11 (Louis Riel Trail): Regina -> Chamberlain -> Saskatoon -> Prince Albert
        [[50.45, -104.62], [51.24, -105.99], [52.13, -106.67], [53.2, -105.75]],
        // Hwy 7: Calgary border -> Kindersley -> Rosetown -> Saskatoon
        [[51.48, -110.0], [51.47, -109.16], [51.55, -107.99], [52.13, -106.67]],
        // Hwy 2 & Hwy 6 / 39 corridors (Moose Jaw -> Weyburn -> Estevan, Regina -> Melfort)
        [[50.39, -105.53], [49.66, -103.85], [49.14, -102.99]],
        [[50.45, -104.62], [51.85, -104.6], [52.86, -104.61]],
      ];
      highways.forEach((pts) => {
        window.L.polyline(pts, {
          color: hwyColor,
          weight: 1.5,
          dashArray: '4 4',
          interactive: false,
        }).addTo(group);
      });

      // Subtle neighbouring jurisdiction context labels
      [
        ['ALBERTA', 52.3, -111.1],
        ['MANITOBA', 52.0, -100.4],
        ['MONTANA / ND', 48.45, -105.8],
      ].forEach(([txt, lat, lng]) => {
        window.L.marker([lat, lng], {
          interactive: false,
          icon: window.L.divIcon({
            className: 'radar-region-watermark',
            html: `<span style="color:${subLabelColor};font-size:9px;font-weight:700;letter-spacing:0.14em;white-space:nowrap;">${txt}</span>`,
            iconSize: [0, 0],
            iconAnchor: [28, 6],
          }),
        }).addTo(group);
      });

      group.addTo(radarMap);
      geoVectorGroup = group;
    }

    function applyBasemap(dark) {
      isDarkBasemap = dark;
      if (stageEl) stageEl.classList.toggle('is-light-basemap', !dark);
      if (themeBtn) themeBtn.textContent = dark ? 'Streets' : 'Satellite';
      if (!radarMap) return;
      if (baseLayer) radarMap.removeLayer(baseLayer);
      if (labelLayer) radarMap.removeLayer(labelLayer);

      // Zero-API-key full-geography basemaps: Crystal-clear Esri World_Imagery Satellite (default) & Esri World_Street_Map
      const primaryUrl = dark
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

      let switchedToFallback = false;
      baseLayer = window.L.tileLayer(primaryUrl, {
        attribution: 'Imagery &copy; Esri',
        maxZoom: 12,
        opacity: 1,
        zIndex: 1,
      }).addTo(radarMap);

      baseLayer.on('tileerror', () => {
        if (switchedToFallback || !radarMap) return;
        switchedToFallback = true;
        if (baseLayer) radarMap.removeLayer(baseLayer);
        baseLayer = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
          maxZoom: 12,
          opacity: 1,
          zIndex: 1,
        }).addTo(radarMap);
      });

      // Draw crisp boundaries, highways & town names ABOVE the radar layer in Satellite mode
      if (dark) {
        labelLayer = window.L.layerGroup([
          window.L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 12, opacity: 0.72, zIndex: 11 }
          ),
          window.L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 12, opacity: 0.95, zIndex: 12 }
          ),
        ]).addTo(radarMap);
      } else {
        labelLayer = null;
      }

      buildSkGeoOverlay(dark);
    }

    if (hasLeaflet) {
      currentViewCenter = [51.35, -106.0];
      currentViewZoom = 5.65;
      radarMap = window.L.map(mapEl, {
        center: currentViewCenter,
        zoom: currentViewZoom,
        zoomSnap: 0.25,
        minZoom: 5,
        maxZoom: 10,
        scrollWheelZoom: false,
        attributionControl: true,
        zoomControl: true,
      });

      // Default to crystal-clear Satellite Imagery (Esri World_Imagery at 100% opacity) + SK roads, rivers & borders
      applyBasemap(true);

      // High-contrast Saskatchewan agricultural hub pins (cleanly spaced with zero label overlap)
      [
        ['Saskatoon', 52.13, -106.67, [-6, 6]],
        ['Regina', 50.45, -104.62, [-6, 6]],
        ['Swift Current', 50.28, -107.79, [-6, 6]],
        ['Yorkton', 51.21, -102.46, [-6, 6]],
        ['Melfort', 52.86, -104.61, [-6, 6]],
        ['Prince Albert', 53.2, -105.75, [-6, 6]],
        ['N. Battleford', 52.77, -108.3, [-6, 6]],
        ['Kindersley', 51.47, -109.16, [-6, 6]],
        ['Weyburn', 49.66, -103.85, [-6, 6]],
      ].forEach(([name, lat, lng, anchor]) => {
        window.L.circleMarker([lat, lng], {
          radius: 3.5,
          color: '#FFFFFF',
          fillColor: '#E4571B',
          fillOpacity: 1,
          weight: 1.4,
          pane: 'markerPane',
        }).addTo(radarMap);
        window.L.marker([lat, lng], {
          interactive: false,
          icon: window.L.divIcon({
            className: 'radar-city-dot',
            html: name,
            iconSize: [0, 0],
            iconAnchor: anchor,
          }),
        }).addTo(radarMap);
      });
    }

    function updateStepButtons(activeOffsetMin) {
      stepBtns.forEach((btn) => {
        const off = Number(btn.dataset.radarOffset);
        const active = off === activeOffsetMin;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function showFrame(idx) {
      if (!frames.length) return;
      frameIdx = ((idx % frames.length) + frames.length) % frames.length;
      const frame = frames[frameIdx];

      if (slider) {
        slider.max = String(frames.length - 1);
        slider.value = String(frameIdx);
      }

      updateStepButtons(frame.offsetMin);

      if (tsPill) {
        tsPill.classList.toggle('is-live', frame.kind === 'live');
        tsPill.classList.toggle('is-future', frame.kind === 'future');
        tsPill.classList.toggle('is-past', frame.kind === 'past');
      }

      const modeTag =
        currentMode === 'eccc_snow' ? ' · Snow' : currentMode === 'eccc_rain' ? ' · Rain' : '';
      const clock = formatSkClock(frame.displayMs).replace(/\s*(a\.m\.|p\.m\.)/i, (_, ap) =>
        ap.toLowerCase().startsWith('a') ? ' AM' : ' PM'
      );
      const label = `${frame.tag} · ${clock}${frame.kind === 'future' ? '' : modeTag}`;
      if (tsTextEl) {
        tsTextEl.textContent = label;
      } else if (tsPill) {
        tsPill.textContent = label;
      }

      if (radarMap) {
        const nextObj = getOrCreateLayer(frame, currentMode);
        if (nextObj) {
          layerCache.forEach((lyr, key) => {
            lyr.setOpacity(key === nextObj.key ? 0.8 : 0);
          });
          activeLayerKey = nextObj.key;
        }
        // Preload next frame silently for smooth broadcast animation
        const preloadFrame = frames[(frameIdx + 1) % frames.length];
        if (preloadFrame) getOrCreateLayer(preloadFrame, currentMode);
      }
    }

    function stopLoop() {
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
      if (playBtn) {
        playBtn.innerHTML = '&#9654;';
        playBtn.classList.remove('is-playing');
        playBtn.setAttribute('aria-label', 'Play 4-hour radar forecast loop');
      }
    }

    function startLoop() {
      stopLoop();
      if (playBtn) {
        playBtn.innerHTML = '&#10074;&#10074;';
        playBtn.classList.add('is-playing');
        playBtn.setAttribute('aria-label', 'Pause 4-hour radar forecast loop');
      }
      // Step smoothly through LIVE -> +30m -> +1h -> +2h -> +3h -> +4h (and past frames)
      playTimer = setInterval(() => showFrame(frameIdx + 1), 850);
    }

    function setRadarMode(nextMode) {
      currentMode = nextMode || 'futurecast';
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.radarMode === currentMode)));
      showFrame(frameIdx);
    }

    // Parse ECCC GeoMet GetCapabilities <Dimension name="time">start/end/period</Dimension>
    async function fetchGeoMetTimeRange(layerId) {
      try {
        const res = await fetch(
          `${GEOMET_WMS}?service=WMS&version=1.3.0&request=GetCapabilities&layer=${encodeURIComponent(layerId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return null;
        const xml = await res.text();
        const m = xml.match(/<Dimension[^>]*name="time"[^>]*>([^<]+)<\/Dimension>/i);
        if (!m) return null;
        const raw = m[1].trim();
        const parts = raw.split('/');
        if (parts.length >= 2) {
          const startMs = Date.parse(parts[0]);
          const endMs = Date.parse(parts[1]);
          if (Number.isFinite(startMs) && Number.isFinite(endMs)) {
            return { startMs, endMs };
          }
        }
        if (raw.includes(',')) {
          const stamps = raw
            .split(',')
            .map((s) => Date.parse(s.trim()))
            .filter((n) => Number.isFinite(n));
          if (stamps.length >= 2) {
            return { startMs: stamps[0], endMs: stamps[stamps.length - 1] };
          }
        }
      } catch {
        return null;
      }
      return null;
    }

    async function syncLiveGeoMetCapabilities() {
      const [obs, extrap, hrdps] = await Promise.all([
        fetchGeoMetTimeRange('Radar_1km_SfcPrecipType'),
        fetchGeoMetTimeRange('Radar_1km_dBZ-Extrapolation'),
        fetchGeoMetTimeRange('HRDPS-WEonG_2.5km_Precip-Prob'),
      ]);
      if (obs) capBounds.obs = obs;
      if (extrap) capBounds.extrap = extrap;
      if (hrdps) capBounds.hrdps = hrdps;
      if (obs || extrap || hrdps) {
        frames = buildTimeline();
        showFrame(frameIdx);
      }
    }

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (playTimer) {
          stopLoop();
        } else {
          startLoop();
        }
      });
    }

    if (slider) {
      slider.addEventListener('input', () => {
        stopLoop();
        showFrame(Number(slider.value));
      });
    }

    stepBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        stopLoop();
        const targetOffset = Number(btn.dataset.radarOffset);
        const matchIdx = frames.findIndex((f) => f.offsetMin === targetOffset);
        if (matchIdx >= 0) showFrame(matchIdx);
      });
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => setRadarMode(btn.dataset.radarMode));
    });

    if (themeBtn) {
      themeBtn.addEventListener('click', () => applyBasemap(!isDarkBasemap));
    }

    if (expandBtn && stageEl) {
      expandBtn.addEventListener('click', () => {
        const nextExpanded = !stageEl.classList.contains('is-expanded');
        stageEl.classList.toggle('is-expanded', nextExpanded);
        expandBtn.setAttribute('aria-pressed', String(nextExpanded));
        expandBtn.innerHTML = nextExpanded ? '&#x2921;' : '&#x2922;';
        if (radarMap) setTimeout(() => radarMap.invalidateSize(), 220);
      });
    }

    function refreshRadarLayout() {
      if (!radarMap) return;
      radarMap.invalidateSize({ animate: false });
      radarMap.setView(currentViewCenter, currentViewZoom, { animate: false });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        currentViewCenter = SK_CENTER;
        currentViewZoom = SK_ZOOM;
        if (radarMap) radarMap.setView(SK_CENTER, SK_ZOOM);
      });
    }

    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        const panel = document.getElementById('sk-radar-panel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (radarMap) setTimeout(refreshRadarLayout, 250);
      });
    }

    // Center radar when user picks a city tab in Weather Forecast Hub
    document.querySelectorAll('.aw-city-tab[data-aw-region]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const coords = HUB_COORDS[tab.dataset.awRegion];
        if (coords && radarMap) {
          currentViewCenter = [coords[0], coords[1]];
          currentViewZoom = coords[2];
          radarMap.setView(currentViewCenter, currentViewZoom);
        }
      });
    });

    // Ensure Leaflet resizes and loads all geographic tiles cleanly whenever #weather becomes visible
    const weatherSec = document.getElementById('weather');
    if (weatherSec && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => {
        if (weatherSec.classList.contains('is-active-page') && radarMap) {
          setTimeout(refreshRadarLayout, 80);
          setTimeout(() => radarMap && radarMap.invalidateSize({ animate: false }), 320);
        }
      });
      obs.observe(weatherSec, { attributes: true, attributeFilter: ['class'] });
    }
    if (typeof ResizeObserver !== 'undefined' && mapEl) {
      const ro = new ResizeObserver((entries) => {
        const rect = entries[0] && entries[0].contentRect;
        if (rect && rect.width > 40 && rect.height > 40 && radarMap) {
          radarMap.invalidateSize({ animate: false });
        }
      });
      ro.observe(mapEl);
    }
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#weather' && radarMap) {
        setTimeout(refreshRadarLayout, 100);
      }
    });

    // Render LIVE frame immediately at 0ms, then refine exact ECCC GeoMet timestamps asynchronously
    showFrame(frameIdx);
    syncLiveGeoMetCapabilities();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      init();
      initSkLiveRadar();
    }, { once: true });
  } else {
    init();
    initSkLiveRadar();
  }
})();

