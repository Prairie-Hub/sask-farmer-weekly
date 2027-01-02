// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// POST /api/stripe-portal — Creates a Hosted Stripe Customer Billing Portal Session
// for self-serve invoice PDF downloads, payment method updates, tax ID edits & cancellation.
// Strictly gated behind LIVE_PAYMENTS_ENABLED=true and verified HMAC BalerSession auth.

import './_session.js';
import './_stripe.js';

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
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
  }
  const stripe = globalThis.BalerStripe;
  if (!stripe) {
    return jsonResponse({ ok: false, error: 'Stripe module unavailable.' }, 500);
  }

  if (!stripe.isLivePaymentsEnabled(env)) {
    return jsonResponse(
      {
        ok: false,
        livePaymentsEnabled: false,
        error: 'Live billing is disabled (LIVE_PAYMENTS_ENABLED=false). Billing Portal is not active.',
      },
      403
    );
  }

  const session = await stripe.requireVerifiedSession(request, env);
  if (!session.ok) {
    return jsonResponse({ ok: false, error: session.error }, session.status || 401);
  }

  if (!stripe.isStripeConfigured(env)) {
    return jsonResponse({ ok: false, error: 'Stripe API credentials are not configured on this environment.' }, 503);
  }

  const customerId = await stripe.lookupStripeCustomerId(env, session.email);
  if (!customerId) {
    return jsonResponse(
      { ok: false, error: 'No Stripe billing profile exists for this account yet.' },
      404
    );
  }

  const origin = stripe.getSafeSiteOrigin(env);
  const portalParams = {
    customer: customerId,
    return_url: `${origin}/#plans`,
  };
  if (env.STRIPE_PORTAL_CONFIG_ID) {
    portalParams.configuration = String(env.STRIPE_PORTAL_CONFIG_ID).trim();
  }

  const portalRes = await stripe.stripeApiRequest(env, 'POST', '/billing_portal/sessions', portalParams);
  if (!portalRes.ok || !portalRes.data || !portalRes.data.url) {
    return jsonResponse(
      { ok: false, error: portalRes.error || 'Failed to create Stripe Billing Portal session.' },
      portalRes.status >= 400 ? portalRes.status : 502
    );
  }

  return jsonResponse({
    ok: true,
    url: portalRes.data.url,
  });
}
