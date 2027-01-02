// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// Permanently redirect legacy pages.dev and www hostnames to https://balertwine.ca/

import './api/_session.js';
import './api/_stripe.js';

export async function onRequest(context) {
  const url = new URL(context.request.url);

  if (url.hostname === 'baler-twine.pages.dev' || url.hostname === 'www.balertwine.ca') {
    const target = `https://balertwine.ca${url.pathname}${url.search}`;
    return Response.redirect(target, 301);
  }

  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=()');

  if (url.hostname.endsWith('.pages.dev')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
