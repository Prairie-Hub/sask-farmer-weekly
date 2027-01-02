// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Shared Web-Crypto HMAC-SHA256 Signed Session Utility (globalThis.BalerSession).
// Protects commercially sensitive farm profiles & admin actions against header spoofing.

(function (root) {
  'use strict';

  const COOKIE_NAME = 'baler_session';
  const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

  function toBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function fromBase64Url(str) {
    const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  function resolveSecret(env) {
    const s = String((env && env.SESSION_SECRET) || '').trim();
    return s.length >= 16 ? s : '';
  }

  async function hmacSign(data, secret) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
    return toBase64Url(new Uint8Array(sig));
  }

  async function issueSessionToken(email, env, role = 'producer', ttlSeconds = DEFAULT_TTL_SECONDS) {
    const secret = resolveSecret(env);
    if (!secret) return '';
    const normEmail = String(email || '').trim().toLowerCase();
    let nowMs = Date.now();
    let nowSec = Math.floor(nowMs / 1000);
    if (normEmail && env && env.SUBSCRIBERS_KV && typeof env.SUBSCRIBERS_KV.get === 'function') {
      try {
        const revokedAt = await env.SUBSCRIBERS_KV.get(`revoked:${normEmail}`);
        if (revokedAt != null && revokedAt !== '') {
          const revokedNum = Number(revokedAt);
          if (revokedNum > 1e12 && nowMs <= revokedNum) {
            nowMs = revokedNum + 1;
            nowSec = Math.floor(nowMs / 1000);
          } else if (revokedNum > 0 && revokedNum <= 1e12) {
            nowSec = Math.max(nowSec, revokedNum + 1);
            nowMs = Math.max(nowMs, nowSec * 1000);
          }
        }
      } catch {
        // Non-fatal if KV lookup fails transiently
      }
    }
    const payload = {
      sub: normEmail,
      role: String(role || 'producer'),
      iat: nowSec,
      iatMs: nowMs,
      exp: nowSec + ttlSeconds,
    };
    const enc = new TextEncoder();
    const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
    const sigB64 = await hmacSign(payloadB64, secret);
    return `${payloadB64}.${sigB64}`;
  }

  async function verifySessionToken(token, env) {
    const secret = resolveSecret(env);
    if (!secret) {
      return { ok: false, error: 'Session signing secret is not configured.' };
    }
    const raw = String(token || '').trim();
    const parts = raw.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { ok: false, error: 'Malformed session token.' };
    }
    const [payloadB64, providedSig] = parts;
    const expectedSig = await hmacSign(payloadB64, secret);
    if (!constantTimeEqual(providedSig, expectedSig)) {
      return { ok: false, error: 'Invalid session signature.' };
    }
    let payload;
    try {
      const dec = new TextDecoder();
      payload = JSON.parse(dec.decode(fromBase64Url(payloadB64)));
    } catch {
      return { ok: false, error: 'Corrupt session payload.' };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const email = String(payload.sub).toLowerCase();
    if (!email || !payload.exp || payload.exp < nowSec) {
      return { ok: false, error: 'Session expired. Please sign in again.' };
    }
    if (env && env.SUBSCRIBERS_KV && typeof env.SUBSCRIBERS_KV.get === 'function') {
      try {
        const revokedAt = await env.SUBSCRIBERS_KV.get(`revoked:${email}`);
        if (revokedAt != null && revokedAt !== '') {
          const revokedNum = Number(revokedAt);
          if (revokedNum > 1e12) {
            const tokenIatMs = payload.iatMs != null ? Number(payload.iatMs) : Number(payload.iat || 0) * 1000;
            if (tokenIatMs <= revokedNum) {
              return { ok: false, error: 'Session revoked. Please sign in again.' };
            }
          } else if (Number(payload.iat || 0) <= revokedNum) {
            return { ok: false, error: 'Session revoked. Please sign in again.' };
          }
        }
      } catch {
        // Non-fatal if KV lookup fails transiently
      }
    }
    return { ok: true, email, role: payload.role || 'producer', iat: payload.iat, iatMs: payload.iatMs, exp: payload.exp };
  }

  async function revokeUserSessions(email, env) {
    const normEmail = String(email || '').trim().toLowerCase();
    if (!normEmail || !env || !env.SUBSCRIBERS_KV || typeof env.SUBSCRIBERS_KV.put !== 'function') {
      return false;
    }
    try {
      await env.SUBSCRIBERS_KV.put(
        `revoked:${normEmail}`,
        String(Date.now()),
        { expirationTtl: DEFAULT_TTL_SECONDS }
      );
      return true;
    } catch {
      return false;
    }
  }

  function extractSessionToken(request) {
    if (!request || !request.headers) return '';
    const hdr = String(request.headers.get('X-Baler-Session') || '').trim();
    if (hdr) return hdr;
    const auth = String(request.headers.get('Authorization') || '').trim();
    if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
    const cookie = String(request.headers.get('Cookie') || '');
    const m = cookie.match(/(?:^|;\s*)baler_session=([^;\s]+)/);
    if (!m) return '';
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return '';
    }
  }

  function buildSessionCookie(token, maxAgeSeconds = DEFAULT_TTL_SECONDS) {
    return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
  }

  function getClientIp(request) {
    if (!request || !request.headers) return 'local';
    const cfIp = String(request.headers.get('CF-Connecting-IP') || '').trim();
    if (cfIp) return cfIp.slice(0, 64);
    const xff = String(request.headers.get('X-Forwarded-For') || '').split(',')[0].trim();
    if (xff) return xff.slice(0, 64);
    return 'local';
  }

  function isAllowedOrigin(request) {
    if (!request || !request.headers) return true;
    const origin = String(request.headers.get('Origin') || '').trim();
    if (!origin) return true;
    try {
      const u = new URL(origin);
      const h = u.hostname.toLowerCase();
      if (u.protocol === 'https:' && (h === 'balertwine.ca' || h === 'www.balertwine.ca' || h.endsWith('.baler-twine.pages.dev') || h === 'baler-twine.pages.dev')) {
        return true;
      }
      if ((u.protocol === 'http:' || u.protocol === 'https:') && (h === 'localhost' || h === '127.0.0.1')) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  root.BalerSession = {
    COOKIE_NAME,
    issueSessionToken,
    verifySessionToken,
    revokeUserSessions,
    extractSessionToken,
    buildSessionCookie,
    getClientIp,
    isAllowedOrigin,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
