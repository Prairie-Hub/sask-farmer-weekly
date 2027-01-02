// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// Cloudflare Pages Edge Middleware:
// 1. Permanently redirect legacy pages.dev and www hostnames to https://balertwine.ca/
// 2. Enforce mandatory server-side authentication on /, /index.html, /data/*, protected /api/*, and app JS bundles
// 3. Keep legal pages (/privacy/, /terms/, /refunds/, /copyright/, /accessibility/) and 118 SEO preview pages public

import './api/_session.js';
import './api/_stripe.js';

const PUBLIC_API_ROUTES = new Set([
  '/api/login',
  '/api/subscribe',
  '/api/google-auth',
  '/api/logout',
  '/api/session',
  '/api/unsubscribe',
  '/api/stripe-webhook',
]);

const PUBLIC_PAGE_PREFIXES = [
  '/terms',
  '/privacy',
  '/refunds',
  '/copyright',
  '/accessibility',
  '/markets',
  '/inputs',
  '/grants',
  '/weather',
  '/issues',
  '/tools',
  '/carryover',
  '/varieties',
];

const PUBLIC_EXACT_ASSETS = new Set([
  '/login.html',
  '/styles.css',
  '/modern-prairie.css',
  '/favicon.ico',
  '/manifest.webmanifest',
  '/sw.js',
  '/robots.txt',
  '/sitemap.xml',
  '/rss.xml',
  '/google0f2696c92750283a.html',
  '/LICENSE',
]);

function isPublicPagePath(pathname) {
  for (const prefix of PUBLIC_PAGE_PREFIXES) {
    if (pathname === prefix || pathname === `${prefix}/` || pathname.startsWith(`${prefix}/`)) {
      return true;
    }
  }
  return false;
}

function isLoginPath(pathname) {
  return pathname === '/login' || pathname === '/login/' || pathname === '/login.html';
}

function isAppEntryPath(pathname) {
  return pathname === '/' || pathname === '/index.html';
}

function isPublicAsset(pathname) {
  if (PUBLIC_EXACT_ASSETS.has(pathname)) return true;
  if (pathname.startsWith('/assets/')) return true;
  return false;
}

async function isAuthenticated(request, env) {
  const sess = globalThis.BalerSession;
  if (!sess || typeof sess.extractSessionToken !== 'function' || typeof sess.verifySessionToken !== 'function') {
    return false;
  }
  const token = sess.extractSessionToken(request);
  if (!token) return false;
  try {
    const verified = await sess.verifySessionToken(token, env);
    return Boolean(verified && verified.ok && verified.email);
  } catch {
    return false;
  }
}

function withSecurityHeaders(response, url, extra = {}) {
  const headers = new Headers(response.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  headers.set('Content-Security-Policy', "default-src 'self' https:; script-src 'self' 'unsafe-inline' https://accounts.google.com https://apis.google.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; img-src 'self' data: blob: https:; font-src 'self' https://fonts.gstatic.com data:; connect-src 'self' https://www.bankofcanada.ca https://api.weather.gc.ca https://api.open-meteo.com https://api.rainviewer.com https://geo.weather.gc.ca https://gibs.earthdata.nasa.gov https://basemap.nationalmap.gov https://maps-cartes.services.geo.ca https://tile.openstreetmap.org https://accounts.google.com https://oauth2.googleapis.com https://cloudflareinsights.com https://static.cloudflareinsights.com; frame-src 'self' https://accounts.google.com; base-uri 'self'; form-action 'self'");

  if (url.hostname.endsWith('.pages.dev')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonUnauthorized(url, message) {
  return withSecurityHeaders(
    new Response(
      JSON.stringify({ ok: false, authRequired: true, error: message }),
      {
        status: 401,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    ),
    url,
    {
      'Cache-Control': 'private, no-store',
      'Vary': 'Cookie',
    }
  );
}

async function serveLoginGate(url, env) {
  const gateHeaders = {
    'Cache-Control': 'private, no-store',
    'Vary': 'Cookie',
    'X-Baler-Auth-Gate': 'required',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  };
  if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
    const assetRes = await env.ASSETS.fetch(new Request(new URL('/login.html', url.origin).toString(), { method: 'GET' }));
    if (assetRes && assetRes.status === 200) {
      return withSecurityHeaders(assetRes, url, {
        ...gateHeaders,
        'Content-Type': 'text/html; charset=utf-8',
      });
    }
  }
  const fallback = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign In Required | Baler Twine</title></head><body style="font-family:system-ui,sans-serif;background:#101a15;color:#f3f7f4;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;"><main style="max-width:420px;text-align:center;"><h1>Sign In Required</h1><p>Please sign in with Google or your Baler Twine account to access Baler Twine.</p><p><a href="/privacy/" style="color:#7ae2a8;">Privacy Policy</a> &middot; <a href="/terms/" style="color:#7ae2a8;">Terms of Use</a></p></main></body></html>`;
  return withSecurityHeaders(
    new Response(fallback, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }),
    url,
    gateHeaders
  );
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  // 1. Canonical hostname redirect
  if (url.hostname === 'baler-twine.pages.dev' || url.hostname === 'www.balertwine.ca') {
    const target = `https://balertwine.ca${url.pathname}${url.search}`;
    return Response.redirect(target, 301);
  }

  // 2. Protected /api/* routes
  if (pathname.startsWith('/api/')) {
    if (PUBLIC_API_ROUTES.has(pathname) || request.method === 'OPTIONS') {
      const response = await context.next();
      return withSecurityHeaders(response, url, { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' });
    }
    if (!(await isAuthenticated(request, env))) {
      return jsonUnauthorized(url, 'Sign in required. Please sign in with Google or your Baler Twine account.');
    }
    const response = await context.next();
    return withSecurityHeaders(response, url, { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' });
  }

  // 3. Protected /data/* datasets
  if (pathname.startsWith('/data/')) {
    if (!(await isAuthenticated(request, env))) {
      return jsonUnauthorized(url, 'Sign in required to access Baler Twine datasets.');
    }
    const response = await context.next();
    return withSecurityHeaders(response, url, { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' });
  }

  // 4. Main App Entry (/ or /index.html)
  if (isAppEntryPath(pathname)) {
    if (await isAuthenticated(request, env)) {
      const response = await context.next();
      return withSecurityHeaders(response, url, {
        'Cache-Control': 'private, no-store',
        'Vary': 'Cookie',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      });
    }
    return serveLoginGate(url, env);
  }

  // 5. Login Gate route (/login, /login/, /login.html)
  if (isLoginPath(pathname)) {
    if (request.method === 'GET' && (await isAuthenticated(request, env))) {
      return withSecurityHeaders(
        Response.redirect(new URL('/', url.origin).toString(), 302),
        url,
        { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' }
      );
    }
    return serveLoginGate(url, env);
  }

  // 6. Public Legal pages, 118 SEO preview pages & public static assets
  if (isPublicAsset(pathname) || isPublicPagePath(pathname)) {
    const response = await context.next();
    return withSecurityHeaders(response, url);
  }

  // 7. All other app scripts/modules (/app.js, /modern-prairie.js, /lib/*, /src/*, etc.)
  if (!(await isAuthenticated(request, env))) {
    const accept = String(request.headers.get('Accept') || '').toLowerCase();
    if (request.method === 'GET' && accept.includes('text/html')) {
      return serveLoginGate(url, env);
    }
    return jsonUnauthorized(url, 'Sign in required. Please sign in with Google or your Baler Twine account.');
  }

  const response = await context.next();
  return withSecurityHeaders(response, url, {
    'Cache-Control': 'private, no-store',
    'Vary': 'Cookie',
  });
}
