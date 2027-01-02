// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/subscribe — Create or update a Baler Twine account (Gmail or Email + Password) in Cloudflare KV.

import './_session.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const VALID_ZONES = new Set(['brown', 'dark_brown', 'black']);
const VALID_OPS = new Set(['mixed', 'grain', 'cattle']);
const VALID_REGIONS = new Set(['sw', 'central', 'south_central', 'ne_east']);
const CONSENT_TEXT_VERSION = 'casl-v2-2027-01';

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

async function makeReferralCode(email) {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(String(email || '').trim().toLowerCase()));
  return `bt_${toHex(new Uint8Array(digest)).slice(0, 6)}`;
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
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin signup requests are not allowed.' }, 403);
  }
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: false, error: 'Subscriber storage is not configured.' }, 503);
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

  const email = String(body.email || '').trim().toLowerCase();
  if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }

  const authMethod = body.authMethod === 'account' ? 'account' : 'gmail';
  const password = String(body.password || '');
  const isPrefsUpdate = Boolean(body.updateOnly);

  const key = `sub:${email}`;
  const existingRaw = await env.SUBSCRIBERS_KV.get(key);
  let existing = null;
  if (existingRaw) {
    try { existing = JSON.parse(existingRaw); } catch { existing = null; }
  }

  // Verify signed session if present
  let verifiedSessionEmail = '';
  if (globalThis.BalerSession && typeof globalThis.BalerSession.extractSessionToken === 'function') {
    const tok = globalThis.BalerSession.extractSessionToken(request);
    if (tok) {
      const check = await globalThis.BalerSession.verifySessionToken(tok, env);
      if (check && check.ok && check.email) {
        verifiedSessionEmail = String(check.email).toLowerCase();
      }
    }
  }

  if (isPrefsUpdate) {
    if (!verifiedSessionEmail || verifiedSessionEmail !== email) {
      return jsonResponse({ ok: false, error: 'Please sign in again to update your account preferences.' }, 401);
    }
  } else if (existing) {
    // Never allow unauthenticated overwrite of an existing account or its password
    if (!verifiedSessionEmail || verifiedSessionEmail !== email) {
      return jsonResponse({
        ok: false,
        accountExists: true,
        needsGoogleAuth: existing.authMethod === 'google_oauth',
        error: existing.authMethod === 'google_oauth'
          ? 'An account already exists for that email via Google Sign-In. Please switch to Sign In and use "Continue with Google".'
          : 'An account already exists for that email. Please switch to Sign In.',
      }, 409);
    }
  } else {
    // Never allow passwordless gmail signups to create an account or mint a session cookie
    if (authMethod !== 'account') {
      return jsonResponse({
        ok: false,
        needsGoogleAuth: true,
        error: 'To sign up with Google/Gmail, please click "Continue with Google". Or choose Email & Password (8+ characters).',
      }, 400);
    }
    // Per-IP daily cap for brand-new account signups (skipped on local unit tests)
    const clientIp = (globalThis.BalerSession && typeof globalThis.BalerSession.getClientIp === 'function')
      ? globalThis.BalerSession.getClientIp(request)
      : String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
    if (clientIp !== 'local') {
      const day = new Date().toISOString().slice(0, 10);
      const signupKey = `ratelimit:signup_ip:${clientIp}:${day}`;
      const signupCount = Number(await env.SUBSCRIBERS_KV.get(signupKey)) || 0;
      if (signupCount >= 10) {
        return jsonResponse({ ok: false, error: 'Too many account signups from this network today. Please try again tomorrow.' }, 429);
      }
      try {
        await env.SUBSCRIBERS_KV.put(signupKey, String(signupCount + 1), { expirationTtl: 172800 });
      } catch { /* non-fatal */ }
    }
  }

  if (!isPrefsUpdate && authMethod === 'account') {
    if ((!existing && password.length < 8) || (password.length > 0 && password.length < 8)) {
      return jsonResponse({ ok: false, error: 'Password must be at least 8 characters.' }, 400);
    }
  } else if (password.length > 0 && password.length < 8) {
    return jsonResponse({ ok: false, error: 'Password must be at least 8 characters.' }, 400);
  }

  const hasNewsletterInput = body.newsletterOptIn !== undefined || body.consent !== undefined;
  const newsletterOptIn = hasNewsletterInput
    ? (body.newsletterOptIn === true || body.consent === true)
    : (existing
      ? (existing.status === 'unsubscribed'
        ? false
        : (existing.newsletterOptIn !== undefined ? Boolean(existing.newsletterOptIn) : existing.status === 'active'))
      : false);

  const name = String(body.name || '').trim().slice(0, 80);
  const town = String(body.town || '').trim().slice(0, 80);
  const VALID_SCALES = new Set(['under_1000', '1000_3000', '3000_7500', 'over_7500', 'cattle_ranch', 'ag_advisor']);
  const farmScale = VALID_SCALES.has(body.farmScale) ? body.farmScale : (existing && existing.farmScale) || '';
  const VALID_SOURCES = new Set(['popup', 'gate', 'google_setup', 'tab']);
  const signupSource = VALID_SOURCES.has(body.signupSource) ? body.signupSource : ((existing && existing.signupSource) || 'tab');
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
  // Only set password hash for a brand-new account or an already-verified session owner
  if (password.length >= 8 && (!existing || verifiedSessionEmail === email)) {
    passwordSalt = makeToken(16);
    passwordHash = await hashPassword(password, passwordSalt);
  }

  const rawPhone = String(body.phone != null ? body.phone : ((existing && existing.phone) || '')).replace(/\D/g, '');
  const phone = rawPhone.length === 11 && rawPhone.startsWith('1')
    ? rawPhone.slice(1)
    : (rawPhone.length === 10 ? rawPhone : (rawPhone.length === 0 ? '' : ((existing && existing.phone) || '')));
  const VALID_CARRIERS = new Set(['none', 'sasktel', 'telus', 'bell', 'rogers', 'koodo', 'virgin', 'fido', 'freedom']);
  const rawCarrier = String(body.smsCarrier != null ? body.smsCarrier : ((existing && existing.smsCarrier) || 'none')).trim().toLowerCase();
  const smsCarrier = VALID_CARRIERS.has(rawCarrier) ? rawCarrier : 'none';
  const priceAlertsOptIn = body.priceAlertsOptIn != null
    ? Boolean(body.priceAlertsOptIn)
    : (Boolean(body.priceAlert) || Boolean(existing && existing.priceAlertsOptIn));
  const agroAlertsOptIn = body.agroAlertsOptIn != null
    ? Boolean(body.agroAlertsOptIn)
    : Boolean(existing && existing.agroAlertsOptIn);
  const smsOptIn = Boolean(
    phone
    && smsCarrier !== 'none'
    && (body.smsConsent === true || (body.smsConsent === undefined && (priceAlertsOptIn || agroAlertsOptIn)))
  );
  const prevTargets = (existing && Array.isArray(existing.priceTargets)) ? existing.priceTargets : [];
  let priceTargets = prevTargets.slice(-9);
  if (body.priceAlert && typeof body.priceAlert === 'object') {
    const comm = String(body.priceAlert.commodity || '').trim().slice(0, 48);
    const tgt = Number(body.priceAlert.targetPrice);
    const unit = String(body.priceAlert.unit || 'CAD/bu').trim().slice(0, 16);
    if (comm && Number.isFinite(tgt) && tgt > 0 && tgt < 10000) {
      priceTargets = priceTargets.filter((p) => String(p.commodity || '').toLowerCase() !== comm.toLowerCase());
      priceTargets.push({ commodity: comm, targetPrice: Math.round(tgt * 100) / 100, unit, createdAt: new Date().toISOString() });
    }
  } else {
    priceTargets = prevTargets.slice(-10);
  }

  const rawReferredBy = String(body.referredBy || '').replace(/[^a-zA-Z0-9_-]/g, '').trim().slice(0, 24);
  const referredBy = rawReferredBy || (existing && existing.referredBy) || '';
  const referralCode = (existing && existing.referralCode) || await makeReferralCode(email);

  const clientIp = globalThis.BalerSession?.getClientIp?.(request)
    || String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
  const consentTextVersion = String(body.consentTextVersion || CONSENT_TEXT_VERSION).trim().slice(0, 48);
  const consentSource = isPrefsUpdate
    ? String(body.consentSource || 'prefs_update').trim().slice(0, 48)
    : signupSource;

  const now = new Date().toISOString();
  const nextStatus = hasNewsletterInput
    ? (newsletterOptIn ? 'active' : (existing && existing.status === 'unsubscribed' ? 'unsubscribed' : 'account_only'))
    : (existing ? (existing.status || 'account_only') : 'account_only');

  const weeklyEmailConsentAt = newsletterOptIn
    ? ((existing && (existing.weeklyEmailConsentAt || existing.newsletterConsentedAt)) || now)
    : null;
  const newsletterConsentedAt = weeklyEmailConsentAt;
  const priceAlertsConsentAt = priceAlertsOptIn
    ? ((existing && existing.priceAlertsConsentAt) || now)
    : null;
  const agroAlertsConsentAt = agroAlertsOptIn
    ? ((existing && existing.agroAlertsConsentAt) || now)
    : null;
  const smsConsentAt = smsOptIn
    ? ((existing && existing.smsConsentAt) || now)
    : null;

  const consentAudit = {
    weeklyEmailConsentAt,
    priceAlertsConsentAt,
    smsConsentAt,
    agroAlertsConsentAt,
    consentTextVersion,
    source: consentSource,
    ip: clientIp,
    updatedAt: now,
  };

  const prevWeekly = existing
    ? (existing.status === 'unsubscribed'
      ? false
      : (existing.newsletterOptIn !== undefined ? Boolean(existing.newsletterOptIn) : existing.status === 'active'))
    : false;
  const prevPrice = Boolean(existing && existing.priceAlertsOptIn);
  const prevAgro = Boolean(existing && existing.agroAlertsOptIn);
  const prevSms = Boolean(existing && existing.smsOptIn);

  const optInScopes = [];
  const optOutScopes = [];
  if (!prevWeekly && newsletterOptIn) optInScopes.push('weekly_email');
  if (prevWeekly && !newsletterOptIn) optOutScopes.push('weekly_email');
  if (!prevPrice && priceAlertsOptIn) optInScopes.push('price_alerts');
  if (prevPrice && !priceAlertsOptIn) optOutScopes.push('price_alerts');
  if (!prevAgro && agroAlertsOptIn) optInScopes.push('agro_alerts');
  if (prevAgro && !agroAlertsOptIn) optOutScopes.push('agro_alerts');
  if (!prevSms && smsOptIn) optInScopes.push('sms');
  if (prevSms && !smsOptIn) optOutScopes.push('sms');

  const consentLog = Array.isArray(existing?.consentLog) ? existing.consentLog.slice(-19) : [];
  if (optInScopes.length) {
    consentLog.push({
      action: 'opt_in',
      scopes: optInScopes,
      at: now,
      consentTextVersion,
      source: consentSource,
      ip: clientIp,
    });
  }
  if (optOutScopes.length) {
    consentLog.push({
      action: 'opt_out',
      scopes: optOutScopes,
      at: now,
      consentTextVersion,
      source: consentSource,
      ip: clientIp,
    });
  }
  const boundedConsentLog = consentLog.slice(-20);

  const profileCompleted = body.profileCompleted !== undefined
    ? Boolean(body.profileCompleted)
    : (Boolean(existing && existing.profileCompleted) || Boolean(farmScale || town));

  const record = {
    email,
    name: name || (existing && existing.name) || '',
    picture: (existing && existing.picture) || '',
    googleSub: (existing && existing.googleSub) || '',
    verified: Boolean(existing && existing.verified),
    town: town || (existing && existing.town) || '',
    phone,
    smsCarrier,
    priceAlertsOptIn,
    agroAlertsOptIn,
    smsOptIn,
    newsletterOptIn,
    newsletterConsentedAt,
    weeklyEmailConsentAt,
    priceAlertsConsentAt,
    agroAlertsConsentAt,
    smsConsentAt,
    consentTextVersion,
    consentAudit,
    consentLog: boundedConsentLog,
    priceTargets,
    farmScale,
    profileCompleted,
    signupSource,
    soilZone,
    operation,
    region,
    provider: (existing && existing.provider === 'google') ? 'google' : provider,
    authMethod: (existing && existing.authMethod === 'google_oauth') ? 'google_oauth' : (passwordHash ? 'account' : provider),
    passwordSalt,
    passwordHash,
    status: nextStatus,
    referralCode,
    referredBy,
    subscribedAt: (existing && existing.subscribedAt) || now,
    lastLoginAt: now,
    updatedAt: now,
    unsubscribeToken: (existing && existing.unsubscribeToken) || makeToken(18),
  };

  let sessionToken = '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (globalThis.BalerSession && typeof globalThis.BalerSession.issueSessionToken === 'function') {
    sessionToken = await globalThis.BalerSession.issueSessionToken(record.email, env, 'producer');
  }
  if (!sessionToken) {
    return jsonResponse({ ok: false, error: 'Sign-in session service is temporarily unavailable. Please try again.' }, 500);
  }
  headers['Set-Cookie'] = globalThis.BalerSession.buildSessionCookie(sessionToken);

  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  return new Response(JSON.stringify({
    ok: true,
    isReturning: Boolean(existing && (existing.status === 'active' || existing.status === 'account_only')),
    sessionToken: sessionToken || undefined,
    referralCode: record.referralCode,
    subscriber: {
      email: record.email,
      name: record.name,
      picture: record.picture,
      verified: record.verified,
      town: record.town,
      phone: record.phone,
      smsCarrier: record.smsCarrier,
      priceAlertsOptIn: record.priceAlertsOptIn,
      agroAlertsOptIn: record.agroAlertsOptIn,
      smsOptIn: record.smsOptIn,
      newsletterOptIn: record.newsletterOptIn,
      weeklyEmailConsentAt: record.weeklyEmailConsentAt,
      priceAlertsConsentAt: record.priceAlertsConsentAt,
      agroAlertsConsentAt: record.agroAlertsConsentAt,
      smsConsentAt: record.smsConsentAt,
      consentTextVersion: record.consentTextVersion,
      farmScale: record.farmScale,
      profileCompleted: record.profileCompleted,
      soilZone: record.soilZone,
      operation: record.operation,
      region: record.region,
      provider: record.provider,
      authMethod: record.authMethod,
      status: record.status,
      referralCode: record.referralCode,
      referredBy: record.referredBy,
      subscribedAt: record.subscribedAt,
      updatedAt: record.updatedAt,
    },
  }), { status: 200, headers });
}
