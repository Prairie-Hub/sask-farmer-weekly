// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/logout — Clear the HttpOnly baler_session cookie cleanly on sign-out.

import './_session.js';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestPost(context) {
  const request = context && context.request;
  const env = context && context.env;
  const sess = globalThis.BalerSession;
  if (request && sess && typeof sess.isAllowedOrigin === 'function' && !sess.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
  }
  if (request && env && sess && typeof sess.extractSessionToken === 'function' && typeof sess.verifySessionToken === 'function') {
    try {
      const token = sess.extractSessionToken(request);
      if (token) {
        const verified = await sess.verifySessionToken(token, env);
        if (verified && verified.ok && verified.email && typeof sess.revokeUserSessions === 'function') {
          await sess.revokeUserSessions(verified.email, env);
        }
      }
    } catch {
      // Malformed cookie or transient KV failure should never prevent clearing the cookie
    }
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'baler_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    },
  });
}
