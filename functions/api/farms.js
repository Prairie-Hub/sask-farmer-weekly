// © 2026 Baler AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
// GET/POST/DELETE /api/farms — User-isolated multi-farm profiles & saved economic calculation scenarios.

import './_session.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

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
  return String(val == null ? '' : val).trim().slice(0, max);
}

async function resolveAuthorizedEmail(request, bodyEmail, env) {
  const targetEmail = cleanStr(bodyEmail || '', 160).toLowerCase();
  const sess = globalThis.BalerSession;
  if (!sess || typeof sess.extractSessionToken !== 'function' || typeof sess.verifySessionToken !== 'function') {
    return { error: 'Unauthorized: session verification unavailable.', status: 401 };
  }
  const token = sess.extractSessionToken(request);
  if (!token) {
    return { error: 'Unauthorized: signed session required. Please sign in again.', status: 401 };
  }
  const verified = await sess.verifySessionToken(token, env);
  if (!verified.ok || !verified.email) {
    return { error: `Unauthorized: ${verified.error || 'invalid session.'}`, status: 401 };
  }
  if (targetEmail && verified.email !== targetEmail) {
    return { error: 'Forbidden: cross-user farm profile access denied.', status: 403 };
  }
  return { email: verified.email, sessionVerified: true };
}

const VALID_FERT_PRODUCTS = new Set([
  'urea', 'map', 'dap', 'ams', 'potash', 'nh3', 'uan', 'esn', 'elemental_s', 'mesz', 'custom',
]);

const VALID_BLEND_MODES = new Set(['exact_lb', 'dropdown', 'old_school']);
const VALID_APP_METHODS = new Set(['side_band', 'fall_nh3', 'split_n', 'seed_placed', 'broadcast']);

function sanitizePlot(p, idx) {
  const validMoisture = new Set(['dry', 'adequate', 'wet']);
  const validLandType = new Set(['crop', 'hay', 'pasture']);
  const validOwn = new Set(['owned', 'rented', 'split']);
  const blendMode = VALID_BLEND_MODES.has(p.blendMode) ? p.blendMode : 'exact_lb';
  const blendItems = Array.isArray(p.blendItems)
    ? p.blendItems.slice(0, 8).map((item) => ({
        productCode: VALID_FERT_PRODUCTS.has(item.productCode) ? item.productCode : 'custom',
        productLabel: cleanStr(item.productLabel || item.productCode || 'Fertilizer', 60),
        pct: Math.min(100, Math.max(0, Number(item.pct) || 0)),
        rateLbAc: Math.max(0, Number(item.rateLbAc) || 0),
      }))
    : [];
  const npks = p.computedNpks && typeof p.computedNpks === 'object' ? p.computedNpks : {};
  const cropName = cleanStr(p.crop || p.name || 'Canola', 60);
  const inferredLandType = /pasture|graz/i.test(cropName) ? 'pasture' : (/hay|forage|alfalfa|silage/i.test(cropName) ? 'hay' : 'crop');
  const landType = validLandType.has(p.landType) ? p.landType : inferredLandType;
  let acres = Math.max(0, Number(p.acres) || 0);
  const hasPlotSplit = p.ownedAcres != null || p.rentedAcres != null || validOwn.has(p.ownershipType);
  let ownershipType = validOwn.has(p.ownershipType) ? p.ownershipType : 'owned';
  let ownedAcres = acres;
  let rentedAcres = 0;
  if (hasPlotSplit) {
    if (ownershipType === 'owned' && p.ownedAcres == null && p.rentedAcres == null) {
      ownedAcres = acres;
      rentedAcres = 0;
    } else if (ownershipType === 'rented' && p.ownedAcres == null && p.rentedAcres == null) {
      ownedAcres = 0;
      rentedAcres = acres;
    } else {
      ownedAcres = Math.max(0, Math.round(Number(p.ownedAcres) || 0));
      rentedAcres = Math.max(0, Math.round(Number(p.rentedAcres) || 0));
      if (ownedAcres + rentedAcres > 0) acres = ownedAcres + rentedAcres;
      ownershipType = rentedAcres === 0 ? 'owned' : (ownedAcres === 0 ? 'rented' : 'split');
    }
  }
  const validYieldUnits = new Set(['bu', 't', 'cwt', 'lb']);
  const yieldUnit = validYieldUnits.has(p.yieldUnit) ? p.yieldUnit : (landType === 'hay' ? 't' : 'bu');
  const isCustomCrop = Boolean(p.isCustomCrop);
  const rentPerAcre = ownershipType === 'owned' ? 0 : Math.max(0, Math.min(500, Number(p.rentPerAcre) || 0));
  return {
    id: cleanStr(p.id || `plot_${idx + 1}`, 48),
    plotName: cleanStr(p.plotName || `Plot ${idx + 1}`, 80),
    crop: cropName,
    landType,
    isCustomCrop,
    yieldUnit,
    acres,
    ownershipType,
    ownedAcres,
    rentedAcres,
    rentPerAcre,
    hasExplicitOwnership: Boolean(hasPlotSplit),
    expectedYield: Math.max(0, Number(p.expectedYield || p.yield) || 0),
    targetPrice: Math.max(0, Number(p.targetPrice) || 0),
    expectedPrice: p.expectedPrice != null && Number(p.expectedPrice) > 0 ? Math.min(5000, Math.max(0, Number(p.expectedPrice))) : Math.max(0, Number(p.targetPrice) || 0),
    realizedPrice: p.realizedPrice != null && p.realizedPrice !== '' && Number(p.realizedPrice) > 0 ? Math.min(5000, Number(p.realizedPrice)) : null,
    soldPct: p.soldPct != null && p.soldPct !== '' ? Math.min(100, Math.max(0, Number(p.soldPct) || 0)) : 0,
    blendMode,
    totalBlendRateLbAc: Math.max(0, Number(p.totalBlendRateLbAc) || 0),
    blendItems,
    oldSchoolNpks: cleanStr(p.oldSchoolNpks || '', 40),
    oldSchoolNotes: cleanStr(p.oldSchoolNotes || '', 180),
    residualNLbAc: Math.max(0, Number(p.residualNLbAc != null ? p.residualNLbAc : 32) || 0),
    fieldMoisture: validMoisture.has(p.fieldMoisture) ? p.fieldMoisture : 'adequate',
    applicationMethod: VALID_APP_METHODS.has(p.applicationMethod) ? p.applicationMethod : 'side_band',
    estFertCostPerAc: Math.max(0, Number(p.estFertCostPerAc) || 0),
    computedNpks: {
      n: Math.max(0, Number(npks.n) || 0),
      p: Math.max(0, Number(npks.p) || 0),
      k: Math.max(0, Number(npks.k) || 0),
      s: Math.max(0, Number(npks.s) || 0),
    },
  };
}

const VALID_LIVE_TYPES = new Set(['cow_calf', 'backgrounding', 'feedlot']);
const VALID_CATTLE_CLASSES = new Set(['cow', 'calf', 'bull', 'replacement_heifer', 'backgrounder', 'fed_cattle', 'cull_cow', 'custom']);
const VALID_CATTLE_SEX = new Set(['cow', 'steer', 'heifer', 'bull', 'mixed', 'other']);
const VALID_OFF_CATS = new Set(['employment', 'custom_work', 'surface_lease', 'land_rent_in', 'other_off_farm', 'investments_other']);
const VALID_OFF_FREQS = new Set(['monthly', 'quarterly', 'semi_annual', 'annual', 'seasonal_custom']);
const LIVE_MONTH_KEYS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeHerdGroups(rawGroups) {
  if (!Array.isArray(rawGroups)) return [];
  const defaultLabels = {
    cow: 'Bred Cows',
    calf: 'Weaned Calves',
    bull: 'Herd Bulls',
    replacement_heifer: 'Replacement Heifers',
    backgrounder: 'Backgrounding / Yearlings',
    fed_cattle: 'Fed Cattle (Finish)',
    cull_cow: 'Cull Cows (D1/D2)',
    custom: 'Custom Livestock',
  };
  const defaultRole = { cow: 'breeding', bull: 'breeding', replacement_heifer: 'breeding', calf: 'market', backgrounder: 'market', fed_cattle: 'market', cull_cow: 'market', custom: 'market' };
  const defaultWt = { cow: 1350, calf: 560, bull: 2050, replacement_heifer: 925, backgrounder: 865, fed_cattle: 1395, cull_cow: 1350, custom: 140 };
  const defaultAge = { cow: 48, calf: 7, bull: 36, replacement_heifer: 15, backgrounder: 11, fed_cattle: 16, cull_cow: 78, custom: 12 };
  return rawGroups.slice(0, 24).map((g, idx) => {
    const cls = VALID_CATTLE_CLASSES.has(g && g.animalClass) ? g.animalClass : 'cow';
    const role = (g && (g.role === 'breeding' || g.role === 'market')) ? g.role : defaultRole[cls];
    const FIXED_SEX = { cow: 'cow', cull_cow: 'cow', replacement_heifer: 'heifer', bull: 'bull' };
    const sex = FIXED_SEX[cls] || (VALID_CATTLE_SEX.has(g && g.sex) ? g.sex : 'mixed');
    const species = cls === 'custom'
      ? cleanStr((g && g.species) || 'Custom', 40)
      : 'Cattle';
    const subClass = cleanStr((g && g.subClass) || '', 40);
    const priceUnit = (g && g.priceUnit === 'head') ? 'head' : 'lb';
    const pricePerHead = g && g.pricePerHead != null && Number(g.pricePerHead) > 0
      ? clampNum(g.pricePerHead, 1, 100000, null)
      : null;
    let sexSplits = null;
    if (cls === 'custom' && sex === 'mixed' && g && g.sexSplits && typeof g.sexSplits === 'object') {
      sexSplits = {
        femaleCount: Math.round(clampNum(g.sexSplits.femaleCount, 0, 50000, 0)),
        femalePrice: clampNum(g.sexSplits.femalePrice, 0, 100000, 0),
        maleCount: Math.round(clampNum(g.sexSplits.maleCount, 0, 50000, 0)),
        malePrice: clampNum(g.sexSplits.malePrice, 0, 100000, 0),
      };
    }
    const splitHeadSum = sexSplits ? (sexSplits.femaleCount + sexSplits.maleCount) : 0;
    const headCount = splitHeadSum > 0
      ? splitHeadSum
      : Math.round(clampNum(g && g.headCount, 0, 50000, 10));
    return {
      id: cleanStr((g && g.id) || `grp_${cls}_${idx + 1}`, 64),
      animalClass: cls,
      species,
      subClass,
      name: cleanStr((g && g.name) || (cls === 'custom' ? species : defaultLabels[cls]), 80),
      headCount,
      sex,
      ageMonths: Math.round(clampNum(g && g.ageMonths, 0, 240, defaultAge[cls])),
      weightLb: Math.round(clampNum(g && g.weightLb, cls === 'custom' ? 1 : 60, 3200, defaultWt[cls])),
      role,
      saleMonth: Math.round(clampNum(g && g.saleMonth, 1, 12, cls === 'backgrounder' ? 4 : (cls === 'fed_cattle' ? 5 : (cls === 'cull_cow' ? 11 : 10)))),
      priceUnit,
      pricePerLb: g && g.pricePerLb != null && Number(g.pricePerLb) > 0 ? clampNum(g.pricePerLb, cls === 'custom' ? 0.05 : 0.3, 25, null) : null,
      pricePerHead,
      expectedPrice: g && g.expectedPrice != null && g.expectedPrice !== '' && Number(g.expectedPrice) > 0 ? clampNum(g.expectedPrice, 0.05, 100000, null) : null,
      realizedPrice: g && g.realizedPrice != null && g.realizedPrice !== '' && Number(g.realizedPrice) > 0 ? clampNum(g.realizedPrice, 0.05, 100000, null) : null,
      headSold: g && g.headSold != null && g.headSold !== '' ? Math.round(clampNum(g.headSold, 0, headCount, 0)) : 0,
      sexSplits,
      registrationNumber: cleanStr((g && g.registrationNumber) || '', 64),
      lpiEnabled: g ? Boolean(g.lpiEnabled) : (role === 'market' && cls !== 'cull_cow' && cls !== 'custom'),
    };
  });
}

function sanitizeLivestockProfile(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const herdGroups = sanitizeHerdGroups(src.herdGroups);
  const rawEnts = Array.isArray(src.enterprises) ? src.enterprises : [];
  const enterprises = rawEnts.slice(0, 8).map((e, idx) => {
    const type = VALID_LIVE_TYPES.has(e && e.type) ? e.type : 'cow_calf';
    const base = {
      id: cleanStr((e && e.id) || `live_${type}_${idx + 1}`, 64),
      type,
      name: cleanStr((e && e.name) || (type === 'cow_calf' ? 'Cow-Calf Herd' : (type === 'backgrounding' ? 'Backgrounding Steers' : 'Feedlot Finishing')), 80),
      headCount: Math.round(clampNum(e && e.headCount, 0, 50000, type === 'cow_calf' ? 80 : 100)),
      saleMonth: Math.round(clampNum(e && e.saleMonth, 1, 12, type === 'cow_calf' ? 10 : (type === 'backgrounding' ? 4 : 5))),
      homeGrownFeedPct: clampNum(e && e.homeGrownFeedPct, 0, 100, type === 'cow_calf' ? 70 : 60),
      hayPriceTonne: clampNum(e && e.hayPriceTonne, 20, 600, 140),
      barleyPriceBu: clampNum(e && e.barleyPriceBu, 1.5, 18, 5.0),
      lpiEnabled: e ? Boolean(e.lpiEnabled !== false) : true,
      interestRatePct: clampNum(e && e.interestRatePct, 0, 25, 5.45),
    };
    if (type === 'cow_calf') {
      return {
        ...base,
        calfCropPct: clampNum(e.calfCropPct, 40, 105, 90),
        steerWeanLb: clampNum(e.steerWeanLb, 250, 900, 575),
        heiferWeanLb: clampNum(e.heiferWeanLb, 250, 850, 535),
        replaceRetainPct: clampNum(e.replaceRetainPct, 0, 40, 14),
        cullRatePct: clampNum(e.cullRatePct, 0, 40, 14),
        cullWeightLb: clampNum(e.cullWeightLb, 800, 2000, 1350),
        splitSaleNextMonth: e.splitSaleNextMonth !== false,
        steerPriceLb: e.steerPriceLb != null && Number(e.steerPriceLb) > 0 ? clampNum(e.steerPriceLb, 0.5, 20, null) : null,
        heiferPriceLb: e.heiferPriceLb != null && Number(e.heiferPriceLb) > 0 ? clampNum(e.heiferPriceLb, 0.5, 20, null) : null,
        cullPriceLb: e.cullPriceLb != null && Number(e.cullPriceLb) > 0 ? clampNum(e.cullPriceLb, 0.5, 10, null) : null,
        winterFeedDays: clampNum(e.winterFeedDays, 60, 280, 190),
        hayLbPerDay: clampNum(e.hayLbPerDay, 10, 65, 32),
        rentedPasturePct: clampNum(e.rentedPasturePct, 0, 100, 45),
        pastureAumRate: clampNum(e.pastureAumRate, 0, 150, 38),
        grazingMonths: clampNum(e.grazingMonths, 1, 9, 5),
        vetPerHead: clampNum(e.vetPerHead, 0, 400, 48),
        mineralPerHead: clampNum(e.mineralPerHead, 0, 300, 52),
        bullCostPerHead: clampNum(e.bullCostPerHead, 0, 500, 75),
        truckingCommPerSold: clampNum(e.truckingCommPerSold, 0, 300, 42),
        yardageLabourPerHead: clampNum(e.yardageLabourPerHead, 0, 600, 95),
        lpiPremiumPerHead: clampNum(e.lpiPremiumPerHead, 0, 250, 28),
        lpiFloorCwt: clampNum(e.lpiFloorCwt, 100, 1200, 560),
        financingPct: clampNum(e.financingPct, 0, 100, 0),
        herdDepPerHead: clampNum(e.herdDepPerHead, 0, 500, 85),
      };
    }
    const isFeedlot = type === 'feedlot';
    return {
      ...base,
      purchaseWeightLb: clampNum(e.purchaseWeightLb, 250, 1300, isFeedlot ? 850 : 560),
      targetSaleWeightLb: clampNum(e.targetSaleWeightLb, 450, 1800, isFeedlot ? 1395 : 865),
      adgLbDay: clampNum(e.adgLbDay, 0.8, 5.5, isFeedlot ? 3.2 : 2.1),
      deathLossPct: clampNum(e.deathLossPct, 0, 15, isFeedlot ? 1.2 : 1.5),
      placementMonth: Math.round(clampNum(e.placementMonth, 1, 12, 11)),
      purchasePriceLb: e.purchasePriceLb != null && Number(e.purchasePriceLb) > 0 ? clampNum(e.purchasePriceLb, 0.5, 20, null) : null,
      salePriceLb: e.salePriceLb != null && Number(e.salePriceLb) > 0 ? clampNum(e.salePriceLb, 0.5, 20, null) : null,
      salePriceCwt: e.salePriceCwt != null && Number(e.salePriceCwt) > 0 ? clampNum(e.salePriceCwt, 80, 900, null) : null,
      dressPct: clampNum(e.dressPct, 45, 70, 60),
      priceBasis: e.priceBasis === 'rail' ? 'rail' : 'live',
      barleyLbPerDay: clampNum(e.barleyLbPerDay, 0, 35, isFeedlot ? 20 : 7.5),
      hayLbPerDay: clampNum(e.hayLbPerDay, 0, 45, isFeedlot ? 7 : 14),
      yardagePerDay: clampNum(e.yardagePerDay, 0, 5, isFeedlot ? 0.75 : 0.65),
      vetPerHead: clampNum(e.vetPerHead, 0, 300, isFeedlot ? 32 : 28),
      truckingCommPerSold: clampNum(e.truckingCommPerSold, 0, 300, isFeedlot ? 55 : 48),
      lpiPremiumPerHead: clampNum(e.lpiPremiumPerHead, 0, 250, isFeedlot ? 32 : 26),
      lpiFloorCwt: clampNum(e.lpiFloorCwt, 100, 1200, isFeedlot ? 302 : 438),
      feederAssocFinanced: e.feederAssocFinanced !== false,
      depositPct: clampNum(e.depositPct, 5, 100, 5),
    };
  });
  const rawOa = src.operatingAssumptions && typeof src.operatingAssumptions === 'object' ? src.operatingAssumptions : {};
  const optClamp = (v, min, max) => (v != null && v !== '' && Number.isFinite(Number(v)) ? clampNum(v, min, max, null) : null);
  const operatingAssumptions = {
    yardagePerHead: optClamp(rawOa.yardagePerHead, 0, 1000),
    vetPerHead: optClamp(rawOa.vetPerHead, 0, 500),
    pasturePerHead: optClamp(rawOa.pasturePerHead, 0, 600),
    labourRepairsPerHead: optClamp(rawOa.labourRepairsPerHead, 0, 600),
    truckingPerSold: optClamp(rawOa.truckingPerSold, 0, 300),
    hayPriceTonne: optClamp(rawOa.hayPriceTonne, 20, 600),
    barleyPriceBu: optClamp(rawOa.barleyPriceBu, 1.5, 18),
  };
  return {
    enabled: Boolean(src.enabled && (herdGroups.length || enterprises.length)),
    premisesId: cleanStr(src.premisesId || '', 40),
    pastureAcres: clampNum(src.pastureAcres, 0, 500000, 0),
    hayAcres: clampNum(src.hayAcres, 0, 500000, 0),
    homeGrownFeedPct: clampNum(src.homeGrownFeedPct, 0, 100, 70),
    winterFeedDays: clampNum(src.winterFeedDays, 0, 365, 190),
    notes: cleanStr(src.notes || '', 240),
    operatingAssumptions,
    herdGroups,
    enterprises,
  };
}

function summarizeLivestockText(lp) {
  if (!lp || !lp.enabled) return '';
  const parts = [];
  if (lp.premisesId) parts.push(`PID ${lp.premisesId}`);
  if (Array.isArray(lp.herdGroups) && lp.herdGroups.length) {
    const active = lp.herdGroups.filter((g) => g && g.headCount > 0);
    const bySpecies = {};
    active.forEach((g) => {
      const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle')).trim() || 'Cattle';
      if (!bySpecies[sp]) bySpecies[sp] = { total: 0, groups: [] };
      bySpecies[sp].total += g.headCount;
      bySpecies[sp].groups.push(g);
    });
    const spList = Object.entries(bySpecies);
    if (spList.length > 1 || active.length > 5) {
      spList.forEach(([sp, info]) => {
        const top = info.groups.slice(0, 3).map((g) => `${g.headCount.toLocaleString()} ${g.name}`).join(', ');
        const more = info.groups.length > 3 ? ` +${info.groups.length - 3} more` : '';
        parts.push(`${info.total.toLocaleString()} ${sp} (${top}${more})`);
      });
    } else {
      active.forEach((g) => {
        parts.push(`${g.headCount.toLocaleString()} ${g.name} (${g.weightLb} lb)`);
      });
    }
  } else if (Array.isArray(lp.enterprises) && lp.enterprises.length) {
    lp.enterprises.slice(0, 4).forEach((e) => {
      const mIdx = Math.max(0, Math.min(11, (e.saleMonth || 10) - 1));
      const mLbl = e.type === 'cow_calf' && e.splitSaleNextMonth
        ? `${LIVE_MONTH_KEYS[mIdx]}/${LIVE_MONTH_KEYS[(mIdx + 1) % 12]}`
        : LIVE_MONTH_KEYS[mIdx];
      const lbl = e.type === 'cow_calf' ? 'Cow-Calf Pairs' : (e.type === 'backgrounding' ? 'Backgrounding Hd' : 'Feedlot Hd');
      parts.push(`${e.headCount.toLocaleString()} ${lbl} (${mLbl})`);
    });
  }
  if (!parts.length) return '';
  if (lp.pastureAcres > 0) parts.push(`${lp.pastureAcres.toLocaleString()} ac pasture`);
  if (lp.hayAcres > 0) parts.push(`${lp.hayAcres.toLocaleString()} ac hay`);
  return cleanStr(parts.join(' · '), 280);
}

function sanitizeOffFarmIncomes(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 12).map((s, idx) => {
    const cat = VALID_OFF_CATS.has(s && s.category) ? s.category : 'other_off_farm';
    const freq = VALID_OFF_FREQS.has(s && s.frequency) ? s.frequency : 'monthly';
    return {
      id: cleanStr((s && s.id) || `off_${cat}_${idx + 1}`, 64),
      category: cat,
      name: cleanStr((s && s.name) || 'Off-Farm Income', 100),
      annualAmount: clampNum(s && s.annualAmount, 0, 5000000, 0),
      frequency: freq,
      primaryMonth: Math.round(clampNum(s && s.primaryMonth, 1, 12, 3)),
      secondaryMonth: Math.round(clampNum(s && s.secondaryMonth, 1, 12, 10)),
      taxable: s ? s.taxable !== false : true,
      notes: cleanStr((s && s.notes) || '', 180),
    };
  });
}

function sanitizeInventory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 16).map((b, idx) => {
    const bu = Math.round(clampNum(b && b.bushelsInBin, 0, 2000000, 0));
    const cap = Math.round(clampNum(b && b.storageCapacityBu, 0, 2000000, Math.max(bu, 0)));
    return {
      id: cleanStr((b && b.id) || `bin_${idx + 1}`, 64),
      crop: cleanStr((b && b.crop) || 'Canola', 60),
      bushelsInBin: bu,
      contractedPct: clampNum(b && b.contractedPct, 0, 100, 0),
      avgContractedPrice: clampNum(b && b.avgContractedPrice, 0, 100, 0),
      storageCapacityBu: cap,
      binLocation: cleanStr((b && b.binLocation) || '', 60),
    };
  });
}

function sanitizeBalanceSheet(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {
    ownedLandValuePerAc: clampNum(src.ownedLandValuePerAc, 0, 25000, 0),
    machineryValue: clampNum(src.machineryValue, 0, 25000000, 0),
    operatingLocLimit: clampNum(src.operatingLocLimit, 0, 10000000, 0),
    termDebtTotal: clampNum(src.termDebtTotal, 0, 50000000, 0),
    annualDebtService: clampNum(src.annualDebtService, 0, 5000000, 0),
  };
  if (src.locAprPct != null && Number.isFinite(Number(src.locAprPct))) {
    out.locAprPct = clampNum(src.locAprPct, 0, 30, 5.45);
  }
  return out;
}

function sanitizeLandProfile(raw) {
  const lp = raw && typeof raw === 'object' ? raw : {};
  const validTextures = new Set(['clay_loam', 'heavy_clay', 'loam', 'sandy_loam', 'silt_loam', 'mixed', '']);
  const validSalinity = new Set(['none', 'low', 'moderate', 'high']);
  const validTillage = new Set(['zero_till', 'min_till', 'conventional']);
  const validSoilTest = new Set(['recent_2yr', '3_5yr', 'none']);
  const validEfp = new Set(['completed', 'in_progress', 'not_started']);
  const validWetland = new Set(['none', 'intact', 'partial_drained', 'wsa_permitted', 'planning_apply']);
  const validNeeds = new Set(['dugout_well', 'buried_pipeline', 'cross_fencing', 'wintering_site', 'marginal_forage', 'cover_soil_map']);
  const needs = Array.isArray(lp.grantNeeds)
    ? Array.from(new Set(lp.grantNeeds.map((x) => String(x || '').trim()).filter((x) => validNeeds.has(x))))
    : [];
  const om = lp.organicMatterPct != null && lp.organicMatterPct !== ''
    ? Math.round(clampNum(lp.organicMatterPct, 0, 15, 0) * 10) / 10
    : null;
  return {
    rmName: cleanStr(lp.rmName || '', 80),
    primaryLld: cleanStr(lp.primaryLld || '', 60),
    watershed: cleanStr(lp.watershed || '', 80),
    soilTexture: validTextures.has(lp.soilTexture) ? lp.soilTexture : '',
    organicMatterPct: om,
    salinityRisk: validSalinity.has(lp.salinityRisk) ? lp.salinityRisk : 'none',
    tillageSystem: validTillage.has(lp.tillageSystem) ? lp.tillageSystem : 'zero_till',
    soilTestStatus: validSoilTest.has(lp.soilTestStatus) ? lp.soilTestStatus : 'recent_2yr',
    efpStatus: validEfp.has(lp.efpStatus) ? lp.efpStatus : 'not_started',
    wetlandAcres: Math.max(0, Math.round(Number(lp.wetlandAcres) || 0)),
    wetlandStatus: validWetland.has(lp.wetlandStatus) ? lp.wetlandStatus : 'none',
    salineAcres: Math.max(0, Math.round(Number(lp.salineAcres) || 0)),
    bushAcres: Math.max(0, Math.round(Number(lp.bushAcres) || 0)),
    yardAcres: Math.max(0, Math.round(Number(lp.yardAcres) || 0)),
    grantNeeds: needs,
  };
}

function sanitizeFarm(input) {
  const validZones = new Set(['brown', 'dark_brown', 'black', 'gray', 'grey']);
  const rawZone = String(input.soilZone || '').toLowerCase();
  const zone = validZones.has(rawZone) ? rawZone : 'dark_brown';
  const rawPlots = Array.isArray(input.plots) ? input.plots : [];
  const plots = rawPlots.slice(0, 24).map((p, idx) => sanitizePlot(p, idx));

  const crops = Array.isArray(input.crops) && input.crops.length
    ? input.crops.slice(0, 24).map((c) => ({
        crop: cleanStr(c.crop || c.name, 60),
        acres: Math.max(0, Number(c.acres) || 0),
        expectedYield: Math.max(0, Number(c.expectedYield || c.yield) || 0),
        targetPrice: Math.max(0, Number(c.targetPrice) || 0),
        rotationSlot: cleanStr(c.rotationSlot || '', 40),
      }))
    : plots.filter((p) => p.landType === 'crop').map((p) => ({
        crop: p.crop,
        acres: p.acres,
        expectedYield: p.expectedYield,
        targetPrice: p.targetPrice,
        rotationSlot: p.plotName,
      }));
  const st = input.soilTest && typeof input.soilTest === 'object' ? input.soilTest : {};
  const validMoisture = new Set(['dry', 'adequate', 'wet']);
  const validLevel = new Set(['low', 'medium', 'high', 'verify_non_olsen', 'verify_method', 'verify_depth']);
  const validNSource = new Set(['urea', 'nh3', 'uan', 'split_esn']);
  const perms = input.aiSharing && typeof input.aiSharing === 'object' ? input.aiSharing : {};
  const livestockProfile = sanitizeLivestockProfile(input.livestockProfile);
  const offFarmIncomes = sanitizeOffFarmIncomes(input.offFarmIncomes);
  const inventory = sanitizeInventory(input.inventory);
  const balanceSheet = sanitizeBalanceSheet(input.balanceSheet);
  const landProfile = sanitizeLandProfile(input.landProfile);
  const cropYear = Math.round(clampNum(input.cropYear, 2024, 2035, 2026));
  const autoLiveSummary = summarizeLivestockText(livestockProfile);
  const rawTotalAc = Math.max(0, Number(input.totalAcres) || 0);
  const plotsHaveOwnership = plots.length > 0 && plots.some((p) => p.hasExplicitOwnership);
  const hasExplicitSplit = (input.ownedAcres != null && input.ownedAcres !== '') || (input.rentedAcres != null && input.rentedAcres !== '');
  let ownedAcres = 0;
  let rentedAcres = 0;
  let totalAcres = rawTotalAc;
  let ownedPct = Math.min(100, Math.max(0, Number(input.ownedPct != null ? input.ownedPct : 50) || 0));
  if (plotsHaveOwnership) {
    ownedAcres = Math.round(plots.reduce((s, p) => s + (Number(p.ownedAcres) || 0), 0));
    rentedAcres = Math.round(plots.reduce((s, p) => s + (Number(p.rentedAcres) || 0), 0));
    totalAcres = ownedAcres + rentedAcres;
    ownedPct = totalAcres > 0 ? Math.round((ownedAcres / totalAcres) * 100) : 100;
  } else if (hasExplicitSplit) {
    ownedAcres = Math.max(0, Math.round(Number(input.ownedAcres) || 0));
    rentedAcres = Math.max(0, Math.round(Number(input.rentedAcres) || 0));
    const sumSplit = ownedAcres + rentedAcres;
    if (sumSplit > 0) {
      totalAcres = sumSplit;
      ownedPct = Math.round((ownedAcres / sumSplit) * 100);
    } else {
      totalAcres = rawTotalAc;
      ownedPct = 50;
    }
  } else {
    ownedAcres = Math.round(totalAcres * (ownedPct / 100));
    rentedAcres = Math.max(0, Math.round(totalAcres - ownedAcres));
  }
  const cleanPlots = plots.map(({ hasExplicitOwnership: _h, ...rest }) => rest);
  return {
    id: cleanStr(input.id || `farm_${Date.now()}`, 64),
    farmName: cleanStr(input.farmName || 'My Saskatchewan Farm Portfolio', 120),
    cropYear,
    location: cleanStr(input.location || 'Central Saskatchewan', 120),
    soilZone: zone,
    totalAcres,
    ownedAcres,
    rentedAcres,
    ownedPct,
    isCustom: Boolean(input.isCustom),
    plots: cleanPlots,
    crops,
    inventory,
    balanceSheet,
    landProfile,
    cropRotation: cleanStr(input.cropRotation || 'Canola -> CWRS Wheat -> Pulse/Barley', 180),
    soilTest: {
      residualNLbAc: Math.max(0, Number(st.residualNLbAc) || 0),
      phosphorusLevel: validLevel.has(st.phosphorusLevel) ? st.phosphorusLevel : 'medium',
      sulphurLevel: validLevel.has(st.sulphurLevel) ? st.sulphurLevel : 'medium',
      fieldMoisture: validMoisture.has(st.fieldMoisture) ? st.fieldMoisture : 'adequate',
      plannedNSource: validNSource.has(st.plannedNSource) ? st.plannedNSource : 'urea',
      plannedNRateLbAc: Math.max(0, Number(st.plannedNRateLbAc) || 0),
    },
    livestockProfile,
    offFarmIncomes,
    livestock: cleanStr(input.livestock || autoLiveSummary || '', 200),
    machinery: cleanStr(input.machinery || '', 240),
    fertilizerProgram: cleanStr(input.fertilizerProgram || '', 240),
    landRentPerAcre: Math.max(0, Number(input.landRentPerAcre) || 0),
    otherExpensesPerAcre: Math.max(0, Number(input.otherExpensesPerAcre) || 0),
    aiSharing: {
      farmName: perms.farmName !== false,
      location: perms.location !== false,
      soilZone: perms.soilZone !== false,
      acres: perms.acres !== false,
      crops: perms.crops !== false,
      inventory: perms.inventory !== undefined ? Boolean(perms.inventory) : inventory.length > 0,
      soilTest: perms.soilTest !== false,
      livestock: perms.livestock !== undefined ? Boolean(perms.livestock) : livestockProfile.enabled,
      offFarm: Boolean(perms.offFarm),
      machinery: Boolean(perms.machinery),
      fertilizerProgram: perms.fertilizerProgram !== false,
      expenses: Boolean(perms.expenses),
      balanceSheet: Boolean(perms.balanceSheet),
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const auth = await resolveAuthorizedEmail(request, url.searchParams.get('email'), env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, farms: [], scenarios: [], storageMode: 'local_only' });
  }

  const [farmsRaw, scenRaw] = await Promise.all([
    env.SUBSCRIBERS_KV.get(`farms:${auth.email}`),
    env.SUBSCRIBERS_KV.get(`scenarios:${auth.email}`),
  ]);

  let farms = [];
  let scenarios = [];
  try { farms = farmsRaw ? JSON.parse(farmsRaw) : []; } catch { farms = []; }
  try { scenarios = scenRaw ? JSON.parse(scenRaw) : []; } catch { scenarios = []; }

  if (url.searchParams.get('export') === '1') {
    const [convRaw, legacyConvRaw, archRaw, subRaw, planRaw, docsRaw] = await Promise.all([
      env.SUBSCRIBERS_KV.get(`conv:${auth.email}`),
      env.SUBSCRIBERS_KV.get(`ai_convs:${auth.email}`),
      env.SUBSCRIBERS_KV.get(`farm_archive:${auth.email}`),
      env.SUBSCRIBERS_KV.get(`sub:${auth.email}`),
      env.SUBSCRIBERS_KV.get(`plan:${auth.email}`),
      env.SUBSCRIBERS_KV.get(`docs_meta:${auth.email}`),
    ]);
    let conversations = [];
    let farmArchive = [];
    let subscriber = null;
    let plan = null;
    let documentsMeta = [];
    try {
      const primary = convRaw ? JSON.parse(convRaw) : [];
      const legacy = legacyConvRaw ? JSON.parse(legacyConvRaw) : [];
      conversations = Array.isArray(primary) && primary.length ? primary : (Array.isArray(legacy) ? legacy : []);
    } catch { conversations = []; }
    try { farmArchive = archRaw ? JSON.parse(archRaw) : []; } catch { farmArchive = []; }
    try { plan = planRaw ? JSON.parse(planRaw) : null; } catch { plan = null; }
    try { documentsMeta = docsRaw ? JSON.parse(docsRaw) : []; } catch { documentsMeta = []; }
    try {
      if (subRaw) {
        const parsedSub = JSON.parse(subRaw);
        if (parsedSub && typeof parsedSub === 'object') {
          const { passwordHash, passwordSalt, ...safeSub } = parsedSub;
          subscriber = safeSub;
        }
      }
    } catch { subscriber = null; }
    return jsonResponse({
      ok: true,
      exportedAt: new Date().toISOString(),
      owner: auth.email,
      subscriber,
      plan,
      documentsMeta,
      farms,
      scenarios,
      conversations,
      farmArchive,
    });
  }

  return jsonResponse({ ok: true, owner: auth.email, farms, scenarios });
}

function safeParseArray(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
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

  const auth = await resolveAuthorizedEmail(request, body.email, env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, saved: true, storageMode: 'local_only' });
  }

  const action = cleanStr(body.action || 'save_farm', 40);

  if (action === 'delete_all_user_data') {
    return eraseAllUserData(env, auth.email);
  }

  if (action === 'delete_farm') {
    const farmId = cleanStr(body.farmId || (body.farm && body.farm.id) || '', 64);
    if (!farmId) return jsonResponse({ ok: false, error: 'Missing farmId.' }, 400);
    const raw = await env.SUBSCRIBERS_KV.get(`farms:${auth.email}`);
    const list = safeParseArray(raw).filter((f) => f && f.id !== farmId);
    await env.SUBSCRIBERS_KV.put(`farms:${auth.email}`, JSON.stringify(list));
    return jsonResponse({ ok: true, deleted: true, farmId, farms: list });
  }

  if (action === 'save_scenario') {
    const raw = await env.SUBSCRIBERS_KV.get(`scenarios:${auth.email}`);
    const list = safeParseArray(raw);
    const scenario = {
      id: cleanStr(body.scenario && body.scenario.id || `scen_${Date.now()}`, 64),
      farmId: cleanStr(body.scenario && body.scenario.farmId || '', 64),
      calculatorType: cleanStr(body.scenario && body.scenario.calculatorType || 'breakeven', 40),
      name: cleanStr(body.scenario && body.scenario.name || 'Saved Scenario', 120),
      inputs: (body.scenario && body.scenario.inputs) || {},
      outputs: (body.scenario && body.scenario.outputs) || {},
      savedAt: new Date().toISOString(),
    };
    const idx = list.findIndex((s) => s.id === scenario.id);
    if (idx >= 0) list[idx] = scenario;
    else list.unshift(scenario);
    await env.SUBSCRIBERS_KV.put(`scenarios:${auth.email}`, JSON.stringify(list.slice(0, 50)));
    return jsonResponse({ ok: true, scenario, scenarios: list.slice(0, 50) });
  }

  const farm = sanitizeFarm(body.farm || {});
  const raw = await env.SUBSCRIBERS_KV.get(`farms:${auth.email}`);
  const farms = safeParseArray(raw);
  const idx = farms.findIndex((f) => f.id === farm.id);
  if (idx >= 0) farms[idx] = farm;
  else farms.unshift(farm);

  await env.SUBSCRIBERS_KV.put(`farms:${auth.email}`, JSON.stringify(farms.slice(0, 12)));
  return jsonResponse({ ok: true, farm, farms: farms.slice(0, 12) });
}

async function listAllKeys(kv, prefix) {
  const keys = [];
  if (!kv || typeof kv.list !== 'function') return keys;
  let cursor = undefined;
  for (let page = 0; page < 50; page += 1) {
    const listed = await kv.list(cursor ? { prefix, cursor } : { prefix });
    if (listed && Array.isArray(listed.keys)) {
      for (const k of listed.keys) {
        if (k && k.name) keys.push(k.name);
      }
    }
    if (!listed || listed.list_complete !== false || !listed.cursor) break;
    cursor = listed.cursor;
  }
  return keys;
}

async function eraseAllUserData(env, email) {
  const kv = env && env.SUBSCRIBERS_KV;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const clearCookie = (globalThis.BalerSession && typeof globalThis.BalerSession.buildClearSessionCookie === 'function')
    ? globalThis.BalerSession.buildClearSessionCookie()
    : 'baler_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';

  if (kv) {
    const delKey = async (k) => {
      if (typeof kv.delete === 'function') {
        await kv.delete(k);
      } else {
        await kv.put(k, '[]');
      }
    };

    // Look up any associated Stripe customer IDs before deleting records
    const stripeCustomerIds = new Set();
    try {
      const [planRaw, subRaw, stripeEmailRaw, stripeCustDirect] = await Promise.all([
        kv.get(`plan:${normalizedEmail}`).catch(() => null),
        kv.get(`sub:${normalizedEmail}`).catch(() => null),
        kv.get(`stripe_email:${normalizedEmail}`).catch(() => null),
        kv.get(`stripe_cust:${normalizedEmail}`).catch(() => null),
      ]);
      for (const raw of [planRaw, subRaw, stripeEmailRaw]) {
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.stripeCustomerId) stripeCustomerIds.add(String(parsed.stripeCustomerId).trim());
        } catch {
          if (String(raw).startsWith('cus_')) stripeCustomerIds.add(String(raw).trim());
        }
      }
      if (stripeCustDirect && String(stripeCustDirect).trim()) {
        stripeCustomerIds.add(String(stripeCustDirect).trim());
      }
    } catch { /* non-fatal */ }

    const keysToDelete = [
      `farms:${normalizedEmail}`,
      `scenarios:${normalizedEmail}`,
      `conv:${normalizedEmail}`,
      `ai_convs:${normalizedEmail}`,
      `farm_archive:${normalizedEmail}`,
      `customer_agro_climate:${normalizedEmail}`,
      `sub:${normalizedEmail}`,
      `plan:${normalizedEmail}`,
      `docs_meta:${normalizedEmail}`,
      `stripe_email:${normalizedEmail}`,
      `stripe_cust:${normalizedEmail}`,
    ];
    for (const cid of stripeCustomerIds) {
      keysToDelete.push(`stripe_cust:${cid}`, `stripe_email:${cid}`);
    }
    await Promise.all(keysToDelete.map((k) => delKey(k)));

    // Paginated exact-segment cleanup of alert_sent: / agro_sent: tracking keys
    try {
      for (const prefix of ['alert_sent:', 'agro_sent:']) {
        const allNames = await listAllKeys(kv, prefix);
        const matches = allNames.filter((n) => {
          const nl = n.toLowerCase();
          return nl === `${prefix}${normalizedEmail}` || nl.startsWith(`${prefix}${normalizedEmail}|`) || nl.startsWith(`${prefix}${normalizedEmail}:`);
        });
        await Promise.all(matches.map((n) => delKey(n)));
      }
    } catch { /* non-fatal */ }

    // Anonymize feedback items matching email
    try {
      const fbRaw = await kv.get('feedback:items');
      if (fbRaw) {
        const fbList = JSON.parse(fbRaw);
        if (Array.isArray(fbList)) {
          let changed = false;
          const nextFb = fbList.map((item) => {
            if (item && String(item.email || '').trim().toLowerCase() === normalizedEmail) {
              changed = true;
              return { ...item, email: '', name: 'Deleted User' };
            }
            return item;
          });
          if (changed) await kv.put('feedback:items', JSON.stringify(nextFb));
        }
      }
    } catch { /* non-fatal */ }

    // Scrub user's entries from logs:ai_events
    try {
      const aiRaw = await kv.get('logs:ai_events');
      if (aiRaw) {
        const aiList = JSON.parse(aiRaw);
        if (Array.isArray(aiList)) {
          const nextAi = aiList.filter((entry) => !entry || String(entry.user || '').trim().toLowerCase() !== normalizedEmail);
          if (nextAi.length !== aiList.length) await kv.put('logs:ai_events', JSON.stringify(nextAi));
        }
      }
    } catch { /* non-fatal */ }

    // Scrub user's entries from inputs:user_quotes
    try {
      const qRaw = await kv.get('inputs:user_quotes');
      if (qRaw) {
        const qList = JSON.parse(qRaw);
        if (Array.isArray(qList)) {
          const nextQ = qList.filter((q) => !q || String(q.submittedBy || '').trim().toLowerCase() !== normalizedEmail);
          if (nextQ.length !== qList.length) await kv.put('inputs:user_quotes', JSON.stringify(nextQ));
        }
      }
    } catch { /* non-fatal */ }

    // Scrub user's entries/emails from directory:businesses, directory:listings, directory:reports
    const matchesUserEmail = (obj) => {
      if (!obj || typeof obj !== 'object') return false;
      for (const field of ['submittedBy', 'ownerEmail', 'email', 'reporterEmail', 'reportedBy', 'contactEmail']) {
        if (String(obj[field] || '').trim().toLowerCase() === normalizedEmail) return true;
      }
      return false;
    };
    for (const dirKey of ['directory:businesses', 'directory:listings', 'directory:reports']) {
      try {
        const dRaw = await kv.get(dirKey);
        if (dRaw) {
          const dList = JSON.parse(dRaw);
          if (Array.isArray(dList)) {
            const nextD = dList.filter((item) => !matchesUserEmail(item));
            if (nextD.length !== dList.length) await kv.put(dirKey, JSON.stringify(nextD));
          }
        }
      } catch { /* non-fatal */ }
    }
  }

  // Optional D1 cleanup (BALER_DB.farm_documents primary; legacy DB fallback)
  if (env && env.BALER_DB && typeof env.BALER_DB.prepare === 'function') {
    try {
      await env.BALER_DB.prepare('DELETE FROM farm_documents WHERE lower(user_email) = ?').bind(normalizedEmail).run();
    } catch { /* non-fatal */ }
  }
  if (env && env.DB && typeof env.DB.prepare === 'function') {
    try {
      await env.DB.prepare('DELETE FROM farm_documents WHERE lower(user_email) = ?').bind(normalizedEmail).run();
    } catch { /* non-fatal */ }
    try {
      await env.DB.prepare('DELETE FROM documents WHERE lower(user_email) = ?').bind(normalizedEmail).run();
    } catch { /* non-fatal */ }
    try {
      await env.DB.prepare('DELETE FROM documents WHERE lower(owner_email) = ?').bind(normalizedEmail).run();
    } catch { /* non-fatal */ }
  }

  // Optional R2 cleanup (BALER_DOCS primary; legacy DOCS_BUCKET fallback)
  const r2Prefixes = [
    `${normalizedEmail}/`,
    `docs/${normalizedEmail}/`,
    `docs/${encodeURIComponent(normalizedEmail)}/`,
  ];
  for (const bucket of [env && env.BALER_DOCS, env && env.DOCS_BUCKET]) {
    if (!bucket || typeof bucket.list !== 'function' || typeof bucket.delete !== 'function') continue;
    for (const pfx of r2Prefixes) {
      try {
        let cursor = undefined;
        for (let page = 0; page < 20; page += 1) {
          const listed = await bucket.list(cursor ? { prefix: pfx, cursor } : { prefix: pfx });
          const keys = (listed && Array.isArray(listed.objects) ? listed.objects : []).map((o) => o && o.key).filter(Boolean);
          if (keys.length) await bucket.delete(keys);
          if (!listed || !listed.truncated || !listed.cursor) break;
          cursor = listed.cursor;
        }
      } catch { /* non-fatal */ }
    }
  }

  // Revoke all existing sessions for the deleted user immediately
  if (globalThis.BalerSession && typeof globalThis.BalerSession.revokeUserSessions === 'function') {
    await globalThis.BalerSession.revokeUserSessions(normalizedEmail, env);
  }

  return new Response(JSON.stringify({ ok: true, deletedAll: true, owner: normalizedEmail }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': clearCookie,
    },
  });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  if (globalThis.BalerSession && typeof globalThis.BalerSession.isAllowedOrigin === 'function' && !globalThis.BalerSession.isAllowedOrigin(request)) {
    return jsonResponse({ ok: false, error: 'Forbidden: cross-origin request not allowed.' }, 403);
  }
  const url = new URL(request.url);
  const auth = await resolveAuthorizedEmail(request, url.searchParams.get('email'), env);
  if (auth.error) return jsonResponse({ ok: false, error: auth.error }, auth.status);

  if (url.searchParams.get('all') === '1') {
    return eraseAllUserData(env, auth.email);
  }

  const farmId = cleanStr(url.searchParams.get('farmId') || '', 64);
  const scenarioId = cleanStr(url.searchParams.get('scenarioId') || '', 64);
  if (!env.SUBSCRIBERS_KV) {
    return jsonResponse({ ok: true, deleted: true });
  }

  if (scenarioId) {
    const raw = await env.SUBSCRIBERS_KV.get(`scenarios:${auth.email}`);
    const list = safeParseArray(raw).filter((s) => s && s.id !== scenarioId);
    await env.SUBSCRIBERS_KV.put(`scenarios:${auth.email}`, JSON.stringify(list));
    return jsonResponse({ ok: true, scenarios: list });
  }

  if (farmId) {
    const raw = await env.SUBSCRIBERS_KV.get(`farms:${auth.email}`);
    const list = safeParseArray(raw).filter((f) => f && f.id !== farmId);
    await env.SUBSCRIBERS_KV.put(`farms:${auth.email}`, JSON.stringify(list));
    return jsonResponse({ ok: true, farms: list });
  }

  return jsonResponse({ ok: false, error: 'Missing farmId or scenarioId.' }, 400);
}
