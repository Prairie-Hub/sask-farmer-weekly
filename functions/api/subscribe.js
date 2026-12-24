// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/subscribe — Create or update a Baler Twine account (Gmail or Email + Password) in Cloudflare KV.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const VALID_ZONES = new Set(['brown', 'dark_brown', 'black']);
const VALID_OPS = new Set(['mixed', 'grain', 'cattle']);
const VALID_REGIONS = new Set(['sw', 'central', 'south_central', 'ne_east']);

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

function makeToken(len = 18) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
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
  if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }

  const authMethod = body.authMethod === 'account' ? 'account' : 'gmail';
  const password = String(body.password || '');
  const isPrefsUpdate = Boolean(body.updateOnly);

  const key = `sub:${email}`;
  const existingRaw = await env.SUBSCRIBERS_KV.get(key);
  const existing = existingRaw ? JSON.parse(existingRaw) : null;

  if (!isPrefsUpdate && authMethod === 'account') {
    if (!existing && password.length < 6) {
      return jsonResponse({ ok: false, error: 'Please choose a password of at least 6 characters for your Baler Twine account.' }, 400);
    }
    if (existing && existing.passwordHash && !password) {
      return jsonResponse({ ok: false, error: 'An account already exists for that email. Please switch to Sign In.' }, 409);
    }
  }

  if (!existing && body.consent === false) {
    return jsonResponse({ ok: false, error: 'Please confirm weekly email consent to subscribe.' }, 400);
  }

  const name = String(body.name || '').trim().slice(0, 80);
  const town = String(body.town || '').trim().slice(0, 80);
  const VALID_SCALES = new Set(['under_1000', '1000_3000', '3000_7500', 'over_7500', 'cattle_ranch', 'ag_advisor']);
  const farmScale = VALID_SCALES.has(body.farmScale) ? body.farmScale : (existing && existing.farmScale) || '';
  const signupSource = body.signupSource === 'popup' ? 'popup' : (existing && existing.signupSource) || 'tab';
  const soilZone = VALID_ZONES.has(body.soilZone) ? body.soilZone : (existing && existing.soilZone) || 'dark_brown';
  const operation = VALID_OPS.has(body.operation) ? body.operation : (existing && existing.operation) || 'mixed';
  const region = VALID_REGIONS.has(body.region)
    ? body.region
    : soilZone === 'brown'
      ? 'sw'
      : soilZone === 'black'
        ? 'ne_east'
        : 'central';
  const provider =
    authMethod === 'gmail' || email.endsWith('@gmail.com') || email.endsWith('@googlemail.com')
      ? 'gmail'
      : 'account';

  let passwordSalt = (existing && existing.passwordSalt) || null;
  let passwordHash = (existing && existing.passwordHash) || null;
  if (password.length >= 6) {
    passwordSalt = makeToken(16);
    passwordHash = await hashPassword(password, passwordSalt);
  }

  const now = new Date().toISOString();
  const record = {
    email,
    name: name || (existing && existing.name) || '',
    town: town || (existing && existing.town) || '',
    farmScale,
    signupSource,
    soilZone,
    operation,
    region,
    provider,
    authMethod: passwordHash ? 'account' : provider,
    passwordSalt,
    passwordHash,
    status: 'active',
    subscribedAt: (existing && existing.subscribedAt) || now,
    lastLoginAt: now,
    updatedAt: now,
    unsubscribeToken: (existing && existing.unsubscribeToken) || makeToken(18),
  };

  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  return jsonResponse({
    ok: true,
    isReturning: Boolean(existing && existing.status === 'active'),
    subscriber: {
      email: record.email,
      name: record.name,
      town: record.town,
      farmScale: record.farmScale,
      soilZone: record.soilZone,
      operation: record.operation,
      region: record.region,
      provider: record.provider,
      authMethod: record.authMethod,
      status: record.status,
      subscribedAt: record.subscribedAt,
      updatedAt: record.updatedAt,
    },
  });
}
