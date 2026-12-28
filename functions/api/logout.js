// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/logout — Clear the HttpOnly baler_session cookie cleanly on sign-out.

export async function onRequestPost() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'baler_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    },
  });
}
