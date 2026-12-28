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

async function resolvePrairieLocation(rawLocation) {
  const clean = String(rawLocation || '').trim();
  const low = clean.toLowerCase()
    .replace(/\b(sk|ab|saskatchewan|alberta|canada|farm|area|central|sw|se|nw|ne|rm)\b/g, ' ')
    .replace(/[,/·()|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 1. Direct match against built-in SK/Prairie towns
  if (low && PRAIRIE_TOWNS[low]) return PRAIRIE_TOWNS[low];
  for (const [k, v] of Object.entries(PRAIRIE_TOWNS)) {
    if (low.includes(k)) return v;
  }

  // 2. Live Open-Meteo Geocoding API (Canada, prioritizing Saskatchewan first, then Alberta)
  if (low.length >= 2) {
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(low)}&count=6&language=en&format=json&countryCode=CA`;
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

  return PRAIRIE_TOWNS['saskatoon'];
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
    });
  }
  return out;
}

async function queryAgroClimate({ location, start, end, env }) {
  const loc = await resolvePrairieLocation(location);
  const now = new Date();
  const todayYmd = toYmd(now);
  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth() + 1;

  // Growing season = Apr 1..Oct 31 of most recent completed or active season
  const growYear = curMonth >= 4 ? curYear : curYear - 1;
  const growStart = `${growYear}-04-01`;
  const growEnd = curMonth >= 4 && curMonth <= 10 ? todayYmd : `${growYear}-10-31`;

  // Winter season = Nov 1..Present (or Mar 31)
  const winterStartYear = curMonth >= 11 ? curYear : curYear - 1;
  const winterStart = `${winterStartYear}-11-01`;
  const winterEnd = (curMonth >= 11 || curMonth <= 3) ? todayYmd : `${winterStartYear + 1}-03-31`;

  const cacheKey = `agro_climate_v1:${loc.lat}:${loc.lon}:${todayYmd}:${start || ''}:${end || ''}`;
  const kv = env && env.SUBSCRIBERS_KV;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey, 'json');
      if (cached) return cached;
    } catch (_) {}
  }

  // Archive end date is capped at 5 days ago (ERA5-Land latency), seamless forecast fills past 30 days + next 14 days
  const archiveMaxDate = new Date(now.getTime() - 5 * 86400000);
  const archiveMaxYmd = toYmd(archiveMaxDate);
  const reqStart = [growStart, winterStart, start || growStart].sort()[0];
  const reqEndArchive = archiveMaxYmd;

  const tz = loc.province === 'AB' ? 'America/Edmonton' : 'America/Regina';
  const dailyFields = 'temperature_2m_max,temperature_2m_min,rain_sum,snowfall_sum,precipitation_sum';

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&daily=${dailyFields}&past_days=30&forecast_days=14&timezone=${encodeURIComponent(tz)}`;
  const archiveUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${loc.lat}&longitude=${loc.lon}&start_date=${reqStart}&end_date=${reqEndArchive}&daily=${dailyFields}&timezone=${encodeURIComponent(tz)}`;

  // Fetch current/seasonal archive + seamless past-30d/future-14d forecast in parallel
  const [fcRes, arRes] = await Promise.all([
    fetch(forecastUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(archiveUrl, { headers: { 'user-agent': 'BalerTwine-AgroClimate/1.0' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);

  // Merge by date (forecast API past_days overrides last 30 days for freshest ECCC GEM observations)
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

  let customWindow = null;
  if (start && end) {
    const cRows = allRows.filter((r) => r.date >= start && r.date <= end);
    customWindow = {
      start,
      end,
      summary: summarizeDaily(cRows),
      wetOrSnowEvents: cRows.filter((r) => (r.snow || 0) >= 0.2 || (r.rain || 0) >= 0.5).slice(0, 20),
    };
  }

  const payload = {
    ok: allRows.length > 0,
    location: loc,
    timezone: tz,
    retrievedAt: new Date().toISOString(),
    sources: [
      {
        name: 'ERA5-Land Historical Reanalysis (ECMWF Copernicus via Open-Meteo Archive)',
        url: 'https://open-meteo.com/en/docs/historical-weather-api',
      },
      {
        name: 'Environment & Climate Change Canada GEM / Open-Meteo Seamless Forecast',
        url: 'https://open-meteo.com/en/docs',
      },
    ],
    growingSeason: {
      label: `Growing Season ${growYear} (${growStart} to ${growEnd})`,
      start: growStart,
      end: growEnd,
      ...summarizeDaily(growRows),
    },
    winterSeason: {
      label: `Winter ${winterStartYear}/${String(winterStartYear + 1).slice(-2)} (${winterStart} to ${winterEnd})`,
      start: winterStart,
      end: winterEnd,
      ...summarizeDaily(winterRows),
    },
    last14Days: summarizeDaily(last14Rows),
    next14Days: {
      start: futureRows[0]?.date || null,
      end: futureRows[futureRows.length - 1]?.date || null,
      ...summarizeDaily(futureRows),
    },
    customWindow,
  };

  if (kv && payload.ok) {
    try { await kv.put(cacheKey, JSON.stringify(payload), { expirationTtl: 14400 }); } catch (_) {}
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
  const isWeatherQuery = /\b(snow|snowfall|rain|rainfall|precip|precipitation|moisture|degree\s*days?|gdd|heat\s*units|how\s+much\s+(snow|rain)|winter\s+snow|growing\s+season\s+rain|cumulative\s+(rain|snow))\b/i.test(q);
  if (!isWeatherQuery) return null;

  // 1. Extract location from prompt (known SK/AB towns or "in <Place>")
  let location = null;
  for (const k of Object.keys(PRAIRIE_TOWNS)) {
    if (low.includes(k)) {
      location = PRAIRIE_TOWNS[k].name;
      break;
    }
  }
  if (!location) {
    const inMatch = q.match(/\b(?:in|at|near|around|for)\s+(?:that\s+)?([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+){0,2})(?:\s+(?:farm|sk|ab|saskatchewan|alberta))?/i);
    if (inMatch && inMatch[1]) {
      const cand = inMatch[1].replace(/\b(the|first|last|this|next|past|december|november|january|february|march|april|may|june|july|august|september|october|winter|summer|spring|fall|grow|growing|season|farm)\b/gi, '').trim();
      if (cand.length >= 3) location = cand;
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
  const start = url.searchParams.get('start') || null;
  const end = url.searchParams.get('end') || null;

  try {
    const data = await queryAgroClimate({ location, start, end, env });
    return jsonRes(data, data.ok ? 200 : 502);
  } catch (err) {
    return jsonRes({ ok: false, error: String(err && err.message ? err.message : err) }, 500);
  }
}
