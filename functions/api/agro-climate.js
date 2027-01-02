import './_session.js';

/**
 * BALER TWINE — Live Prairie Agro-Climate API (/api/agro-climate)
 * Covers ALL of Saskatchewan & Alberta (built-in 65+ SK/AB agricultural towns + Open-Meteo CA Geocoding).
 * Official Meteorological Data Sources:
 *  - Historical Daily Archive: ERA5-Land / ERA5 Reanalysis via Open-Meteo Archive API (ECMWF Copernicus)
 *  - Recent 30 Days & 14-Day Future Trend: ECCC GEM / HRDPS Seamless Forecast via Open-Meteo Forecast API
 * Computes:
 *  - Growing Season (Apr 1 – Oct 31): Cumulative Rain (mm), Snow (cm), Total Precip (mm), GDD Base 5°C, GDD Base 0°C, Frost-Free Days
 *  - Winter Season (Nov 1 – Present/Mar 31): Cumulative Snow (cm), Rain (mm), SWE (mm), Coldest Temp (°C), Days <= -20°C
 *  - Custom Date-Range Query (e.g., Dec 1–14 snowfall, July rain, last 30 days)
 *  - 14-Day Forward Trend (forecast snow, rain, precip, GDD5)
 */

const PRAIRIE_TOWNS = {
  // Saskatchewan
  'lucky lake': { name: 'Lucky Lake, SK', lat: 50.996, lon: -107.129, province: 'SK' },
  'saskatoon': { name: 'Saskatoon, SK', lat: 52.133, lon: -106.67, province: 'SK' },
  'regina': { name: 'Regina, SK', lat: 50.445, lon: -104.619, province: 'SK' },
  'swift current': { name: 'Swift Current, SK', lat: 50.288, lon: -107.794, province: 'SK' },
  'rosetown': { name: 'Rosetown, SK', lat: 51.552, lon: -107.991, province: 'SK' },
  'outlook': { name: 'Outlook, SK', lat: 51.491, lon: -107.054, province: 'SK' },
  'kindersley': { name: 'Kindersley, SK', lat: 51.468, lon: -109.156, province: 'SK' },
  'yorkton': { name: 'Yorkton, SK', lat: 51.214, lon: -102.463, province: 'SK' },
  'melfort': { name: 'Melfort, SK', lat: 52.856, lon: -104.61, province: 'SK' },
  'prince albert': { name: 'Prince Albert, SK', lat: 53.203, lon: -105.753, province: 'SK' },
  'moose jaw': { name: 'Moose Jaw, SK', lat: 50.393, lon: -105.552, province: 'SK' },
  'weyburn': { name: 'Weyburn, SK', lat: 49.661, lon: -103.852, province: 'SK' },
  'estevan': { name: 'Estevan, SK', lat: 49.139, lon: -102.986, province: 'SK' },
  'north battleford': { name: 'North Battleford, SK', lat: 52.757, lon: -108.286, province: 'SK' },
  'lloydminster': { name: 'Lloydminster, SK/AB', lat: 53.278, lon: -110.005, province: 'SK' },
  'humboldt': { name: 'Humboldt, SK', lat: 52.202, lon: -105.123, province: 'SK' },
  'tisdale': { name: 'Tisdale, SK', lat: 52.85, lon: -104.05, province: 'SK' },
  'nipawin': { name: 'Nipawin, SK', lat: 53.367, lon: -104.017, province: 'SK' },
  'shaunavon': { name: 'Shaunavon, SK', lat: 49.651, lon: -108.412, province: 'SK' },
  'maple creek': { name: 'Maple Creek, SK', lat: 49.91, lon: -109.483, province: 'SK' },
  'assiniboia': { name: 'Assiniboia, SK', lat: 49.633, lon: -105.983, province: 'SK' },
  'davidson': { name: 'Davidson, SK', lat: 51.264, lon: -105.984, province: 'SK' },
  'watrous': { name: 'Watrous, SK', lat: 51.678, lon: -105.468, province: 'SK' },
  'melville': { name: 'Melville, SK', lat: 50.93, lon: -102.808, province: 'SK' },
  'moosomin': { name: 'Moosomin, SK', lat: 50.143, lon: -101.671, province: 'SK' },
  'carlyle': { name: 'Carlyle, SK', lat: 49.636, lon: -102.269, province: 'SK' },
  'meadow lake': { name: 'Meadow Lake, SK', lat: 54.129, lon: -108.435, province: 'SK' },
  'estonia': { name: 'Eston, SK', lat: 51.153, lon: -108.754, province: 'SK' },
  'eston': { name: 'Eston, SK', lat: 51.153, lon: -108.754, province: 'SK' },
  'elrose': { name: 'Elrose, SK', lat: 51.202, lon: -108.034, province: 'SK' },
  'beechie': { name: 'Beechy, SK', lat: 50.896, lon: -107.376, province: 'SK' },
  'beechy': { name: 'Beechy, SK', lat: 50.896, lon: -107.376, province: 'SK' },
  'dinsmore': { name: 'Dinsmore, SK', lat: 51.333, lon: -107.433, province: 'SK' },
  'birsay': { name: 'Birsay, SK', lat: 51.076, lon: -107.01, province: 'SK' },
  'indian head': { name: 'Indian Head, SK', lat: 50.532, lon: -103.666, province: 'SK' },
  'wynyard': { name: 'Wynyard, SK', lat: 51.767, lon: -104.183, province: 'SK' },
  // Alberta
  'lethbridge': { name: 'Lethbridge, AB', lat: 49.694, lon: -112.833, province: 'AB' },
  'medicine hat': { name: 'Medicine Hat, AB', lat: 50.041, lon: -110.677, province: 'AB' },
  'red deer': { name: 'Red Deer, AB', lat: 52.268, lon: -113.811, province: 'AB' },
  'calgary': { name: 'Calgary, AB', lat: 51.045, lon: -114.072, province: 'AB' },
  'edmonton': { name: 'Edmonton, AB', lat: 53.546, lon: -113.494, province: 'AB' },
  'grande prairie': { name: 'Grande Prairie, AB', lat: 55.17, lon: -118.795, province: 'AB' },
  'camrose': { name: 'Camrose, AB', lat: 53.013, lon: -112.828, province: 'AB' },
  'drumheller': { name: 'Drumheller, AB', lat: 51.464, lon: -112.711, province: 'AB' },
  'brooks': { name: 'Brooks, AB', lat: 50.564, lon: -111.899, province: 'AB' },
  'taber': { name: 'Taber, AB', lat: 49.784, lon: -112.151, province: 'AB' },
  'olds': { name: 'Olds, AB', lat: 51.792, lon: -114.107, province: 'AB' },
  'wetaskiwin': { name: 'Wetaskiwin, AB', lat: 52.969, lon: -113.377, province: 'AB' },
  'peace river': { name: 'Peace River, AB', lat: 56.234, lon: -117.289, province: 'AB' },
  'high river': { name: 'High River, AB', lat: 50.581, lon: -113.874, province: 'AB' },
  'hanna': { name: 'Hanna, AB', lat: 51.643, lon: -111.925, province: 'AB' },
  'stettler': { name: 'Stettler, AB', lat: 52.323, lon: -112.719, province: 'AB' },
  'vegreville': { name: 'Vegreville, AB', lat: 53.497, lon: -112.052, province: 'AB' },
  'vermilion': { name: 'Vermilion, AB', lat: 53.354, lon: -110.853, province: 'AB' },
  'wainwright': { name: 'Wainwright, AB', lat: 52.839, lon: -110.857, province: 'AB' },
  'strathmore': { name: 'Strathmore, AB', lat: 51.038, lon: -113.4, province: 'AB' },
  'vulcan': { name: 'Vulcan, AB', lat: 50.404, lon: -113.262, province: 'AB' },
  'foremost': { name: 'Foremost, AB', lat: 49.479, lon: -111.444, province: 'AB' },
  'lacombe': { name: 'Lacombe, AB', lat: 52.468, lon: -113.737, province: 'AB' },
  'ponoka': { name: 'Ponoka, AB', lat: 52.683, lon: -113.575, province: 'AB' },
  'westlock': { name: 'Westlock, AB', lat: 54.154, lon: -113.854, province: 'AB' },
  'barrhead': { name: 'Barrhead, AB', lat: 54.124, lon: -114.402, province: 'AB' },
  'athabasca': { name: 'Athabasca, AB', lat: 54.72, lon: -113.285, province: 'AB' },
  'st. paul': { name: 'St. Paul, AB', lat: 53.992, lon: -111.298, province: 'AB' },
  'bonnyville': { name: 'Bonnyville, AB', lat: 54.267, lon: -110.742, province: 'AB' },
  'pincher creek': { name: 'Pincher Creek, AB', lat: 49.486, lon: -113.949, province: 'AB' },
  'cardston': { name: 'Cardston, AB', lat: 49.202, lon: -113.302, province: 'AB' },
  'fort macleod': { name: 'Fort Macleod, AB', lat: 49.725, lon: -113.402, province: 'AB' },
  'three hills': { name: 'Three Hills, AB', lat: 51.707, lon: -113.265, province: 'AB' },
  'oyen': { name: 'Oyen, AB', lat: 51.352, lon: -110.476, province: 'AB' },
  'provost': { name: 'Provost, AB', lat: 52.352, lon: -110.264, province: 'AB' },
  'fairview': { name: 'Fairview, AB', lat: 56.069, lon: -118.389, province: 'AB' },
  'falher': { name: 'Falher, AB', lat: 55.736, lon: -117.202, province: 'AB' },
  'high level': { name: 'High Level, AB', lat: 58.517, lon: -117.136, province: 'AB' },
};

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=900',
    },
  });
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toYmd(d) {
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function daysInMonth(year, month1) {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

const NRCAN_POPULATED_CODES = new Set(['CITY', 'TOWN', 'VILG', 'HAM', 'MUN2', 'UNP', 'RV', 'IR', 'LGD', 'DIST']);

async function resolvePrairieLocation(rawLocation) {
  const clean = String(rawLocation || '').trim();
  if (!clean) return PRAIRIE_TOWNS['saskatoon'];

  // 0. Direct lat,lon support (e.g. "50.996, -107.129")
  const coordMatch = clean.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (lat >= 48 && lat <= 61 && lon >= -120 && lon <= -100) {
      return { name: `${lat.toFixed(3)}°N, ${Math.abs(lon).toFixed(3)}°W (SK)`, lat: Number(lat.toFixed(4)), lon: Number(lon.toFixed(4)), province: 'SK' };
    }
  }

  // Detect explicit RM pattern ("RM of Canaan", "RM 225", "R.M. #225")
  const rmNumMatch = clean.match(/\b(?:r\.?m\.?|rural\s+municipality)\s*(?:of\s+)?(?:#|no\.?\s*)?(\d{1,3})\b/i);
  const rmNameMatch = clean.match(/\b(?:r\.?m\.?|rural\s+municipality)\s+of\s+([a-zA-Z.' -]{2,40})/i);

  // Clean query without stripping directional town words like "Central" (Central Butte) or "North" (North Battleford)
  let low = clean.toLowerCase()
    .replace(/\s*[—–-]\s*(sw|se|nw|ne|central|east|west|north|south|brown|dark brown|black).*$/i, '')
    .replace(/\b(sk|ab|saskatchewan|sask\.?|alberta|canada|farm|area)\b/g, ' ')
    .replace(/[,/·()|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 1. Direct or word-boundary match against built-in SK/Prairie towns
  if (low && PRAIRIE_TOWNS[low]) return PRAIRIE_TOWNS[low];
  if (low) {
    for (const [k, v] of Object.entries(PRAIRIE_TOWNS)) {
      const re = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(low)) return v;
    }
  }

  // 2. Official Natural Resources Canada (NRCan) Geographical Names API — Province 47 = Saskatchewan
  // Covers 100% of Saskatchewan cities, towns, villages, hamlets, and Rural Municipalities (RMs).
  const nrcanQuery = rmNumMatch
    ? `No. ${rmNumMatch[1]}`
    : (rmNameMatch ? rmNameMatch[1].trim() : low);

  if (nrcanQuery && nrcanQuery.length >= 2) {
    try {
      const nrcanUrl = `https://geogratis.gc.ca/services/geoname/en/geonames.json?q=${encodeURIComponent(nrcanQuery)}&province=47&num=12`;
      const res = await fetch(nrcanUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } });
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data.items) ? data.items : [];
        if (items.length) {
          const qLow = nrcanQuery.toLowerCase();
          // Prefer exact populated place / municipality match, then any populated place / RM, then first SK hit
          const exactPop = items.find((it) => NRCAN_POPULATED_CODES.has(it.concise?.code) && String(it.name || '').toLowerCase() === qLow);
          const rmHit = (rmNumMatch || rmNameMatch)
            ? items.find((it) => it.concise?.code === 'MUN2' || /no\.\s*\d+/i.test(it.name || ''))
            : null;
          const anyPop = items.find((it) => NRCAN_POPULATED_CODES.has(it.concise?.code));
          const best = rmHit || exactPop || anyPop || items[0];
          if (best && typeof best.latitude === 'number' && typeof best.longitude === 'number') {
            return {
              name: `${best.name}, SK`,
              lat: Number(best.latitude.toFixed(4)),
              lon: Number(best.longitude.toFixed(4)),
              province: 'SK',
            };
          }
        }
      }
    } catch (_) {}
  }

  // 3. Live Open-Meteo Geocoding API (Canada, prioritizing Saskatchewan first, then Alberta)
  if (low.length >= 2) {
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(low)}&count=10&language=en&format=json&countryCode=CA`;
      const res = await fetch(geoUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } });
      if (res.ok) {
        const data = await res.json();
        const hits = Array.isArray(data.results) ? data.results : [];
        const preferred = hits.find((h) => /saskatchewan/i.test(h.admin1 || ''))
          || hits.find((h) => /alberta/i.test(h.admin1 || ''))
          || hits[0];
        if (preferred && typeof preferred.latitude === 'number') {
          const prov = /alberta/i.test(preferred.admin1 || '') ? 'AB'
            : /saskatchewan/i.test(preferred.admin1 || '') ? 'SK'
              : (preferred.admin1 || 'CA');
          return {
            name: `${preferred.name}, ${prov}`,
            lat: Number(preferred.latitude.toFixed(4)),
            lon: Number(preferred.longitude.toFixed(4)),
            province: prov,
          };
        }
      }
    } catch (_) {}
  }

  return { ...PRAIRIE_TOWNS['saskatoon'], fallback: true };
}

function summarizeDaily(rows) {
  let rainMm = 0;
  let snowCm = 0;
  let precipMm = 0;
  let gdd5 = 0;
  let gdd0 = 0;
  let snowDays = 0;
  let rainDays = 0;
  let frostFreeDays = 0;
  let coldMinus20Days = 0;
  let minTemp = null;
  let maxTemp = null;
  let tempSumMax = 0;
  let tempSumMin = 0;
  let tempDays = 0;

  for (const r of rows) {
    const rain = Number(r.rain || 0);
    const snow = Number(r.snow || 0);
    const precip = Number(r.precip || 0);
    rainMm += rain;
    snowCm += snow;
    precipMm += precip;
    if (snow >= 0.2) snowDays += 1;
    if (rain >= 0.2) rainDays += 1;
    if (r.tmax != null && r.tmin != null) {
      const tmean = (r.tmax + r.tmin) / 2;
      gdd5 += Math.max(0, tmean - 5);
      gdd0 += Math.max(0, tmean);
      if (r.tmin > 0) frostFreeDays += 1;
      if (r.tmin <= -20) coldMinus20Days += 1;
      if (minTemp === null || r.tmin < minTemp) minTemp = r.tmin;
      if (maxTemp === null || r.tmax > maxTemp) maxTemp = r.tmax;
      tempSumMax += r.tmax;
      tempSumMin += r.tmin;
      tempDays += 1;
    }
  }

  return {
    days: rows.length,
    rainMm: Number(rainMm.toFixed(1)),
    snowCm: Number(snowCm.toFixed(1)),
    precipMm: Number(precipMm.toFixed(1)),
    gdd5: Math.round(gdd5),
    gdd0: Math.round(gdd0),
    snowDays,
    rainDays,
    frostFreeDays,
    coldMinus20Days,
    minTempC: minTemp !== null ? Number(minTemp.toFixed(1)) : null,
    maxTempC: maxTemp !== null ? Number(maxTemp.toFixed(1)) : null,
    avgMaxC: tempDays ? Number((tempSumMax / tempDays).toFixed(1)) : null,
    avgMinC: tempDays ? Number((tempSumMin / tempDays).toFixed(1)) : null,
  };
}

function zipDailyPayload(daily) {
  if (!daily || !Array.isArray(daily.time)) return [];
  const out = [];
  for (let i = 0; i < daily.time.length; i += 1) {
    out.push({
      date: daily.time[i],
      tmax: daily.temperature_2m_max?.[i] ?? null,
      tmin: daily.temperature_2m_min?.[i] ?? null,
      rain: daily.rain_sum?.[i] ?? 0,
      snow: daily.snowfall_sum?.[i] ?? 0,
      precip: daily.precipitation_sum?.[i] ?? 0,
      windMaxKmh: daily.wind_speed_10m_max?.[i] ?? null,
      gustMaxKmh: daily.wind_gusts_10m_max?.[i] ?? null,
      rhMeanPct: daily.relative_humidity_2m_mean?.[i] ?? null,
    });
  }
  return out;
}

function computeDeltaT(tempC, rhPct) {
  if (tempC == null || rhPct == null) return null;
  const T = Number(tempC);
  const RH = Math.max(5, Math.min(100, Number(rhPct)));
  if (!Number.isFinite(T) || !Number.isFinite(RH)) return null;
  const Tw =
    T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) +
    Math.atan(T + RH) -
    Math.atan(RH - 1.676331) +
    0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
    4.686035;
  return Number((T - Tw).toFixed(1));
}

function computeWindChillC(tempC, windKmh) {
  if (tempC == null || !Number.isFinite(Number(tempC))) return null;
  const T = Number(tempC);
  const V = Number(windKmh || 0);
  if (T > 10 || V < 4.8) return Number(T.toFixed(1));
  return Number((13.12 + 0.6215 * T - 11.37 * Math.pow(V, 0.16) + 0.3965 * T * Math.pow(V, 0.16)).toFixed(1));
}

function buildSprayWindow7d(futureRows) {
  const rows = Array.isArray(futureRows) ? futureRows.slice(0, 7) : [];
  return rows.map((r) => {
    const tmax = r.tmax != null ? Number(r.tmax) : null;
    const tmin = r.tmin != null ? Number(r.tmin) : null;
    const windMaxKmh = r.windMaxKmh != null ? Number(r.windMaxKmh) : null;
    const gustMaxKmh = r.gustMaxKmh != null ? Number(r.gustMaxKmh) : null;
    const rhMeanPct = r.rhMeanPct != null ? Math.round(Number(r.rhMeanPct)) : null;
    const precipMm = Number(Number(r.precip || 0).toFixed(1));
    const snowCm = Number(Number(r.snow || 0).toFixed(1));
    const deltaT = tmax != null && rhMeanPct != null ? computeDeltaT(tmax, rhMeanPct) : null;
    const windChillMinC = tmin != null ? computeWindChillC(tmin, windMaxKmh || 0) : null;

    let status = 'good';
    let reason = 'Good Spray Window';
    if (tmax != null && tmax <= 2) {
      status = 'hold';
      reason = 'Too Cold / Dormant';
    } else if (precipMm >= 2.0) {
      status = 'hold';
      reason = 'Rain / Washoff Risk';
    } else if ((windMaxKmh != null && windMaxKmh >= 20) || (gustMaxKmh != null && gustMaxKmh >= 30)) {
      status = 'hold';
      reason = 'High Wind Drift Risk';
    } else if (deltaT != null && (deltaT < 2 || deltaT > 10)) {
      status = 'caution';
      reason = deltaT < 2 ? 'Low Delta-T (Inversion Risk)' : 'High Delta-T (Evap Risk)';
    } else if ((windMaxKmh != null && windMaxKmh >= 15) || (tmin != null && tmin <= 0)) {
      status = 'caution';
      reason = (tmin != null && tmin <= 0) ? 'Overnight Frost Risk' : 'Moderate Wind (15–19 km/h)';
    }

    let winterStatus = 'good';
    let winterReason = 'Good Hauling & Yard Ops';
    if ((tmin != null && tmin <= -25) || (windChillMinC != null && windChillMinC <= -35)) {
      winterStatus = 'hold';
      winterReason = 'Extreme Cold / Hydraulics';
    } else if (snowCm >= 5 || (snowCm >= 1 && ((gustMaxKmh != null && gustMaxKmh >= 40) || (windMaxKmh != null && windMaxKmh >= 25)))) {
      winterStatus = 'hold';
      winterReason = 'Blowing Snow / Poor Roads';
    } else if ((gustMaxKmh != null && gustMaxKmh >= 40) || (windMaxKmh != null && windMaxKmh >= 25)) {
      winterStatus = 'caution';
      winterReason = 'Gusty Hauling / Drifting';
    } else if ((tmin != null && tmin <= -18) || (windChillMinC != null && windChillMinC <= -26)) {
      winterStatus = 'caution';
      winterReason = 'Cold Snap / Extra Bedding';
    } else if (snowCm >= 1 || precipMm >= 1) {
      winterStatus = 'caution';
      winterReason = 'Light Snow / Slick Yards';
    }

    let binAeration = 'Good to Cool / Aerate';
    if (snowCm >= 1 || precipMm >= 1 || (rhMeanPct != null && rhMeanPct >= 88)) {
      binAeration = 'Hold Fans (High RH/Snow)';
    } else if (tmax != null && tmax <= -15) {
      binAeration = 'Very Cold — Check Core';
    }

    let livestockStress = 'Normal Winter Feed';
    if (windChillMinC != null && windChillMinC <= -32) {
      livestockStress = 'Severe Windchill (+Feed)';
    } else if (windChillMinC != null && windChillMinC <= -22) {
      livestockStress = 'Cold Stress (+Bedding)';
    }

    return {
      date: r.date,
      tmax: tmax != null ? Number(tmax.toFixed(1)) : null,
      tmin: tmin != null ? Number(tmin.toFixed(1)) : null,
      windMaxKmh: windMaxKmh != null ? Number(windMaxKmh.toFixed(1)) : null,
      gustMaxKmh: gustMaxKmh != null ? Number(gustMaxKmh.toFixed(1)) : null,
      rhMeanPct,
      precipMm,
      snowCm,
      windChillMinC,
      deltaT,
      status,
      reason,
      winterStatus,
      winterReason,
      binAeration,
      livestockStress,
    };
  });
}

function buildGrowingSeasonSeries(growRows) {
  const rows = Array.isArray(growRows) ? growRows : [];
  if (!rows.length) return [];
  const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let cumGdd5 = 0;
  let cumRainMm = 0;
  const out = [];
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    if (r.tmax != null && r.tmin != null) {
      cumGdd5 += Math.max(0, (Number(r.tmax) + Number(r.tmin)) / 2 - 5);
    }
    cumRainMm += Number(r.rain || 0);
    const mo = Number(String(r.date || '').slice(5, 7));
    const dy = Number(String(r.date || '').slice(8, 10));
    const isMilestone = mo >= 5 && mo <= 9 && (dy === 1 || dy === 15);
    const isLast = i === rows.length - 1;
    if (isMilestone || isLast) {
      const label = `${monthNames[mo] || ''} ${dy}`.trim();
      const prev = out[out.length - 1];
      if (!prev || prev.date !== r.date) {
        out.push({
          date: r.date,
          label,
          cumGdd5: Math.round(cumGdd5),
          cumRainMm: Number(cumRainMm.toFixed(1)),
        });
      }
    }
  }
  return out;
}

function classifyVs10YrNormal(actual, normal) {
  if (normal == null || normal <= 0) {
    return { status: 'Average', pctOfNormal: 100, normal10Yr: normal };
  }
  const pct = Math.round((Number(actual || 0) / normal) * 100);
  const status = pct >= 110 ? 'High' : (pct < 90 ? 'Low' : 'Average');
  return { status, pctOfNormal: pct, normal10Yr: Number(normal.toFixed(1)) };
}

const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidYmd(str) {
  if (!str || !YMD_RE.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

async function compute10YrNormals(loc, tz, growYear, winterStartYear, winterEndMmDd, growEndMmDd, env) {
  const kv = env && env.SUBSCRIBERS_KV;
  const safeGrowEndMmDd = /^\d{2}-\d{2}$/.test(String(growEndMmDd || '')) ? String(growEndMmDd) : '10-31';
  const normKey = `agro_10yr_norm_v2:${loc.lat}:${loc.lon}:${growYear}:${safeGrowEndMmDd}:${winterEndMmDd}`;
  if (kv) {
    try {
      const cached = await kv.get(normKey, 'json');
      if (cached) return cached;
    } catch (_) {}
  }

  const startYr = growYear - 10;
  const endYr = growYear - 1;
  const normEndDate = Number(winterEndMmDd.slice(0, 2)) <= 3 ? `${endYr + 1}-03-31` : `${endYr}-12-31`;
  const normUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${loc.lat}&longitude=${loc.lon}&start_date=${startYr}-04-01&end_date=${normEndDate}&daily=temperature_2m_max,temperature_2m_min,rain_sum,snowfall_sum&timezone=${encodeURIComponent(tz)}`;
  const raw = await fetch(normUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  const rows = zipDailyPayload(raw && raw.daily);
  if (!rows.length) return null;

  const growRainByYr = {};
  const growGdd5ByYr = {};
  const winterSnowByYr = {};

  const gEndMonth = Number(safeGrowEndMmDd.slice(0, 2));
  const gEndDay = Number(safeGrowEndMmDd.slice(3, 5));
  const wEndMonth = Number(winterEndMmDd.slice(0, 2));
  const wEndDay = Number(winterEndMmDd.slice(3, 5));

  for (const r of rows) {
    const yr = Number(r.date.slice(0, 4));
    const mo = Number(r.date.slice(5, 7));
    const dy = Number(r.date.slice(8, 10));
    const rain = Number(r.rain || 0);
    const snow = Number(r.snow || 0);

    // Growing season matching Apr 1 .. growEndMmDd (exact same month/day cutoff for partial seasons!)
    const withinGrowCutoff = mo >= 4 && (mo < gEndMonth || (mo === gEndMonth && dy <= gEndDay)) && mo <= 10;
    if (withinGrowCutoff && yr >= startYr && yr <= endYr) {
      growRainByYr[yr] = (growRainByYr[yr] || 0) + rain;
      if (r.tmax != null && r.tmin != null) {
        const g5 = Math.max(0, (r.tmax + r.tmin) / 2 - 5);
        growGdd5ByYr[yr] = (growGdd5ByYr[yr] || 0) + g5;
      }
    }

    // Winter window matching Nov 1 .. winterEndMmDd (same calendar cutoff!)
    if (mo >= 11) {
      // Nov or Dec of winter season starting in `yr`
      const withinCutoff = wEndMonth < 11 || (mo < wEndMonth || (mo === wEndMonth && dy <= wEndDay));
      if (withinCutoff && yr >= startYr && yr <= endYr) {
        winterSnowByYr[yr] = (winterSnowByYr[yr] || 0) + snow;
      }
    } else if (mo <= 3 && wEndMonth <= 3) {
      // Jan–Mar belonging to winter season starting in `yr - 1`
      const withinCutoff = mo < wEndMonth || (mo === wEndMonth && dy <= wEndDay);
      const wSeasonYr = yr - 1;
      if (withinCutoff && wSeasonYr >= startYr && wSeasonYr <= endYr) {
        winterSnowByYr[wSeasonYr] = (winterSnowByYr[wSeasonYr] || 0) + snow;
      }
    }
  }

  const avgOf = (obj) => {
    const vals = Object.values(obj);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  const normals = {
    window: `${startYr}–${endYr} (10-Yr ERA5-Land Avg, Apr 1–${safeGrowEndMmDd})`,
    growRain10YrMm: avgOf(growRainByYr),
    growGdd5_10Yr: avgOf(growGdd5ByYr),
    winterSnow10YrCm: avgOf(winterSnowByYr),
    yearsSampled: Object.keys(growRainByYr).length,
  };

  if (kv && normals.yearsSampled >= 5) {
    try { await kv.put(normKey, JSON.stringify(normals), { expirationTtl: 604800 }); } catch (_) {}
  }
  return normals;
}

async function persistCustomerAgroClimate(env, customerEmail, farmId, payload) {
  const kv = env && env.SUBSCRIBERS_KV;
  const email = String(customerEmail || '').trim().toLowerCase();
  if (!kv || !email || !email.includes('@') || !payload || !payload.ok) return false;
  const key = `customer_agro_climate:${email}`;
  try {
    const existing = (await kv.get(key, 'json')) || { email, farms: {}, history: [] };
    const fid = String(farmId || payload.location.name || 'default').trim();
    const record = {
      farmId: fid,
      location: payload.location.name,
      lat: payload.location.lat,
      lon: payload.location.lon,
      growingSeason: {
        label: payload.growingSeason.label,
        rainMm: payload.growingSeason.rainMm,
        rain10YrAvgMm: payload.growingSeason.rainVs10Yr?.normal10Yr ?? null,
        rainStatus: payload.growingSeason.rainVs10Yr?.status || 'Average',
        rainPctOfNormal: payload.growingSeason.rainVs10Yr?.pctOfNormal ?? 100,
        gdd5: payload.growingSeason.gdd5,
        gdd5_10YrAvg: payload.growingSeason.gddVs10Yr?.normal10Yr ?? null,
        gddStatus: payload.growingSeason.gddVs10Yr?.status || 'Average',
        gddPctOfNormal: payload.growingSeason.gddVs10Yr?.pctOfNormal ?? 100,
      },
      winterSeason: {
        label: payload.winterSeason.label,
        snowCm: payload.winterSeason.snowCm,
        snow10YrAvgCm: payload.winterSeason.snowVs10Yr?.normal10Yr ?? null,
        snowStatus: payload.winterSeason.snowVs10Yr?.status || 'Average',
        snowPctOfNormal: payload.winterSeason.snowVs10Yr?.pctOfNormal ?? 100,
      },
      next14Days: {
        snowCm: payload.next14Days.snowCm,
        rainMm: payload.next14Days.rainMm,
      },
      recordedAt: payload.retrievedAt,
    };
    existing.farms = existing.farms || {};
    existing.farms[fid] = record;
    existing.updatedAt = payload.retrievedAt;
    const hist = Array.isArray(existing.history) ? existing.history : [];
    const todayPrefix = payload.retrievedAt.slice(0, 10);
    const filtered = hist.filter((h) => !(h.farmId === fid && String(h.recordedAt || '').startsWith(todayPrefix)));
    filtered.unshift(record);
    existing.history = filtered.slice(0, 60);
    await kv.put(key, JSON.stringify(existing));
    return true;
  } catch (_) {
    return false;
  }
}

async function queryAgroClimate({ location, start, end, env, customerEmail, farmId }) {
  const loc = await resolvePrairieLocation(location);
  const now = new Date();
  const todayYmd = toYmd(now);
  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth() + 1;
  const safeStart = start && isValidYmd(String(start)) ? String(start) : null;
  const safeEnd = end && isValidYmd(String(end)) ? String(end) : null;

  // Growing season = Apr 1..Oct 31 of most recent completed or active season
  const growYear = curMonth >= 4 ? curYear : curYear - 1;
  const growStart = `${growYear}-04-01`;
  const growEnd = curMonth >= 4 && curMonth <= 10 ? todayYmd : `${growYear}-10-31`;
  const growEndMmDd = growEnd.slice(5, 10);

  // Winter season = Nov 1..Present (or Mar 31)
  const winterStartYear = curMonth >= 11 ? curYear : curYear - 1;
  const winterStart = `${winterStartYear}-11-01`;
  const winterEnd = (curMonth >= 11 || curMonth <= 3) ? todayYmd : `${winterStartYear + 1}-03-31`;
  const winterEndMmDd = winterEnd.slice(5, 10);

  const cacheKey = `agro_climate_v5:${loc.lat}:${loc.lon}:${todayYmd}:${safeStart || ''}:${safeEnd || ''}`;
  const kv = env && env.SUBSCRIBERS_KV;
  let payload = null;
  if (kv) {
    try {
      payload = await kv.get(cacheKey, 'json');
    } catch (_) {}
  }

  if (!payload) {
    const archiveMaxDate = new Date(now.getTime() - 5 * 86400000);
    const archiveMaxYmd = toYmd(archiveMaxDate);
    const reqStart = [growStart, winterStart, safeStart || growStart].sort()[0];
    const reqEndArchive = archiveMaxYmd;

    const tz = loc.province === 'AB' ? 'America/Edmonton' : 'America/Regina';
    const archiveDailyFields = 'temperature_2m_max,temperature_2m_min,rain_sum,snowfall_sum,precipitation_sum';
    const forecastDailyFields = 'temperature_2m_max,temperature_2m_min,rain_sum,snowfall_sum,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,relative_humidity_2m_mean';

    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&daily=${forecastDailyFields}&past_days=30&forecast_days=14&timezone=${encodeURIComponent(tz)}`;
    const archiveUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${loc.lat}&longitude=${loc.lon}&start_date=${encodeURIComponent(reqStart)}&end_date=${encodeURIComponent(reqEndArchive)}&daily=${archiveDailyFields}&timezone=${encodeURIComponent(tz)}`;

    // Fetch current/seasonal archive + seamless past-30d/future-14d forecast + 10-yr historical normal in parallel
    const [fcRes, arRes, normals10Yr] = await Promise.all([
      fetch(forecastUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(archiveUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      compute10YrNormals(loc, tz, growYear, winterStartYear, winterEndMmDd, growEndMmDd, env).catch(() => null),
    ]);

    const byDate = new Map();
    for (const row of zipDailyPayload(arRes && arRes.daily)) {
      byDate.set(row.date, { ...row, source: 'ERA5-Land Archive' });
    }
    for (const row of zipDailyPayload(fcRes && fcRes.daily)) {
      byDate.set(row.date, { ...row, source: row.date > todayYmd ? 'ECCC GEM 14-Day Forecast' : 'ECCC GEM Observed' });
    }

    const allRows = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    const growRows = allRows.filter((r) => r.date >= growStart && r.date <= growEnd);
    const winterRows = allRows.filter((r) => r.date >= winterStart && r.date <= winterEnd);
    const futureRows = allRows.filter((r) => r.date > todayYmd).slice(0, 14);
    const last14Rows = allRows.filter((r) => r.date <= todayYmd).slice(-14);

    const growSummary = summarizeDaily(growRows);
    const winterSummary = summarizeDaily(winterRows);
    const sprayWindow7d = buildSprayWindow7d(futureRows);
    const mostlyDormant = sprayWindow7d.length > 0 && (sprayWindow7d.filter((d) => d.tmax != null && d.tmax <= 4).length / sprayWindow7d.length) >= 0.7;
    const isCoreWinter = curMonth === 12 || curMonth === 1 || curMonth === 2;
    const seasonMode = (isCoreWinter || ((curMonth === 11 || curMonth === 3) && mostlyDormant)) ? 'winter' : 'growing';
    const growingSeasonSeries = buildGrowingSeasonSeries(growRows);

    const rainVs10Yr = classifyVs10YrNormal(growSummary.rainMm, normals10Yr ? normals10Yr.growRain10YrMm : null);
    const gddVs10Yr = classifyVs10YrNormal(growSummary.gdd5, normals10Yr ? normals10Yr.growGdd5_10Yr : null);
    const snowVs10Yr = classifyVs10YrNormal(winterSummary.snowCm, normals10Yr ? normals10Yr.winterSnow10YrCm : null);

    let customWindow = null;
    if (safeStart && safeEnd) {
      const cRows = allRows.filter((r) => r.date >= safeStart && r.date <= safeEnd);
      customWindow = {
        start: safeStart,
        end: safeEnd,
        summary: summarizeDaily(cRows),
        wetOrSnowEvents: cRows.filter((r) => (r.snow || 0) >= 0.2 || (r.rain || 0) >= 0.5).slice(0, 20),
      };
    }

    payload = {
      ok: allRows.length > 0,
      location: loc,
      timezone: tz,
      retrievedAt: new Date().toISOString(),
      normalsWindow: normals10Yr ? normals10Yr.window : '10-Yr ERA5-Land Historical Avg',
      attribution: 'Weather & ERA5-Land reanalysis via Open-Meteo (CC BY 4.0) & Environment and Climate Change Canada (OGL-Canada v2.0)',
      licenseUrls: {
        openMeteo: 'https://creativecommons.org/licenses/by/4.0/',
        eccc: 'https://open.canada.ca/en/open-government-licence-canada',
      },
      sources: [
        {
          name: 'ERA5-Land Historical Reanalysis (ECMWF Copernicus via Open-Meteo Archive, CC BY 4.0)',
          url: 'https://open-meteo.com/en/docs/historical-weather-api',
        },
        {
          name: 'Environment & Climate Change Canada GEM / Open-Meteo Seamless Forecast (CC BY 4.0)',
          url: 'https://open-meteo.com/en/docs',
        },
        {
          name: 'ECCC MSC GeoMet Weather Alerts API (OGL-Canada v2.0)',
          url: 'https://api.weather.gc.ca/',
        },
      ],
      growingSeason: {
        label: `Growing Season ${growYear} (${growStart} to ${growEnd})`,
        start: growStart,
        end: growEnd,
        ...growSummary,
        rainVs10Yr,
        gddVs10Yr,
      },
      winterSeason: {
        label: `Winter ${winterStartYear}/${String(winterStartYear + 1).slice(-2)} (${winterStart} to ${winterEnd})`,
        start: winterStart,
        end: winterEnd,
        ...winterSummary,
        snowVs10Yr,
      },
      last14Days: summarizeDaily(last14Rows),
      next14Days: {
        start: futureRows[0]?.date || null,
        end: futureRows[futureRows.length - 1]?.date || null,
        ...summarizeDaily(futureRows),
      },
      seasonMode,
      sprayWindow7d,
      growingSeasonSeries,
      customWindow,
      ecccAlerts: await (async () => {
        if (env && String(env.OFFLINE_MODE || '').toLowerCase() === 'true') return [];
        try {
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 2000) : null;
          const bbox = `${(loc.lon - 0.6).toFixed(2)},${(loc.lat - 0.4).toFixed(2)},${(loc.lon + 0.6).toFixed(2)},${(loc.lat + 0.4).toFixed(2)}`;
          const aRes = await fetch(`https://api.weather.gc.ca/collections/weather-alerts/items?f=json&bbox=${bbox}&limit=5`, {
            signal: ctrl ? ctrl.signal : undefined,
            headers: { 'User-Agent': 'BalerTwine-AgroClimate/1.0' },
          });
          if (timer) clearTimeout(timer);
          if (!aRes.ok) return [];
          const aJson = await aRes.json();
          return Array.isArray(aJson && aJson.features)
            ? aJson.features.slice(0, 5).map((ft) => ({
                headline: String((ft.properties && (ft.properties.alert_name_en || ft.properties.headline)) || 'Weather Alert').slice(0, 120),
                severity: String((ft.properties && ft.properties.severity) || 'moderate').toLowerCase(),
                effective: String((ft.properties && ft.properties.effective) || ''),
                expires: String((ft.properties && ft.properties.expires) || ''),
                source: 'ECCC MSC GeoMet (OGL-Canada v2.0)',
              }))
            : [];
        } catch (_) {
          return [];
        }
      })(),
    };

    if (kv && payload.ok) {
      try { await kv.put(cacheKey, JSON.stringify(payload), { expirationTtl: 14400 }); } catch (_) {}
    }
  }

  // Persist per-customer agro-climate telemetry in Cloudflare KV database
  if (customerEmail && payload && payload.ok) {
    payload.savedForCustomer = await persistCustomerAgroClimate(env, customerEmail, farmId, payload);
  }
  return payload;
}

/**
 * Parse natural-language historical/future weather questions from farmers (SK & AB)
 * e.g. "How much snow did I get in the first two weeks of December in Lucky Lake?"
 */
function parseAgroClimateQuestion(message, fallbackLocation) {
  const q = String(message || '').trim();
  const low = q.toLowerCase();
  const isWeatherQuery = /\b(snow|snowfall|snowpack|rain|rainfall|precip|precipitation|moisture|degree\s*days?|gdd|heat|temperature|temp|frost|drought|how\s+much\s+(snow|rain)|winter\s+snow|growing\s+season|cumulative\s+(rain|snow)|10[- ]?yr|10[- ]?year\s+average)\b/i.test(q);
  if (!isWeatherQuery) return null;

  // 1. Extract location from prompt (RM pattern, known SK/AB towns with word boundaries, or ALL "in/at/near/around/for <Place>" clauses)
  let location = null;
  const rmMatch = q.match(/\b((?:r\.?m\.?|rural\s+municipality)\s+(?:of\s+[a-zA-Z.'-]+(?:\s+[a-zA-Z.'-]+)?|(?:#|no\.?\s*)?\d{1,3}))\b/i);
  if (rmMatch && rmMatch[1]) {
    location = rmMatch[1].trim();
  }
  if (!location) {
    // Check longer town names first with word boundaries
    const sortedTowns = Object.keys(PRAIRIE_TOWNS).sort((a, b) => b.length - a.length);
    for (const k of sortedTowns) {
      const re = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(low)) {
        location = PRAIRIE_TOWNS[k].name;
        break;
      }
    }
  }
  if (!location) {
    const STOP_WORDS = /\b(the|a|an|my|our|your|this|that|first|second|third|last|next|past|previous|two|three|four|one|week|weeks|day|days|month|months|year|years|half|january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec|winter|summer|spring|fall|autumn|grow|growing|season|farm|area|snow|snowfall|rain|rainfall|precip|precipitation|heat|units|gdd|degree|weather|climate|average|normal|10|yr|sk|ab|saskatchewan|alberta|canada)\b/gi;
    const prepRe = /\b(?:in|at|near|around|for)\s+(?:that\s+|the\s+)?([a-zA-Z][a-zA-Z.'-]*(?:\s+[a-zA-Z][a-zA-Z.'-]*){0,3})/gi;
    const candidates = [];
    let m;
    while ((m = prepRe.exec(q)) !== null) {
      const cleaned = m[1]
        .replace(STOP_WORDS, ' ')
        .replace(/\b(?:did|do|does|was|were|is|are|get|got|have|had|with|from|to|of)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length >= 3) candidates.push(cleaned);
    }
    if (candidates.length) {
      location = candidates[candidates.length - 1];
    }
  }
  if (!location) location = fallbackLocation || 'Saskatoon, SK';

  // 2. Extract date window
  const now = new Date();
  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth() + 1;
  let start = null;
  let end = null;
  let windowLabel = null;

  const monthRegex = /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/i;
  const mMatch = low.match(monthRegex);
  if (mMatch) {
    const mNum = MONTH_MAP[mMatch[1].toLowerCase()];
    const explicitYear = low.match(/\b(202[0-9])\b/);
    let yr = explicitYear ? Number(explicitYear[1]) : curYear;
    if (!explicitYear && mNum > curMonth) yr = curYear - 1;
    const maxDay = daysInMonth(yr, mNum);

    if (/\bfirst\s+(?:two|2)\s+weeks?\b|\bfirst\s+14\s+days?\b|\bfirst\s+half\b/.test(low)) {
      start = `${yr}-${pad2(mNum)}-01`;
      end = `${yr}-${pad2(mNum)}-14`;
      windowLabel = `First 2 weeks of ${mMatch[1]} ${yr} (${start} to ${end})`;
    } else if (/\blast\s+(?:two|2)\s+weeks?\b|\bsecond\s+half\b/.test(low)) {
      start = `${yr}-${pad2(mNum)}-15`;
      end = `${yr}-${pad2(mNum)}-${pad2(maxDay)}`;
      windowLabel = `Second half of ${mMatch[1]} ${yr} (${start} to ${end})`;
    } else if (/\bfirst\s+week\b/.test(low)) {
      start = `${yr}-${pad2(mNum)}-01`;
      end = `${yr}-${pad2(mNum)}-07`;
      windowLabel = `First week of ${mMatch[1]} ${yr} (${start} to ${end})`;
    } else {
      start = `${yr}-${pad2(mNum)}-01`;
      end = `${yr}-${pad2(mNum)}-${pad2(maxDay)}`;
      windowLabel = `${mMatch[1]} ${yr} (${start} to ${end})`;
    }
  } else {
    const lastDays = low.match(/\b(?:last|past)\s+(\d{1,2})\s+days?\b/);
    if (lastDays) {
      const n = Math.min(30, Math.max(1, Number(lastDays[1])));
      const sDate = new Date(now.getTime() - n * 86400000);
      start = toYmd(sDate);
      end = toYmd(now);
      windowLabel = `Last ${n} days (${start} to ${end})`;
    }
  }

  return { location, start, end, windowLabel };
}

globalThis.BalerAgroClimate = {
  resolvePrairieLocation,
  queryAgroClimate,
  parseAgroClimateQuestion,
};

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }
  const url = new URL(request.url);
  const location = url.searchParams.get('location') || 'Saskatoon, SK';
  const rawStart = url.searchParams.get('start');
  const rawEnd = url.searchParams.get('end');
  if (rawStart && !isValidYmd(rawStart)) {
    return jsonRes({ ok: false, error: 'Invalid start date. Expected YYYY-MM-DD.' }, 400);
  }
  if (rawEnd && !isValidYmd(rawEnd)) {
    return jsonRes({ ok: false, error: 'Invalid end date. Expected YYYY-MM-DD.' }, 400);
  }
  const start = rawStart || null;
  const end = rawEnd || null;
  const farmId = (url.searchParams.get('farmId') || 'default').trim().slice(0, 80);

  let customerEmail = null;
  try {
    const sess = globalThis.BalerSession;
    if (sess && typeof sess.extractSessionToken === 'function') {
      const token = sess.extractSessionToken(request);
      if (token) {
        const verified = await sess.verifySessionToken(token, env);
        if (verified && verified.ok && verified.email) {
          customerEmail = String(verified.email).trim().toLowerCase();
        }
      }
    }
  } catch (_) {}
  // Only authenticated sessions may read or persist customer climate history in KV.

  if (url.searchParams.get('history') === '1') {
    if (!customerEmail) {
      return jsonRes({ ok: false, error: 'Signed-in session required for climate history.' }, 401);
    }
    try {
      const kv = env && env.SUBSCRIBERS_KV;
      const raw = kv ? await kv.get(`customer_agro_climate:${customerEmail}`) : null;
      let parsed = { email: customerEmail, updatedAt: null, farms: {}, history: [] };
      if (raw) {
        try {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsed = obj;
        } catch {
          parsed = { email: customerEmail, updatedAt: null, farms: {}, history: [] };
        }
      }
      return jsonRes({ ok: true, ...parsed }, 200);
    } catch (err) {
      return jsonRes({ ok: false, error: String(err && err.message ? err.message : err) }, 500);
    }
  }

  try {
    const data = await queryAgroClimate({ location, start, end, env, customerEmail, farmId });
    return jsonRes(data, data.ok ? 200 : 502);
  } catch (err) {
    return jsonRes({ ok: false, error: String(err && err.message ? err.message : err) }, 500);
  }
}
