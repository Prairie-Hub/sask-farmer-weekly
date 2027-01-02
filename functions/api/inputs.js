// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST /api/inputs — Input price intelligence with strict separation of
// verified supplier quotes, user-submitted quotes, historical observations & estimated indices.

import './_session.js';

const VALID_CATEGORIES = new Set(['fertilizer', 'seed', 'crop_protection', 'fuel', 'lubricants', 'supplies']);
const ACTIVE_BOC_FX_USDCAD = 1.4394;
const SHORT_TON_TO_METRIC_TONNE = 1.10231;
const dtnCadTonne = (usdShortTon) => Math.round(usdShortTon * ACTIVE_BOC_FX_USDCAD * SHORT_TON_TO_METRIC_TONNE);

const SEEDED_OBSERVATIONS = [
  {
    id: 'obs-urea-dtn-2026-12-25',
    category: 'fertilizer',
    productName: 'Granular Urea (46-0-0)',
    specifications: '46% N · ~$0.99 CAD/lb N · DTN Dec 21–25 survey ($634 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)',
    priceCad: dtnCadTonne(634),
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-25',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'U.S. Index (FX Est.)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-nh3-dtn-2026-12-25',
    category: 'fertilizer',
    productName: 'Anhydrous Ammonia / NH3 (82-0-0)',
    specifications: '82% N · ~$0.88 CAD/lb N · DTN Dec 21–25 survey ($1,003 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)',
    priceCad: dtnCadTonne(1003),
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-25',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'U.S. Index (FX Est.)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-map-dtn-2026-12-25',
    category: 'fertilizer',
    productName: 'MAP Phosphate (11-52-0)',
    specifications: '11% N, 52% P2O5 · DTN Dec 21–25 survey ($1,003 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)',
    priceCad: dtnCadTonne(1003),
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-25',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'U.S. Index (FX Est.)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-dap-dtn-2026-12-25',
    category: 'fertilizer',
    productName: 'DAP Phosphate (18-46-0)',
    specifications: '18% N, 46% P2O5 · DTN Dec 21–25 survey ($937 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)',
    priceCad: dtnCadTonne(937),
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-25',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'U.S. Index (FX Est.)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-potash-dtn-2026-12-25',
    category: 'fertilizer',
    productName: 'Potash / MOP (0-0-60)',
    specifications: '60% K2O · DTN Dec 21–25 survey ($507 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231); SK local mine proximity typically lowers freight vs U.S. parity',
    priceCad: dtnCadTonne(507),
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-25',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'U.S. Index (FX Est.)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-uan28-dtn-2026-12-25',
    category: 'fertilizer',
    productName: 'UAN 28% Liquid (28-0-0)',
    specifications: '28% N · ~$1.10 CAD/lb N · DTN Dec 21–25 survey ($429 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)',
    priceCad: dtnCadTonne(429),
    unit: 'CAD/tonne',
    currency: 'CAD',
    location: 'Saskatchewan Baseline',
    quoteDate: '2026-12-25',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'U.S. Index (FX Est.)',
    sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)',
    sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-diesel-marked-sk-2026-12-30',
    category: 'fuel',
    productName: 'Farm Diesel — Marked / Dyed Est. (SK Bulk Ref)',
    specifications: 'Est. SK marked farm diesel (Regina $1.67–Saskatoon $1.78/L after 15¢/L SK farm fuel tax exemption; Petro-Can Dec 31 rack $1.386–$1.402/L ex-tax)',
    priceCad: 1.72,
    unit: 'CAD/litre',
    currency: 'CAD',
    location: 'Regina / Saskatoon SK',
    quoteDate: '2026-12-30',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'Estimated Tax-Exempt Ref',
    sourceName: 'Kalibrate Dec 30 minus 15¢/L SK Exemption',
    sourceUrl: 'https://sets.saskatchewan.ca/rptp/portal/footer/taxinformation/fuel_tax_exemptions',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-diesel-clear-sk-2026-12-30',
    category: 'fuel',
    productName: 'Clear Retail Diesel (Kalibrate SK Ref)',
    specifications: 'Kalibrate Dec 30 SK clear pump midpoint (Regina $1.819/L, Saskatoon $1.929/L; includes provincial road tax)',
    priceCad: 1.87,
    unit: 'CAD/litre',
    currency: 'CAD',
    location: 'Saskatoon / Regina SK',
    quoteDate: '2026-12-30',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'RECENT',
    verificationTier: 'historical_observation',
    verificationLabel: 'Historical Observation',
    sourceName: 'Kalibrate / NRCan Fuel Reference',
    sourceUrl: 'https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-canola-seed-2026',
    category: 'seed',
    productName: 'Hybrid Canola Seed (Certified)',
    specifications: '2026 SK Crop Planning Guide — Pre-2027 Dealer Sheet (treated; verify early-book bag rebates)',
    priceCad: 85,
    unit: 'CAD/acre',
    currency: 'CAD',
    location: 'Saskatchewan Dark Brown Zone',
    quoteDate: '2026-01-15',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'HISTORICAL',
    verificationTier: 'historical_observation',
    verificationLabel: '2026 Guide Baseline (Pre-2027 Dealer Sheet)',
    sourceName: 'SK Ministry of Agriculture 2026 Crop Planning Guide',
    sourceUrl: 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-chem-guide-2026',
    category: 'crop_protection',
    productName: 'Crop Protection Reference (PMRA Registered)',
    specifications: '2026 SK Crop Planning Guide — Pre-2027 Dealer Sheet; verify active labels via Health Canada PMRA and confirm supplier CAD/L quotes',
    priceCad: 75,
    unit: 'CAD/acre (2026 Guide)',
    currency: 'CAD',
    location: 'Saskatchewan Dark Brown Zone',
    quoteDate: '2026-01-15',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'HISTORICAL',
    verificationTier: 'historical_observation',
    verificationLabel: '2026 Guide Baseline (Pre-2027 Dealer Sheet)',
    sourceName: 'SK Crop Planning Guide & Health Canada PMRA',
    sourceUrl: 'https://pr-rp.hc-sc.gc.ca/ls-re/index-eng.php',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-lube-sk-2026',
    category: 'lubricants',
    productName: '15W-40 Heavy-Duty Diesel Oil (Bulk Ref)',
    specifications: 'Indicative farm drum reference — confirm live Co-op / dealer bulk tote pricing',
    priceCad: 6.45,
    unit: 'CAD/litre (Est.)',
    currency: 'CAD',
    location: 'Saskatchewan Retail Baseline',
    quoteDate: '2026-12-15',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'Estimated Benchmark',
    sourceName: 'SK Farm Supply Estimate',
    sourceUrl: 'https://www.agric.gov.ab.ca/app21/farminputprices',
    moderationStatus: 'approved',
  },
  {
    id: 'obs-twine-20k-sk-2026',
    category: 'supplies',
    productName: 'Poly Baler Twine (20,000 ft / 170 lb Knot)',
    specifications: 'Normalized indicative reference ~$2.90 CAD / 1,000 ft (2-spool pack, pre-rebate; verify local retail flyer)',
    priceCad: 58.0,
    unit: 'CAD/bale (~$2.90/1,000 ft)',
    currency: 'CAD',
    location: 'Saskatchewan Retail Baseline',
    quoteDate: '2026-12-15',
    retrievedAt: '2026-12-31',
    freshnessStatus: 'ESTIMATED',
    verificationTier: 'estimated_index',
    verificationLabel: 'Estimated Benchmark',
    sourceName: 'SK Retail Twine Benchmark (Indicative)',
    sourceUrl: '',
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
  const publicUserQuotes = userQuotes
    .filter((q) => q && q.moderationStatus === 'approved')
    .map(({ submittedBy, ...pub }) => pub);
  const combined = [
    ...SEEDED_OBSERVATIONS,
    ...publicUserQuotes,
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
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin submissions are not allowed.' }, 403);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  // Silent honeypot trap for automated spam bots
  if (body && body.website && String(body.website).trim()) {
    return jsonResponse({ ok: true, note: 'Accepted.' }, 201);
  }

  if (env.SUBSCRIBERS_KV) {
    const clientIp = (globalThis.BalerSession && typeof globalThis.BalerSession.getClientIp === 'function')
      ? globalThis.BalerSession.getClientIp(request)
      : String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
    if (clientIp !== 'local') {
      const day = new Date().toISOString().slice(0, 10);
      const qKey = `ratelimit:inputs_ip:${clientIp}:${day}`;
      const qCount = Number(await env.SUBSCRIBERS_KV.get(qKey)) || 0;
      if (qCount >= 15) {
        return jsonResponse({ ok: false, error: 'Daily local quote submission limit reached. Please try again tomorrow.' }, 429);
      }
      try {
        await env.SUBSCRIBERS_KV.put(qKey, String(qCount + 1), { expirationTtl: 172800 });
      } catch { /* non-fatal */ }
    }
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
