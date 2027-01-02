// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/google-auth — Cryptographically verify Google Identity Services ID token & save subscriber to KV.

import './_session.js';

const GOOGLE_CLIENT_ID = '635729868191-91j47k3rt4cqsqfggf9b9o79hj1r7n0e.apps.googleusercontent.com';
const VALID_ZONES = new Set(['brown', 'dark_brown', 'black']);
const VALID_OPS = new Set(['mixed', 'grain', 'cattle']);
const VALID_SCALES = new Set(['under_1000', '1000_3000', '3000_7500', 'over_7500', 'cattle_ranch', 'ag_advisor']);
const VALID_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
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

function makeToken(len = 18) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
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

  const credential = String(body.credential || '').trim();
  if (!credential) {
    return jsonResponse({ ok: false, error: 'Missing Google sign-in token.' }, 400);
  }

  // Verify Google ID token with Google's official tokeninfo endpoint
  let info;
  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return jsonResponse({ ok: false, error: 'Google token verification failed. Please try again.' }, 401);
    }
    info = await verifyRes.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Unable to reach Google verification service.' }, 502);
  }

  const expectedClientId = (env.GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID).trim();
  if (info.aud !== expectedClientId) {
    return jsonResponse({ ok: false, error: 'Google token audience mismatch.' }, 401);
  }
  if (!VALID_ISSUERS.has(info.iss)) {
    return jsonResponse({ ok: false, error: 'Invalid Google token issuer.' }, 401);
  }
  if (String(info.email_verified) !== 'true') {
    return jsonResponse({ ok: false, error: 'Your Google email address must be verified.' }, 401);
  }
  const expSec = Number(info.exp || 0);
  if (expSec && expSec * 1000 < Date.now() - 30000) {
    return jsonResponse({ ok: false, error: 'Google sign-in session expired. Please click Sign in with Google again.' }, 401);
  }

  const email = String(info.email || '').trim().toLowerCase();
  if (!email) {
    return jsonResponse({ ok: false, error: 'Google account did not return an email address.' }, 400);
  }

  const key = `sub:${email}`;
  const existingRaw = await env.SUBSCRIBERS_KV.get(key);
  let existing = null;
  if (existingRaw) {
    try { existing = JSON.parse(existingRaw); } catch { existing = null; }
  }

  const VALID_REGIONS = new Set(['sw', 'central', 'south_central', 'ne_east']);
  const allowProfileEdit = !existing || body.onboardingEdit === true || body.updateProfile === true;
  const googleName = String(info.name || info.given_name || '').trim().slice(0, 80);
  const googlePicture = String(info.picture || '').trim().slice(0, 300);
  const soilZone = allowProfileEdit && VALID_ZONES.has(body.soilZone)
    ? body.soilZone
    : (existing && existing.soilZone) || 'dark_brown';
  const operation = allowProfileEdit && VALID_OPS.has(body.operation)
    ? body.operation
    : (existing && existing.operation) || 'mixed';
  const farmScale = allowProfileEdit && VALID_SCALES.has(body.farmScale)
    ? body.farmScale
    : (existing && existing.farmScale) || '';
  const town = (allowProfileEdit ? String(body.town || '').trim().slice(0, 80) : '') || (existing && existing.town) || '';
  const region = allowProfileEdit && VALID_REGIONS.has(body.region)
    ? body.region
    : (!allowProfileEdit && existing && existing.region)
      ? existing.region
      : (soilZone === 'brown' ? 'sw' : soilZone === 'black' ? 'ne_east' : 'central');
  const signupSource = body.signupSource || (existing && existing.signupSource) || 'google_onetap';
  const rawReferredBy = String(body.referredBy || '').replace(/[^a-zA-Z0-9_-]/g, '').trim().slice(0, 24);
  const referredBy = (existing && existing.referredBy) || rawReferredBy || '';

  const now = new Date().toISOString();
  const clientIp = globalThis.BalerSession?.getClientIp?.(request)
    || String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
  const consentTextVersion = String(body.consentTextVersion || CONSENT_TEXT_VERSION).trim().slice(0, 48);

  const hasNewsletterInput = body.newsletterOptIn !== undefined || body.consent !== undefined;
  const newsletterOptIn = hasNewsletterInput
    ? (body.newsletterOptIn === true || body.consent === true)
    : (existing
      ? (existing.status === 'unsubscribed'
        ? false
        : (existing.newsletterOptIn !== undefined ? Boolean(existing.newsletterOptIn) : existing.status === 'active'))
      : false);
  const status = hasNewsletterInput
    ? (newsletterOptIn ? 'active' : (existing && existing.status === 'unsubscribed' ? 'unsubscribed' : 'account_only'))
    : ((existing && existing.status) ? existing.status : (newsletterOptIn ? 'active' : 'account_only'));

  const weeklyEmailConsentAt = newsletterOptIn
    ? ((existing && (existing.weeklyEmailConsentAt || existing.newsletterConsentedAt)) || now)
    : null;
  const newsletterConsentedAt = weeklyEmailConsentAt;
  const priceAlertsOptIn = Boolean(existing && existing.priceAlertsOptIn);
  const agroAlertsOptIn = Boolean(existing && existing.agroAlertsOptIn);
  const smsOptIn = Boolean(existing && existing.smsOptIn);
  const priceAlertsConsentAt = (existing && existing.priceAlertsConsentAt) || null;
  const agroAlertsConsentAt = (existing && existing.agroAlertsConsentAt) || null;
  const smsConsentAt = (existing && existing.smsConsentAt) || null;

  const consentAudit = {
    weeklyEmailConsentAt,
    priceAlertsConsentAt,
    smsConsentAt,
    agroAlertsConsentAt,
    consentTextVersion,
    source: signupSource,
    ip: clientIp,
    updatedAt: now,
  };

  const prevWeekly = existing
    ? (existing.status === 'unsubscribed'
      ? false
      : (existing.newsletterOptIn !== undefined ? Boolean(existing.newsletterOptIn) : existing.status === 'active'))
    : false;
  const consentLog = Array.isArray(existing?.consentLog) ? existing.consentLog.slice(-19) : [];
  if (!prevWeekly && newsletterOptIn) {
    consentLog.push({
      action: 'opt_in',
      scopes: ['weekly_email'],
      at: now,
      consentTextVersion,
      source: signupSource,
      ip: clientIp,
    });
  } else if (prevWeekly && !newsletterOptIn) {
    consentLog.push({
      action: 'opt_out',
      scopes: ['weekly_email'],
      at: now,
      consentTextVersion,
      source: signupSource,
      ip: clientIp,
    });
  }
  const boundedConsentLog = consentLog.slice(-20);

  const profileCompleted = body.profileCompleted !== undefined
    ? Boolean(body.profileCompleted)
    : Boolean(existing && (existing.profileCompleted || existing.farmScale || existing.town));

  const record = {
    email,
    name: (existing && existing.name) || googleName,
    picture: googlePicture || (existing && existing.picture) || '',
    googleSub: String(info.sub || (existing && existing.googleSub) || ''),
    verified: true,
    town,
    phone: (existing && existing.phone) || '',
    smsCarrier: (existing && existing.smsCarrier) || 'none',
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
    farmScale,
    profileCompleted,
    signupSource,
    soilZone,
    operation,
    region,
    provider: 'google',
    authMethod: 'google_oauth',
    passwordSalt: (existing && existing.passwordSalt) || null,
    passwordHash: (existing && existing.passwordHash) || null,
    status,
    referredBy,
    subscribedAt: (existing && existing.subscribedAt) || now,
    lastLoginAt: now,
    updatedAt: now,
    unsubscribeToken: (existing && existing.unsubscribeToken) || makeToken(18),
  };

  await env.SUBSCRIBERS_KV.put(key, JSON.stringify(record));

  let sessionToken = '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (!globalThis.BalerSession || typeof globalThis.BalerSession.issueSessionToken !== 'function') {
    return jsonResponse({ ok: false, error: 'Sign-in session service is temporarily unavailable. Please try again.' }, 503);
  }
  sessionToken = await globalThis.BalerSession.issueSessionToken(record.email, env, 'producer');
  if (!sessionToken) {
    return jsonResponse({ ok: false, error: 'Sign-in session service is temporarily unavailable. Please try again.' }, 503);
  }
  headers['Set-Cookie'] = globalThis.BalerSession.buildSessionCookie(sessionToken);

  return new Response(JSON.stringify({
    ok: true,
    isNewUser: !existing,
    needsProfileSetup: !profileCompleted,
    sessionToken: sessionToken || undefined,
    subscriber: {
      email: record.email,
      name: record.name,
      picture: record.picture,
      verified: true,
      town: record.town,
      phone: record.phone,
      smsCarrier: record.smsCarrier,
      priceAlertsOptIn: record.priceAlertsOptIn,
      agroAlertsOptIn: record.agroAlertsOptIn,
      smsOptIn: record.smsOptIn,
      newsletterOptIn: record.newsletterOptIn,
      weeklyEmailConsentAt: record.weeklyEmailConsentAt,
      consentTextVersion: record.consentTextVersion,
      farmScale: record.farmScale,
      profileCompleted: record.profileCompleted,
      soilZone: record.soilZone,
      operation: record.operation,
      region: record.region,
      provider: 'google',
      authMethod: 'google_oauth',
      status: record.status,
      subscribedAt: record.subscribedAt,
      updatedAt: record.updatedAt,
    },
  }), { status: 200, headers });
}
