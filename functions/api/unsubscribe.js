// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// GET & POST /api/unsubscribe — CASL-compliant one-click unsubscribe from Baler Twine weekly emails.

import './_session.js';

const EMAIL_RE = /^[^\s@<>"'`\\]+@[^\s@<>"'`\\]+\.[^\s@<>"'`\\]{2,}$/i;

function escHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function constantTimeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

const SCOPE_MAP = {
  a: 'all',
  all: 'all',
  n: 'newsletter',
  newsletter: 'newsletter',
  p: 'price_alerts',
  price_alerts: 'price_alerts',
  g: 'agro_alerts',
  agro_alerts: 'agro_alerts',
};

function normalizeScope(raw) {
  const s = String(raw || 'all').trim().toLowerCase();
  return SCOPE_MAP[s] || 'all';
}

function getClientIp(request) {
  return globalThis.BalerSession?.getClientIp?.(request)
    || String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
}

function applyUnsubscribeScope(record, scope, now, clientIp) {
  const optedOutScopes = [];
  if (scope === 'all') {
    if (record.status === 'active' || record.newsletterOptIn) optedOutScopes.push('weekly_email');
    if (record.priceAlertsOptIn) optedOutScopes.push('price_alerts');
    if (record.agroAlertsOptIn) optedOutScopes.push('agro_alerts');
    if (record.smsOptIn) optedOutScopes.push('sms');
    record.status = 'unsubscribed';
    record.newsletterOptIn = false;
    record.newsletterConsentedAt = null;
    record.weeklyEmailConsentAt = null;
    record.priceAlertsOptIn = false;
    record.priceAlertsConsentAt = null;
    record.agroAlertsOptIn = false;
    record.agroAlertsConsentAt = null;
    record.smsOptIn = false;
    record.smsConsentAt = null;
  } else if (scope === 'newsletter') {
    if (record.status === 'active' || record.newsletterOptIn) optedOutScopes.push('weekly_email');
    record.newsletterOptIn = false;
    record.newsletterConsentedAt = null;
    record.weeklyEmailConsentAt = null;
    record.status = (record.priceAlertsOptIn || record.agroAlertsOptIn) ? 'account_only' : 'unsubscribed';
  } else if (scope === 'price_alerts') {
    if (record.priceAlertsOptIn) optedOutScopes.push('price_alerts');
    record.priceAlertsOptIn = false;
    record.priceAlertsConsentAt = null;
    if (!record.agroAlertsOptIn) {
      if (record.smsOptIn) optedOutScopes.push('sms');
      record.smsOptIn = false;
      record.smsConsentAt = null;
    }
  } else if (scope === 'agro_alerts') {
    if (record.agroAlertsOptIn) optedOutScopes.push('agro_alerts');
    record.agroAlertsOptIn = false;
    record.agroAlertsConsentAt = null;
    if (!record.priceAlertsOptIn) {
      if (record.smsOptIn) optedOutScopes.push('sms');
      record.smsOptIn = false;
      record.smsConsentAt = null;
    }
  }

  record.unsubscribedAt = now;
  record.updatedAt = now;
  record.unsubscribedScope = scope;

  const prevAudit = (record.consentAudit && typeof record.consentAudit === 'object') ? record.consentAudit : {};
  record.consentAudit = {
    weeklyEmailConsentAt: record.weeklyEmailConsentAt !== undefined ? record.weeklyEmailConsentAt : (record.newsletterConsentedAt || null),
    priceAlertsConsentAt: record.priceAlertsConsentAt || null,
    smsConsentAt: record.smsConsentAt || null,
    agroAlertsConsentAt: record.agroAlertsConsentAt || null,
    consentTextVersion: prevAudit.consentTextVersion || record.consentTextVersion || '',
    source: 'unsubscribe_endpoint',
    ip: clientIp,
    updatedAt: now,
  };

  const log = Array.isArray(record.consentLog) ? record.consentLog.slice(-19) : [];
  log.push({
    action: 'opt_out',
    scopes: optedOutScopes.length ? optedOutScopes : [scope],
    at: now,
    source: 'unsubscribe_endpoint',
    ip: clientIp,
  });
  record.consentLog = log.slice(-20);
}

function safeSubscriber(record, fallbackEmail) {
  return {
    email: record.email || fallbackEmail,
    name: record.name || '',
    picture: record.picture || '',
    verified: Boolean(record.verified),
    town: record.town || '',
    phone: record.phone || '',
    smsCarrier: record.smsCarrier || 'none',
    priceAlertsOptIn: Boolean(record.priceAlertsOptIn),
    agroAlertsOptIn: Boolean(record.agroAlertsOptIn),
    smsOptIn: Boolean(record.smsOptIn),
    newsletterOptIn: record.status === 'unsubscribed' ? false : Boolean(record.newsletterOptIn),
    weeklyEmailConsentAt: record.weeklyEmailConsentAt || record.newsletterConsentedAt || null,
    priceAlertsConsentAt: record.priceAlertsConsentAt || null,
    agroAlertsConsentAt: record.agroAlertsConsentAt || null,
    smsConsentAt: record.smsConsentAt || null,
    consentTextVersion: record.consentTextVersion || '',
    farmScale: record.farmScale || '',
    profileCompleted: Boolean(record.profileCompleted || record.farmScale || record.town),
    soilZone: record.soilZone || 'dark_brown',
    operation: record.operation || 'mixed',
    region: record.region || 'central',
    provider: record.provider || 'account',
    authMethod: record.authMethod || 'account',
    status: record.status || 'unsubscribed',
    referralCode: record.referralCode || '',
    referredBy: record.referredBy || '',
    subscribedAt: record.subscribedAt || '',
    updatedAt: record.updatedAt || '',
  };
}

function scopeLabel(scope) {
  if (scope === 'newsletter') return 'Baler Twine weekly emails';
  if (scope === 'price_alerts') return 'Baler Twine price-target alerts';
  if (scope === 'agro_alerts') return 'Baler Twine agronomy alerts';
  return 'Baler Twine weekly emails and alerts';
}

function htmlPage(title, bodyText, env) {
  const safeTitle = escHtml(title);
  const safeBody = escHtml(bodyText);
  const mailingAddress = env && env.BALERTWINE_MAILING_ADDRESS
    ? ` &middot; ${escHtml(env.BALERTWINE_MAILING_ADDRESS)}`
    : '';
  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle} — Baler Twine</title><style>body{font-family:system-ui,-apple-system,sans-serif;background:#FAF8F3;color:#1C221E;margin:0;padding:40px 20px}.card{max-width:520px;margin:40px auto;background:#fff;border:1px solid #E2DDD2;border-radius:14px;padding:28px;box-shadow:0 8px 24px rgba(27,82,53,.06)}h1{font-size:1.35rem;color:#1B5235;margin:0 0 10px}p{line-height:1.55;color:#47524A}a.btn{display:inline-block;margin-top:14px;padding:10px 18px;border-radius:9px;background:#1B5235;color:#fff;text-decoration:none;font-weight:600}.sender{margin-top:22px;padding-top:14px;border-top:1px solid #E2DDD2;font-size:12px;line-height:1.5;color:#5D6960}.sender a{color:#1B5235}</style></head><body><div class="card"><h1>${safeTitle}</h1><p>${safeBody}</p><a class="btn" href="https://balertwine.ca/#subscribe">Return to Baler Twine</a><div class="sender"><strong>Baler Twine — Saskatchewan Farm Weekly</strong><br>Contact: <a href="mailto:balertwineweekly@gmail.com">balertwineweekly@gmail.com</a>${mailingAddress}<br><a href="https://balertwine.ca/terms/">Terms &amp; Privacy</a></div></div></body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const email = String(url.searchParams.get('email') || url.searchParams.get('e') || '').trim().toLowerCase();
  const token = String(url.searchParams.get('token') || url.searchParams.get('t') || '').trim();
  const scope = normalizeScope(url.searchParams.get('scope') || url.searchParams.get('s') || 'all');

  if (!env.SUBSCRIBERS_KV || !email || !EMAIL_RE.test(email)) {
    return htmlPage('Invalid Unsubscribe Link', 'That unsubscribe link is missing a valid email address. You can manage your subscription anytime on the Subscribe tab.', env);
  }

  const key = `sub:${email}`;
  const raw = await env.SUBSCRIBERS_KV.get(key);
  let record = null;
  if (raw) {
    try { record = JSON.parse(raw); } catch { record = null; }
  }
  if (!record || !token || !record.unsubscribeToken || !constantTimeEqual(token, record.unsubscribeToken)) {
    return htmlPage('Verification Required', 'If that email address is subscribed, please use the latest unsubscribe link from your email or sign in on the Subscribe tab to unsubscribe.', env);
  }

  const now = new Date().toISOString();
  const clientIp = getClientIp(request);
  applyUnsubscribeScope(record, scope, now, clientIp);
  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  return htmlPage('Unsubscribed', `${email} has been removed from ${scopeLabel(scope)}. You can re-subscribe anytime.`, env);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: false, error: 'Subscriber storage is not configured.' }, 503);
  }

  const url = new URL(request.url);
  const contentType = String(request.headers.get('Content-Type') || '').toLowerCase();
  let body = {};
  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    try {
      const formData = await request.formData();
      for (const [k, v] of formData.entries()) {
        body[k] = String(v);
      }
    } catch {
      body = {};
    }
  } else if (contentType.includes('application/json')) {
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
    }
  } else {
    try {
      const rawText = await request.text();
      if (rawText.trim().startsWith('{')) {
        body = JSON.parse(rawText);
      } else if (rawText.includes('=')) {
        const params = new URLSearchParams(rawText);
        for (const [k, v] of params.entries()) {
          body[k] = v;
        }
      }
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid request body.' }, 400);
    }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const email = String(
    body.email || body.e || url.searchParams.get('email') || url.searchParams.get('e') || ''
  ).trim().toLowerCase();
  const token = String(
    body.token || body.t || url.searchParams.get('token') || url.searchParams.get('t') || ''
  ).trim();
  const scope = normalizeScope(
    body.scope || body.s || url.searchParams.get('scope') || url.searchParams.get('s') || 'all'
  );

  if (!email || !EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }

  let sessionAuthorized = false;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.extractSessionToken === 'function') {
    const sessTok = globalThis.BalerSession.extractSessionToken(request);
    if (sessTok) {
      const verified = await globalThis.BalerSession.verifySessionToken(sessTok, env);
      if (verified && verified.ok && String(verified.email || '').toLowerCase() === email) {
        sessionAuthorized = true;
      }
    }
  }

  const key = `sub:${email}`;
  const raw = await env.SUBSCRIBERS_KV.get(key);
  let record = null;
  if (raw) {
    try { record = JSON.parse(raw); } catch { record = null; }
  }
  if (!record) {
    if (sessionAuthorized) {
      return jsonResponse({ ok: true, status: 'unsubscribed', email, scope });
    }
    return jsonResponse({ ok: false, error: 'Sign in or use your unsubscribe link token to confirm.' }, 403);
  }

  const tokenAuthorized = Boolean(token && record.unsubscribeToken && constantTimeEqual(token, record.unsubscribeToken));
  if (!tokenAuthorized && !sessionAuthorized) {
    return jsonResponse({ ok: false, error: 'Sign in or use your unsubscribe link token to confirm.' }, 403);
  }

  const now = new Date().toISOString();
  const clientIp = getClientIp(request);
  applyUnsubscribeScope(record, scope, now, clientIp);
  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  return jsonResponse({
    ok: true,
    status: record.status,
    email,
    scope,
    subscriber: safeSubscriber(record, email),
  });
}
