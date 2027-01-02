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
      "id": "2026-12-28",
      "issueNumber": 4,
      "type": "structured",
      "publishedAt": "2027-01-01T03:24:50Z",
      "weekLabel": "Week of December 28, 2026",
      "seasonLabel": "2026/27 Crop Year · CGC Week 20 Verified · Year-End Wrap",
      "headline": "Year-End Close: ICE Canola Mar '27 $787.50/t (+$5.10), SK Diesel Eases & Dec 31 Cutoff",
      "deck": "ICE Mar '27 canola closed 2026 at $787.50/t (+$5.10/t) with PDQ SK spot $16.19–$16.54/bu, BoC FX held at official Dec 29 0.6947 (1.4394; Dec 31 afternoon 69.21¢), DTN Dec 21–25 urea eased to $634 USD/st (~$1,006 CAD/t), Kalibrate Dec 30 clear pump diesel dipped to $1.819/L Regina / $1.929/L Saskatoon with Petro-Canada Dec 31 rack at $1.386–$1.402/L ex-tax, and Dec 31 SCIC/AgriStability year-end cutoffs close today.",
      "heroCaption": "Saskatchewan Mixed-Farm Desk · ICE Mar '27 closed 2026 at $787.50/t (+$5.10/t) · PDQ SK $16.19–$16.54/bu; BoC FX 0.6947 (1.4394, Dec 29 official); DTN Dec 21–25 urea ~$1,006 CAD/t; Kalibrate Dec 30 Regina $1.819/L / Saskatoon $1.929/L · Rack $1.386–$1.402/L; 0 active ECCC SK alerts.",
      "images": {
        "version": "2026-12-28",
        "season": "Year-End 2026 · Mild Chinook Ridge & 2027 Outlook",
        "summary": {
          "path": "./assets/summary-prairie-sk.jpg?v=2026-12-28",
          "theme": "Late-December dawn aerial horizon over frost-rimmed SK quarters, grid road & grain bins",
          "alt": "Aerial-horizon photograph of frost-rimmed Saskatchewan prairie farmland quarters at late-December winter dawn with wind-carved snowdrifts curving along a gravel grid road beside spruce shelterbelts and silver grain bins"
        },
        "hero": {
          "path": "./assets/hero-prairie.jpg?v=2026-12-28",
          "theme": "Golden-hour frosted SK hopper bins & weathered timber barn over snowy wheat stubble",
          "alt": "Frosted galvanized hopper grain bins and a weathered timber barn in a Saskatchewan farmyard at golden hour overlooking snow-blanketed stubble fields and evergreen shelterbelts"
        },
        "checklist": {
          "path": "./assets/checklist-farm-desk.jpg?v=2026-12-28",
          "theme": "Year-end farmhouse table with brass grain probe, closed ledger, kraft folders & coffee",
          "alt": "Rustic oak Saskatchewan farmhouse table at late-December sunrise holding a brass grain probe, closed clothbound journal, plain kraft folders, steaming ceramic mug, and wool scarf beside a frosted window overlooking grain bins"
        },
        "weather": {
          "path": "./assets/weather-sk-outlook.jpg?v=2026-12-28",
          "theme": "Clearing late-December mild chinook ridge over plowed SW Saskatchewan gravel grid road",
          "caption": "0 Active SK Warnings · Mild Chinook Ridge (+3°C SW) & Ice-Safety Watch",
          "alt": "Clearing pale-blue winter sky and silver cirrus clouds over a plowed southwestern Saskatchewan gravel grid road lined with frosted wooden fence posts during a mild late-December chinook ridge"
        },
        "weather_news": {
          "path": "./assets/weather-weekly-news.jpg?v=2026-12-28",
          "theme": "Covered grain hopper railcars beside concrete SK inland terminal in crisp winter sun",
          "caption": "ICE Mar '27 $787.50/t · SK Diesel $1.82–$2.05/L · Dec 31 Close",
          "alt": "Long string of weathered burgundy and dark-slate covered grain hopper railcars waiting along a snow-banked Saskatchewan prairie siding beside a concrete inland grain terminal in crisp winter afternoon sunlight"
        },
        "markets": {
          "path": "./assets/markets-grain-cattle.jpg?v=2026-12-28",
          "theme": "Black Angus cattle feeding on round hay bales in snow-dusted SK corral beside hopper bins",
          "alt": "Black Angus beef cattle feeding on golden round hay bales inside a snow-dusted Saskatchewan timber corral pasture with frosted coats and galvanized hopper grain bins in the winter background"
        },
        "inputs": {
          "path": "./assets/inputs-seeding-sk.jpg?v=2026-12-28",
          "theme": "Bulk white farm fuel tanks beside frosted galvanized fertilizer cones in morning sun",
          "alt": "Plain white horizontal bulk farm fuel tanks on steel saddles next to tall frosted galvanized conical fertilizer hopper bins along a plowed gravel Saskatchewan farmyard lane at winter dawn"
        },
        "equipment": {
          "path": "./assets/equipment-iron-sk.jpg?v=2026-12-28",
          "theme": "Warm-lit SK steel equipment shed with tracked combine & draper header in low winter sun",
          "alt": "Warm-lit Saskatchewan steel equipment shed interior showing a tracked dark-green and charcoal combine harvester beside a detached draper header with golden low winter sunlight streaming through an open bay door"
        },
        "grants": {
          "path": "./assets/grants-policy-sk.jpg?v=2026-12-28",
          "theme": "Snow-ringed SK farm dugout, solar winter watering post & timber cross-fencing at golden hour",
          "alt": "Snow-ringed Saskatchewan farm dugout and frozen prairie wetland bordered by frosted willow and spruce shelterbelts with a solar winter livestock watering post and timber cross-fencing at late-afternoon golden hour"
        },
        "events": {
          "path": "./assets/events-agshow-sk.jpg?v=2026-12-28",
          "theme": "Winter dusk approach road to glowing glass-and-steel SK agricultural exhibition hall",
          "alt": "Freshly plowed snow-lined prairie approach road at winter dusk leading toward the warm golden illuminated glass-and-steel facade of a modern Saskatchewan agricultural exhibition hall surrounded by spruce trees"
        },
        "websites": {
          "path": "./assets/websites-portals-sk.jpg?v=2026-12-28",
          "theme": "Farm shop window bench with closed laptop, steel caliper, leather glove & brass compass",
          "alt": "Tidy Saskatchewan farm shop window workbench in crisp winter morning light holding a closed matte-silver laptop, steel caliper, leather work glove, brass compass, and porcelain mug overlooking snowy grain bins"
        }
      }
    },
    "issue_date": "2026-12-28",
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
      "asOf": "2026-12-23",
      "sourceLabel": "Bank of Canada Prime",
      "sourceUrl": "https://www.bankofcanada.ca/rates/banking-and-financial-statistics/posted-interest-rates-offered-by-chartered-banks/"
    },
    "cad_usd": {
      "usdPerCad": 0.6947,
      "cadPerUsd": 1.4394,
      "asOf": "2026-12-29",
      "sourceLabel": "Bank of Canada FX",
      "sourceUrl": "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/"
    },
    "ice_canola_par": {
      "contract": "Mar '27 (RSH27)",
      "futuresCadTonne": 787.5,
      "futuresCadBu": 17.86,
      "changePct": "+0.65%",
      "skSpotLowBu": 16.19,
      "skSpotHighBu": 16.54,
      "skSpotMidBu": 16.37,
      "asOf": "2026-12-31",
      "sourceLabel": "ICE Futures / Western Producer",
      "sourceUrl": "https://www.producer.com/market-update/ice-closing-review-canola-rises-with-veg-oils-crude-oil/"
    },
    "sk_diesel": {
      "retailCadLitre": 1.94,
      "guideFarmCadLitre": 1.257,
      "asOf": "2026-12-30",
      "note": "Kalibrate Dec 30 daily clear pump survey (incl. taxes): Regina $1.819/L (-0.4¢), Saskatoon $1.929/L (-1.1¢), Moose Jaw $1.982/L (-0.7¢), Prince Albert $2.047/L (flat); 4-city avg $1.944/L (Lloydminster $1.816/L, flat). Separate ex-tax wholesale: Petro-Canada Dec 31 SK rack ULS diesel Regina $1.386/L, Saskatoon $1.402/L (-5.0¢ vs Dec 29; transitioning to email-only Jan 14, 2027); NRCan Dec 15 Canada wholesale $1.61/L. Est. marked farm diesel ~$1.67–$1.90/L (-15¢/L SK exemption).",
      "sourceLabel": "Kalibrate Dec 30 / Petro-Can",
      "sourceUrl": "https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm"
    },
    "weather_alerts": {
      "active": false,
      "badge": "No Active SK Warnings",
      "severity": "success",
      "asOf": "2026-12-31",
      "headline": "Seasonable Mild New Year's Transition Across SK — Zero Active ECCC Alerts",
      "triggerSummary": "ECCC SK Clear (0 Warnings) · Thu -3°C to -4°C · Weekend Mild 0°C to +2°C · Light Flurries",
      "summary": "Updated Dec 31: Saskatchewan enters New Year's Eve and New Year's Day under mostly cloudy, seasonable skies with light evening flurries (<1 cm) and a mild weekend warm-up reaching 0°C to +2°C by Sunday. Watch SE winds gusting 35–50 km/h Saturday across open corridors and thin ice on spring-fed lakes.",
      "sourceLabel": "Env. Canada SK",
      "sourceUrl": "https://weather.gc.ca/?alertTableFilterProv=SK"
    },
    "macroTicker": [
      {
        "label": "BoC Policy / Prime",
        "value": "2.75% / 4.95%",
        "note": "Prime 4.95% verified Dec 23 · Operating LOC 5.45% (next BoC Jan 27)",
        "tone": "warning",
        "sourceLabel": "Bank of Canada",
        "sourceUrl": "https://www.bankofcanada.ca/rates/banking-and-financial-statistics/posted-interest-rates-offered-by-chartered-banks/",
        "liveKey": "boc_policy"
      },
      {
        "label": "CAD / USD (BoC Dec 29)",
        "value": "0.6947 (1.4394)",
        "note": "Official Dec 29 daily average (down from 0.6974 / 1.4339 Dec 24)",
        "tone": "success",
        "sourceLabel": "Bank of Canada FX",
        "sourceUrl": "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/",
        "liveKey": "cad_usd"
      },
      {
        "label": "ICE Canola (Dec 31) / PDQ SK",
        "value": "$787.50/t · $16.19–$16.54/bu",
        "note": "Mar '27 reported close (+$5.10/t Dec 31) · Jul $802.40/t (+$7.60)",
        "tone": "success",
        "sourceLabel": "Western Producer",
        "sourceUrl": "https://www.producer.com/market-update/ice-closing-review-canola-rises-with-veg-oils-crude-oil/",
        "liveKey": null
      },
      {
        "label": "SK Retail Diesel (Dec 30)",
        "value": "$1.82–$2.05/L clear",
        "note": "Regina $1.819 (-0.4¢) · Saskatoon $1.929 (-1.1¢) · Rack $1.39–$1.40 ex-tax",
        "tone": "success",
        "sourceLabel": "Kalibrate Dec 30",
        "sourceUrl": "https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm",
        "liveKey": null
      },
      {
        "label": "DTN Urea / MAP (Dec 25 · Dec 29 FX)",
        "value": "~$1,006 / ~$1,591 CAD/t",
        "note": "Urea $634 USD/st (-$2) · MAP $1,003 USD/st · Dec 29 FX",
        "tone": "neutral",
        "sourceLabel": "DTN Dec 30",
        "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
        "liveKey": null
      },
      {
        "label": "SCIC LPI & Year-End Cutoff",
        "value": "Dec 31 Year-End Close",
        "note": "Confirm SCIC & AgriStability before Dec 31 close · LPI Jun Fed $306",
        "tone": "error",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance",
        "liveKey": null
      }
    ],
    "topFive": [
      {
        "num": 1,
        "tag": "Year-End Urgent",
        "title": "Year-End Dec 31 Close: SCIC Premiums, AgriStability Fees & Tax Cutoff",
        "summary": "Dec 31 closes the 2026 calendar year — confirm SCIC Crop Insurance premiums (no-interest Dec 31 cutoff), 2026 AgriStability fees with penalty (verified on scic.ca), APP 0% cash advances, and calendar-year tax prepays or CCA machinery invoices before holiday bank cutoffs close.",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "num": 2,
        "tag": "StatCan Record",
        "title": "November Canola Crush Hits Record 1.188 MMT (+12.7% YoY); YTD Reaches 4.79 MMT",
        "summary": "StatCan (released Dec 24) reports processors crushed 1,187,823 t of canola in November — up 4.9% from October and 12.7% YoY, yielding 504,966 t oil and 692,181 t meal — the 9th consecutive month above 1 MMT. 2026/27 YTD crush climbed to 4.79 MMT (~800,000 t ahead of 3.99 MMT last year), underpinning AAFC's tight 1.707 MMT stocks.",
        "sourceLabel": "StatCan Daily Dec 24",
        "sourceUrl": "https://www150.statcan.gc.ca/n1/daily-quotidien/261224/dq261224c-eng.htm"
      },
      {
        "num": 3,
        "tag": "Fuel & Rack",
        "title": "SK Pump Diesel Dips to $1.819–$2.047/L (Dec 30); Petro-Canada Rack Falls to $1.386–$1.402/L",
        "summary": "Kalibrate's Dec 30 daily clear pump survey shows Regina at $1.819/L (-0.4¢), Saskatoon $1.929/L (-1.1¢), and Moose Jaw $1.982/L (-0.7¢), with Prince Albert steady at $2.047/L. Ex-tax wholesale Petro-Canada Dec 31 SK rack fell 5.0¢ to $1.386/L (Regina) and $1.402/L (Saskatoon). Note: Petro-Canada ends public web rack postings Jan 14, 2027 (email-only).",
        "sourceLabel": "Kalibrate / Petro-Canada",
        "sourceUrl": "https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm"
      },
      {
        "num": 4,
        "tag": "Grain & Pulses",
        "title": "ICE Mar '27 Finishes 2026 at $787.50/t (+$5.10); PDQ SK Spot Canola $16.19–$16.54/bu",
        "summary": "ICE canola rose across all contracts Dec 31 (Mar $787.50 +$5.10/t, May $796.70 +$6.10, Jul $802.40 +$7.60, Nov $771.00 +$5.60) alongside firmer veg oils and crude oil, as China kept 14.9% seed / 100% oil tariffs and extended the meal tariff suspension to Dec 31, 2028. PDQ SK spot canola settled $16.19–$16.54/bu (Jul $16.89–$17.25/bu); holiday CGC wk ended Dec 27 posted 19.5 kt exports and 141.8 kt domestic use.",
        "sourceLabel": "Western Producer Dec 31",
        "sourceUrl": "https://www.producer.com/market-update/ice-closing-review-canola-rises-with-veg-oils-crude-oil/"
      },
      {
        "num": 5,
        "tag": "Cattle & Policy",
        "title": "US Jul–Nov Placements Down -9%; New US Farm Bill Beef Label Rule Exempts Live Cattle",
        "summary": "ABP Daily Dec 24 confirms quiet Western direct trade (delivery week of Jan 4) and highlights the Dec 23 US Farm Bill rule: beef slaughtered in Canada and shipped to the US requires labeling, while live cattle shipped south for US slaughter fall outside it. US Jul–Nov placements fell to 8.219M hd (vs 9.032M yr ago), supporting tighter Q2 2027 fed supplies; Dec 23 SKMan LPI-Feeder hits $436–$444.",
        "sourceLabel": "WP / ABP Daily",
        "sourceUrl": "https://www.producer.com/daily/year-end-canadian-cattle-market-sends-signals-for-2027/"
      }
    ],
    "weeklyCalls": [
      {
        "topic": "Year-End & Tax",
        "focus": "SCIC / AgriStability / CCA",
        "badge": "Act Now",
        "action": "Finalize Dec 31 Cutoffs",
        "tone": "error",
        "trigger": "Dec 31 Year-End Close · Prime 4.95% · BoC FX 1.4394",
        "why": "Dec 31 closes the 2026 calendar year. Confirm SCIC premiums without interest, clear 2026 AgriStability fees with penalty, review APP 0% advances, and confirm eligible equipment is available-for-use by Dec 31 (ITA s. 13(26)–(27)) with your CPA.",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "topic": "Canola Marketing",
        "focus": "Record Crush & PDQ Carry",
        "badge": "Carry Spread",
        "action": "Historical/Forward Bid Range: $16.90–$17.15 Jul",
        "tone": "success",
        "trigger": "Nov Crush 1.188 MMT · ICE Mar $787.50/t (Dec 31) · Jul PDQ $16.89–$17.25",
        "why": "ICE Mar '27 ended 2026 up +$5.10/t with Jul '27 at $802.40/t while China extended the canola meal tariff suspension to Dec 31, 2028. Holiday CGC exports slowed to 19.5 kt (wk ended Dec 27). Compare reported spring/summer forward bids against ~5.45% LOC carry cost.",
        "sourceLabel": "StatCan Daily Dec 24",
        "sourceUrl": "https://www150.statcan.gc.ca/n1/daily-quotidien/261224/dq261224c-eng.htm"
      },
      {
        "topic": "Inputs & Fuel",
        "focus": "Rack Diesel & Soil-Test P",
        "badge": "Rack Dip Watch",
        "action": "Quote Bulk Marked Fuel & 0–24\" Tests",
        "tone": "warning",
        "trigger": "Petro-Can Rack $1.39–$1.40/L · Regina Pump $1.819/L · Urea ~$1,006/t",
        "why": "Petro-Canada SK rack fell 5.0¢ to $1.386–$1.402/L ex-tax Dec 31 and Regina/Saskatoon clear pump eased to $1.819–$1.929/L — quote bulk marked diesel before January cold returns. Follow Dr. Rigas Karamanos's advice: sample 2026 wet/flooded zones 0–24\" separately before locking full-rate P/N.",
        "sourceLabel": "Kalibrate Dec 30",
        "sourceUrl": "https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm"
      },
      {
        "topic": "Cattle & LPI",
        "focus": "Spring 2027 Feeder Margin",
        "badge": "Review Floors",
        "action": "Track Dec 23 LPI Floors & Q2 Tightness",
        "tone": "primary",
        "trigger": "SKMan LPI-Feeder $436 Mar / $438 May / $444 Sep · LPI-Fed $306 Jun",
        "why": "With auction barns reopening mid-January and US Jul–Nov placements down 9% YoY, Q2 2027 fed supplies tighten sharply. Compare preconditioned calf premiums (Dec 18 TEAM 1,000 lb Apr del $439/cwt) against updated Dec 23 SCIC LPI floors.",
        "sourceLabel": "ABP / LPI Dec 23",
        "sourceUrl": "https://abpdaily.com/cattle-report/"
      }
    ],
    "weather": {
      "alertTitle": "Seasonable Mild New Year's Transition Across SK — Zero Active ECCC Alerts (Dec 31)",
      "alertBody": "As of Dec 31, Saskatchewan holds steady under mild winter air into New Year's Day (highs near -3°C to -4°C, lows -7°C to -11°C) with light evening flurries (<1 cm). Temperatures moderate toward 0°C Saturday and +2°C Sunday before scattered Monday flurries. Gusty SE winds (35–50 km/h) develop Saturday afternoon.",
      "farmActions": [
        "Clear compacted snowdrifts from bin hopper doors, cattle windbreak exits, and fuel tanks during calm near-zero highs.",
        "Check livestock waterers, troughs, and crusted pastures daily as SW freeze-thaw (+3°C day / -5°C night) can glaze bowls.",
        "Keep heavy machinery off dugouts, sloughs, and spring-fed lakes — local authorities warn mild temps weaken ice thickness.",
        "Check bin eaves and aeration vents so midday solar warmth doesn't drip melt moisture into dry grain ahead of January cold."
      ],
      "regions": [
        {
          "name": "Southwest (Swift Current / Maple Creek)",
          "zone": "brown",
          "zoneLabel": "Brown Soil Zone",
          "range": "Thu -2°C / -9°C (partly sunny) → Fri -2°C / -6°C (mostly cloudy, eve flurries) → Sat +1°C / -4°C (breezy SE) → Sun +2°C / -3°C (chance light snow) → Mon +1°C / -5°C (flurries)",
          "impact": "Mild New Year's weekend reaching above freezing; favourable for winter yard chores and hay hauling — monitor overnight black ice.",
          "sourceLabel": "Env. Canada SK",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=50.288,-107.794"
        },
        {
          "name": "Central (Saskatoon / North Battleford)",
          "zone": "dark_brown",
          "zoneLabel": "Dark Brown Soil Zone",
          "range": "Thu -3°C / -11°C (partly sunny, 30% flurries) → Fri -4°C / -7°C (mostly cloudy, eve flurries) → Sat 0°C / -5°C (SE gusts 50 km/h) → Sun +2°C / -4°C (30% light snow) → Mon +1°C / -6°C (40% flurries)",
          "impact": "Comfortable daytime shop/yard window through Sunday; watch Saturday SE wind gusts around grain doors and cattle windbreaks.",
          "sourceLabel": "Env. Canada SK",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=52.131,-106.660"
        },
        {
          "name": "South-Central & SE (Regina / Moose Jaw)",
          "zone": "dark_brown",
          "zoneLabel": "Dark Brown / SE Transition",
          "range": "Thu -3°C / -11°C (20% flurries/freezing drizzle) → Fri -4°C / -7°C (40% eve flurries, <1 cm) → Sat 0°C / -5°C (SE 20–35, gusts 50 km/h) → Sun +2°C / -4°C (30% light snow) → Mon +1°C / -5°C (40% flurries)",
          "impact": "Trace New Year's Eve freezing drizzle risk clears Friday; strong SE Saturday gusts may drift loose snow across rural roads.",
          "sourceLabel": "Env. Canada SK",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=50.448,-104.616"
        },
        {
          "name": "East & Northeast (Yorkton / Prince Albert)",
          "zone": "black",
          "zoneLabel": "Black Soil Zone",
          "range": "Thu -4°C / -11°C (mostly cloudy) → Fri -4°C / -7°C (eve flurries <1 cm) → Sat 0°C / -5°C (SE gusts 45–50 km/h) → Sun +1°C / -4°C (30% light snow) → Mon 0°C / -6°C (flurries)",
          "impact": "Snowpack holds firm with mild weekend highs; inspect livestock waterers and calf bedding ahead of light weekend snow.",
          "sourceLabel": "Env. Canada SK",
          "sourceUrl": "https://weather.gc.ca/en/location/index.html?coords=53.203,-105.753"
        }
      ],
      "seasonal": {
        "ensoTitle": "2026–27 Winter Outlook: El Niño Advisory Active (NOAA CPC Dec 10 / Dec 21)",
        "ensoBody": "NOAA CPC maintains an active El Niño Advisory through winter 2026–27. Consistent with AAFC climate guidance, warmer Pacific anomalies heighten Saskatchewan freeze-thaw and mid-winter rain risks that can thin dugout-runoff snowpack even between cold snaps.",
        "moistureTitle": "Soil Moisture Carry-In & 2027 Spring Watch (AAFC Drought Monitor & SK Final Crop Report)",
        "moistureBody": "83% of SK cropland topsoil entered winter with adequate moisture (only 11% short, 1% very short). Fresh Dec 21–22 snowpack bolstered stubble trapping across central/southern SK; plan early FRWIP 50% water infrastructure applications for spring.",
        "ensoLabel": "NOAA CPC ENSO",
        "ensoUrl": "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml",
        "moistureLabel": "SK Drought Plan",
        "moistureUrl": "https://publications.saskatchewan.ca/#/products/113089"
      },
      "alertUrl": "https://weather.gc.ca/?alertTableFilterProv=SK",
      "forecastUrl": "https://weather.gc.ca/forecast/canada/index_e.html?id=SK"
    },
    "inputBaselines": {
      "note": "DTN Retail Fertilizer Index (Dec 21–25 survey published Dec 30) converted to CAD/tonne using official Dec 29 BoC FX (1.4394) × 1.10231. Diesel lines separate Kalibrate Dec 30 clear retail pump, Petro-Canada Dec 31 ex-tax rack, NRCan Dec 15 wholesale, and est. marked farm diesel.",
      "fertilizers": [
        {
          "nutrient": "Urea (46-0-0)",
          "usdShortTon": "$634 USD/st ($0.69 USD/lb N)",
          "estCadTonne": "~$1,006 CAD/t (~$0.99 CAD/lb N)",
          "yoy": "+12% YoY (slightly lower MoM)",
          "tone": "success",
          "expectation": "Down from $636 USD/st prior wk ($656 Nov); best dry-N benchmark before spring logistics tighten.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
          "asOf": "Dec 25, 2026 (Dec 29 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-25"
        },
        {
          "nutrient": "Anhydrous Ammonia (82-0-0)",
          "usdShortTon": "$1,003 USD/st ($0.61 USD/lb N)",
          "estCadTonne": "~$1,591 CAD/t (~$0.88 CAD/lb N)",
          "yoy": "+16% YoY (slightly lower MoM)",
          "tone": "warning",
          "expectation": "Lowest $/lb N in DTN index ($0.61 USD / ~$0.88 CAD per lb N); down -$7 USD/st vs prior week.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
          "asOf": "Dec 25, 2026 (Dec 29 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-25"
        },
        {
          "nutrient": "MAP Phosphate (11-52-0)",
          "usdShortTon": "$1,003 USD/ton",
          "estCadTonne": "~$1,591 CAD/t",
          "yoy": "+14% YoY (slightly lower MoM)",
          "tone": "error",
          "expectation": "Remains tight on curtailed global runs (-$2 USD/st WoW); trim excess rates where soil-test P allows.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
          "asOf": "Dec 25, 2026 (Dec 29 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-25"
        },
        {
          "nutrient": "DAP Phosphate (18-46-0)",
          "usdShortTon": "$937 USD/ton",
          "estCadTonne": "~$1,487 CAD/t",
          "yoy": "+8% YoY (slightly lower MoM)",
          "tone": "warning",
          "expectation": "Down -$5 USD/st WoW; compare starter P banding vs. broadcast.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
          "asOf": "Dec 25, 2026 (Dec 29 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-25"
        },
        {
          "nutrient": "Potash MOP (0-0-60)",
          "usdShortTon": "$507 USD/ton",
          "estCadTonne": "~$804 CAD/t",
          "yoy": "+5% YoY (slightly lower MoM)",
          "tone": "neutral",
          "expectation": "Most affordable major macronutrient; SK-mined supply remains steady.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
          "asOf": "Dec 25, 2026 (Dec 29 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-25"
        },
        {
          "nutrient": "UAN28 / UAN32 Liquid",
          "usdShortTon": "$429 / $486 USD/st",
          "estCadTonne": "~$681 / ~$771 CAD/t (~$1.10 CAD/lb N)",
          "yoy": "+5% / +4% YoY ($0.76–$0.77 USD/lb N)",
          "tone": "neutral",
          "expectation": "Liquid N held steady-to-slightly firmer MoM; compare against Feb 3 SWEAP split-N rebate economics.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
          "asOf": "Dec 25, 2026 (Dec 29 FX)",
          "sourceTier": "U.S. Retail Index (FX Est.)",
          "sourceTierTone": "warning",
          "freshnessStatus": "ESTIMATED",
          "observedDate": "2026-12-25"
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
          "value": "Est. Marked ~$1.67–$1.90/L (Clear $1.82–$2.05)",
          "note": "Kalibrate Dec 30 clear retail (Regina $1.819, Saskatoon $1.929, Moose Jaw $1.982, PA $2.047/L) minus 15¢/L SK farm exemption; separate ex-tax wholesale: Petro-Canada Dec 31 SK rack $1.386–$1.402/L, NRCan Dec 15 Canada wholesale $1.61/L.",
          "sourceLabel": "Kalibrate Dec 30 / SK Tax",
          "sourceUrl": "https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm"
        },
        {
          "label": "Operating Credit",
          "value": "~4.95% Big-Bank Prime",
          "note": "+25 bps Dec 9 vs 0% APP Cash Advance ($250k non-canola / $500k canola).",
          "sourceLabel": "BoC Policy Rate",
          "sourceUrl": "https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/"
        }
      ],
      "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28",
      "skGuideUrl": "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner"
    },
    "cropBudgets": {
      "ureaCadTonne": 1006,
      "mapCadTonne": 1591,
      "crops": [
        {
          "id": "canola",
          "name": "Canola",
          "unit": "bu",
          "currentBid": 16.36,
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
          "currentBid": 8.37,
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
          "currentBid": 16.5,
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
          "currentBid": 10.39,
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
          "currentBid": 0.22,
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
      "benchmarkAsOf": "2026-12-25",
      "benchmarkNote": "2026 SK Crop Planning Guide base costs paired with Dec 21–25, 2026 DTN FX-converted fertilizer baselines (Urea ~$1,006 CAD/t, MAP ~$1,591 CAD/t at Dec 29 BoC FX 1.4394)."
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
          "text": "Jan 12, 2027 — Pilot Butte / Regina Mid-Monthly Vehicles & Equipment Auction",
          "sourceLabel": "McDougall Auctioneers",
          "sourceUrl": "https://mcdougallauction.com/"
        },
        {
          "text": "Jan 19, 2027 — Saskatoon Timed Online Weekly Equipment & Industrial Sale",
          "sourceLabel": "Global Auction Guide",
          "sourceUrl": "https://www.globalauctionguide.com/saskatchewan-auctions/saskatoon-weekly-auction-sale-28454.html"
        },
        {
          "text": "Feb–Mar 2027 — Ritchie Bros. / Kramer Spring SK Farm Auctions (North Battleford, Melfort, Saskatoon, Regina, Rockglen & Leader)",
          "sourceLabel": "Ritchie Bros. Ag",
          "sourceUrl": "https://www.rbauction.com/heavy-equipment-auctions"
        },
        {
          "text": "Apr 1, 2027 — Rush Lake, SK Farm Equipment Auction (Kramer / Ritchie Bros.)",
          "sourceLabel": "Kramer Auctions",
          "sourceUrl": "http://www.kramerauction.ca/auctions/equipment/index_rba.php?pn=2"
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
        "category": "Tax & Insurance",
        "title": "Confirm SCIC Premium & AgriStability Payments (2 Days Left)",
        "detail": "Pay 2026 SCIC Crop Insurance premiums (no-interest Dec 31 cutoff) and AgriStability fees with penalty (verified on scic.ca).",
        "actionLabel": "SCIC Portal",
        "actionUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "id": "m2",
        "day": "Mon",
        "category": "Livestock",
        "title": "Review Dec 23 SCIC LPI Floors & US Farm Bill Beef Label Rule",
        "detail": "Verify updated Dec 23 LPI index (Mar 22 Fed $288 / Feeder $436 SKMan; Jun 14 Fed $306; Sep 6 Feeder $444 SKMan) & live-cattle export exemption.",
        "actionLabel": "ABP / LPI Index",
        "actionUrl": "https://abpdaily.com/cattle-report/"
      },
      {
        "id": "t1",
        "day": "Tue",
        "category": "Grain",
        "title": "Set Jul '27 Canola Targets Post-AAFC Cut & Check Pea AOG Bids",
        "detail": "Compare SK PDQ Jul canola ($16.85–$17.20/bu) and Rayglen new-crop AOG yellow peas ($10.50–$11.00 EC/SE SK).",
        "actionLabel": "Rayglen Dec 23",
        "actionUrl": "https://www.rayglen.com/grain-news/"
      },
      {
        "id": "t2",
        "day": "Tue",
        "category": "Yard & Weather",
        "title": "Clear Bin Doors & Check Water Bowls During Mid-Week Thaw",
        "detail": "Use +1°C to +4°C SW highs (or -1°C Central) to clear snowdrifts around hopper chutes, fuel tanks, and winter waterers.",
        "actionLabel": "Env. Canada SK",
        "actionUrl": "https://weather.gc.ca/?alertTableFilterProv=SK"
      },
      {
        "id": "w1",
        "day": "Wed",
        "category": "Inputs",
        "title": "Quote Bulk Purple Diesel (~$1.39–$1.40 Rack) & Plan 0–24\" Wet-Zone Soil Tests",
        "detail": "Petro-Can SK rack hit $1.386–$1.402/L ex-tax & Kalibrate Regina pump $1.819/L; sample flooded 2026 zones 0–24\" separately for 2027 N/P rates.",
        "actionLabel": "Kalibrate Dec 29",
        "actionUrl": "https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm"
      },
      {
        "id": "th1",
        "day": "Thu",
        "category": "Year-End",
        "title": "Dec 31 Deadline: File Tax Prepays, CCA Available-for-Use & APP Check",
        "detail": "Ensure all calendar-year farm expenses, input prepays, and 2026 equipment available-for-use status (ITA s. 13(26)–(27)) with your CPA.",
        "actionLabel": "SCIC Calendar",
        "actionUrl": "https://www.scic.ca/calendar/calendars/crop-insurance"
      },
      {
        "id": "f1",
        "day": "Fri",
        "category": "Planning",
        "title": "Book Free Producer Registration for Sask Crops Forum (Jan 12–13)",
        "detail": "Reserve hotels/passes for Crop Production Week Early AGMs (Jan 8–9), Sask Crops Forum & WCCPS (Jan 12–14) in Saskatoon.",
        "actionLabel": "WCCPS Info",
        "actionUrl": "https://www.cropproductionshow.com/"
      },
      {
        "id": "f2",
        "day": "Fri",
        "category": "Seed & Grain",
        "title": "Test 2027 Seed Germination & Barley Bushel Weight",
        "detail": "Rayglen flags variable barley test weights and recommends early germination checks on 2026-harvested pulse & cereal seed lots.",
        "actionLabel": "Rayglen Dec 23",
        "actionUrl": "https://www.rayglen.com/grain-news/"
      }
    ],
    "crops": {
      "statcanNote": "StatCan Nov 2026 crush (released Dec 24): record 1,187,823 t canola (+12.7% YoY; 4.79 MMT YTD, +800 kt YoY). CGC holiday week ended Dec 27 canola exports 19,500 t (prev wk 135,500 t) and domestic use 141,800 t (prev wk 289,900 t). AAFC Dec 18 S&D: canola 20.290 MMT crop, exports 6.300 MMT, crush 14.301 MMT, stocks 1.707 MMT (-10% YoY). ICE Canola Mar '27 official Dec 31 close: $787.50/t (+$5.10/t).",
      "rows": [
        {
          "crop": "Canola (#1 Canada)",
          "bid": "PDQ SK Spot $16.19–$16.54/bu ($714–$729/t) · May $16.75–$17.06 · Jul $16.89–$17.25",
          "asOf": "Dec 31, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "ICE Mar '27 settled $787.50/t (+$5.10/t Dec 31; May $796.70 +$6.10, Jul $802.40 +$7.60); China retains 14.9% seed / 100% oil tariffs while extending meal tariff suspension to Dec 31, 2028. Sep/Oct new-crop SK bids $15.43–$15.99/bu.",
          "officialRef": "StatCan Nov record 1.188 MMT crush (4.79 MMT YTD); AAFC Dec 18 ending stocks 1.707 MMT (-10% YoY); CGC holiday wk ended Dec 27 exports 19.5 kt & domestic use 141.8 kt.",
          "advice": "Mar '27 finished 2026 firm at $787.50/t; reported Jul forward bid range $16.95–$17.25/bu.",
          "signal": "Carry Spread",
          "tone": "success",
          "sourceLabel": "PDQ / WP Dec 31",
          "sourceUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-31/"
        },
        {
          "crop": "Spring Wheat (1 CWRS 13.5%)",
          "bid": "PDQ SK $290.77–$313.08/t ($7.91–$8.52/bu) · CPSR 11.5% $6.50–$6.91/bu",
          "asOf": "Dec 31, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "Marginal year-end softening vs Dec 29 (NW/NE CPSR from Dec 30 PDQ; MGEX Mar HRS 612.25¢/bu -5.75¢ Dec 31); Rayglen quotes $8.00–$8.25/bu CWRS & $7.50/bu CPSR Apr–May Central SK.",
          "officialRef": "AAFC Dec 18 lifted all-wheat exports to 29.250 MMT (+300 kt); Black Sea port strikes Dec 22–23 underpin risk.",
          "advice": "Firm export pace (>10% ahead of 2025) supports milling bids; 13.5%+ protein spreads remain notable on spring delivery slots.",
          "signal": "Steady / Soft Basis",
          "tone": "neutral",
          "sourceLabel": "PDQ / WP Dec 31",
          "sourceUrl": "https://www.producer.com/market-update/daily-grain-prices-in-western-canada-122/"
        },
        {
          "crop": "Durum (1 CWAD 13.0%)",
          "bid": "PDQ SK $287.45–$290.97/t ($7.82–$7.92/bu) · Summer #1 $9.00+ FOB",
          "asOf": "Dec 30, 2026",
          "sourceTier": "Producer Commission Index",
          "sourceTierTone": "success",
          "basisNote": "Flat/firm +$0.10 to +$0.20/t vs Dec 23 across SW/NW/SE SK; Rayglen notes shipments ~5% behind last year while #1 summer bids hit $9.00/bu FOB.",
          "officialRef": "AAFC Dec 18 raised 2026/27 durum carryout to 1.800 MMT (vs 1.102 MMT last year) on 7.326 MMT crop.",
          "advice": "Reported spring/summer #1 CWAD bids sit near $9.00/bu FOB vs. $6.00–$6.25/bu FOB reported for off-spec feed durum.",
          "signal": "Summer Deferral",
          "tone": "warning",
          "sourceLabel": "PDQ / WP Dec 30",
          "sourceUrl": "https://www.producer.com/market-update/daily-grain-prices-in-western-canada-121/"
        },
        {
          "crop": "Yellow & Green Peas (#2)",
          "bid": "PDQ Yellow $10.20–$10.51/bu · Rayglen Spot $10.50 FOB · New-Crop AOG $10.50–$11.00",
          "asOf": "Dec 29 / Dec 23, 2026",
          "sourceTier": "Commission & SK Broker",
          "sourceTierTone": "success",
          "basisNote": "PDQ SK #2 yellow peas steady at $374.81–$386.04/t ($10.20–$10.51/bu) Dec 29; Rayglen Dec 23 green peas $9.50/bu spot ($10.25–$10.50/bu AOG WC SK), Maple ~$9.50/bu.",
          "officialRef": "AAFC Dec 18 lowered 2026/27 dry pea ending stocks to 0.915 MMT (from 1.010 MMT Nov).",
          "advice": "Reported 2027 AOG bids ($10.50–$11.00 EC/SE yellow, $10.25–$10.50 WC green) currently sit above spot cash bids.",
          "signal": "AOG Premium",
          "tone": "success",
          "sourceLabel": "Rayglen Dec 23",
          "sourceUrl": "https://www.rayglen.com/grain-news/"
        },
        {
          "crop": "Brown Flax (#1 CW)",
          "bid": "Rayglen #1 Brown Flax $16.00–$17.00/bu FOB farm · Yellow ~$19.00 limited",
          "asOf": "Dec 23, 2026",
          "sourceTier": "Licensed SK Broker",
          "sourceTierTone": "primary",
          "basisNote": "Holding pattern into year-end; some stronger delivered bids for later spring movement, new-crop bids expected mid-January.",
          "officialRef": "AAFC Dec 18 raised 2026/27 flax carryout slightly to 0.240 MMT (0.415 MMT crop).",
          "advice": "Reported spring/summer #1 brown flax bids sit near $16.00–$17.00/bu FOB; yellow flax (~$19.00/bu) sees thinner holiday trade.",
          "signal": "Rangebound / Targets",
          "tone": "neutral",
          "sourceLabel": "Rayglen Dec 23",
          "sourceUrl": "https://www.rayglen.com/grain-news/"
        },
        {
          "crop": "Feed & Malt Barley",
          "bid": "Sideways · Prior SK Feed Ref $5.00–$5.25/bu FOB (light barley discounted)",
          "asOf": "Dec 23, 2026",
          "sourceTier": "Licensed SK Broker",
          "sourceTierTone": "primary",
          "basisNote": "Rayglen notes sideways trade & ample feed supplies; fresh snow may lift bunk demand while reduced USDA corn exports cap rallies.",
          "officialRef": "AAFC Dec 18 placed Canada barley crop at 10.594 MMT and ending stocks up to 1.400 MMT (+460 kt YoY).",
          "advice": "Verify bushel weight before pricing light barley; test malting eligibility first before committing to feed.",
          "signal": "Ample Supply",
          "tone": "warning",
          "sourceLabel": "Rayglen Dec 23",
          "sourceUrl": "https://www.rayglen.com/grain-news/"
        },
        {
          "crop": "Lentils, Oats, Mustard & Chickpeas",
          "bid": "LGL #2 $0.30/lb (#1 $0.32) del · Oats $4.50–$5.00 del · Y. Mustard $0.40–$0.41",
          "asOf": "Dec 23, 2026",
          "sourceTier": "Licensed SK Broker",
          "sourceTierTone": "primary",
          "basisNote": "Red lentils capped at $0.24/lb del; SGL #1 $0.25/lb del; Desi chickpea new-crop $0.30/lb AOG (Kabuli #2 $0.29–$0.30); Canaryseed flat $0.20/lb; New-crop oats $4.00/bu del.",
          "officialRef": "India Rabi chickpea seeding down & strong green lentil demand vs. large Australian red lentil crop (AAFC stocks 1.245 MMT).",
          "advice": "Large green lentils hold firmer reported bids ($0.30–$0.32/lb del) than reds ($0.24/lb del); early seed germination testing helps 2027 planning.",
          "signal": "LGL & Desi Strength",
          "tone": "primary",
          "sourceLabel": "Rayglen Dec 23",
          "sourceUrl": "https://www.rayglen.com/grain-news/"
        }
      ],
      "carryPresets": [
        {
          "label": "SW SK PDQ Canola (Spot→May)",
          "spot": 16.44,
          "deferred": 16.98,
          "months": 5
        },
        {
          "label": "SE SK PDQ Canola (Spot→May)",
          "spot": 16.54,
          "deferred": 17.06,
          "months": 5
        },
        {
          "label": "NW SK PDQ Canola (Spot→May)",
          "spot": 16.19,
          "deferred": 16.76,
          "months": 5
        },
        {
          "label": "NE SK PDQ Canola (Spot→Jul)",
          "spot": 16.28,
          "deferred": 17.07,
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
        "Track elevator forward-bid sheets as markets reopen post-New Year's (closed Fri Jan 1); ICE Mar '27 closed Dec 31 at $787.50/t (+$5.10/t; Jul $802.40 +$7.60/t) with Jul PDQ SK up to $17.25/bu.",
        "At ~4.95% big-bank prime (5.45% Operating LOC), holding $16.36/bu canola costs ~$0.074/bu/mo in interest plus ~$0.04/bu bin/aeration (~$0.11/bu/mo). Compare PDQ deferred carry spreads against monthly carry cost and 0% APP eligibility in the Carry Calculator below.",
        "Track official BoC CAD/USD (0.6947 / 1.4394 Dec 29 official; Dec 31 afternoon ~69.21¢) alongside record domestic crush pace (1.188 MMT Nov; 4.79 MMT YTD) when judging SK basis."
      ],
      "statcanUrl": "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3210007701",
      "aafcUrl": "https://www.producer.com/daily/canola-export-forecast-cut-in-latest-agriculture-canada-estimates/",
      "iceUrl": "https://www.producer.com/market-update/ice-closing-review-canola-rises-with-veg-oils-crude-oil/",
      "pdqDailyUrl": "https://www.producer.com/market-update/daily-grain-prices-in-western-canada-122/",
      "pdqCanolaUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-31/",
      "iceFutures": {
        "asOf": "Dec 31, 2026 (Reported Close)",
        "sourceLabel": "ICE Futures / Western Producer",
        "sourceTier": "Reported Close (ICE / WP)",
        "sourceUrl": "https://www.producer.com/market-update/ice-closing-review-canola-rises-with-veg-oils-crude-oil/",
        "contracts": [
          {
            "contract": "Mar '27 (RSH27)",
            "cadTonne": 787.5,
            "cadBu": 17.86,
            "changePct": "+0.65% (+$5.10/t Dec 31)",
            "volume": "50,211 total (active front)"
          },
          {
            "contract": "May '27 (RSK27)",
            "cadTonne": 796.7,
            "cadBu": 18.07,
            "changePct": "+0.77% (+$6.10/t Dec 31)",
            "volume": "Spring carry (Mar/May -$7.90 to -$9.30)"
          },
          {
            "contract": "Jul '27 (RSN27)",
            "cadTonne": 802.4,
            "cadBu": 18.2,
            "changePct": "+0.96% (+$7.60/t Dec 31)",
            "volume": "Summer peak"
          },
          {
            "contract": "Nov '27 (RSX27)",
            "cadTonne": 771.0,
            "cadBu": 17.49,
            "changePct": "+0.73% (+$5.60/t Dec 31)",
            "volume": "Fall '27 new-crop"
          }
        ]
      },
      "pdqRegional": {
        "asOf": "Dec 31, 2026",
        "sourceLabel": "PDQ (Alberta Grains / SaskCanola / SaskWheat)",
        "sourceTier": "Producer Commission Index",
        "sourceUrl": "https://www.pdqinfo.ca/",
        "dailyReportUrl": "https://www.producer.com/market-update/daily-grain-prices-in-western-canada-122/",
        "canolaCurveUrl": "https://www.producer.com/market-update/canadian-canola-cash-bids-dec-31/",
        "quadrants": {
          "nw": {
            "label": "NW Sask",
            "areas": "Saskatoon, Battleford & Lloydminster",
            "canolaTonne": 713.85,
            "canolaBu": 16.19,
            "canolaCurve": {
              "spot": 16.19,
              "jan": 16.31,
              "feb": 16.47,
              "mar": 16.5,
              "may": 16.76,
              "jul": 16.89,
              "sep": 15.43
            },
            "cwrsTonne": 313.08,
            "cwrsBu": 8.52,
            "cwadTonne": 287.9,
            "cwadBu": 7.84,
            "cpsrTonne": 253.89,
            "cpsrBu": 6.91,
            "peasTonne": 383.02,
            "peasBu": 10.42
          },
          "sw": {
            "label": "SW Sask",
            "areas": "Swift Current, Kindersley & Maple Creek",
            "canolaTonne": 724.99,
            "canolaBu": 16.44,
            "canolaCurve": {
              "spot": 16.44,
              "jan": 16.49,
              "feb": 16.65,
              "mar": 16.65,
              "may": 16.98,
              "jul": 17.2,
              "sep": 15.82
            },
            "cwrsTonne": 298.09,
            "cwrsBu": 8.11,
            "cwadTonne": 287.45,
            "cwadBu": 7.82,
            "cpsrTonne": 247.87,
            "cpsrBu": 6.75,
            "peasTonne": 386.04,
            "peasBu": 10.51
          },
          "ne": {
            "label": "NE Sask",
            "areas": "Melfort, Tisdale & Prince Albert",
            "canolaTonne": 717.87,
            "canolaBu": 16.28,
            "canolaCurve": {
              "spot": 16.28,
              "jan": 16.35,
              "feb": 16.51,
              "mar": 16.52,
              "may": 16.75,
              "jul": 17.07,
              "sep": 15.58
            },
            "cwrsTonne": 308.44,
            "cwrsBu": 8.39,
            "cwadTonne": null,
            "cwadBu": null,
            "cpsrTonne": 238.83,
            "cpsrBu": 6.5,
            "peasTonne": 383.13,
            "peasBu": 10.43
          },
          "se": {
            "label": "SE Sask",
            "areas": "Regina, Moose Jaw, Weyburn & Yorkton",
            "canolaTonne": 729.41,
            "canolaBu": 16.54,
            "canolaCurve": {
              "spot": 16.54,
              "jan": 16.58,
              "feb": 16.75,
              "mar": 16.76,
              "may": 17.06,
              "jul": 17.25,
              "sep": 15.98
            },
            "cwrsTonne": 290.77,
            "cwrsBu": 7.91,
            "cwadTonne": 290.97,
            "cwadBu": 7.92,
            "cpsrTonne": 244.5,
            "cpsrBu": 6.65,
            "peasTonne": 374.81,
            "peasBu": 10.2
          }
        }
      },
      "sourceGuide": [
        {
          "title": "ICE Futures U.S. — Canola (RS)",
          "tier": "Reported Close (ICE / WP)",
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
      "summaryDate": "ABP/Canfax Dec 24 (quiet holiday) · LPI Dec 23 · SLS Dec 15 (recess)",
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
          "value": "$485.00/cwt rail del (early Jan–early Feb pickup) · AB/NE basis -$10.50",
          "asOf": "Dec 21, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "Canfax / ABP Daily",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-21-2026/"
        },
        {
          "label": "AB Fed Steers & Heifers (Canfax Avg)",
          "value": "Mid-to-upper $280s/cwt avg · 28,980 AB auction hd (4,258 bred, 5,588 forward)",
          "asOf": "Wk of Dec 21, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "Canfax / ABP Daily",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-21-2026/"
        },
        {
          "label": "SCIC / Western LPI Coverage Index",
          "value": "Mar 22: Fed $288 / Feeder $436 SKMan · May 17: Fed $302 / Feeder $438 SKMan · Jun 14: Fed $306 · Sep 6: Feeder $444 SKMan",
          "asOf": "Dec 23, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "LPI Index (ABP / SCIC)",
          "sourceUrl": "https://abpdaily.com/cattle-report/"
        },
        {
          "label": "D1 / D2 Cull Cows (SLS Ring & Canfax)",
          "value": "SLS D1/D2 $1.90–$2.20/lb (Dec 15) · Canfax AB D2 -$1/cwt, D3 +$1, Boner >500 lb $234.36/cwt",
          "asOf": "Dec 21 / Dec 15, 2026",
          "sourceTier": "Industry & SK Ring",
          "sourceTierTone": "primary",
          "sourceLabel": "ABP / SLS Report",
          "sourceUrl": "https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-21-2026/"
        },
        {
          "label": "Mature Bulls & Bred Females (SLS & Canfax)",
          "value": "SLS Good Bred Cows $6,000–$7,200 (Dec 15) · Canfax AB Avg $5,450 (top $8,100) / Heifers $6,300 (top $8,600)",
          "asOf": "Dec 15–17, 2026",
          "sourceTier": "Industry & SK Ring",
          "sourceTierTone": "primary",
          "sourceLabel": "Canfax / WP",
          "sourceUrl": "https://www.producer.com/markets/canfax-cattle-market-report-december-24-2026/"
        },
        {
          "label": "U.S. Trade & Cutout Trend",
          "value": "US Live $210–$212 North (+$2–3) / $216 South · Rail $330–$335 (+$5–7) · CME Feb 227.05 / Apr 230.15 · Boner 232.93",
          "asOf": "Dec 24, 2026",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "ABP Cattle Report",
          "sourceUrl": "https://abpdaily.com/cattle-report/"
        },
        {
          "label": "Western Feeder Tone",
          "value": "Holiday recess · Dec 14 PA NLS 545 lb $616 / 504 lb $684 · Feedlot margins -$600 to -$800/hd (Jan 6th loss mo); awaiting Jan 1 USDA/StatCan inventory",
          "asOf": "Dec 29, 2026 (WP)",
          "sourceTier": "Industry Benchmark",
          "sourceTierTone": "success",
          "sourceLabel": "WP / Jerry Klassen",
          "sourceUrl": "https://www.producer.com/livestock/feeder-market-ends-the-year-on-a-mixed-tone/"
        }
      ],
      "upcomingSales": [
        {
          "text": "Heartland Livestock Services (Moose Jaw): Spring 2027 schedule posted — Bred Sales Jan 21, Feb 4 & Feb 18 @ 1:00 PM; regular presorts resume early Jan (CCIA RFID mandatory).",
          "sourceLabel": "Heartland Moose Jaw",
          "sourceUrl": "https://www.hls.ca/"
        },
        {
          "text": "SLS (Saskatoon Livestock Sales): Holiday recess — regular Tuesday & Friday Bred Specials resume January 2027 (confirm drop-off hours directly with ring).",
          "sourceLabel": "SLS Saskatoon",
          "sourceUrl": "https://www.saskatoonlivestocksales.com/"
        },
        {
          "text": "Johnstone Auction Mart (Moose Jaw): Regular weekly feeder/slaughter rings & Saturday Bred Cow/Heifer features resume post-holidays.",
          "sourceLabel": "Johnstone Auction",
          "sourceUrl": "https://www.johnstoneauction.ca/"
        },
        {
          "text": "Northern Livestock Sales (Lloydminster / Prince Albert / Meadow Lake): Tue–Thu weekly presort, feeder & bred rings resuming January 2027.",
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
      "lpiUrl": "https://www.scic.ca/livestock-price-insurance",
      "specialtyBenchmarks": [
        {
          "species": "Goats",
          "category": "Market Kids (Light / Medium)",
          "weightRange": "40–69 lb",
          "priceCad": 360.0,
          "unit": "CAD/cwt",
          "pricePerLb": 3.6,
          "pricePerHead": 198.0,
          "source": "Beaver Hill Auction (Tofield, AB)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Weekly Prairie liquidity benchmark (~184–393 goats/wk) · Pair with Johnstone Moose Jaw SK sales"
        },
        {
          "species": "Goats",
          "category": "Heavy Market Kids / Yearlings",
          "weightRange": "70–100+ lb",
          "priceCad": 305.0,
          "unit": "CAD/cwt",
          "pricePerLb": 3.05,
          "pricePerHead": 260.0,
          "source": "Beaver Hill Auction (Tofield, AB)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Meat-type Boer/cross kids traded live by weight ($/cwt)"
        },
        {
          "species": "Goats",
          "category": "Breeding / Commercial Does (Nannies)",
          "weightRange": "110–140 lb",
          "priceCad": 310.0,
          "unit": "CAD/head",
          "pricePerLb": 2.58,
          "pricePerHead": 310.0,
          "source": "Prairie Auction Benchmark (Beaver Hill / Johnstone SK)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Latest Johnstone SK Sheep & Goat sale: September 26, 2026 · Commercial breeding/cull spread varies widely by age, udder & pregnancy status"
        },
        {
          "species": "Goats",
          "category": "Breeding Bucks (Billies)",
          "weightRange": "150–200 lb",
          "priceCad": 420.0,
          "unit": "CAD/head",
          "pricePerLb": 2.63,
          "pricePerHead": 420.0,
          "source": "Prairie Auction Benchmark (Beaver Hill / Johnstone SK)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Latest Johnstone SK Sheep & Goat sale: September 26, 2026 · Commercial herd sires; registered Boer bucks trade higher privately"
        },
        {
          "species": "Sheep",
          "category": "Light / Feeder Lambs",
          "weightRange": "55–79 lb",
          "priceCad": 305.0,
          "unit": "CAD/cwt",
          "pricePerLb": 3.05,
          "pricePerHead": 205.0,
          "source": "Beaver Hill Auction (Tofield, AB)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Weekly Prairie wool/hair lamb reference (~1,150–1,990 sheep/wk)"
        },
        {
          "species": "Sheep",
          "category": "Heavy / Slaughter Lambs",
          "weightRange": "80–110+ lb",
          "priceCad": 278.0,
          "unit": "CAD/cwt",
          "pricePerLb": 2.78,
          "pricePerHead": 270.0,
          "source": "Beaver Hill Auction (Tofield, AB)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Primary market-lamb cash-receipt benchmark for SK & AB flocks"
        },
        {
          "species": "Sheep",
          "category": "Ewes (Commercial / Cull)",
          "weightRange": "135–165 lb",
          "priceCad": 265.0,
          "unit": "CAD/head",
          "pricePerLb": 1.83,
          "pricePerHead": 265.0,
          "source": "Prairie Auction Benchmark (Beaver Hill / Johnstone SK)",
          "saleDate": "Dec 21, 2026",
          "sourceUrl": "https://www.beaverhillauctions.com/reports-view.asp?id=512",
          "note": "Latest Johnstone SK Sheep & Goat sale: September 26, 2026 · Breeding dispersals trade above slaughter/cull ewe values"
        },
        {
          "species": "Sheep",
          "category": "Breeding Rams",
          "weightRange": "180–240 lb",
          "priceCad": 450.0,
          "unit": "CAD/head",
          "pricePerLb": 2.25,
          "pricePerHead": 450.0,
          "source": "Prairie Auction Benchmark (SK / AB)",
          "saleDate": "Dec 2026",
          "sourceUrl": "https://www.johnstoneauction.ca/_results/archivedsheepgoatsresults.html",
          "note": "Commercial sound breeding rams; cull rams discount sharply"
        },
        {
          "species": "Hogs",
          "category": "Western Index 100 Market Hogs",
          "weightRange": "~102 kg carcass (~260 lb live)",
          "priceCad": 2.15,
          "unit": "CAD/ckg",
          "pricePerLb": 0.85,
          "pricePerHead": 220.0,
          "source": "Sask Pork / AAFC Western Reference",
          "saleDate": "Dec 2026",
          "sourceUrl": "https://saskpork.com/",
          "note": "Indicative western carcass benchmark (~$220/hd gross equivalent)"
        },
        {
          "species": "Bison",
          "category": "Finished / Feeder Bison (Grade A)",
          "weightRange": "1,000–1,150 lb live",
          "priceCad": 4.6,
          "unit": "CAD/lb rail (est.)",
          "pricePerLb": 2.18,
          "pricePerHead": 2400.0,
          "source": "Canadian Bison Association (Reference)",
          "saleDate": "Dec 2026",
          "sourceUrl": "https://www.canadianbison.ca/",
          "note": "Carcass-weight pricing ~$4.60/lb rail; confirm packer contract"
        },
        {
          "species": "Ostriches",
          "category": "Adult / Market Birds (SK Direct)",
          "weightRange": "180–260 lb",
          "priceCad": 1150.0,
          "unit": "CAD/head",
          "pricePerLb": 5.23,
          "pricePerHead": 1150.0,
          "source": "SK Specialty / Direct-Market Ref",
          "saleDate": "Est. Q4 2026",
          "sourceUrl": "https://www.johnstoneauction.ca/_results/archivedsheepgoatsresults.html",
          "note": "Thin private-treaty market — override with your buyer quote"
        },
        {
          "species": "Alpacas",
          "category": "Commercial / Fibre Alpacas",
          "weightRange": "120–160 lb",
          "priceCad": 650.0,
          "unit": "CAD/head",
          "pricePerLb": 4.64,
          "pricePerHead": 650.0,
          "source": "SK Specialty / Johnstone Exotic Ref",
          "saleDate": "Est. Q4 2026",
          "sourceUrl": "https://www.johnstoneauction.ca/_results/archivedsheepgoatsresults.html",
          "note": "Private-treaty fibre/companion stock — override with actual sale"
        },
        {
          "species": "Poultry",
          "category": "Laying Hens / Meat Birds",
          "weightRange": "5–8 lb",
          "priceCad": 18.0,
          "unit": "CAD/head",
          "pricePerLb": 3.0,
          "pricePerHead": 18.0,
          "source": "SK Direct / Small-Flock Ref",
          "saleDate": "Est. Q4 2026",
          "sourceUrl": "https://www.johnstoneauction.ca/_results/archivedsheepgoatsresults.html",
          "note": "Non-quota small-flock / exotic poultry reference"
        },
        {
          "species": "Horses",
          "category": "Stock / Riding Horses (Auction Avg)",
          "weightRange": "1,000–1,200 lb",
          "priceCad": 2800.0,
          "unit": "CAD/head",
          "pricePerLb": 2.55,
          "pricePerHead": 2800.0,
          "source": "SK Auction Reference (Johnstone Horse Sales)",
          "saleDate": "Est. Q4 2026",
          "sourceUrl": "https://www.johnstoneauction.ca/",
          "note": "Wide range by training, age & breeding — customize per horse"
        }
      ],
      "specialtySummaryDate": "Beaver Hill Dec 21, 2026 (1,152 sheep · 184 goats) · Johnstone SK September 26, 2026 · Sask Pork / CBA Dec 2026",
      "johnstoneUrl": "https://www.johnstoneauction.ca/_results/archivedsheepgoatsresults.html",
      "beaverHillUrl": "https://www.beaverhillauctions.com/reports.asp"
    },
    "inputs": {
      "pulseCards": [
        {
          "title": "Nitrogen (Urea / NH3 / UAN)",
          "badge": "Best Dry-N Ratio",
          "tone": "success",
          "body": "DTN Dec 21–25 survey (pub. Dec 30) puts urea at $634 USD/st (~$1,006 CAD/t, ~$0.99 CAD/lb N at Dec 29 FX) and NH3 at $1,003 USD/st ($0.61 USD/lb N / ~$0.88 CAD/lb N) — 6 of 8 nutrients slightly lower MoM.",
          "advice": "Layer partial spring N needs on dips or match with forward grain sales; prep for Feb 3 SWEAP split-N rebate.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28"
        },
        {
          "title": "Phosphate (MAP/DAP) & Antitrust Watch",
          "badge": "MAP Tight / Watch",
          "tone": "warning",
          "body": "MAP eased slightly to ~$1,591 CAD/t est ($1,003 USD/st) and DAP ~$1,487 CAD/t ($937 USD/st). Potash edged down to $507 USD/st (~$804 CAD/t), keeping K affordability favorable amid the Missouri AG antitrust suit.",
          "advice": "Review 2026 soil lab results before locking full-rate MAP; trim P on high-testing fields and evaluate starter bands.",
          "sourceLabel": "DTN Dec 30",
          "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28"
        },
        {
          "title": "Farm Fuel & Excise Watch",
          "badge": "Rack $1.39–$1.40/L",
          "tone": "success",
          "body": "Petro-Canada Dec 31 SK terminal rack ULS diesel dropped 5.0¢ to $1.386/L (Regina) and $1.402/L (Saskatoon) ex-tax. Kalibrate Dec 30 clear retail dipped to Regina $1.819/L (-0.4¢), Saskatoon $1.929/L (-1.1¢), Moose Jaw $1.982/L (-0.7¢), PA $2.047/L; NRCan Dec 15 wholesale $1.61/L.",
          "advice": "Compare local bulk marked diesel quotes (-15¢/L SK exemption) against declining rack; note Petro-Canada transitions rack postings to email-only Jan 14, 2027. Watch Apr 1, 2027 excise tax schedule.",
          "sourceLabel": "Petro-Canada / Kalibrate",
          "sourceUrl": "https://www.petro-canada.ca/en/business/rack-prices"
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
      },
      {
        "date": "2026-12-31",
        "label": "Dec 31, 2026",
        "program": "SCIC Crop Insurance Premiums & Claims + Tax Year-End",
        "action": "DEC 31 YEAR-END CLOSE — Pay 2026 SCIC premiums (no interest) & AgriStability fees (with penalty, verified scic.ca); complete calendar-year tax prepays & CCA purchases.",
        "sourceLabel": "SCIC Portal",
        "sourceUrl": "https://www.scic.ca/calendar/calendars/crop-insurance",
        "status": "CLOSED (Dec 31, 2026)"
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
        "title": "U.S. Signs 2026 Farm Bill (H.R. 11270) With Year-Round E15 Ethanol",
        "body": "Signed Dec 23, the 5-year U.S. Farm, Food, and National Security Act authorizes nationwide year-round E15 gasoline sales through FY2031, raises farmer loan limits, and expands emergency assistance.",
        "sourceLabel": "White House",
        "sourceUrl": "https://www.whitehouse.gov/fact-sheets/2026/12/fact-sheet-president-donald-j-trump-signs-the-farm-bill-into-law/"
      },
      {
        "title": "Federal Fuel Charge Ended · Watch Apr 1, 2027 Excise Schedule",
        "body": "Federal consumer carbon pricing ended Apr 1, 2025 (repealed Mar 2026); 2024–25 was the final fuel charge tax credit. Track Apr 1, 2027 for scheduled return of full federal fuel excise tax rates.",
        "sourceLabel": "CRA Update",
        "sourceUrl": "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-carbon-rebate/what-changed.html"
      },
      {
        "title": "Missouri AG Files Antitrust Suit Against 5 Global Fertilizer Makers",
        "body": "DTN Dec 23 highlights Missouri's Dec 9 federal lawsuit alleging Nutrien, Mosaic, CF Industries, Koch, and Yara restricted supply and inflated retail N, P, and K pricing; treble damages and injunctions sought.",
        "sourceLabel": "DTN Dec 23",
        "sourceUrl": "https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/23/fertilizer-prices-continue-mostly"
      },
      {
        "title": "EFP Decommissioned → Online Agri-Environmental Risk Assessment",
        "body": "Complete Saskatchewan's free online Agri-Environmental Risk Assessment ahead of the Feb 3, 2027 SWEAP/OFCAF reopening, FRWIP water rebates, RALP grazing grants, and AgriInvest matching funds.",
        "sourceLabel": "AAFC AgriInvest",
        "sourceUrl": "https://agriculture.canada.ca/en/programs/agriinvest/resources/agriinvest-fact-sheets"
      }
    ],
    "globalNews": [
      {
        "title": "StatCan Nov Canola Crush Hits Record 1.188 MMT (+12.7% YoY); YTD 4.79 MMT",
        "body": "Released Dec 24: 1,187,823 t crushed in Nov (oil 504,966 t, meal 692,181 t), marking 9 straight months >1 MMT. YTD 2026/27 crush is ~800 kt ahead of last year, helping absorb AAFC's -1.4 MMT export cut into tight 1.707 MMT stocks.",
        "sourceLabel": "StatCan Daily Dec 24",
        "sourceUrl": "https://www150.statcan.gc.ca/n1/daily-quotidien/261224/dq261224c-eng.htm"
      },
      {
        "title": "Black Sea Port Strikes Dec 22–23 & Weak AUD Canola Competition",
        "body": "Russian missile/drone strikes hit Ukrainian port infrastructure ahead of a Christmas ceasefire, keeping wheat risk premiums elevated, while a weak Australian dollar boosts Aussie canola competitiveness into Asia.",
        "sourceLabel": "WP Grain Review",
        "sourceUrl": "https://www.producer.com/market-update/u-s-grain-oilseed-review-cbot-sees-green-before-christmas/"
      },
      {
        "title": "Brazil 147 MMT Corn Outlook, Dry/Wet Split & Global Machinery Slump",
        "body": "Itau BBA projected 147 MMT Brazilian corn Dec 22 as traders watch central Brazil dryness vs. southern rain for soy/canola oil cues. Separately, Western Producer reports a significant global 2026 machinery sales slump.",
        "sourceLabel": "Western Producer",
        "sourceUrl": "https://www.producer.com/daily/cbot-weekly-brazil-soybean-corn-conditions-a-big-factor-in-2027-prices/"
      },
      {
        "title": "2027 Cattle Supply Tightening & Dr. Karamanos 2026 Flood-Zone Soil Warning",
        "body": "WP Dec 29 notes US Jul–Nov feedlot placements fell to 8.219M hd (vs 9.032M last year), pointing to tighter Q2 2027 fed supplies. Meanwhile, agronomist Dr. Rigas Karamanos urges separate 0–24\" soil tests on 2026 flooded areas (up to 50% N denitrification loss).",
        "sourceLabel": "Western Producer Dec 29",
        "sourceUrl": "https://www.producer.com/news/weather-wildcards-call-for-a-balanced-approach-to-crop-nutrition/"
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
        "cost": "$25 1-Day / $40 2-Day / $50 3-Day",
        "note": "44th Annual · ~350 exhibitors, >1,000 booths · Tue/Wed 9–5, Thu 9–4 · Nufarm Theatre incl. N-loss pathways & Palmer amaranth/waterhemp ID.",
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
    },
    north: {
      id: 'north',
      zone: 'black',
      label: 'North SK (Grey Wooded)',
      shortLabel: 'North · Grey Wooded',
      zoneTitle: 'Grey Wooded Soil Zone',
      towns: 'Meadow Lake, Prince Albert & Nipawin',
      center: [54.130, -108.430],
      color: '#1E4E3D',
      fillColor: '#2E6F56',
      polygon: [
        [54.15, -110.00],
        [54.65, -110.00],
        [54.65, -101.70],
        [53.60, -101.70],
        [53.60, -103.80],
        [53.75, -106.10],
        [54.25, -108.30]
      ],
      weatherMatch: /North|Meadow Lake|Prince Albert|Nipawin|Grey/i,
      pdqQuadrant: 'nw',
      dealerMatch: /Meadow Lake|Prince Albert|Nipawin|Tisdale|Melfort|Spiritwood|N\. Battleford|PA/i,
      martMatch: /Prince Albert|Northern Livestock|Meadow Lake/i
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
    { id: 'livestock-intelligence', label: 'Livestock Intelligence', title: 'Livestock Intelligence & Herd Decision Desk' },
    { id: 'inputs', label: 'Inputs', title: 'Input Price Intelligence & 2027 Budgets' },
    { id: 'equipment', label: 'Equipment', title: 'Equipment Marketplace & Rentals' },
    { id: 'grants', label: 'Grants & Programs', title: 'Grants, Deadlines & Government Programs' },
    { id: 'weekly-intelligence', label: 'Weekly Intelligence', title: 'Personalized Weekly Farm Intelligence' },
    { id: 'this-week', label: 'This Week', title: 'This Week Briefing' },
    { id: 'checklist', label: 'Checklist', title: 'Mon–Fri Farm Checklist' },
    { id: 'events', label: 'Events', title: '2027 Farm Shows & AGMs' },
    { id: 'websites', label: 'Main Websites', title: 'Main SK Farm Websites' },
    { id: 'farm-profiles', label: 'Build My Farm Profile', title: 'Build My Farm Profile & AI Privacy' },
    { id: 'plans', label: 'Included Tools', title: 'Baler Twine — Open Access' },
    { id: 'admin', label: 'Data & Editorial', title: 'Data Sources & Editorial' },
    { id: 'subscribe', label: 'Account', title: 'Account & Member Sign-In' }
  ];
  const CONSUMER_PAGES = PAGES.filter((p) => p.id !== 'plans' && p.id !== 'admin');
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
      specialtyLivestockBenchmarks: document.getElementById('specialty-livestock-benchmarks'),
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
    if (t.includes('commission') || t.includes('reported') || t.includes('industry') || t.includes('benchmark') || t.includes('summary')) return 'tier-commission';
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
    const U = window.BalerUnits;
    const u = U ? U.getUnit() : 'bu';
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
        if (U) {
          const futU = U.convertPrice(core.canola.futuresCadTonne, 't', u, 'canola');
          const loU = U.convertPrice(core.canola.skSpotLowBu, 'bu', u, 'canola');
          const hiU = U.convertPrice(core.canola.skSpotHighBu, 'bu', u, 'canola');
          const spotDec = u === 't' ? 0 : (u === 'lb' ? 3 : 2);
          const futStr = U.formatPrice(futU, u, 'canola', { withUnit: true });
          const loStr = U.formatPrice(loU, u, 'canola', { decimals: spotDec });
          const hiStr = U.formatPrice(hiU, u, 'canola', { decimals: spotDec, withUnit: true });
          copy.value = `${futStr} · SK ${loStr}–${hiStr}`;
        } else {
          copy.value = `$${core.canola.futuresCadTonne.toFixed(2)}/t · $${core.canola.skSpotLowBu.toFixed(2)}–$${core.canola.skSpotHighBu.toFixed(2)}/bu`;
        }
      } else if (/^Urea\s*\/\s*MAP/i.test(copy.label || '') && U && u === 'lb') {
        const cb = (ed && ed.cropBudgets) || {};
        const ureaT = Number(cb.ureaCadTonne) || 1009;
        const mapT = Number(cb.mapCadTonne) || 1595;
        copy.value = `~$${(ureaT / U.LB_PER_TONNE).toFixed(3)} / ~$${(mapT / U.LB_PER_TONNE).toFixed(3)} CAD/lb`;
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
        const current = readStorageWithLegacy(CHECKS_PREFIX + edId, LEGACY_CHECKS_PREFIX + edId, {});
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

  let activeCarryCropKey = 'canola';
  let activeCarryUnit = 'bu';

  function syncCarryInputsToUnit(targetUnit) {
    const U = window.BalerUnits;
    if (!U || !els.carrySpot || !els.carryDef || !els.carryStorage) return;
    const nextU = U.normalizeUnit(targetUnit);
    if (nextU === activeCarryUnit) return;
    const conv = (val) => U.convertPrice(parseFloat(val) || 0, activeCarryUnit, nextU, activeCarryCropKey);
    const dec = nextU === 'lb' ? 3 : 2;
    const sp = conv(els.carrySpot.value);
    const df = conv(els.carryDef.value);
    const st = conv(els.carryStorage.value);
    if (sp != null) els.carrySpot.value = sp.toFixed(dec);
    if (df != null) els.carryDef.value = df.toFixed(dec);
    if (st != null) els.carryStorage.value = st.toFixed(nextU === 'lb' ? 4 : (nextU === 't' ? 2 : 2));
    activeCarryUnit = nextU;
  }

  function updateCarryCalc() {
    const U = window.BalerUnits;
    const u = U ? U.getUnit() : 'bu';
    if (U && u !== activeCarryUnit) syncCarryInputsToUnit(u);

    const spotLbl = document.getElementById('carry-spot-label');
    const defLbl = document.getElementById('carry-def-label');
    const storeLbl = document.getElementById('carry-storage-label');
    if (spotLbl) spotLbl.textContent = `Spot Bid ($/${u})`;
    if (defLbl) defLbl.textContent = `Deferred Bid ($/${u})`;
    if (storeLbl) storeLbl.textContent = `Bin Storage / Shrink / Aeration ($/${u}/mo)`;

    const spot = parseFloat(els.carrySpot.value) || 0;
    const def = parseFloat(els.carryDef.value) || 0;
    const months = parseFloat(els.carryMonths.value) || 0;
    const rate = parseFloat(els.carryRate.value) || 0;
    const storage = parseFloat(els.carryStorage.value) || 0;

    const grossCarry = def - spot;
    const interestCost = spot * (rate / 100) * (months / 12);
    const storageCost = storage * months;
    const netPerUnit = grossCarry - interestCost - storageCost;
    const lotSize = u === 't' ? 250 : (u === 'lb' ? 500000 : 10000);
    const lotLabel = u === 't' ? '250 t' : (u === 'lb' ? '500k lb' : '10k bu');
    const dec = u === 'lb' ? 3 : 2;
    const netLot = netPerUnit * lotSize;
    const ok = netPerUnit >= 0;
    const fmtU = (v) => `${v >= 0 ? '+' : '-'}$${Math.abs(v).toFixed(dec)}`;

    els.carryOutput.innerHTML = `
      <div class="calc-row"><span>Gross Deferred Carry</span><span class="mono">${fmtU(grossCarry)} / ${u}</span></div>
      <div class="calc-row"><span>Interest Cost (${months} mo @ ${rate.toFixed(2)}%)</span><span class="mono" style="color:var(--error);">-$${interestCost.toFixed(dec)} / ${u}</span></div>
      <div class="calc-row"><span>Bin Storage / Shrink</span><span class="mono" style="color:var(--error);">-$${storageCost.toFixed(dec)} / ${u}</span></div>
      <div class="calc-row calc-total">
        <span>Net Advantage</span>
        <span class="mono" style="color:${ok ? 'var(--success)' : 'var(--error)'};">
          ${fmtU(netPerUnit)}/${u} (${ok ? '+' : '-'}$${Math.abs(Math.round(netLot)).toLocaleString()} / ${lotLabel})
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

  function fitSkMap() {
    if (!skMap) return;
    const mapEl = document.getElementById('sk-real-map');
    if (!mapEl || mapEl.offsetWidth <= 0) return;
    if (mapEl.offsetWidth >= 820) {
      skMap.fitBounds(SK_FIT_BOUNDS, { paddingTopLeft: [24, 40], paddingBottomRight: [424, 22], animate: false });
    } else {
      skMap.fitBounds(SK_FIT_BOUNDS, { padding: [12, 12], animate: false });
    }
    skMapFitted = true;
  }

  function refreshMapSize() {
    if (!skMap) return;
    setTimeout(() => {
      try {
        skMap.invalidateSize();
        fitSkMap();
      } catch (err) {}
    }, 50);
  }

  // ~60 real Saskatchewan agricultural hubs/towns: [name, rmNum, rmName, lat, lng]
  const SK_TOWNS_RMS = [
    // Southwest
    ['Swift Current', 137, 'Swift Current', 50.2851, -107.7972],
    ['Maple Creek', 111, 'Maple Creek', 49.9137, -109.4793],
    ['Shaunavon', 78, 'Grassy Creek', 49.6499, -108.4139],
    ['Gull Lake', 139, 'Gull Lake', 50.1000, -108.4833],
    ['Leader', 231, 'Happyland', 50.8886, -109.5469],
    ['Cabri', 168, 'Riverside', 50.6167, -108.4667],
    ['Herbert', 165, 'Morse', 50.4270, -107.2130],
    ['Eastend', 49, 'White Valley', 49.5167, -108.8167],
    ['Ponteix', 76, 'Auvergne', 49.7500, -107.5000],
    ['Gravelbourg', 104, 'Gravelbourg', 49.8833, -106.5667],
    // South-Central
    ['Moose Jaw', 161, 'Moose Jaw', 50.3933, -105.5519],
    ['Assiniboia', 72, 'Lake of the Rivers', 49.6333, -105.9833],
    ['Bengough', 40, 'Bengough', 49.4000, -105.1333],
    ['Coronach', 11, 'Hart Butte', 49.1167, -105.5167],
    ['Mossbank', 103, 'Sutton', 49.9000, -105.9833],
    ['Craik', 222, 'Craik', 51.0500, -105.8167],
    ['Regina', 159, 'Sherwood', 50.4452, -104.6189],
    ['Lumsden', 189, 'Lumsden', 50.6500, -104.8667],
    ['Indian Head', 156, 'Indian Head', 50.5333, -103.6667],
    ['Fort Qu\'Appelle', 187, 'North Qu\'Appelle', 50.7667, -103.8000],
    // Southeast
    ['Weyburn', 67, 'Weyburn', 49.6611, -103.8525],
    ['Estevan', 5, 'Estevan', 49.1392, -102.9861],
    ['Radville', 38, 'Laurier', 49.4667, -104.2833],
    ['Carlyle', 63, 'Moose Mountain', 49.6333, -102.2667],
    ['Redvers', 61, 'Antler', 49.5667, -101.7000],
    ['Moosomin', 121, 'Moosomin', 50.1419, -101.6736],
    ['Grenfell', 154, 'Elcapo', 50.4167, -102.9333],
    ['Kipling', 124, 'Kingsley', 50.1000, -102.6333],
    ['Oxbow', 3, 'Enniskillen', 49.2333, -102.1667],
    // Central
    ['Saskatoon', 344, 'Corman Park', 52.1332, -106.6700],
    ['Humboldt', 370, 'Humboldt', 52.2019, -105.1231],
    ['Watrous', 312, 'Morris', 51.6667, -105.4667],
    ['Davidson', 252, 'Arm River', 51.2667, -105.9833],
    ['Outlook', 284, 'Rudy', 51.4917, -107.0500],
    ['Hanley', 283, 'Rosedale', 51.6333, -106.4333],
    ['Rosthern', 403, 'Rosthern', 52.6667, -106.3333],
    ['Wakaw', 401, 'Hoodoo', 52.6500, -105.7500],
    ['Wadena', 337, 'Lakeview', 51.9500, -103.8000],
    // West-Central
    ['Kindersley', 290, 'Kindersley', 51.4667, -109.1567],
    ['Rosetown', 287, 'St. Andrews', 51.5500, -107.9833],
    ['Biggar', 347, 'Biggar', 52.0567, -107.9833],
    ['Eston', 259, 'Snipe Lake', 51.1500, -108.7667],
    ['Kerrobert', 351, 'Progress', 51.9167, -109.1333],
    ['Unity', 410, 'Round Valley', 52.4444, -109.1667],
    ['Macklin', 382, 'Eye Hill', 52.3333, -109.9333],
    ['Elrose', 257, 'Monet', 51.2000, -108.0333],
    // East-Central
    ['Yorkton', 244, 'Orkney', 51.2139, -102.4628],
    ['Melville', 214, 'Cana', 50.9333, -102.8000],
    ['Wynyard', 308, 'Big Quill', 51.7667, -104.1833],
    ['Canora', 273, 'Sliding Hills', 51.6333, -102.4333],
    ['Kamsack', 271, 'Cote', 51.5667, -101.9000],
    ['Esterhazy', 183, 'Fertile Belt', 50.6500, -102.0833],
    ['Preeceville', 334, 'Preeceville', 51.9500, -102.6667],
    ['Foam Lake', 276, 'Foam Lake', 51.6500, -103.5333],
    // Northeast
    ['Melfort', 428, 'Star City', 52.8564, -104.6100],
    ['Prince Albert', 461, 'Prince Albert', 53.2033, -105.7531],
    ['Tisdale', 427, 'Tisdale', 52.8500, -104.0500],
    ['Nipawin', 487, 'Nipawin', 53.3667, -104.0167],
    ['Carrot River', 486, 'Moose Range', 53.2833, -103.5833],
    ['Hudson Bay', 394, 'Hudson Bay', 52.8556, -102.3894],
    ['Shellbrook', 493, 'Shellbrook', 53.2167, -106.4000],
    // Northwest
    ['North Battleford', 437, 'North Battleford', 52.7775, -108.2975],
    ['Lloydminster', 472, 'Wilton', 53.2783, -109.9986],
    ['Meadow Lake', 588, 'Meadow Lake', 54.1292, -108.4369],
    ['Spiritwood', 496, 'Spiritwood', 53.3667, -107.5167],
    ['Maidstone', 471, 'Eldon', 53.0833, -109.2833],
    ['Wilkie', 409, 'Buffalo', 52.4000, -108.7000]
  ];

  function findNearestSkTownRm(lat, lng) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    let best = SK_TOWNS_RMS[0];
    let bestDist = Infinity;
    for (let i = 0; i < SK_TOWNS_RMS.length; i++) {
      const row = SK_TOWNS_RMS[i];
      const dLat = toRad(row[3] - lat);
      const dLng = toRad(row[4] - lng);
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(toRad(lat)) * Math.cos(toRad(row[3])) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      if (dist < bestDist) {
        bestDist = dist;
        best = row;
      }
    }
    return {
      town: best[0],
      rmNum: best[1],
      rmName: best[2],
      distKm: Math.round(bestDist)
    };
  }

  function formatSkLatLngText(lat, lng) {
    const latStr = `${Math.abs(lat).toFixed(2)}\u00B0${lat >= 0 ? 'N' : 'S'}`;
    const lngStr = `${Math.abs(lng).toFixed(2)}\u00B0${lng >= 0 ? 'E' : 'W'}`;
    return `${latStr}, ${lngStr}`;
  }

  function buildSkCursorTooltipHtml(lat, lng, reg, includeHint) {
    const nearest = findNearestSkTownRm(lat, lng);
    const coords = formatSkLatLngText(lat, lng);
    const distPart = nearest.distKm <= 2 ? 'At' : 'Near';
    const kmSuffix = nearest.distKm <= 2 ? '' : ` (~${nearest.distKm} km)`;
    return [
      `<div class="sk-tooltip-coords">${escHtml(coords)}</div>`,
      `<div class="sk-tooltip-town">${distPart} ${escHtml(nearest.town)}${escHtml(kmSuffix)}</div>`,
      `<div class="sk-tooltip-rm">Approx. RM ${nearest.rmNum} (${escHtml(nearest.rmName)})</div>`,
      `<div class="sk-tooltip-zone">${escHtml(reg.label)} &middot; ${escHtml(reg.zoneTitle)}</div>`,
      includeHint ? `<div class="sk-tooltip-hint">Click to drop farm pin</div>` : ''
    ].join('');
  }

  function buildSkPinTooltipHtml(lat, lng, reg) {
    const nearest = findNearestSkTownRm(lat, lng);
    const coords = formatSkLatLngText(lat, lng);
    const kmSuffix = nearest.distKm <= 2 ? '' : ` (~${nearest.distKm} km)`;
    return [
      `<div style="font-size:9.5px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase;color:#C8E6D4;margin-bottom:2px;">Dropped Pin</div>`,
      `<div class="sk-tooltip-coords">${escHtml(coords)}</div>`,
      `<div class="sk-tooltip-town"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#F59E0B;margin-right:5px;"></span>Near ${escHtml(nearest.town)}${escHtml(kmSuffix)}</div>`,
      `<div class="sk-tooltip-rm">Approx. RM ${nearest.rmNum} (${escHtml(nearest.rmName)})</div>`,
      `<div class="sk-tooltip-zone">${escHtml(reg.label)} &middot; ${escHtml(reg.zoneTitle)}</div>`
    ].join('');
  }

  function syncRealSkMap() {
    if (!skMap) return;
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    Object.entries(skPolygonLayers).forEach(([id, layer]) => {
      const base = SK_REGIONS[id];
      const active = id === reg.id;
      layer.setStyle({
        color: active ? '#F59E0B' : 'rgba(255,255,255,0.52)',
        weight: active ? 2.6 : 1.4,
        opacity: active ? 1 : 0.78,
        dashArray: active ? null : '5 4',
        fillColor: base.fillColor,
        fillOpacity: active ? 0.32 : 0.08
      });
      if (active && layer.bringToFront) layer.bringToFront();
    });
    const targetLatLng = Array.isArray(profile.pinLatLng) && profile.pinLatLng.length === 2 ? profile.pinLatLng : reg.center;
    if (skFarmPin && targetLatLng) {
      skFarmPin.setLatLng(targetLatLng);
      const pinHtml = buildSkPinTooltipHtml(targetLatLng[0], targetLatLng[1], reg);
      if (skFarmPin.getTooltip()) {
        skFarmPin.setTooltipContent(pinHtml);
      } else {
        skFarmPin.bindTooltip(pinHtml, {
          className: 'sk-pin-popup-tooltip',
          direction: 'top',
          offset: [0, -10],
          opacity: 1,
          permanent: true
        });
      }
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
      maxZoom: 10,
      attributionControl: true
    });
    if (skMap.attributionControl && skMap.attributionControl.setPrefix) {
      skMap.attributionControl.setPrefix(false);
    }

    // Layered panes: satellite (200) -> SK-only vignette mask (420) -> soil zones (450) -> labels (460) -> pin (470)
    const maskPane = skMap.createPane('skMaskPane');
    maskPane.style.zIndex = 420;
    maskPane.style.pointerEvents = 'none';

    const zonesPane = skMap.createPane('skZonesPane');
    zonesPane.style.zIndex = 450;

    const labelsPane = skMap.createPane('skLabelsPane');
    labelsPane.style.zIndex = 460;
    labelsPane.style.pointerEvents = 'none';

    const pinPane = skMap.createPane('skPinPane');
    pinPane.style.zIndex = 470;
    pinPane.style.pointerEvents = 'none';

    let activeSkBaseLayer = null;
    let activeSkLabelLayer = null;

    function setSkBasemap(mode) {
      if (!skMap) return;
      if (activeSkBaseLayer) {
        skMap.removeLayer(activeSkBaseLayer);
        activeSkBaseLayer = null;
      }
      if (activeSkLabelLayer) {
        skMap.removeLayer(activeSkLabelLayer);
        activeSkLabelLayer = null;
      }

      const satBtn = document.getElementById('sk-map-layer-sat');
      const mapBtn = document.getElementById('sk-map-layer-nrcan');
      if (satBtn) {
        satBtn.classList.toggle('is-active', mode === 'satellite');
        satBtn.setAttribute('aria-pressed', mode === 'satellite' ? 'true' : 'false');
      }
      if (mapBtn) {
        mapBtn.classList.toggle('is-active', mode === 'map');
        mapBtn.setAttribute('aria-pressed', mode === 'map' ? 'true' : 'false');
      }

      if (mode === 'satellite') {
        // Default: NASA GIBS Blue Marble (U.S. Gov Public Domain — free & commercial-safe)
        const primaryLayer = window.L.tileLayer(
          'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
          {
            maxNativeZoom: 8,
            maxZoom: 10,
            attribution: 'Imagery: <a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener noreferrer">NASA GIBS</a> (Public Domain)'
          }
        ).addTo(skMap);
        activeSkBaseLayer = primaryLayer;

        let usgsFallbackAdded = false;
        primaryLayer.on('tileerror', () => {
          if (usgsFallbackAdded || !skMap || activeSkBaseLayer !== primaryLayer) return;
          usgsFallbackAdded = true;
          skMap.removeLayer(primaryLayer);
          activeSkBaseLayer = window.L.tileLayer(
            'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',
            {
              maxNativeZoom: 8,
              maxZoom: 10,
              attribution: 'Imagery: <a href="https://basemap.nationalmap.gov/" target="_blank" rel="noopener noreferrer">USGS The National Map</a> (Public Domain)'
            }
          ).addTo(skMap);
        });

        // Transparent NRCan OGL-Canada v2.0 labels layered cleanly above imagery
        activeSkLabelLayer = window.L.tileLayer(
          'https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_TXT_3857/MapServer/tile/{z}/{y}/{x}',
          {
            pane: 'skLabelsPane',
            maxZoom: 10,
            opacity: 0.9,
            attribution: 'Labels: <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer">NRCan (OGL-Canada v2.0)</a>'
          }
        ).addTo(skMap);
      } else {
        const primaryLayer = window.L.tileLayer(
          'https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_CBCT_GEOM_3857/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 10,
            attribution: 'Map &copy; <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer">Natural Resources Canada (OGL-Canada v2.0)</a>'
          }
        ).addTo(skMap);
        activeSkBaseLayer = primaryLayer;

        let osmFallbackAdded = false;
        primaryLayer.on('tileerror', () => {
          if (osmFallbackAdded || !skMap || activeSkBaseLayer !== primaryLayer) return;
          osmFallbackAdded = true;
          skMap.removeLayer(primaryLayer);
          if (activeSkLabelLayer) {
            skMap.removeLayer(activeSkLabelLayer);
            activeSkLabelLayer = null;
          }
          activeSkBaseLayer = window.L.tileLayer(
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
              maxZoom: 10,
              attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
            }
          ).addTo(skMap);
        });
      }
    }

    setSkBasemap('satellite');

    const satToggleBtn = document.getElementById('sk-map-layer-sat');
    if (satToggleBtn && !satToggleBtn.dataset.bound) {
      satToggleBtn.dataset.bound = '1';
      satToggleBtn.addEventListener('click', () => setSkBasemap('satellite'));
    }
    const nrcanToggleBtn = document.getElementById('sk-map-layer-nrcan');
    if (nrcanToggleBtn && !nrcanToggleBtn.dataset.bound) {
      nrcanToggleBtn.dataset.bound = '1';
      nrcanToggleBtn.addEventListener('click', () => setSkBasemap('map'));
    }

    // Subtle dark satellite vignette outside farmed Saskatchewan
    const worldOuter = [
      [85, -180],
      [85, 180],
      [-85, 180],
      [-85, -180]
    ];
    window.L.polygon([worldOuter, SK_PROVINCE_BORDER], {
      pane: 'skMaskPane',
      stroke: false,
      fillColor: '#0A120D',
      fillOpacity: 0.42,
      interactive: false
    }).addTo(skMap);

    // Crisp dashed emerald Agricultural Saskatchewan border outline
    window.L.polygon(SK_PROVINCE_BORDER, {
      pane: 'skMaskPane',
      color: '#22C55E',
      weight: 2.0,
      dashArray: '6 5',
      opacity: 0.85,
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
        color: 'rgba(255,255,255,0.52)',
        weight: 1.4,
        opacity: 0.78,
        dashArray: '5 4',
        fillColor: reg.fillColor,
        fillOpacity: 0.08
      }).addTo(skMap);

      poly.bindTooltip(buildSkCursorTooltipHtml(reg.center[0], reg.center[1], reg, true), {
        sticky: true,
        className: 'sk-map-tooltip',
        direction: 'top',
        offset: [0, -14],
        opacity: 1
      });

      poly.on('mousemove', (e) => {
        if (!e || !e.latlng) return;
        poly.setTooltipContent(buildSkCursorTooltipHtml(e.latlng.lat, e.latlng.lng, reg, true));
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
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#F97316',
      fillOpacity: 1,
      interactive: false
    }).addTo(skMap);

    skFarmPin.bindTooltip(
      buildSkPinTooltipHtml(startLatLng[0], startLatLng[1], initialReg),
      {
        className: 'sk-pin-popup-tooltip',
        direction: 'top',
        offset: [0, -10],
        opacity: 1,
        permanent: true
      }
    );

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

    const resetPinBtn = document.getElementById('sk-map-reset-pin-btn');
    if (resetPinBtn && !resetPinBtn.dataset.bound) {
      resetPinBtn.dataset.bound = '1';
      resetPinBtn.addEventListener('click', () => {
        profile.pinLatLng = null;
        applyProfile(getActiveEdition(), { syncChecklist: false, syncSimulator: true });
      });
    }

    const syncProfileBtn = document.getElementById('sk-map-sync-profile-btn');
    if (syncProfileBtn && !syncProfileBtn.dataset.bound) {
      syncProfileBtn.dataset.bound = '1';
      syncProfileBtn.addEventListener('click', () => {
        const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
        const rawPin = profile.pinLatLng;
        const pinLat = Array.isArray(rawPin) ? Number(rawPin[0]) : (rawPin && typeof rawPin === 'object' ? Number(rawPin.lat) : NaN);
        const pinLng = Array.isArray(rawPin) ? Number(rawPin[1]) : (rawPin && typeof rawPin === 'object' ? Number(rawPin.lng) : NaN);
        const coords = Number.isFinite(pinLat) && Number.isFinite(pinLng) ? [pinLat, pinLng] : reg.center;
        const nearest = typeof findNearestSkTownRm === 'function' ? findNearestSkTownRm(coords[0], coords[1]) : null;
        const town = nearest ? nearest.town : (String(reg.towns || '').split(/[&,]/)[0].trim() || reg.label);
        const rm = nearest ? `RM ${nearest.rmNum} (${nearest.rmName})` : '';
        const location = nearest ? `${nearest.town} (${rm})` : `${reg.towns} (${reg.label})`;
        window.dispatchEvent(new CustomEvent('baler:sync-map-to-profile', {
          detail: {
            soilZone: profile.zone,
            region: profile.region,
            location,
            town,
            rm,
          },
        }));
        if (!syncProfileBtn.dataset.origHtml) {
          syncProfileBtn.dataset.origHtml = syncProfileBtn.innerHTML;
        }
        syncProfileBtn.innerHTML = 'Synced &#10003;';
        syncProfileBtn.classList.add('is-synced');
        clearTimeout(syncProfileBtn._syncTimer);
        syncProfileBtn._syncTimer = setTimeout(() => {
          syncProfileBtn.innerHTML = syncProfileBtn.dataset.origHtml;
          syncProfileBtn.classList.remove('is-synced');
        }, 1800);
      });
    }

    let skResizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(skResizeTimer);
      skResizeTimer = setTimeout(() => {
        if (!skMap) return;
        try {
          skMap.invalidateSize();
          fitSkMap();
        } catch (err) {}
      }, 150);
    });

    if (mapEl.offsetWidth > 0) {
      fitSkMap();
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

    const cIdx = CONSUMER_PAGES.findIndex((p) => p.id === pageMeta.id);
    const prevBtn = document.getElementById('pager-prev');
    const nextBtn = document.getElementById('pager-next');
    const statusEl = document.getElementById('pager-status');
    if (prevBtn) {
      if (cIdx >= 0) {
        const prevPage = CONSUMER_PAGES[cIdx - 1];
        if (prevPage) {
          prevBtn.href = `#${prevPage.id}`;
          prevBtn.textContent = `\u2190 Previous: ${prevPage.label}`;
          prevBtn.classList.remove('is-hidden');
        } else {
          prevBtn.classList.add('is-hidden');
        }
      } else {
        prevBtn.href = '#summary';
        prevBtn.textContent = '\u2190 Back to Dashboard';
        prevBtn.classList.remove('is-hidden');
      }
    }
    if (nextBtn) {
      const nextPage = cIdx >= 0 ? CONSUMER_PAGES[cIdx + 1] : null;
      if (nextPage) {
        nextBtn.href = `#${nextPage.id}`;
        nextBtn.textContent = `Next: ${nextPage.label} \u2192`;
        nextBtn.classList.remove('is-hidden');
      } else {
        nextBtn.classList.add('is-hidden');
      }
    }
    if (statusEl) {
      statusEl.textContent = cIdx >= 0
        ? `Page ${cIdx + 1} of ${CONSUMER_PAGES.length} · ${pageMeta.label}`
        : pageMeta.label;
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

  let marketsAdviceShowAll = false;
  let activeCattleCalcUnit = 'cwt';
  const LIVESTOCK_MARKET_IDS = new Set(['feeder_steers', 'feeder_calves', 'fed_steers']);

  function getSelectedMarketCommodity() {
    return window.__balerMarketsCommodity || 'canola';
  }

  function isLivestockMarketCommodity(id) {
    return LIVESTOCK_MARKET_IDS.has(id || getSelectedMarketCommodity());
  }

  function getMarketProductMeta(selId) {
    const map = {
      canola: { id: 'canola', cropKey: 'canola', name: 'Canola (#1 Canada)', shortName: 'Canola', match: /canola/i, defaultMonths: 5 },
      wheat: { id: 'wheat', cropKey: 'cwrs', name: 'Spring Wheat (1 CWRS 13.5%)', shortName: 'CWRS Wheat', match: /wheat|cwrs/i, defaultMonths: 4 },
      durum: { id: 'durum', cropKey: 'durum', name: 'Durum (1 CWAD 13.0%)', shortName: 'CWAD Durum', match: /durum/i, defaultMonths: 5 },
      barley: { id: 'barley', cropKey: 'barley', name: 'Feed & Malt Barley', shortName: 'Barley', match: /barley/i, defaultMonths: 4 },
      oats: { id: 'oats', cropKey: 'oats', name: 'Milling Oats (#2 · 34 lb/bu)', shortName: 'Milling Oats', match: /oat/i, defaultMonths: 4 },
      peas: { id: 'peas', cropKey: 'peas', name: 'Yellow & Green Peas (#2)', shortName: 'Peas', match: /pea/i, defaultMonths: 5 },
      lentils: { id: 'lentils', cropKey: 'lentils', name: 'Red & Green Lentils', shortName: 'Lentils', match: /lentil/i, defaultMonths: 4 },
      flax: { id: 'flax', cropKey: 'flax', name: 'Brown Flax (#1 CW)', shortName: 'Brown Flax', match: /flax/i, defaultMonths: 2 },
      feeder_calves: { id: 'feeder_calves', cropKey: 'feeder_calves', name: 'Feeder Calves (SK · 500–600 lb)', shortName: 'Feeder Calves', isCattle: true },
      feeder_steers: { id: 'feeder_steers', cropKey: 'feeder_steers', name: 'Feeder Steers (SK · 700–900 lb)', shortName: 'Feeder Steers', isCattle: true },
      fed_steers: { id: 'fed_steers', cropKey: 'fed_steers', name: 'Fed Slaughter Steers (SK / AB Direct)', shortName: 'Fed Steers', isCattle: true },
    };
    return map[selId] || map.canola;
  }

  function getLiveCattleBenchmarksSafe(ed) {
    const E = window.BalerEconomics;
    if (E && typeof E.deriveLiveCattleBenchmarks === 'function') {
      return E.deriveLiveCattleBenchmarks(ed);
    }
    return {
      fedLiveCwt: 285,
      fedRailCwt: 485,
      lpiFedCwt: 302,
      lpiFeederCwt: 438,
      lpiCalfCwt: 561,
      cullCowLb: 2.05,
    };
  }

  function lookupSlsPriceSafe(wt, sex, cBm) {
    const E = window.BalerEconomics;
    if (E && typeof E.lookupSlsPricePerLb === 'function') {
      return E.lookupSlsPricePerLb(wt, sex, cBm);
    }
    return wt <= 600 ? 5.65 : 4.45;
  }

  function formatSlsRangeInUnit(rawRangeStr, liveU) {
    const s = String(rawRangeStr || '');
    const nums = s.match(/\d+(?:\.\d+)?/g);
    if (!nums || !nums.length) return s;
    const fmt = (n) => (liveU === 'lb' ? `$${n.toFixed(2)}` : `$${(n * 100).toFixed(0)}`);
    if (nums.length >= 2) return `${fmt(Number(nums[0]))} – ${fmt(Number(nums[1]))}`;
    return fmt(Number(nums[0]));
  }

  function renderMarketsBenchmarks(ed) {
    const stripEl = document.getElementById('markets-benchmarks-strip');
    const sourcesEl = document.getElementById('market-sources-grid');
    const crops = (ed && ed.crops) || {};
    const liv = (ed && ed.livestock) || {};
    const ice = crops.iceFutures || null;
    const pdq = crops.pdqRegional || null;
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const activeQuadKey = reg.pdqQuadrant || 'nw';
    const selId = getSelectedMarketCommodity();
    const meta = getMarketProductMeta(selId);
    const isCattle = Boolean(meta.isCattle);

    if (stripEl) {
      const U = window.BalerUnits;
      const u = U ? U.getUnit() : 'bu';
      const secU = u === 't' ? 'bu' : (u === 'lb' ? 'bu' : 't');
      const liveU = u === 'lb' ? 'lb' : 'cwt';
      const issueDate = (pdq && pdq.asOf) || getCoreMetrics(ed).issueDate;

      const fmtCropVal = (val, fromUnit, cropKey, targetUnit, opts = {}) => {
        if (val == null || !Number.isFinite(Number(val))) return '<span class="muted">N/A</span>';
        if (!U) return `$${Number(val).toFixed(2)}`;
        const conv = U.convertPrice(Number(val), fromUnit, targetUnit, cropKey);
        return U.formatPrice(conv, targetUnit, cropKey, opts);
      };

      const fmtCropRange = (lo, hi, fromUnit, cropKey, targetUnit) => {
        if (!U) return `$${Number(lo).toFixed(2)}–$${Number(hi).toFixed(2)}`;
        const cLo = U.convertPrice(Number(lo), fromUnit, targetUnit, cropKey);
        const cHi = U.convertPrice(Number(hi), fromUnit, targetUnit, cropKey);
        return `${U.formatPrice(cLo, targetUnit, cropKey)}–${U.formatPrice(cHi, targetUnit, cropKey)}`;
      };

      const fmtLivePerLb = (perLb) => (liveU === 'lb' ? `$${Number(perLb).toFixed(2)}/lb` : `$${(Number(perLb) * 100).toFixed(2)}/cwt`);
      const fmtLiveCwt = (perCwt) => (liveU === 'lb' ? `$${(Number(perCwt) / 100).toFixed(2)}/lb` : `$${Number(perCwt).toFixed(2)}/cwt`);

      let leftCard = '';
      let rightCard = '';

      if (isCattle) {
        const cBm = getLiveCattleBenchmarksSafe(ed);
        const lpiUrl = liv.lpiUrl || 'https://www.scic.ca/livestock-price-insurance';
        const abpUrl = 'https://abpdaily.com/cattle-report/';
        const canfaxUrl = liv.canfaxUrl || 'https://abpdaily.com/current-markets-forecasts/canfax-report-for-the-week-of-december-21-2026/';
        const slsUrl = liv.slsUrl || 'https://www.saskatoonlivestocksales.com/market-report/';

        const cattleRows = selId === 'feeder_calves'
          ? [
              { label: 'SCIC LPI Calf Coverage Floor', primary: fmtLiveCwt(cBm.lpiCalfCwt), sub: 'Feb–Jun Window', note: 'SK CAD put-option floor' },
              { label: 'SCIC LPI Feeder (Mar 22)', primary: fmtLiveCwt(436), sub: 'SK/MB Index', note: 'Backgrounded calf bridge' },
              { label: 'SCIC LPI Feeder (Sep 6)', primary: fmtLiveCwt(444), sub: 'SK/MB Index', note: 'Fall yearling floor' },
              { label: 'CME Live Cattle (Feb / Apr)', primary: '$227.05 / $230.15', sub: 'USD/cwt', note: 'U.S. feeder demand anchor' },
            ]
          : selId === 'feeder_steers'
            ? [
                { label: 'SCIC LPI Feeder (Mar 22)', primary: fmtLiveCwt(436), sub: 'SK/MB Index', note: 'Near-term winter floor' },
                { label: 'SCIC LPI Feeder (May 17)', primary: fmtLiveCwt(438), sub: 'SK/MB Index', note: 'Spring grass/feedlot floor' },
                { label: 'SCIC LPI Feeder (Sep 6)', primary: fmtLiveCwt(444), sub: 'SK/MB Index', note: 'Fall feeder protection' },
                { label: 'CME Live Cattle (Feb / Apr)', primary: '$227.05 / $230.15', sub: 'USD/cwt', note: 'N.A. futures benchmark' },
              ]
            : [
                { label: 'CME Live Cattle (Dec / Feb)', primary: '$221.45 / $227.05', sub: 'USD/cwt', note: 'U.S. futures ref' },
                { label: 'CME Live Cattle (Apr)', primary: '$230.15', sub: 'USD/cwt', note: 'Spring fed contract' },
                { label: 'SCIC LPI Fed (Mar 22)', primary: fmtLiveCwt(288), sub: 'SK/MB Index', note: 'CAD put floor' },
                { label: 'SCIC LPI Fed (May / Jun)', primary: liveU === 'lb' ? '$3.02–$3.06/lb' : '$302–$306/cwt', sub: 'SK/MB Index', note: 'Peak spring floor' },
              ];

        leftCard = `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>CME Futures &amp; SCIC LPI Options &mdash; ${escHtml(meta.shortName)}</h3>
                <div class="cred-meta">
                  <span class="cred-tier tier-commission">Industry &amp; Exchange Summary</span>
                  <span class="cred-date">As of ${escHtml(issueDate)}</span>
                  ${renderSourceLink(lpiUrl, 'SCIC LPI Connect')}
                  ${renderSourceLink(abpUrl, 'ABP / CME Feed')}
                </div>
              </div>
              <span class="badge badge-success">CAD/${liveU} + CME USD</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>Contract / LPI Floor</th>
                    <th class="num-col">Level</th>
                    <th>Hedging Role</th>
                  </tr>
                </thead>
                <tbody>
                  ${cattleRows
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${escHtml(r.label)}</strong></td>
                      <td class="mono num-col"><strong>${escHtml(r.primary)}</strong><div class="pdq-sub">${escHtml(r.sub)}</div></td>
                      <td>${escHtml(r.note)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <p class="section-sub" style="margin-top:8px;font-size:12px;">SCIC Western LPI functions as a Saskatchewan CAD put-option floor (no margin calls; protects both futures &amp; CAD/USD basis). Purchase Tue–Thu 3:00 PM–12:00 AM SK CST (winter).</p>
          </article>
        `;

        if (selId === 'fed_steers') {
          const fedCashRows = [
            { market: 'AB Direct Fed Steers (Live Avg)', val: fmtLiveCwt(cBm.fedLiveCwt), note: 'Mid-to-upper $280s/cwt Canfax live avg', highlight: true },
            { market: 'AB Direct Dressed Rail Delivered', val: fmtLiveCwt(cBm.fedRailCwt), note: 'Early Jan–early Feb packer pickup', highlight: false },
            { market: 'Alberta vs. Nebraska Cash Basis', val: '-$10.50/cwt', note: 'Weekly packer basis spread (Canfax)', highlight: false },
            { market: 'SK D1 / D2 Cull Cows (SLS Ring)', val: fmtLivePerLb(cBm.cullCowLb), note: 'SLS $1.90–$2.20/lb · Boner $234.36/cwt', highlight: false },
            { market: 'U.S. Cash Live / Rail Reference', val: '$210–$216 / $330–$335', note: 'USD/cwt North & South packers', highlight: false },
          ];
          rightCard = `
            <article class="panel benchmark-card">
              <div class="section-header" style="margin-bottom:8px;">
                <div>
                  <h3>Western Canadian Fed &amp; Cull Cash Prices (CAD/${liveU})</h3>
                  <div class="cred-meta">
                    <span class="cred-tier tier-commission">Reported Close / Industry Summary</span>
                    <span class="cred-date">${escHtml(liv.summaryDate || issueDate)}</span>
                    ${renderSourceLink(canfaxUrl, 'Canfax / ABP Daily')}
                    ${renderSourceLink(slsUrl, 'SLS Saskatoon')}
                  </div>
                </div>
                <span class="badge badge-primary">Fed Cattle Focus</span>
              </div>
              <div class="table-scroll">
                <table class="data-table compact-market-table">
                  <thead>
                    <tr>
                      <th>Western Cash Benchmark</th>
                      <th class="num-col">Reported Price</th>
                      <th>Delivery / Grade Context</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fedCashRows
                      .map(
                        (r) => `
                      <tr class="${r.highlight ? 'your-zone-row' : ''}">
                        <td><strong>${escHtml(r.market)}</strong>${r.highlight ? ' <span class="badge badge-primary" style="margin-left:4px;font-size:10px;padding:1px 6px;">Primary Ref</span>' : ''}</td>
                        <td class="mono num-col"><strong>${escHtml(r.val)}</strong></td>
                        <td>${escHtml(r.note)}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </article>
          `;
        } else {
          const allSls = Array.isArray(liv.slsWeights) ? liv.slsWeights : [];
          const isCalf = selId === 'feeder_calves';
          const filteredSls = allSls.filter((w) => {
            const wt = parseInt(String(w.weight || ''), 10);
            return isCalf ? wt <= 600 : wt >= 700;
          });
          const highlightWt = isCalf ? 500 : 800;
          rightCard = `
            <article class="panel benchmark-card">
              <div class="section-header" style="margin-bottom:8px;">
                <div>
                  <h3>SK Auction Ring Cash &mdash; ${isCalf ? 'Feeder Calves (300–600 lb)' : 'Feeder Steers &amp; Yearlings (700–1000 lb)'} (CAD/${liveU})</h3>
                  <div class="cred-meta">
                    <span class="cred-tier tier-commission">SK Auction Ring</span>
                    <span class="cred-date">${escHtml(liv.summaryDate || issueDate)}</span>
                    ${renderSourceLink(slsUrl, 'SLS Saskatoon')}
                    ${renderSourceLink(canfaxUrl, 'Canfax Weekly')}
                  </div>
                </div>
                <span class="badge badge-primary">Active Unit: ${liveU.toUpperCase()}</span>
              </div>
              <div class="table-scroll">
                <table class="data-table compact-market-table">
                  <thead>
                    <tr>
                      <th>Weight Class</th>
                      <th class="num-col">Steers (CAD/${liveU})</th>
                      <th class="num-col">Heifers (CAD/${liveU})</th>
                      <th class="num-col">Est. Steer $/hd</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredSls
                      .map((w) => {
                        const wtNum = parseInt(String(w.weight || ''), 10) || 550;
                        const isMatch = wtNum === highlightWt;
                        const midLb = lookupSlsPriceSafe(wtNum, 'steer', cBm);
                        const estHead = Math.round(wtNum * midLb);
                        return `
                        <tr class="${isMatch ? 'your-zone-row' : ''}">
                          <td><strong>${escHtml(w.weight)}</strong>${isMatch ? ' <span class="badge badge-primary" style="margin-left:4px;font-size:10px;padding:1px 6px;">Benchmark</span>' : ''}</td>
                          <td class="mono num-col"><strong>${escHtml(formatSlsRangeInUnit(w.steers, liveU))}</strong></td>
                          <td class="mono num-col">${escHtml(formatSlsRangeInUnit(w.heifers, liveU))}</td>
                          <td class="mono num-col">$${estHead.toLocaleString()}/hd</td>
                        </tr>
                      `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            </article>
          `;
        }
      } else if (selId === 'canola' && ice && Array.isArray(ice.contracts)) {
        const fmtIceVal = (cadTonne, cadBu) => {
          if (!U) return `$${Number(cadTonne).toFixed(2)}`;
          const baseVal = u === 't' ? Number(cadTonne) : U.convertPrice(Number(cadBu), 'bu', u, 'canola');
          return U.formatPrice(baseVal, u, 'canola');
        };
        leftCard = `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>ICE Canola Futures &amp; Options (#1 RS &middot; CAD/${u})</h3>
                ${renderCredibilityMeta(ice)}
              </div>
              <span class="badge badge-success">Active Unit: ${u.toUpperCase()}</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>Contract</th>
                    <th class="num-col">CAD / ${u}</th>
                    <th class="num-col">CAD / ${secU}</th>
                    <th class="num-col">Chg</th>
                    <th class="num-col">Vol</th>
                  </tr>
                </thead>
                <tbody>
                  ${ice.contracts
                    .map((c) => {
                      const secVal = secU === 't'
                        ? U ? U.formatPrice(c.cadTonne, 't', 'canola') : `$${Number(c.cadTonne).toFixed(2)}`
                        : U ? U.formatPrice(c.cadBu, 'bu', 'canola') : `$${Number(c.cadBu).toFixed(2)}`;
                      return `
                      <tr>
                        <td><strong>${escHtml(c.contract)}</strong></td>
                        <td class="mono num-col"><strong>${fmtIceVal(c.cadTonne, c.cadBu)}</strong></td>
                        <td class="mono num-col">${secVal}</td>
                        <td class="mono num-col" style="color:var(--success);">${escHtml(c.changePct)}</td>
                        <td class="mono num-col">${escHtml(c.volume)}</td>
                      </tr>
                    `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
            <p class="section-sub" style="margin-top:8px;font-size:12px;">World canola futures &amp; ICE options benchmark (SCIC/CGC 50 lb/bu · 44.09 bu/t). Subtract your local elevator's basis to verify SK cash bids.</p>
          </article>
        `;
      } else {
        const activeQuad = (pdq && pdq.quadrants && (pdq.quadrants[activeQuadKey] || pdq.quadrants.nw)) || {};
        const forwardSpecs = {
          wheat: {
            title: `MGEX HRS Futures &amp; SK Wheat Forward Options (CAD/${u})`,
            tier: 'Commission &amp; Broker Desk',
            url: 'https://www.pdqinfo.ca/',
            urlLabel: 'PDQ / Rayglen',
            note: 'MGEX HRS futures &amp; options drive CWRS price discovery (60 lb/bu · 36.74 bu/t). Watch BoC CAD/USD and elevator protein spreads (13.5% vs 14.5%).',
            rows: [
              { label: 'Spot 1 CWRS 13.5% (Your Region)', p1: fmtCropVal(activeQuad.cwrsBu ?? 8.45, 'bu', 'cwrs', u), p2: fmtCropVal(activeQuad.cwrsBu ?? 8.45, 'bu', 'cwrs', secU), note: 'PDQ SK elevator avg' },
              { label: 'Apr–May Deferred CWRS', p1: fmtCropRange(8.00, 8.25, 'bu', 'cwrs', u), p2: fmtCropRange(8.00, 8.25, 'bu', 'cwrs', secU), note: 'Central SK deferred target' },
              { label: 'Spot 1 CPSR 11.5% (Your Region)', p1: fmtCropVal(activeQuad.cpsrBu ?? 7.45, 'bu', 'cpsr', u), p2: fmtCropVal(activeQuad.cpsrBu ?? 7.45, 'bu', 'cpsr', secU), note: 'Feed/milling spread' },
              { label: 'Futures &amp; Options Strategy', p1: 'MGEX HRS Puts/Calls', p2: 'GTC Basis + Protein', note: 'Lock carry into spring' },
            ],
          },
          durum: {
            title: `CWAD Durum Forward Contracts &amp; Target Options (CAD/${u})`,
            tier: 'Cash-Led Market (No Exchange)',
            url: 'https://www.rayglen.com/grain-news/',
            urlLabel: 'Rayglen / PDQ',
            note: 'Durum has no liquid North American futures or options exchange (60 lb/bu · 36.74 bu/t). Manage price risk via staggered GTC deferred FOB targets and grade testing.',
            rows: [
              { label: 'Spot #1 CWAD 13.0% (SK PDQ)', p1: fmtCropVal(activeQuad.cwadBu ?? 7.83, 'bu', 'durum', u), p2: fmtCropVal(activeQuad.cwadBu ?? 7.83, 'bu', 'durum', secU), note: 'Nearby elevator cash' },
              { label: 'Spring / Summer #1 FOB Target', p1: fmtCropVal(9.00, 'bu', 'durum', u), p2: fmtCropVal(9.00, 'bu', 'durum', secU), note: 'Deferred firm GTC target' },
              { label: 'Off-Spec / Feed Durum', p1: fmtCropRange(6.00, 6.25, 'bu', 'durum', u), p2: fmtCropRange(6.00, 6.25, 'bu', 'durum', secU), note: 'Check vomitoxin/DON' },
              { label: 'Hedging Mechanism', p1: 'Staggered GTC FOB', p2: 'Deferred Delivery', note: 'No futures exchange' },
            ],
          },
          peas: {
            title: `Yellow &amp; Green Peas Forward / AOG Contracts (CAD/${u})`,
            tier: 'Broker &amp; Commission Desk',
            url: 'https://www.rayglen.com/grain-news/',
            urlLabel: 'Rayglen Pulses',
            note: 'Pulses trade via cash and Act-of-God (AOG) forward production contracts (60 lb/bu · 36.74 bu/t). Watch India/China import duty updates closely.',
            rows: [
              { label: 'Spot #2 Yellow Peas (Your Region)', p1: fmtCropVal(activeQuad.peasBu ?? 10.42, 'bu', 'peas', u), p2: fmtCropVal(activeQuad.peasBu ?? 10.42, 'bu', 'peas', secU), note: 'PDQ SK cash avg' },
              { label: '2027 New-Crop Yellow AOG', p1: fmtCropRange(10.50, 11.00, 'bu', 'peas', u), p2: fmtCropRange(10.50, 11.00, 'bu', 'peas', secU), note: '10–15 bu/ac AOG slice' },
              { label: 'Green Peas Spot / AOG', p1: fmtCropRange(9.50, 10.50, 'bu', 'peas', u), p2: fmtCropRange(9.50, 10.50, 'bu', 'peas', secU), note: 'Watch bleach % specs' },
              { label: 'Contract Options', p1: 'AOG Production', p2: 'Firm FOB Targets', note: 'Avoid bare short sales' },
            ],
          },
          barley: {
            title: `Barley Feedlot Benchmarks &amp; Malt Contract Options (CAD/${u})`,
            tier: 'SK Broker &amp; Feedlot Desk',
            url: 'https://www.rayglen.com/grain-news/',
            urlLabel: 'Rayglen / Canfax',
            note: 'Barley is cash-led by Lethbridge feedlot alley and Prairie maltsters (48 lb/bu · 45.93 bu/t). Always lab-test germination and chitting before locking feed.',
            rows: [
              { label: 'SK FOB Farm Feed Barley', p1: fmtCropRange(5.00, 5.25, 'bu', 'barley', u), p2: fmtCropRange(5.00, 5.25, 'bu', 'barley', secU), note: '48 lb+ test weight' },
              { label: 'Lethbridge Feedlot Delivered Ref', p1: fmtCropVal(5.55, 'bu', 'barley', u), p2: fmtCropVal(5.55, 'bu', 'barley', secU), note: 'Freight-adjusted anchor' },
              { label: 'Selected 2-Row Malt Barley', p1: fmtCropVal(6.25, 'bu', 'barley', u), p2: fmtCropVal(6.25, 'bu', 'barley', secU), note: 'Maltster spec premium' },
              { label: 'Contract Options', p1: 'Deferred Bunk Del.', p2: 'Malt Sample Offer', note: 'Check corn import ceiling' },
            ],
          },
          oats: {
            title: `CBOT Oats Futures &amp; SK Milling Contracts (CAD/${u})`,
            tier: 'Exchange &amp; Mill Desk',
            url: 'https://www.rayglen.com/grain-news/',
            urlLabel: 'Rayglen / CBOT',
            note: 'Converted using official Canadian Imperial weight: 34 lb/bu (64.84 bu/t) — NOT US 32 lb/bu. Milling buyers demand heavy test weight and low glyphosate residue.',
            rows: [
              { label: 'East SK Mill Spot #2 Milling', p1: fmtCropRange(4.50, 5.00, 'bu', 'oats', u), p2: fmtCropRange(4.50, 5.00, 'bu', 'oats', secU), note: 'Delivered mill basis' },
              { label: '2027 New-Crop Milling Del.', p1: fmtCropVal(4.00, 'bu', 'oats', u), p2: fmtCropVal(4.00, 'bu', 'oats', secU), note: 'Forward fall delivery' },
              { label: 'Off-Spec / Feed Oats', p1: fmtCropRange(3.25, 3.60, 'bu', 'oats', u), p2: fmtCropRange(3.25, 3.60, 'bu', 'oats', secU), note: 'Light test weight discount' },
              { label: 'Futures &amp; Options', p1: 'CBOT Oats Options', p2: 'Deferred Mill GTC', note: 'Lock Q1/Q2 mill slots' },
            ],
          },
          lentils: {
            title: `Lentils Spot &amp; New-Crop AOG Contracts (CAD/${u})`,
            tier: 'SK Pulse Broker Desk',
            url: 'https://www.rayglen.com/grain-news/',
            urlLabel: 'Rayglen Pulses',
            note: 'Lentils trade primarily on CAD/lb FOB farm (60 lb/bu · 36.74 bu/t) via broker desks with zero futures exchange; manage risk through staged cash &amp; AOG slices.',
            rows: [
              { label: 'Red Lentils Spot (#2)', p1: fmtCropRange(0.22, 0.24, 'lb', 'lentils', u), p2: fmtCropRange(0.22, 0.24, 'lb', 'lentils', secU), note: 'FOB farm · freight-sensitive' },
              { label: 'Small Green Lentils (#1)', p1: fmtCropVal(0.25, 'lb', 'lentils', u), p2: fmtCropVal(0.25, 'lb', 'lentils', secU), note: 'Steady export demand' },
              { label: 'Large Green Lentils (#2 / #1)', p1: fmtCropRange(0.30, 0.32, 'lb', 'lentils', u), p2: fmtCropRange(0.30, 0.32, 'lb', 'lentils', secU), note: 'Top grade premium' },
              { label: 'Contract Options', p1: 'AOG New-Crop', p2: 'Firm FOB GTC', note: 'Australian supply watch' },
            ],
          },
          flax: {
            title: `Brown &amp; Yellow Flax Forward Contracts (CAD/${u})`,
            tier: 'SK Specialty Broker Desk',
            url: 'https://www.rayglen.com/grain-news/',
            urlLabel: 'Rayglen Flax',
            note: 'Flax is a cash-led specialty market (56 lb/bu · 39.37 bu/t) with strong carry rewards on deferred winter/spring FOB contracts.',
            rows: [
              { label: 'Spot #1 Brown Flax (SK FOB)', p1: fmtCropRange(16.00, 17.00, 'bu', 'flax', u), p2: fmtCropRange(16.00, 17.00, 'bu', 'flax', secU), note: 'Nearby farm pickup' },
              { label: 'Moose Jaw Deferred (Feb Del.)', p1: fmtCropVal(16.78, 'bu', 'flax', u), p2: fmtCropVal(16.78, 'bu', 'flax', secU), note: 'Verified winter carry' },
              { label: 'Spring GTC Target (#1 Brown)', p1: fmtCropVal(17.25, 'bu', 'flax', u), p2: fmtCropVal(17.25, 'bu', 'flax', secU), note: 'Tight Prairie supply' },
              { label: 'Yellow Flax (#1 Milling)', p1: fmtCropVal(19.00, 'bu', 'flax', u), p2: fmtCropVal(19.00, 'bu', 'flax', secU), note: 'Limited buyer slots' },
            ],
          },
        };
        const spec = forwardSpecs[selId] || forwardSpecs.wheat;
        leftCard = `
          <article class="panel benchmark-card">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h3>${spec.title}</h3>
                <div class="cred-meta">
                  <span class="cred-tier tier-broker">${spec.tier}</span>
                  <span class="cred-date">As of ${escHtml(issueDate)}</span>
                  ${renderSourceLink(spec.url, spec.urlLabel)}
                </div>
              </div>
              <span class="badge badge-success">Active Unit: ${u.toUpperCase()}</span>
            </div>
            <div class="table-scroll">
              <table class="data-table compact-market-table">
                <thead>
                  <tr>
                    <th>Contract / Option</th>
                    <th class="num-col">CAD / ${u}</th>
                    <th>Market Context</th>
                  </tr>
                </thead>
                <tbody>
                  ${spec.rows
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${r.label}</strong></td>
                      <td class="mono num-col"><strong>${r.p1}</strong><div class="pdq-sub">(${r.p2}${String(r.p2).startsWith('$') ? `/${secU}` : ''})</div></td>
                      <td>${escHtml(r.note)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <p class="section-sub" style="margin-top:8px;font-size:12px;">${spec.note}</p>
          </article>
        `;
      }

      if (!isCattle) {
        const quadKeys = ['nw', 'sw', 'ne', 'se'];
        const activeQuad = (pdq && pdq.quadrants && (pdq.quadrants[activeQuadKey] || pdq.quadrants.nw)) || {};
        const fmtPdqCell = (bu, tonne, cropKey) => {
          if (bu == null && tonne == null) return '<span class="muted">N/A</span>';
          if (!U) return `<div><strong>$${Number(bu).toFixed(2)}</strong><span class="pdq-sub">($${Number(tonne || 0).toFixed(0)}/t)</span></div>`;
          const primary = u === 't' && tonne != null ? Number(tonne) : U.convertPrice(Number(bu), 'bu', u, cropKey);
          const secondary = secU === 't' && tonne != null ? Number(tonne) : U.convertPrice(Number(bu), 'bu', secU, cropKey);
          return `<div><strong>${U.formatPrice(primary, u, cropKey)}</strong><span class="pdq-sub">(${U.formatPrice(secondary, secU, cropKey, { decimals: secU === 't' ? 0 : 2, withUnit: true })})</span></div>`;
        };

        const pdqMapped = {
          canola: { cols: [{ head: '#1 Canola', buF: 'canolaBu', tF: 'canolaTonne', cKey: 'canola' }], showCurve: true },
          wheat: { cols: [{ head: '1 CWRS 13.5%', buF: 'cwrsBu', tF: 'cwrsTonne', cKey: 'cwrs' }, { head: '1 CPSR 11.5%', buF: 'cpsrBu', tF: 'cpsrTonne', cKey: 'cpsr' }], showCurve: false },
          durum: { cols: [{ head: '1 CWAD 13.0%', buF: 'cwadBu', tF: 'cwadTonne', cKey: 'durum' }], showCurve: false },
          peas: { cols: [{ head: '#2 Yellow Peas', buF: 'peasBu', tF: 'peasTonne', cKey: 'peas' }], showCurve: false },
        };

        if (pdq && pdq.quadrants && pdqMapped[selId]) {
          const cfg = pdqMapped[selId];
          const curve = (cfg.showCurve && activeQuad && activeQuad.canolaCurve) || {};
          const curvePairs = cfg.showCurve
            ? [
                ['Spot', curve.spot],
                ['Jan', curve.jan],
                ['Feb', curve.feb],
                ['Mar', curve.mar],
                ['May', curve.may],
                ['Jul', curve.jul],
                ['Sep', curve.sep],
              ].filter((pair) => Number.isFinite(Number(pair[1])))
            : [];

          rightCard = `
            <article class="panel benchmark-card">
              <div class="section-header" style="margin-bottom:8px;">
                <div>
                  <h3>PDQ SK Regional Cash &mdash; ${escHtml(meta.shortName)} (CAD/${u})</h3>
                  <div class="cred-meta">
                    <span class="cred-tier tier-commission">${escHtml(pdq.sourceTier || 'Producer Commission Index')}</span>
                    <span class="cred-date">As of ${escHtml(pdq.asOf || issueDate)}</span>
                    ${renderSourceLink(pdq.sourceUrl, 'PDQinfo.ca')}
                    ${renderSourceLink(pdq.dailyReportUrl, 'PDQ Grain Table')}
                    ${cfg.showCurve ? renderSourceLink(pdq.canolaCurveUrl, 'PDQ Canola Curve') : ''}
                  </div>
                </div>
                <span class="badge badge-primary">${escHtml(activeQuad?.label || reg.label)} Focus</span>
              </div>
              <div class="table-scroll">
                <table class="data-table compact-market-table">
                  <thead>
                    <tr>
                      <th>SK Quadrant</th>
                      ${cfg.cols.map((c) => `<th class="num-col">${escHtml(c.head)}</th>`).join('')}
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
                            ${cfg.cols.map((c) => `<td class="mono num-col">${fmtPdqCell(q[c.buF], q[c.tF], c.cKey)}</td>`).join('')}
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
                  <span class="canola-curve-title">${escHtml(activeQuad.label)} PDQ Canola Deferred Curve (CAD/${u}):</span>
                  <div class="canola-curve-chips">
                    ${curvePairs
                      .map(([mo, val]) => {
                        const cv = U ? U.formatPrice(U.convertPrice(Number(val), 'bu', u, 'canola'), u, 'canola') : `$${Number(val).toFixed(2)}`;
                        return `<span class="curve-chip"><span>${escHtml(mo)}</span> <strong class="mono">${cv}</strong></span>`;
                      })
                      .join('')}
                  </div>
                </div>
              `
                  : ''
              }
            </article>
          `;
        } else {
          const nonPdqMap = {
            barley: { unit: 'bu', cropKey: 'barley', vals: { nw: 5.00, sw: 5.25, ne: 5.00, se: 5.10 }, notes: { nw: 'Feedlot / FOB North', sw: 'Closest to Lethbridge pull', ne: 'Local cattle & malt pull', se: 'SE SK feed / rail' } },
            oats: { unit: 'bu', cropKey: 'oats', vals: { nw: 4.50, sw: null, ne: 4.75, se: 5.00 }, notes: { nw: 'West-Central mill bid', sw: 'Thin SW oat acreage', ne: 'Yorkton / East SK mills', se: 'SE mill & US rail premium' } },
            lentils: { unit: 'lb', cropKey: 'lentils', vals: { nw: 0.22, sw: 0.24, ne: 0.22, se: 0.23 }, notes: { nw: 'Red #2 FOB North-West', sw: 'Strongest SW pulse corridor', ne: 'East-Central FOB', se: 'SE SK pulse processors' } },
            flax: { unit: 'bu', cropKey: 'flax', vals: { nw: 16.00, sw: 17.00, ne: 16.50, se: 16.50 }, notes: { nw: 'FOB farm pickup', sw: 'Moose Jaw / SW corridor', ne: 'East-Central SK FOB', se: 'SE SK delivered/FOB' } },
          };
          const np = nonPdqMap[selId] || nonPdqMap.barley;
          const quadLabels = {
            nw: { label: 'NW Sask', areas: 'Saskatoon · North Battleford · Rosetown' },
            sw: { label: 'SW Sask', areas: 'Swift Current · Kindersley · Moose Jaw' },
            ne: { label: 'NE Sask', areas: 'Melfort · Tisdale · Yorkton' },
            se: { label: 'SE Sask', areas: 'Regina · Weyburn · Estevan' },
          };
          rightCard = `
            <article class="panel benchmark-card">
              <div class="section-header" style="margin-bottom:8px;">
                <div>
                  <h3>SK Regional Cash Bids &mdash; ${escHtml(meta.shortName)} (CAD/${u})</h3>
                  <div class="cred-meta">
                    <span class="cred-tier tier-broker">SK Regional Desk</span>
                    <span class="cred-date">As of ${escHtml(issueDate)}</span>
                    ${renderSourceLink('https://www.rayglen.com/grain-news/', 'Rayglen SK Desk')}
                  </div>
                </div>
                <span class="badge badge-primary">${escHtml(quadLabels[activeQuadKey]?.label || reg.label)} Focus</span>
              </div>
              <div class="table-scroll">
                <table class="data-table compact-market-table">
                  <thead>
                    <tr>
                      <th>SK Quadrant</th>
                      <th class="num-col">CAD / ${u}</th>
                      <th class="num-col">CAD / ${secU}</th>
                      <th>Regional Basis Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${quadKeys
                      .map((qk) => {
                        const ql = (pdq && pdq.quadrants && pdq.quadrants[qk]) || quadLabels[qk];
                        const rawVal = np.vals[qk];
                        const isMatch = qk === activeQuadKey;
                        return `
                          <tr class="${isMatch ? 'your-zone-row' : ''}">
                            <td>
                              <div>${escHtml(ql.label)}${isMatch ? ' <span class="badge badge-primary" style="margin-left:4px;font-size:10px;padding:1px 6px;">Your Region</span>' : ''}</div>
                              <div class="pdq-sub">${escHtml(ql.areas || '')}</div>
                            </td>
                            <td class="mono num-col"><strong>${rawVal != null ? fmtCropVal(rawVal, np.unit, np.cropKey, u) : '<span class="muted">N/A</span>'}</strong></td>
                            <td class="mono num-col">${rawVal != null ? fmtCropVal(rawVal, np.unit, np.cropKey, secU) : '<span class="muted">N/A</span>'}</td>
                            <td>${escHtml(np.notes[qk] || '')}</td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            </article>
          `;
        }
      }

      stripEl.innerHTML = `${leftCard}${rightCard}`;
      stripEl.style.display = leftCard || rightCard ? '' : 'none';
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

  function updateCattleMarketCalc() {
    const outEl = document.getElementById('cattle-mkt-output');
    const headEl = document.getElementById('cattle-mkt-head');
    const wtEl = document.getElementById('cattle-mkt-weight');
    const priceEl = document.getElementById('cattle-mkt-price');
    const lpiEl = document.getElementById('cattle-mkt-lpi');
    const costEl = document.getElementById('cattle-mkt-cost');
    const premEl = document.getElementById('cattle-mkt-prem');
    if (!outEl || !headEl || !wtEl || !priceEl || !lpiEl || !costEl || !premEl) return;

    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const liveU = gUnit === 'lb' ? 'lb' : 'cwt';

    if (liveU !== activeCattleCalcUnit) {
      const mult = liveU === 'lb' ? 0.01 : 100;
      const dec = liveU === 'lb' ? 2 : 0;
      priceEl.value = (Number(priceEl.value || 0) * mult).toFixed(dec);
      lpiEl.value = (Number(lpiEl.value || 0) * mult).toFixed(dec);
      priceEl.step = liveU === 'lb' ? '0.05' : '1';
      lpiEl.step = liveU === 'lb' ? '0.05' : '1';
      activeCattleCalcUnit = liveU;
    }

    const pLbl = document.getElementById('cattle-mkt-price-label');
    const lLbl = document.getElementById('cattle-mkt-lpi-label');
    if (pLbl) pLbl.textContent = `Market Price ($/${liveU})`;
    if (lLbl) lLbl.textContent = `SCIC LPI Floor ($/${liveU})`;

    const head = Math.max(1, parseFloat(headEl.value) || 0);
    const weight = Math.max(100, parseFloat(wtEl.value) || 0);
    const priceRaw = Math.max(0, parseFloat(priceEl.value) || 0);
    const lpiRaw = Math.max(0, parseFloat(lpiEl.value) || 0);
    const costPerHd = Math.max(0, parseFloat(costEl.value) || 0);
    const premPerHd = Math.max(0, parseFloat(premEl.value) || 0);

    const pricePerLb = liveU === 'lb' ? priceRaw : priceRaw / 100;
    const lpiPerLb = liveU === 'lb' ? lpiRaw : lpiRaw / 100;

    const grossPerHd = weight * pricePerLb;
    const grossTotal = grossPerHd * head;
    const lpiGrossPerHd = weight * lpiPerLb;
    const totalCostPerHd = costPerHd + premPerHd;
    const totalCostLot = totalCostPerHd * head;
    const netPerHd = grossPerHd - totalCostPerHd;
    const netLot = netPerHd * head;
    const lpiNetPerHd = lpiGrossPerHd - totalCostPerHd;
    const bePerLb = weight > 0 ? totalCostPerHd / weight : 0;
    const bePerCwt = bePerLb * 100;

    const ok = netPerHd >= 0;
    const floorCovers = lpiNetPerHd >= 0;
    const badgeCls = ok ? (floorCovers ? 'badge-success' : 'badge-warning') : 'badge-error';
    const badgeTxt = ok
      ? (floorCovers ? 'PROFITABLE · SCIC LPI FLOOR COVERS CASH COST' : 'PROFITABLE AT SPOT · MONITOR LPI DOWNSIDE FLOOR')
      : 'BELOW CASH BREAK-EVEN · AUDIT FEED OR PURCHASE COST';

    outEl.innerHTML = `
      <div class="calc-row"><span>Gross Proceeds (${head.toLocaleString()} hd &times; ${weight.toLocaleString()} lb)</span><span class="mono">$${Math.round(grossTotal).toLocaleString()} ($${Math.round(grossPerHd).toLocaleString()}/hd)</span></div>
      <div class="calc-row"><span>SCIC LPI Floor Guarantee (Net of $${premPerHd.toFixed(0)}/hd prem)</span><span class="mono">${lpiNetPerHd >= 0 ? '+' : '-'}$${Math.abs(Math.round(lpiNetPerHd)).toLocaleString()}/hd (Floor $${Math.round(lpiGrossPerHd).toLocaleString()}/hd)</span></div>
      <div class="calc-row"><span>Total Cash Cost + LPI Premium</span><span class="mono" style="color:var(--error);">-$${Math.round(totalCostLot).toLocaleString()} ($${Math.round(totalCostPerHd).toLocaleString()}/hd)</span></div>
      <div class="calc-row"><span>Cash Break-Even Price</span><span class="mono">$${bePerCwt.toFixed(2)}/cwt ($${bePerLb.toFixed(2)}/lb)</span></div>
      <div class="calc-row calc-total">
        <span>Estimated Net Cash Margin</span>
        <span class="mono" style="color:${ok ? 'var(--success)' : 'var(--error)'};">
          ${ok ? '+' : '-'}$${Math.abs(Math.round(netPerHd)).toLocaleString()}/hd (${ok ? '+' : '-'}$${Math.abs(Math.round(netLot)).toLocaleString()} total)
        </span>
      </div>
      <div><span class="badge ${badgeCls}">${badgeTxt}</span></div>
    `;
  }

  function renderCarryPresetsForCommodity(ed, selId) {
    if (!els.carryPresets) return;
    const crops = (ed && ed.crops) || {};
    const U = window.BalerUnits;
    const meta = getMarketProductMeta(selId);
    const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
    const quad = crops.pdqRegional?.quadrants?.[reg.pdqQuadrant || 'nw'] || {};

    const presetMap = {
      canola: (crops.carryPresets || []).filter((p) => !/flax/i.test(p.label || '')).map((p) => ({ ...p, cropKey: 'canola', unit: 'bu' })),
      wheat: [
        { label: `${quad.label || 'SK'} CWRS (Spot→May)`, spot: quad.cwrsBu ?? 8.45, deferred: Number(((quad.cwrsBu ?? 8.45) + 0.35).toFixed(2)), months: 4, cropKey: 'cwrs', unit: 'bu' },
        { label: 'Central SK CWRS (Spot→Jul)', spot: 8.15, deferred: 8.60, months: 6, cropKey: 'cwrs', unit: 'bu' },
      ],
      durum: [
        { label: 'SK #1 CWAD (Spot→Summer $9)', spot: quad.cwadBu ?? 7.83, deferred: 9.00, months: 6, cropKey: 'durum', unit: 'bu' },
        { label: 'SW SK CWAD (Spot→Apr)', spot: 7.82, deferred: 8.35, months: 4, cropKey: 'durum', unit: 'bu' },
      ],
      peas: [
        { label: 'SK Yellow Peas (Spot→AOG)', spot: quad.peasBu ?? 10.42, deferred: 10.85, months: 5, cropKey: 'peas', unit: 'bu' },
        { label: 'Green Peas (Spot→Spring)', spot: 9.50, deferred: 10.35, months: 4, cropKey: 'peas', unit: 'bu' },
      ],
      barley: [
        { label: 'SK Feed Barley (Spot→Spring)', spot: 5.10, deferred: 5.45, months: 4, cropKey: 'barley', unit: 'bu' },
        { label: 'Lethbridge Pull (Spot→May)', spot: 5.25, deferred: 5.65, months: 5, cropKey: 'barley', unit: 'bu' },
      ],
      oats: [
        { label: 'East SK Milling Oats (Spot→Spring)', spot: 4.75, deferred: 5.10, months: 4, cropKey: 'oats', unit: 'bu' },
        { label: 'SE SK #2 Oats (Spot→May)', spot: 5.00, deferred: 5.30, months: 5, cropKey: 'oats', unit: 'bu' },
      ],
      lentils: [
        { label: 'Red Lentils #2 (Spot→Spring)', spot: 0.23, deferred: 0.25, months: 4, cropKey: 'lentils', unit: 'lb' },
        { label: 'Large Green #1 (Spot→Spring)', spot: 0.31, deferred: 0.34, months: 4, cropKey: 'lentils', unit: 'lb' },
      ],
      flax: [
        { label: 'Moose Jaw Flax (Dec→Feb)', spot: 15.51, deferred: 16.78, months: 2, cropKey: 'flax', unit: 'bu' },
        { label: 'SK #1 Brown Flax (Spot→Spring)', spot: 16.50, deferred: 17.40, months: 4, cropKey: 'flax', unit: 'bu' },
      ],
    };

    const list = presetMap[selId] || presetMap.canola;
    els.carryPresets.innerHTML = '';
    list.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill';
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        const cKey = p.cropKey || meta.cropKey || 'canola';
        const fromU = p.unit || 'bu';
        activeCarryCropKey = cKey;
        const u = U ? U.getUnit() : 'bu';
        activeCarryUnit = u;
        const dec = u === 'lb' ? 3 : 2;
        const sp = U ? U.convertPrice(Number(p.spot), fromU, u, cKey) : Number(p.spot);
        const df = U ? U.convertPrice(Number(p.deferred), fromU, u, cKey) : Number(p.deferred);
        const st = U ? U.convertPrice(0.04, 'bu', u, cKey) : 0.04;
        if (els.carrySpot) { els.carrySpot.value = sp.toFixed(dec); els.carrySpot.dataset.userEdited = 'true'; }
        if (els.carryDef) { els.carryDef.value = df.toFixed(dec); els.carryDef.dataset.userEdited = 'true'; }
        if (els.carryStorage) els.carryStorage.value = st.toFixed(u === 'lb' ? 4 : 2);
        if (els.carryMonths) { els.carryMonths.value = String(p.months); els.carryMonths.dataset.userEdited = 'true'; }
        updateCarryCalc();
      });
      els.carryPresets.appendChild(btn);
    });
    return list[0] || null;
  }

  function syncMarketsCalculators(ed, selId, forcePreset = false) {
    const id = selId || getSelectedMarketCommodity();
    const meta = getMarketProductMeta(id);
    const isCattle = Boolean(meta.isCattle);

    const cropTools = document.getElementById('markets-crop-tools');
    const liveTools = document.getElementById('markets-livestock-tools');
    if (cropTools) cropTools.classList.toggle('hidden', isCattle);
    if (liveTools) liveTools.classList.toggle('hidden', !isCattle);

    const U = window.BalerUnits;
    const u = U ? U.getUnit() : 'bu';

    if (isCattle) {
      const cTitle = document.getElementById('cattle-calc-title');
      const cBadge = document.getElementById('cattle-calc-badge');
      if (cTitle) cTitle.textContent = `${meta.shortName} Margin & SCIC LPI Floor Calculator`;
      if (cBadge) cBadge.textContent = `${meta.shortName} Tool`;

      const headEl = document.getElementById('cattle-mkt-head');
      const wtEl = document.getElementById('cattle-mkt-weight');
      const priceEl = document.getElementById('cattle-mkt-price');
      const lpiEl = document.getElementById('cattle-mkt-lpi');
      const costEl = document.getElementById('cattle-mkt-cost');
      const premEl = document.getElementById('cattle-mkt-prem');

      if (forcePreset && headEl && wtEl && priceEl && lpiEl && costEl && premEl) {
        const cBm = getLiveCattleBenchmarksSafe(ed);
        const liveU = u === 'lb' ? 'lb' : 'cwt';
        activeCattleCalcUnit = liveU;
        const mult = liveU === 'lb' ? 0.01 : 1;
        const dec = liveU === 'lb' ? 2 : 0;

        const presets = {
          feeder_calves: { head: 60, weight: 560, priceCwt: lookupSlsPriceSafe(560, 'steer', cBm) * 100, lpiCwt: cBm.lpiCalfCwt, cost: 1450, prem: 28 },
          feeder_steers: { head: 80, weight: 850, priceCwt: lookupSlsPriceSafe(850, 'steer', cBm) * 100, lpiCwt: cBm.lpiFeederCwt, cost: 3350, prem: 32 },
          fed_steers: { head: 100, weight: 1400, priceCwt: cBm.fedLiveCwt, lpiCwt: cBm.lpiFedCwt, cost: 3700, prem: 35 },
        };
        const p = presets[id] || presets.feeder_calves;
        headEl.value = String(p.head);
        wtEl.value = String(p.weight);
        priceEl.value = (p.priceCwt * mult).toFixed(dec);
        lpiEl.value = (p.lpiCwt * mult).toFixed(dec);
        priceEl.step = liveU === 'lb' ? '0.05' : '1';
        lpiEl.step = liveU === 'lb' ? '0.05' : '1';
        costEl.value = String(p.cost);
        premEl.value = String(p.prem);
      }
      updateCattleMarketCalc();
    } else {
      const titleEl = document.getElementById('carry-calc-title');
      const badgeEl = document.getElementById('carry-calc-badge');
      if (titleEl) titleEl.textContent = `Grain Carry vs. Interest Calculator — ${meta.shortName}`;
      if (badgeEl) badgeEl.textContent = `${meta.shortName} Tool`;

      const firstPreset = renderCarryPresetsForCommodity(ed, id);
      if (forcePreset && firstPreset) {
        const cKey = firstPreset.cropKey || meta.cropKey || 'canola';
        const fromU = firstPreset.unit || 'bu';
        activeCarryCropKey = cKey;
        activeCarryUnit = u;
        const dec = u === 'lb' ? 3 : 2;
        const sp = U ? U.convertPrice(Number(firstPreset.spot), fromU, u, cKey) : Number(firstPreset.spot);
        const df = U ? U.convertPrice(Number(firstPreset.deferred), fromU, u, cKey) : Number(firstPreset.deferred);
        const st = U ? U.convertPrice(0.04, 'bu', u, cKey) : 0.04;
        if (els.carrySpot) { els.carrySpot.value = sp.toFixed(dec); delete els.carrySpot.dataset.userEdited; }
        if (els.carryDef) { els.carryDef.value = df.toFixed(dec); delete els.carryDef.dataset.userEdited; }
        if (els.carryStorage) { els.carryStorage.value = st.toFixed(u === 'lb' ? 4 : 2); delete els.carryStorage.dataset.userEdited; }
        if (els.carryMonths) { els.carryMonths.value = String(firstPreset.months || meta.defaultMonths || 4); delete els.carryMonths.dataset.userEdited; }
      }
      updateCarryCalc();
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
    const wParsed = parseRegionForecastDays(matchedWeather.range || '');
    const wDay0 = wParsed.days[0] || null;
    const wDay0Cond = wDay0 ? { icon: wDay0.icon, label: wDay0.condLabel } : inferConditionFromText(matchedWeather.range || '');
    const wFreezeThaw = wParsed.crossesZero;
    const weatherKpiHtml = wDay0 && wDay0.high !== null
      ? `<span class="zc-wx-kpi-inline">${weatherIconSvg(wDay0Cond.icon, 20)}<span>${fmtSignedTemp(wDay0.high)}${wDay0.low !== null ? ` / ${fmtSignedTemp(wDay0.low)}C` : 'C'} &middot; Peak ${fmtSignedTemp(wParsed.peakHigh)}C</span></span>`
      : escHtml(String(matchedWeather.range || 'See regional forecast').split('→').slice(0, 1).join('').trim());
    const zcDays = wParsed.days.slice(0, 6);
    const zcStripHtml = wParsed.days.length >= 2 && wParsed.hasTemps
      ? `<div class="zc-wx-strip" data-days="${zcDays.length}" role="list" aria-label="Multi-day regional forecast">${zcDays.map((d) => {
          const bar = thermalBarStyle(d, wParsed.minTemp, wParsed.maxTemp);
          const rawCue = d.precip || d.wind || d.tag || '';
          const shortCue = d.precip
            ? d.precip
                .replace(/^Light snow$/i, 'Snow')
                .replace(/^Trace snow$/i, 'Trace')
            : (d.wind ? d.wind.replace(' km/h', '') : rawCue);
          const cueIcon = d.precip ? 'precip' : (d.wind ? 'wind' : '');
          return `
            <div class="zc-wx-day" role="listitem">
              <span class="zc-wx-day-lbl">${escHtml(d.day)}</span>
              <span class="zc-wx-day-ico">${weatherIconSvg(d.icon, 22)}</span>
              <span class="zc-wx-day-hi">${fmtSignedTemp(d.high)}</span>
              ${d.low !== null ? `<span class="zc-wx-day-lo">${fmtSignedTemp(d.low)}</span>` : '<span class="zc-wx-day-lo">&nbsp;</span>'}
              <span class="zc-wx-bar" aria-hidden="true"><span class="zc-wx-bar-fill ${bar.toneClass}" style="left:${bar.leftPct}%;width:${bar.widthPct}%;"></span></span>
              ${shortCue ? `<span class="zc-wx-day-cue" title="${escHtml(rawCue)}">${cueIcon ? wxMicroIcon(cueIcon) : ''}<span>${escHtml(shortCue)}</span></span>` : '<span class="zc-wx-day-cue">&nbsp;</span>'}
            </div>
          `;
        }).join('')}</div>`
      : `<p class="zone-card-body">${escHtml(matchedWeather.range || '')}</p>`;

    const rentalZones = ed.rentalRates?.zones || [];
    const rz = rentalZones.find((z) => z.zone === profile.zone) || rentalZones[0] || {};

    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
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
        const nativeU = c.unit || 'bu';
        const cKey = U ? U.resolveCropKey(c.id || c.name) : 'canola';
        const dispU = U ? U.effectivePriceUnit(gUnit, cKey) : nativeU;
        const dispYield = U ? U.convertYield(yld, nativeU, dispU, cKey) : yld;
        const dispBid = U ? U.convertPrice(bid, nativeU, dispU, cKey) : bid;
        const dispBe = U ? U.convertPrice(be, nativeU, dispU, cKey) : be;
        const pDec = dispU === 'lb' ? 3 : 2;
        return {
          name: c.name,
          unit: dispU,
          yieldStr: U ? U.formatYield(dispYield, dispU, cKey, { withUnit: true }) : `${yld} ${nativeU}/ac`,
          bidStr: U ? U.formatPrice(dispBid, dispU, cKey, { withUnit: true }) : `$${bid.toFixed(2)}/${nativeU}`,
          bePriceStr: U ? U.formatPrice(dispBe, dispU, cKey, { withUnit: true }) : `$${be.toFixed(pDec)}/${nativeU}`,
          yield: dispYield,
          bid: dispBid,
          net,
          beStr: Number(dispBe || 0).toFixed(pDec)
        };
      })
      .sort((a, b) => b.net - a.net);

    const topCrop = cropMetrics[0] || {
      name: 'Canola',
      unit: gUnit,
      yieldStr: U ? U.formatYield(U.convertYield(42, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : '42 bu/ac',
      bidStr: U ? U.formatPrice(U.convertPrice(core.canola.skSpotMidBu, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : `$${core.canola.skSpotMidBu.toFixed(2)}/bu`,
      bePriceStr: U ? U.formatPrice(U.convertPrice(13.50, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : '$13.50/bu',
      yield: 42,
      bid: core.canola.skSpotMidBu,
      net: 0,
      beStr: '13.50'
    };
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

    const fmtSummaryP = (val, fromU, cropKey, opts = {}) => {
      if (!U || val == null || !Number.isFinite(Number(val))) return `$${Number(val || 0).toFixed(2)}/${fromU}`;
      return U.formatPrice(U.convertPrice(Number(val), fromU, gUnit, cropKey), gUnit, cropKey, { withUnit: true, ...opts });
    };

    const marketsCardBody = quad
      ? `
          <li><strong>Canola (${escHtml(quad.label)} PDQ):</strong> ${escHtml(fmtSummaryP(quad.canolaBu, 'bu', 'canola'))} spot · May ${escHtml(fmtSummaryP(quad.canolaCurve?.may || quad.canolaBu, 'bu', 'canola'))}${iceJan ? ` · ICE ${escHtml(fmtSummaryP(iceJan.cadTonne, 't', 'canola', gUnit === 't' ? { decimals: 0 } : {}))}` : ''}</li>
          <li><strong>Wheat &amp; Peas (${escHtml(quad.label)} PDQ):</strong> 1 CWRS ${escHtml(fmtSummaryP(quad.cwrsBu, 'bu', 'cwrs'))} · ${quad.cwadBu ? `Durum ${escHtml(fmtSummaryP(quad.cwadBu, 'bu', 'durum'))} · ` : ''}Yellow Peas ${escHtml(fmtSummaryP(quad.peasBu, 'bu', 'peas'))}</li>
          <li><strong>SK Auction Ring (${escHtml(nearestMartName)}):</strong> ${escHtml(topSaleText)}</li>
          <li><strong>AB Direct Fed Benchmark (Canfax):</strong> ${escHtml(fedSteer.value || 'Canfax active')}</li>
        `
      : `
          <li><strong>Canola:</strong> ${escHtml(topCanola.signal || 'Check Basis')} — ${escHtml(topCanola.bid || '')}</li>
          <li><strong>CWRS Wheat:</strong> ${escHtml(topWheat.signal || '')} — ${escHtml(topWheat.bid || '')}</li>
          <li><strong>SK Auction Ring (${escHtml(nearestMartName)}):</strong> ${escHtml(topSaleText)}</li>
          <li><strong>AB Direct Fed Benchmark (Canfax):</strong> ${escHtml(fedSteer.value || 'Canfax active')}</li>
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
        <span class="zone-kpi-sub">Break-even ${escHtml(topCrop.bePriceStr)} at ${escHtml(topCrop.yieldStr)}</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">${escHtml(reg.label)} Weather</span>
        <span class="zone-kpi-val" style="font-size:0.92rem;">${weatherKpiHtml}</span>
        <span class="zone-kpi-sub">${escHtml(core.weatherAlerts.active ? core.weatherAlerts.badge : reg.towns)}</span>
      </div>
      <div class="zone-kpi-card">
        <span class="zone-kpi-label">Nearby Dealers &amp; Mart</span>
        <span class="zone-kpi-val">${localDealers.length} Local Dealers</span>
        <span class="zone-kpi-sub">Fieldwork ${fmtCad(rz.equipFieldworkLow)}–${fmtCad(rz.equipFieldworkHigh)}/ac · ${escHtml(nearestMartName)}</span>
      </div>
    `;

    const fxRate = Number(core.fx && core.fx.cadPerUsd) || 1.4394;
    const fxHelper = window.BalerMarketAdapters && window.BalerMarketAdapters.dtnUsdStToCadTonne;
    const unifiedUreaCad = (fxHelper && fxHelper(636, fxRate)) || Number(cb.ureaCadTonne) || 1009;
    const unifiedMapCad = (fxHelper && fxHelper(1005, fxRate)) || Number(cb.mapCadTonne) || 1595;
    const ureaDisp = (U && gUnit === 'lb')
      ? `~$${(unifiedUreaCad / U.LB_PER_TONNE).toFixed(3)}/lb (~$${unifiedUreaCad.toLocaleString()}/t)`
      : (ureaLine.estCadTonne || `~$${unifiedUreaCad.toLocaleString()} CAD/t`);
    const mapDisp = (U && gUnit === 'lb')
      ? `~$${(unifiedMapCad / U.LB_PER_TONNE).toFixed(3)}/lb`
      : `~$${unifiedMapCad.toLocaleString()}/t`;

    // Compact Visual Decision Block 1 (Budgets & Inputs Card): Top 4 Zone Crop Margin Bars + Barter & Marked Diesel
    const top4Crops = cropMetrics.slice(0, 4);
    const maxAbsNet = Math.max(40, ...top4Crops.map((c) => Math.abs(c.net || 0)));
    const marginBarsHtml = top4Crops.length
      ? `
        <div class="zc-margin-bars" aria-label="Top 2027 soil-zone crop margins">
          <div class="zc-sub-label">2027 Zone Net Margin Ranking ($/ac)</div>
          ${top4Crops.map((c) => {
            const pos = c.net >= 0;
            const wPct = Math.max(10, Math.min(100, Math.round((Math.abs(c.net) / maxAbsNet) * 100)));
            const signStr = `${pos ? '+' : '-'}$${Math.abs(Math.round(c.net))}/ac`;
            return `
              <div class="zc-mbar-row">
                <span class="zc-mbar-name" title="${escHtml(c.name)} (BE ${escHtml(c.bePriceStr)})">${escHtml(c.name)}</span>
                <span class="zc-mbar-track"><span class="zc-mbar-fill ${pos ? 'is-pos' : 'is-neg'}" style="width:${wPct}%;"></span></span>
                <span class="zc-mbar-val ${pos ? 'is-pos' : 'is-neg'}">${signStr}</span>
              </div>
            `;
          }).join('')}
        </div>
      `
      : '';

    const canolaSpotBu = Number((quad && quad.canolaBu) || core.canola.skSpotMidBu || 16.31);
    const canolaSpotDispVal = U ? U.convertPrice(canolaSpotBu, 'bu', gUnit, 'canola') : canolaSpotBu;
    const ureaBarterQty = canolaSpotDispVal > 0 ? unifiedUreaCad / canolaSpotDispVal : 0;
    const mapBarterQty = canolaSpotDispVal > 0 ? unifiedMapCad / canolaSpotDispVal : 0;
    const fmtBarterShort = (q) => (gUnit === 't' ? `${q.toFixed(2)} t/t` : `${q.toFixed(1)} ${gUnit}/t`);
    const dieselLow = Number(ed.sk_diesel && ed.sk_diesel.reginaCents ? ed.sk_diesel.reginaCents / 100 : 1.823);
    const dieselHigh = Number(ed.sk_diesel && ed.sk_diesel.saskatoonCents ? ed.sk_diesel.saskatoonCents / 100 : 1.940);
    const markedLow = Math.max(1.0, dieselLow - 0.15).toFixed(2);
    const markedHigh = Math.max(1.0, dieselHigh - 0.15).toFixed(2);

    // Compact Visual Decision Block 2 (Markets & Local Auction Card): Canola Forward Carry & Basis + SCIC LPI Floors
    const mayBu = Number((quad && quad.canolaCurve && quad.canolaCurve.may) || (canolaSpotBu + 0.48));
    const julBu = Number((quad && quad.canolaCurve && quad.canolaCurve.jul) || (mayBu + 0.18));
    const carryMayDiff = U
      ? U.convertPrice(mayBu - canolaSpotBu, 'bu', gUnit, 'canola')
      : (mayBu - canolaSpotBu);
    const iceConverted = iceJan && iceJan.cadTonne
      ? (U ? U.convertPrice(Number(iceJan.cadTonne), 't', gUnit, 'canola') : Number(iceJan.cadTonne) / 44.09245)
      : null;
    const basisDiff = iceConverted != null ? (canolaSpotDispVal - iceConverted) : null;
    const diffDec = gUnit === 't' ? 0 : (gUnit === 'lb' ? 3 : 2);
    const fmtSignedUnit = (v) => `${v >= 0 ? '+' : '-'}$${Math.abs(v).toFixed(diffDec)}/${gUnit}`;
    const lpiBench = (ed.livestock?.benchmarks || []).find((b) => /LPI/i.test(b.label || '')) || null;
    const lpiSummaryTxt = (lpiBench && lpiBench.value)
      ? lpiBench.value
      : 'Feeder $436–$444/cwt SKMan · Fed $288–$306/cwt';

    const marketsDecisionBlock = `
      <div class="zc-decision-stack">
        <div class="zc-mini-tiles" aria-label="Canola forward carry and local basis">
          <div class="zc-mini-tile">
            <span>Spot Canola</span>
            <strong>${escHtml(fmtSummaryP(canolaSpotBu, 'bu', 'canola'))}</strong>
            <small>${escHtml((quad && quad.label) || 'SK PDQ')}</small>
          </div>
          <div class="zc-mini-tile">
            <span>May Carry</span>
            <strong style="color:var(--success);">${escHtml(fmtSignedUnit(carryMayDiff))}</strong>
            <small>May ${escHtml(fmtSummaryP(mayBu, 'bu', 'canola'))} · Jul ${escHtml(fmtSummaryP(julBu, 'bu', 'canola'))}</small>
          </div>
          <div class="zc-mini-tile">
            <span>Cash Basis vs ICE</span>
            <strong style="color:#9A5B00;">${basisDiff != null ? escHtml(fmtSignedUnit(basisDiff)) : 'Check Elev.'}</strong>
            <small>${iceJan ? `vs ICE ${escHtml(iceJan.month || 'Mar')}` : 'ICE Canola'}</small>
          </div>
        </div>
        <div class="zc-lpi-strip">
          <strong>SCIC <abbr class="bai-abbr" title="Livestock Price Insurance — government-backed CAD price floor for SK cattle">LPI</abbr> Cattle Floors:</strong> ${escHtml(lpiSummaryTxt)}<br>
          <small style="opacity:0.85;">Purchase window: Tue–Thu 3:00 PM–12:00 AM SK CST &middot; Calf window opens Feb 2027.</small>
        </div>
      </div>
    `;

    gridEl.innerHTML = `
      <article class="zone-card zone-card-weather">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Weather &amp; Moisture</span>
          <span class="badge ${core.weatherAlerts.active ? toneBadgeClass(core.weatherAlerts.severity) : (wFreezeThaw ? 'badge-warning' : 'badge-neutral')}">${escHtml(core.weatherAlerts.active ? 'Alert Active' : (wFreezeThaw ? 'Freeze-Thaw' : 'Regional'))}</span>
        </div>
        <div class="zc-wx-hero">
          <div class="zc-wx-hero-txt">
            <h3>${escHtml(matchedWeather.name || reg.label)}</h3>
            <span class="zc-wx-cond-lbl">${escHtml(wDay0Cond.label)}${wParsed.hasTemps ? ` &middot; Week ${fmtSignedTemp(wParsed.deepLow)} to ${fmtSignedTemp(wParsed.peakHigh)}C` : ''}</span>
          </div>
          ${wDay0 && wDay0.high !== null ? `
            <div class="zc-wx-now">
              ${weatherIconSvg(wDay0Cond.icon, 36)}
              <div class="zc-wx-now-temps">
                <strong>${fmtSignedTemp(wDay0.high)}</strong>
                ${wDay0.low !== null ? `<span>${fmtSignedTemp(wDay0.low)}C</span>` : ''}
              </div>
            </div>
          ` : ''}
        </div>
        ${zcStripHtml}
        <div class="zc-wx-insights">
          <div class="zc-wx-insight">
            <span class="zc-wx-ins-ico is-impact">${wxMicroIcon('impact')}</span>
            <div><strong>Zone Impact</strong><p>${escHtml(matchedWeather.impact || core.weatherAlerts.summary || '')}</p></div>
          </div>
          <div class="zc-wx-insight">
            <span class="zc-wx-ins-ico is-moisture">${wxMicroIcon('moisture')}</span>
            <div><strong>2027 Moisture Carry-In</strong><p>${escHtml(ed.weather?.seasonal?.moistureTitle || 'Check zone moisture outlook')}</p></div>
          </div>
        </div>
        <div class="zone-card-foot">
          <span class="bai-prov-badge bai-prov-live" title="Live Open-Meteo / ECCC forecast feed">Live Feed <span class="bai-prov-date">&middot; ${escHtml(reg.zoneTitle)}</span></span>
          <a href="#weather" class="btn btn-sm btn-primary">Open Weather Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">2027 Soil-Zone Budgets &amp; Inputs</span>
          <span class="bai-prov-badge bai-prov-calc" title="Calculated from 2026 SK Crop Planning Guide & Dec 29 BoC FX">Calculated Benchmark</span>
        </div>
        <h3>Best Return: ${escHtml(topCrop.name)}</h3>
        <ul class="zone-card-list">
          <li><strong>#1 Net Margin:</strong> ${topCropSign}$${Math.abs(Math.round(topCrop.net))}/ac (<abbr class="bai-abbr" title="Break-Even price required to cover total variable + fixed costs">BE</abbr> ${escHtml(topCrop.bePriceStr)} at ${escHtml(topCrop.bidStr)})</li>
          ${runnerCrop ? `<li><strong>#2 Zone Crop:</strong> ${escHtml(runnerCrop.name)} (${runnerCrop.net >= 0 ? '+' : '-'}$${Math.abs(Math.round(runnerCrop.net))}/ac · <abbr class="bai-abbr" title="Break-Even price">BE</abbr> ${escHtml(runnerCrop.bePriceStr)})</li>` : ''}
          <li><strong>Fertilizer Baseline:</strong> ${escHtml(ureaLine.nutrient || 'Urea 46-0-0')} at ${escHtml(ureaDisp)} · MAP ${escHtml(mapDisp)} <span class="bai-prov-badge bai-prov-fx" title="DTN U.S. retail survey × Dec 29 BoC FX 1.4394 × 1.10231">U.S. Index (FX Est.)</span></li>
        </ul>
        <div class="zc-decision-stack">
          ${marginBarsHtml}
          <div class="zc-mini-tiles" aria-label="Fertilizer barter ratio and marked farm diesel">
            <div class="zc-mini-tile">
              <span>1 t Urea Barter</span>
              <strong style="color:#9A5B00;">${escHtml(fmtBarterShort(ureaBarterQty))} Canola</strong>
              <small>MAP: ${escHtml(fmtBarterShort(mapBarterQty))} Canola</small>
            </div>
            <div class="zc-mini-tile">
              <span>Est. Marked Diesel</span>
              <strong>~$${markedLow}–$${markedHigh}/L</strong>
              <small>SK -15&cent; tax-exempt &middot; Rack $1.44–$1.45</small>
            </div>
          </div>
        </div>
        <div class="zone-card-foot">
          <span class="badge badge-neutral">2027 Simulator Loaded</span>
          <a href="#inputs" class="btn btn-sm btn-primary">Open Inputs Page &rarr;</a>
        </div>
      </article>

      <article class="zone-card">
        <div class="zone-card-head">
          <span class="zone-card-eyebrow">Markets &amp; Local Auction</span>
          <span class="bai-prov-badge bai-prov-official" title="Official PDQ 4-Quadrant SK cash bids & ICE Canola Futures">Official Gov / Exchange <span class="bai-prov-date">&middot; ${quad ? escHtml(String(pdqAsOf || '').split('(')[0].replace(/,\s*20\d\d/, '').trim() || 'Dec 29') : 'Verified'}</span></span>
        </div>
        <h3>Grain Carry &amp; ${escHtml(nearestMartName)}</h3>
        <ul class="zone-card-list">
          ${marketsCardBody}
        </ul>
        ${marketsDecisionBlock}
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
          : 'All Weekly Market Observations';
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
          const U = window.BalerUnits;
          const u = U ? U.getUnit() : 'bu';
          if (U) {
            const futU = U.convertPrice(core.canola.futuresCadTonne, 't', u, 'canola');
            const loU = U.convertPrice(core.canola.skSpotLowBu, 'bu', u, 'canola');
            const hiU = U.convertPrice(core.canola.skSpotHighBu, 'bu', u, 'canola');
            const spDec = u === 't' ? 0 : (u === 'lb' ? 3 : 2);
            triggerText = `ICE ${U.formatPrice(futU, u, 'canola', { withUnit: true })} · PDQ SK ${U.formatPrice(loU, u, 'canola', { decimals: spDec })}–${U.formatPrice(hiU, u, 'canola', { decimals: spDec, withUnit: true })}`;
          } else {
            triggerText = `ICE Jan $${core.canola.futuresCadTonne.toFixed(2)}/t · PDQ SK $${core.canola.skSpotLowBu.toFixed(2)}–$${core.canola.skSpotHighBu.toFixed(2)}`;
          }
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
    assiniboia: {
      key: 'assiniboia',
      town: 'Assiniboia',
      city: 'Assiniboia, SK',
      shortLabel: 'Assiniboia · South-Central SK',
      corridor: 'South-Central SK',
      zoneLabel: 'ECCC Station · South-Central SK',
      lat: 49.6303,
      lon: -105.9844,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=49.630,-105.984',
      match: /south-central|regina|moose jaw/i
    },
    estevan: {
      key: 'estevan',
      town: 'Estevan',
      city: 'Estevan, SK',
      shortLabel: 'Estevan · Southeast SK',
      corridor: 'Southeast SK',
      zoneLabel: 'ECCC Station · Southeast SK',
      lat: 49.1392,
      lon: -102.9861,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=49.139,-102.986',
      match: /south-central|regina|moose jaw/i
    },
    humboldt: {
      key: 'humboldt',
      town: 'Humboldt',
      city: 'Humboldt, SK',
      shortLabel: 'Humboldt · Central-East SK',
      corridor: 'Central-East SK',
      zoneLabel: 'ECCC Station · Central-East SK',
      lat: 52.2019,
      lon: -105.1231,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=52.202,-105.123',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    kindersley: {
      key: 'kindersley',
      town: 'Kindersley',
      city: 'Kindersley, SK',
      shortLabel: 'Kindersley · West-Central SK',
      corridor: 'West-Central SK',
      zoneLabel: 'ECCC Station · West-Central SK',
      lat: 51.4679,
      lon: -109.1578,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=51.468,-109.158',
      match: /southwest|swift current|maple creek/i
    },
    lloydminster: {
      key: 'lloydminster',
      town: 'Lloydminster',
      city: 'Lloydminster, SK',
      shortLabel: 'Lloydminster · NW Border',
      corridor: 'Northwest Border',
      zoneLabel: 'ECCC Station · NW Border',
      lat: 53.278,
      lon: -110.005,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=53.278,-110.005',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    maple_creek: {
      key: 'maple_creek',
      town: 'Maple Creek',
      city: 'Maple Creek, SK',
      shortLabel: 'Maple Creek · Southwest SK',
      corridor: 'Southwest SK',
      zoneLabel: 'ECCC Station · Southwest SK',
      lat: 49.9089,
      lon: -109.4792,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=49.909,-109.479',
      match: /southwest|swift current|maple creek/i
    },
    meadow_lake: {
      key: 'meadow_lake',
      town: 'Meadow Lake',
      city: 'Meadow Lake, SK',
      shortLabel: 'Meadow Lake · Northwest SK',
      corridor: 'Northwest SK',
      zoneLabel: 'ECCC Station · Northwest SK',
      lat: 54.1297,
      lon: -108.4347,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=54.130,-108.435',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    melfort: {
      key: 'melfort',
      town: 'Melfort',
      city: 'Melfort, SK',
      shortLabel: 'Melfort · Northeast SK',
      corridor: 'Northeast SK',
      zoneLabel: 'ECCC Station · Northeast SK',
      lat: 52.8564,
      lon: -104.61,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=52.856,-104.610',
      match: /east|northeast|yorkton|melfort/i
    },
    melville: {
      key: 'melville',
      town: 'Melville',
      city: 'Melville, SK',
      shortLabel: 'Melville · East-Central SK',
      corridor: 'East-Central SK',
      zoneLabel: 'ECCC Station · East-Central SK',
      lat: 50.9306,
      lon: -102.8078,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=50.931,-102.808',
      match: /east|northeast|yorkton|melfort/i
    },
    moose_jaw: {
      key: 'moose_jaw',
      town: 'Moose Jaw',
      city: 'Moose Jaw, SK',
      shortLabel: 'Moose Jaw · South-Central SK',
      corridor: 'South-Central SK',
      zoneLabel: 'ECCC Station · South-Central SK',
      lat: 50.3934,
      lon: -105.5519,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=50.393,-105.552',
      match: /south-central|regina|moose jaw/i
    },
    nipawin: {
      key: 'nipawin',
      town: 'Nipawin',
      city: 'Nipawin, SK',
      shortLabel: 'Nipawin · Northeast SK',
      corridor: 'Northeast SK',
      zoneLabel: 'ECCC Station · Northeast SK',
      lat: 53.3622,
      lon: -104.0067,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=53.362,-104.007',
      match: /east|northeast|yorkton|melfort/i
    },
    north_battleford: {
      key: 'north_battleford',
      town: 'North Battleford',
      city: 'North Battleford, SK',
      shortLabel: 'North Battleford · Northwest SK',
      corridor: 'Northwest SK',
      zoneLabel: 'ECCC Station · Northwest SK',
      lat: 52.7575,
      lon: -108.2861,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=52.758,-108.286',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    outlook: {
      key: 'outlook',
      town: 'Outlook',
      city: 'Outlook, SK',
      shortLabel: 'Outlook · West-Central SK',
      corridor: 'West-Central SK',
      zoneLabel: 'ECCC Station · West-Central SK',
      lat: 51.4883,
      lon: -107.0536,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=51.488,-107.054',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    prince_albert: {
      key: 'prince_albert',
      town: 'Prince Albert',
      city: 'Prince Albert, SK',
      shortLabel: 'Prince Albert · North-Central SK',
      corridor: 'North-Central SK',
      zoneLabel: 'ECCC Station · North-Central SK',
      lat: 53.2033,
      lon: -105.7531,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=53.203,-105.753',
      match: /east|northeast|yorkton|melfort/i
    },
    regina: {
      key: 'regina',
      town: 'Regina',
      city: 'Regina, SK',
      shortLabel: 'Regina · South-Central SK',
      corridor: 'South-Central SK',
      zoneLabel: 'ECCC Station · South-Central SK',
      lat: 50.4452,
      lon: -104.6189,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=50.450,-104.617',
      match: /south-central|regina|moose jaw/i
    },
    rosetown: {
      key: 'rosetown',
      town: 'Rosetown',
      city: 'Rosetown, SK',
      shortLabel: 'Rosetown · West-Central SK',
      corridor: 'West-Central SK',
      zoneLabel: 'ECCC Station · West-Central SK',
      lat: 51.5528,
      lon: -107.9917,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=51.553,-107.992',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    saskatoon: {
      key: 'saskatoon',
      town: 'Saskatoon',
      city: 'Saskatoon, SK',
      shortLabel: 'Saskatoon · Central SK',
      corridor: 'Central SK',
      zoneLabel: 'ECCC Station · Central SK',
      lat: 52.1332,
      lon: -106.67,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=52.131,-106.659',
      match: /^central\b|saskatoon|rosetown|north battleford/i
    },
    swift_current: {
      key: 'swift_current',
      town: 'Swift Current',
      city: 'Swift Current, SK',
      shortLabel: 'Swift Current · Southwest SK',
      corridor: 'Southwest SK',
      zoneLabel: 'ECCC Station · Southwest SK',
      lat: 50.2881,
      lon: -107.7939,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=50.28,-107.79',
      match: /southwest|swift current|maple creek/i
    },
    weyburn: {
      key: 'weyburn',
      town: 'Weyburn',
      city: 'Weyburn, SK',
      shortLabel: 'Weyburn · Southeast SK',
      corridor: 'Southeast SK',
      zoneLabel: 'ECCC Station · Southeast SK',
      lat: 49.6611,
      lon: -103.8525,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=49.661,-103.853',
      match: /south-central|regina|moose jaw/i
    },
    yorkton: {
      key: 'yorkton',
      town: 'Yorkton',
      city: 'Yorkton, SK',
      shortLabel: 'Yorkton · East-Central SK',
      corridor: 'East-Central SK',
      zoneLabel: 'ECCC Station · East-Central SK',
      lat: 51.2139,
      lon: -102.4628,
      ecccUrl: 'https://weather.gc.ca/en/location/index.html?coords=51.210,-102.449',
      match: /east|northeast|yorkton|melfort/i
    }
  };

  const LEGACY_WEATHER_STATION_MAP = {
    central: 'saskatoon',
    sw: 'swift_current',
    south_central: 'regina',
    ne_east: 'yorkton',
    nw: 'north_battleford',
    se: 'weyburn',
    north: 'meadow_lake',
    brown: 'swift_current',
    dark_brown: 'saskatoon',
    black: 'yorkton',
    grey: 'meadow_lake',
    gray: 'meadow_lake'
  };

  const SK_TOWN_TO_STATION_ALIASES = [
    [/kindersley|eatonia|eston|kerrobert|coleville|marengo|alsask|leader/i, 'kindersley'],
    [/rosetown|biggar|elrose|kyle|eston|dinsmore|zealandia/i, 'rosetown'],
    [/outlook|davidson|kenaston|central\s*butte|elbow|loreburn|broderick/i, 'outlook'],
    [/swift\s*current|shaunavon|gull\s*lake|cabri|herbert|morse|hodgeville|vanguard|ponteix/i, 'swift_current'],
    [/maple\s*creek|eastend|consul|frontier|climax|foxhills/i, 'maple_creek'],
    [/assiniboia|gravelbourg|mossbank|lafleche|rockglen|coronach|willow\s*bunch|bengough/i, 'assiniboia'],
    [/moose\s*jaw|caronport|rouleau|avonlea|tuxford|craik/i, 'moose_jaw'],
    [/estevan|oxbow|carlyle|redvers|bienfait|lampman|midale|alameda|carnduff|gainsborough/i, 'estevan'],
    [/weyburn|radville|fillmore|stoughton|yellow\s*grass|milestone|ogema|pangman/i, 'weyburn'],
    [/regina|indian\s*head|balgonie|lumsden|white\s*city|pilot\s*butte|emerald\s*park|southey|cupar|fort\s*qu|qu'appelle|montmartre|wolseley/i, 'regina'],
    [/melville|esterhazy|moosomin|balcarres|grenfell|broadview|whitewood|kipling|langen?burg/i, 'melville'],
    [/yorkton|canora|kamsack|foam\s*lake|wynyard|preeceville|sturgis|saltcoats|churchbridge|bredenburg|ituna/i, 'yorkton'],
    [/nipawin|carrot\s*river|choiceland|hudson\s*bay|arborfield|porcupine\s*plain/i, 'nipawin'],
    [/melfort|tisdale|star\s*city|naicam|kelvington|kinistino|st\.?\s*brieux|birch\s*hills/i, 'melfort'],
    [/prince\s*albert|shellbrook|spiritwood|wakaw|duck\s*lake|big\s*river|smeaton|rosthern/i, 'prince_albert'],
    [/humboldt|watrous|lanigan|watson|quill\s*lake|raymore|wadena|cudworth|bruno|vonda/i, 'humboldt'],
    [/meadow\s*lake|goodsoil|pierceland|st\.?\s*walburg|loon\s*lake|glaslyn/i, 'meadow_lake'],
    [/lloydminster|lashburn|maidstone|marshall|neilburg|paradise\s*hill|turtleford/i, 'lloydminster'],
    [/north\s*battleford|battleford|unity|wilkie|macklin|cut\s*knife|radisson|blaine\s*lake|hafford/i, 'north_battleford'],
    [/saskatoon|warman|martensville|langham|dalmeny|dundurn|delisle|allan|colonsay|perdue|asquith|osler|hague/i, 'saskatoon']
  ];

  function getSavedFarmProfile() {
    try {
      const hasSub = Boolean(localStorage.getItem('bt_subscriber_v1'));
      const owner = localStorage.getItem('baler_ai_owner_v2') || '';
      if (!hasSub && owner) return null;
      const rawFarms = localStorage.getItem('baler_ai_farms_v2');
      if (!rawFarms) return null;
      const farms = JSON.parse(rawFarms);
      if (!Array.isArray(farms) || !farms.length) return null;
      const activeId = localStorage.getItem('baler_ai_active_farm_v2') || '';
      const active = farms.find((f) => f && f.id === activeId && f.isCustom) || farms.find((f) => f && f.isCustom);
      if (!active || !String(active.location || '').trim()) return null;
      return active;
    } catch (_) {
      return null;
    }
  }

  function matchFarmLocationToStation(locationText) {
    const txt = String(locationText || '').trim();
    if (!txt) return null;
    const direct = Object.values(AW_SK_HUBS).find((st) => new RegExp(`\\b${st.town.replace(/\s+/g, '\\s+')}\\b`, 'i').test(txt));
    if (direct) return direct.key;
    for (let i = 0; i < SK_TOWN_TO_STATION_ALIASES.length; i += 1) {
      if (SK_TOWN_TO_STATION_ALIASES[i][0].test(txt)) return SK_TOWN_TO_STATION_ALIASES[i][1];
    }
    if (/southwest|\bsw\b/i.test(txt)) return 'swift_current';
    if (/southeast|\bse\b/i.test(txt)) return 'weyburn';
    if (/west[\s-]*central|\bwc\b/i.test(txt)) return 'kindersley';
    if (/northwest|\bnw\b/i.test(txt)) return 'north_battleford';
    if (/northeast|\bne\b/i.test(txt)) return 'melfort';
    if (/east[\s-]*central|\beast\b/i.test(txt)) return 'yorkton';
    if (/south[\s-]*central/i.test(txt)) return 'regina';
    if (/central/i.test(txt)) return 'saskatoon';
    return null;
  }

  function findNearestSkStation(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return 'saskatoon';
    let bestKey = 'saskatoon';
    let bestDist = Infinity;
    Object.values(AW_SK_HUBS).forEach((st) => {
      const dLat = (st.lat - lat) * 111.0;
      const dLon = (st.lon - lng) * 111.0 * Math.cos((lat * Math.PI) / 180);
      const dist = dLat * dLat + dLon * dLon;
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = st.key;
      }
    });
    return bestKey;
  }

  function resolveWeatherStationContext(rawKey) {
    const mappedRaw = LEGACY_WEATHER_STATION_MAP[rawKey] || rawKey;
    if (mappedRaw && AW_SK_HUBS[mappedRaw]) {
      return { key: mappedRaw, source: 'manual', farmName: '', farmLocation: '' };
    }
    try {
      const saved = localStorage.getItem('sk_weather_station_v1');
      if (saved && AW_SK_HUBS[saved]) {
        return { key: saved, source: 'manual', farmName: '', farmLocation: '' };
      }
    } catch (_) {}

    // Priority 2: Hook to the Farm Location in the user's saved Farm Profile (decoupled from Soil Zone!)
    const farmProfile = getSavedFarmProfile();
    if (farmProfile) {
      const matchedFromFarm = matchFarmLocationToStation(farmProfile.location);
      if (matchedFromFarm && AW_SK_HUBS[matchedFromFarm]) {
        return {
          key: matchedFromFarm,
          source: 'farm_profile',
          farmName: farmProfile.farmName || 'Farm Profile',
          farmLocation: farmProfile.location || ''
        };
      }
      if (farmProfile.soilZone && LEGACY_WEATHER_STATION_MAP[farmProfile.soilZone]) {
        return {
          key: LEGACY_WEATHER_STATION_MAP[farmProfile.soilZone],
          source: 'farm_profile',
          farmName: farmProfile.farmName || 'Farm Profile',
          farmLocation: farmProfile.location || ''
        };
      }
    }

    // Priority 3: No Farm Profile -> default to Farm Map pin or Soil Zone
    const rawPin = profile.pinLatLng;
    const pinLat = Array.isArray(rawPin) ? Number(rawPin[0]) : (rawPin && typeof rawPin === 'object' ? Number(rawPin.lat) : NaN);
    const pinLng = Array.isArray(rawPin) ? Number(rawPin[1]) : (rawPin && typeof rawPin === 'object' ? Number(rawPin.lng) : NaN);
    if (Number.isFinite(pinLat) && Number.isFinite(pinLng)) {
      return {
        key: findNearestSkStation(pinLat, pinLng),
        source: 'soil_zone',
        farmName: '',
        farmLocation: ''
      };
    }
    const zoneFallback =
      LEGACY_WEATHER_STATION_MAP[profile.region] ||
      LEGACY_WEATHER_STATION_MAP[profile.zone] ||
      'saskatoon';
    return { key: zoneFallback, source: 'soil_zone', farmName: '', farmLocation: '' };
  }

  function resolveWeatherStationKey(rawKey) {
    return resolveWeatherStationContext(rawKey).key;
  }

  let activeWeatherHub = null;
  let activeWeatherSource = 'soil_zone';
  const liveWeatherCache = {};
  const liveWeatherPending = {};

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
    if (kind === 'fog') {
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M9.5 20.5h17a4.2 4.2 0 0 0 .4-8.4 5.8 5.8 0 0 0-11-1.3 4.3 4.3 0 0 0-6.4 9.7z" fill="${cloudFill}" stroke="${cloudStroke}" stroke-width="1.4"/><path d="M8 24.5h20M11 28.5h14" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    if (kind === 'cold') {
      return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M18 5v26M6.7 11.5l22.6 13M29.3 11.5l-22.6 13" stroke="#7DD3FC" stroke-width="2" stroke-linecap="round"/><path d="M15 8l3 2.8L21 8M15 28l3-2.8L21 28M9.5 16l2.5-2-1.8-2.6M26.5 20l-2.5 2 1.8 2.6" stroke="#E0F2FE" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    }
    return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M9.5 24.5h16.8a4.7 4.7 0 0 0 .5-9.3 6.2 6.2 0 0 0-11.8-1.4 4.7 4.7 0 0 0-5.5 10.7z" fill="${cloudFill}" stroke="${cloudStroke}" stroke-width="1.5"/></svg>`;
  }

  function wxMicroIcon(type) {
    if (type === 'wind') {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/></svg>';
    }
    if (type === 'precip') {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.7l5.5 6.8a7 7 0 1 1-11 0L12 2.7z"/></svg>';
    }
    if (type === 'impact') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.4 7.4H22l-6 4.4 2.3 7.2L12 16.6 5.7 21l2.3-7.2-6-4.4h7.6z"/></svg>';
    }
    if (type === 'moisture') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>';
    }
    if (type === 'thermo') {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>';
    }
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>';
  }

  function mapWmoCode(code) {
    const c = Number(code);
    if (c === 0) return { icon: 'sun', label: 'Clear Sky', precipHint: 0 };
    if (c <= 2) return { icon: 'partly', label: 'Partly Cloudy', precipHint: 10 };
    if (c === 3) return { icon: 'cloud', label: 'Overcast', precipHint: 20 };
    if (c === 45 || c === 48) return { icon: 'fog', label: 'Freezing Fog', precipHint: 25 };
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
    if (/fog|rime|mist/.test(s)) return { icon: 'fog', label: 'Fog / Rime', precipPct: 15 };
    if (/frostbite|wc\s*-\d+|arctic|bitter/.test(s)) return { icon: 'cold', label: 'Bitter Arctic Chill', precipPct: 10 };
    if (/sun|clear/.test(s)) return { icon: 'sun', label: 'Mostly Sunny & Cold', precipPct: 10 };
    if (/cloudy|overcast/.test(s)) return { icon: 'cloud', label: 'Cloudy', precipPct: 15 };
    if (/wind|breez/.test(s)) return { icon: 'partly', label: 'Breezy & Partly Cloudy', precipPct: 20 };
    return { icon: 'partly', label: 'Seasonal Prairie Sky', precipPct: 15 };
  }

  function parseSignedTemp(str) {
    const m = String(str || '').match(/([+-]?\d+(?:\.\d+)?)\s*°?C/i);
    return m ? Math.round(parseFloat(m[1])) : null;
  }

  function fmtSignedTemp(t) {
    if (t === null || t === undefined || Number.isNaN(Number(t))) return '—';
    const n = Math.round(Number(t));
    return `${n > 0 ? '+' : ''}${n}°`;
  }

  function parseRegionForecastDays(rangeStr) {
    const raw = String(rangeStr || '').trim();
    const parts = raw ? raw.split(/\s*(?:→|->)\s*/).map((s) => s.trim()).filter(Boolean) : [];
    const days = parts.map((seg, idx) => {
      const dayMatch = seg.match(/^((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:\s*[–-]\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))?)/i);
      const day = dayMatch ? dayMatch[1].replace(/\s*-\s*/g, '–').replace(/\s+/g, '') : `Day ${idx + 1}`;
      const temps = [...seg.matchAll(/([+-]?\d+(?:\.\d+)?)\s*°C/gi)].map((m) => Math.round(parseFloat(m[1])));
      let high = null;
      let low = null;
      if (temps.length) {
        const lowMatch = seg.match(/(?:lows?|night|overnight)\s*(?:to\s*)?([+-]?\d+)\s*°?C/i);
        if (seg.includes('/') && temps.length >= 2) {
          high = temps[0];
          low = Math.min(...temps.slice(1));
        } else if (lowMatch && temps.length >= 2) {
          high = temps[0];
          low = Math.round(parseFloat(lowMatch[1]));
        } else if (temps.length >= 2) {
          high = Math.max(...temps);
          low = Math.min(...temps);
        } else {
          high = temps[0];
        }
        if (low !== null && low > high) {
          const tmp = high;
          high = low;
          low = tmp;
        }
      }
      const cond = inferConditionFromText(seg);
      const windM = seg.match(/(\d+(?:\s*[–-]\s*\d+)?\s*km\/h)/i);
      const wind = windM ? windM[1].replace(/\s+/g, ' ').replace(/-/g, '–') : '';
      const precipM = seg.match(/(~?\d+(?:\.\d+)?(?:\s*[–-]\s*\d+(?:\.\d+)?)?\s*(?:cm|mm)|trace\s+flurries|light\s+flurries)/i);
      let precip = '';
      if (precipM) {
        const p = precipM[1].trim();
        precip = /trace/i.test(p) ? 'Trace snow' : (/light/i.test(p) ? 'Light snow' : p);
      }
      let tag = '';
      if (!wind && !precip) {
        if (/fog|rime/i.test(seg)) tag = 'Fog/Rime';
        else if (/clearing/i.test(seg)) tag = 'Clearing';
        else if (/crisp\s*am/i.test(seg)) tag = 'Crisp AM';
        else if (/breez|wind/i.test(seg)) tag = 'Breezy';
        else if (/cloudy|overcast/i.test(seg)) tag = 'Cloudy';
        else if (/calm/i.test(seg)) tag = 'Calm';
      }
      return { day, high, low, icon: cond.icon, condLabel: cond.label, wind, precip, tag };
    });

    const allTemps = [];
    const highs = [];
    const lows = [];
    days.forEach((d) => {
      if (d.high !== null) { allTemps.push(d.high); highs.push(d.high); }
      if (d.low !== null) { allTemps.push(d.low); lows.push(d.low); }
    });
    let minTemp = allTemps.length ? Math.min(...allTemps) : -10;
    let maxTemp = allTemps.length ? Math.max(...allTemps) : 0;
    const peakHigh = highs.length ? Math.max(...highs) : maxTemp;
    const deepLow = lows.length ? Math.min(...lows) : minTemp;
    if (maxTemp - minTemp < 6) {
      minTemp -= 3;
      maxTemp += 3;
    }
    return {
      days,
      minTemp,
      maxTemp,
      peakHigh,
      deepLow,
      crossesZero: minTemp < 0 && maxTemp > 0,
      hasTemps: allTemps.length >= 2,
    };
  }

  function thermalBarStyle(day, minTemp, maxTemp) {
    const span = Math.max(maxTemp - minTemp, 1);
    const hi = day.high !== null ? day.high : maxTemp;
    const lo = day.low !== null ? day.low : Math.max(minTemp, hi - 4);
    const leftPct = Math.max(0, Math.min(92, ((lo - minTemp) / span) * 100));
    const rightPct = Math.max(leftPct + 12, Math.min(100, ((hi - minTemp) / span) * 100));
    const widthPct = Math.max(12, rightPct - leftPct);
    const toneClass = hi > 0 ? 'is-warm' : (hi >= -6 ? 'is-mild' : 'is-cold');
    return { leftPct: leftPct.toFixed(1), widthPct: widthPct.toFixed(1), toneClass };
  }

  function renderRegionTempSparklineSvg(parsed) {
    const tDays = (parsed && parsed.days || []).filter((d) => d.high !== null);
    if (tDays.length < 2) return '';
    const W = 640;
    const H = 104;
    const padL = 34;
    const padR = 26;
    const padT = 22;
    const padB = 32;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const dayTemps = tDays.flatMap((d) => [d.high, d.low]).filter((n) => Number.isFinite(n));
    const safeMin = Number.isFinite(parsed.minTemp)
      ? parsed.minTemp
      : (Number.isFinite(parsed.deepLow) ? parsed.deepLow : (dayTemps.length ? Math.min(...dayTemps) : -10));
    const safeMax = Number.isFinite(parsed.maxTemp)
      ? parsed.maxTemp
      : (Number.isFinite(parsed.peakHigh) ? parsed.peakHigh : (dayTemps.length ? Math.max(...dayTemps) : 5));
    const loBound = safeMin - 2;
    const hiBound = safeMax + 2;
    const ySpan = Math.max(hiBound - loBound, 4);
    const xFor = (i) => padL + (tDays.length === 1 ? plotW / 2 : (i / (tDays.length - 1)) * plotW);
    const yFor = (v) => padT + plotH - ((v - loBound) / ySpan) * plotH;

    const hiPts = tDays.map((d, i) => ({ x: xFor(i), y: yFor(d.high), val: d.high, day: d.day }));
    const loPts = tDays.map((d, i) => ({ x: xFor(i), y: yFor(d.low !== null ? d.low : d.high - 4), val: d.low !== null ? d.low : null, day: d.day }));

    const hiPath = hiPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const loPath = loPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const ribbonPath = [
      ...hiPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`),
      ...loPts.slice().reverse().map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`),
      'Z'
    ].join(' ');

    const zeroLine = parsed.crossesZero
      ? (() => {
          const zy = yFor(0).toFixed(1);
          return `<line x1="${padL}" y1="${zy}" x2="${W - padR}" y2="${zy}" class="wr-spark-zero"/><text x="${padL - 6}" y="${(Number(zy) + 3.5).toFixed(1)}" text-anchor="end" class="wr-spark-zero-lbl">0°</text>`;
        })()
      : '';

    const hiNodes = hiPts.map((p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" class="wr-spark-dot-hi"/>
      <text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" text-anchor="middle" class="wr-spark-val-hi">${fmtSignedTemp(p.val)}</text>
    `).join('');

    const loNodes = loPts.map((p) => p.val === null ? '' : `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.9" class="wr-spark-dot-lo"/>
      <text x="${p.x.toFixed(1)}" y="${(p.y + 13).toFixed(1)}" text-anchor="middle" class="wr-spark-val-lo">${fmtSignedTemp(p.val)}</text>
    `).join('');

    const xLabels = hiPts.map((p) => `
      <text x="${p.x.toFixed(1)}" y="${H - 4}" text-anchor="middle" class="wr-spark-day">${escHtml(p.day)}</text>
    `).join('');

    const uid = `wrGrad_${Math.abs(Math.round(loBound * 10 + hiBound))}_${tDays.length}`;
    return `
      <svg viewBox="0 0 ${W} ${H}" class="wr-spark-svg" role="img" aria-label="Temperature outlook from ${fmtSignedTemp(parsed.deepLow)}C to ${fmtSignedTemp(parsed.peakHigh)}C">
        <defs>
          <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.16"/>
          </linearGradient>
        </defs>
        ${zeroLine}
        <path d="${ribbonPath}" fill="url(#${uid})"/>
        <path d="${loPath}" fill="none" class="wr-spark-line-lo"/>
        <path d="${hiPath}" fill="none" class="wr-spark-line-hi"/>
        ${loNodes}
        ${hiNodes}
        ${xLabels}
      </svg>
    `;
  }

  function buildWeeklyForecastModel(hubKey, ed) {
    const resolvedKey = resolveWeatherStationKey(hubKey);
    const hub = AW_SK_HUBS[resolvedKey] || AW_SK_HUBS.saskatoon;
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
    const maxHigh = Math.max(model.highToday, ...days.map((d) => d.high));
    const hasThaw = maxHigh >= 0 && minLow < 0;

    // Parse peak wind speed & humidity from live model strings or daily notes
    const windNums = [];
    const parseKm = (txt) => {
      const m = String(txt || '').match(/(\d+)\s*km\/h/i);
      if (m) windNums.push(Number(m[1]));
    };
    parseKm(model.windText);
    parseKm(model.windSub);
    days.forEach((d) => parseKm(d.note));
    const peakWind = windNums.length ? Math.max(...windNums) : 22;

    const rhMatch = String(model.updatedLabel || model.precipSub || '').match(/Humidity\s+(\d+)%/i);
    const rhVal = rhMatch ? Number(rhMatch[1]) : null;

    const dryDays = days.filter((d) => (d.precipPct ?? 20) <= 25).map((d) => d.day);
    const bestWindow = dryDays.length >= 2
      ? `${dryDays[0]}–${dryDays[Math.min(dryDays.length - 1, 2)]}`
      : dryDays.length === 1
        ? dryDays[0]
        : 'Mid-week';

    const fmtT = (v) => `${v > 0 ? '+' : ''}${Math.round(v)}°C`;
    const nowMonth = new Date().getMonth(); // 0=Jan .. 11=Dec
    const isWinterMode = nowMonth <= 2 || nowMonth >= 10 || (maxHigh <= 6 && minLow <= -2);

    const hauling = hasMix
      ? {
          rating: 'Caution',
          tone: 'warning',
          pct: 58,
          meta: `Refreeze watch · Best: ${bestWindow}`,
          desc: 'Watch overnight rain-to-snow refreeze on grid roads; target dry elevator windows.'
        }
      : maxPrecip >= 60
        ? {
            rating: 'Fair',
            tone: 'warning',
            pct: 68,
            meta: `Best: ${bestWindow} · Gusts ${peakWind} km/h`,
            desc: 'Schedule Super-B elevator loads around clipper flurries; solid dry mid-week haul.'
          }
        : {
            rating: 'Good',
            tone: 'success',
            pct: 86,
            meta: `Best: ${bestWindow} · Gusts ${peakWind} km/h`,
            desc: 'Dry prairie grid roads support steady Super-B grain & livestock hauling.'
          };

    const livestock = minWc <= -25
      ? {
          rating: 'Extreme Chill',
          tone: 'error',
          pct: 92,
          meta: `Min chill ${Math.round(minWc)}°C · Shelterbelts`,
          desc: `Deep ${Math.round(minWc)}°C wind chills — inspect heated waterers, windbreaks & extra straw.`
        }
      : minWc <= -15
        ? {
            rating: 'Caution',
            tone: 'warning',
            pct: 66,
            meta: `Min chill ${Math.round(minWc)}°C${hasThaw ? ' · Glaze watch' : ' · Fresh bedding'}`,
            desc: `Brisk ${Math.round(minWc)}°C wind chills — keep calf/cow bedding dry and troughs ice-free.`
          }
        : {
            rating: 'Favourable',
            tone: 'success',
            pct: 82,
            meta: `Chill ${Math.round(minWc)}°C${hasThaw ? ' · Freeze–thaw' : ' · Low stress'}`,
            desc: 'Seasonal temps with low herd stress; watch trough edges during daytime thaw.'
          };

    const aeration = minLow <= -5 && minLow >= -22 && (rhVal === null || rhVal <= 80)
      ? {
          rating: 'Ideal',
          tone: 'success',
          pct: 88,
          meta: `${rhVal !== null ? `RH ${rhVal}% · ` : ''}${fmtT(minLow)} to ${fmtT(maxHigh)}`,
          desc: `Dry ${fmtT(minLow)} to ${fmtT(maxHigh)} air suits cooling tough 2026 bin grain cleanly.`
        }
      : {
          rating: 'Fair',
          tone: 'warning',
          pct: 62,
          meta: `${rhVal !== null ? `RH ${rhVal}% · ` : ''}${hasThaw ? 'Thaw moisture watch' : 'Run dry hours'}`,
          desc: 'Run bin cooling fans only during dry, sub-zero afternoon windows to avoid re-wetting.'
        };

    const yard = minLow <= -15 || minWc <= -24
      ? {
          rating: 'Plug In',
          tone: 'warning',
          pct: 76,
          meta: `Low ${fmtT(minLow)} · Block heaters on`,
          desc: 'Run #1 winter anti-gel diesel, plug in block heaters & check tractor battery tenders.'
        }
      : {
          rating: 'Normal',
          tone: 'success',
          pct: 84,
          meta: `Low ${fmtT(minLow)} · Standard winter fuel`,
          desc: 'Routine cold-start prep for yard tractors, skid steers, and feed trucks.'
        };

    if (isWinterMode) {
      const iceSafety = maxHigh >= 0
        ? {
            rating: 'Caution',
            tone: 'warning',
            pct: 54,
            meta: `Peak high ${fmtT(maxHigh)} · Freeze–thaw`,
            desc: 'Near/above-zero highs weaken dugout, slough & spring-fed ice — keep heavy gear off.'
          }
        : {
            rating: 'Solid',
            tone: 'success',
            pct: 84,
            meta: `Max ${fmtT(maxHigh)} · Continuous freeze`,
            desc: 'Sub-zero stretch builds ice thickness; still test dugout edges before crossing.'
          };

      const moisture = maxPrecip >= 50
        ? {
            rating: 'Building',
            tone: 'success',
            pct: 82,
            meta: `7-day precip ${maxPrecip}% · 83% SK adequate`,
            desc: 'Fresh snow boosts stubble moisture trapping & 2027 spring dugout runoff carry-in.'
          }
        : hasThaw
          ? {
              rating: 'Watch',
              tone: 'warning',
              pct: 64,
              meta: `Thaw ${fmtT(maxHigh)} · Subsoil 83% adequate`,
              desc: 'Mid-winter thaw can crust snowpack and trim spring runoff; monitor dugout recharge.'
            }
          : {
              rating: 'Steady',
              tone: 'success',
              pct: 78,
              meta: `Precip ${maxPrecip}% · Snowpack intact`,
              desc: 'Dry cold preserves stubble snow cover heading into 2027 spring melt.'
            };

      return {
        seasonTag: 'Winter Ag Ops',
        subtext: 'Live SK readiness for hauling, livestock, bins, cold starts, dugout ice & 2027 snowpack',
        items: [
          { name: 'Grain Hauling & Roads', ...hauling },
          { name: 'Livestock & Waterers', ...livestock },
          { name: 'Bin Aeration Window', ...aeration },
          { name: 'Diesel & Cold-Start', ...yard },
          { name: 'Dugout & Ice Safety', ...iceSafety },
          { name: 'Snowpack & 2027 Moisture', ...moisture }
        ]
      };
    }

    const spraying = peakWind <= 18 && maxPrecip < 40
      ? {
          rating: 'Ideal',
          tone: 'success',
          pct: 88,
          meta: `Wind ${peakWind} km/h · Best: ${bestWindow}`,
          desc: 'Low drift risk and dry canopy — strong spray window; avoid calm dawn inversions.'
        }
      : peakWind <= 28
        ? {
            rating: 'Fair',
            tone: 'warning',
            pct: 64,
            meta: `Gusts ${peakWind} km/h · Coarse nozzles`,
            desc: 'Moderate prairie breeze — use low-drift nozzles and watch sensitive borders.'
          }
        : {
            rating: 'High Drift',
            tone: 'error',
            pct: 36,
            meta: `Gusts ${peakWind} km/h · Hold boom`,
            desc: 'Wind gusts exceed safe spray limits — defer herbicide/fungicide passes.'
          };

    const fieldWork = maxPrecip <= 30 && (rhVal === null || rhVal <= 70)
      ? {
          rating: 'Good',
          tone: 'success',
          pct: 86,
          meta: `Precip ${maxPrecip}% · High ${fmtT(maxHigh)}`,
          desc: 'Favourable field trafficability & crop drydown across local soil zone.'
        }
      : {
          rating: 'Watch',
          tone: 'warning',
          pct: 58,
          meta: `Precip ${maxPrecip}% · Best: ${bestWindow}`,
          desc: 'Plan seeding/harvest passes around incoming showers and morning dew.'
        };

    return {
      seasonTag: 'Field Ag Ops',
      subtext: 'Live SK readiness for hauling, livestock, bins, equipment, spraying & field drydown',
      items: [
        { name: 'Grain Hauling & Roads', ...hauling },
        { name: 'Livestock & Waterers', ...livestock },
        { name: 'Bin Aeration Window', ...aeration },
        { name: 'Equipment & Fuel Prep', ...yard },
        { name: 'Spraying & Drift Window', ...spraying },
        { name: 'Field Work & Drydown', ...fieldWork }
      ]
    };
  }

  function renderWeatherForecastHub(model) {
    const heroEl = document.getElementById('weather-forecast-hero');
    const stripEl = document.getElementById('weather-daily-strip');
    const idxEl = document.getElementById('weather-farm-indices');
    const statusEl = document.getElementById('weather-live-status');
    const dailyHeadEl = document.getElementById('weather-daily-heading');
    const dailyBadgeEl = document.getElementById('weather-daily-badge');

    document.querySelectorAll('.aw-city-tab').forEach((btn) => {
      const btnKey = LEGACY_WEATHER_STATION_MAP[btn.dataset.awRegion] || btn.dataset.awRegion;
      btn.setAttribute('aria-selected', btnKey === model.hub.key ? 'true' : 'false');
    });
    const stationSel = document.getElementById('weather-station-select');
    if (stationSel && AW_SK_HUBS[model.hub.key]) {
      stationSel.value = model.hub.key;
    }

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
              <span class="aw-realfeel-badge">Feels Like ${fmtT(model.realFeel)}</span>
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
            <span class="aw-metric-val">${isSafeUrl(model.regObj?.sourceUrl || model.hub.ecccUrl) ? `<a href="${escHtml(model.regObj?.sourceUrl || model.hub.ecccUrl)}" target="_blank" rel="noopener noreferrer" style="color:#FFE1B5;text-decoration:underline;">ECCC Town &#8599;</a>` : '<span>ECCC Town</span>'}</span>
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
      if (model.isLive && model.hasLiveForecast !== false) {
        dailyBadgeEl.textContent = model.liveProvider === 'open-meteo'
          ? 'Live Open-Meteo (CC BY 4.0) · SK CST'
          : 'Live ECCC GeoMet · SK CST';
        dailyBadgeEl.className = 'badge badge-success';
      } else {
        dailyBadgeEl.textContent = model.isLive
          ? 'Edition 5-Day Outlook · Current Obs Live'
          : 'Verified ECCC Weekly';
        dailyBadgeEl.className = 'badge badge-neutral';
      }
    }

    if (stripEl && days.length) {
      const weekMin = Math.min(...days.map((d) => d.low));
      const weekMax = Math.max(...days.map((d) => d.high));
      const span = Math.max(1, weekMax - weekMin);
      let skHour = 12;
      try {
        const hStr = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/Regina',
          hour: '2-digit',
          hour12: false
        }).format(new Date());
        const parsedH = parseInt(hStr, 10);
        if (Number.isFinite(parsedH)) skHour = parsedH % 24;
      } catch (_) {
        skHour = new Date().getHours();
      }
      const isNightSk = skHour >= 19 || skHour < 7;
      stripEl.innerHTML = days
        .map((d, i) => {
          const leftPct = Math.max(0, Math.min(82, ((d.low - weekMin) / span) * 100));
          const widthPct = Math.max(18, Math.min(100 - leftPct, ((d.high - d.low) / span) * 100));
          const hiCls = i === 0 ? (isNightSk ? 'aw-temp-hi is-secondary-period' : 'aw-temp-hi is-active-period') : 'aw-temp-hi';
          const loCls = i === 0 ? (isNightSk ? 'aw-temp-lo is-active-period' : 'aw-temp-lo is-secondary-period') : 'aw-temp-lo';
          return `
            <article class="aw-day-card${i === 0 ? ' is-today' : ''}">
              <div class="aw-day-head">
                <span class="aw-day-name">${i === 0 ? (isNightSk ? 'Tonight' : 'Today') : escHtml(d.day)}</span>
                <span class="aw-day-date">${escHtml(d.dateLabel || '')}</span>
              </div>
              <div class="aw-day-icon">${weatherIconSvg(d.icon, 36)}</div>
              <div class="aw-day-precip" title="Precipitation probability">
                <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5C8 1.5 3 7.1 3 10.5a5 5 0 0 0 10 0C13 7.1 8 1.5 8 1.5z"/></svg>
                <span>${Math.round(d.precipPct || 0)}%</span>
              </div>
              <div class="aw-day-temps">
                <span class="${hiCls}" title="${i === 0 && !isNightSk ? 'Active daytime high (SK CST)' : 'Daytime high'}">${fmtShortT(d.high)}</span>
                <span class="${loCls}" title="${i === 0 && isNightSk ? 'Active overnight low (SK CST)' : 'Overnight low'}">${fmtShortT(d.low)}</span>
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
      const idxResult = buildFarmWeatherIndices(model);
      const indices = Array.isArray(idxResult) ? idxResult : (idxResult.items || []);
      const idxBadge = document.getElementById('weather-indices-badge');
      const idxSub = document.getElementById('weather-indices-sub');
      if (idxBadge && idxResult.seasonTag) idxBadge.textContent = idxResult.seasonTag;
      if (idxSub && idxResult.subtext) idxSub.textContent = idxResult.subtext;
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
            ${idx.meta ? `<span class="aw-index-meta tone-${idx.tone}">${escHtml(idx.meta)}</span>` : ''}
            <p class="aw-index-desc">${escHtml(idx.desc)}</p>
          </article>
        `
        )
        .join('');
    }
  }

  function buildParsedFromLiveDays(liveDays) {
    if (!Array.isArray(liveDays) || !liveDays.length) return null;
    const days = liveDays.slice(0, 7).map((d, i) => ({
      day: i === 0 ? 'Today' : d.day,
      high: Number.isFinite(d.high) ? d.high : null,
      low: Number.isFinite(d.low) ? d.low : null,
      icon: d.icon,
      condLabel: d.cond,
    }));
    const lows = days.map((d) => d.low).filter((n) => Number.isFinite(n));
    const highs = days.map((d) => d.high).filter((n) => Number.isFinite(n));
    const allTemps = [...lows, ...highs];
    let minTemp = allTemps.length ? Math.min(...allTemps) : -10;
    let maxTemp = allTemps.length ? Math.max(...allTemps) : 0;
    const deepLow = lows.length ? Math.min(...lows) : minTemp;
    const peakHigh = highs.length ? Math.max(...highs) : maxTemp;
    if (maxTemp - minTemp < 6) {
      minTemp -= 3;
      maxTemp += 3;
    }
    return {
      days,
      minTemp,
      maxTemp,
      deepLow,
      peakHigh,
      crossesZero: minTemp < 0 && maxTemp > 0,
      hasTemps: highs.length >= 2 && allTemps.length >= 2,
    };
  }

  function renderWeatherRegionsGrid(ed) {
    const w = (ed && ed.weather) || {};
    const allRegions = w.regions || [];
    const stationCtx = resolveWeatherStationContext(activeWeatherHub);
    const activeHubKey = stationCtx.key;
    const activeHub = AW_SK_HUBS[activeHubKey] || AW_SK_HUBS.saskatoon;

    const localBody = document.getElementById('weather-local-region-body');
    const localHeading = document.getElementById('weather-local-region-heading');
    const coordsEl = document.getElementById('weather-station-coords');
    if (!localBody) return;

    const fallbackRegion =
      allRegions.find((r) => activeHub.match && activeHub.match.test(r.name || '')) ||
      allRegions[0] ||
      {};

    if (localHeading) {
      localHeading.textContent = `${activeHub.city} · 7-Day Station Trend`;
    }
    if (coordsEl) {
      coordsEl.textContent = `${activeHub.lat.toFixed(2)}°N, ${Math.abs(activeHub.lon).toFixed(2)}°W`;
    }

    const liveModel = liveWeatherCache[activeHub.key]?.model || null;
    const liveEntry = liveModel?.days || null;
    const parsed =
      (liveEntry ? buildParsedFromLiveDays(liveEntry) : null) ||
      parseRegionForecastDays(fallbackRegion.range || '');
    const firstDay = parsed.days[0] || null;
    const cond = firstDay
      ? { icon: firstDay.icon, label: firstDay.condLabel }
      : inferConditionFromText(fallbackRegion.range || '');
    const weekSpanPill = parsed.hasTemps
      ? `<span class="wr-week-pill">${wxMicroIcon('thermo')}<span>Week ${fmtSignedTemp(parsed.deepLow)} to ${fmtSignedTemp(parsed.peakHigh)}C</span></span>`
      : '';
    const sparkSvg = parsed.hasTemps && parsed.days.length >= 2 ? renderRegionTempSparklineSvg(parsed) : '';
    const sparkHtml = sparkSvg
      ? `
        <div class="wr-spark-wrap">
          <div class="wr-spark-head">
            <span>Temp Trend${liveEntry ? ' · Live' : ''}</span>
            <span class="wr-spark-legend"><span><i style="background:#F59E0B;"></i>High</span><span><i style="background:#38BDF8;"></i>Low</span></span>
          </div>
          ${sparkSvg}
        </div>
      `
      : '';

    const hubModel = liveModel || buildWeeklyForecastModel(activeHub.key, ed);
    const mDays = hubModel.days || [];

    // Compute 3 crisp live mini-stats for the active station
    let peakPrecip = hubModel.precipPct || 0;
    let peakPrecipDay = mDays[0]?.day || 'Today';
    mDays.forEach((d, idx) => {
      const p = Number(d.precipPct) || 0;
      if (p >= peakPrecip) {
        peakPrecip = p;
        peakPrecipDay = idx === 0 ? 'Today' : d.day;
      }
    });
    const dryDays = mDays
      .filter((d) => (Number(d.precipPct) || 0) <= 25)
      .map((d, i) => (i === 0 && d.day === mDays[0]?.day ? 'Today' : d.day));
    const dryNote = dryDays.length >= 2
      ? `Driest: ${dryDays[0]}–${dryDays[Math.min(dryDays.length - 1, 2)]}`
      : 'Watch daily flurries';

    const windNums = [];
    const pullKm = (txt) => {
      const m = String(txt || '').match(/(\d+)\s*km\/h/i);
      if (m) windNums.push(Number(m[1]));
    };
    pullKm(hubModel.windText);
    pullKm(hubModel.windSub);
    mDays.forEach((d) => pullKm(d.note));
    const peakWind = windNums.length ? Math.max(...windNums) : 22;
    const minChill = Math.round(
      Math.min(hubModel.realFeel, ...mDays.map((d) => (Number.isFinite(d.windChill) ? d.windChill : d.low - 7)))
    );

    const spread = parsed.hasTemps ? Math.round(parsed.peakHigh - parsed.deepLow) : 12;
    const thawSub = parsed.crossesZero
      ? `Thaw high ${fmtSignedTemp(parsed.peakHigh)}C`
      : 'Sub-zero all week';

    const srcHtml = renderSourceLink(activeHub.ecccUrl || fallbackRegion.sourceUrl, `Env. Canada ${activeHub.town}`, true);
    const impactText = fallbackRegion.impact || `Monitor Environment Canada ${activeHub.town} alerts and local RM road conditions.`;

    const sourceBadgeText =
      stationCtx.source === 'farm_profile'
        ? `Farm Profile · ${stationCtx.farmLocation || activeHub.town}`
        : `ECCC Station · ${activeHub.corridor}`;
    const footNoteHtml =
      stationCtx.source === 'farm_profile'
        ? `<span class="wr-foot-note">Hooked to Farm Profile: ${escHtml(stationCtx.farmName || stationCtx.farmLocation)}</span>`
        : stationCtx.source === 'manual'
          ? `<span class="wr-foot-note">Point forecast · ${escHtml(activeHub.city)}</span>`
          : `<span class="wr-foot-note">Soil Zone default · <a href="#farm-profiles" style="color:inherit;text-decoration:underline;">Set Farm Profile location</a></span>`;

    localBody.innerHTML = `
      <div class="wr-local-hero">
        <div class="wr-badges">
          ${weatherIconSvg(cond.icon, 22)}
          <span class="badge badge-primary">${escHtml(sourceBadgeText)}</span>
          <span class="badge badge-neutral">${escHtml(cond.label)}</span>
          ${weekSpanPill}
        </div>
      </div>
      ${sparkHtml}
      <div class="wr-local-metrics">
        <div class="wr-local-metric">
          <span class="wr-local-metric-lbl">7-Day Precip Peak</span>
          <span class="wr-local-metric-val">${peakPrecip}% · ${escHtml(peakPrecipDay)}</span>
          <span class="wr-local-metric-sub">${escHtml(dryNote)}</span>
        </div>
        <div class="wr-local-metric">
          <span class="wr-local-metric-lbl">Peak Wind &amp; Chill</span>
          <span class="wr-local-metric-val">${peakWind} km/h</span>
          <span class="wr-local-metric-sub">Min chill ${minChill}°C</span>
        </div>
        <div class="wr-local-metric">
          <span class="wr-local-metric-lbl">Weekly Temp Swing</span>
          <span class="wr-local-metric-val">${spread}°C spread</span>
          <span class="wr-local-metric-sub">${escHtml(thawSub)}</span>
        </div>
      </div>
      <div class="wr-impact-box">
        ${wxMicroIcon('impact')}
        <p>${escHtml(impactText)}</p>
      </div>
      <footer class="wr-foot">
        ${srcHtml || ''}
        ${footNoteHtml}
      </footer>
    `;
  }

  async function hydrateLiveWeatherForHub(hubKey, ed) {
    const resolvedKey = resolveWeatherStationKey(hubKey);
    const hub = AW_SK_HUBS[resolvedKey] || AW_SK_HUBS.saskatoon;
    const cached = liveWeatherCache[hub.key];
    if (cached && Date.now() - cached.fetchedAt < 600000) {
      if (resolveWeatherStationKey(activeWeatherHub) === hub.key) {
        renderWeatherForecastHub(cached.model);
        renderWeatherRegionsGrid(ed);
      }
      return;
    }
    if (liveWeatherPending[hub.key]) return liveWeatherPending[hub.key];
    const req = (async () => {
    try {
      const fallback = buildWeeklyForecastModel(hub.key, ed);
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const monNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      // 1. Primary commercial-safe source: ECCC MSC GeoMet OGC API (OGL-Canada v2.0)
      try {
        const bbox = `${(hub.lon - 0.8).toFixed(2)},${(hub.lat - 0.8).toFixed(2)},${(hub.lon + 0.8).toFixed(2)},${(hub.lat + 0.8).toFixed(2)}`;
        const ecccUrl = `https://api.weather.gc.ca/collections/citypageweather-realtime/items?f=json&lang=en&limit=15&bbox=${bbox}`;
        const ecccRes = await fetch(ecccUrl, { cache: 'no-store' });
        if (ecccRes.ok) {
          const ecccData = await ecccRes.json();
          const features = ecccData && Array.isArray(ecccData.features) ? ecccData.features : [];
          const toRad = (deg) => (deg * Math.PI) / 180;
          const haversineKm = (lat1, lon1, lat2, lon2) => {
            const dLat = toRad(lat2 - lat1);
            const dLon = toRad(lon2 - lon1);
            const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
              + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
            return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          };
          let feat = null;
          let bestDist = Infinity;
          for (const candidate of features) {
            const ccCand = candidate && candidate.properties && candidate.properties.currentConditions;
            const tRaw = ccCand && ccCand.temperature && ccCand.temperature.value ? ccCand.temperature.value.en : null;
            const tVal = tRaw != null && tRaw !== '' ? Number(tRaw) : NaN;
            if (!Number.isFinite(tVal)) continue;
            const coords = candidate && candidate.geometry && Array.isArray(candidate.geometry.coordinates) ? candidate.geometry.coordinates : null;
            const d = coords && Number.isFinite(Number(coords[1])) && Number.isFinite(Number(coords[0]))
              ? haversineKm(hub.lat, hub.lon, Number(coords[1]), Number(coords[0]))
              : Infinity;
            if (!feat || d < bestDist) {
              feat = candidate;
              bestDist = d;
            }
          }
          const props = feat && feat.properties;
          const cc = props && props.currentConditions;
          const finalTRaw = cc && cc.temperature && cc.temperature.value ? cc.temperature.value.en : null;
          const finalTNum = finalTRaw != null && finalTRaw !== '' ? Number(finalTRaw) : NaN;
          if (cc && Number.isFinite(finalTNum)) {
            const curT = Math.round(finalTNum);
            const wcRaw = cc.windChill && cc.windChill.value ? cc.windChill.value.en : null;
            const wcNum = wcRaw != null && wcRaw !== '' ? Number(wcRaw) : NaN;
            const feelsLike = Number.isFinite(wcNum) ? Math.round(wcNum) : curT;
            const windRaw = cc.wind && cc.wind.speed && cc.wind.speed.value ? cc.wind.speed.value.en : null;
            const windNum = windRaw != null && windRaw !== '' ? Number(windRaw) : NaN;
            const isCalmWind = (typeof windRaw === 'string' && /calm/i.test(windRaw)) || (Number.isFinite(windNum) && Math.round(windNum) === 0);
            const gustRaw = cc.wind && cc.wind.gust && cc.wind.gust.value ? cc.wind.gust.value.en : null;
            const gustNum = gustRaw != null && gustRaw !== '' ? Number(gustRaw) : NaN;
            const windText = isCalmWind
              ? 'Calm'
              : (Number.isFinite(windNum) ? `${Math.round(windNum)} km/h` : (windRaw ? String(windRaw) : 'Unavailable'));
            const windSub = Number.isFinite(gustNum)
              ? `Gusts up to ${Math.round(gustNum)} km/h`
              : (isCalmWind ? 'Calm winds' : (Number.isFinite(windNum) ? 'Steady ECCC reading' : 'No wind speed reported'));
            const rhRaw = cc.relativeHumidity && cc.relativeHumidity.value ? cc.relativeHumidity.value.en : null;
            const rhNum = rhRaw != null && rhRaw !== '' ? Number(rhRaw) : NaN;
            const rhText = Number.isFinite(rhNum) ? `${Math.round(rhNum)}%` : 'n/a';
            const condTxt = (cc.condition && cc.condition.en) || (props.forecastGroup?.forecasts?.[0]?.abbreviatedForecast?.textSummary?.en) || fallback.condition;
            const stnName = (props.name && props.name.en) || hub.town;
            const ecccModel = {
              ...fallback,
              isLive: true,
              hasLiveForecast: false,
              liveProvider: 'eccc',
              sourceTag: `ECCC ${stnName} · OGL-Canada`,
              updatedLabel: `Live ECCC Station (${stnName}) · Humidity ${rhText} · OGL-Canada v2.0`,
              currentTemp: curT,
              realFeel: feelsLike,
              condition: String(condTxt),
              windText,
              windSub,
              precipSub: `Humidity ${rhText} · ECCC MSC GeoMet`,
            };
            liveWeatherCache[hub.key] = { fetchedAt: Date.now(), model: ecccModel };
            if (resolveWeatherStationKey(activeWeatherHub) === hub.key) {
              renderWeatherForecastHub(ecccModel);
              renderWeatherRegionsGrid(ed);
            }
            return;
          }
        }
      } catch (_) {
        // Fall through to Open-Meteo fallback
      }

      // 2. Fallback: Open-Meteo (CC BY 4.0)
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${hub.lat}&longitude=${hub.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=America%2FRegina&forecast_days=7`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.current || !data.daily || !Array.isArray(data.daily.time)) return;

      const curWmo = mapWmoCode(data.current.weather_code);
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
        hasLiveForecast: true,
        liveProvider: 'open-meteo',
        sourceTag: `Open-Meteo ${hub.town} · ${nowTime} CST`,
        updatedLabel: `Weather data by Open-Meteo.com (CC BY 4.0) · ${nowTime} SK CST · RH ${rh}%`,
        currentTemp: Math.round(data.current.temperature_2m),
        realFeel: Math.round(data.current.apparent_temperature),
        condition: curWmo.label,
        icon: curWmo.icon,
        windText: `${windSpd} km/h`,
        windSub: `Gusts up to ${windGst} km/h`,
        precipPct: liveDays[0]?.precipPct ?? curWmo.precipHint,
        precipSub: `Humidity ${rh}% · Open-Meteo (CC BY 4.0)`,
        highToday: liveDays[0]?.high ?? fallback.highToday,
        lowToday: liveDays[0]?.low ?? fallback.lowToday,
        days: liveDays
      };

      liveWeatherCache[hub.key] = { fetchedAt: Date.now(), model: liveModel };
      if (resolveWeatherStationKey(activeWeatherHub) === hub.key) {
        renderWeatherForecastHub(liveModel);
        renderWeatherRegionsGrid(ed);
      }
    } catch (err) {
      // Offline / blocked network: keep verified ECCC weekly forecast silently
    } finally {
      delete liveWeatherPending[hub.key];
    }
    })();
    liveWeatherPending[hub.key] = req;
    return req;
  }

  function renderWeather(ed) {
    const core = getCoreMetrics(ed);
    const w = (ed && ed.weather) || {};
    const titleEl = document.getElementById('weather-alert-title');
    const summaryEl = document.getElementById('weather-alert-summary');
    const badgeEl = document.getElementById('weather-badge');
    const actionsEl = document.getElementById('weather-actions-list');
    const seasonalEl = document.getElementById('weather-seasonal-grid');
    const alertBox = document.getElementById('weather-alert-box');

    const stationCtx = resolveWeatherStationContext(activeWeatherHub);
    const hubKey = stationCtx.key;
    activeWeatherSource = stationCtx.source;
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
    renderWeatherRegionsGrid(ed);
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
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';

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
        .map((f) => {
          let cadDisp = String(f.estCadTonne || '');
          if (U && gUnit === 'lb') {
            const m = cadDisp.match(/\$([0-9,]+(?:\.[0-9]+)?)/);
            if (m) {
              const cadT = Number(m[1].replace(/,/g, ''));
              if (Number.isFinite(cadT) && cadT > 50) {
                cadDisp = `${cadDisp} · $${(cadT / U.LB_PER_TONNE).toFixed(3)}/lb`;
              }
            }
          }
          return `
          <tr>
            <td>
              <strong>${escHtml(f.nutrient)}</strong>
              ${renderCredibilityMeta(f)}
            </td>
            <td class="mono">${escHtml(f.usdShortTon)}</td>
            <td class="mono"><strong>${escHtml(cadDisp)}</strong></td>
            <td><span class="badge ${toneBadgeClass(f.tone)}">${escHtml(f.yoy)}</span></td>
            <td>${escHtml(f.expectation)}</td>
          </tr>
        `;
        })
        .join('');
    }
    if (strip) {
      const fmtScicBaseNote = (rawNote) => {
        const s = String(rawNote || '');
        if (!U || gUnit === 'bu' || !/2026 SCIC base:/i.test(s)) return s;
        const mapCrop = [
          ['Canola', 'canola', 14.06],
          ['Flax', 'flax', 16.52],
          ['CWRS', 'cwrs', 6.92],
          ['Peas', 'peas', 7.67],
          ['Barley', 'barley', 4.79],
        ];
        const convList = mapCrop
          .map(([lbl, key, valBu]) => `${lbl} ${U.formatPrice(U.convertPrice(valBu, 'bu', gUnit, key), gUnit, key, { decimals: gUnit === 't' ? 0 : 3, withUnit: true })}`)
          .join(', ');
        return `SCIC 60% gov cost-share (2026 SCIC base in ${gUnit}: ${convList}).`;
      };
      strip.innerHTML = (ib.perAcreBaselines || [])
        .map(
          (b) => `
          <div class="baseline-card">
            <span class="baseline-label">${escHtml(b.label)}</span>
            <span class="baseline-val">${escHtml(b.value)}</span>
            <p class="baseline-note">${escHtml(fmtScicBaseNote(b.note))}</p>
            ${b.sourceUrl ? `<div style="margin-top:auto;padding-top:4px;">${renderSourceLink(b.sourceUrl, b.sourceLabel || 'Source')}</div>` : ''}
          </div>
        `
        )
        .join('');
    }
  }

  let activeSimUnit = 'bu';
  let activeSimCropId = 'canola';

  function syncSimCropOptionsUnit(ed, targetUnit) {
    const cropEl = document.getElementById('sim-crop');
    const cb = (ed && ed.cropBudgets) || {};
    const crops = Array.isArray(cb.crops) ? cb.crops : [];
    if (!cropEl || !crops.length) return;
    const prevVal = cropEl.value;
    const U = window.BalerUnits;
    const u = U ? U.normalizeUnit(targetUnit) : (targetUnit || 'bu');
    Array.from(cropEl.options).forEach((opt) => {
      const c = crops.find((x) => x.id === opt.value);
      if (c) opt.textContent = `${c.name} ($/${u})`;
    });
    if (prevVal) cropEl.value = prevVal;
  }

  function syncSimInputsToUnit(targetUnit, ed) {
    const U = window.BalerUnits;
    const yieldInput = document.getElementById('sim-yield');
    const priceInput = document.getElementById('sim-price');
    const yieldLabel = document.getElementById('sim-yield-label');
    const priceLabel = document.getElementById('sim-price-label');
    const cropEl = document.getElementById('sim-crop');
    if (!U || !yieldInput || !priceInput) return;

    const nextU = U.normalizeUnit(targetUnit);
    const cropKey = U.resolveCropKey((cropEl && cropEl.value) || activeSimCropId || 'canola');
    if (nextU !== activeSimUnit) {
      const curY = parseFloat(yieldInput.value);
      const curP = parseFloat(priceInput.value);
      if (Number.isFinite(curY)) {
        const nextY = U.convertYield(curY, activeSimUnit, nextU, cropKey);
        if (nextY != null) yieldInput.value = nextU === 't' ? nextY.toFixed(2) : (nextU === 'lb' ? Math.round(nextY) : Number(nextY.toFixed(1)));
      }
      if (Number.isFinite(curP)) {
        const nextP = U.convertPrice(curP, activeSimUnit, nextU, cropKey);
        if (nextP != null) priceInput.value = nextP.toFixed(nextU === 'lb' ? 3 : 2);
      }
      activeSimUnit = nextU;
    }
    yieldInput.step = nextU === 't' ? '0.05' : (nextU === 'lb' ? '25' : '1');
    priceInput.step = nextU === 't' ? '5' : (nextU === 'lb' ? '0.01' : '0.05');
    if (yieldLabel) yieldLabel.textContent = `Target Yield (${nextU}/ac)`;
    if (priceLabel) priceLabel.textContent = `Target Price ($/${nextU})`;
    syncSimCropOptionsUnit(ed || getActiveEdition(), nextU);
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

    const U = window.BalerUnits;
    const nativeU = crop.unit || 'bu';
    const gUnit = U ? U.getUnit() : nativeU;
    const cKey = U ? U.resolveCropKey(crop.id || crop.name) : 'canola';
    const yieldVal = U ? U.convertYield(zb.yield ?? 40, nativeU, gUnit, cKey) : (zb.yield ?? 40);
    const priceVal = U ? U.convertPrice(Number(crop.currentBid ?? 10), nativeU, gUnit, cKey) : Number(crop.currentBid ?? 10);

    activeSimUnit = gUnit;
    activeSimCropId = crop.id;

    const yieldLabel = document.getElementById('sim-yield-label');
    const priceLabel = document.getElementById('sim-price-label');
    const yieldInput = document.getElementById('sim-yield');
    const priceInput = document.getElementById('sim-price');

    if (yieldLabel) yieldLabel.textContent = `Target Yield (${gUnit}/ac)`;
    if (priceLabel) priceLabel.textContent = `Target Price ($/${gUnit})`;
    if (yieldInput) {
      yieldInput.step = gUnit === 't' ? '0.05' : (gUnit === 'lb' ? '25' : '1');
      yieldInput.value = gUnit === 't' ? Number(yieldVal).toFixed(2) : (gUnit === 'lb' ? Math.round(yieldVal) : Number(Number(yieldVal).toFixed(1)));
    }
    if (priceInput) {
      priceInput.step = gUnit === 't' ? '5' : (gUnit === 'lb' ? '0.01' : '0.05');
      priceInput.value = Number(priceVal).toFixed(gUnit === 'lb' ? 3 : 2);
    }
    syncSimCropOptionsUnit(ed, gUnit);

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

    const U = window.BalerUnits;
    const cropId = document.getElementById('sim-crop')?.value;
    const crop = crops.find((c) => c.id === cropId) || crops[0] || { id: 'canola', name: 'Canola', unit: 'bu', scicBase: 14.06 };
    activeSimCropId = crop.id;
    const nativeU = crop.unit || 'bu';
    const unit = U ? U.getUnit() : nativeU;
    const cKey = U ? U.resolveCropKey(crop.id || crop.name) : 'canola';
    if (U && unit !== activeSimUnit) {
      syncSimInputsToUnit(unit, targetEd);
    }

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

    const beDecimals = unit === 'lb' ? 3 : 2;
    const fmtUnit = (v, decimals) => `$${v.toFixed(decimals)}/${unit}`;
    const signedDollar = (v) => `${v >= 0 ? '+' : '-'}$${Math.abs(Math.round(v)).toLocaleString()}`;

    const rawScicBase = Number(crop.scicBase) || 0;
    const scicBase = U ? U.convertPrice(rawScicBase, nativeU, unit, cKey) : rawScicBase;
    const scicDiff = priceVal - scicBase;
    const scicDiffStr = `${scicDiff >= 0 ? '+' : '-'}$${Math.abs(scicDiff).toFixed(beDecimals)}/${unit}`;

    const fxRateSim = Number((targetEd && targetEd.cad_usd && targetEd.cad_usd.cadPerUsd) || 1.4394);
    const fxHelperSim = window.BalerMarketAdapters && window.BalerMarketAdapters.dtnUsdStToCadTonne;
    const ureaCad = (fxHelperSim && fxHelperSim(636, fxRateSim)) || Number(cb.ureaCadTonne) || 1009;
    const mapCad = (fxHelperSim && fxHelperSim(1005, fxRateSim)) || Number(cb.mapCadTonne) || 1595;
    const fmtBarter = (cadT) => {
      if (!(priceVal > 0)) return 'n/a';
      const qty = cadT / priceVal;
      return unit === 't' ? `${qty.toFixed(2)} t/t` : `${Math.round(qty).toLocaleString()} ${unit}/t`;
    };
    const ureaBarter = fmtBarter(ureaCad);
    const mapBarter = fmtBarter(mapCad);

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
          <div class="sim-kpi-val">${fmtUnit(scicBase, beDecimals)}</div>
          <div class="sim-kpi-sub">Target bid is ${scicDiffStr} vs. SCIC base</div>
        </div>
      </div>
      <div class="sim-barter-box">
        <strong>Fertilizer Barter Cost at $${priceVal.toFixed(beDecimals)}/${escHtml(unit)}</strong>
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

    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const prevCrop = cropEl.value;
    const isNewEdition = cropEl.dataset.editionId !== ed.meta.id;
    if (isNewEdition || !cropEl.options.length) {
      cropEl.innerHTML = crops
        .map((c) => `<option value="${escHtml(c.id)}">${escHtml(c.name)} ($/${escHtml(gUnit)})</option>`)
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
    const spotZonePill = document.getElementById('bai-spot-zone-pill');
    if (spotZonePill && profile && profile.zone && /SK Benchmark Preview/i.test(document.getElementById('bai-farm-builder-spotlight')?.textContent || '')) {
      spotZonePill.textContent = profile.zone;
    }
    if (typeof applyDynamicSkCountdowns === 'function') {
      applyDynamicSkCountdowns();
    }
  }

  function formatSkDeadlineCountdown(targetIso) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Regina',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const skYear = Number(map.year) || new Date().getUTCFullYear();
      const todayUtc = Date.UTC(skYear, Number(map.month) - 1, Number(map.day));
      const [ty, tm, td] = String(targetIso || `${skYear}-12-31`).split('-').map(Number);
      const targetUtc = Date.UTC(ty, tm - 1, td);
      const diff = Math.round((targetUtc - todayUtc) / 86400000);
      if (diff > 1) return { diff, badge: `${diff} Days to Dec 31`, phrase: `${diff} days away`, left: `${diff} days left`, remain: `${diff} days remain` };
      if (diff === 1) return { diff, badge: '1 Day to Dec 31', phrase: '1 day away', left: '1 day left', remain: '1 day remains' };
      if (diff === 0) return { diff, badge: 'Today — Dec 31 Cutoff', phrase: 'today', left: 'hours left', remain: 'hours remain' };
      return { diff, badge: 'Dec 31 Cutoff Passed', phrase: 'passed (Dec 31)', left: '0 days left', remain: '0 days remain' };
    } catch {
      return null;
    }
  }

  function applyDynamicSkCountdowns() {
    const info = formatSkDeadlineCountdown();
    if (!info) return;
    const roots = ['summary', 'this-week', 'weather-news-caption']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    roots.forEach((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const val = node.nodeValue;
        if (!val || !/Dec 31|days?\s+(?:away|left|remain)/i.test(val)) continue;
        const next = val
          .replace(/\b\d+\s+Days?\s+to\s+Dec\s+31\b/gi, info.badge)
          .replace(/\b\d+\s+days?\s+away\b/gi, info.phrase)
          .replace(/\b\d+\s+days?\s+left\b/gi, info.left)
          .replace(/\b\d+\s+days?\s+remains?\b/gi, info.remain);
        if (next !== val) node.nodeValue = next;
      }
    });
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
    const matchedZones = allZones.filter((z) => z.zone === profile.zone);
    const finalZones = profile.localOnly && matchedZones.length ? matchedZones : allZones;
    gridEl.classList.toggle('single-focus', profile.localOnly && finalZones.length === 1);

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

    const selMktId = getSelectedMarketCommodity();
    if (selMktId === 'canola') {
      const reg = SK_REGIONS[profile.region] || SK_REGIONS.central;
      const quad = ed?.crops?.pdqRegional?.quadrants?.[reg.pdqQuadrant || 'nw'] || null;
      const firstPreset = (ed?.crops?.carryPresets || [])[0] || {};
      const defaultSpot = quad?.canolaCurve?.spot ?? firstPreset.spot ?? core.canola.skSpotMidBu;
      const defaultDef = quad?.canolaCurve?.may ?? firstPreset.deferred ?? Number((defaultSpot + 0.50).toFixed(2));
      const defaultMonths = firstPreset.months ?? 5;

      const U = window.BalerUnits;
      const u = U ? U.getUnit() : 'bu';
      activeCarryCropKey = 'canola';
      activeCarryUnit = u;
      const dec = u === 'lb' ? 3 : 2;
      const convSpot = U ? U.convertPrice(Number(defaultSpot), 'bu', u, 'canola') : Number(defaultSpot);
      const convDef = U ? U.convertPrice(Number(defaultDef), 'bu', u, 'canola') : Number(defaultDef);
      const convStore = U ? U.convertPrice(0.04, 'bu', u, 'canola') : 0.04;

      if (els.carrySpot && (forceReset || els.carrySpot.dataset.userEdited !== 'true')) {
        els.carrySpot.value = convSpot.toFixed(dec);
      }
      if (els.carryDef && (forceReset || els.carryDef.dataset.userEdited !== 'true')) {
        els.carryDef.value = convDef.toFixed(dec);
      }
      if (els.carryStorage && (forceReset || els.carryStorage.dataset.userEdited !== 'true')) {
        els.carryStorage.value = convStore.toFixed(u === 'lb' ? 4 : 2);
      }
      if (els.carryMonths && (forceReset || els.carryMonths.dataset.userEdited !== 'true')) {
        els.carryMonths.value = String(defaultMonths);
      }
      syncMarketsCalculators(ed, 'canola', false);
    } else {
      syncMarketsCalculators(ed, selMktId, forceReset);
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

    updatePrepayCalc();
  }

  function renderCropsTable(ed) {
    if (!els.cropsTbody) return;
    const crops = (ed && ed.crops) || {};
    const liv = (ed && ed.livestock) || {};
    const rows = Array.isArray(crops.rows) ? crops.rows : [];
    const focus = profile.focus || 'mixed';
    const U = window.BalerUnits;
    const u = U ? U.getUnit() : 'bu';
    const liveU = u === 'lb' ? 'lb' : 'cwt';
    const bench = U ? U.getCanonicalBenchmarks(ed) : null;
    const selId = getSelectedMarketCommodity();
    const meta = getMarketProductMeta(selId);
    const isCattle = Boolean(meta.isCattle);
    const core = getCoreMetrics(ed);

    const titleEl = document.getElementById('markets-advice-title');
    const subEl = document.getElementById('markets-advice-sub');
    const badgeEl = document.getElementById('markets-advice-badge');
    const toggleBtn = document.getElementById('markets-advice-toggle-all');

    if (titleEl) {
      titleEl.textContent = (!isCattle && marketsAdviceShowAll)
        ? 'All Saskatchewan Crops — Market Context & Considerations'
        : `${meta.name} — Market Context & Considerations`;
    }
    if (subEl) {
      subEl.textContent = isCattle
        ? 'Live Saskatchewan cattle marketing & SCIC LPI advice tailored strictly to the cattle class selected above (Markets page only).'
        : (marketsAdviceShowAll
          ? 'Comparing all Saskatchewan crops in the active unit of measure.'
          : 'Tailored strictly to the crop selected in the Markets chart above (page-local selection).');
    }
    if (badgeEl) {
      badgeEl.textContent = isCattle
        ? `${meta.shortName} Only`
        : (marketsAdviceShowAll ? 'All Crops' : 'Selected Product Only');
    }
    if (toggleBtn) {
      toggleBtn.classList.toggle('hidden', isCattle);
      toggleBtn.textContent = marketsAdviceShowAll ? `Show ${meta.shortName} Only` : 'Compare All Crops';
    }

    if (isCattle) {
      const cBm = getLiveCattleBenchmarksSafe(ed);
      const fmtCwt = (cwt) => (liveU === 'lb' ? `$${(Number(cwt) / 100).toFixed(2)}/lb` : `$${Number(cwt).toFixed(2)}/cwt`);
      const fmtLb = (lb) => (liveU === 'lb' ? `$${Number(lb).toFixed(2)}/lb` : `$${(Number(lb) * 100).toFixed(2)}/cwt`);
      const sls500 = lookupSlsPriceSafe(500, 'steer', cBm);
      const sls600 = lookupSlsPriceSafe(600, 'steer', cBm);
      const sls800 = lookupSlsPriceSafe(800, 'steer', cBm);
      const sls900 = lookupSlsPriceSafe(900, 'steer', cBm);

      const cattleAdviceMap = {
        feeder_calves: {
          product: 'Feeder Calves (SK · 500–600 lb)',
          pill: `${fmtLb(sls600)}–${fmtLb(sls500)} · SCIC LPI Calf Floor ${fmtCwt(cBm.lpiCalfCwt)}`,
          bid: `SLS 500 lb steers $5.90–$7.04/lb · 600 lb steers $5.20–$6.07/lb`,
          sourceTier: 'SK Auction & Crown',
          asOf: liv.summaryDate || core.issueDate,
          sourceUrl: liv.slsUrl || 'https://www.saskatoonlivestocksales.com/market-report/',
          sourceLabel: 'SLS / SCIC LPI',
          basisNote: '500–700 lb steers gained +$7–$10/cwt WoW as tight Western herd supply keeps backgrounding demand firm.',
          officialRef: 'SCIC LPI Calf seasonal purchase window opens Feb–mid-June 2027 (covers Sept–Feb marketings).',
          tone: 'success',
          signal: 'Compare LPI Floor / Background',
          advice: 'Compare winter feed cost per lb of gain against spring grass demand. Review LPI Calf coverage benchmarks ahead of the February opening window.',
          playbook: [
            'Verify CCIA RFID tags and Saskatchewan Premises ID (PID) before January presort ring drop-offs at SLS, Heartland, or Northern Livestock.',
            'Model calf backgrounding vs. direct sale in the Cattle Margin Calculator above — cheap SK feed barley ($5.00–$5.25/bu) supports economical winter gain.',
            'Review SCIC LPI Connect ahead of the February–June LPI Calf window to compare CAD price floor options without margin calls.',
          ],
        },
        feeder_steers: {
          product: 'Feeder Steers & Yearlings (SK · 700–900 lb)',
          pill: `${fmtLb(sls900)}–${fmtLb(sls800)} · SCIC LPI Feeder Floor ${fmtCwt(cBm.lpiFeederCwt)}`,
          bid: `SLS 800 lb steers $4.30–$4.61/lb · 900 lb steers $4.00–$4.25/lb`,
          sourceTier: 'SK Auction & Crown',
          asOf: liv.summaryDate || core.issueDate,
          sourceUrl: liv.canfaxUrl || 'https://abpdaily.com/cattle-report/',
          sourceLabel: 'Canfax / SCIC LPI',
          basisNote: 'Feeder steers +$1/cwt WoW; SCIC/Western LPI Feeder coverage runs $436/cwt (Mar 22), $438/cwt (May 17), and $444/cwt (Sep 6).',
          officialRef: 'SCIC LPI Feeder policies are available year-round Tue–Thu 3:00 PM–12:00 AM SK CST (12–36 wk terms).',
          tone: 'success',
          signal: 'Review SCIC LPI Floor',
          advice: 'Feeder prices sit near multi-year highs; May 17 ($438/cwt) and Sep 6 ($444/cwt) SCIC LPI levels provide equity floor benchmarks while keeping upside open.',
          playbook: [
            'Check Tue–Thu SK CST LPI Feeder premium tables weekly — LPI settles automatically on Monday claim windows during the final 4 weeks of the policy.',
            'Benchmark your cost of gain against $5.00–$5.25/bu FOB SK feed barley before extending backgrounding past 850 lb.',
            'Compare presort video/ring bids against direct feedlot pickup to save commission and shrink on uniform 800–900 lb steer lots.',
          ],
        },
        fed_steers: {
          product: 'Fed Slaughter Steers (SK / AB Direct)',
          pill: `Live ${fmtCwt(cBm.fedLiveCwt)} · Rail ${fmtCwt(cBm.fedRailCwt)} · LPI Fed ${fmtCwt(cBm.lpiFedCwt)}`,
          bid: `AB Direct $485.00/cwt rail del · Mid-to-upper $280s/cwt live avg`,
          sourceTier: 'Reported Close / Industry Summary',
          asOf: liv.summaryDate || core.issueDate,
          sourceUrl: liv.canfaxUrl || 'https://abpdaily.com/cattle-report/',
          sourceLabel: 'Canfax / ABP Daily',
          basisNote: 'AB/NE basis sits at -$10.50/cwt with early Jan–early Feb packer lift; CME Live Cattle holds Dec 221.45 / Feb 227.05 / Apr 230.15 USD/cwt.',
          officialRef: 'SCIC LPI Fed Index: Mar 22 $288 · May 17 $302 · Jun 14 $306/cwt.',
          tone: 'success',
          signal: 'Spring Carry Spread',
          advice: 'Spring LPI Fed floors ($302–$306/cwt May–Jun) carry a $14–$18/cwt premium over March for comparison against current showlists and spring placement breakevens.',
          playbook: [
            'Watch Alberta vs. Nebraska basis (-$10.50/cwt) alongside BoC CAD/USD (0.6947) when choosing live vs. dressed rail packer grids.',
            'Review SCIC LPI Fed coverage on Tue–Thu SK CST windows for May–June finish pens where floors top $302–$306/cwt.',
            'Track D1/D2 cull cow bids ($1.90–$2.20/lb SLS) against historical late-winter seasonal volume trends and boner demand ($234.36/cwt).',
          ],
        },
      };

      const ca = cattleAdviceMap[selId] || cattleAdviceMap.fed_steers;
      els.cropsTbody.innerHTML = `
        <tr>
          <td><strong>${escHtml(ca.product)}</strong></td>
          <td class="mono">
            <div class="active-unit-bench">${escHtml(ca.pill)}</div>
            <div>${escHtml(ca.bid)}</div>
            ${renderCredibilityMeta(ca)}
          </td>
          <td>
            <div>${escHtml(ca.basisNote)}</div>
            <div class="official-ref-line"><strong>Official ref:</strong> ${escHtml(ca.officialRef)}</div>
          </td>
          <td>
            <span class="badge ${toneBadgeClass(ca.tone)}" style="margin-bottom:4px;">${escHtml(ca.signal)}</span>
            <div>${escHtml(ca.advice)}</div>
          </td>
        </tr>
      `;
      if (els.grainPlaybook) {
        els.grainPlaybook.innerHTML = ca.playbook.map((p) => `<li>${escHtml(p)}</li>`).join('');
      }
      return;
    }

    const isCattleCrop = (r) => /barley|feed|oats/i.test(r.crop || '');
    let ordered = focus === 'cattle'
      ? [...rows.filter(isCattleCrop), ...rows.filter((r) => !isCattleCrop(r))]
      : rows;

    if (!marketsAdviceShowAll) {
      const matched = rows.filter((r) => meta.match && meta.match.test(r.crop || ''));
      if (matched.length) ordered = matched;
    }

    els.cropsTbody.innerHTML = ordered
      .map((r) => {
        const matchedFeed = focus === 'cattle' && isCattleCrop(r);
        let unitPillHtml = '';
        let displayCropName = r.crop;
        if (!marketsAdviceShowAll && (selId === 'oats' || selId === 'lentils')) {
          displayCropName = meta.name;
        }
        if (U && bench) {
          const cKey = (!marketsAdviceShowAll && meta.cropKey) ? meta.cropKey : U.resolveCropKey(r.crop || '');
          const bRow = bench.cropById[cKey] || bench.cropById[cKey.replace('_peas', '').replace('red_', '')] || null;
          if (bRow && bRow.low != null && bRow.high != null) {
            const cLow = U.convertPrice(bRow.low, bRow.unit, u, cKey);
            const cHigh = U.convertPrice(bRow.high, bRow.unit, u, cKey);
            const cSpot = U.convertPrice(bRow.spot, bRow.unit, u, cKey);
            const spec = U.getSpec(cKey);
            const wNote = spec && spec.lbPerBu ? ` (${spec.lbPerBu} lb/bu)` : '';
            unitPillHtml = `<div class="active-unit-bench">${U.formatPrice(cLow, u, cKey)}–${U.formatPrice(cHigh, u, cKey)}/${u} · mid ${U.formatPrice(cSpot, u, cKey)}${wNote}</div>`;
          }
        }
        return `
        <tr class="${matchedFeed ? 'focus-match-row' : ''}">
          <td><strong>${escHtml(displayCropName)}</strong>${matchedFeed ? ' <span class="badge badge-warning" style="font-size:10px;padding:1px 6px;">Feed Match</span>' : ''}</td>
          <td class="mono">
            ${unitPillHtml}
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

    if (els.grainPlaybook) {
      const primeTxt = `${Number(core.prime?.rate || 4.95).toFixed(2)}%`;
      const fxTxt = `${Number(core.fx?.usdPerCad || 0.6947).toFixed(4)} / ${Number(core.fx?.cadPerUsd || 1.4394).toFixed(4)}`;
      const fmtP = (val, fromU, cKey, opts = {}) => (
        U ? U.formatPrice(U.convertPrice(val, fromU, u, cKey), u, cKey, { withUnit: true, ...opts }) : `$${Number(val).toFixed(2)}/${fromU}`
      );
      const fmtR = (lo, hi, fromU, cKey) => (
        U
          ? `${U.formatPrice(U.convertPrice(lo, fromU, u, cKey), u, cKey)}–${U.formatPrice(U.convertPrice(hi, fromU, u, cKey), u, cKey, { withUnit: true })}`
          : `$${Number(lo).toFixed(2)}–$${Number(hi).toFixed(2)}/${fromU}`
      );
      const fmtY = (val, fromU, cKey) => (
        U ? U.formatYield(U.convertYield(val, fromU, u, cKey), u, cKey, { withUnit: true }) : `${val} ${fromU}/ac`
      );
      const canolaCarryMo = fmtP(0.11, 'bu', 'canola');
      const cropPlaybooks = {
        canola: (u === 'bu' && crops.playbook && crops.playbook.length) ? crops.playbook : [
          `Monitor GTC range into May–Jul PDQ Canola carry (${fmtR(16.69, 17.16, 'bu', 'canola')}) while ICE Mar '27 trades near ${fmtP(core.canola.futuresCadTonne || 791.2, 't', 'canola')}.`,
          `At ~${primeTxt} prime, test bin carry vs. interest (~${canolaCarryMo}/mo) using the Grain Carry Calculator above or offset interest with 0% APP.`,
          `Track the BoC CAD/USD rate (${fxTxt}) alongside Vancouver export basis when evaluating local SK crusher specials.`,
        ],
        wheat: [
          `Compare elevator protein spreads (13.5% vs. 14.5% CWRS) — blending high-protein bins can add ${fmtR(0.20, 0.40, 'bu', 'cwrs')}.`,
          `Use the Grain Carry Calculator above at ~${primeTxt} prime to compare Apr–May deferred CWRS bids against winter storage and interest costs.`,
          `Watch MGEX HRS futures alongside the BoC CAD/USD rate (${fxTxt}) for basis narrowing trends in late winter.`,
        ],
        durum: [
          `Because Durum has no liquid futures exchange, many growers monitor staggered FOB farm bids (${fmtR(8.50, 9.00, 'bu', 'durum')}+) for #1/#2 CWAD 13.0%+ lots.`,
          `Confirm CGC grade, HVK %, and DON/vomitoxin lab specs on every bin before signing deferred delivery contracts.`,
          `Compare off-spec feed durum bids (${fmtR(6.00, 6.25, 'bu', 'durum')}) against local feed barley pricing before discounting borderline milling lots.`,
        ],
        peas: [
          `Reference ${fmtY(10, 'bu', 'peas')}–${fmtY(15, 'bu', 'peas')} benchmark for 2027 new-crop yellow peas on Act-of-God (AOG) contracts (${fmtR(10.50, 11.00, 'bu', 'peas')}) relative to tariff risk.`,
          `Review green pea samples for bleach % and split tolerance — top #2 green lots typically carry a spread over off-spec feed peas.`,
          `Review Act-of-God (AOG) clauses carefully on pulse forward contracts given Saskatchewan drought and import duty volatility.`,
        ],
        barley: [
          `Compare germination, chitting, and protein lab results against feed pricing — selected malt barley (~${fmtP(6.25, 'bu', 'barley')}) trades at a ~${fmtP(1.00, 'bu', 'barley')}+ premium over feed.`,
          `Compare FOB farm feed barley (${fmtR(5.00, 5.25, 'bu', 'barley')}) against Lethbridge delivered values minus your local Super-B freight rate.`,
          `Check test weight (48 lb/bu minimum) on 2026 bins early, as buyers discount light-bushel-weight barley sharply.`,
        ],
        oats: [
          `Verify quotes on the official Canadian Imperial 34 lb/bu standard (64.84 bu/t) rather than the US 32 lb/bu standard.`,
          `Note mill glyphosate-free declarations and heavy test weight specs tied to East SK ${fmtR(4.50, 5.00, 'bu', 'oats')} milling premiums.`,
          `Compare spot milling slots against 2027 new-crop bids (${fmtP(4.00, 'bu', 'oats')}) in the Carry Calculator relative to spring road bans.`,
        ],
        lentils: [
          `Track red lentils (${fmtR(0.22, 0.24, 'lb', 'lentils')}) and large greens (${fmtR(0.30, 0.32, 'lb', 'lentils')}) across FOB farm bids over time.`,
          `Watch Australian lentil harvest competition and Indian pulse import policy headlines for short-term FOB volatility.`,
          `Review 2027 seed germination and Ascochyta disease levels on bin-run pulse seed lots with your lab or agronomist.`,
        ],
        flax: [
          `Flax often carries seasonal winter premiums — test Moose Jaw/SK Feb–Apr deferred bids (${fmtR(16.78, 17.25, 'bu', 'flax')}) in the Carry Calculator above.`,
          `Compare #1 brown flax specs closely; dockage and frost-damaged lots face steeper broker discounts than tight #1 milling specs.`,
          `Track FOB farm basis relative to the ${fmtP(17.00, 'bu', 'flax')} benchmark alongside thin daily spot bids.`,
        ],
      };
      const pbList = (!marketsAdviceShowAll && cropPlaybooks[selId]) ? cropPlaybooks[selId] : ((u === 'bu' && crops.playbook) ? crops.playbook : cropPlaybooks.canola);
      els.grainPlaybook.innerHTML = pbList.map((p) => `<li>${escHtml(p)}</li>`).join('');
    }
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
          const diffLabel = diff < 0 ? 'Passed' : (diff === 0 ? 'Today' : (diff === 1 ? '1 day' : `${diff} days`));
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

  function renderSlsWeightsTable(ed) {
    if (!els.slsWeightsTbody) return;
    const liv = (ed && ed.livestock) || {};
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const liveU = gUnit === 'lb' ? 'lb' : 'cwt';
    const tbl = els.slsWeightsTbody.closest('table');
    if (tbl) {
      const ths = tbl.querySelectorAll('thead th');
      if (ths[1]) ths[1].textContent = `Steers ($/${liveU})`;
      if (ths[2]) ths[2].textContent = `Heifers ($/${liveU})`;
    }
    els.slsWeightsTbody.innerHTML = (liv.slsWeights || [])
      .map(
        (w) => `
        <tr>
          <td><strong>${escHtml(w.weight)}</strong></td>
          <td class="mono num-col">${escHtml(formatSlsRangeInUnit(w.steers, liveU))}</td>
          <td class="mono num-col">${escHtml(formatSlsRangeInUnit(w.heifers, liveU))}</td>
        </tr>
      `
      )
      .join('');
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
    syncMarketsCalculators(ed, getSelectedMarketCommodity(), true);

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
    renderSlsWeightsTable(ed);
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
    if (els.specialtyLivestockBenchmarks) {
      const specRows = Array.isArray(liv.specialtyBenchmarks) ? liv.specialtyBenchmarks : [];
      els.specialtyLivestockBenchmarks.innerHTML = specRows
        .map((s) => {
          const unit = String(s.unit || 'CAD/head');
          const uLow = unit.toLowerCase();
          const pVal = Number(s.priceCad);
          const hdVal = Number(s.pricePerHead);
          const hdSuffix = Number.isFinite(hdVal) && hdVal > 0 ? ` · ~$${hdVal.toFixed(0)}/hd` : '';
          let priceStr;
          if (uLow.includes('cwt') && Number.isFinite(pVal)) {
            priceStr = `$${pVal.toFixed(2)}/cwt${hdSuffix}`;
          } else if (uLow.includes('ckg') && Number.isFinite(pVal)) {
            priceStr = `$${pVal.toFixed(2)}/ckg${hdSuffix}`;
          } else if (uLow.includes('kg') && Number.isFinite(pVal)) {
            priceStr = `$${pVal.toFixed(2)}/kg${hdSuffix}`;
          } else if (uLow.includes('lb') && Number.isFinite(pVal)) {
            priceStr = `$${pVal.toFixed(2)}/lb${uLow.includes('rail') ? ' rail' : ''}${hdSuffix}`;
          } else {
            priceStr = `$${Number(s.priceCad || s.pricePerHead || 0).toFixed(0)}/hd`;
          }
          const metaParts = [];
          if (s.weightRange) metaParts.push(s.weightRange);
          if (s.source) metaParts.push(s.source);
          if (s.saleDate) metaParts.push(s.saleDate);
          const linkHtml = isSafeUrl(s.sourceUrl)
            ? `<a class="source-link" href="${escHtml(s.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(s.source || 'Source')} ↗</a>`
            : '';
          return `
        <article class="livestock-bench-card">
          <div class="livestock-bench-title">${escHtml(s.species || 'Specialty')} — ${escHtml(s.category || '')}</div>
          <div class="livestock-bench-vals mono">
            <div class="livestock-bench-line">${escHtml(priceStr)}</div>
            ${s.weightRange ? `<div class="livestock-bench-line">${escHtml(s.weightRange)}</div>` : ''}
          </div>
          <div class="cred-meta">
            <span class="cred-tier tier-broker">Auction / Industry</span>
            <span class="cred-date">${escHtml(s.saleDate || '')}</span>
            ${linkHtml}
          </div>
        </article>
      `;
        })
        .join('');
    }
    renderLivestockSales(ed);
    if (liv.lpi) {
      els.lpiWinterNote.textContent = liv.lpi.winterNote || '';
      els.lpiClaimWindow.textContent = liv.lpi.claimWindow || '';
      els.lpiPurchaseWindow.textContent = liv.lpi.purchaseWindow || '';
      els.lpiCalfWindow.textContent = liv.lpi.calfWindow || '';
      const lpiBox = document.querySelector('.lpi-box');
      if (lpiBox) {
        const lpiUrl = liv.lpiUrl || 'https://www.scic.ca/livestock-price-insurance';
        if (isSafeUrl(lpiUrl)) {
          upsertLinkRow(
            lpiBox,
            'lpi-portal-link-row',
            `<a class="btn btn-primary" href="${escHtml(lpiUrl)}" target="_blank" rel="noopener noreferrer">Open SCIC LPI Connect Portal &#8599;</a>`,
            'margin-top:6px;'
          );
        }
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
        // Only follow Soil Zone on Weather when user has NO saved Farm Profile
        if (!getSavedFarmProfile()) {
          activeWeatherHub = null;
          try { localStorage.removeItem('sk_weather_station_v1'); } catch (_) {}
        }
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

    // Saskatchewan 20-Station ECCC Town Weather Picker (Quick Tabs + Dropdown)
    const selectWeatherStation = (rawKey) => {
      const key = resolveWeatherStationKey(rawKey);
      if (!key || !AW_SK_HUBS[key]) return;
      activeWeatherHub = key;
      try { localStorage.setItem('sk_weather_station_v1', key); } catch (_) {}
      renderWeather(getActiveEdition());
    };
    document.querySelectorAll('#aw-city-tabs .aw-city-tab').forEach((btn) => {
      btn.addEventListener('click', () => selectWeatherStation(btn.dataset.awRegion));
    });
    const stationSelectEl = document.getElementById('weather-station-select');
    if (stationSelectEl) {
      stationSelectEl.addEventListener('change', () => selectWeatherStation(stationSelectEl.value));
    }

    // Live-sync Weather station whenever user saves/switches their Farm Profile location
    window.addEventListener('baler:farm-profile-changed', () => {
      activeWeatherHub = null;
      try { localStorage.removeItem('sk_weather_station_v1'); } catch (_) {}
      renderWeather(getActiveEdition());
    });

    els.mobileMenuBtn.addEventListener('click', () => {
      const open = els.mobileDrawer.classList.toggle('open');
      els.mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Global Multi-Page Tab & Internal Link Router
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented) return;
      const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (href.length < 2) return;
      const rawTarget = href.slice(1).trim();
      if (!rawTarget || rawTarget === 'main-content' || link.classList.contains('skip-link')) return;
      if (!SUB_ANCHOR_TO_PAGE[rawTarget] && !PAGES.some((p) => p.id === rawTarget)) return;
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
      try { localStorage.removeItem(LEGACY_CHECKS_PREFIX + ed.meta.id); } catch { /* ignore */ }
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
    const phoneInput = document.getElementById('sub-phone');
    const carrierSelect = document.getElementById('sub-carrier');
    const priceAlertsInput = document.getElementById('sub-price-alerts');
    const agroAlertsInput = document.getElementById('sub-agro-alerts');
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
    const memberPhoneInput = document.getElementById('sub-member-phone');
    const memberCarrierSelect = document.getElementById('sub-member-carrier');
    const memberPriceAlertsInput = document.getElementById('sub-member-price-alerts');
    const memberAgroAlertsInput = document.getElementById('sub-member-agro-alerts');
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

    let googleGsiReady = false;
    let sessionCheckPending = false;

    function highlightGoogleButton(slotId) {
      const slot = document.getElementById(slotId);
      const wrap = slot ? (slot.closest('.bt-gmail-bar') || slot.closest('.google-gsi-wrap')) : null;
      if (!wrap) return;
      wrap.classList.remove('is-highlighted');
      void wrap.offsetWidth;
      wrap.classList.add('is-highlighted');
      setTimeout(() => wrap.classList.remove('is-highlighted'), 2600);
    }

    function renderGoogleButtons() {
      if (!googleGsiReady || !(window.google && window.google.accounts && window.google.accounts.id)) return;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const slots = ['modal-google-btn', 'tab-google-btn'];
      slots.forEach((id) => {
        const slot = document.getElementById(id);
        if (!slot) return;
        const parentW = slot.parentElement ? slot.parentElement.clientWidth : 0;
        const width = Math.min(400, Math.max(240, parentW ? parentW - 2 : Math.min(360, window.innerWidth - 64)));
        try {
          slot.innerHTML = '';
          window.google.accounts.id.renderButton(slot, {
            type: 'standard',
            theme: isDark ? 'filled_black' : 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'rectangular',
            logo_alignment: 'left',
            width,
          });
        } catch { /* ignore offline GSI errors */ }
      });
    }

    function showGoogleFallbackIfEmpty() {
      ['modal-google-btn', 'tab-google-btn'].forEach((id) => {
        const slot = document.getElementById(id);
        if (slot && !slot.querySelector('iframe')) {
          slot.innerHTML = '<div class="bt-gmail-fallback">Google Sign-In unavailable in this browser — use Email &amp; Password below.</div>';
          const shell = slot.parentElement ? slot.parentElement.querySelector('.bt-gmail-shell') : null;
          if (shell) shell.style.visibility = 'hidden';
        }
      });
    }

    async function handleGoogleCredential(response) {
      if (!response || !response.credential) return;
      const isModalOpen = Boolean(modal && !modal.classList.contains('hidden'));
      const activeFeedback = isModalOpen ? modalFeedback : feedback;
      clearFeedback(activeFeedback);
      try {
        const res = await fetch('/api/google-auth', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            credential: response.credential,
            soilZone: (isModalOpen ? modalZone?.value : zoneSelect?.value) || profile.zone || 'dark_brown',
            operation: (isModalOpen ? modalOp?.value : opSelect?.value) || profile.focus || 'mixed',
            farmScale: modalScale ? modalScale.value : '',
            town: modalTown ? modalTown.value.trim() : '',
            consentTextVersion: 'casl-v2-2027-01',
            signupSource: isModalOpen ? 'google_popup' : 'google_onetap_or_tab',
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Google sign-in verification failed.');
        }
        currentMember = Object.assign({}, data.subscriber);
        delete currentMember.sessionToken;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
          localStorage.setItem(DISMISS_KEY, '1');
        } catch { /* ignore */ }
        applyMemberToSiteProfile(currentMember);
        renderState();
        window.dispatchEvent(new CustomEvent('baler:authchange'));
        closeModal(true);
        const hasWeeklyBrief = currentMember.status !== 'unsubscribed' && currentMember.newsletterOptIn && currentMember.status === 'active';
        showFeedback(
          memberFeedback,
          hasWeeklyBrief
            ? `Verified with Google! Signed in as ${currentMember.email} — Sunday 9:00 PM SK CST briefs are active.`
            : `Verified with Google! Signed in as ${currentMember.email}. Weekly email briefs are off — opt in anytime on the Account tab.`,
          false
        );
      } catch (err) {
        showFeedback(activeFeedback, err.message || 'Unable to verify Google sign-in right now.', true);
      }
    }

    function initGoogleIdentity(attempt = 0) {
      if (googleInitialized) {
        renderGoogleButtons();
        return;
      }
      if (window.google && window.google.accounts && window.google.accounts.id) {
        googleInitialized = true;
        googleGsiReady = true;
        try {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCredential,
            auto_select: false,
            cancel_on_tap_outside: true,
          });
          renderGoogleButtons();
          if (!currentMember && !sessionCheckPending && !navigator.webdriver) {
            window.google.accounts.id.prompt();
          }
        } catch { /* ignore offline GSI errors */ }
      } else if (attempt < 30) {
        setTimeout(() => initGoogleIdentity(attempt + 1), 200);
      } else {
        showGoogleFallbackIfEmpty();
      }
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        currentMember = JSON.parse(raw);
        if (currentMember && Object.prototype.hasOwnProperty.call(currentMember, 'sessionToken')) {
          delete currentMember.sessionToken;
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember)); } catch { /* ignore */ }
        }
      }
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
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      } catch { /* ignore */ }
      if (typeof renderActiveEdition === 'function') {
        renderActiveEdition();
      }
    }

    function updateNavLabel() {
      // #bai-user-pill label/initials are managed dynamically by lib/baler-ai.js on authchange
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

    function openModal(initialMode) {
      if (!modal) return;
      if (initialMode === 'login' || initialMode === 'join') {
        setModalMode(initialMode);
      }
      if (modalZone) modalZone.value = profile.zone || 'dark_brown';
      if (modalOp) modalOp.value = profile.focus || 'mixed';
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => renderGoogleButtons());
    }
    window.openBalerAuthModal = openModal;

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
        if (memberPhoneInput) memberPhoneInput.value = currentMember.phone || '';
        if (memberCarrierSelect) memberCarrierSelect.value = currentMember.smsCarrier || 'none';
        if (memberPriceAlertsInput) memberPriceAlertsInput.checked = Boolean(currentMember.priceAlertsOptIn);
        if (memberAgroAlertsInput) memberAgroAlertsInput.checked = Boolean(currentMember.agroAlertsOptIn);
        if (memberBadge) {
          const isSub = currentMember.status !== 'unsubscribed' && (currentMember.status === 'active' || Boolean(currentMember.newsletterOptIn));
          const isAcctOnly = currentMember.status === 'account_only' && !currentMember.newsletterOptIn;
          memberBadge.textContent = isSub
            ? 'Subscribed · Weekly Email Active'
            : (isAcctOnly ? 'Account Active · Weekly Email Off' : 'Paused · Unsubscribed');
          memberBadge.className = `badge ${isSub ? 'badge-success' : 'badge-warning'}`;
        }
        if (unsubBtn) {
          const isSubNow = currentMember.status !== 'unsubscribed' && (currentMember.status === 'active' || Boolean(currentMember.newsletterOptIn));
          unsubBtn.textContent = isSubNow ? 'Unsubscribe from Email' : 'Opt In to Weekly Email';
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
      const pwHint = document.getElementById('sub-pw-hint');
      if (pwHint) pwHint.classList.toggle('hidden', mode === 'login');
      if (pwInput) pwInput.setAttribute('autocomplete', mode === 'login' ? 'current-password' : 'new-password');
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
      const modalPwHint = document.getElementById('modal-pw-hint');
      if (modalPwHint) modalPwHint.classList.toggle('hidden', modalMode === 'login');
      if (modalPw) modalPw.setAttribute('autocomplete', modalMode === 'login' ? 'current-password' : 'new-password');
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
        phone,
        smsCarrier,
        priceAlertsOptIn,
        agroAlertsOptIn,
        consent,
        signupSource,
        feedbackEl,
        btnEl,
        onNeedsPassword,
        onNeedsGoogleAuth,
        onAccountExists,
        onNotFound,
        onSuccess,
      } = opts;

      clearFeedback(feedbackEl);
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(cleanEmail)) {
        showFeedback(feedbackEl, 'Please enter a valid email address.', true);
        return;
      }
      if (authMethod === 'account') {
        if (isLogin) {
          if (!password) {
            showFeedback(feedbackEl, 'Please enter your Baler Twine account password.', true);
            return;
          }
        } else if (!password || password.length < 8) {
          showFeedback(feedbackEl, 'Please enter a password of at least 8 characters.', true);
          return;
        }
      }
      const newsletterOptIn = Boolean(consent);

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
              phone: phone || '',
              smsCarrier: smsCarrier || 'none',
              priceAlertsOptIn: Boolean(priceAlertsOptIn),
              agroAlertsOptIn: Boolean(agroAlertsOptIn),
              signupSource,
              referredBy: (() => { try { return localStorage.getItem('bt_referred_by') || ''; } catch { return ''; } })(),
              newsletterOptIn,
              consent: newsletterOptIn,
              consentTextVersion: 'casl-v2-2027-01',
            };

        const res = await fetch(endpoint, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);

        if (!res.ok || !data || !data.ok) {
          if (data && data.needsPassword && onNeedsPassword) {
            onNeedsPassword(data.error);
            return;
          }
          if (data && data.accountExists && onAccountExists) {
            onAccountExists(data.error, Boolean(data.needsGoogleAuth));
            return;
          }
          if (data && data.needsGoogleAuth && onNeedsGoogleAuth) {
            onNeedsGoogleAuth(data.error);
            return;
          }
          if (data && data.notFound && onNotFound) {
            onNotFound(data.error);
            return;
          }
          throw new Error((data && data.error) || 'Could not reach account service.');
        }

        currentMember = Object.assign({}, data.subscriber);
        delete currentMember.sessionToken;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
          localStorage.setItem(DISMISS_KEY, '1');
        } catch { /* ignore */ }
        applyMemberToSiteProfile(currentMember);
        renderState();
        window.dispatchEvent(new CustomEvent('baler:authchange'));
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

    document.querySelectorAll('[data-pw-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.pwToggle;
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });

    document.querySelectorAll('[data-close-auth-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        if (currentMember) closeModal(true);
      });
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && modal && !modal.classList.contains('hidden') && currentMember) {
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
        phone: phoneInput ? phoneInput.value.trim() : '',
        smsCarrier: carrierSelect ? carrierSelect.value : 'none',
        priceAlertsOptIn: priceAlertsInput ? priceAlertsInput.checked : false,
        agroAlertsOptIn: agroAlertsInput ? agroAlertsInput.checked : false,
        consent: consentInput ? Boolean(consentInput.checked) : false,
        signupSource: 'tab',
        feedbackEl: feedback,
        btnEl: submitBtn,
        onNeedsPassword: (msg) => {
          setProvider('account');
          showFeedback(feedback, msg, true);
          if (pwInput) pwInput.focus();
        },
        onNeedsGoogleAuth: (msg) => {
          showFeedback(feedback, msg, true);
          highlightGoogleButton('tab-google-btn');
        },
        onAccountExists: (msg, needsGoogle) => {
          setMode('login');
          showFeedback(feedback, msg, true);
          if (needsGoogle) highlightGoogleButton('tab-google-btn');
          else if (pwInput) pwInput.focus();
        },
        onNotFound: (msg) => {
          setMode('join');
          showFeedback(feedback, msg, true);
        },
        onSuccess: (sub) => {
          const isSubscribed = Boolean(sub.newsletterOptIn && sub.status === 'active');
          showFeedback(
            memberFeedback,
            mode === 'login'
              ? `Welcome back! Loaded your saved farm profile for ${sub.email}.`
              : (isSubscribed
                ? `Account created & subscribed! Weekly Sunday briefs will go to ${sub.email}.`
                : `Account created for ${sub.email}. Weekly email briefs are off — opt in anytime on the Account tab.`),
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
          consent: modalConsent ? Boolean(modalConsent.checked) : false,
          signupSource: 'popup',
          feedbackEl: modalFeedback,
          btnEl: modalSubmit,
          onNeedsPassword: (msg) => {
            setModalProvider('account');
            showFeedback(modalFeedback, msg, true);
            if (modalPw) modalPw.focus();
          },
          onNeedsGoogleAuth: (msg) => {
            showFeedback(modalFeedback, msg, true);
            highlightGoogleButton('modal-google-btn');
          },
          onAccountExists: (msg, needsGoogle) => {
            setModalMode('login');
            showFeedback(modalFeedback, msg, true);
            if (needsGoogle) highlightGoogleButton('modal-google-btn');
            else if (modalPw) modalPw.focus();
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

    async function purgeLocalUserStorage() {
      try {
        [
          STORAGE_KEY,
          'baler_ai_farms_v1', 'baler_ai_active_farm_v1', 'baler_ai_scenarios_v1', 'baler_ai_conversations_v1',
          'baler_ai_farms_v2', 'baler_ai_active_farm_v2', 'baler_ai_scenarios_v2', 'baler_ai_conversations_v2',
          'baler_ai_farm_archive_v1',
          'baler_ai_owner_v2',
          'bt_grain_contracts_v1',
          'bt_bin_probe_log_v1',
          'bt_chem_compare_v1',
          'bt_seed_compare_v1',
          'bt_equip_npv_v1',
          PROFILE_KEY,
          'sfw_profile_v1',
          'bt_auth_modal_dismissed_v1',
        ].forEach((k) => localStorage.removeItem(k));
      } catch { /* ignore */ }
      try {
        if (window.BalerCabOffline && typeof window.BalerCabOffline.clear === 'function') {
          await window.BalerCabOffline.clear();
        }
      } catch { /* ignore */ }
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_USER_CACHES' });
        }
      } catch { /* ignore */ }
      try {
        if (window.caches && typeof window.caches.keys === 'function') {
          const keys = await window.caches.keys();
          await Promise.all(keys.filter((k) => /user|farm|api|private/i.test(k)).map((k) => window.caches.delete(k)));
        }
      } catch { /* ignore */ }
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
          const reqHeaders = { 'Content-Type': 'application/json' };
          const res = await fetch('/api/subscribe', {
            method: 'POST',
            credentials: 'same-origin',
            headers: reqHeaders,
            body: JSON.stringify({
              email: currentMember.email,
              name: memberNameInput ? memberNameInput.value.trim() : '',
              soilZone,
              operation,
              region,
              phone: memberPhoneInput ? memberPhoneInput.value.trim() : '',
              smsCarrier: memberCarrierSelect ? memberCarrierSelect.value : 'none',
              priceAlertsOptIn: memberPriceAlertsInput ? memberPriceAlertsInput.checked : false,
              agroAlertsOptIn: memberAgroAlertsInput ? memberAgroAlertsInput.checked : false,
              smsConsent: Boolean(
                memberPhoneInput && memberPhoneInput.value.trim() &&
                memberCarrierSelect && memberCarrierSelect.value !== 'none' &&
                ((memberPriceAlertsInput && memberPriceAlertsInput.checked) || (memberAgroAlertsInput && memberAgroAlertsInput.checked))
              ),
              authMethod: currentMember.authMethod || 'gmail',
              updateOnly: true,
              referredBy: (() => { try { return localStorage.getItem('bt_referred_by') || ''; } catch { return ''; } })(),
              consentTextVersion: 'casl-v2-2027-01',
              consentSource: 'prefs_update',
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) {
            throw new Error((data && data.error) || 'Could not update preferences.');
          }
          currentMember = Object.assign({}, data.subscriber);
          delete currentMember.sessionToken;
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
          window.google?.accounts?.id?.disableAutoSelect?.();
        } catch { /* ignore */ }
        clearFeedback(memberFeedback);
        renderState();
        const doLogout = async () => {
          try {
            await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
          } catch { /* ignore */ }
          await purgeLocalUserStorage();
          window.dispatchEvent(new CustomEvent('baler:authchange'));
          const h = window.location.hostname;
          if (!navigator.webdriver && h !== '127.0.0.1' && h !== 'localhost') {
            window.location.replace('/login');
          }
        };
        doLogout();
      });
    }

    const exportDataBtn = document.getElementById('sub-export-data-btn');
    if (exportDataBtn && !exportDataBtn.dataset.bound) {
      exportDataBtn.dataset.bound = '1';
      exportDataBtn.addEventListener('click', async () => {
        clearFeedback(memberFeedback);
        try {
          exportDataBtn.disabled = true;
          const res = await fetch('/api/farms?export=1', { credentials: 'same-origin', cache: 'no-store' });
          if (!res.ok) {
            const errData = await res.json().catch(() => null);
            throw new Error((errData && errData.error) || 'Could not export account data.');
          }
          const jsonData = await res.json();
          const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          const stamp = new Date().toISOString().slice(0, 10);
          a.href = url;
          a.download = `balertwine-farm-export-${stamp}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showFeedback(memberFeedback, 'Your data export has been downloaded as JSON.', false);
        } catch (err) {
          showFeedback(memberFeedback, err.message || 'Unable to export data right now.', true);
        } finally {
          exportDataBtn.disabled = false;
        }
      });
    }

    const deleteAccountBtn = document.getElementById('sub-delete-account-btn');
    if (deleteAccountBtn && !deleteAccountBtn.dataset.bound) {
      deleteAccountBtn.dataset.bound = '1';
      deleteAccountBtn.addEventListener('click', async () => {
        clearFeedback(memberFeedback);
        const ok = window.confirm('Permanently delete ALL cloud-stored farm portfolios, scenarios, and account data? This action cannot be undone.');
        if (!ok) return;
        try {
          deleteAccountBtn.disabled = true;
          const res = await fetch('/api/farms', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'delete_all_user_data' }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || (data && data.ok === false)) {
            throw new Error((data && data.error) || 'Could not delete account data.');
          }
          currentMember = null;
          try {
            window.google?.accounts?.id?.disableAutoSelect?.();
          } catch { /* ignore */ }
          await purgeLocalUserStorage();
          window.dispatchEvent(new CustomEvent('baler:authchange'));
          window.location.replace('/login');
        } catch (err) {
          showFeedback(memberFeedback, err.message || 'Unable to delete account data right now.', true);
          deleteAccountBtn.disabled = false;
        }
      });
    }

    if (unsubBtn) {
      unsubBtn.addEventListener('click', async () => {
        if (!currentMember || !currentMember.email) return;
        clearFeedback(memberFeedback);
        const isResub = currentMember.status === 'unsubscribed' || (currentMember.status !== 'active' && !currentMember.newsletterOptIn);
        try {
          const endpoint = isResub ? '/api/subscribe' : '/api/unsubscribe';
          const reqHeaders = { 'Content-Type': 'application/json' };
          const res = await fetch(endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: reqHeaders,
            body: JSON.stringify(
              isResub
                ? {
                    email: currentMember.email,
                    name: currentMember.name || '',
                    soilZone: currentMember.soilZone || 'dark_brown',
                    operation: currentMember.operation || 'mixed',
                    updateOnly: true,
                    referredBy: (() => { try { return localStorage.getItem('bt_referred_by') || ''; } catch { return ''; } })(),
                    newsletterOptIn: true,
                    consent: true,
                    consentTextVersion: 'casl-v2-2027-01',
                    consentSource: 'member_resubscribe',
                  }
                : { email: currentMember.email, scope: 'newsletter' }
            ),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) {
            throw new Error((data && data.error) || 'Request failed.');
          }
          currentMember = Object.assign(
            {},
            isResub
              ? data.subscriber
              : (data.subscriber || {
                  ...currentMember,
                  newsletterOptIn: false,
                })
          );
          delete currentMember.sessionToken;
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

    // Open popup in Sign In mode when clicking Sign In in topbar/sidebar/mobile drawer if not signed in yet
    document.querySelectorAll('#mobile-drawer a[href="#subscribe"], #bai-user-pill, #bai-sidebar a[href="#subscribe"]').forEach((link) => {
      link.addEventListener('click', (ev) => {
        if (!currentMember) {
          ev.preventDefault();
          ev.stopPropagation();
          const drawer = document.getElementById('mobile-drawer');
          const menuBtn = document.getElementById('mobile-menu-btn');
          if (drawer) drawer.classList.remove('open');
          if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
          openModal('login');
        }
      });
    });

    window.addEventListener('baler:authchange', () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        currentMember = raw ? JSON.parse(raw) : null;
      } catch {
        currentMember = null;
      }
      renderState();
    });

    window.addEventListener('storage', (ev) => {
      if (ev.key === STORAGE_KEY) {
        try {
          currentMember = ev.newValue ? JSON.parse(ev.newValue) : null;
        } catch {
          currentMember = null;
        }
        renderState();
        window.dispatchEvent(new CustomEvent('baler:authchange'));
      }
    });

    window.addEventListener('baler:pagechange', (ev) => {
      if (ev && ev.detail && ev.detail.pageId === 'subscribe') {
        requestAnimationFrame(() => renderGoogleButtons());
      }
    });

    try {
      const themeObs = new MutationObserver(() => {
        if (googleGsiReady) renderGoogleButtons();
      });
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch { /* ignore */ }

    const _host = window.location.hostname;
    if (!navigator.webdriver && _host !== '127.0.0.1' && _host !== 'localhost') {
      sessionCheckPending = true;
      fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then(async (sess) => {
          sessionCheckPending = false;
          if (sess && sess.authenticated && sess.subscriber) {
            const prevEmail = (currentMember && currentMember.email) ? String(currentMember.email).toLowerCase() : '';
            currentMember = Object.assign({}, sess.subscriber);
            delete currentMember.sessionToken;
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(currentMember));
              localStorage.setItem(DISMISS_KEY, '1');
            } catch { /* ignore */ }
            closeModal(true);
            renderState();
            if (!prevEmail || prevEmail !== String(currentMember.email || '').toLowerCase()) {
              window.dispatchEvent(new CustomEvent('baler:authchange'));
            }
          } else if (sess && sess.authenticated === false) {
            await purgeLocalUserStorage();
            window.location.replace('/login');
          }
        })
        .catch(() => {
          sessionCheckPending = false;
        });
    }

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
    if (!currentMember && !sessionCheckPending && !dismissed && !skipByQuery && activePageId !== 'subscribe' && !navigator.webdriver) {
      setTimeout(() => {
        if (!currentMember && !sessionCheckPending) {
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

    const ADMIN_TRACK_IGNORE = new Set(['balertwineweekly@gmail.com']);
    const ADMIN_DEV_KEY = 'bt_admin_device_v1';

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

    function isAdminBrowser() {
      const em = String(getSignedInEmail() || '').trim().toLowerCase();
      if (em && ADMIN_TRACK_IGNORE.has(em)) {
        try { localStorage.setItem(ADMIN_DEV_KEY, '1'); } catch { /* ignore */ }
        return true;
      }
      try {
        return localStorage.getItem(ADMIN_DEV_KEY) === '1';
      } catch {
        return false;
      }
    }

    function flush() {
      if (!queue.length) return;
      if (isAdminBrowser()) {
        queue.length = 0;
        return;
      }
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
        credentials: 'same-origin',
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

    // Initial landing tab & subsequent tab switches (works with pushState, hashchange, and popstate)
    let lastTrackedTab = activePageId || 'summary';
    record('tab_view', lastTrackedTab);

    window.addEventListener('baler:pagechange', (ev) => {
      const pg = ev && ev.detail && ev.detail.pageId ? ev.detail.pageId : resolvePageId(window.location.hash.replace(/^#/, ''));
      if (pg && pg !== lastTrackedTab) {
        lastTrackedTab = pg;
        record('tab_view', pg);
      }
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

    let radarProvider = 'geomet'; // 'geomet' | 'rainviewer' | 'unavailable'
    let geometTileErrors = 0;
    let rainViewerHost = '';
    let rainViewerFrames = [];
    let rainViewerPromise = null;

    function setRadarStatusBadge(text, isWarn) {
      const hudTop = stageEl ? stageEl.querySelector('.radar-hud-top') : null;
      if (!hudTop) return;
      let badge = document.getElementById('radar-fallback-badge');
      if (!text) {
        if (badge) badge.remove();
        return;
      }
      if (!badge) {
        badge = document.createElement('a');
        badge.id = 'radar-fallback-badge';
        badge.href = 'https://weather.gc.ca/?zoom=6&center=52.13,-106.67&layers=radar';
        badge.target = '_blank';
        badge.rel = 'noopener noreferrer';
        badge.style.cssText =
          'display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:700;text-decoration:none;backdrop-filter:blur(6px);margin-left:8px;white-space:nowrap;';
        hudTop.appendChild(badge);
      }
      badge.textContent = text;
      if (isWarn) {
        badge.style.background = 'rgba(154,52,18,0.88)';
        badge.style.color = '#FFEDD5';
        badge.style.border = '1px solid rgba(251,146,60,0.6)';
      } else {
        badge.style.background = 'rgba(15,106,59,0.86)';
        badge.style.color = '#ECFDF5';
        badge.style.border = '1px solid rgba(74,222,128,0.5)';
      }
    }

    function clearRadarLayers() {
      layerCache.forEach((lyr) => {
        if (radarMap) radarMap.removeLayer(lyr);
      });
      layerCache.clear();
      activeLayerKey = null;
    }

    async function activateRainViewerFallback() {
      if (radarProvider === 'rainviewer' && rainViewerFrames.length) return true;
      if (rainViewerPromise) return rainViewerPromise;
      rainViewerPromise = (async () => {
        try {
          const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const host = data && data.host ? String(data.host) : 'https://tilecache.rainviewer.com';
          const past = Array.isArray(data?.radar?.past) ? data.radar.past : [];
          const nowcast = Array.isArray(data?.radar?.nowcast) ? data.radar.nowcast : [];
          const combined = [...past, ...nowcast].filter((f) => f && f.path);
          if (!combined.length) throw new Error('No RainViewer frames');
          rainViewerHost = host;
          rainViewerFrames = combined;
          radarProvider = 'rainviewer';
          clearRadarLayers();
          setRadarStatusBadge('ECCC GeoMet offline — Live RainViewer Radar · Open ECCC ↗', true);
          showFrame(frameIdx);
          return true;
        } catch {
          radarProvider = 'unavailable';
          clearRadarLayers();
          setRadarStatusBadge('Radar tiles unavailable · Open ECCC Radar ↗', true);
          return false;
        } finally {
          rainViewerPromise = null;
        }
      })();
      return rainViewerPromise;
    }

    function pickRainViewerFrame(frame) {
      if (!rainViewerFrames.length) return null;
      const targetSec = Math.floor((frame.displayMs || Date.now()) / 1000);
      let best = rainViewerFrames[0];
      let bestDiff = Math.abs((best.time || 0) - targetSec);
      for (let i = 1; i < rainViewerFrames.length; i += 1) {
        const diff = Math.abs((rainViewerFrames[i].time || 0) - targetSec);
        if (diff < bestDiff) {
          best = rainViewerFrames[i];
          bestDiff = diff;
        }
      }
      return best;
    }

    function getOrCreateLayer(frame, mode) {
      if (!radarMap) return null;
      if (radarProvider === 'unavailable') return null;

      if (radarProvider === 'rainviewer') {
        const rvFrame = pickRainViewerFrame(frame);
        if (!rvFrame) return null;
        const rvSpec =
          mode === 'eccc_snow'
            ? { scheme: 4, smoothSnow: '1_1', tag: 'snow' }
            : mode === 'eccc_rain'
              ? { scheme: 6, smoothSnow: '1_0', tag: 'rain' }
              : { scheme: 2, smoothSnow: '1_1', tag: 'comp' };
        const cacheKey = `rv:${rvSpec.tag}:${rvFrame.path}`;
        if (layerCache.has(cacheKey)) {
          return { key: cacheKey, layer: layerCache.get(cacheKey) };
        }
        const tileUrl = `${rainViewerHost}${rvFrame.path}/256/{z}/{x}/{y}/${rvSpec.scheme}/${rvSpec.smoothSnow}.png`;
        const layer = window.L.tileLayer(tileUrl, {
          tileSize: 256,
          maxNativeZoom: 7,
          maxZoom: 12,
          opacity: 0,
          zIndex: 6,
          attribution: 'Radar &copy; <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer">RainViewer</a> (ECCC GeoMet fallback)',
        }).addTo(radarMap);
        layerCache.set(cacheKey, layer);
        return { key: cacheKey, layer };
      }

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
        attribution: 'Radar &amp; Forecast &copy; ECCC GeoMet',
      };
      // Omit TIME on LIVE when GetCapabilities bounds weren't fetched so ECCC returns latest 6-min scan
      if (frame.key !== 'now' || capBounds.obs) {
        wmsParams.time = wmsTime;
      }
      const layer = window.L.tileLayer.wms(GEOMET_WMS, wmsParams).addTo(radarMap);
      layer.on('tileerror', () => {
        if (radarProvider !== 'geomet') return;
        geometTileErrors += 1;
        if (geometTileErrors >= 3) {
          activateRainViewerFallback();
        }
      });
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
    let userMovedRadar = false;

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

    function applyBasemap(satelliteMode) {
      isDarkBasemap = satelliteMode;
      if (stageEl) stageEl.classList.toggle('is-light-basemap', !satelliteMode);
      if (themeBtn) themeBtn.textContent = satelliteMode ? 'NRCan Map' : 'Satellite';
      if (!radarMap) return;
      if (baseLayer) radarMap.removeLayer(baseLayer);
      if (labelLayer) radarMap.removeLayer(labelLayer);

      // Commercial-safe open-government basemaps (NASA GIBS Public Domain + NRCan OGL-Canada v2.0)
      const primaryUrl = satelliteMode
        ? 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'
        : 'https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_CBCT_GEOM_3857/MapServer/tile/{z}/{y}/{x}';
      const primaryAttr = satelliteMode
        ? 'Imagery: <a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener noreferrer">NASA GIBS</a> (Public Domain) &middot; Labels: <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer">NRCan (OGL-Canada v2.0)</a>'
        : 'Map &copy; <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer">Natural Resources Canada (OGL-Canada v2.0)</a>';

      let switchedToFallback = false;
      const primaryLayer = window.L.tileLayer(primaryUrl, {
        attribution: primaryAttr,
        maxNativeZoom: satelliteMode ? 8 : 12,
        maxZoom: 12,
        opacity: 1,
        zIndex: 1,
      }).addTo(radarMap);
      baseLayer = primaryLayer;

      primaryLayer.on('tileerror', () => {
        if (switchedToFallback || !radarMap || baseLayer !== primaryLayer) return;
        switchedToFallback = true;
        radarMap.removeLayer(primaryLayer);
        if (labelLayer) {
          radarMap.removeLayer(labelLayer);
          labelLayer = null;
        }
        baseLayer = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
          maxZoom: 12,
          opacity: 1,
          zIndex: 1,
        }).addTo(radarMap);
      });

      // Draw NRCan OGL-Canada v2.0 transparent labels ABOVE the radar layer in Satellite mode
      if (satelliteMode) {
        labelLayer = window.L.layerGroup([
          window.L.tileLayer(
            'https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_TXT_3857/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 12, opacity: 0.92, zIndex: 12 }
          ),
        ]).addTo(radarMap);
      } else {
        labelLayer = null;
      }

      buildSkGeoOverlay(satelliteMode);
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

      radarMap.on('dragend zoomend moveend', (ev) => {
        if (!radarMap || mapEl.offsetWidth <= 40 || mapEl.offsetHeight <= 40) return;
        const c = radarMap.getCenter();
        currentViewCenter = [c.lat, c.lng];
        currentViewZoom = radarMap.getZoom();
        if (ev && (ev.type === 'dragend' || radarInitialSized)) {
          userMovedRadar = true;
        }
      });

      // Default to NASA GIBS Blue Marble Satellite (Public Domain) + NRCan OGL-Canada labels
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

      // Live cursor coordinates, closest SK town & approx. RM readout on Weather Radar
      if (typeof findNearestSkTownRm === 'function') {
        const radarHoverTip = window.L.tooltip({
          className: 'sk-map-tooltip',
          direction: 'top',
          offset: [0, -14],
          opacity: 1,
          sticky: true,
        });
        radarMap.on('mousemove', (ev) => {
          if (!ev || !ev.latlng) return;
          const { lat, lng } = ev.latlng;
          if (lat < 48.0 || lat > 60.5 || lng < -111.5 || lng > -100.5) {
            radarMap.closeTooltip(radarHoverTip);
            return;
          }
          const near = findNearestSkTownRm(lat, lng);
          const coordText = `${lat.toFixed(2)}°N, ${Math.abs(lng).toFixed(2)}°W`;
          const html = near
            ? `<strong>${escHtml(coordText)}</strong><br/>Near ${escHtml(near.town)} (~${near.distKm} km) &middot; Approx. RM ${escHtml(near.rmNum)} (${escHtml(near.rmName)})`
            : `<strong>${escHtml(coordText)}</strong>`;
          radarHoverTip.setLatLng(ev.latlng).setContent(html);
          if (!radarMap.hasLayer(radarHoverTip)) radarHoverTip.addTo(radarMap);
        });
        radarMap.on('mouseout', () => {
          radarMap.closeTooltip(radarHoverTip);
        });
      }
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
      updateRadarLegendForMode();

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

    function updateRadarLegendForMode() {
      const legendEl = document.getElementById('radar-hud-legend');
      const srcEl = document.getElementById('radar-leg-src');
      if (legendEl) {
        legendEl.classList.toggle('mode-snow', currentMode === 'eccc_snow');
        legendEl.classList.toggle('mode-rain', currentMode === 'eccc_rain');
      }
      if (srcEl) {
        if (radarProvider === 'rainviewer') {
          srcEl.textContent =
            currentMode === 'eccc_snow'
              ? 'RainViewer · Snow'
              : currentMode === 'eccc_rain'
                ? 'RainViewer · Rain'
                : 'RainViewer Live';
        } else {
          srcEl.textContent =
            currentMode === 'eccc_snow'
              ? 'ECCC 1 km Snow'
              : currentMode === 'eccc_rain'
                ? 'ECCC 1 km Rain'
                : 'ECCC GeoMet HD';
        }
      }
    }

    function setRadarMode(nextMode) {
      currentMode = nextMode || 'futurecast';
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.radarMode === currentMode)));
      updateRadarLegendForMode();
      // Dedicated Snow / Rain layers apply to LIVE / past / +30m extrapolation (not HRDPS +1h..+4h precip prob)
      const curFrame = frames[frameIdx];
      if ((currentMode === 'eccc_snow' || currentMode === 'eccc_rain') && curFrame && curFrame.source === 'hrdps') {
        const liveIdx = frames.findIndex((f) => f.offsetMin === 0);
        if (liveIdx >= 0) {
          showFrame(liveIdx);
          return;
        }
      }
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
        if (radarProvider === 'geomet') {
          setRadarStatusBadge('', false);
        }
        frames = buildTimeline();
        showFrame(frameIdx);
      }
      // Note: Do NOT switch to RainViewer solely because GetCapabilities XML failed (e.g. CORS).
      // Leaflet WMS <img> tiles load without CORS and fall back automatically via tileerror if ECCC is actually down.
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

    let radarInitialSized = false;
    function refreshRadarLayout() {
      if (!radarMap) return;
      const hadSize = radarInitialSized;
      radarMap.invalidateSize({ animate: false });
      if (!hadSize || !userMovedRadar) {
        radarMap.setView(currentViewCenter, currentViewZoom, { animate: false });
      }
      if (mapEl.offsetWidth > 40 && mapEl.offsetHeight > 40) {
        radarInitialSized = true;
      }
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        currentViewCenter = SK_CENTER;
        currentViewZoom = SK_ZOOM;
        userMovedRadar = false;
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

    // Center radar when user picks any of the 20 Saskatchewan ECCC town stations
    const centerRadarOnStation = (rawKey) => {
      if (!radarMap) return;
      const key = resolveWeatherStationKey(rawKey);
      const st = AW_SK_HUBS[key];
      const coords = st ? [st.lat, st.lon, 7] : HUB_COORDS[rawKey];
      if (coords) {
        currentViewCenter = [coords[0], coords[1]];
        currentViewZoom = coords[2];
        userMovedRadar = false;
        radarMap.setView(currentViewCenter, currentViewZoom);
      }
    };
    document.querySelectorAll('.aw-city-tab[data-aw-region]').forEach((tab) => {
      tab.addEventListener('click', () => centerRadarOnStation(tab.dataset.awRegion));
    });
    const radarStationSel = document.getElementById('weather-station-select');
    if (radarStationSel) {
      radarStationSel.addEventListener('change', () => centerRadarOnStation(radarStationSel.value));
    }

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

  function initGlobalUnitSwitcher() {
    const U = window.BalerUnits;
    const btns = document.querySelectorAll('[data-global-unit]');
    const popBtn = document.getElementById('scic-weights-btn');
    const pop = document.getElementById('scic-weights-popover');
    const popClose = document.getElementById('scic-weights-close');
    const popWrap = document.getElementById('scic-weights-table-wrap');

    const syncButtons = (unit) => {
      btns.forEach((b) => {
        const active = b.dataset.globalUnit === unit;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    };

    if (popWrap && U && Array.isArray(U.REFERENCE_TABLE)) {
      popWrap.innerHTML = `
        <table class="scic-pop-table">
          <thead><tr><th>Crop</th><th class="num">lb / bu</th><th class="num">bu / tonne</th><th class="num">kg / bu</th><th>Note</th></tr></thead>
          <tbody>
            ${U.REFERENCE_TABLE.map((s) => `
              <tr>
                <td><strong>${escHtml(s.label)}</strong></td>
                <td class="num">${s.lbPerBu}</td>
                <td class="num">${Number(s.buPerTonne).toFixed(2)}</td>
                <td class="num">${Number(s.kgPerBu).toFixed(2)}</td>
                <td>${escHtml(s.id === 'oats' ? 'Canadian Imperial (NOT US 32 lb)' : 'SCIC / CGC standard')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (popBtn && pop) {
      popBtn.addEventListener('click', () => {
        const willOpen = pop.classList.contains('hidden');
        pop.classList.toggle('hidden', !willOpen);
        popBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    }
    if (popClose && pop && popBtn) {
      popClose.addEventListener('click', () => {
        pop.classList.add('hidden');
        popBtn.setAttribute('aria-expanded', 'false');
        popBtn.focus();
      });
    }

    btns.forEach((b) => {
      b.addEventListener('click', () => {
        const target = b.dataset.globalUnit || 'bu';
        if (U) U.setUnit(target);
        else syncButtons(target);
      });
    });

    window.addEventListener('baler:unitchange', (ev) => {
      const nextU = (ev && ev.detail && ev.detail.unit) || (U ? U.getUnit() : 'bu');
      syncButtons(nextU);
      const ed = getActiveEdition();
      if (ed) {
        renderMacroWire(ed);
        renderZoneSummary(ed);
        renderWeeklyCalls(ed);
        renderMarketsBenchmarks(ed);
        renderCropsTable(ed);
        renderSlsWeightsTable(ed);
        syncMarketsCalculators(ed, getSelectedMarketCommodity(), false);
        renderInputBaselines(ed);
        updateProfitSim(ed);
      } else {
        updateCarryCalc();
        updateCattleMarketCalc();
        updateProfitSim();
      }
    });

    syncButtons(U ? U.getUnit() : 'bu');
  }

  function initMarketsReactivity() {
    // 1. Strictly page-local Markets dropdown listener (in-memory only, never leaks to other tabs)
    window.addEventListener('baler:markets-commodity-change', (ev) => {
      const nextId = (ev && ev.detail && ev.detail.commodity) || getSelectedMarketCommodity();
      const userChanged = Boolean(ev && ev.detail && ev.detail.userChanged);
      if (userChanged) marketsAdviceShowAll = false;
      const ed = getActiveEdition();
      if (!ed) return;
      renderMarketsBenchmarks(ed);
      syncMarketsCalculators(ed, nextId, userChanged || isLivestockMarketCommodity(nextId));
      renderCropsTable(ed);
    });

    // 2. Compare All Crops / Selected Product Only toggle on the final advice table
    const toggleBtn = document.getElementById('markets-advice-toggle-all');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        marketsAdviceShowAll = !marketsAdviceShowAll;
        const ed = getActiveEdition();
        if (ed) renderCropsTable(ed);
      });
    }

    // 3. Live inputs on the Markets Cattle Margin & SCIC LPI Floor Calculator
    ['cattle-mkt-head', 'cattle-mkt-weight', 'cattle-mkt-price', 'cattle-mkt-lpi', 'cattle-mkt-cost', 'cattle-mkt-prem'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', updateCattleMarketCalc);
        el.addEventListener('change', updateCattleMarketCalc);
      }
    });

    // 4. Jump straight from Markets Cattle Calculator into Economics Tab A -> Cattle Herd Studio
    const studioLink = document.getElementById('cattle-calc-open-studio');
    if (studioLink) {
      studioLink.addEventListener('click', () => {
        setTimeout(() => {
          if (typeof window.BalerOpenCattleStudio === 'function') {
            window.BalerOpenCattleStudio();
          }
        }, 60);
      });
    }
  }

  function initPortfolioSync() {
    const zoneLabel = { brown: 'Brown', dark_brown: 'Dark Brown', black: 'Black', grey: 'Grey Wooded', gray: 'Grey Wooded' };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const fmtCad = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('en-CA');

    const updateInputsPortfolioBar = (farm, portfolio, inv) => {
      const bar = document.getElementById('bai-inputs-portfolio-bar');
      if (!bar || !farm) return;
      const crops = (portfolio && Array.isArray(portfolio.crops)) ? portfolio.crops : [];
      const seededAc = crops.reduce((s, c) => s + Math.max(0, Number(c.acres) || 0), 0);
      const estFert = crops.reduce((s, c) => s + (Math.max(0, Number(c.acres) || 0) * Math.max(0, Number(c.fertilizerPerAc) || 0)), 0);
      const zoneName = zoneLabel[farm.soilZone] || 'Dark Brown';
      const binPill = inv && inv.totalBushels > 0
        ? `<span class="bai-context-pill">Bins: ${fmtCad(inv.totalBinValue)} (${inv.contractedPct}% Sold)</span>`
        : '';
      bar.innerHTML = `
        <div class="bai-context-bar-info">
          <strong>${esc(farm.farmName || 'Active Farm Portfolio')} &middot; ${Number(farm.cropYear || 2026)} Plan</strong>
          <span>${esc(farm.location || 'Saskatchewan')} &middot; ${esc(zoneName)} Soil Zone &middot; Sized to your ${Math.round(seededAc).toLocaleString()} seeded acres</span>
        </div>
        <div class="bai-context-bar-stats">
          <span class="bai-context-pill">Est. Fert Spend: ${fmtCad(estFert)}/yr</span>
          ${binPill}
          <button type="button" class="btn btn-sm" data-open-farm-wizard style="background:#7EE081;color:#0F2A1A;border:none;font-weight:800;">Edit Portfolio &rarr;</button>
        </div>
      `;
      bar.classList.remove('hidden');
    };

    const updateGrantMatchBadges = (farm) => {
      if (!farm) return;
      const hasCattle = Boolean(farm.livestockProfile && farm.livestockProfile.enabled);
      const hasCrops = Array.isArray(farm.crops) && farm.crops.length > 0;
      const zoneWord = (zoneLabel[farm.soilZone] || '').toLowerCase();
      document.querySelectorAll('#grants .grant-card, #grants [data-grant-card]').forEach((card) => {
        const old = card.querySelector('.bai-grant-match-badge');
        if (old) old.remove();
        const txt = String(card.textContent || '').toLowerCase();
        const isMatch = (hasCattle && /livestock|cattle|grazing|water|dugout|pasture|forage/.test(txt))
          || (hasCrops && /soil|fertilizer|4r|nitrous|cover crop|drainage|equipment|grain/.test(txt))
          || (zoneWord && txt.includes(zoneWord));
        if (!isMatch) return;
        const h = card.querySelector('h3, h4, .grant-title');
        if (!h) return;
        const badge = document.createElement('span');
        badge.className = 'bai-grant-match-badge';
        badge.textContent = 'Matches Your Farm';
        h.appendChild(badge);
      });
    };

    window.addEventListener('baler:portfolio-change', (ev) => {
      const detail = (ev && ev.detail) || {};
      const farm = detail.farm;
      if (!farm) return;

      // Sync sticky soil-zone & operation focus (strictly without modifying #markets page-local dropdown)
      const z = String(farm.soilZone || 'dark_brown').toLowerCase().replace('gray', 'grey');
      const targetReg = z === 'brown' ? 'sw' : (z === 'black' ? 'ne_east' : (z === 'grey' ? 'north' : 'central'));
      if (typeof profile === 'object' && profile) {
        if (typeof SK_REGIONS === 'object' && SK_REGIONS && SK_REGIONS[targetReg]) {
          profile.region = targetReg;
          profile.zone = SK_REGIONS[targetReg].zone;
        }
        const hasCattle = Boolean(farm.livestockProfile && farm.livestockProfile.enabled);
        const hasCrops = Array.isArray(farm.crops) && farm.crops.length > 0;
        const nextFocus = (hasCattle && hasCrops) ? 'mixed' : (hasCattle ? 'cattle' : 'grain');
        if (profile.focus !== nextFocus) {
          profile.focus = nextFocus;
        }
        try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* ignore */ }
      }

      updateInputsPortfolioBar(farm, detail.portfolio, detail.inventory);
      updateGrantMatchBadges(farm);
    });
  }

  function initQuickWinsApp() {
    // 1. GPS "Nearest Town" button for 20 SK ECCC weather stations
    const SK_STATION_COORDS = {
      assiniboia: [49.63, -105.99], estevan: [49.14, -102.99], humboldt: [52.20, -105.12],
      kindersley: [51.47, -109.16], lloydminster: [53.28, -110.00], maple_creek: [49.91, -109.48],
      meadow_lake: [54.13, -108.43], melfort: [52.86, -104.61], melville: [50.93, -102.81],
      moose_jaw: [50.39, -105.53], nipawin: [53.36, -104.01], north_battleford: [52.76, -108.29],
      outlook: [51.49, -107.05], prince_albert: [53.20, -105.75], regina: [50.45, -104.62],
      rosetown: [51.55, -107.99], saskatoon: [52.13, -106.67], swift_current: [50.29, -107.79],
      weyburn: [49.66, -103.85], yorkton: [51.21, -102.46],
    };
    const gpsBtn = document.getElementById('weather-gps-btn');
    if (gpsBtn && !gpsBtn.dataset.bound) {
      gpsBtn.dataset.bound = '1';
      gpsBtn.addEventListener('click', () => {
        const stEl = document.getElementById('weather-live-status');
        if (!navigator.geolocation) {
          if (stEl) stEl.textContent = 'GPS not supported on this device';
          return;
        }
        gpsBtn.disabled = true;
        gpsBtn.textContent = 'Locating…';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude: lat, longitude: lon } = pos.coords;
            const toRad = (d) => (d * Math.PI) / 180;
            let bestId = 'saskatoon';
            let bestKm = Infinity;
            for (const [id, [slat, slon]] of Object.entries(SK_STATION_COORDS)) {
              const dLat = toRad(slat - lat);
              const dLon = toRad(slon - lon);
              const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(slat)) * Math.sin(dLon / 2) ** 2;
              const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
              if (km < bestKm) { bestKm = km; bestId = id; }
            }
            const sel = document.getElementById('weather-station-select');
            if (sel) {
              sel.value = bestId;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (stEl) stEl.textContent = `GPS matched (${Math.round(bestKm)} km)`;
            gpsBtn.disabled = false;
            gpsBtn.innerHTML = '&#128205; Nearest';
          },
          () => {
            if (stEl) stEl.textContent = 'Location permission denied';
            gpsBtn.disabled = false;
            gpsBtn.innerHTML = '&#128205; Nearest';
          },
          { timeout: 8000, maximumAge: 300000 }
        );
      });
    }

    // 2. Elevator Netback & Freight Optimizer (#elevator-netback-calc)
    const renderElev = () => {
      const out = document.getElementById('elev-output');
      const E = window.BalerEconomics;
      if (!out || !E || typeof E.calculateElevatorNetback !== 'function') return;
      const g = (id, d) => { const v = parseFloat((document.getElementById(id) || {}).value); return Number.isFinite(v) ? v : d; };
      const t = (id, d) => String((document.getElementById(id) || {}).value || d).trim();
      const res = E.calculateElevatorNetback({
        bushels: g('elev-bu', 10000),
        freightPerBuPer100Km: g('elev-rate', 0.22),
        quotes: [
          { label: t('elev-a-name', 'Local Town'), bidPerBu: g('elev-a-bid', 16.19), distanceKm: g('elev-a-km', 20) },
          { label: t('elev-b-name', 'Regional Terminal'), bidPerBu: g('elev-b-bid', 16.54), distanceKm: g('elev-b-km', 95) },
        ],
      });
      const rows = res.ranked.map((r, i) => `
        <div class="calc-row">
          <span>${i === 0 ? '<strong>&#9733; ' : ''}${escHtml(r.label)} (${r.distanceKm} km · freight -$${r.freightPerBu.toFixed(2)}/bu)${i === 0 ? '</strong>' : ''}</span>
          <span class="mono" style="color:${i === 0 ? 'var(--success)' : 'inherit'};">$${r.netFarmGatePerBu.toFixed(2)}/bu</span>
        </div>`).join('');
      out.innerHTML = `${rows}
        <div class="calc-row calc-total">
          <span>Best Farm-Gate Netback Advantage</span>
          <span class="mono" style="color:var(--success);">+$${res.spreadVsWorstPerBu.toFixed(2)}/bu (+$${Math.round(res.totalHaulGainVsWorst).toLocaleString('en-CA')} / ${Math.round(res.bushels).toLocaleString('en-CA')} bu)</span>
        </div>`;
    };
    ['elev-bu', 'elev-rate', 'elev-a-name', 'elev-a-bid', 'elev-a-km', 'elev-b-name', 'elev-b-bid', 'elev-b-km'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', renderElev);
    });
    renderElev();

    // 3. Grade, Dockage & Bin-Drying Netback (#grade-drying-calc)
    const renderDry = () => {
      const out = document.getElementById('dry-output');
      const E = window.BalerEconomics;
      if (!out || !E || typeof E.calculateGradeDryingNetback !== 'function') return;
      const g = (id, d) => { const v = parseFloat((document.getElementById(id) || {}).value); return Number.isFinite(v) ? v : d; };
      const res = E.calculateGradeDryingNetback({
        baseBidPerBu: g('dry-bid', 16.36),
        gradeDiscountPerBu: g('dry-grade-disc', 0),
        dockagePct: g('dry-dockage', 1.5),
        wetMoisturePct: g('dry-wet', 13.0),
        targetMoisturePct: g('dry-target', 10.0),
        dryingCostPerBuPerPt: g('dry-cost', 0.08),
        toughDiscountPerBu: g('dry-tough-disc', 0.85),
        bushels: g('dry-bu', 5000),
      });
      const advPos = res.netAdvantagePerBu >= 0;
      const badge = res.betterOption === 'already_dry'
        ? '<span class="badge badge-neutral">ALREADY AT TARGET MOISTURE</span>'
        : (advPos ? '<span class="badge badge-success">DRY ON-FARM (Beats Selling Tough)</span>' : '<span class="badge badge-warning">SELL TOUGH (Avoids Excess Shrink/Fuel)</span>');
      out.innerHTML = `
        <div class="calc-row"><span>CGC Moisture Shrink (${res.pointsOver.toFixed(1)} pts over)</span><span class="mono">${res.shrinkPct.toFixed(2)}% (${Math.round(res.dryBushels).toLocaleString('en-CA')} dry bu)</span></div>
        <div class="calc-row"><span>Dry On-Farm Net (incl. -$${res.dryingCostPerBu.toFixed(2)}/bu fuel)</span><span class="mono">$${res.dryNetPerBu.toFixed(2)}/bu</span></div>
        <div class="calc-row"><span>Sell Tough Net (-$${res.toughDiscountPerBu.toFixed(2)}/bu discount)</span><span class="mono">$${res.toughNetPerBu.toFixed(2)}/bu</span></div>
        <div class="calc-row calc-total"><span>Net Advantage</span><span class="mono" style="color:${advPos ? 'var(--success)' : 'var(--warning)'};">${advPos ? '+' : '-'}$${Math.abs(res.netAdvantagePerBu).toFixed(2)}/bu (${advPos ? '+' : '-'}$${Math.abs(Math.round(res.totalAdvantage)).toLocaleString('en-CA')})</span></div>
        <div>${badge}</div>`;
    };
    ['dry-bid', 'dry-grade-disc', 'dry-dockage', 'dry-wet', 'dry-target', 'dry-cost', 'dry-tough-disc', 'dry-bu'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', renderDry);
    });
    renderDry();

    // 4. Share / Text button & Set Price Alert button on #markets-advice-panel
    const mktShareBtn = document.getElementById('markets-advice-share-btn');
    if (mktShareBtn && !mktShareBtn.dataset.bound) {
      mktShareBtn.dataset.bound = '1';
      mktShareBtn.addEventListener('click', () => {
        const title = (document.getElementById('markets-advice-title') || {}).textContent || 'Saskatchewan Market Snapshot';
        const bid = (document.querySelector('#crops-tbody .active-unit-bench') || {}).textContent || '';
        const text = `${title.trim()}${bid ? `\n${bid.trim()}` : ''}\nvia Baler Twine (balertwine.ca)`;
        if (window.balerShareSummary) window.balerShareSummary({ title: title.trim(), text, hash: '#markets' });
      });
    }

    // Med #30: Break-Even -> Target Price Alert Bridge
    const formatAlertUnitPlaceholder = (unitStr) => {
      const u = String(unitStr || 'CAD/bu').toLowerCase();
      if (u.includes('cwt')) return '$/cwt';
      if (u.includes('lb')) return '$/lb';
      if (u.includes('/t') || u === 't') return '$/t';
      return '$/bu';
    };

    const convertAlertPriceToDisplayUnit = (num, rawUnit, commodityName, isCattle) => {
      if (!Number.isFinite(num) || num <= 0) return { price: NaN, unit: isCattle ? 'CAD/cwt' : 'CAD/bu' };
      const uRaw = String(rawUnit || '').toLowerCase();
      const fromUnit = uRaw.includes('cwt') ? 'cwt' : uRaw.includes('lb') ? 'lb' : (/\/t\b|\bt\b|tonne/.test(uRaw) ? 't' : 'bu');
      const targetUnit = isCattle ? 'cwt' : 'bu';
      const targetLabel = isCattle ? 'CAD/cwt' : 'CAD/bu';
      if (fromUnit === targetUnit) return { price: num, unit: targetLabel };
      if (isCattle) {
        if (fromUnit === 'lb' && targetUnit === 'cwt') return { price: num * 100, unit: targetLabel };
        return { price: num, unit: `CAD/${fromUnit}` };
      }
      const U = window.BalerUnits;
      if (U && typeof U.convertPrice === 'function') {
        const cropKey = typeof U.resolveCropKey === 'function' ? U.resolveCropKey(commodityName || 'canola') : 'canola';
        const converted = U.convertPrice(num, fromUnit, targetUnit, cropKey);
        if (Number.isFinite(converted) && converted > 0) return { price: converted, unit: targetLabel };
      }
      return { price: num, unit: `CAD/${fromUnit}` };
    };

    window.balerPrefillPriceAlert = function balerPrefillPriceAlert({ commodity, targetPrice, unit, sourceNote } = {}) {
      if (window.location.hash !== '#markets') {
        window.location.hash = '#markets';
      }
      const applyPrefill = () => {
        const form = document.getElementById('mkt-sms-alert-form');
        const lbl = document.getElementById('mkt-alert-crop-lbl');
        const targetInput = document.getElementById('mkt-alert-target');
        const emailInput = document.getElementById('mkt-alert-email');
        const statusEl = document.getElementById('mkt-alert-status');
        const commText = commodity ? String(commodity).trim() : '';
        const isCattle = /feeder|fed\s+steer|cattle|calf|calves|cow|heifer/i.test(commText);
        const norm = convertAlertPriceToDisplayUnit(parseFloat(targetPrice), unit || (isCattle ? 'CAD/cwt' : 'CAD/bu'), commText, isCattle);
        if (lbl && commText) lbl.textContent = commText;
        if (targetInput) {
          targetInput.dataset.unit = norm.unit;
          targetInput.placeholder = formatAlertUnitPlaceholder(norm.unit);
          if (Number.isFinite(norm.price) && norm.price > 0) {
            targetInput.value = norm.price.toFixed(2);
          }
        }
        if (statusEl) {
          statusEl.textContent = sourceNote
            ? String(sourceNote).trim()
            : (commText ? `Prefilled alert for ${commText} (${norm.unit}).` : '');
        }
        if (form && typeof form.scrollIntoView === 'function') {
          form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (targetInput && !targetInput.value) {
          try { targetInput.focus({ preventScroll: true }); } catch { /* ignore */ }
        } else if (emailInput && !emailInput.value) {
          try { emailInput.focus({ preventScroll: true }); } catch { /* ignore */ }
        }
      };
      setTimeout(applyPrefill, 80);
    };

    if (mktShareBtn && mktShareBtn.parentNode && !document.getElementById('markets-advice-alert-btn')) {
      const alertBridgeBtn = document.createElement('button');
      alertBridgeBtn.type = 'button';
      alertBridgeBtn.id = 'markets-advice-alert-btn';
      alertBridgeBtn.className = 'btn btn-sm';
      alertBridgeBtn.textContent = 'Set Price Alert';
      alertBridgeBtn.title = 'Jump to price target alert form prefilled for this commodity';
      alertBridgeBtn.addEventListener('click', () => {
        const rawTitle = ((document.getElementById('markets-advice-title') || {}).textContent || 'Canola').split(/\u2014|\|/)[0].trim();
        const selId = getSelectedMarketCommodity();
        const isCattle = isLivestockMarketCommodity(selId);
        const rawBid = (document.querySelector('#crops-tbody .active-unit-bench') || {}).textContent || '';
        const unitMatch = rawBid.match(/\/(cwt|bu|lb|t)\b/i);
        const detectedUnit = unitMatch ? `CAD/${unitMatch[1].toLowerCase()}` : (isCattle ? 'CAD/cwt' : 'CAD/bu');
        const midMatch = rawBid.match(/mid\s*\$?([\d.]+)/i) || rawBid.match(/\$([\d.]+)/);
        const rawPrice = midMatch ? parseFloat(midMatch[1]) : undefined;
        const norm = convertAlertPriceToDisplayUnit(rawPrice, detectedUnit, rawTitle || 'Canola', isCattle);
        const targetPrice = Number.isFinite(norm.price) && norm.price > 0 ? norm.price : undefined;
        window.balerPrefillPriceAlert({
          commodity: rawTitle || 'Canola',
          targetPrice,
          unit: norm.unit,
          sourceNote: targetPrice
            ? `Prefilled from ${rawTitle} benchmark ($${targetPrice.toFixed(2)} ${norm.unit}). Adjust target and save.`
            : `Prefilled for ${rawTitle}. Enter your target price and save.`,
        });
      });
      mktShareBtn.parentNode.insertBefore(alertBridgeBtn, mktShareBtn.nextSibling);
    }

    // 5. Inline SK Carrier SMS/Email Target Price Alert (#mkt-sms-alert-form)
    const alertForm = document.getElementById('mkt-sms-alert-form');
    if (alertForm && !alertForm.dataset.bound) {
      alertForm.dataset.bound = '1';
      window.addEventListener('baler:markets-commodity-change', (ev) => {
        const lbl = document.getElementById('mkt-alert-crop-lbl');
        const targetInput = document.getElementById('mkt-alert-target');
        const d = (ev && ev.detail) || {};
        const commKey = d.commodity || d.label || '';
        const meta = d.commodity && typeof getMarketProductMeta === 'function' ? getMarketProductMeta(d.commodity) : null;
        const displayLabel = d.label || (meta && meta.shortName) || commKey;
        if (lbl && displayLabel) lbl.textContent = displayLabel;
        if (targetInput && commKey) {
          const isCattle = isLivestockMarketCommodity(d.commodity || '');
          const nextUnit = isCattle ? 'CAD/cwt' : 'CAD/bu';
          targetInput.dataset.unit = nextUnit;
          targetInput.placeholder = formatAlertUnitPlaceholder(nextUnit);
        }
      });
      alertForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const statusEl = document.getElementById('mkt-alert-status');
        const consentEl = document.getElementById('mkt-alert-consent');
        if (!consentEl || !consentEl.checked) {
          if (statusEl) statusEl.textContent = 'Please check the alert consent box first.';
          return;
        }
        const crop = ((document.getElementById('mkt-alert-crop-lbl') || {}).textContent || 'Canola').trim();
        const targetInput = document.getElementById('mkt-alert-target');
        const targetPrice = parseFloat((targetInput || {}).value);
        const alertUnit = (targetInput && targetInput.dataset.unit) || 'CAD/bu';
        const email = String((document.getElementById('mkt-alert-email') || {}).value || '').trim().toLowerCase();
        const phone = String((document.getElementById('mkt-alert-phone') || {}).value || '').trim();
        const smsCarrier = String((document.getElementById('mkt-alert-carrier') || {}).value || 'none');
        let referredBy = '';
        try {
          referredBy = localStorage.getItem('bt_referred_by') || '';
        } catch { /* ignore */ }
        if (!Number.isFinite(targetPrice) || targetPrice <= 0 || !email) {
          if (statusEl) statusEl.textContent = 'Enter a valid target price and email.';
          return;
        }
        if (statusEl) statusEl.textContent = 'Saving alert\u2026';
        try {
          const reqHeaders = { 'Content-Type': 'application/json' };
          const payload = {
            email,
            updateOnly: true,
            priceAlertsOptIn: true,
            consentTextVersion: 'casl-v2-2027-01',
            consentSource: 'markets_alert_widget',
            referredBy,
            priceAlert: { commodity: crop, targetPrice, unit: alertUnit },
          };
          // Preserve existing saved phone/carrier/SMS opt-in on email-only submissions
          if (phone) {
            payload.phone = phone;
            if (smsCarrier && smsCarrier !== 'none') {
              payload.smsCarrier = smsCarrier;
              payload.smsConsent = true;
            }
          }
          const resp = await fetch('/api/subscribe', {
            method: 'POST',
            credentials: 'same-origin',
            headers: reqHeaders,
            body: JSON.stringify(payload),
          });
          const data = await resp.json().catch(() => null);
          if (resp.ok && data && data.ok) {
            if (statusEl) statusEl.textContent = `Alert set: ${crop} @ $${targetPrice.toFixed(2)} ${alertUnit}!`;
          } else {
            if (statusEl) statusEl.textContent = (data && data.error) || 'Could not save alert \u2014 try again.';
          }
        } catch {
          if (statusEl) statusEl.textContent = 'Could not save alert \u2014 network error or offline. Please reconnect and try again.';
        }
      });
    }
  }

  // Collapsible OCR Gemini privacy notice (hidden by default; shown on (i) click or first upload trigger per session)
  window.showBalerOcrPrivacyNotice = function (forceOpen) {
    const notice = document.getElementById('bt-ocr-privacy-notice');
    const infoBtn = document.getElementById('bt-ocr-privacy-info-btn');
    if (!notice) return;
    const dismissKey = 'bt_ocr_privacy_dismissed_v1';
    if (forceOpen === true) {
      notice.classList.remove('hidden');
      if (infoBtn) infoBtn.setAttribute('aria-expanded', 'true');
      return;
    }
    if (forceOpen === false) {
      notice.classList.add('hidden');
      if (infoBtn) infoBtn.setAttribute('aria-expanded', 'false');
      return;
    }
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(dismissKey) === '1'; } catch { /* ignore */ }
    if (!dismissed) {
      notice.classList.remove('hidden');
      if (infoBtn) infoBtn.setAttribute('aria-expanded', 'true');
    }
  };

  function initOcrPrivacyNotice() {
    const infoBtn = document.getElementById('bt-ocr-privacy-info-btn');
    const dismissBtn = document.getElementById('bt-ocr-privacy-dismiss');
    const notice = document.getElementById('bt-ocr-privacy-notice');
    const dismissKey = 'bt_ocr_privacy_dismissed_v1';

    if (infoBtn && !infoBtn.dataset.bound) {
      infoBtn.dataset.bound = '1';
      infoBtn.addEventListener('click', () => {
        if (!notice) return;
        const willOpen = notice.classList.contains('hidden');
        window.showBalerOcrPrivacyNotice(willOpen);
      });
    }

    if (dismissBtn && !dismissBtn.dataset.bound) {
      dismissBtn.dataset.bound = '1';
      dismissBtn.addEventListener('click', () => {
        try { sessionStorage.setItem(dismissKey, '1'); } catch { /* ignore */ }
        window.showBalerOcrPrivacyNotice(false);
      });
    }

    const triggerBtns = document.querySelectorAll('#bt-ocr-scan-bar [data-ocr-doc], #bai-ai-attach-btn, #bai-ai-camera-btn');
    triggerBtns.forEach((btn) => {
      if (btn.dataset.privacyNoticeBound) return;
      btn.dataset.privacyNoticeBound = '1';
      btn.addEventListener('click', () => window.showBalerOcrPrivacyNotice());
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      init();
      initGlobalUnitSwitcher();
      initMarketsReactivity();
      initPortfolioSync();
      initSkLiveRadar();
      initQuickWinsApp();
      initOcrPrivacyNotice();
    }, { once: true });
  } else {
    init();
    initGlobalUnitSwitcher();
    initMarketsReactivity();
    initPortfolioSync();
    initSkLiveRadar();
    initQuickWinsApp();
    initOcrPrivacyNotice();
  }
})();

