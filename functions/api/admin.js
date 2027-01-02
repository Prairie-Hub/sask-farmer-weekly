// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/admin — Role-based authenticated administration API with immutable audit logging.

import './_session.js';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function safeParseArray(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getAllowedAdmins(env) {
  const raw = String((env && env.ADMIN_EMAILS) || '');
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

async function authenticateAdmin(request, env) {
  const hasSessionApi =
    globalThis.BalerSession &&
    typeof globalThis.BalerSession.extractSessionToken === 'function' &&
    typeof globalThis.BalerSession.verifySessionToken === 'function';
  if (!hasSessionApi) {
    return { ok: false, status: 403, error: 'Forbidden: signed administrator session required.' };
  }
  const sessionToken = globalThis.BalerSession.extractSessionToken(request);
  if (!sessionToken) {
    return { ok: false, status: 403, error: 'Forbidden: signed administrator session required.' };
  }
  const verified = await globalThis.BalerSession.verifySessionToken(sessionToken, env);
  if (!verified || !verified.ok || !verified.email) {
    return { ok: false, status: 401, error: 'Unauthorized: invalid or expired session.' };
  }
  const actor = String(verified.email).trim().toLowerCase();

  const admins = getAllowedAdmins(env);
  if (!actor || !admins.has(actor)) {
    return { ok: false, status: 403, error: 'Forbidden: administrator role required.' };
  }
  // If ADMIN_API_KEY is configured or REQUIRE_ADMIN_API_KEY === 'true', enforce constant-time X-Admin-Key check
  const requiredKey = String((env && env.ADMIN_API_KEY) || '').trim();
  const requireKeyFlag = String((env && env.REQUIRE_ADMIN_API_KEY) || '').toLowerCase() === 'true';
  if (requiredKey || requireKeyFlag) {
    if (!requiredKey) {
      return { ok: false, status: 503, error: 'Forbidden: administrator API key is required but not configured.' };
    }
    const provided = String(request.headers.get('X-Admin-Key') || '').trim();
    let diff = provided.length ^ requiredKey.length;
    const len = Math.max(provided.length, requiredKey.length);
    for (let i = 0; i < len; i++) diff |= (provided.charCodeAt(i) || 0) ^ (requiredKey.charCodeAt(i) || 0);
    if (!provided || diff !== 0) {
      return { ok: false, status: 401, error: 'Unauthorized: valid administrator key required.' };
    }
  }
  return { ok: true, actor };
}

function getRecentUtcDates(days = 7) {
  const out = [];
  const now = new Date();
  for (let i = 0; i < days; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

function mergeCounts(target, source) {
  if (!source || typeof source !== 'object') return;
  for (const [k, v] of Object.entries(source)) {
    const n = Number(v) || 0;
    if (n > 0) target[k] = (target[k] || 0) + n;
  }
}

async function buildSiteAnalytics(kv) {
  const dates = getRecentUtcDates(7);
  const rawDays = await Promise.all(dates.map((d) => kv.get(`beh:day:${d}`).catch(() => null)));

  const unique7d = new Set();
  const tabs = {};
  const calcs = {};
  const zones = {};
  const operations = {};
  let total7dEvents = 0;
  let prints7d = 0;
  let todayEvents = 0;
  let todayUniqueVisitors = 0;
  const dailyBreakdown = [];

  for (let i = 0; i < dates.length; i += 1) {
    const date = dates[i];
    let parsed = null;
    try { parsed = rawDays[i] ? JSON.parse(rawDays[i]) : null; } catch { parsed = null; }
    const evCount = parsed ? (Number(parsed.totalEvents) || 0) : 0;
    const visList = parsed && Array.isArray(parsed.uniqueVisitors) ? parsed.uniqueVisitors : [];
    const dayPrints = parsed ? (Number(parsed.prints) || 0) : 0;

    if (i === 0) {
      todayEvents = evCount;
      todayUniqueVisitors = visList.length;
    }
    total7dEvents += evCount;
    prints7d += dayPrints;
    visList.forEach((v) => unique7d.add(String(v)));
    if (parsed) {
      mergeCounts(tabs, parsed.tabs);
      mergeCounts(calcs, parsed.calcs);
      mergeCounts(zones, parsed.zones);
      mergeCounts(operations, parsed.operations);
    }
    dailyBreakdown.push({ date, events: evCount, uniqueVisitors: visList.length, prints: dayPrints });
  }

  let activeSubscribers = null;
  let smsAlertsOptInCount = 0;
  let subscribers = [];
  if (typeof kv.list === 'function') {
    try {
      const keys = [];
      let cursor = undefined;
      for (let page = 0; page < 5; page += 1) {
        const listed = await kv.list(cursor ? { prefix: 'sub:', cursor } : { prefix: 'sub:' });
        if (listed && Array.isArray(listed.keys)) keys.push(...listed.keys);
        if (!listed || listed.list_complete !== false || !listed.cursor || keys.length >= 1000) break;
        cursor = listed.cursor;
      }
      const rawSubs = await Promise.all(keys.slice(0, 1000).map((k) => kv.get(k.name).catch(() => null)));
      subscribers = rawSubs
        .map((r) => {
          if (!r) return null;
          try {
            const v = JSON.parse(r);
            if (!v || typeof v !== 'object' || !v.email) return null;
            return {
              email: String(v.email),
              name: String(v.name || ''),
              status: String(v.status || 'active'),
              soilZone: String(v.soilZone || ''),
              operation: String(v.operation || ''),
              authMethod: String(v.authMethod || ''),
              phone: v.phone ? 'Saved' : '',
              smsCarrier: String(v.smsCarrier || 'none'),
              priceAlertsOptIn: Boolean(v.priceAlertsOptIn),
              smsOptIn: Boolean(v.smsOptIn),
              subscribedAt: String(v.subscribedAt || ''),
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .sort((a, b) => String(b.subscribedAt || '').localeCompare(String(a.subscribedAt || '')));
      activeSubscribers = subscribers.filter((s) => s.status !== 'unsubscribed').length;
      smsAlertsOptInCount = subscribers.filter((s) => s.status !== 'unsubscribed' && Boolean(s.smsOptIn)).length;
    } catch {
      activeSubscribers = null;
    }
  }

  const topTabs = Object.entries(tabs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tab, count]) => ({ tab, count }));

  const topCalcs = Object.entries(calcs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([calc, count]) => ({ calc, count }));

  return {
    todayDate: dates[0],
    todayEvents,
    todayUniqueVisitors,
    total7dEvents,
    unique7dVisitors: unique7d.size,
    prints7d,
    activeSubscribers,
    smsAlertsOptInCount,
    subscribers,
    topTabs,
    topCalcs,
    zones,
    operations,
    dailyBreakdown,
  };
}

function buildSubscriptionConfig(env) {
  return {
    livePaymentsEnabled: String(env.LIVE_PAYMENTS_ENABLED || 'false').toLowerCase() === 'true',
    plansUiEnabled: String(env.PLANS_UI_ENABLED || 'false').toLowerCase() === 'true',
    tiers: [
      { id: 'free', name: 'Free', aiDailyLimit: 15 },
      { id: 'pro', name: 'Pro', aiDailyLimit: 250 },
      { id: 'business', name: 'Business', aiDailyLimit: 500 },
    ],
  };
}

async function appendAuditLog(env, actor, action, target, detail) {
  if (!env.SUBSCRIBERS_KV) return;
  const entry = {
    ts: new Date().toISOString(),
    actor,
    action,
    target,
    detail: String(detail || '').slice(0, 300),
  };
  try {
    const raw = await env.SUBSCRIBERS_KV.get('audit:admin_log');
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift(entry);
    await env.SUBSCRIBERS_KV.put('audit:admin_log', JSON.stringify(arr.slice(0, 250)));
  } catch {
    // Non-fatal
  }
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await authenticateAdmin(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  const subscriptionConfig = buildSubscriptionConfig(env);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({
      ok: true,
      actor: auth.actor,
      storageConnected: false,
      stats: { pendingQuotes: 0, pendingListings: 0, openReports: 0, aiEvents: 0, openFeedback: 0 },
      siteAnalytics: {
        todayDate: new Date().toISOString().slice(0, 10),
        todayEvents: 0,
        todayUniqueVisitors: 0,
        total7dEvents: 0,
        unique7dVisitors: 0,
        prints7d: 0,
        activeSubscribers: null,
        topTabs: [],
        topCalcs: [],
        zones: {},
        operations: {},
        dailyBreakdown: [],
      },
      subscriptionConfig,
      pendingQuotes: [],
      pendingListings: [],
      reports: [],
      aiEvents: [],
      feedbackItems: [],
      auditLog: [],
    });
  }

  const [qRaw, lRaw, rRaw, aiRaw, auRaw, fbRaw, siteAnalytics] = await Promise.all([
    env.SUBSCRIBERS_KV.get('inputs:user_quotes'),
    env.SUBSCRIBERS_KV.get('directory:listings'),
    env.SUBSCRIBERS_KV.get('directory:reports'),
    env.SUBSCRIBERS_KV.get('logs:ai_events'),
    env.SUBSCRIBERS_KV.get('audit:admin_log'),
    env.SUBSCRIBERS_KV.get('feedback:items'),
    buildSiteAnalytics(env.SUBSCRIBERS_KV),
  ]);

  const quotes = safeParseArray(qRaw);
  const listings = safeParseArray(lRaw);
  const reports = safeParseArray(rRaw);
  const aiEvents = safeParseArray(aiRaw);
  const auditLog = safeParseArray(auRaw);
  const feedbackItems = safeParseArray(fbRaw);
  const pendingQuotes = quotes.filter((x) => x && x.moderationStatus === 'pending_review');
  const pendingListings = listings.filter((x) => x && x.moderationStatus === 'pending_review');

  return jsonResponse({
    ok: true,
    actor: auth.actor,
    storageConnected: true,
    stats: {
      pendingQuotes: pendingQuotes.length,
      pendingListings: pendingListings.length,
      openReports: reports.length,
      aiEvents: aiEvents.length,
      openFeedback: feedbackItems.filter((x) => !x.status || x.status === 'new').length,
    },
    siteAnalytics,
    subscriptionConfig,
    pendingQuotes: pendingQuotes.slice(0, 50),
    pendingListings: pendingListings.slice(0, 50),
    reports: reports.slice(0, 50),
    aiEvents: aiEvents.slice(0, 50),
    feedbackItems: feedbackItems.slice(0, 50),
    auditLog: auditLog.slice(0, 50),
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
  }
  const auth = await authenticateAdmin(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const action = String(body.action || '').trim();
  const targetId = String(body.targetId || '').trim();
  const decision = String(body.decision || '').trim();

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, simulated: true, action, targetId });
  }

  if (action === 'moderate_listing' && targetId && ['approved', 'rejected', 'removed'].includes(decision)) {
    const raw = await env.SUBSCRIBERS_KV.get('directory:listings');
    const list = safeParseArray(raw);
    const item = list.find((x) => x && x.id === targetId);
    if (!item) return jsonResponse({ ok: false, error: 'Listing not found.' }, 404);
    item.moderationStatus = decision;
    item.moderatedBy = auth.actor;
    item.moderatedAt = new Date().toISOString();
    await env.SUBSCRIBERS_KV.put('directory:listings', JSON.stringify(list));
    await appendAuditLog(env, auth.actor, 'moderate_listing', targetId, `Decision: ${decision}`);
    return jsonResponse({ ok: true, listing: item });
  }

  if (action === 'moderate_quote' && targetId && ['approved', 'rejected'].includes(decision)) {
    const raw = await env.SUBSCRIBERS_KV.get('inputs:user_quotes');
    const list = safeParseArray(raw);
    const item = list.find((x) => x && x.id === targetId);
    if (!item) return jsonResponse({ ok: false, error: 'Quote not found.' }, 404);
    item.moderationStatus = decision;
    item.moderatedBy = auth.actor;
    item.moderatedAt = new Date().toISOString();
    await env.SUBSCRIBERS_KV.put('inputs:user_quotes', JSON.stringify(list));
    await appendAuditLog(env, auth.actor, 'moderate_quote', targetId, `Decision: ${decision}`);
    return jsonResponse({ ok: true, quote: item });
  }

  if (action === 'moderate_feedback' && targetId && ['reviewed', 'planned', 'resolved', 'archived'].includes(decision)) {
    const raw = await env.SUBSCRIBERS_KV.get('feedback:items');
    const list = safeParseArray(raw);
    const item = list.find((x) => x && x.id === targetId);
    if (!item) return jsonResponse({ ok: false, error: 'Feedback item not found.' }, 404);
    item.status = decision;
    item.reviewedBy = auth.actor;
    item.reviewedAt = new Date().toISOString();
    await env.SUBSCRIBERS_KV.put('feedback:items', JSON.stringify(list));
    await appendAuditLog(env, auth.actor, 'moderate_feedback', targetId, `Status: ${decision}`);
    return jsonResponse({ ok: true, feedback: item });
  }

  if (action === 'set_user_plan' && body.userEmail && ['free', 'pro', 'business'].includes(body.planId)) {
    const targetEmail = String(body.userEmail).trim().toLowerCase();
    let existing = {};
    const existingRaw = await env.SUBSCRIBERS_KV.get(`plan:${targetEmail}`);
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) existing = parsed;
      } catch {
        existing = {};
      }
    }
    await env.SUBSCRIBERS_KV.put(`plan:${targetEmail}`, JSON.stringify({
      ...existing,
      planId: body.planId,
      status: 'active',
      updatedBy: auth.actor,
      updatedAt: new Date().toISOString(),
    }));
    await appendAuditLog(env, auth.actor, 'set_user_plan', targetEmail, `Plan set to ${body.planId}`);
    return jsonResponse({ ok: true, userEmail: targetEmail, planId: body.planId });
  }

  return jsonResponse({ ok: false, error: 'Unsupported or invalid admin action.' }, 400);
}
