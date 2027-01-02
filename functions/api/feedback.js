// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/feedback — Farmer feedback, bug reports & feature ideas stored in KV.

import './_session.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_CATEGORIES = new Set([
  'feature_idea',
  'baler_ai',
  'farm_portfolio',
  'markets',
  'weather',
  'calculators',
  'bug_report',
  'general',
]);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function cleanText(val, maxLen = 200) {
  return String(val || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, maxLen);
}

async function resolveOptionalSessionEmail(request, env) {
  if (
    !globalThis.BalerSession
    || typeof globalThis.BalerSession.extractSessionToken !== 'function'
    || typeof globalThis.BalerSession.verifySessionToken !== 'function'
  ) {
    return '';
  }
  const token = globalThis.BalerSession.extractSessionToken(request);
  if (!token) return '';
  try {
    const verified = await globalThis.BalerSession.verifySessionToken(token, env);
    if (verified && verified.ok && verified.email) {
      return String(verified.email).trim().toLowerCase();
    }
  } catch {
    // Fall through to anonymous
  }
  return '';
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const verifiedEmail = await resolveOptionalSessionEmail(request, env);
  if (!verifiedEmail) {
    return jsonResponse({ ok: false, error: 'Sign in to view your submitted feedback history.' }, 401);
  }
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, items: [] });
  }
  try {
    const raw = await env.SUBSCRIBERS_KV.get('feedback:items');
    const all = raw ? JSON.parse(raw) : [];
    const mine = Array.isArray(all)
      ? all.filter((item) => item && String(item.email || '').toLowerCase() === verifiedEmail).slice(0, 25)
      : [];
    return jsonResponse({ ok: true, items: mine });
  } catch {
    return jsonResponse({ ok: true, items: [] });
  }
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

  const message = cleanText(body.message, 1500);
  if (message.length < 5) {
    return jsonResponse({ ok: false, error: 'Please write at least 5 characters of feedback.' }, 400);
  }

  const rawRating = Number(body.rating);
  const rating = Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5 ? Math.round(rawRating) : 5;
  const rawCat = String(body.category || 'general').trim().toLowerCase();
  const category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'general';
  const name = cleanText(body.name, 80);
  const page = cleanText(body.page || 'subscribe', 60);

  const verifiedEmail = await resolveOptionalSessionEmail(request, env);
  const suppliedEmail = cleanText(body.email, 120).toLowerCase();
  const email = verifiedEmail || (EMAIL_RE.test(suppliedEmail) ? suppliedEmail : '');

  if (env.SUBSCRIBERS_KV) {
    const ip = String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
    const hourKey = `rl:fb:${ip}:${new Date().toISOString().slice(0, 13)}`;
    try {
      const count = Number(await env.SUBSCRIBERS_KV.get(hourKey)) || 0;
      if (count >= 8) {
        return jsonResponse({ ok: false, error: 'Rate limit reached. Please wait a bit before sending more feedback.' }, 429);
      }
      await env.SUBSCRIBERS_KV.put(hourKey, String(count + 1), { expirationTtl: 3600 });
    } catch {
      // Non-fatal
    }
  }

  const entry = {
    id: `fb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    rating,
    category,
    message,
    name: name || (email ? email.split('@')[0] : 'Saskatchewan Farmer'),
    email,
    verifiedMember: Boolean(verifiedEmail),
    page,
    status: 'new',
  };

  if (env.SUBSCRIBERS_KV) {
    try {
      const raw = await env.SUBSCRIBERS_KV.get('feedback:items');
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      arr.unshift(entry);
      await env.SUBSCRIBERS_KV.put('feedback:items', JSON.stringify(arr.slice(0, 250)));
    } catch {
      return jsonResponse({ ok: false, error: 'Unable to save feedback right now. Please try again.' }, 500);
    }
  }

  return jsonResponse({ ok: true, feedback: entry }, 201);
}
