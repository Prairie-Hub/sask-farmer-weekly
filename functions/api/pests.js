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

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  const category = String(url.searchParams.get('category') || 'all').trim().toLowerCase();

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

  return jsonResponse(result);
}
