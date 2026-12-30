// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Shared Zero-Dependency Stripe Billing, Invoicing & Tax Helper (globalThis.BalerStripe).
// Uses native fetch + Web Crypto HMAC-SHA256 for Cloudflare Pages Workers compatibility.

(function (root) {
  'use strict';

  const STRIPE_API_BASE = 'https://api.stripe.com/v1';
  const DEFAULT_WEBHOOK_TOLERANCE_SEC = 300; // 5 minutes replay protection

  function isLivePaymentsEnabled(env) {
    return String((env && env.LIVE_PAYMENTS_ENABLED) || 'false').toLowerCase() === 'true';
  }

  function isStripeConfigured(env) {
    return Boolean(env && String(env.STRIPE_SECRET_KEY || '').trim());
  }

  function getSafeSiteOrigin(env) {
    const raw = String((env && env.PUBLIC_SITE_URL) || 'https://balertwine.ca').trim();
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' || u.protocol === 'http:') {
        return u.origin;
      }
    } catch {
      // Fallback to canonical domain
    }
    return 'https://balertwine.ca';
  }

  function encodeStripeForm(obj, prefix = '') {
    const pairs = [];
    if (obj === null || obj === undefined) return '';
    if (Array.isArray(obj)) {
      obj.forEach((item, idx) => {
        const key = prefix ? `${prefix}[${idx}]` : String(idx);
        const encoded = encodeStripeForm(item, key);
        if (encoded) pairs.push(encoded);
      });
    } else if (typeof obj === 'object') {
      Object.keys(obj).forEach((k) => {
        const val = obj[k];
        if (val === undefined || val === null) return;
        const key = prefix ? `${prefix}[${k}]` : k;
        const encoded = encodeStripeForm(val, key);
        if (encoded) pairs.push(encoded);
      });
    } else {
      const strVal = typeof obj === 'boolean' ? (obj ? 'true' : 'false') : String(obj);
      pairs.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(strVal)}`);
    }
    return pairs.join('&');
  }

  async function stripeApiRequest(env, method, path, params = null, opts = {}) {
    const apiKey = String((env && env.STRIPE_SECRET_KEY) || '').trim();
    if (!apiKey) {
      return { ok: false, status: 503, data: null, error: 'STRIPE_SECRET_KEY is not configured.' };
    }

    const upperMethod = String(method || 'GET').toUpperCase();
    const cleanPath = String(path || '').startsWith('/') ? path : `/${path}`;
    let url = `${STRIPE_API_BASE}${cleanPath}`;

    const headers = {
      Authorization: `Bearer ${apiKey}`,
    };
    if (opts.idempotencyKey) {
      headers['Idempotency-Key'] = String(opts.idempotencyKey);
    }
    if (opts.stripeVersion) {
      headers['Stripe-Version'] = String(opts.stripeVersion);
    }

    const init = { method: upperMethod, headers };
    const encoded = params ? encodeStripeForm(params) : '';
    if (encoded) {
      if (upperMethod === 'GET' || upperMethod === 'DELETE') {
        url += (url.includes('?') ? '&' : '?') + encoded;
      } else {
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        init.body = encoded;
      }
    }

    const fetchImpl = opts.fetchImpl || root.__BALER_STRIPE_FETCH__ || fetch;
    let res;
    try {
      res = await fetchImpl(url, init);
    } catch (err) {
      return {
        ok: false,
        status: 502,
        data: null,
        error: `Unable to reach Stripe API: ${(err && err.message) || 'network error'}`,
      };
    }

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      const msg = (data && data.error && data.error.message) || `Stripe API error (HTTP ${res.status}).`;
      return { ok: false, status: res.status, data, error: msg };
    }
    return { ok: true, status: res.status, data, error: null };
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  function bytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  async function computeStripeSignature(timestamp, rawBody, secret) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(String(secret)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const payload = `${timestamp}.${rawBody}`;
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
    return bytesToHex(new Uint8Array(sigBuf));
  }

  async function verifyStripeSignature(
    rawBody,
    sigHeader,
    secret,
    toleranceSec = DEFAULT_WEBHOOK_TOLERANCE_SEC,
    nowSec = null
  ) {
    const cleanSecret = String(secret || '').trim();
    if (!cleanSecret) {
      return { ok: false, error: 'Stripe webhook signing secret is not configured.' };
    }
    const header = String(sigHeader || '').trim();
    if (!header) {
      return { ok: false, error: 'Missing Stripe-Signature header.' };
    }

    let timestamp = null;
    const v1Sigs = [];
    header.split(',').forEach((part) => {
      const idx = part.indexOf('=');
      if (idx === -1) return;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k === 't' && /^\d+$/.test(v)) timestamp = Number(v);
      if (k === 'v1' && v) v1Sigs.push(v.toLowerCase());
    });

    if (!timestamp || !v1Sigs.length) {
      return { ok: false, error: 'Malformed Stripe-Signature header.' };
    }

    const currentSec = typeof nowSec === 'number' ? nowSec : Math.floor(Date.now() / 1000);
    if (toleranceSec > 0 && Math.abs(currentSec - timestamp) > toleranceSec) {
      return { ok: false, error: 'Stripe webhook signature timestamp outside tolerance window.' };
    }

    const expected = await computeStripeSignature(timestamp, String(rawBody || ''), cleanSecret);
    const matched = v1Sigs.some((sig) => constantTimeEqual(sig, expected));
    if (!matched) {
      return { ok: false, error: 'Invalid Stripe webhook signature.' };
    }

    return { ok: true, timestamp };
  }

  function resolvePriceIdForPlan(env, planId, interval = 'month') {
    if (!env) return '';
    const p = String(planId || '').trim().toLowerCase();
    const iv = String(interval || 'month').trim().toLowerCase();
    if (p === 'pro') {
      return String((iv === 'year' ? env.STRIPE_PRICE_PRO_ANNUAL : env.STRIPE_PRICE_PRO_MONTHLY) || '').trim();
    }
    if (p === 'business') {
      return String((iv === 'year' ? env.STRIPE_PRICE_BUSINESS_ANNUAL : env.STRIPE_PRICE_BUSINESS_MONTHLY) || '').trim();
    }
    return '';
  }

  function resolvePlanIdFromPrice(env, priceId, metadata = null) {
    const metaPlan = String((metadata && (metadata.planId || metadata.plan_id)) || '').trim().toLowerCase();
    if (metaPlan === 'pro' || metaPlan === 'business' || metaPlan === 'free') {
      return metaPlan;
    }
    const cleanPrice = String(priceId || '').trim();
    if (cleanPrice && env) {
      if (cleanPrice === env.STRIPE_PRICE_PRO_MONTHLY || cleanPrice === env.STRIPE_PRICE_PRO_ANNUAL) {
        return 'pro';
      }
      if (cleanPrice === env.STRIPE_PRICE_BUSINESS_MONTHLY || cleanPrice === env.STRIPE_PRICE_BUSINESS_ANNUAL) {
        return 'business';
      }
    }
    return null;
  }

  async function requireVerifiedSession(request, env) {
    if (!root.BalerSession || typeof root.BalerSession.extractSessionToken !== 'function') {
      return { ok: false, status: 500, error: 'Session verification module unavailable.' };
    }
    const token = root.BalerSession.extractSessionToken(request);
    if (!token) {
      return { ok: false, status: 401, error: 'Sign in with a verified Baler Twine session to manage billing.' };
    }
    const verified = await root.BalerSession.verifySessionToken(token, env);
    if (!verified || !verified.ok || !verified.email) {
      return { ok: false, status: 401, error: (verified && verified.error) || 'Invalid or expired session.' };
    }
    return { ok: true, email: verified.email, role: verified.role || 'producer' };
  }

  async function lookupStripeCustomerId(env, email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !env || !env.SUBSCRIBERS_KV) return '';
    const direct = await env.SUBSCRIBERS_KV.get(`stripe_cust:${cleanEmail}`);
    if (direct && String(direct).trim()) return String(direct).trim();
    const subRaw = await env.SUBSCRIBERS_KV.get(`plan:${cleanEmail}`);
    if (subRaw) {
      try {
        const rec = JSON.parse(subRaw);
        if (rec && rec.stripeCustomerId) return String(rec.stripeCustomerId).trim();
      } catch {
        // Ignore malformed KV record
      }
    }
    return '';
  }

  async function getOrCreateStripeCustomer(env, email, name = '', opts = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return { ok: false, status: 400, error: 'Customer email is required.' };
    }
    const existing = await lookupStripeCustomerId(env, cleanEmail);
    if (existing) {
      return { ok: true, customerId: existing, created: false };
    }

    const res = await stripeApiRequest(
      env,
      'POST',
      '/customers',
      {
        email: cleanEmail,
        name: name ? String(name).trim().slice(0, 120) : undefined,
        metadata: { source: 'balertwine', email: cleanEmail },
      },
      { idempotencyKey: `balertwine-cust-${cleanEmail}`, fetchImpl: opts.fetchImpl }
    );
    if (!res.ok || !res.data || !res.data.id) {
      return { ok: false, status: res.status || 502, error: res.error || 'Failed to create Stripe customer.' };
    }

    const customerId = String(res.data.id);
    if (env.SUBSCRIBERS_KV) {
      await env.SUBSCRIBERS_KV.put(`stripe_cust:${cleanEmail}`, customerId);
      await env.SUBSCRIBERS_KV.put(`stripe_email:${customerId}`, cleanEmail);
    }
    return { ok: true, customerId, created: true };
  }

  async function resolveEmailForStripeCustomer(env, customerId, fallbackEmail = '') {
    const direct = String(fallbackEmail || '').trim().toLowerCase();
    if (direct && direct.includes('@')) return direct;
    const cleanCust = String(customerId || '').trim();
    if (cleanCust && env && env.SUBSCRIBERS_KV) {
      const mapped = await env.SUBSCRIBERS_KV.get(`stripe_email:${cleanCust}`);
      if (mapped && String(mapped).includes('@')) return String(mapped).trim().toLowerCase();
    }
    return '';
  }

  async function syncSubscriptionRecordToKv(env, email, patch = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !env || !env.SUBSCRIBERS_KV) return null;

    let existing = {};
    const raw = await env.SUBSCRIBERS_KV.get(`plan:${cleanEmail}`);
    if (raw) {
      try {
        existing = JSON.parse(raw) || {};
      } catch {
        existing = {};
      }
    }

    const merged = {
      planId: 'free',
      status: 'active',
      ...existing,
      ...patch,
      email: cleanEmail,
      updatedAt: new Date().toISOString(),
    };

    await env.SUBSCRIBERS_KV.put(`plan:${cleanEmail}`, JSON.stringify(merged));
    if (merged.stripeCustomerId) {
      await env.SUBSCRIBERS_KV.put(`stripe_cust:${cleanEmail}`, String(merged.stripeCustomerId));
      await env.SUBSCRIBERS_KV.put(`stripe_email:${merged.stripeCustomerId}`, cleanEmail);
    }
    return merged;
  }

  root.BalerStripe = {
    STRIPE_API_BASE,
    DEFAULT_WEBHOOK_TOLERANCE_SEC,
    isLivePaymentsEnabled,
    isStripeConfigured,
    getSafeSiteOrigin,
    encodeStripeForm,
    stripeApiRequest,
    computeStripeSignature,
    verifyStripeSignature,
    resolvePriceIdForPlan,
    resolvePlanIdFromPrice,
    requireVerifiedSession,
    lookupStripeCustomerId,
    getOrCreateStripeCustomer,
    resolveEmailForStripeCustomer,
    syncSubscriptionRecordToKv,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
