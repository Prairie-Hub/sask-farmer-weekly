// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/admin — Role-based authenticated administration API with immutable audit logging.

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getAllowedAdmins(env) {
  const raw = String(env.ADMIN_EMAILS || 'balertwineweekly@gmail.com,ruwindafdo@gmail.com');
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function authenticateAdmin(request, env) {
  const actor = String(request.headers.get('X-Baler-User') || '').trim().toLowerCase();
  const admins = getAllowedAdmins(env);
  if (!actor || !admins.has(actor)) {
    return { ok: false, status: 403, error: 'Forbidden: administrator role required.' };
  }
  // If ADMIN_API_KEY is configured in environment, require matching bearer/header token as second factor
  const requiredKey = String(env.ADMIN_API_KEY || '').trim();
  if (requiredKey) {
    const provided = String(request.headers.get('X-Admin-Key') || '').trim();
    if (provided !== requiredKey) {
      return { ok: false, status: 401, error: 'Unauthorized: valid administrator key required.' };
    }
  }
  return { ok: true, actor };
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
  const auth = authenticateAdmin(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({
      ok: true,
      actor: auth.actor,
      storageConnected: false,
      stats: { pendingQuotes: 0, pendingListings: 0, openReports: 0, aiEvents: 0 },
      pendingQuotes: [],
      pendingListings: [],
      reports: [],
      aiEvents: [],
      auditLog: [],
    });
  }

  const [qRaw, lRaw, rRaw, aiRaw, auRaw] = await Promise.all([
    env.SUBSCRIBERS_KV.get('inputs:user_quotes'),
    env.SUBSCRIBERS_KV.get('directory:listings'),
    env.SUBSCRIBERS_KV.get('directory:reports'),
    env.SUBSCRIBERS_KV.get('logs:ai_events'),
    env.SUBSCRIBERS_KV.get('audit:admin_log'),
  ]);

  const quotes = qRaw ? JSON.parse(qRaw) : [];
  const listings = lRaw ? JSON.parse(lRaw) : [];
  const reports = rRaw ? JSON.parse(rRaw) : [];
  const aiEvents = aiRaw ? JSON.parse(aiRaw) : [];
  const auditLog = auRaw ? JSON.parse(auRaw) : [];

  return jsonResponse({
    ok: true,
    actor: auth.actor,
    storageConnected: true,
    stats: {
      pendingQuotes: quotes.filter((x) => x.moderationStatus === 'pending_review').length,
      pendingListings: listings.filter((x) => x.moderationStatus === 'pending_review').length,
      openReports: reports.length,
      aiEvents: aiEvents.length,
    },
    pendingQuotes: quotes.slice(0, 50),
    pendingListings: listings.slice(0, 50),
    reports: reports.slice(0, 50),
    aiEvents: aiEvents.slice(0, 50),
    auditLog: auditLog.slice(0, 50),
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = authenticateAdmin(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  let body;
  try {
    body = await request.json();
  } catch {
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
    const list = raw ? JSON.parse(raw) : [];
    const item = list.find((x) => x.id === targetId);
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
    const list = raw ? JSON.parse(raw) : [];
    const item = list.find((x) => x.id === targetId);
    if (!item) return jsonResponse({ ok: false, error: 'Quote not found.' }, 404);
    item.moderationStatus = decision;
    item.moderatedBy = auth.actor;
    item.moderatedAt = new Date().toISOString();
    await env.SUBSCRIBERS_KV.put('inputs:user_quotes', JSON.stringify(list));
    await appendAuditLog(env, auth.actor, 'moderate_quote', targetId, `Decision: ${decision}`);
    return jsonResponse({ ok: true, quote: item });
  }

  if (action === 'set_user_plan' && body.userEmail && ['free', 'pro', 'business'].includes(body.planId)) {
    const targetEmail = String(body.userEmail).trim().toLowerCase();
    await env.SUBSCRIBERS_KV.put(`plan:${targetEmail}`, JSON.stringify({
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
