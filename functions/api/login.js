// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/login — Sign in a returning member via Gmail or Baler Twine Email + Password.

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

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return toHex(new Uint8Array(bits));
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
  const password = String(body.password || '');

  if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }

  const raw = await env.SUBSCRIBERS_KV.get(`sub:${email}`);
  if (!raw) {
    return jsonResponse({
      ok: false,
      notFound: true,
      error: 'No account found for that email yet. Switch to Sign Up to create your free Baler Twine account.',
    }, 404);
  }

  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    return jsonResponse({ ok: false, error: 'Account record is unreadable. Please contact support.' }, 500);
  }

  if (!record.passwordHash || !record.passwordSalt) {
    if (record.authMethod === 'google_oauth' || email.endsWith('@gmail.com') || email.endsWith('@googlemail.com')) {
      return jsonResponse({
        ok: false,
        needsGoogleAuth: true,
        error: 'This account uses Google Sign-In. Please click "Continue with Google" to verify your identity.',
      }, 401);
    }
    return jsonResponse({
      ok: false,
      needsPasswordReset: true,
      error: 'This email account does not have a password set yet. Please sign in with Google or contact support.',
    }, 401);
  }

  if (!password) {
    return jsonResponse({
      ok: false,
      needsPassword: true,
      error: 'Please enter your Baler Twine account password to sign in.',
    }, 401);
  }
  const candidateHash = await hashPassword(password, record.passwordSalt);
  if (!constantTimeEqual(candidateHash, String(record.passwordHash))) {
    return jsonResponse({
      ok: false,
      error: 'Incorrect password. Please try again.',
    }, 401);
  }

  const now = new Date().toISOString();
  record.lastLoginAt = now;
  try {
    await env.SUBSCRIBERS_KV.put(`sub:${email}`, JSON.stringify(record));
  } catch {
    // Non-fatal: do not block login on transient KV write error.
  }

  let sessionToken = '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (globalThis.BalerSession && typeof globalThis.BalerSession.issueSessionToken === 'function') {
    sessionToken = await globalThis.BalerSession.issueSessionToken(record.email, env, 'producer');
    if (!sessionToken) {
      return jsonResponse({ ok: false, error: 'Sign-in session service is temporarily unavailable. Please try again.' }, 503);
    }
    headers['Set-Cookie'] = globalThis.BalerSession.buildSessionCookie(sessionToken);
  }

  return new Response(JSON.stringify({
    ok: true,
    sessionToken: sessionToken || undefined,
    subscriber: {
      email: record.email,
      name: record.name || '',
      picture: record.picture || '',
      verified: Boolean(record.verified),
      town: record.town || '',
      phone: record.phone || '',
      smsCarrier: record.smsCarrier || 'none',
      priceAlertsOptIn: Boolean(record.priceAlertsOptIn),
      farmScale: record.farmScale || '',
      soilZone: record.soilZone || 'dark_brown',
      operation: record.operation || 'mixed',
      region: record.region || 'central',
      provider: record.provider || (email.endsWith('@gmail.com') ? 'gmail' : 'account'),
      authMethod: record.authMethod || 'account',
      status: record.status || 'active',
      subscribedAt: record.subscribedAt,
      lastLoginAt: record.lastLoginAt,
      updatedAt: record.updatedAt,
    },
  }), { status: 200, headers });
}
