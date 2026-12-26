// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/inputs — Input price intelligence with strict separation of
// verified supplier quotes, user-submitted quotes, historical observations & estimated indices.

const VALID_CATEGORIES = new Set(['fertilizer', 'seed', 'crop_protection', 'fuel', 'lubricants', 'supplies']);

const SEEDED_OBSERVATIONS = [
  {
    id: 'obs-urea-dtn-2026-12-16',
    category: 'fertilizer',
    productName: 'Granular Urea (46-0-0)',
    specifications: '46% N · DTN Dec 16 US retail index ($637 USD/short ton) converted at Dec 18 BoC FX (1.4426 × 1.10231)',
    priceCad: 1013,
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-16',
    retrievedAt: '2026-12-21',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'Estimated FX Index (DTN)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-map-dtn-2026-12-16',
    category: 'fertilizer',
    productName: 'MAP (11-52-0)',
    specifications: '11% N, 52% P2O5 · DTN Dec 16 US retail index ($1,005 USD/short ton) converted at Dec 18 BoC FX',
    priceCad: 1598,
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-16',
    retrievedAt: '2026-12-21',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'Estimated FX Index (DTN)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-potash-dtn-2026-12-16',
    category: 'fertilizer',
    productName: 'Potash / MOP (0-0-60)',
    specifications: '60% K2O · DTN Dec 16 US retail index ($508 USD/short ton) converted at Dec 18 BoC FX',
    priceCad: 808,
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-16',
    retrievedAt: '2026-12-21',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'Estimated FX Index (DTN)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/16/fertilizer-prices-slightly-higher',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-diesel-sk-2026-12-18',
    category: 'fuel',
    productName: 'Clear / Dyed Farm Diesel (SK Retail Ref)',
    specifications: 'Kalibrate / NRCan weekly SK reference (before farm fuel exemption)',
    priceCad: 1.54,
    unit: 'CAD/litre',
    currency: 'CAD',
    location: 'Saskatoon / Regina SK',
    quoteDate: '2026-12-18',
    retrievedAt: '2026-12-21',
    freshnessStatus: 'RECENT',
    verificationTier: 'historical_observation',
    verificationLabel: 'Historical Observation',
    sourceName: 'NRCan / Kalibrate Fuel Reference',
    sourceUrl: 'https://www2.nrcan.gc.ca/eneene/sources/pripri/prices_bycity_e.cfm',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-canola-seed-2026',
    category: 'seed',
    productName: 'Hybrid Canola Seed (Certified)',
    specifications: '2026 SK Crop Planning Guide official baseline (treated; not a 2027 dealer quote)',
    priceCad: 85,
    unit: 'CAD/acre',
    currency: 'CAD',
    location: 'Saskatchewan Dark Brown Zone',
    quoteDate: '2026-01-15',
    retrievedAt: '2026-12-21',
    freshnessStatus: 'HISTORICAL',
    verificationTier: 'historical_observation',
    verificationLabel: 'Historical Official Baseline',
    sourceName: 'SK Ministry of Agriculture 2026 Crop Planning Guide',
    sourceUrl: 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-chem-guide-2026',
    category: 'crop_protection',
    productName: 'Crop Protection Reference (PMRA Registered)',
    specifications: '2026 SK Crop Planning Guide baseline; verify active labels via Health Canada PMRA and confirm supplier CAD/L quotes',
    priceCad: 75,
    unit: 'CAD/acre (2026 Guide)',
    currency: 'CAD',
    location: 'Saskatchewan Dark Brown Zone',
    quoteDate: '2026-01-15',
    retrievedAt: '2026-12-21',
    freshnessStatus: 'HISTORICAL',
    verificationTier: 'historical_observation',
    verificationLabel: 'Historical Official Baseline',
    sourceName: 'SK Crop Planning Guide & Health Canada PMRA',
    sourceUrl: 'https://pr-rp.hc-sc.gc.ca/ls-re/index-eng.php',
    moderationStatus: 'approved',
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

function cleanStr(val, max = 180) {
  return String(val == null ? '' : val).trim().slice(0, max);
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const category = cleanStr(url.searchParams.get('category') || '', 40).toLowerCase();
  const tier = cleanStr(url.searchParams.get('tier') || '', 40).toLowerCase();

  let userQuotes = [];
  if (env.SUBSCRIBERS_KV) {
    const raw = await env.SUBSCRIBERS_KV.get('inputs:user_quotes');
    try { userQuotes = raw ? JSON.parse(raw) : []; } catch { userQuotes = []; }
  }

  // Strictly preserve verificationTier — user quotes are NEVER upgraded to verified_supplier automatically
  const combined = [
    ...SEEDED_OBSERVATIONS,
    ...userQuotes.filter((q) => q.moderationStatus !== 'rejected'),
  ].filter((item) => {
    if (category && category !== 'all' && item.category !== category) return false;
    if (tier && tier !== 'all' && item.verificationTier !== tier) return false;
    return true;
  });

  return jsonResponse({
    ok: true,
    quotes: combined,
    tiers: [
      { id: 'verified_supplier', label: 'Verified Supplier Quotation' },
      { id: 'user_submitted', label: 'User-Submitted Quotation (Unverified)' },
      { id: 'historical_observation', label: 'Historical Observation' },
      { id: 'estimated_index', label: 'Estimated Price / FX Index' },
    ],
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

  const category = cleanStr(body.category || '', 40).toLowerCase();
  const productName = cleanStr(body.productName || '', 120);
  const specifications = cleanStr(body.specifications || '', 220);
  const location = cleanStr(body.location || '', 120);
  const unit = cleanStr(body.unit || 'CAD/tonne', 40);
  const priceCad = Number(body.priceCad);
  const quoteDate = cleanStr(body.quoteDate || new Date().toISOString().slice(0, 10), 20);
  const supplierName = cleanStr(body.supplierName || 'Local SK Retailer', 100);

  if (!VALID_CATEGORIES.has(category)) {
    return jsonResponse({ ok: false, error: 'Invalid input category.' }, 400);
  }
  if (!productName || !location || !Number.isFinite(priceCad) || priceCad <= 0) {
    return jsonResponse({ ok: false, error: 'Product name, Saskatchewan location, and positive CAD price are required.' }, 400);
  }

  // Force verificationTier = 'user_submitted' server-side regardless of client payload!
  const record = {
    id: `uq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    category,
    productName,
    specifications: specifications || 'User-submitted local quotation',
    priceCad: Number(priceCad.toFixed(2)),
    unit,
    location,
    quoteDate,
    supplierName,
    verificationTier: 'user_submitted',
    verificationLabel: 'User-Submitted Quotation (Unverified)',
    sourceName: `User Quote · ${supplierName}`,
    sourceUrl: '',
    submittedBy: cleanStr(request.headers.get('X-Baler-User') || body.submittedBy || 'anonymous', 120),
    submittedAt: new Date().toISOString(),
    moderationStatus: 'pending_review',
  };

  if (env.SUBSCRIBERS_KV) {
    const raw = await env.SUBSCRIBERS_KV.get('inputs:user_quotes');
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(record);
    await env.SUBSCRIBERS_KV.put('inputs:user_quotes', JSON.stringify(list.slice(0, 200)));
  }

  return jsonResponse({
    ok: true,
    quote: record,
    note: 'Quotation recorded as User-Submitted (Unverified) and queued for review. User submissions are never displayed as verified market prices.',
  }, 201);
}
