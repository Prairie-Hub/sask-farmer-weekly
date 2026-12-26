// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST/DELETE /api/farms — User-isolated multi-farm profiles & saved economic calculation scenarios.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function cleanStr(val, max = 160) {
  return String(val == null ? '' : val).trim().slice(0, max);
}

async function resolveAuthorizedEmail(request, bodyEmail, env) {
  const targetEmail = cleanStr(bodyEmail || '', 160).toLowerCase();
  const sess = globalThis.BalerSession;
  if (sess && typeof sess.extractSessionToken === 'function') {
    const token = sess.extractSessionToken(request);
    if (token) {
      const verified = await sess.verifySessionToken(token, env);
      if (!verified.ok) {
        return { error: `Unauthorized: ${verified.error}`, status: 401 };
      }
      if (targetEmail && verified.email !== targetEmail) {
        return { error: 'Forbidden: cross-user farm profile access denied.', status: 403 };
      }
      return { email: verified.email, sessionVerified: true };
    }
    if (env && String(env.REQUIRE_SIGNED_SESSION || '').toLowerCase() === 'true') {
      return { error: 'Unauthorized: signed session required.', status: 401 };
    }
  }

  const headerEmail = cleanStr(request.headers.get('X-Baler-User') || '', 160).toLowerCase();
  if (headerEmail && targetEmail && headerEmail !== targetEmail) {
    return { error: 'Forbidden: cross-user farm profile access denied.', status: 403 };
  }
  const email = headerEmail || targetEmail;
  if (!email || !EMAIL_RE.test(email)) {
    return { error: 'Authentication required: valid user email missing.', status: 401 };
  }
  return { email, sessionVerified: false };
}

const VALID_FERT_PRODUCTS = new Set([
  'urea', 'map', 'dap', 'ams', 'potash', 'nh3', 'uan', 'esn', 'elemental_s', 'mesz', 'custom',
]);

const VALID_BLEND_MODES = new Set(['exact_lb', 'dropdown', 'old_school']);
const VALID_APP_METHODS = new Set(['side_band', 'fall_nh3', 'split_n', 'seed_placed', 'broadcast']);

function sanitizePlot(p, idx) {
  const validMoisture = new Set(['dry', 'adequate', 'wet']);
  const blendMode = VALID_BLEND_MODES.has(p.blendMode) ? p.blendMode : 'exact_lb';
  const blendItems = Array.isArray(p.blendItems)
    ? p.blendItems.slice(0, 8).map((item) => ({
        productCode: VALID_FERT_PRODUCTS.has(item.productCode) ? item.productCode : 'custom',
        productLabel: cleanStr(item.productLabel || item.productCode || 'Fertilizer', 60),
        pct: Math.min(100, Math.max(0, Number(item.pct) || 0)),
        rateLbAc: Math.max(0, Number(item.rateLbAc) || 0),
      }))
    : [];
  const npks = p.computedNpks && typeof p.computedNpks === 'object' ? p.computedNpks : {};
  return {
    id: cleanStr(p.id || `plot_${idx + 1}`, 48),
    plotName: cleanStr(p.plotName || `Plot ${idx + 1}`, 80),
    crop: cleanStr(p.crop || p.name || 'Canola', 60),
    acres: Math.max(0, Number(p.acres) || 0),
    expectedYield: Math.max(0, Number(p.expectedYield || p.yield) || 0),
    targetPrice: Math.max(0, Number(p.targetPrice) || 0),
    blendMode,
    totalBlendRateLbAc: Math.max(0, Number(p.totalBlendRateLbAc) || 0),
    blendItems,
    oldSchoolNpks: cleanStr(p.oldSchoolNpks || '', 40),
    oldSchoolNotes: cleanStr(p.oldSchoolNotes || '', 180),
    residualNLbAc: Math.max(0, Number(p.residualNLbAc != null ? p.residualNLbAc : 32) || 0),
    fieldMoisture: validMoisture.has(p.fieldMoisture) ? p.fieldMoisture : 'adequate',
    applicationMethod: VALID_APP_METHODS.has(p.applicationMethod) ? p.applicationMethod : 'side_band',
    estFertCostPerAc: Math.max(0, Number(p.estFertCostPerAc) || 0),
    computedNpks: {
      n: Math.max(0, Number(npks.n) || 0),
      p: Math.max(0, Number(npks.p) || 0),
      k: Math.max(0, Number(npks.k) || 0),
      s: Math.max(0, Number(npks.s) || 0),
    },
  };
}

function sanitizeFarm(input) {
  const validZones = new Set(['brown', 'dark_brown', 'black', 'gray']);
  const zone = validZones.has(input.soilZone) ? input.soilZone : 'dark_brown';
  const rawPlots = Array.isArray(input.plots) ? input.plots : [];
  const plots = rawPlots.slice(0, 24).map((p, idx) => sanitizePlot(p, idx));

  const crops = Array.isArray(input.crops) && input.crops.length
    ? input.crops.slice(0, 24).map((c) => ({
        crop: cleanStr(c.crop || c.name, 60),
        acres: Math.max(0, Number(c.acres) || 0),
        expectedYield: Math.max(0, Number(c.expectedYield || c.yield) || 0),
        targetPrice: Math.max(0, Number(c.targetPrice) || 0),
        rotationSlot: cleanStr(c.rotationSlot || '', 40),
      }))
    : plots.map((p) => ({
        crop: p.crop,
        acres: p.acres,
        expectedYield: p.expectedYield,
        targetPrice: p.targetPrice,
        rotationSlot: p.plotName,
      }));
  const st = input.soilTest && typeof input.soilTest === 'object' ? input.soilTest : {};
  const validMoisture = new Set(['dry', 'adequate', 'wet']);
  const validLevel = new Set(['low', 'medium', 'high']);
  const validNSource = new Set(['urea', 'nh3', 'uan', 'split_esn']);
  const perms = input.aiSharing && typeof input.aiSharing === 'object' ? input.aiSharing : {};
  return {
    id: cleanStr(input.id || `farm_${Date.now()}`, 64),
    farmName: cleanStr(input.farmName || 'My Saskatchewan Farm', 120),
    location: cleanStr(input.location || 'Central Saskatchewan', 120),
    soilZone: zone,
    totalAcres: Math.max(0, Number(input.totalAcres) || 0),
    ownedPct: Math.min(100, Math.max(0, Number(input.ownedPct != null ? input.ownedPct : 50) || 0)),
    isCustom: Boolean(input.isCustom),
    plots,
    crops,
    cropRotation: cleanStr(input.cropRotation || 'Canola -> CWRS Wheat -> Pulse/Barley', 180),
    soilTest: {
      residualNLbAc: Math.max(0, Number(st.residualNLbAc) || 0),
      phosphorusLevel: validLevel.has(st.phosphorusLevel) ? st.phosphorusLevel : 'medium',
      sulphurLevel: validLevel.has(st.sulphurLevel) ? st.sulphurLevel : 'medium',
      fieldMoisture: validMoisture.has(st.fieldMoisture) ? st.fieldMoisture : 'adequate',
      plannedNSource: validNSource.has(st.plannedNSource) ? st.plannedNSource : 'urea',
      plannedNRateLbAc: Math.max(0, Number(st.plannedNRateLbAc) || 0),
    },
    livestock: cleanStr(input.livestock || '', 200),
    machinery: cleanStr(input.machinery || '', 240),
    fertilizerProgram: cleanStr(input.fertilizerProgram || '', 240),
    landRentPerAcre: Math.max(0, Number(input.landRentPerAcre) || 0),
    otherExpensesPerAcre: Math.max(0, Number(input.otherExpensesPerAcre) || 0),
    aiSharing: {
      farmName: perms.farmName !== false,
      location: perms.location !== false,
      soilZone: perms.soilZone !== false,
      acres: perms.acres !== false,
      crops: perms.crops !== false,
      soilTest: perms.soilTest !== false,
      livestock: Boolean(perms.livestock),
      machinery: Boolean(perms.machinery),
      fertilizerProgram: perms.fertilizerProgram !== false,
      expenses: perms.expenses !== false,
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const auth = await resolveAuthorizedEmail(request, url.searchParams.get('email'), env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, farms: [], scenarios: [], storageMode: 'local_only' });
  }

  const [farmsRaw, scenRaw] = await Promise.all([
    env.SUBSCRIBERS_KV.get(`farms:${auth.email}`),
    env.SUBSCRIBERS_KV.get(`scenarios:${auth.email}`),
  ]);

  let farms = [];
  let scenarios = [];
  try { farms = farmsRaw ? JSON.parse(farmsRaw) : []; } catch { farms = []; }
  try { scenarios = scenRaw ? JSON.parse(scenRaw) : []; } catch { scenarios = []; }

  if (url.searchParams.get('export') === '1') {
    const convRaw = await env.SUBSCRIBERS_KV.get(`ai_convs:${auth.email}`);
    let conversations = [];
    try { conversations = convRaw ? JSON.parse(convRaw) : []; } catch { conversations = []; }
    return jsonResponse({
      ok: true,
      exportedAt: new Date().toISOString(),
      owner: auth.email,
      farms,
      scenarios,
      conversations,
    });
  }

  return jsonResponse({ ok: true, owner: auth.email, farms, scenarios });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const auth = await resolveAuthorizedEmail(request, body.email, env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, saved: true, storageMode: 'local_only' });
  }

  const action = cleanStr(body.action || 'save_farm', 40);

  if (action === 'delete_all_user_data') {
    await Promise.all([
      env.SUBSCRIBERS_KV.put(`farms:${auth.email}`, '[]'),
      env.SUBSCRIBERS_KV.put(`scenarios:${auth.email}`, '[]'),
      env.SUBSCRIBERS_KV.put(`ai_convs:${auth.email}`, '[]'),
    ]);
    return jsonResponse({ ok: true, deletedAll: true, owner: auth.email });
  }

  if (action === 'save_scenario') {
    const raw = await env.SUBSCRIBERS_KV.get(`scenarios:${auth.email}`);
    const list = raw ? JSON.parse(raw) : [];
    const scenario = {
      id: cleanStr(body.scenario && body.scenario.id || `scen_${Date.now()}`, 64),
      farmId: cleanStr(body.scenario && body.scenario.farmId || '', 64),
      calculatorType: cleanStr(body.scenario && body.scenario.calculatorType || 'breakeven', 40),
      name: cleanStr(body.scenario && body.scenario.name || 'Saved Scenario', 120),
      inputs: (body.scenario && body.scenario.inputs) || {},
      outputs: (body.scenario && body.scenario.outputs) || {},
      savedAt: new Date().toISOString(),
    };
    const idx = list.findIndex((s) => s.id === scenario.id);
    if (idx >= 0) list[idx] = scenario;
    else list.unshift(scenario);
    await env.SUBSCRIBERS_KV.put(`scenarios:${auth.email}`, JSON.stringify(list.slice(0, 50)));
    return jsonResponse({ ok: true, scenario, scenarios: list.slice(0, 50) });
  }

  const farm = sanitizeFarm(body.farm || {});
  const raw = await env.SUBSCRIBERS_KV.get(`farms:${auth.email}`);
  const farms = raw ? JSON.parse(raw) : [];
  const idx = farms.findIndex((f) => f.id === farm.id);
  if (idx >= 0) farms[idx] = farm;
  else farms.unshift(farm);

  await env.SUBSCRIBERS_KV.put(`farms:${auth.email}`, JSON.stringify(farms.slice(0, 10)));
  return jsonResponse({ ok: true, farm, farms: farms.slice(0, 10) });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const auth = await resolveAuthorizedEmail(request, url.searchParams.get('email'), env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  const farmId = cleanStr(url.searchParams.get('farmId') || '', 64);
  const scenarioId = cleanStr(url.searchParams.get('scenarioId') || '', 64);
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, deleted: true });
  }

  if (scenarioId) {
    const raw = await env.SUBSCRIBERS_KV.get(`scenarios:${auth.email}`);
    const list = (raw ? JSON.parse(raw) : []).filter((s) => s.id !== scenarioId);
    await env.SUBSCRIBERS_KV.put(`scenarios:${auth.email}`, JSON.stringify(list));
    return jsonResponse({ ok: true, scenarios: list });
  }

  if (farmId) {
    const raw = await env.SUBSCRIBERS_KV.get(`farms:${auth.email}`);
    const list = (raw ? JSON.parse(raw) : []).filter((f) => f.id !== farmId);
    await env.SUBSCRIBERS_KV.put(`farms:${auth.email}`, JSON.stringify(list));
    return jsonResponse({ ok: true, farms: list });
  }

  return jsonResponse({ ok: false, error: 'Missing farmId or scenarioId.' }, 400);
}
