// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// GET /api/session — Check signed HttpOnly baler_session cookie & return safe subscriber profile.

import './_session.js';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Vary': 'Cookie',
    },
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const sess = globalThis.BalerSession;
  if (!sess || typeof sess.extractSessionToken !== 'function' || typeof sess.verifySessionToken !== 'function') {
    return jsonResponse({ ok: true, authenticated: false, subscriber: null }, 200);
  }

  const token = sess.extractSessionToken(request);
  if (!token) {
    return jsonResponse({ ok: true, authenticated: false, subscriber: null }, 200);
  }

  const verified = await sess.verifySessionToken(token, env);
  if (!verified || !verified.ok || !verified.email) {
    return jsonResponse({ ok: true, authenticated: false, subscriber: null }, 200);
  }

  const email = String(verified.email).trim().toLowerCase();
  let record = null;
  if (env && env.SUBSCRIBERS_KV) {
    try {
      const raw = await env.SUBSCRIBERS_KV.get(`sub:${email}`);
      if (raw) record = JSON.parse(raw);
    } catch {
      record = null;
    }
  }

  if (!record) {
    if (env && env.SUBSCRIBERS_KV) {
      const clearCookie = (sess && typeof sess.buildClearSessionCookie === 'function')
        ? sess.buildClearSessionCookie()
        : 'baler_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
      return new Response(JSON.stringify({ ok: true, authenticated: false, subscriber: null }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'Vary': 'Cookie',
          'Set-Cookie': clearCookie,
        },
      });
    }
    return jsonResponse({
      ok: true,
      authenticated: true,
      subscriber: {
        email,
        verified: true,
        status: 'account_only',
        newsletterOptIn: false,
        profileCompleted: false,
      },
    }, 200);
  }

  return jsonResponse({
    ok: true,
    authenticated: true,
    subscriber: {
      email: record.email || email,
      name: record.name || '',
      picture: record.picture || '',
      verified: Boolean(record.verified),
      town: record.town || '',
      phone: record.phone || '',
      smsCarrier: record.smsCarrier || 'none',
      priceAlertsOptIn: Boolean(record.priceAlertsOptIn),
      agroAlertsOptIn: Boolean(record.agroAlertsOptIn),
      smsOptIn: Boolean(record.smsOptIn),
      newsletterOptIn: record.status === 'unsubscribed'
        ? false
        : (record.newsletterOptIn !== undefined ? Boolean(record.newsletterOptIn) : record.status === 'active'),
      farmScale: record.farmScale || '',
      soilZone: record.soilZone || 'dark_brown',
      operation: record.operation || 'mixed',
      region: record.region || 'central',
      provider: record.provider || 'account',
      authMethod: record.authMethod || 'account',
      status: record.status || 'account_only',
      profileCompleted: Boolean(record.profileCompleted || record.farmScale || record.town),
      subscribedAt: record.subscribedAt || '',
      updatedAt: record.updatedAt || '',
    },
  }, 200);
}
