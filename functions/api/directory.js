// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST/PATCH /api/directory — Equipment & Custom Agricultural Services Marketplace,
// Business Profiles, Expiry Dates, Reporting & Moderation (NO live payments).

const VALID_CATEGORIES = new Set([
  'tractors', 'combines', 'seeders', 'sprayers', 'headers',
  'trailers', 'parts', 'rentals', 'custom_services',
]);

const DEMO_LISTINGS = [
  {
    id: 'dir-sk-seeder-01',
    category: 'rentals',
    title: 'Air Seeder & High-Speed Disc Short-Term Rental (SK Guide Ref)',
    description: 'Typical Central Saskatchewan short-term seeding equipment benchmark. Confirm live availability directly with local SK dealerships below.',
    location: 'Saskatoon / Central SK',
    priceCad: 28,
    priceUnit: 'CAD/acre (benchmark)',
    contactInfo: 'Verify via SK Dealership Directory',
    businessName: 'SK Custom & Rental Reference',
    expiresAt: '2027-06-30',
    moderationStatus: 'approved',
    isDemo: true,
    reports: [],
    createdAt: '2026-12-20T00:00:00Z',
  },
  {
    id: 'dir-sk-custom-02',
    category: 'custom_services',
    title: 'Custom Combining & Grain Hauling — West-Central SK (Guide Ref)',
    description: 'Typical Saskatchewan custom harvest benchmark rate. Post your local custom service listing below to connect with area producers.',
    location: 'Rosetown / Kindersley SK',
    priceCad: 68,
    priceUnit: 'CAD/acre (est.)',
    contactInfo: 'Post your local service listing below',
    businessName: 'SK Custom & Rental Reference',
    expiresAt: '2027-09-30',
    moderationStatus: 'approved',
    isDemo: true,
    reports: [],
    createdAt: '2026-12-20T00:00:00Z',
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

function cleanStr(val, max = 240) {
  return String(val == null ? '' : val).trim().slice(0, max);
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const category = cleanStr(url.searchParams.get('category') || '', 40).toLowerCase();
  const q = cleanStr(url.searchParams.get('q') || '', 100).toLowerCase();

  let listings = [];
  let businesses = [];
  if (env.SUBSCRIBERS_KV) {
    const [lRaw, bRaw] = await Promise.all([
      env.SUBSCRIBERS_KV.get('directory:listings'),
      env.SUBSCRIBERS_KV.get('directory:businesses'),
    ]);
    try { listings = lRaw ? JSON.parse(lRaw) : []; } catch { listings = []; }
    try { businesses = bRaw ? JSON.parse(bRaw) : []; } catch { businesses = []; }
  }

  const nowDate = new Date().toISOString().slice(0, 10);
  const active = [...listings, ...DEMO_LISTINGS].filter((item) => {
    const isDemo = String(item.id || '').startsWith('demo-');
    if (!isDemo && item.moderationStatus && item.moderationStatus !== 'approved') return false;
    if (item.moderationStatus === 'rejected' || item.moderationStatus === 'removed') return false;
    if (item.expiresAt && item.expiresAt < nowDate) return false;
    if (category && category !== 'all' && item.category !== category) return false;
    if (q && !`${item.title} ${item.description} ${item.location} ${item.businessName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const publicBusinesses = businesses
    .filter((b) => b && b.approvalStatus === 'approved')
    .map(({ contactEmail, phone, ...pub }) => pub);

  return jsonResponse({
    ok: true,
    listings: active,
    businesses: publicBusinesses,
    paymentsEnabled: false,
    categories: Array.from(VALID_CATEGORIES),
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const action = cleanStr(body.action || 'create_listing', 40);

  if (action === 'register_business') {
    const businessName = cleanStr(body.businessName || '', 120);
    const location = cleanStr(body.location || '', 120);
    const contactEmail = cleanStr(body.contactEmail || request.headers.get('X-Baler-User') || '', 140).toLowerCase();
    const phone = cleanStr(body.phone || '', 40);
    const services = cleanStr(body.services || '', 240);
    if (!businessName || !location || !contactEmail) {
      return jsonResponse({ ok: false, error: 'Business name, SK location, and contact email are required.' }, 400);
    }
    const profile = {
      id: `biz_${Date.now()}`,
      businessName,
      location,
      contactEmail,
      phone,
      services,
      approvalStatus: 'pending_approval',
      createdAt: new Date().toISOString(),
    };
    if (env.SUBSCRIBERS_KV) {
      const raw = await env.SUBSCRIBERS_KV.get('directory:businesses');
      const list = raw ? JSON.parse(raw) : [];
      list.unshift(profile);
      await env.SUBSCRIBERS_KV.put('directory:businesses', JSON.stringify(list.slice(0, 200)));
    }
    return jsonResponse({ ok: true, business: profile }, 201);
  }

  if (action === 'report_listing') {
    const listingId = cleanStr(body.listingId || '', 80);
    const reason = cleanStr(body.reason || '', 240);
    if (!listingId || !reason) {
      return jsonResponse({ ok: false, error: 'Listing ID and report reason are required.' }, 400);
    }
    const report = {
      id: `rep_${Date.now()}`,
      listingId,
      reason,
      reportedBy: cleanStr(request.headers.get('X-Baler-User') || 'member', 120),
      createdAt: new Date().toISOString(),
    };
    if (env.SUBSCRIBERS_KV) {
      const raw = await env.SUBSCRIBERS_KV.get('directory:reports');
      const list = raw ? JSON.parse(raw) : [];
      list.unshift(report);
      await env.SUBSCRIBERS_KV.put('directory:reports', JSON.stringify(list.slice(0, 200)));
    }
    return jsonResponse({ ok: true, report, message: 'Report logged for administrator moderation review.' });
  }

  // Create listing (always enters pending_review moderation queue; no transactions/payments)
  const category = cleanStr(body.category || '', 40).toLowerCase();
  const title = cleanStr(body.title || '', 140);
  const description = cleanStr(body.description || '', 800);
  const location = cleanStr(body.location || '', 120);
  const contactInfo = cleanStr(body.contactInfo || '', 160);
  const businessName = cleanStr(body.businessName || 'SK Seller', 120);
  const expiresAt = cleanStr(body.expiresAt || '', 20) || new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  const priceCad = body.priceCad !== '' && body.priceCad != null ? Number(body.priceCad) : null;

  if (!VALID_CATEGORIES.has(category)) {
    return jsonResponse({ ok: false, error: 'Select a valid equipment or custom service category.' }, 400);
  }
  if (!title || !description || !location || !contactInfo) {
    return jsonResponse({ ok: false, error: 'Title, description, SK location, and contact details are required.' }, 400);
  }

  const listing = {
    id: `dir_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category,
    title,
    description,
    location,
    priceCad: Number.isFinite(priceCad) && priceCad >= 0 ? priceCad : null,
    priceUnit: cleanStr(body.priceUnit || 'CAD', 30),
    photoUrl: cleanStr(body.photoUrl || '', 260),
    contactInfo,
    businessName,
    expiresAt,
    moderationStatus: 'pending_review',
    isDemo: false,
    reports: [],
    createdAt: new Date().toISOString(),
  };

  if (env.SUBSCRIBERS_KV) {
    const raw = await env.SUBSCRIBERS_KV.get('directory:listings');
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(listing);
    await env.SUBSCRIBERS_KV.put('directory:listings', JSON.stringify(list.slice(0, 300)));
  }

  return jsonResponse({
    ok: true,
    listing,
    message: 'Listing submitted to the moderation queue. Online payments remain disabled until full moderation verification.',
  }, 201);
}
