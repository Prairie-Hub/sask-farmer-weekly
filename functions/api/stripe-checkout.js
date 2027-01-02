// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// POST /api/stripe-checkout — Creates a Hosted Stripe Checkout Session (Billing + Automatic Tax).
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

  // Safe-mode guard: never initiate Checkout while LIVE_PAYMENTS_ENABLED is off
  if (!stripe.isLivePaymentsEnabled(env)) {
    return jsonResponse(
      {
        ok: false,
        livePaymentsEnabled: false,
        checkoutBlocked: true,
        error: 'Live billing is disabled (LIVE_PAYMENTS_ENABLED=false). All Baler Twine tools remain Open Access.',
      },
      403
    );
  }

  // Require verified signed session (never trust spoofable email headers/body)
  const session = await stripe.requireVerifiedSession(request, env);
  if (!session.ok) {
    return jsonResponse({ ok: false, error: session.error }, session.status || 401);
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

  const planId = String((body && body.planId) || '').trim().toLowerCase();
  const interval = String((body && body.interval) || 'month').trim().toLowerCase();

  if (planId !== 'pro' && planId !== 'business') {
    return jsonResponse({ ok: false, error: 'Unsupported planId. Expected "pro" or "business".' }, 400);
  }
  if (interval !== 'month' && interval !== 'year') {
    return jsonResponse({ ok: false, error: 'Unsupported billing interval. Expected "month" or "year".' }, 400);
  }

  if (!stripe.isStripeConfigured(env)) {
    return jsonResponse({ ok: false, error: 'Stripe API credentials are not configured on this environment.' }, 503);
  }

  const priceId = stripe.resolvePriceIdForPlan(env, planId, interval);
  if (!priceId) {
    return jsonResponse(
      { ok: false, error: `Stripe price ID for ${planId}/${interval} is not configured.` },
      503
    );
  }

  const custRes = await stripe.getOrCreateStripeCustomer(env, session.email, (body && body.name) || '');
  if (!custRes.ok) {
    return jsonResponse({ ok: false, error: custRes.error || 'Could not resolve Stripe customer.' }, custRes.status || 502);
  }

  const origin = stripe.getSafeSiteOrigin(env);
  const successUrl = `${origin}/?checkout=success&plan=${encodeURIComponent(planId)}&session_id={CHECKOUT_SESSION_ID}#plans`;
  const cancelUrl = `${origin}/?checkout=canceled#plans`;

  const checkoutParams = {
    mode: 'subscription',
    customer: custRes.customerId,
    client_reference_id: session.email,
    line_items: [{ price: priceId, quantity: 1 }],
    automatic_tax: { enabled: true },
    billing_address_collection: 'required',
    customer_update: { address: 'auto', name: 'auto' },
    tax_id_collection: { enabled: true },
    allow_promotion_codes: true,
    consent_collection: { terms_of_service: 'required' },
    custom_text: {
      terms_of_service_acceptance: {
        message: 'I agree to the [Terms of Use](https://balertwine.ca/terms/), [Privacy Policy](https://balertwine.ca/privacy/), and [Refund Policy](https://balertwine.ca/refunds/).',
      },
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      email: session.email,
      planId,
      interval,
      source: 'balertwine',
    },
    subscription_data: {
      metadata: {
        email: session.email,
        planId,
        interval,
        source: 'balertwine',
      },
    },
  };

  const sessionRes = await stripe.stripeApiRequest(env, 'POST', '/checkout/sessions', checkoutParams);
  if (!sessionRes.ok || !sessionRes.data || !sessionRes.data.url) {
    return jsonResponse(
      { ok: false, error: sessionRes.error || 'Failed to create Stripe Checkout Session.' },
      sessionRes.status >= 400 ? sessionRes.status : 502
    );
  }

  return jsonResponse({
    ok: true,
    url: sessionRes.data.url,
    sessionId: sessionRes.data.id,
    planId,
    interval,
    automaticTaxEnabled: true,
  });
}
