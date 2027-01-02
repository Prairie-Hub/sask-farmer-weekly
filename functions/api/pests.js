// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// GET /api/pests — Search verified Saskatchewan insects, diseases, weeds & SaskSeed varieties.

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}

async function loadAssetJson(request, env, path) {
  const url = new URL(path, request.url);
  if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
    const res = await env.ASSETS.fetch(new Request(url.toString()));
    if (res.ok) return res.json();
  }
  const res = await fetch(url.toString());
  if (res.ok) return res.json();
  return null;
}

const ACTIVE_AGRO_THRESHOLDS = [
  {
    id: 'frost_flowering_canola',
    category: 'weather',
    title: 'Frost on Flowering Canola',
    threshold: '<= 0°C',
    metric: 'temp_c',
    comparator: '<=',
    value: 0,
    action: 'Monitor low-lying areas and avoid spraying stressed crops; assess pod/flower abortion 3–5 days post-frost with a licensed P.Ag.',
  },
  {
    id: 'spray_wind_speed',
    category: 'weather',
    title: 'Spray Drift Wind Ceiling',
    threshold: '> 20 km/h',
    metric: 'wind_kmh',
    comparator: '>',
    value: 20,
    action: 'Suspend boom spraying above label wind limits (typically 15–20 km/h) to prevent off-target drift; verify Health Canada PMRA label.',
  },
  {
    id: 'delta_t_evap',
    category: 'weather',
    title: 'Delta-T Spray Evaporation Risk',
    threshold: '> 10°C',
    metric: 'delta_t_c',
    comparator: '>',
    value: 10,
    action: 'High droplet evaporation risk — delay spraying or shift to coarser nozzles/cooler hours per product label.',
  },
  {
    id: 'flea_beetle_canola',
    category: 'insect',
    title: 'Flea Beetle (Canola Cotyledon)',
    threshold: '> 25% cotyledon defoliation',
    metric: 'defoliation_pct',
    comparator: '>',
    value: 25,
    action: 'Scout warm afternoons when seedlings are cotyledon to 4-leaf stage; verify control options on PMRA label and with a licensed P.Ag.',
  },
  {
    id: 'grasshopper_field',
    category: 'insect',
    title: 'Grasshopper Economic Threshold',
    threshold: '> 8–12 / m²',
    metric: 'per_m2',
    comparator: '>',
    value: 8,
    action: 'Target field margins and fence lines first where nymphs concentrate before migrating into crop.',
  },
  {
    id: 'bertha_armyworm_canola',
    category: 'insect',
    title: 'Bertha Armyworm (Canola)',
    threshold: '> 20 / m²',
    metric: 'per_m2',
    comparator: '>',
    value: 20,
    action: 'Check pod-stage canola under canopy and verify SK Ministry of Agriculture pheromone trap counts and economic threshold curve.',
  },
];

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  const category = String(url.searchParams.get('category') || 'all').trim().toLowerCase();
  const mode = String(url.searchParams.get('mode') || '').trim().toLowerCase();

  const [pestDb, inputDb] = await Promise.all([
    loadAssetJson(request, env, '/data/sk_crop_protection_pests.json'),
    loadAssetJson(request, env, '/data/sk_input_benchmarks.json'),
  ]);

  if (!pestDb) {
    return jsonResponse({ ok: false, error: 'Crop protection database unavailable.' }, 503);
  }

  const filterList = (list) => {
    if (!Array.isArray(list)) return [];
    if (!q) return list;
    return list.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  };

  const result = {
    ok: true,
    updatedAt: pestDb.updatedAt,
    pmraLabelSearchUrl: pestDb.pmraLabelSearchUrl,
    skGuideUrl: pestDb.skGuideUrl,
    ppmnUrl: pestDb.ppmnUrl,
    insects: category === 'all' || category === 'insects' ? filterList(pestDb.insects) : [],
    diseases: category === 'all' || category === 'diseases' ? filterList(pestDb.diseases) : [],
    weeds: category === 'all' || category === 'weeds' ? filterList(pestDb.weeds) : [],
    varieties: category === 'all' || category === 'varieties' ? filterList(inputDb?.varieties || []) : [],
    inputBenchmarks: category === 'all' || category === 'inputs' ? filterList(inputDb?.westernCanadaInputTrends || []) : [],
  };

  if (mode === 'alerts') {
    result.activeThresholds = ACTIVE_AGRO_THRESHOLDS;
  }

  return jsonResponse(result);
}
