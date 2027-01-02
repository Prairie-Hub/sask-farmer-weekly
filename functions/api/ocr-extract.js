// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// POST /api/ocr-extract — Structured OCR extraction for Soil-Test PDFs, Grain Scale Tickets,
// and Dealer Input Quotes. Consent-gated ONLY: never auto-writes OCR output to KV.

import './_session.js';

const VALID_DOC_TYPES = new Set(['soil_test', 'grain_ticket', 'dealer_quote']);
const ALLOWED_MIME_RE = /^(application\/pdf|image\/(png|jpe?g|webp|gif|heic|heif)|text\/plain)$/i;
const MAX_BASE64_LEN = 12 * 1024 * 1024; // ~9 MB raw binary ceiling
const DAILY_IP_LIMIT = 30;
const ACTIVE_BOC_FX_USDCAD = 1.4394;
const SHORT_TON_TO_METRIC_TONNE = 1.10231;

const CROP_BU_LB = {
  canola: 50,
  wheat: 60,
  cwrs: 60,
  durum: 60,
  cwad: 60,
  pea: 60,
  peas: 60,
  lentil: 60,
  lentils: 60,
  barley: 48,
  oat: 34,
  oats: 34,
  flax: 56,
};

const SK_INPUT_BENCHMARKS = [
  { id: 'urea', re: /\b(urea|46-0-0)\b/i, name: 'Granular Urea (46-0-0)', usdShortTon: 634, unit: 'CAD/tonne', isFert: true },
  { id: 'nh3', re: /\b(nh3|anhydrous|82-0-0)\b/i, name: 'Anhydrous Ammonia / NH3 (82-0-0)', usdShortTon: 1003, unit: 'CAD/tonne', isFert: true },
  { id: 'map', re: /\b(map|11-52-0)\b/i, name: 'MAP Phosphate (11-52-0)', usdShortTon: 1003, unit: 'CAD/tonne', isFert: true },
  { id: 'dap', re: /\b(dap|18-46-0)\b/i, name: 'DAP Phosphate (18-46-0)', usdShortTon: 937, unit: 'CAD/tonne', isFert: true },
  { id: 'potash', re: /\b(potash|mop|0-0-60)\b/i, name: 'Potash / MOP (0-0-60)', usdShortTon: 507, unit: 'CAD/tonne', isFert: true },
  { id: 'uan', re: /\b(uan|28-0-0)\b/i, name: 'UAN 28% Liquid (28-0-0)', usdShortTon: 429, unit: 'CAD/tonne', isFert: true },
  { id: 'diesel', re: /\b(diesel|marked|dyed|fuel)\b/i, name: 'Farm Diesel — Marked Est. (SK)', priceCad: 1.72, unit: 'CAD/litre', isFert: false },
  { id: 'twine', re: /\b(twine|baler\s*twine)\b/i, name: 'Poly Baler Twine (20,000 ft)', priceCad: 58.0, unit: 'CAD/bale', isFert: false },
  { id: 'herbicide', re: /\b(glyphos|roundup|herbicide)\b/i, name: 'Crop Protection Reference (2026 Guide)', priceCad: 75.0, unit: 'CAD/acre', isFert: false },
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

function cleanStr(val, max = 160) {
  return String(val == null ? '' : val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function toNum(val) {
  if (val == null || val === '') return null;
  const n = Number(String(val).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

function round2(n) {
  return n == null || !Number.isFinite(n) ? null : Math.round(n * 100) / 100;
}

async function fetchLiveBocFx(env) {
  const fallback = { usdCad: ACTIVE_BOC_FX_USDCAD, obsDate: '2026-12-29', source: 'cached_fallback' };
  if (env && String(env.OFFLINE_MODE || '').toLowerCase() === 'true') return fallback;
  const kv = env && env.SUBSCRIBERS_KV;
  if (kv) {
    try {
      const cached = await kv.get('fx:boc:usdcad', 'json');
      if (cached && Number.isFinite(cached.usdCad) && cached.usdCad > 1.0 && cached.usdCad < 2.0) {
        return cached;
      }
    } catch (_) {}
  }
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
    const resp = await fetch('https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1', {
      signal: ctrl ? ctrl.signal : undefined,
      headers: { 'User-Agent': 'BalerTwine-OCR/1.0' },
    });
    if (timer) clearTimeout(timer);
    if (!resp.ok) return fallback;
    const data = await resp.json();
    const obs = data && Array.isArray(data.observations) ? data.observations[data.observations.length - 1] : null;
    const val = obs && obs.FXUSDCAD ? Number(obs.FXUSDCAD.v) : NaN;
    if (!Number.isFinite(val) || val < 1.0 || val > 2.0) return fallback;
    return { usdCad: Math.round(val * 10000) / 10000, obsDate: String(obs.d || ''), source: 'boc_valet_live' };
  } catch (_) {
    return fallback;
  }
}

function buPerTonneForCrop(cropName) {
  const low = String(cropName || '').toLowerCase();
  for (const [key, lb] of Object.entries(CROP_BU_LB)) {
    if (low.includes(key)) return 2204.62262 / lb;
  }
  return 2204.62262 / 60;
}

function buildCarryoverFlags(extracted) {
  const flags = [];
  const ph = toNum(extracted && extracted.ph);
  const om = toNum(extracted && extracted.omPct);
  const ec = toNum(extracted && extracted.salinityMsCm);
  if (ph != null && ph >= 7.5) {
    flags.push({
      severity: 'warning',
      code: 'high_ph_carryover',
      title: `High Soil pH (${ph.toFixed(1)}) — Herbicide Carryover Risk`,
      detail: 'Alkaline soils (pH >= 7.5) slow microbial breakdown of Group 2 (sulfonylurea/imidazolinone) and some Group 14/27 actives. Verify registered Health Canada PMRA re-cropping intervals before seeding pulses, canola, or oats.',
    });
  }
  if (om != null && om <= 2.0) {
    flags.push({
      severity: 'warning',
      code: 'low_om_carryover',
      title: `Low Organic Matter (${om.toFixed(1)}%) — Soil-Residual & Carryover Sensitivity`,
      detail: 'Low OM (<= 2.0%) reduces herbicide adsorption and increases carryover/crop-injury sensitivity, especially following dry seasons. Confirm field history and registered PMRA label restrictions with a licensed P.Ag.',
    });
  }
  if (ec != null && ec >= 2.0) {
    flags.push({
      severity: 'info',
      code: 'elevated_salinity',
      title: `Elevated Salinity / EC (${ec.toFixed(2)} mS/cm)`,
      detail: 'Moderate salinity can reduce emergence in sensitive pulses and lower safe seed-placed fertilizer tolerance.',
    });
  }
  return flags;
}

function buildSoilTestProposal(extracted) {
  const patch = {};
  const parts = [];
  if (extracted.nLbAc != null) {
    patch.residualNLbAc = Math.max(0, Math.min(250, Math.round(extracted.nLbAc)));
    parts.push(`Residual N: ${patch.residualNLbAc} lb/ac`);
  }
  const depthStr = String(extracted.sampleDepth || '').trim();
  const isPTopsoilDepth = !depthStr || /\b0\s*[-–]\s*(?:6\s*(?:\\?"|in(?:ch(?:es)?)?)|15\s*cm)(?=\s|$|[,;.)])/i.test(depthStr);
  const isSFullDepth = !depthStr || /\b0\s*[-–]\s*(?:24\s*(?:\\?"|in(?:ch(?:es)?)?)|60\s*cm)(?=\s|$|[,;.)])/i.test(depthStr);
  let phosphorusMethodWarning = null;
  if (extracted.pPpm != null) {
    const pMethStr = String(extracted.pMethod || '').trim();
    if (/bray|mehlich|kelowna/i.test(pMethStr)) {
      patch.phosphorusLevel = 'verify_non_olsen';
      phosphorusMethodWarning = `Non-Olsen P extraction method detected (${pMethStr}) — confirm low/medium/high rating directly on your lab sheet with a licensed SK P.Ag.`;
      parts.push(`P: ${extracted.pPpm} ppm (${pMethStr} — verify rating on lab sheet)`);
    } else if (!pMethStr) {
      patch.phosphorusLevel = 'verify_method';
      phosphorusMethodWarning = 'Phosphorus extraction method not detected on lab sheet — confirm Olsen-P vs. Bray/Mehlich/Kelowna before using low/medium/high ratings.';
      parts.push(`P: ${extracted.pPpm} ppm (method not detected — verify Olsen-P)`);
    } else if (!isPTopsoilDepth) {
      patch.phosphorusLevel = 'verify_depth';
      phosphorusMethodWarning = `Phosphorus sample depth (${depthStr}) is not a standard 0–6" / 0–15 cm topsoil sample — verify low/medium/high rating with a licensed SK P.Ag.`;
      parts.push(`P: ${extracted.pPpm} ppm (depth ${depthStr} — verify rating)`);
    } else {
      patch.phosphorusLevel = extracted.pPpm < 10 ? 'low' : (extracted.pPpm < 20 ? 'medium' : 'high');
      parts.push(`P: ${extracted.pPpm} ppm (${patch.phosphorusLevel})`);
    }
  }
  let sulphurDepthWarning = null;
  if (extracted.sLbAc != null) {
    if (!isSFullDepth) {
      patch.sulphurLevel = 'verify_depth';
      sulphurDepthWarning = `Sulphur sample depth (${depthStr}) is not a standard 0–24" / 0–60 cm profile sample — verify low/medium/high SO4-S rating with a licensed SK P.Ag.`;
      parts.push(`S: ${extracted.sLbAc} lb/ac (depth ${depthStr} — verify rating)`);
    } else {
      patch.sulphurLevel = extracted.sLbAc < 15 ? 'low' : (extracted.sLbAc < 30 ? 'medium' : 'high');
      parts.push(`S: ${extracted.sLbAc} lb/ac (${patch.sulphurLevel})`);
    }
  }
  if (extracted.ph != null) parts.push(`pH: ${extracted.ph}`);
  if (extracted.omPct != null) parts.push(`OM: ${extracted.omPct}%`);
  if (extracted.pMethod) parts.push(`P method: ${extracted.pMethod}`);
  if (extracted.sampleDepth) parts.push(`Depth: ${extracted.sampleDepth}`);
  const warningParts = [phosphorusMethodWarning, sulphurDepthWarning].filter(Boolean);
  const methodNote = warningParts.length
    ? `${warningParts.join(' ')} Standard low/medium/high ratings assume 0–6" Olsen-P and 0–24" SO4-S.`
    : 'Note: low/medium/high P and S classifications assume 0–6" Olsen-P and 0–24" SO4-S. Verify extraction method and sampling depth on the lab report with a licensed SK P.Ag.';
  return {
    target: 'soilTest',
    consentRequired: true,
    methodNote,
    ...(phosphorusMethodWarning ? { phosphorusMethodWarning } : {}),
    ...(sulphurDepthWarning ? { sulphurDepthWarning } : {}),
    summary: parts.length
      ? `Update Soil Test Profile (Review & Confirm) — ${parts.join(' · ')}`
      : 'No numeric soil test fields detected to propose for profile update.',
    patch,
  };
}

function buildGrainTicketProposal(extracted) {
  const crop = cleanStr(extracted.crop || 'Canola', 60);
  const patch = {};
  const parts = [crop];
  if (extracted.netBushels != null) {
    patch.crop = crop;
    patch.bushelsDelta = Math.round(extracted.netBushels);
    parts.push(`${Math.round(extracted.netBushels).toLocaleString()} bu`);
  } else if (extracted.netTonnes != null) {
    const bu = Math.round(extracted.netTonnes * buPerTonneForCrop(crop));
    patch.crop = crop;
    patch.bushelsDelta = bu;
    parts.push(`${extracted.netTonnes.toFixed(2)} t (~${bu.toLocaleString()} bu)`);
  }
  if (extracted.pricePerBu != null) {
    patch.pricePerBu = round2(extracted.pricePerBu);
    parts.push(`$${patch.pricePerBu.toFixed(2)}/bu`);
  }
  if (extracted.grade) {
    patch.grade = cleanStr(extracted.grade, 32);
    parts.push(patch.grade);
  }
  return {
    target: 'inventory',
    consentRequired: true,
    summary: Object.keys(patch).length
      ? `Log Grain Ticket to Bin Inventory (Review & Confirm) — ${parts.join(' · ')}`
      : 'No grain ticket quantities detected to propose for inventory update.',
    patch,
  };
}

function computeDealerFairPriceGauge(extracted, liveFx) {
  const productText = cleanStr(extracted.productName || extracted.rawProduct || '', 140);
  const priceCad = toNum(extracted.priceCadTonne != null ? extracted.priceCadTonne : extracted.priceCad);
  if (!productText || priceCad == null || priceCad <= 0) return null;

  const bm = SK_INPUT_BENCHMARKS.find((b) => b.re.test(productText));
  if (!bm) return null;

  const fxRate = (liveFx && Number.isFinite(liveFx.usdCad)) ? liveFx.usdCad : ACTIVE_BOC_FX_USDCAD;
  const benchmarkCad = bm.isFert
    ? Math.round(bm.usdShortTon * fxRate * SHORT_TON_TO_METRIC_TONNE)
    : Number(bm.priceCad);

  const deltaCad = round2(priceCad - benchmarkCad);
  const deltaPct = round2(((priceCad - benchmarkCad) / benchmarkCad) * 100);
  const verdict = deltaPct <= -5
    ? 'below_benchmark'
    : (deltaPct >= 5 ? 'above_benchmark' : 'near_benchmark');
  const absPct = Math.abs(deltaPct).toFixed(1);
  const absDelta = Math.abs(deltaCad).toFixed(benchmarkCad < 20 ? 2 : 0);
  const refPhrase = bm.isFert
    ? `estimated FX-converted U.S. DTN retail reference of $${benchmarkCad.toFixed(benchmarkCad < 20 ? 2 : 0)} (${bm.name}; excludes local SK freight, rebates & terms — not a verified SK dealer price index)`
    : `estimated SK reference of $${benchmarkCad.toFixed(benchmarkCad < 20 ? 2 : 0)} (${bm.name}; indicative only — excludes local freight, rebates & terms)`;
  const summaryText = verdict === 'below_benchmark'
    ? `Dealer quote ($${priceCad.toFixed(benchmarkCad < 20 ? 2 : 0)} ${bm.unit}) is ${absPct}% ($${absDelta}) below the ${refPhrase}.`
    : (verdict === 'above_benchmark'
        ? `Dealer quote ($${priceCad.toFixed(benchmarkCad < 20 ? 2 : 0)} ${bm.unit}) is ${absPct}% ($${absDelta}) above the ${refPhrase}.`
        : `Dealer quote ($${priceCad.toFixed(benchmarkCad < 20 ? 2 : 0)} ${bm.unit}) is within ±5% of the ${refPhrase}.`);

  return {
    benchmarkCad,
    benchmarkLabel: bm.name,
    deltaCad,
    deltaPct,
    verdict,
    summaryText,
    fxUsdCad: fxRate,
  };
}

function parseSoilTestText(text) {
  const src = String(text || '');
  const labM = src.match(/\b(Agvise|A&L|ALS|Farmers Edge|Down To Earth|Prairie Soil|Vantage|Element)\b[^\n,]{0,40}/i);
  const dateM = src.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/);
  const nM = src.match(/\b(?:nitrate|residual\s*n|total\s*n|no3(?:-n)?|\bn\b)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:lb\/ac|lbs?\/ac|lb|lbs)?/i);
  const pM = src.match(/\b(?:phosphorus|phosphate|olsen\s*p|bray\s*p|\bp\b)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:ppm|mg\/kg)?/i);
  const kM = src.match(/\b(?:potassium|potash|\bk\b)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:ppm|mg\/kg)?/i);
  const sM = src.match(/\b(?:sulphur|sulfur|sulphate|so4(?:-s)?|\bs\b)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:lb\/ac|lbs?\/ac|ppm)?/i);
  const phM = src.match(/\bpH\s*[:=\-]?\s*(\d(?:\.\d{1,2})?)/i);
  const omM = src.match(/\b(?:organic\s*matter|o\.?m\.?)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  const ecM = src.match(/\b(?:salinity|e\.?c\.?|soluble\s*salts?)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:ms\/cm|ds\/m)?/i);
  const pMethodM = src.match(/\b(Olsen|Bray(?:-1|-2)?|Mehlich-?3|Kelowna)\b/i);
  const depthM = src.match(/\b((?:0|6|15)\s*[-–]\s*(?:6|12|15|24|30|60)\s*(?:\\?"|in(?:ch(?:es)?)?|cm))(?=\s|$|[,;.)])/i);

  return {
    lab: labM ? cleanStr(labM[0], 80) : null,
    sampleDate: dateM ? cleanStr(dateM[1], 24) : null,
    pMethod: pMethodM ? cleanStr(pMethodM[1], 24) : null,
    sampleDepth: depthM ? cleanStr(depthM[1], 24) : null,
    nLbAc: nM ? round2(toNum(nM[1])) : null,
    pPpm: pM ? round2(toNum(pM[1])) : null,
    kPpm: kM ? round2(toNum(kM[1])) : null,
    sLbAc: sM ? round2(toNum(sM[1])) : null,
    ph: phM ? round2(toNum(phM[1])) : null,
    omPct: omM ? round2(toNum(omM[1])) : null,
    salinityMsCm: ecM ? round2(toNum(ecM[1])) : null,
  };
}

function parseGrainTicketText(text) {
  const src = String(text || '');
  const elevM = src.match(/\b(Viterra|Cargill|Richardson|G3|P&H|Parrish & Heimbecker|Paterson|AGT|Bunge|Alliance Grain|Louis Dreyfus)\b[^\n,]{0,40}/i);
  const cropM = src.match(/\b(canola|cwrs\s+wheat|spring\s+wheat|cwrs|cwad\s+durum|durum|yellow\s+peas?|field\s+peas?|peas?|red\s+lentils?|green\s+lentils?|lentils?|barley|oats?|flax|mustard)\b/i);
  const gradeM = src.match(/\b(?:grade\s*[:=\-]?\s*)?(1\s*can(?:ada)?|2\s*can(?:ada)?|#1\s*cwrs|#2\s*cwrs|1\s*cwrs|2\s*cwrs|1\s*cwad|2\s*cwad|no\.?\s*[123]\s+[a-z]{2,8})\b/i);
  const netTM = src.match(/\b(?:net(?:\s*weight|\s*wt)?\s*[:=\-]?\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d+)?)\s*(?:mt|tonnes?|t\b)\b/i);
  const netBuM = src.match(/\b(?:net\s*[:=\-]?\s*)?(\d{1,5}(?:,\d{3})*(?:\.\d+)?)\s*(?:bu|bushels?)\b/i);
  const moistM = src.match(/\bmoisture\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  const dockM = src.match(/\bdockage\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  const protM = src.match(/\bprotein\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  const priceM = src.match(/\$\s*(\d+(?:\.\d+)?)\s*(?:\/\s*bu|per\s*bu)/i);
  const dateM = src.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/);

  const crop = cropM ? cleanStr(cropM[1], 40) : null;
  const netTonnes = netTM ? round2(toNum(netTM[1])) : null;
  let netBushels = netBuM ? round2(toNum(netBuM[1])) : null;
  if (netBushels == null && netTonnes != null && crop) {
    netBushels = round2(netTonnes * buPerTonneForCrop(crop));
  }

  return {
    elevator: elevM ? cleanStr(elevM[0], 80) : null,
    crop,
    grade: gradeM ? cleanStr(gradeM[1] || gradeM[0], 32) : null,
    netTonnes,
    netBushels,
    moisturePct: moistM ? round2(toNum(moistM[1])) : null,
    dockagePct: dockM ? round2(toNum(dockM[1])) : null,
    proteinPct: protM ? round2(toNum(protM[1])) : null,
    pricePerBu: priceM ? round2(toNum(priceM[1])) : null,
    ticketDate: dateM ? cleanStr(dateM[1], 24) : null,
  };
}

function parseDealerQuoteText(text, liveFx) {
  const src = String(text || '');
  const fxRate = (liveFx && Number.isFinite(liveFx.usdCad)) ? liveFx.usdCad : ACTIVE_BOC_FX_USDCAD;
  const prodMatch = SK_INPUT_BENCHMARKS.find((b) => b.re.test(src));
  const productName = prodMatch ? prodMatch.name : (cleanStr(src.split(/[\n,]/)[0], 80) || null);
  const supplierM = src.match(/\b(Nutrien|Co-?op|Cargill|Viterra|G3|P&H|Richardson|Blair'?s|Sharpe'?s|FCL|Federated Co-?op|GFL)\b[^\n,]{0,40}/i);
  const dateM = src.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/);

  const usdStM = src.match(/\$\s*(\d{1,4}(?:,\d{3})*(?:\.\d+)?)\s*(?:usd)?\s*\/\s*(?:st|short\s*ton)\b/i)
    || src.match(/(\d{1,4}(?:,\d{3})*(?:\.\d+)?)\s*usd\s*\/\s*(?:st|short\s*ton)\b/i);
  const cadTM = src.match(/\$\s*(\d{1,4}(?:,\d{3})*(?:\.\d+)?)\s*(?:cad)?\s*\/\s*(?:t|mt|tonne)\b/i);
  const cadLM = src.match(/\$\s*(\d+(?:\.\d+)?)\s*(?:cad)?\s*\/\s*(?:l|litre|liter)\b/i);
  const cadGenericM = src.match(/\$\s*(\d{1,4}(?:,\d{3})*(?:\.\d+)?)/);

  let rawPrice = null;
  let rawUnit = 'CAD/tonne';
  let currency = 'CAD';
  let priceCad = null;
  let convertedFromUsdShortTon = false;

  if (usdStM) {
    rawPrice = toNum(usdStM[1]);
    rawUnit = 'USD/st';
    currency = 'USD';
    priceCad = rawPrice != null ? Math.round(rawPrice * fxRate * SHORT_TON_TO_METRIC_TONNE) : null;
    convertedFromUsdShortTon = true;
  } else if (cadTM) {
    rawPrice = toNum(cadTM[1]);
    rawUnit = 'CAD/tonne';
    priceCad = rawPrice != null ? round2(rawPrice) : null;
  } else if (cadLM) {
    rawPrice = toNum(cadLM[1]);
    rawUnit = 'CAD/litre';
    priceCad = rawPrice != null ? round2(rawPrice) : null;
  } else if (cadGenericM) {
    rawPrice = toNum(cadGenericM[1]);
    rawUnit = prodMatch ? prodMatch.unit : 'CAD/tonne';
    priceCad = rawPrice != null ? round2(rawPrice) : null;
  }

  return {
    productName,
    supplierName: supplierM ? cleanStr(supplierM[0], 80) : null,
    quoteDate: dateM ? cleanStr(dateM[1], 24) : null,
    rawPrice: round2(rawPrice),
    rawUnit,
    currency,
    priceCad,
    priceCadTonne: rawUnit === 'CAD/tonne' || convertedFromUsdShortTon ? priceCad : null,
    unit: convertedFromUsdShortTon ? 'CAD/tonne' : rawUnit,
    convertedFromUsdShortTon,
    fxUsdCad: fxRate,
  };
}

function getGeminiPromptForDocType(docType) {
  if (docType === 'soil_test') {
    return 'Extract this soil test lab report into STRICT JSON with keys: lab (string|null), sampleDate (string|null), pMethod (string|null, e.g. "Olsen", "Bray", "Mehlich-3", "Kelowna"), sampleDepth (string|null, e.g. "0-6\\"", "0-24\\""), nLbAc (number|null), pPpm (number|null), kPpm (number|null), sLbAc (number|null), ph (number|null), omPct (number|null), salinityMsCm (number|null). Use null for any unreadable or missing value. Do NOT invent values.';
  }
  if (docType === 'grain_ticket') {
    return 'Extract this Canadian grain elevator scale ticket into STRICT JSON with keys: elevator (string|null), crop (string|null), grade (string|null), netTonnes (number|null), netBushels (number|null), moisturePct (number|null), dockagePct (number|null), proteinPct (number|null), pricePerBu (number|null), ticketDate (string|null). Use null for any unreadable or missing value. Do NOT invent values.';
  }
  return 'Extract this agricultural dealer input quote into STRICT JSON with keys: productName (string|null), supplierName (string|null), quoteDate (string|null), rawPrice (number|null), rawUnit (string|null, e.g. "USD/st", "CAD/tonne", "CAD/litre", "CAD/bale"), currency (string, "USD" or "CAD"). Use null for any unreadable or missing value. Do NOT invent values.';
}

async function callGeminiStructuredExtraction(env, docType, mimeType, base64Data, textHint) {
  const apiKey = String(env.GEMINI_API_KEY || '').trim();
  const model = String(env.GEMINI_OCR_MODEL || 'gemini-2.5-flash').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const parts = [{ text: getGeminiPromptForDocType(docType) }];
  if (textHint) parts.push({ text: `Additional text hint:\n${textHint}` });
  if (base64Data && mimeType && mimeType !== 'text/plain') {
    parts.push({ inlineData: { mimeType, data: base64Data } });
  }

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.0,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });
    if (timer) clearTimeout(timer);
    if (!resp.ok) return null;
    const data = await resp.json();
    const rawTxt = data && data.candidates && data.candidates[0] && data.candidates[0].content && Array.isArray(data.candidates[0].content.parts)
      ? data.candidates[0].content.parts
          .filter((p) => p && !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('')
      : '';
    if (!rawTxt.trim()) return null;
    return JSON.parse(rawTxt);
  } catch (_) {
    if (timer) clearTimeout(timer);
    return null;
  }
}

function normalizeDealerQuoteObject(obj, liveFx) {
  const fxRate = (liveFx && Number.isFinite(liveFx.usdCad)) ? liveFx.usdCad : ACTIVE_BOC_FX_USDCAD;
  const rawPrice = toNum(obj.rawPrice != null ? obj.rawPrice : obj.priceCad);
  const rawUnit = cleanStr(obj.rawUnit || obj.unit || 'CAD/tonne', 32);
  const currency = String(obj.currency || '').toUpperCase() === 'USD' || /\busd\b/i.test(rawUnit) ? 'USD' : 'CAD';
  const isShortTon = /\b(st|short\s*ton)\b/i.test(rawUnit);
  let priceCad = rawPrice;
  let convertedFromUsdShortTon = false;
  if (rawPrice != null && currency === 'USD' && isShortTon) {
    priceCad = Math.round(rawPrice * fxRate * SHORT_TON_TO_METRIC_TONNE);
    convertedFromUsdShortTon = true;
  } else if (rawPrice != null && currency === 'USD') {
    priceCad = round2(rawPrice * fxRate);
  }
  const unit = convertedFromUsdShortTon ? 'CAD/tonne' : rawUnit;
  return {
    productName: obj.productName ? cleanStr(obj.productName, 120) : null,
    supplierName: obj.supplierName ? cleanStr(obj.supplierName, 80) : null,
    quoteDate: obj.quoteDate ? cleanStr(obj.quoteDate, 24) : null,
    rawPrice: round2(rawPrice),
    rawUnit,
    currency,
    priceCad: round2(priceCad),
    priceCadTonne: unit === 'CAD/tonne' ? round2(priceCad) : null,
    unit,
    convertedFromUsdShortTon,
    fxUsdCad: fxRate,
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // 1. Strict Origin check
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin OCR extraction requests are not allowed.' }, 403);
  }

  // 2. Route-level verified session check (no guest fallback when SUBSCRIBERS_KV is bound)
  let hasVerifiedSession = false;
  try {
    if (
      globalThis.BalerSession &&
      typeof globalThis.BalerSession.extractSessionToken === 'function' &&
      typeof globalThis.BalerSession.verifySessionToken === 'function'
    ) {
      const tok = globalThis.BalerSession.extractSessionToken(request);
      if (tok) {
        const verified = await globalThis.BalerSession.verifySessionToken(tok, env);
        hasVerifiedSession = Boolean(verified && verified.ok && verified.email);
      }
    }
  } catch (_) { /* non-fatal */ }
  if (env && env.SUBSCRIBERS_KV && !hasVerifiedSession) {
    return jsonResponse({ ok: false, authRequired: true, error: 'Please sign in to scan documents.' }, 401);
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

  const docType = cleanStr(body && body.docType, 32).toLowerCase();
  if (!VALID_DOC_TYPES.has(docType)) {
    return jsonResponse({ ok: false, error: 'Invalid docType. Expected soil_test, grain_ticket, or dealer_quote.' }, 400);
  }

  const mimeType = cleanStr((body && body.mimeType) || 'text/plain', 80).toLowerCase();
  const base64Data = String((body && body.base64Data) || '').replace(/^data:[^;]+;base64,/i, '').trim();
  const textHint = cleanStr((body && body.textHint) || '', 12000);

  if (!base64Data && !textHint) {
    return jsonResponse({ ok: false, error: 'Provide either base64Data or textHint to extract.' }, 400);
  }
  if (base64Data && (!ALLOWED_MIME_RE.test(mimeType) || base64Data.length > MAX_BASE64_LEN)) {
    return jsonResponse({ ok: false, error: 'Unsupported file MIME type or file exceeds size limit.' }, 400);
  }

  // 3. Per-IP daily rate limit (30/day authenticated; never writes OCR content to KV!)
  if (env && env.SUBSCRIBERS_KV) {
    const clientIp = (globalThis.BalerSession && typeof globalThis.BalerSession.getClientIp === 'function')
      ? globalThis.BalerSession.getClientIp(request)
      : String(request.headers.get('CF-Connecting-IP') || 'local').trim().slice(0, 64);
    if (clientIp !== 'local') {
      const day = new Date().toISOString().slice(0, 10);
      const rlKey = `ratelimit:ocr_ip:${clientIp}:${day}`;
      const count = Number(await env.SUBSCRIBERS_KV.get(rlKey)) || 0;
      if (count >= DAILY_IP_LIMIT) {
        return jsonResponse({
          ok: false,
          error: 'Daily OCR extraction limit (30/day) reached. Please try again tomorrow.',
        }, 429);
      }
      try {
        await env.SUBSCRIBERS_KV.put(rlKey, String(count + 1), { expirationTtl: 172800 });
      } catch (_) { /* non-fatal */ }
    }
  }

  const isOffline = env && String(env.OFFLINE_MODE || '').toLowerCase() === 'true';
  const hasGemini = Boolean(env && env.GEMINI_API_KEY && !isOffline);
  const liveFx = docType === 'dealer_quote' ? await fetchLiveBocFx(env) : null;

  let extracted = null;
  let extractionEngine = 'regex_fallback';

  if (hasGemini) {
    const gemOut = await callGeminiStructuredExtraction(env, docType, mimeType, base64Data, textHint);
    if (gemOut && typeof gemOut === 'object') {
      extractionEngine = 'gemini_2_5_flash';
      if (docType === 'soil_test') {
        extracted = {
          lab: gemOut.lab ? cleanStr(gemOut.lab, 80) : null,
          sampleDate: gemOut.sampleDate ? cleanStr(gemOut.sampleDate, 24) : null,
          pMethod: gemOut.pMethod ? cleanStr(gemOut.pMethod, 24) : null,
          sampleDepth: gemOut.sampleDepth ? cleanStr(gemOut.sampleDepth, 24) : null,
          nLbAc: round2(toNum(gemOut.nLbAc)),
          pPpm: round2(toNum(gemOut.pPpm)),
          kPpm: round2(toNum(gemOut.kPpm)),
          sLbAc: round2(toNum(gemOut.sLbAc)),
          ph: round2(toNum(gemOut.ph)),
          omPct: round2(toNum(gemOut.omPct)),
          salinityMsCm: round2(toNum(gemOut.salinityMsCm)),
        };
      } else if (docType === 'grain_ticket') {
        const crop = gemOut.crop ? cleanStr(gemOut.crop, 60) : null;
        const netTonnes = round2(toNum(gemOut.netTonnes));
        let netBushels = round2(toNum(gemOut.netBushels));
        if (netBushels == null && netTonnes != null && crop) {
          netBushels = round2(netTonnes * buPerTonneForCrop(crop));
        }
        extracted = {
          elevator: gemOut.elevator ? cleanStr(gemOut.elevator, 80) : null,
          crop,
          grade: gemOut.grade ? cleanStr(gemOut.grade, 32) : null,
          netTonnes,
          netBushels,
          moisturePct: round2(toNum(gemOut.moisturePct)),
          dockagePct: round2(toNum(gemOut.dockagePct)),
          proteinPct: round2(toNum(gemOut.proteinPct)),
          pricePerBu: round2(toNum(gemOut.pricePerBu)),
          ticketDate: gemOut.ticketDate ? cleanStr(gemOut.ticketDate, 24) : null,
        };
      } else {
        extracted = normalizeDealerQuoteObject(gemOut, liveFx);
      }
    }
  }

  // Deterministic regex fallback for offline mode, unit tests, or if Gemini fails
  if (!extracted && textHint) {
    extractionEngine = 'regex_fallback';
    if (docType === 'soil_test') {
      extracted = parseSoilTestText(textHint);
    } else if (docType === 'grain_ticket') {
      extracted = parseGrainTicketText(textHint);
    } else {
      extracted = parseDealerQuoteText(textHint, liveFx);
    }
  }

  const hasMeaningfulExtraction = (type, ext) => {
    if (!ext || typeof ext !== 'object') return false;
    if (type === 'soil_test') {
      return ext.nLbAc != null || ext.pPpm != null || ext.kPpm != null || ext.sLbAc != null
        || ext.ph != null || ext.omPct != null || ext.salinityMsCm != null || Boolean(ext.lab);
    }
    if (type === 'grain_ticket') {
      return ext.netTonnes != null || ext.netBushels != null || ext.pricePerBu != null
        || ext.moisturePct != null || ext.dockagePct != null || ext.proteinPct != null;
    }
    return ext.rawPrice != null || ext.priceCad != null;
  };

  if (!extracted || !hasMeaningfulExtraction(docType, extracted)) {
    return jsonResponse({
      ok: false,
      error: 'Could not extract structured fields from this document. Provide clearer textHint or enable Gemini OCR.',
    }, 422);
  }

  // Strictly consent-gated response — NEVER auto-write OCR output to KV!
  if (docType === 'soil_test') {
    const carryoverFlags = buildCarryoverFlags(extracted);
    const proposedProfileUpdate = buildSoilTestProposal(extracted);
    return jsonResponse({
      ok: true,
      docType,
      engine: extractionEngine,
      consentRequired: true,
      extracted,
      carryoverFlags,
      proposedProfileUpdate,
    });
  }

  if (docType === 'grain_ticket') {
    const proposedProfileUpdate = buildGrainTicketProposal(extracted);
    return jsonResponse({
      ok: true,
      docType,
      engine: extractionEngine,
      consentRequired: true,
      extracted,
      proposedProfileUpdate,
    });
  }

  // dealer_quote
  const fairPriceGauge = computeDealerFairPriceGauge(extracted, liveFx);
  return jsonResponse({
    ok: true,
    docType,
    engine: extractionEngine,
    consentRequired: true,
    fx: liveFx,
    extracted,
    fairPriceGauge,
  });
}
