// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// POST /api/stripe-webhook — Verified, idempotent Stripe Billing & Invoicing webhook receiver.
// Verifies HMAC-SHA256 Stripe-Signature against STRIPE_WEBHOOK_SECRET, deduplicates event IDs
// in SUBSCRIBERS_KV, and syncs plan:<email> entitlements & latest invoice links.

import './_stripe.js';

const EVENT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days idempotency retention

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function extractId(val) {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object' && val.id) return String(val.id).trim();
  return '';
}

function toIsoFromUnix(sec) {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) return null;
  return new Date(sec * 1000).toISOString();
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const stripe = globalThis.BalerStripe;
  if (!stripe) {
    return jsonResponse({ ok: false, error: 'Stripe module unavailable.' }, 500);
  }

  const webhookSecret = String((env && env.STRIPE_WEBHOOK_SECRET) || '').trim();
  if (!webhookSecret) {
    return jsonResponse({ ok: false, error: 'STRIPE_WEBHOOK_SECRET is not configured.' }, 503);
  }

  const rawBody = await request.text();
  const sigHeader = request.headers.get('Stripe-Signature') || '';
  const sigCheck = await stripe.verifyStripeSignature(rawBody, sigHeader, webhookSecret);
  if (!sigCheck.ok) {
    return jsonResponse({ ok: false, error: sigCheck.error || 'Invalid webhook signature.' }, 400);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON webhook payload.' }, 400);
  }

  const eventId = String((event && event.id) || '').trim();
  const eventType = String((event && event.type) || '').trim();
  const obj = (event && event.data && event.data.object) || null;
  if (!eventId || !eventType || !obj) {
    return jsonResponse({ ok: false, error: 'Malformed Stripe event payload.' }, 400);
  }

  // Idempotency check: skip already-processed Stripe events
  const evtKey = `stripe_evt:${eventId}`;
  if (env.SUBSCRIBERS_KV) {
    const seen = await env.SUBSCRIBERS_KV.get(evtKey);
    if (seen) {
      return jsonResponse({ ok: true, received: true, duplicate: true, eventId, eventType });
    }
  }

  let handled = false;
  let syncedEmail = null;

  if (eventType === 'checkout.session.completed') {
    const customerId = extractId(obj.customer);
    const subscriptionId = extractId(obj.subscription);
    const fallbackEmail =
      (obj.metadata && obj.metadata.email) ||
      obj.client_reference_id ||
      (obj.customer_details && obj.customer_details.email) ||
      obj.customer_email ||
      '';
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
    if (email) {
      const planId = stripe.resolvePlanIdFromPrice(env, '', obj.metadata) || 'pro';
      const interval = String((obj.metadata && obj.metadata.interval) || 'month').toLowerCase();
      const paidOrComplete =
        obj.payment_status === 'paid' ||
        obj.payment_status === 'no_payment_required';
      const patch = {
        stripeCustomerId: customerId || undefined,
        stripeSubscriptionId: subscriptionId || undefined,
        interval,
        lastEventId: eventId,
        lastEventType: eventType,
      };
      if (paidOrComplete) {
        patch.planId = planId;
        patch.status = 'active';
      } else {
        patch.planId = 'free';
        patch.status = 'incomplete';
      }
      await stripe.syncSubscriptionRecordToKv(env, email, patch);
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'customer.subscription.created' || eventType === 'customer.subscription.updated') {
    const customerId = extractId(obj.customer);
    const fallbackEmail = (obj.metadata && obj.metadata.email) || '';
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
    if (email) {
      const firstItem = (obj.items && Array.isArray(obj.items.data) && obj.items.data[0]) || null;
      const priceObj = (firstItem && firstItem.price) || null;
      const priceId = (priceObj && priceObj.id) || '';
      const interval =
        (priceObj && priceObj.recurring && priceObj.recurring.interval) ||
        (obj.metadata && obj.metadata.interval) ||
        'month';
      const subStatus = String(obj.status || 'incomplete').toLowerCase();
      const paidStatuses = new Set(['active', 'trialing']);
      const downgradeStatuses = new Set(['incomplete', 'incomplete_expired', 'past_due', 'unpaid', 'paused', 'canceled']);
      const resolvedPlan = stripe.resolvePlanIdFromPrice(env, priceId, obj.metadata);

      const patch = {
        status: subStatus,
        stripeCustomerId: customerId || undefined,
        stripeSubscriptionId: extractId(obj.id),
        stripePriceId: priceId || undefined,
        interval,
        currentPeriodEnd: toIsoFromUnix(obj.current_period_end),
        cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end),
        lastEventId: eventId,
        lastEventType: eventType,
      };
      if (paidStatuses.has(subStatus)) {
        if (resolvedPlan) patch.planId = resolvedPlan;
      } else if (downgradeStatuses.has(subStatus) || subStatus) {
        patch.planId = 'free';
      }
      await stripe.syncSubscriptionRecordToKv(env, email, patch);
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'customer.subscription.deleted') {
    const customerId = extractId(obj.customer);
    const fallbackEmail = (obj.metadata && obj.metadata.email) || '';
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
    if (email) {
      await stripe.syncSubscriptionRecordToKv(env, email, {
        planId: 'free',
        status: 'canceled',
        stripeCustomerId: customerId || undefined,
        stripeSubscriptionId: extractId(obj.id),
        cancelAtPeriodEnd: false,
        canceledAt: new Date().toISOString(),
        lastEventId: eventId,
        lastEventType: eventType,
      });
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'invoice.paid') {
    const customerId = extractId(obj.customer);
    const fallbackEmail =
      obj.customer_email ||
      (obj.subscription_details && obj.subscription_details.metadata && obj.subscription_details.metadata.email) ||
      '';
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
    if (email) {
      const firstLine = (obj.lines && Array.isArray(obj.lines.data) && obj.lines.data[0]) || null;
      const linePriceId = (firstLine && firstLine.price && firstLine.price.id) || '';
      const resolvedPlan = stripe.resolvePlanIdFromPrice(
        env,
        linePriceId,
        (obj.subscription_details && obj.subscription_details.metadata) || obj.metadata
      );
      const patch = {
        status: 'active',
        stripeCustomerId: customerId || undefined,
        stripeSubscriptionId: extractId(obj.subscription) || undefined,
        latestInvoiceId: extractId(obj.id),
        latestInvoiceUrl: obj.hosted_invoice_url || null,
        latestInvoicePdf: obj.invoice_pdf || null,
        latestInvoiceTotalCad: typeof obj.amount_paid === 'number' ? Number((obj.amount_paid / 100).toFixed(2)) : null,
        latestInvoiceTaxCad: typeof obj.tax === 'number' ? Number((obj.tax / 100).toFixed(2)) : null,
        lastPaymentError: null,
        lastEventId: eventId,
        lastEventType: eventType,
      };
      if (resolvedPlan) {
        patch.planId = resolvedPlan;
      }
      await stripe.syncSubscriptionRecordToKv(env, email, patch);
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'invoice.payment_failed') {
    const customerId = extractId(obj.customer);
    const fallbackEmail =
      obj.customer_email ||
      (obj.subscription_details && obj.subscription_details.metadata && obj.subscription_details.metadata.email) ||
      '';
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
    if (email) {
      const errMsg =
        (obj.last_finalization_error && obj.last_finalization_error.message) ||
        'Payment failed — please update your payment method in Billing Portal.';
      await stripe.syncSubscriptionRecordToKv(env, email, {
        status: 'past_due',
        planId: 'free',
        stripeCustomerId: customerId || undefined,
        stripeSubscriptionId: extractId(obj.subscription) || undefined,
        latestInvoiceId: extractId(obj.id),
        latestInvoiceUrl: obj.hosted_invoice_url || null,
        lastPaymentError: errMsg,
        lastEventId: eventId,
        lastEventType: eventType,
      });
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'charge.refunded') {
    const customerId = extractId(obj.customer);
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, (obj.billing_details && obj.billing_details.email) || '');
    if (email) {
      const fullyRefunded = Boolean(obj.refunded) || (typeof obj.amount_refunded === 'number' && typeof obj.amount === 'number' && obj.amount > 0 && obj.amount_refunded >= obj.amount);
      const patch = {
        status: fullyRefunded ? 'refunded' : 'active',
        lastRefundAt: new Date().toISOString(),
        lastRefundAmountCad: typeof obj.amount_refunded === 'number' ? Number((obj.amount_refunded / 100).toFixed(2)) : null,
        lastEventId: eventId,
        lastEventType: eventType,
      };
      if (fullyRefunded) {
        patch.planId = 'free';
      }
      await stripe.syncSubscriptionRecordToKv(env, email, patch);
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'charge.dispute.created') {
    let customerId = extractId(obj.customer) || extractId(obj.charge && obj.charge.customer);
    let fallbackEmail =
      (obj.evidence && obj.evidence.customer_email_address) ||
      (obj.charge && obj.charge.billing_details && obj.charge.billing_details.email) ||
      (obj.metadata && obj.metadata.email) ||
      '';
    let email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
    if (!email && typeof obj.charge === 'string' && obj.charge.trim() && env && String(env.STRIPE_SECRET_KEY || '').trim()) {
      const chargeRes = await stripe.stripeApiRequest(env, 'GET', `/charges/${encodeURIComponent(obj.charge.trim())}`);
      if (chargeRes && chargeRes.ok && chargeRes.data) {
        customerId = customerId || extractId(chargeRes.data.customer);
        fallbackEmail = fallbackEmail || (chargeRes.data.billing_details && chargeRes.data.billing_details.email) || '';
        email = await stripe.resolveEmailForStripeCustomer(env, customerId, fallbackEmail);
      }
    }
    if (email) {
      await stripe.syncSubscriptionRecordToKv(env, email, {
        status: 'disputed',
        planId: 'free',
        disputeId: extractId(obj.id) || null,
        lastEventId: eventId,
        lastEventType: eventType,
      });
      handled = true;
      syncedEmail = email;
    }
  } else if (eventType === 'customer.deleted') {
    const customerId = extractId(obj.id);
    const email = await stripe.resolveEmailForStripeCustomer(env, customerId, obj.email || '');
    if (email) {
      await stripe.syncSubscriptionRecordToKv(env, email, {
        status: 'canceled',
        planId: 'free',
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        lastEventId: eventId,
        lastEventType: eventType,
      });
      handled = true;
      syncedEmail = email;
    }
    if (env.SUBSCRIBERS_KV && typeof env.SUBSCRIBERS_KV.delete === 'function') {
      const delTargets = [];
      if (customerId) {
        delTargets.push(`stripe_cust:${customerId}`, `stripe_email:${customerId}`);
      }
      if (email) {
        delTargets.push(`stripe_email:${email}`, `stripe_cust:${email}`);
      }
      await Promise.all(delTargets.map((k) => env.SUBSCRIBERS_KV.delete(k).catch(() => {})));
    }
  }

  if (env.SUBSCRIBERS_KV) {
    await env.SUBSCRIBERS_KV.put(
      evtKey,
      JSON.stringify({
        eventId,
        eventType,
        handled,
        processedAt: new Date().toISOString(),
      }),
      { expirationTtl: EVENT_TTL_SECONDS }
    );
  }

  return jsonResponse({
    ok: true,
    received: true,
    duplicate: false,
    eventId,
    eventType,
    handled,
    synced: Boolean(syncedEmail),
  });
}
