// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/farm-archive — Separate, lock-protected 5+ Year Historical Farm Archive vault.
// Strictly isolated from active planning portfolios (farms:${email}): editing or deleting an active
// portfolio NEVER touches archived historical seasons. Includes lock-by-default protection,
// automatic previous-version snapshots (1-click Undo), 30-day Recoverable Trash, and typed-year
// permanent purge gate.

import './_session.js';

const ARCHIVE_KV_PREFIX = 'farm_archive:';
const TRASH_RETENTION_DAYS = 30;
const MAX_ARCHIVE_YEARS = 15;
const MAX_VERSIONS_PER_YEAR = 5;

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

function clampNum(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

async function resolveAuthorizedEmail(request, bodyEmail, env) {
  const targetEmail = cleanStr(bodyEmail || '', 160).toLowerCase();
  const sess = globalThis.BalerSession;
  if (!sess || typeof sess.extractSessionToken !== 'function' || typeof sess.verifySessionToken !== 'function') {
    return { error: 'Unauthorized: session verification unavailable.', status: 401 };
  }
  const token = sess.extractSessionToken(request);
  if (!token) {
    return { error: 'Unauthorized: signed session required. Please sign in again.', status: 401 };
  }
  const verified = await sess.verifySessionToken(token, env);
  if (!verified.ok || !verified.email) {
    return { error: `Unauthorized: ${verified.error || 'invalid session.'}`, status: 401 };
  }
  if (targetEmail && verified.email !== targetEmail) {
    return { error: 'Forbidden: cross-user farm archive access denied.', status: 403 };
  }
  return { email: verified.email, sessionVerified: true };
}

function sanitizeArchiveCrop(c, idx) {
  const validUnits = new Set(['bu', 't', 'cwt', 'lb']);
  const yieldUnit = validUnits.has(c && c.yieldUnit) ? c.yieldUnit : 'bu';
  const acres = Math.round(clampNum(c && c.acres, 0, 200000, 0));
  const actualYield = Number(clampNum(c && (c.actualYield != null ? c.actualYield : c.yield), 0, 5000, 0).toFixed(2));
  const realizedPrice = Number(clampNum(c && (c.realizedPrice != null ? c.realizedPrice : c.price), 0, 50000, 0).toFixed(2));
  const totalCostPerAc = Number(clampNum(c && (c.totalCostPerAc != null ? c.totalCostPerAc : c.costPerAc), 0, 5000, 0).toFixed(2));
  const grossPerAc = Number((actualYield * realizedPrice).toFixed(2));
  const netPerAc = Number((grossPerAc - totalCostPerAc).toFixed(2));
  return {
    id: cleanStr((c && c.id) || `acrop_${idx + 1}`, 48),
    crop: cleanStr((c && (c.crop || c.name)) || 'Canola', 60),
    acres,
    actualYield,
    yieldUnit,
    realizedPrice,
    totalCostPerAc,
    grossPerAc,
    netPerAc,
    residualHerbicides: cleanStr((c && (c.residualHerbicides || c.herbicides)) || '', 180),
    fieldNote: cleanStr((c && (c.fieldNote || c.notes)) || '', 180),
  };
}

function sanitizeCattleSummary(raw) {
  const cs = raw && typeof raw === 'object' ? raw : {};
  const enabled = Boolean(cs.enabled || Number(cs.headSold) > 0);
  return {
    enabled,
    headSold: Math.round(clampNum(cs.headSold, 0, 50000, 0)),
    avgWeanWeightLb: Math.round(clampNum(cs.avgWeanWeightLb, 0, 2500, 0)),
    avgSalePriceCwt: Number(clampNum(cs.avgSalePriceCwt, 0, 2500, 0).toFixed(2)),
    feedCostPerHead: Math.round(clampNum(cs.feedCostPerHead, 0, 5000, 0)),
  };
}

function sanitizeArchiveEntry(input, existing = null) {
  const now = new Date().toISOString();
  const validZones = new Set(['brown', 'dark_brown', 'black', 'grey']);
  const normalizeZone = (z) => {
    const low = String(z || '').trim().toLowerCase();
    return low === 'gray' ? 'grey' : low;
  };
  const validSources = new Set(['manual', 'csv_import', 'ai_confirmed']);
  const cropYear = Math.round(clampNum(input && input.cropYear, 2010, 2030, existing ? existing.cropYear : 2025));
  const rawCrops = Array.isArray(input && input.crops) ? input.crops : (existing && Array.isArray(existing.crops) ? existing.crops : []);
  const crops = rawCrops.slice(0, 24).map((c, idx) => sanitizeArchiveCrop(c, idx)).filter((c) => c.crop);
  const cattleSummary = sanitizeCattleSummary((input && input.cattleSummary) || (existing && existing.cattleSummary));

  const totalAcres = crops.reduce((s, c) => s + (c.acres || 0), 0);
  const cropRevenue = crops.reduce((s, c) => s + (c.acres || 0) * (c.actualYield || 0) * (c.realizedPrice || 0), 0);
  const cropCost = crops.reduce((s, c) => s + (c.acres || 0) * (c.totalCostPerAc || 0), 0);
  const cattleRevenue = cattleSummary.enabled
    ? cattleSummary.headSold * (cattleSummary.avgWeanWeightLb / 100) * cattleSummary.avgSalePriceCwt
    : 0;
  const cattleCost = cattleSummary.enabled
    ? cattleSummary.headSold * cattleSummary.feedCostPerHead
    : 0;

  const totalRevenue = Math.round(cropRevenue + cattleRevenue);
  const totalOperatingCost = Math.round(cropCost + cattleCost);
  const netMargin = Math.round(totalRevenue - totalOperatingCost);

  const source = validSources.has(input && input.source)
    ? input.source
    : (existing && validSources.has(existing.source) ? existing.source : 'manual');

  const rawInZone = normalizeZone(input && input.soilZone);
  const rawExZone = normalizeZone(existing && existing.soilZone);

  return {
    id: cleanStr((existing && existing.id) || (input && input.id) || `arch_${cropYear}_${Date.now().toString(36)}`, 64),
    cropYear,
    farmName: cleanStr((input && input.farmName) || (existing && existing.farmName) || 'My Saskatchewan Farm', 100),
    soilZone: validZones.has(rawInZone)
      ? rawInZone
      : (validZones.has(rawExZone) ? rawExZone : 'dark_brown'),
    location: cleanStr((input && input.location) || (existing && existing.location) || 'Saskatchewan', 100),
    locked: input && input.locked === false ? false : true,
    crops,
    cattleSummary,
    totalAcres,
    totalRevenue,
    totalOperatingCost,
    netMargin,
    notes: cleanStr((input && input.notes != null ? input.notes : (existing && existing.notes)) || '', 400),
    source,
    savedAt: (existing && existing.savedAt) || now,
    updatedAt: now,
    deletedAt: null,
    previousVersions: existing && Array.isArray(existing.previousVersions) ? existing.previousVersions.slice(0, MAX_VERSIONS_PER_YEAR) : [],
  };
}

function makeVersionSnapshot(entry, reason = 'edit') {
  return {
    archivedAt: new Date().toISOString(),
    reason: cleanStr(reason, 40),
    cropYear: entry.cropYear,
    farmName: entry.farmName,
    soilZone: entry.soilZone,
    location: entry.location,
    crops: Array.isArray(entry.crops) ? entry.crops : [],
    cattleSummary: entry.cattleSummary || sanitizeCattleSummary({}),
    totalAcres: entry.totalAcres || 0,
    totalRevenue: entry.totalRevenue || 0,
    totalOperatingCost: entry.totalOperatingCost || 0,
    netMargin: entry.netMargin || 0,
    notes: entry.notes || '',
  };
}

function olympicAverage(values) {
  const nums = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  if (nums.length >= 3) {
    const trimmed = nums.slice(1, -1);
    return trimmed.reduce((s, x) => s + x, 0) / trimmed.length;
  }
  return nums.reduce((s, x) => s + x, 0) / nums.length;
}

function computeArchiveAnalytics(activeEntries) {
  const sorted = [...activeEntries].sort((a, b) => b.cropYear - a.cropYear);
  const recent5 = sorted.slice(0, 5);
  const years = sorted.map((e) => e.cropYear);

  // Per-crop 5-year Olympic yield, floor, avg price, avg cost
  const cropBuckets = new Map();
  const canolaYears = [];
  const herbicideLog = [];

  recent5.forEach((entry) => {
    (entry.crops || []).forEach((c) => {
      const key = String(c.crop || '').trim();
      if (!key) return;
      if (!cropBuckets.has(key)) cropBuckets.set(key, []);
      cropBuckets.get(key).push({
        cropYear: entry.cropYear,
        acres: Number(c.acres) || 0,
        actualYield: Number(c.actualYield) || 0,
        yieldUnit: c.yieldUnit || 'bu',
        realizedPrice: Number(c.realizedPrice) || 0,
        totalCostPerAc: Number(c.totalCostPerAc) || 0,
        netPerAc: Number(c.netPerAc) || 0,
      });
      if (/canola/i.test(key) && (Number(c.acres) || 0) > 0) {
        canolaYears.push(entry.cropYear);
      }
      if (c.residualHerbicides && String(c.residualHerbicides).trim()) {
        herbicideLog.push({
          cropYear: entry.cropYear,
          crop: key,
          residualHerbicides: c.residualHerbicides,
        });
      }
    });
  });

  const cropStats = [];
  cropBuckets.forEach((rows, cropName) => {
    const yields = rows.map((r) => r.actualYield).filter((v) => v > 0);
    const prices = rows.map((r) => r.realizedPrice).filter((v) => v > 0);
    const costs = rows.map((r) => r.totalCostPerAc).filter((v) => v > 0);
    const olyYield = olympicAverage(yields);
    const avgYield = yields.length ? yields.reduce((s, x) => s + x, 0) / yields.length : null;
    const minYield = yields.length ? Math.min(...yields) : null;
    const maxYield = yields.length ? Math.max(...yields) : null;
    const avgPrice = prices.length ? prices.reduce((s, x) => s + x, 0) / prices.length : null;
    const avgCost = costs.length ? costs.reduce((s, x) => s + x, 0) / costs.length : null;
    cropStats.push({
      crop: cropName,
      yearsCount: rows.length,
      yieldUnit: rows[0].yieldUnit || 'bu',
      olympicAvgYield: olyYield != null ? Number(olyYield.toFixed(1)) : null,
      simpleAvgYield: avgYield != null ? Number(avgYield.toFixed(1)) : null,
      minYield: minYield != null ? Number(minYield.toFixed(1)) : null,
      maxYield: maxYield != null ? Number(maxYield.toFixed(1)) : null,
      avgRealizedPrice: avgPrice != null ? Number(avgPrice.toFixed(2)) : null,
      avgCostPerAc: avgCost != null ? Number(avgCost.toFixed(0)) : null,
    });
  });

  const annualMargins = recent5.map((e) => Number(e.netMargin) || 0);
  const olympicRefMargin = olympicAverage(annualMargins);
  const agriStabilityTrigger70 = olympicRefMargin != null ? Math.round(olympicRefMargin * 0.70) : null;
  const worstYearEntry = recent5.length
    ? recent5.reduce((minE, e) => ((Number(e.netMargin) || 0) < (Number(minE.netMargin) || 0) ? e : minE), recent5[0])
    : null;

  const watchouts = [];
  if (canolaYears.length >= 2 && recent5.length >= 2) {
    const uniqCanolaYrs = Array.from(new Set(canolaYears)).sort((a, b) => b - a);
    if (uniqCanolaYrs.length >= 4) {
      watchouts.push(`Canola grown in ${uniqCanolaYrs.length} of the last ${recent5.length} archived years — verify field-level 1-in-4 clubroot break intervals.`);
    }
  }
  if (herbicideLog.length) {
    const latestHerb = herbicideLog[0];
    watchouts.push(`Residual herbicides logged (${latestHerb.cropYear} ${latestHerb.crop}: ${latestHerb.residualHerbicides}) — check 2026 SK Guide 11–36 mo re-cropping intervals.`);
  }

  return {
    yearsCount: sorted.length,
    yearRange: years.length ? `${Math.min(...years)}–${Math.max(...years)}` : null,
    hasFiveYearBaseline: sorted.length >= 5,
    olympicReferenceMargin: olympicRefMargin != null ? Math.round(olympicRefMargin) : null,
    agriStabilityTrigger70,
    worstYear: worstYearEntry ? { cropYear: worstYearEntry.cropYear, netMargin: worstYearEntry.netMargin } : null,
    cropStats,
    herbicideLog: herbicideLog.slice(0, 12),
    watchouts,
  };
}

function purgeExpiredTrash(entries) {
  const cutoffMs = Date.now() - TRASH_RETENTION_DAYS * 86400000;
  return (Array.isArray(entries) ? entries : []).filter((e) => {
    if (!e || typeof e !== 'object') return false;
    if (!e.deletedAt) return true;
    const t = Date.parse(e.deletedAt);
    return Number.isFinite(t) && t >= cutoffMs;
  });
}

async function loadArchiveList(env, email) {
  if (!env.SUBSCRIBERS_KV) return [];
  const raw = await env.SUBSCRIBERS_KV.get(`${ARCHIVE_KV_PREFIX}${email}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return purgeExpiredTrash(parsed);
  } catch {
    return [];
  }
}

async function saveArchiveList(env, email, list) {
  if (!env.SUBSCRIBERS_KV) return;
  const cleaned = purgeExpiredTrash(list);
  const active = cleaned.filter((e) => !e.deletedAt).sort((a, b) => b.cropYear - a.cropYear).slice(0, MAX_ARCHIVE_YEARS);
  const trash = cleaned.filter((e) => Boolean(e.deletedAt)).slice(0, MAX_ARCHIVE_YEARS);
  await env.SUBSCRIBERS_KV.put(`${ARCHIVE_KV_PREFIX}${email}`, JSON.stringify([...active, ...trash]));
}

function buildArchivePayload(owner, list, extra = {}) {
  const cleaned = purgeExpiredTrash(list);
  const entries = cleaned.filter((e) => !e.deletedAt).sort((a, b) => b.cropYear - a.cropYear);
  const trash = cleaned.filter((e) => Boolean(e.deletedAt)).sort((a, b) => b.cropYear - a.cropYear);
  const analytics = computeArchiveAnalytics(entries);
  return {
    ok: true,
    owner,
    entries,
    trash,
    analytics,
    trashRetentionDays: TRASH_RETENTION_DAYS,
    ...extra,
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const auth = await resolveAuthorizedEmail(request, url.searchParams.get('email'), env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  const list = await loadArchiveList(env, auth.email);
  if (url.searchParams.get('export') === '1') {
    return jsonResponse(buildArchivePayload(auth.email, list, { exportedAt: new Date().toISOString() }));
  }
  return jsonResponse(buildArchivePayload(auth.email, list));
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const auth = await resolveAuthorizedEmail(request, body.email, env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, saved: true, storageMode: 'local_only' });
  }

  const action = cleanStr(body.action || 'save_year', 40);
  const list = await loadArchiveList(env, auth.email);

  if (action === 'save_year') {
    const incoming = body.entry && typeof body.entry === 'object' ? body.entry : {};
    const targetYear = Math.round(clampNum(incoming.cropYear, 2010, 2030, 0));
    if (!targetYear) {
      return jsonResponse({ ok: false, error: 'Please specify a valid cropYear (2010–2030).' }, 400);
    }
    const byIdIdx = incoming.id ? list.findIndex((e) => !e.deletedAt && e.id === incoming.id) : -1;
    const byYearIdx = list.findIndex((e) => !e.deletedAt && e.cropYear === targetYear);
    if (byIdIdx >= 0 && byYearIdx >= 0 && byIdIdx !== byYearIdx) {
      const conflictEntry = list[byYearIdx];
      return jsonResponse({
        ok: false,
        error: conflictEntry.locked
          ? `Crop year ${targetYear} already exists and is locked in your Historical Archive.`
          : `Crop year ${targetYear} already exists in your Historical Archive.`,
        code: conflictEntry.locked ? 'ARCHIVE_YEAR_LOCKED' : 'ARCHIVE_YEAR_DUPLICATE',
      }, 409);
    }
    const existingIdx = byIdIdx >= 0 ? byIdIdx : byYearIdx;
    const existing = existingIdx >= 0 ? list[existingIdx] : null;
    if (existing && existing.locked && !body.allowLockedEdit) {
      return jsonResponse({
        ok: false,
        error: `Crop year ${existing.cropYear} is locked in your Historical Archive. Unlock it first (or explicitly confirm editing a locked year) before saving changes.`,
        code: 'ARCHIVE_YEAR_LOCKED',
      }, 409);
    }
    const saved = sanitizeArchiveEntry(incoming, existing);
    if (existing) {
      const snap = makeVersionSnapshot(existing, incoming.source === 'ai_confirmed' ? 'ai_confirmed_edit' : 'manual_edit');
      saved.previousVersions = [snap, ...(existing.previousVersions || [])].slice(0, MAX_VERSIONS_PER_YEAR);
      list[existingIdx] = saved;
    } else {
      list.unshift(saved);
    }
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { savedEntry: saved }));
  }

  if (action === 'bulk_import') {
    const rawEntries = Array.isArray(body.entries) ? body.entries.slice(0, MAX_ARCHIVE_YEARS) : [];
    if (!rawEntries.length) {
      return jsonResponse({ ok: false, error: 'No historical year entries provided for import.' }, 400);
    }
    let importedCount = 0;
    const skippedLockedYears = [];
    rawEntries.forEach((raw) => {
      const yr = Math.round(clampNum(raw && raw.cropYear, 2010, 2030, 0));
      if (!yr) return;
      const existingIdx = list.findIndex((e) => !e.deletedAt && e.cropYear === yr);
      const existing = existingIdx >= 0 ? list[existingIdx] : null;
      if (existing && existing.locked) {
        skippedLockedYears.push(yr);
        return;
      }
      const saved = sanitizeArchiveEntry({ ...raw, cropYear: yr, source: 'csv_import', locked: true }, existing);
      if (existing) {
        const snap = makeVersionSnapshot(existing, 'csv_import_overwrite');
        saved.previousVersions = [snap, ...(existing.previousVersions || [])].slice(0, MAX_VERSIONS_PER_YEAR);
        list[existingIdx] = saved;
      } else {
        list.unshift(saved);
      }
      importedCount++;
    });
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { importedCount, skippedLockedYears }));
  }

  if (action === 'toggle_lock') {
    const entryId = cleanStr(body.entryId || '', 64);
    const idx = list.findIndex((e) => !e.deletedAt && e.id === entryId);
    if (idx < 0) return jsonResponse({ ok: false, error: 'Archive entry not found.' }, 404);
    list[idx] = { ...list[idx], locked: body.locked !== undefined ? Boolean(body.locked) : !list[idx].locked, updatedAt: new Date().toISOString() };
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { entry: list[idx] }));
  }

  if (action === 'undo_version') {
    const entryId = cleanStr(body.entryId || '', 64);
    const idx = list.findIndex((e) => !e.deletedAt && e.id === entryId);
    if (idx < 0) return jsonResponse({ ok: false, error: 'Archive entry not found.' }, 404);
    const cur = list[idx];
    const versions = Array.isArray(cur.previousVersions) ? cur.previousVersions : [];
    if (!versions.length) {
      return jsonResponse({ ok: false, error: 'No previous version available to undo.' }, 400);
    }
    const [prevSnap, ...rest] = versions;
    const restored = sanitizeArchiveEntry({
      ...prevSnap,
      id: cur.id,
      locked: true,
      source: cur.source,
    }, cur);
    restored.previousVersions = rest;
    list[idx] = restored;
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { restoredEntry: restored }));
  }

  if (action === 'soft_delete') {
    const entryId = cleanStr(body.entryId || '', 64);
    const idx = list.findIndex((e) => !e.deletedAt && e.id === entryId);
    if (idx < 0) return jsonResponse({ ok: false, error: 'Archive entry not found.' }, 404);
    list[idx] = { ...list[idx], deletedAt: new Date().toISOString(), locked: true };
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { trashedId: entryId }));
  }

  if (action === 'restore_year') {
    const entryId = cleanStr(body.entryId || '', 64);
    const idx = list.findIndex((e) => Boolean(e.deletedAt) && e.id === entryId);
    if (idx < 0) return jsonResponse({ ok: false, error: 'Trashed archive entry not found.' }, 404);
    const target = list[idx];
    const conflict = list.find((e) => !e.deletedAt && e.cropYear === target.cropYear);
    if (conflict) {
      return jsonResponse({
        ok: false,
        error: `Cannot restore crop year ${target.cropYear} because an active archive entry for ${target.cropYear} already exists.`,
        code: 'ARCHIVE_YEAR_DUPLICATE',
      }, 409);
    }
    list[idx] = { ...target, deletedAt: null, locked: true, updatedAt: new Date().toISOString() };
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { restoredId: entryId }));
  }

  if (action === 'permanent_delete') {
    const entryId = cleanStr(body.entryId || '', 64);
    const confirmYear = cleanStr(body.confirmYear || '', 12);
    const idx = list.findIndex((e) => Boolean(e.deletedAt) && e.id === entryId);
    if (idx < 0) {
      return jsonResponse({ ok: false, error: 'Only entries already moved to Recoverable Trash can be permanently deleted.' }, 400);
    }
    const target = list[idx];
    if (confirmYear !== String(target.cropYear)) {
      return jsonResponse({ ok: false, error: `Please type "${target.cropYear}" to permanently delete this archived year.` }, 400);
    }
    list.splice(idx, 1);
    await saveArchiveList(env, auth.email, list);
    return jsonResponse(buildArchivePayload(auth.email, list, { permanentlyDeletedId: entryId }));
  }

  return jsonResponse({ ok: false, error: `Unsupported archive action: ${action}` }, 400);
}
