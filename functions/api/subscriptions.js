// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/subscriptions — Configurable freemium tiers (FREE / PRO / BUSINESS),
// usage limits, feature access control & payment-provider scaffold (livePaymentsEnabled=false).

import './_session.js';
import './_stripe.js';

const DEFAULT_PLANS = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Core Saskatchewan farm intelligence & calculators',
    monthlyPriceCad: null,
    priceLabel: 'Free Forever',
    aiDailyLimit: 15,
    maxFarmProfiles: 1,
    maxSavedScenarios: 3,
    features: [
      'Basic agricultural dashboard & macro wire',
      'Weekly Saskatchewan farm briefing',
      '15 Baler AI questions per day',
      'Crop Break-Even & Fertilizer calculators',
      'Standard SK cash bids & ECCC weather radar',
    ],
    entitlements: {
      aiAssistant: true,
      farmPersonalization: false,
      advancedEconomics: false,
      savedScenarios: true,
      personalizedWeeklyReport: false,
      historicalAnalytics: false,
      businessListings: false,
    },
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Full AI farm assistant, multi-farm personalization & historical analytics',
    monthlyPriceCad: null,
    priceLabel: 'Configured via Admin / Billing Env (+ applicable GST/PST: 5% GST + 6% SK PST)',
    aiDailyLimit: 250,
    maxFarmProfiles: 5,
    maxSavedScenarios: 50,
    features: [
      '250 Baler AI farm assistant questions per day',
      'Multi-farm profile personalization & selective AI sharing',
      'Full Economics Engine (Rotation, Machinery Own vs Rent, Cash Flow CSV/PDF)',
      '50 saved scenarios & comparison history',
      'Personalized weekly farm intelligence report (Web, Email, PDF)',
      '30d / 90d / 1Y market trend & basis analytics',
    ],
    entitlements: {
      aiAssistant: true,
      farmPersonalization: true,
      advancedEconomics: true,
      savedScenarios: true,
      personalizedWeeklyReport: true,
      historicalAnalytics: true,
      businessListings: false,
    },
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For SK dealerships, input suppliers, agronomists & custom operators',
    monthlyPriceCad: null,
    priceLabel: 'Configured via Admin / Billing Env (+ applicable GST/PST: 5% GST + 6% SK PST)',
    aiDailyLimit: 500,
    maxFarmProfiles: 15,
    maxSavedScenarios: 200,
    features: [
      'Everything in Pro plus 500 AI questions/day',
      'Verified Saskatchewan Business Profile',
      'Enhanced Equipment & Custom Services directory listings',
      'Listing performance analytics & moderation priority',
      'Direct verified supplier quotation publishing',
    ],
    entitlements: {
      aiAssistant: true,
      farmPersonalization: true,
      advancedEconomics: true,
      savedScenarios: true,
      personalizedWeeklyReport: true,
      historicalAnalytics: true,
      businessListings: true,
    },
  },
];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function loadPlans(env) {
  let plans = DEFAULT_PLANS;
  if (env.SUBSCRIBERS_KV) {
    const custom = await env.SUBSCRIBERS_KV.get('config:subscription_plans');
    if (custom) {
      try {
        const parsed = JSON.parse(custom);
        if (Array.isArray(parsed) && parsed.length) plans = parsed;
      } catch {
        // Use defaults
      }
    }
  }
  return plans;
}

function resolveStoredPlan(raw) {
  if (!raw) return { planId: 'free', status: 'active', kvRec: null };
  const str = String(raw).trim();
  if (!str) return { planId: 'free', status: 'active', kvRec: null };
  try {
    const parsed = JSON.parse(str);
    if (parsed && typeof parsed === 'object') {
      const rawPlan = String(parsed.planId || parsed.plan || 'free').trim().toLowerCase();
      const status = String(parsed.status || 'active').trim().toLowerCase();
      const isPaidStatus = status === 'active' || status === 'trialing';
      return {
        planId: isPaidStatus ? rawPlan : 'free',
        status,
        kvRec: parsed,
      };
    }
  } catch {
    const bare = str.toLowerCase();
    if (['free', 'pro', 'business'].includes(bare)) {
      return { planId: bare, status: 'active', kvRec: null };
    }
  }
  return { planId: 'free', status: 'active', kvRec: null };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const email = String(url.searchParams.get('email') || request.headers.get('X-Baler-User') || '').trim().toLowerCase();
  const plans = await loadPlans(env);
  const livePaymentsEnabled = String(env.LIVE_PAYMENTS_ENABLED || 'false').toLowerCase() === 'true';
  const plansUiEnabled = String(env.PLANS_UI_ENABLED || 'false').toLowerCase() === 'true';
  const stripeHelper = globalThis.BalerStripe || null;
  const stripeConfigured = Boolean(stripeHelper && stripeHelper.isStripeConfigured(env));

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
  const canRevealUserSub = Boolean(verifiedSessionEmail && (!email || verifiedSessionEmail === email));
  const authedEmail = canRevealUserSub ? verifiedSessionEmail : '';

  let userTier = 'free';
  let status = 'active';
  let aiUsedToday = 0;
  let kvRec = null;

  if (env.SUBSCRIBERS_KV && authedEmail) {
    const subRaw = await env.SUBSCRIBERS_KV.get(`plan:${authedEmail}`);
    const resolved = resolveStoredPlan(subRaw);
    userTier = resolved.planId;
    status = resolved.status;
    kvRec = resolved.kvRec;
    const day = new Date().toISOString().slice(0, 10);
    aiUsedToday = Number(await env.SUBSCRIBERS_KV.get(`ratelimit:ai:${authedEmail}:${day}`)) || 0;
  }

  const activePlan = plans.find((p) => p.id === userTier) || plans[0];
  const enrichedPlans = plans.map((p) => ({
    ...p,
    stripeMonthlyReady: Boolean(stripeHelper && stripeHelper.resolvePriceIdForPlan(env, p.id, 'month')),
    stripeAnnualReady: Boolean(stripeHelper && stripeHelper.resolvePriceIdForPlan(env, p.id, 'year')),
  }));

  const subscription = {
    email: authedEmail || null,
    planId: activePlan.id,
    planName: activePlan.name,
    status,
    aiUsedToday,
    aiDailyLimit: activePlan.aiDailyLimit,
    entitlements: activePlan.entitlements,
    interval: (kvRec && kvRec.interval) || null,
    currentPeriodEnd: (kvRec && kvRec.currentPeriodEnd) || null,
    cancelAtPeriodEnd: Boolean(kvRec && kvRec.cancelAtPeriodEnd),
    hasBillingProfile: Boolean(kvRec && kvRec.stripeCustomerId),
  };
  if (canRevealUserSub && kvRec) {
    subscription.latestInvoiceUrl = kvRec.latestInvoiceUrl || null;
    subscription.latestInvoicePdf = kvRec.latestInvoicePdf || null;
    subscription.lastPaymentError = kvRec.lastPaymentError || null;
  }

  return jsonResponse({
    ok: true,
    plansUiEnabled,
    livePaymentsEnabled,
    paymentProvider: env.PAYMENT_PROVIDER || (livePaymentsEnabled && stripeConfigured ? 'stripe' : 'stripe_scaffold_disabled'),
    billing: {
      provider: 'stripe',
      stripeConfigured,
      taxEnabled: true,
      billingPortalReady: Boolean(stripeConfigured || env.STRIPE_PORTAL_CONFIG_ID),
      checkoutEndpoint: '/api/stripe-checkout',
      portalEndpoint: '/api/stripe-portal',
    },
    plans: enrichedPlans,
    subscription,
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
  }
  const livePaymentsEnabled = String(env.LIVE_PAYMENTS_ENABLED || 'false').toLowerCase() === 'true';
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const action = String(body.action || 'check_access').trim();
  const targetPlan = String(body.planId || 'free').trim().toLowerCase();

  if (action === 'request_upgrade') {
    if (!livePaymentsEnabled) {
      return jsonResponse({
        ok: true,
        livePaymentsEnabled: false,
        checkoutBlocked: true,
        message: `Live billing is disabled (LIVE_PAYMENTS_ENABLED=false). No payment was charged. Your interest in the ${targetPlan.toUpperCase()} tier has been logged for launch readiness.`,
      });
    }
    return jsonResponse({
      ok: false,
      error: 'Payment checkout session requires configured payment provider webhook and credentials.',
    }, 501);
  }

  if (action === 'check_access') {
    const sess = globalThis.BalerSession;
    const tok = sess && typeof sess.extractSessionToken === 'function' ? sess.extractSessionToken(request) : '';
    const check = tok && sess && typeof sess.verifySessionToken === 'function'
      ? await sess.verifySessionToken(tok, env)
      : null;
    if (!check || !check.ok || !check.email) {
      return jsonResponse({ ok: false, error: 'Unauthorized: signed session required.' }, 401);
    }
    const authedEmail = String(check.email).trim().toLowerCase();
    const feature = String(body.feature || '').trim();
    const plans = await loadPlans(env);
    let planId = 'free';
    if (env.SUBSCRIBERS_KV && authedEmail) {
      const subRaw = await env.SUBSCRIBERS_KV.get(`plan:${authedEmail}`);
      planId = resolveStoredPlan(subRaw).planId;
    }
    const plan = plans.find((p) => p.id === planId) || plans[0];
    const allowed = Boolean(plan.entitlements && plan.entitlements[feature]);
    return jsonResponse({ ok: true, planId: plan.id, feature, allowed });
  }

  return jsonResponse({ ok: false, error: 'Unsupported subscription action.' }, 400);
}
