// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
// Unified Modular Farm Economics Engine Entry Point (/src/economics/index.js).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./validation/index.js'),
      require('./crop-profitability/index.js'),
      require('./fertilizer/index.js'),
      require('./crop-rotation/index.js'),
      require('./machinery/index.js'),
      require('./livestock/index.js'),
      require('./cashflow/index.js'),
      require('./sensitivity/index.js'),
      require('./grain-marketing/index.js'),
      require('./harvest/index.js'),
      require('./brrm/index.js'),
      require('./land/index.js'),
      require('./tax/index.js')
    );
  } else {
    root.BalerEconomics = factory(
      root.BalerEconomicsValidation,
      root.BalerEconomicsCropProfitability,
      root.BalerEconomicsFertilizer,
      root.BalerEconomicsCropRotation,
      root.BalerEconomicsMachinery,
      root.BalerEconomicsLivestock,
      root.BalerEconomicsCashFlow,
      root.BalerEconomicsSensitivity,
      root.BalerEconomicsGrainMarketing,
      root.BalerEconomicsHarvest,
      root.BalerEconomicsBrrm,
      root.BalerEconomicsLand,
      root.BalerEconomicsTax
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (V, Crop, Fert, Rot, Mach, Live, Cf, Sens, Gm, Harv, Brrm, Land, Tax) {
  'use strict';

  function calculateGddSeries(dailyTemps = [], baseC = 5) {
    let cumulative = 0;
    const days = (Array.isArray(dailyTemps) ? dailyTemps : []).map((d) => {
      const tMax = V.num(d.highC, 0);
      const tMin = V.num(d.lowC, 0);
      const mean = (tMax + tMin) / 2;
      const gdd = V.round2(Math.max(0, mean - baseC));
      cumulative = V.round2(cumulative + gdd);
      return { date: d.date || '', highC: tMax, lowC: tMin, gdd, cumulativeGdd: cumulative };
    });
    return { baseC, totalGdd: cumulative, days };
  }

  const SEEDING_CROP_DEFAULTS = {
    'Canola': { crop: 'Canola', targetPlantsSqFt: 6.5, tkwG: 5.5, germPct: 92, mortPct: 35, lbPerBu: 50, bagLb: 50, targetRange: '5–8 plants/ft²', defaultSeedPricePerLb: 14.5 },
    'CWRS Spring Wheat': { crop: 'CWRS Spring Wheat', targetPlantsSqFt: 26, tkwG: 36, germPct: 94, mortPct: 12, lbPerBu: 60, bagLb: 50, targetRange: '24–28 plants/ft²', defaultSeedPricePerLb: 0.28 },
    'CWAD Durum': { crop: 'CWAD Durum', targetPlantsSqFt: 24, tkwG: 42, germPct: 92, mortPct: 15, lbPerBu: 60, bagLb: 50, targetRange: '22–26 plants/ft²', defaultSeedPricePerLb: 0.34 },
    'Yellow Peas': { crop: 'Yellow Peas', targetPlantsSqFt: 8, tkwG: 230, germPct: 90, mortPct: 12, lbPerBu: 60, bagLb: 50, targetRange: '7–9 plants/ft²', defaultSeedPricePerLb: 0.32 },
    'Lentils': { crop: 'Lentils', targetPlantsSqFt: 12, tkwG: 40, germPct: 90, mortPct: 15, lbPerBu: 60, bagLb: 50, targetRange: '11–13 plants/ft²', defaultSeedPricePerLb: 0.65 },
    'Feed Barley': { crop: 'Feed Barley', targetPlantsSqFt: 23, tkwG: 42, germPct: 93, mortPct: 12, lbPerBu: 48, bagLb: 50, targetRange: '22–25 plants/ft²', defaultSeedPricePerLb: 0.24 },
    'Milling Oats': { crop: 'Milling Oats', targetPlantsSqFt: 25, tkwG: 34, germPct: 92, mortPct: 12, lbPerBu: 34, bagLb: 50, targetRange: '22–28 plants/ft²', defaultSeedPricePerLb: 0.22 },
    'Flaxseed': { crop: 'Flaxseed', targetPlantsSqFt: 32, tkwG: 6.0, germPct: 90, mortPct: 25, lbPerBu: 56, bagLb: 50, targetRange: '30–40 plants/ft²', defaultSeedPricePerLb: 0.60 },
    'Potatoes (Seed)': { crop: 'Potatoes (Seed)', targetPlantsSqFt: 0.45, tkwG: 57000, germPct: 95, mortPct: 5, lbPerBu: 100, bagLb: 100, targetRange: '18–24 cwt/ac (cut seed)', defaultSeedPricePerLb: 0.22 },
    'Soybeans': { crop: 'Soybeans', targetPlantsSqFt: 4.5, tkwG: 175, germPct: 90, mortPct: 12, lbPerBu: 60, bagLb: 50, targetRange: '180k–210k seeds/ac', defaultSeedPricePerLb: 0.95 },
    'Corn (Grain/Silage)': { crop: 'Corn (Grain/Silage)', targetPlantsSqFt: 0.75, tkwG: 290, germPct: 95, mortPct: 6, lbPerBu: 56, bagLb: 50, targetRange: '30k–34k plants/ac', defaultSeedPricePerLb: 5.5 },
    'Sunflowers': { crop: 'Sunflowers', targetPlantsSqFt: 0.5, tkwG: 65, germPct: 92, mortPct: 10, lbPerBu: 30, bagLb: 50, targetRange: '20k–24k plants/ac', defaultSeedPricePerLb: 11.0 },
    'Perennial Forages': { crop: 'Perennial Forages', targetPlantsSqFt: 25, tkwG: 2.2, germPct: 88, mortPct: 30, lbPerBu: 60, bagLb: 50, targetRange: '8–12 lb/ac blend', defaultSeedPricePerLb: 5.2 },
    'Industrial Hemp': { crop: 'Industrial Hemp', targetPlantsSqFt: 12, tkwG: 17, germPct: 88, mortPct: 20, lbPerBu: 44, bagLb: 50, targetRange: '10–14 plants/ft²', defaultSeedPricePerLb: 2.4 },
  };

  function resolveSeedingPreset(name) {
    const low = String(name || '').toLowerCase();
    if (SEEDING_CROP_DEFAULTS[name]) return SEEDING_CROP_DEFAULTS[name];
    if (low.includes('potato')) return SEEDING_CROP_DEFAULTS['Potatoes (Seed)'];
    if (low.includes('soy')) return SEEDING_CROP_DEFAULTS['Soybeans'];
    if (low.includes('corn')) return SEEDING_CROP_DEFAULTS['Corn (Grain/Silage)'];
    if (low.includes('sunflower')) return SEEDING_CROP_DEFAULTS['Sunflowers'];
    if (low.includes('forage') || low.includes('alfalfa') || low.includes('brome') || low.includes('sainfoin') || low.includes('milkvetch') || low.includes('wheatgrass')) return SEEDING_CROP_DEFAULTS['Perennial Forages'];
    if (low.includes('hemp')) return SEEDING_CROP_DEFAULTS['Industrial Hemp'];
    if (low.includes('canola') || low.includes('mustard') || low.includes('camelina')) return SEEDING_CROP_DEFAULTS['Canola'];
    if (low.includes('durum')) return SEEDING_CROP_DEFAULTS['CWAD Durum'];
    if (low.includes('wheat') || low.includes('cwrs') || low.includes('rye') || low.includes('triticale')) return SEEDING_CROP_DEFAULTS['CWRS Spring Wheat'];
    if (low.includes('pea') || low.includes('faba') || low.includes('bean')) return SEEDING_CROP_DEFAULTS['Yellow Peas'];
    if (low.includes('lentil') || low.includes('chickpea')) return SEEDING_CROP_DEFAULTS['Lentils'];
    if (low.includes('barley')) return SEEDING_CROP_DEFAULTS['Feed Barley'];
    if (low.includes('oat')) return SEEDING_CROP_DEFAULTS['Milling Oats'];
    if (low.includes('flax') || low.includes('buckwheat') || low.includes('coriander')) return SEEDING_CROP_DEFAULTS['Flaxseed'];
    return SEEDING_CROP_DEFAULTS['Canola'];
  }

  function calculateSeedingRate(raw = {}) {
    const preset = resolveSeedingPreset(raw.crop || 'Canola');
    const acres = Math.max(0, V.num(raw.acres, 640));
    const targetPlantsSqFt = Math.max(0.1, V.num(raw.targetPlantsSqFt, preset.targetPlantsSqFt));
    const tkwG = Math.max(0.5, V.num(raw.tkwG, preset.tkwG));
    const germPct = Math.max(10, Math.min(100, V.num(raw.germPct, preset.germPct)));
    const mortPct = Math.max(0, Math.min(80, V.num(raw.mortPct, preset.mortPct)));
    const lbPerBu = Math.max(0, V.num(raw.lbPerBu, preset.lbPerBu));
    const seedPricePerLb = Math.max(0, V.num(raw.seedPricePerLb, preset.defaultSeedPricePerLb));

    const survFrac = Math.max(0.05, (germPct / 100) * (1 - mortPct / 100));
    const rateLbAc = (targetPlantsSqFt * tkwG * 9.603336) / (survFrac * 100);
    const rateKgHa = rateLbAc * 1.12085;
    const rateBuAc = lbPerBu > 0 ? rateLbAc / lbPerBu : null;
    const totalLb = rateLbAc * acres;
    const totalBu = rateBuAc != null ? rateBuAc * acres : null;
    const totalTonnes = totalLb / 2204.62;
    const bags50Lb = totalLb > 0 ? Math.ceil(totalLb / 50) : 0;
    const totes2000Lb = Number((totalLb / 2000).toFixed(2));
    const seedCostPerAc = rateLbAc * seedPricePerLb;
    const totalSeedCost = seedCostPerAc * acres;

    return {
      crop: raw.crop || preset.crop,
      targetRange: preset.targetRange,
      acres: V.round2(acres),
      targetPlantsSqFt: V.round2(targetPlantsSqFt),
      tkwG: V.round2(tkwG),
      germPct: V.round2(germPct),
      mortPct: V.round2(mortPct),
      effectiveSurvivalPct: V.round2(survFrac * 100),
      rateLbAc: V.round2(rateLbAc),
      rateKgHa: V.round2(rateKgHa),
      rateBuAc: rateBuAc != null ? V.round2(rateBuAc) : null,
      totalLb: V.round2(totalLb),
      totalBu: totalBu != null ? V.round2(totalBu) : null,
      totalTonnes: V.round2(totalTonnes),
      bags50Lb,
      totes2000Lb,
      seedPricePerLb: Number(seedPricePerLb.toFixed(3)),
      seedCostPerAc: V.round2(seedCostPerAc),
      totalSeedCost: V.round2(totalSeedCost),
    };
  }

  function classifyRotationFamily(cropName) {
    const low = String(cropName || '').toLowerCase();
    if (/canola|mustard|rapeseed/.test(low)) return 'brassica';
    if (/\bpea\b|peas|lentil|chickpea|faba/.test(low)) return 'pulse';
    if (/durum|wheat|cwrs|cwad|cwrw/.test(low)) return 'wheat';
    if (/flax/.test(low)) return 'flax';
    if (/barley|oat|rye|triticale|canary/.test(low)) return 'cereal';
    if (/soy/.test(low)) return 'soy';
    if (/hay|alfalfa|pasture|forage|grass/.test(low)) return 'forage';
    return 'other';
  }

  function minGapInSequence(seqFamilies, targetFam) {
    const idxs = [];
    for (let i = 0; i < seqFamilies.length; i += 1) {
      if (seqFamilies[i] === targetFam) idxs.push(i);
    }
    if (idxs.length <= 1) return idxs.length === 1 ? seqFamilies.length : 99;
    let minGap = seqFamilies.length;
    for (let i = 0; i < idxs.length; i += 1) {
      const a = idxs[i];
      const b = idxs[(i + 1) % idxs.length];
      const gap = b > a ? (b - a) : (seqFamilies.length - a + b);
      if (gap < minGap) minGap = gap;
    }
    return minGap;
  }

  function auditRotationDiseaseBreaks(plots = [], archiveYears = [], soilZone = 'dark_brown') {
    const cropPlots = (Array.isArray(plots) ? plots : []).filter(
      (p) => p && p.landType !== 'pasture' && p.landType !== 'hay' && Number(p.acres) > 0
    );
    const totalAc = cropPlots.reduce((s, p) => s + (Number(p.acres) || 0), 0) || 0;
    const zLow = String(soilZone || '').toLowerCase();
    const isWetZone = zLow === 'black' || zLow === 'gray' || zLow === 'grey';

    let canolaAc = 0;
    let pulseAc = 0;
    let cerealAc = 0;
    const plotFindings = [];
    let highCount = 0;
    let watchCount = 0;

    cropPlots.forEach((p, idx) => {
      const ac = Number(p.acres) || 0;
      const curFam = classifyRotationFamily(p.crop);
      if (curFam === 'brassica') canolaAc += ac;
      if (curFam === 'pulse' || curFam === 'soy') pulseAc += ac;
      if (curFam === 'wheat' || curFam === 'cereal') cerealAc += ac;

      const rawSeq = Array.isArray(p.rotation) && p.rotation.filter(Boolean).length
        ? p.rotation.filter(Boolean).map((x) => String(x).trim())
        : String(p.cropRotation || p.crop || '')
            .split(/\s*(?:->|→|,|\/)\s*/)
            .map((x) => x.trim())
            .filter(Boolean);
      const seq = rawSeq.length ? rawSeq : [String(p.crop || 'Crop')];
      const fams = seq.map(classifyRotationFamily);

      const flags = [];
      let status = 'ok';
      const raise = (lvl, msg) => {
        flags.push({ level: lvl, message: msg });
        if (lvl === 'high') status = 'high';
        else if (lvl === 'watch' && status !== 'high') status = 'watch';
      };

      const brCount = fams.filter((f) => f === 'brassica').length;
      if (brCount > 0 && fams.length >= 2) {
        const gap = minGapInSequence(fams, 'brassica');
        if (gap === 1) raise('high', 'Back-to-back Canola/Mustard — severe clubroot & blackleg risk (use ≥1-in-3 break)');
        else if (gap === 2) raise('watch', '1-in-2 Canola rotation — tight clubroot/blackleg interval (SK recommends 1-in-3 or 1-in-4)');
      }
      const plCount = fams.filter((f) => f === 'pulse').length;
      if (plCount > 0 && fams.length >= 2) {
        const gap = minGapInSequence(fams, 'pulse');
        if (gap <= 3) raise('high', `Pea/Lentil repeated every ${gap} yr — high Aphanomyces root rot risk (target ≥1-in-6)`);
        else if (gap <= 5) raise('watch', `1-in-${gap} Pulse rotation — monitor for Aphanomyces (SK recommends ≥1-in-6)`);
      }
      const whCount = fams.filter((f) => f === 'wheat').length;
      if (whCount > 1 && fams.length >= 2 && minGapInSequence(fams, 'wheat') === 1) {
        raise('watch', 'Back-to-back Wheat/Durum — elevated FHB & leaf spot residue carryover');
      }
      const fxCount = fams.filter((f) => f === 'flax').length;
      if (fxCount > 0 && fams.length >= 2 && minGapInSequence(fams, 'flax') < 3) {
        raise('watch', 'Tight Flax rotation — pasmo & Fusarium wilt risk (target ≥1-in-3)');
      }

      if (status === 'high') highCount += 1;
      else if (status === 'watch') watchCount += 1;

      plotFindings.push({
        id: p.id || `plot_${idx + 1}`,
        plotName: p.plotName || `Plot ${idx + 1}`,
        crop: p.crop || seq[0],
        acres: ac,
        sequence: seq,
        status,
        flags: flags.length ? flags : [{ level: 'ok', message: 'Healthy disease-break interval logged' }],
      });
    });

    const canolaSharePct = totalAc > 0 ? V.round2((canolaAc / totalAc) * 100) : 0;
    const pulseSharePct = totalAc > 0 ? V.round2((pulseAc / totalAc) * 100) : 0;
    const cerealSharePct = totalAc > 0 ? V.round2((cerealAc / totalAc) * 100) : 0;

    const warnings = [];
    if (canolaSharePct > 40) {
      warnings.push(`Canola/Mustard is ${canolaSharePct}% of active crop acres (>40% tightens clubroot/blackleg rotation).`);
      highCount += 1;
    } else if (canolaSharePct > 33.4) {
      warnings.push(`Canola/Mustard is ${canolaSharePct}% of active crop acres (above 1-in-3 benchmark).`);
      watchCount += 1;
    }
    if (isWetZone && pulseSharePct > 30) {
      warnings.push(`Pulses are ${pulseSharePct}% of acres in a Black/Gray soil zone (higher Aphanomyces risk).`);
      watchCount += 1;
    }

    const archiveTimeline = (Array.isArray(archiveYears) ? archiveYears : [])
      .filter((e) => e && !e.deletedAt && e.cropYear)
      .sort((a, b) => Number(b.cropYear) - Number(a.cropYear))
      .slice(0, 6)
      .map((e) => {
        const yTotal = Number(e.totalAcres) || (e.crops || []).reduce((s, c) => s + (Number(c.acres) || 0), 0) || 1;
        let yBr = 0;
        let yPl = 0;
        let yCer = 0;
        (e.crops || []).forEach((c) => {
          const fam = classifyRotationFamily(c.crop);
          const cac = Number(c.acres) || 0;
          if (fam === 'brassica') yBr += cac;
          else if (fam === 'pulse' || fam === 'soy') yPl += cac;
          else if (fam === 'wheat' || fam === 'cereal') yCer += cac;
        });
        return {
          cropYear: Number(e.cropYear),
          totalAcres: Math.round(yTotal),
          canolaSharePct: V.round2((yBr / yTotal) * 100),
          pulseSharePct: V.round2((yPl / yTotal) * 100),
          cerealSharePct: V.round2((yCer / yTotal) * 100),
          cropNames: (e.crops || []).map((c) => c.crop).filter(Boolean).slice(0, 5),
        };
      });

    const overallStatus = highCount > 0 ? 'high' : (watchCount > 0 ? 'watch' : 'ok');
    const score = Math.max(25, Math.min(100, 100 - highCount * 22 - watchCount * 10));

    return {
      overallStatus,
      score,
      plotFindings,
      farmSummary: {
        totalAcres: Math.round(totalAc),
        canolaSharePct,
        pulseSharePct,
        cerealSharePct,
        warnings,
      },
      archiveTimeline,
    };
  }

  return {
    ...V,
    ...Crop,
    ...Fert,
    ...Rot,
    ...Mach,
    ...Live,
    ...Cf,
    ...Sens,
    ...Gm,
    ...Harv,
    ...Brrm,
    ...Land,
    ...Tax,
    calculateGddSeries,
    SEEDING_CROP_DEFAULTS,
    calculateSeedingRate,
    auditRotationDiseaseBreaks,
  };
});
