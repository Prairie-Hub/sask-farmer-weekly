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

function htmlPage(title, bodyText) {
  const safeTitle = escHtml(title);
  const safeBody = escHtml(bodyText);
  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle} — Baler Twine</title><style>body{font-family:system-ui,-apple-system,sans-serif;background:#FAF8F3;color:#1C221E;margin:0;padding:40px 20px}.card{max-width:520px;margin:40px auto;background:#fff;border:1px solid #E2DDD2;border-radius:14px;padding:28px;box-shadow:0 8px 24px rgba(27,82,53,.06)}h1{font-size:1.35rem;color:#1B5235;margin:0 0 10px}p{line-height:1.55;color:#47524A}a.btn{display:inline-block;margin-top:14px;padding:10px 18px;border-radius:9px;background:#1B5235;color:#fff;text-decoration:none;font-weight:600}</style></head><body><div class="card"><h1>${safeTitle}</h1><p>${safeBody}</p><a class="btn" href="https://balertwine.ca/#subscribe">Return to Baler Twine</a></div></body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const email = String(url.searchParams.get('email') || '').trim().toLowerCase();
  const token = String(url.searchParams.get('token') || '').trim();

  if (!env.SUBSCRIBERS_KV || !email || !EMAIL_RE.test(email)) {
    return htmlPage('Invalid Unsubscribe Link', 'That unsubscribe link is missing a valid email address. You can manage your subscription anytime on the Subscribe tab.');
  }

  const key = `sub:${email}`;
  const raw = await env.SUBSCRIBERS_KV.get(key);
  if (!raw) {
    return htmlPage('Already Unsubscribed', `${email} is not currently on the Baler Twine weekly email list.`);
  }

  const record = JSON.parse(raw);
  if (!token || !record.unsubscribeToken || !constantTimeEqual(token, record.unsubscribeToken)) {
    return htmlPage('Verification Required', 'Please use the latest unsubscribe link from your email or sign in on the Subscribe tab to unsubscribe.');
  }

  record.status = 'unsubscribed';
  record.unsubscribedAt = new Date().toISOString();
  record.updatedAt = record.unsubscribedAt;
  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  return htmlPage('Unsubscribed', `${email} has been removed from Baler Twine weekly emails. You can re-subscribe anytime.`);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: false, error: 'Subscriber storage is not configured.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const email = String(body.email || '').trim().toLowerCase();
  const token = String(body.token || '').trim();
  if (!email || !EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }

  const key = `sub:${email}`;
  const raw = await env.SUBSCRIBERS_KV.get(key);
  if (!raw) {
    return jsonResponse({ ok: true, status: 'unsubscribed' });
  }

  const record = JSON.parse(raw);
  let authorized = Boolean(token && record.unsubscribeToken && constantTimeEqual(token, record.unsubscribeToken));
  if (!authorized && globalThis.BalerSession && typeof globalThis.BalerSession.extractSessionToken === 'function') {
    const sessTok = globalThis.BalerSession.extractSessionToken(request);
    if (sessTok) {
      const verified = await globalThis.BalerSession.verifySessionToken(sessTok, env);
      if (verified && String(verified.email || '').toLowerCase() === email) authorized = true;
    }
  }
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Sign in or use your unsubscribe link token to confirm.' }, 403);
  }

  record.status = 'unsubscribed';
  record.unsubscribedAt = new Date().toISOString();
  record.updatedAt = record.unsubscribedAt;
  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  return jsonResponse({ ok: true, status: 'unsubscribed', email });
}
