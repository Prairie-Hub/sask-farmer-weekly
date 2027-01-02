// © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
// POST /api/track — Lightweight first-party reader behavior analytics stored in Cloudflare KV.

import './_session.js';

const VALID_TYPES = new Set([
  'tab_view',
  'filter_change',
  'calc_use',
  'outbound_click',
  'print_brief',
  'issue_switch',
  'map_pin',
  'referral_visit',
  'share_click',
]);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function bump(obj, key, delta = 1) {
  if (!key) return;
  const clean = String(key).slice(0, 64);
  obj[clean] = (obj[clean] || 0) + delta;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: false }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false }, 400);
  }

  const events = Array.isArray(body.events) ? body.events.slice(0, 40) : [];
  if (!events.length) {
    return jsonResponse({ ok: true, recorded: 0 });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const adminEmails = new Set(
    String(env.ADMIN_EMAILS || 'ruwindafdo@gmail.com,ruwindfdo@gmail.com,balertwineweekly@gmail.com')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (email && adminEmails.has(email)) {
    return jsonResponse({ ok: true, recorded: 0, skippedAdmin: true });
  }
  try {
    if (
      globalThis.BalerSession &&
      typeof globalThis.BalerSession.extractSessionToken === 'function' &&
      typeof globalThis.BalerSession.verifySessionToken === 'function'
    ) {
      const tok = globalThis.BalerSession.extractSessionToken(request);
      if (tok) {
        const verified = await globalThis.BalerSession.verifySessionToken(tok, env);
        const sessEmail = verified && verified.ok ? String(verified.email || '').trim().toLowerCase() : '';
        if (sessEmail && adminEmails.has(sessEmail)) {
          return jsonResponse({ ok: true, recorded: 0, skippedAdmin: true });
        }
      }
    }
  } catch { /* non-fatal */ }

  const visitorId = String(body.visitorId || '').trim().slice(0, 48);
  const now = new Date();
  const dayKey = `beh:day:${now.toISOString().slice(0, 10)}`;

  // 1. Update daily aggregated behavior summary
  const existingDayRaw = await env.SUBSCRIBERS_KV.get(dayKey);
  const dayStats = existingDayRaw
    ? JSON.parse(existingDayRaw)
    : {
        date: now.toISOString().slice(0, 10),
        totalEvents: 0,
        uniqueVisitors: [],
        tabs: {},
        zones: {},
        operations: {},
        calcs: {},
        outboundHosts: {},
        prints: 0,
        issueSwitches: {},
        referrals: {},
      };

  if (visitorId && !dayStats.uniqueVisitors.includes(visitorId) && dayStats.uniqueVisitors.length < 5000) {
    dayStats.uniqueVisitors.push(visitorId);
  }

  const memberTabs = {};
  const memberCalcs = {};
  let lastZone = null;
  let lastOp = null;

  for (const ev of events) {
    if (!ev || !VALID_TYPES.has(ev.type)) continue;
    dayStats.totalEvents += 1;
    const target = String(ev.target || '').slice(0, 64);

    if (ev.type === 'tab_view') {
      bump(dayStats.tabs, target);
      bump(memberTabs, target);
    } else if (ev.type === 'filter_change') {
      if (ev.zone) {
        bump(dayStats.zones, ev.zone);
        lastZone = String(ev.zone).slice(0, 32);
      }
      if (ev.operation) {
        bump(dayStats.operations, ev.operation);
        lastOp = String(ev.operation).slice(0, 32);
      }
    } else if (ev.type === 'calc_use') {
      bump(dayStats.calcs, target);
      bump(memberCalcs, target);
    } else if (ev.type === 'outbound_click') {
      bump(dayStats.outboundHosts, target);
    } else if (ev.type === 'print_brief') {
      dayStats.prints = (dayStats.prints || 0) + 1;
    } else if (ev.type === 'issue_switch') {
      bump(dayStats.issueSwitches, target);
    } else if (ev.type === 'referral_visit' || ev.type === 'share_click') {
      dayStats.referrals = dayStats.referrals || {};
      bump(dayStats.referrals, ev.type);
      if (target) bump(dayStats.referrals, `${ev.type}:${target}`);
    }
  }

  dayStats.updatedAt = now.toISOString();
  await env.SUBSCRIBERS_KV.put(dayKey, JSON.stringify(dayStats));

  // 2. If signed in, attach compact activity summary to the subscriber's KV profile
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email)) {
    const subKey = `sub:${email}`;
    const subRaw = await env.SUBSCRIBERS_KV.get(subKey);
    if (subRaw) {
      const sub = JSON.parse(subRaw);
      const act = sub.activity || { totalEvents: 0, tabs: {}, calcs: {} };
      act.totalEvents = (act.totalEvents || 0) + events.length;
      act.lastSeenAt = now.toISOString();
      act.tabs = act.tabs || {};
      act.calcs = act.calcs || {};
      for (const [k, v] of Object.entries(memberTabs)) bump(act.tabs, k, v);
      for (const [k, v] of Object.entries(memberCalcs)) bump(act.calcs, k, v);
      if (lastZone) act.lastZone = lastZone;
      if (lastOp) act.lastOperation = lastOp;
      sub.activity = act;
      await env.SUBSCRIBERS_KV.put(subKey, JSON.stringify(sub));
    }
  }

  return jsonResponse({ ok: true, recorded: events.length });
}
