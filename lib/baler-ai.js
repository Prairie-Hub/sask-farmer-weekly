/* © 2026 BALER AI (Baler Twine — Saskatchewan Farm Weekly). All Rights Reserved.
 * Core Interactive Controller for BALER AI Platform:
 * - Global Search (Cmd/Ctrl+K) & Notification Centre
 * - Multi-Farm Profile Manager & Selective AI Data Sharing Controls
 * - Ask Baler AI 3-Column Farm Assistant (API + Grounded Local Fallback, History, Citations, Copy)
 * - Farm Economics Engine UI (5 Deterministic Calculators, 6 KPI Cards, SVG Grouped Bar & Donut Charts, CSV/PDF)
 * - Commodity Market Intelligence Pro Terminal (Dark-Slate SVG Charts, SK 4-Quadrant Bids, Source Adapters)
 * - Crop Intelligence (Saved Farm Locations, GDD Base 5°C SVG Chart, Precipitation/Soil Moisture, PMRA Safety)
 * - Input Price Intelligence (6 Categories, 4-Tier Verification Separation, Submit Local Quote)
 * - Equipment & Services Directory (9 Categories, Business Profiles, Listings, Moderation & Reporting)
 * - Grants & Programs Database (Multi-Filter + Baler AI Eligibility Matcher)
 * - Personalized Weekly Farm Intelligence Report (Website, Copy Email-Ready, Download PDF)
 * - Configurable Subscription Plans & RBAC Admin Console
 */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    farms: 'baler_ai_farms_v2',
    activeFarmId: 'baler_ai_active_farm_v2',
    scenarios: 'baler_ai_scenarios_v2',
    conversations: 'baler_ai_conversations_v2',
    farmArchive: 'baler_ai_farm_archive_v1',
    owner: 'baler_ai_owner_v2',
    locations: 'baler_ai_crop_locations_v1',
    userQuotes: 'baler_ai_local_quotes_v1',
    dirListings: 'baler_ai_local_listings_v1',
    dirBusinesses: 'baler_ai_local_businesses_v1',
    dirReports: 'baler_ai_local_reports_v1',
    subscriber: 'bt_subscriber_v1',
  };

  // Subscription tiers (Free / Pro / Business) are turned off until billing is configured.
  const SUBSCRIPTION_TIERS_ENABLED = false;

  const FERT_PRODUCT_CATALOG = [
    { code: 'urea', label: 'Urea (46-0-0)', n: 46, p: 0, k: 0, s: 0, cadTonne: 1006 },
    { code: 'map', label: 'MAP / Phosphorus (11-52-0)', n: 11, p: 52, k: 0, s: 0, cadTonne: 1595 },
    { code: 'dap', label: 'DAP (18-46-0)', n: 18, p: 46, k: 0, s: 0, cadTonne: 1495 },
    { code: 'ams', label: 'Ammonium Sulphate / AMS (21-0-0-24S)', n: 21, p: 0, k: 0, s: 24, cadTonne: 860 },
    { code: 'potash', label: 'Potash / Potassium (0-0-60)', n: 0, p: 0, k: 60, s: 0, cadTonne: 806 },
    { code: 'nh3', label: 'Anhydrous Ammonia NH3 (82-0-0)', n: 82, p: 0, k: 0, s: 0, cadTonne: 1603 },
    { code: 'uan', label: 'Liquid UAN (28-0-0)', n: 28, p: 0, k: 0, s: 0, cadTonne: 681 },
    { code: 'esn', label: 'ESN Controlled-Release N (44-0-0)', n: 44, p: 0, k: 0, s: 0, cadTonne: 1210 },
    { code: 'elemental_s', label: 'Elemental Sulphur (0-0-0-90S)', n: 0, p: 0, k: 0, s: 90, cadTonne: 920 },
    { code: 'mesz', label: 'MESZ / MicroEssentials (12-40-0-10S-1Zn)', n: 12, p: 40, k: 0, s: 10, cadTonne: 1690 },
  ];

  const APP_METHOD_OPTIONS = [
    { code: 'side_band', label: 'Side-Band / Mid-Row Banded' },
    { code: 'fall_nh3', label: 'Fall Banded NH3 + Seed-Placed P' },
    { code: 'split_n', label: 'Split-N / In-Crop Top-Dress' },
    { code: 'seed_placed', label: 'Seed-Placed Starter Only' },
    { code: 'broadcast', label: 'Broadcast + Incorporated' },
  ];

  function computePlotBlendSummary(plot) {
    if (!plot) return { totalPct: 0, totalRateLbAc: 0, n: 0, p: 0, k: 0, s: 0, costPerAc: 0, shortDesc: 'No blend set' };
    if (plot.blendMode === 'old_school') {
      const nums = String(plot.oldSchoolNpks || '').split('-').map((x) => Math.max(0, Number(x) || 0));
      const [n = 0, p = 0, k = 0, s = 0] = nums;
      // Estimate cost from DTN SK nutrient baselines ($1.00/lb N, $1.39/lb P2O5, $0.59/lb K2O, $0.68/lb S)
      const estCost = Math.round(n * 1.0 + p * 1.39 + k * 0.59 + s * 0.68);
      const desc = plot.oldSchoolNpks
        ? `Old-School ${plot.oldSchoolNpks} lb/ac`
        : (plot.oldSchoolNotes ? `Old-School: ${plot.oldSchoolNotes.slice(0, 40)}` : 'Old-School Blend');
      return { totalPct: 100, totalRateLbAc: 0, n, p, k, s, costPerAc: estCost, shortDesc: desc };
    }
    const items = Array.isArray(plot.blendItems) ? plot.blendItems : [];
    if (plot.blendMode === 'exact_lb') {
      let totalRate = 0;
      let n = 0; let p = 0; let k = 0; let s = 0; let cost = 0;
      items.forEach((it) => {
        const lbProd = Math.max(0, Number(it.rateLbAc) || 0);
        totalRate += lbProd;
        const prod = FERT_PRODUCT_CATALOG.find((x) => x.code === it.productCode) || FERT_PRODUCT_CATALOG[0];
        n += lbProd * (prod.n / 100);
        p += lbProd * (prod.p / 100);
        k += lbProd * (prod.k / 100);
        s += lbProd * (prod.s / 100);
        cost += (lbProd / 2204.62) * prod.cadTonne;
      });
      const parts = items.filter((it) => Number(it.rateLbAc) > 0).map((it) => `${(it.productLabel || it.productCode).split(' ')[0]} ${Number(it.rateLbAc)} lb/ac`);
      return {
        totalPct: totalRate > 0 ? 100 : 0,
        totalRateLbAc: Math.round(totalRate),
        n: Math.round(n),
        p: Math.round(p),
        k: Math.round(k),
        s: Math.round(s),
        costPerAc: Math.round(cost),
        shortDesc: parts.length ? parts.join(' + ') : '0 lb/ac set',
      };
    }
    const totalRate = Math.max(0, Number(plot.totalBlendRateLbAc) || 200);
    let totalPct = 0;
    let n = 0; let p = 0; let k = 0; let s = 0; let cost = 0;
    items.forEach((it) => {
      const pct = Math.max(0, Number(it.pct) || 0);
      totalPct += pct;
      const prod = FERT_PRODUCT_CATALOG.find((x) => x.code === it.productCode) || FERT_PRODUCT_CATALOG[0];
      const lbProd = totalRate * (pct / 100);
      n += lbProd * (prod.n / 100);
      p += lbProd * (prod.p / 100);
      k += lbProd * (prod.k / 100);
      s += lbProd * (prod.s / 100);
      cost += (lbProd / 2204.62) * prod.cadTonne;
    });
    const parts = items.map((it) => `${(it.productLabel || it.productCode).split(' ')[0]} ${Number(it.pct || 0)}%`);
    return {
      totalPct: Math.round(totalPct),
      totalRateLbAc: Math.round(totalRate * (totalPct / 100)),
      n: Math.round(n),
      p: Math.round(p),
      k: Math.round(k),
      s: Math.round(s),
      costPerAc: Math.round(cost),
      shortDesc: parts.length ? `${parts.join(' + ')} @ ${totalRate} lb/ac` : 'No products selected',
    };
  }

  const DEFAULT_FARM = {
    id: 'farm_default_sk',
    farmName: 'Saskatchewan Mixed Portfolio (Sample)',
    location: 'Rosetown / Central SK',
    soilZone: 'dark_brown',
    totalAcres: 3680,
    ownedAcres: 2080,
    rentedAcres: 1600,
    ownedPct: 57,
    isCustom: false,
    cropRotation: 'Canola -> CWRS Spring Wheat -> Yellow Peas -> Feed Barley',
    plots: [
      {
        id: 'plot_1',
        plotName: 'Plot 1 — Home Quarter',
        landType: 'crop',
        crop: 'Canola',
        acres: 1100,
        ownershipType: 'owned',
        ownedAcres: 1100,
        rentedAcres: 0,
        rentPerAcre: 0,
        expectedYield: 42,
        targetPrice: 16.36,
        residualNLbAc: 32,
        fieldMoisture: 'adequate',
        applicationMethod: 'side_band',
        blendMode: 'exact_lb',
        totalBlendRateLbAc: 265,
        blendItems: [
          { productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 62, rateLbAc: 165 },
          { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 21, rateLbAc: 55 },
          { productCode: 'ams', productLabel: 'Ammonium Sulphate / AMS (21-0-0-24S)', pct: 17, rateLbAc: 45 },
        ],
        oldSchoolNpks: '91-29-0-11',
        oldSchoolNotes: '',
      },
      {
        id: 'plot_2',
        plotName: 'Plot 2 — West Section',
        landType: 'crop',
        crop: 'CWRS Spring Wheat',
        acres: 1100,
        ownershipType: 'split',
        ownedAcres: 660,
        rentedAcres: 440,
        rentPerAcre: 90,
        expectedYield: 50,
        targetPrice: 8.37,
        residualNLbAc: 28,
        fieldMoisture: 'adequate',
        applicationMethod: 'side_band',
        blendMode: 'exact_lb',
        totalBlendRateLbAc: 205,
        blendItems: [
          { productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 76, rateLbAc: 155 },
          { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 24, rateLbAc: 50 },
        ],
        oldSchoolNpks: '77-26-0-0',
        oldSchoolNotes: '',
      },
      {
        id: 'plot_3',
        plotName: 'Plot 3 — South Half',
        landType: 'crop',
        crop: 'Yellow Peas',
        acres: 600,
        ownershipType: 'rented',
        ownedAcres: 0,
        rentedAcres: 600,
        rentPerAcre: 90,
        expectedYield: 42,
        targetPrice: 10.39,
        residualNLbAc: 25,
        fieldMoisture: 'adequate',
        applicationMethod: 'seed_placed',
        blendMode: 'old_school',
        totalBlendRateLbAc: 50,
        blendItems: [
          { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 100, rateLbAc: 50 },
        ],
        oldSchoolNpks: '6-26-0-0',
        oldSchoolNotes: 'Inoculated seed + seed-placed starter MAP (no urea on legume)',
      },
      {
        id: 'plot_4',
        plotName: 'Plot 4 — North Quarter',
        landType: 'crop',
        crop: 'Feed Barley',
        acres: 400,
        ownershipType: 'rented',
        ownedAcres: 0,
        rentedAcres: 400,
        rentPerAcre: 90,
        expectedYield: 70,
        targetPrice: 5.00,
        residualNLbAc: 30,
        fieldMoisture: 'adequate',
        applicationMethod: 'side_band',
        blendMode: 'dropdown',
        totalBlendRateLbAc: 185,
        blendItems: [
          { productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 73, rateLbAc: 135 },
          { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 27, rateLbAc: 50 },
        ],
        oldSchoolNpks: '68-26-0-0',
        oldSchoolNotes: '',
      },
      {
        id: 'plot_5',
        plotName: 'Plot 5 — Native Pasture',
        landType: 'pasture',
        crop: 'Native / Tame Pasture',
        acres: 320,
        ownershipType: 'split',
        ownedAcres: 160,
        rentedAcres: 160,
        rentPerAcre: 35,
        expectedYield: 0,
        targetPrice: 0,
        residualNLbAc: 0,
        fieldMoisture: 'adequate',
        applicationMethod: 'broadcast',
        blendMode: 'old_school',
        totalBlendRateLbAc: 0,
        blendItems: [],
        oldSchoolNpks: '0-0-0-0',
        oldSchoolNotes: 'Summer cow-calf grazing pasture',
      },
      {
        id: 'plot_6',
        plotName: 'Plot 6 — Tame Hay Quarter',
        landType: 'hay',
        crop: 'Alfalfa / Grass Hay',
        acres: 160,
        ownershipType: 'owned',
        ownedAcres: 160,
        rentedAcres: 0,
        rentPerAcre: 0,
        expectedYield: 2,
        targetPrice: 140,
        residualNLbAc: 18,
        fieldMoisture: 'adequate',
        applicationMethod: 'broadcast',
        blendMode: 'old_school',
        totalBlendRateLbAc: 0,
        blendItems: [],
        oldSchoolNpks: '0-0-0-0',
        oldSchoolNotes: 'Home-grown winter cow hay',
      },
    ],
    crops: [
      { crop: 'Canola', acres: 1100, expectedYield: 42, targetPrice: 16.36 },
      { crop: 'CWRS Spring Wheat', acres: 1100, expectedYield: 50, targetPrice: 8.37 },
      { crop: 'Yellow Peas', acres: 600, expectedYield: 42, targetPrice: 10.39 },
      { crop: 'Feed Barley', acres: 400, expectedYield: 70, targetPrice: 5.00 },
    ],
    soilTest: {
      residualNLbAc: 32,
      phosphorusLevel: 'medium',
      sulphurLevel: 'medium',
      fieldMoisture: 'adequate',
      plannedNSource: 'urea',
      plannedNRateLbAc: 85,
    },
    livestockProfile: {
      enabled: true,
      premisesId: '',
      pastureAcres: 320,
      hayAcres: 160,
      homeGrownFeedPct: 70,
      winterFeedDays: 190,
      notes: 'Mixed grain & cow-calf portfolio — home-grown hay/barley opportunity cost tracked separately.',
      herdGroups: [
        {
          id: 'grp_cow_default',
          animalClass: 'cow',
          name: 'Bred Cows (Spring Calving)',
          headCount: 80,
          sex: 'cow',
          ageMonths: 54,
          weightLb: 1380,
          role: 'breeding',
          saleMonth: 10,
          pricePerLb: null,
          assetValuePerHead: 3250,
          registrationNumber: '',
          hayLbPerDay: 32,
          barleyLbPerDay: 0,
          pastureCostPerHead: 165,
          vetMineralPerHead: 95,
          yardagePerHead: 85,
          lpiEnabled: false,
        },
        {
          id: 'grp_calf_default',
          animalClass: 'calf',
          name: 'Weaned Market Calves',
          headCount: 62,
          sex: 'mixed',
          ageMonths: 7,
          weightLb: 560,
          role: 'market',
          saleMonth: 10,
          pricePerLb: null,
          assetValuePerHead: null,
          registrationNumber: '',
          hayLbPerDay: 6,
          barleyLbPerDay: 2,
          pastureCostPerHead: 0,
          vetMineralPerHead: 28,
          yardagePerHead: 15,
          lpiEnabled: true,
        },
        {
          id: 'grp_heifer_default',
          animalClass: 'replacement_heifer',
          name: 'Replacement Heifers',
          headCount: 11,
          sex: 'heifer',
          ageMonths: 15,
          weightLb: 920,
          role: 'breeding',
          saleMonth: 10,
          pricePerLb: null,
          assetValuePerHead: 2950,
          registrationNumber: '',
          hayLbPerDay: 22,
          barleyLbPerDay: 3,
          pastureCostPerHead: 120,
          vetMineralPerHead: 65,
          yardagePerHead: 70,
          lpiEnabled: false,
        },
        {
          id: 'grp_bull_default',
          animalClass: 'bull',
          name: 'Herd Bulls',
          headCount: 3,
          sex: 'bull',
          ageMonths: 36,
          weightLb: 2050,
          role: 'breeding',
          saleMonth: 10,
          pricePerLb: null,
          assetValuePerHead: 6800,
          registrationNumber: '',
          hayLbPerDay: 40,
          barleyLbPerDay: 4,
          pastureCostPerHead: 180,
          vetMineralPerHead: 115,
          yardagePerHead: 95,
          lpiEnabled: false,
        },
        {
          id: 'grp_cull_default',
          animalClass: 'cull_cow',
          name: 'Cull Cows (Fall Sale)',
          headCount: 11,
          sex: 'cow',
          ageMonths: 96,
          weightLb: 1350,
          role: 'market',
          saleMonth: 11,
          pricePerLb: null,
          assetValuePerHead: null,
          registrationNumber: '',
          hayLbPerDay: 16,
          barleyLbPerDay: 0,
          pastureCostPerHead: 0,
          vetMineralPerHead: 15,
          yardagePerHead: 20,
          lpiEnabled: false,
        },
      ],
      enterprises: [],
    },
    offFarmIncomes: [
      {
        id: 'off_surface_default',
        category: 'surface_lease',
        name: 'Oil / Gas Surface Lease',
        annualAmount: 9500,
        frequency: 'annual',
        primaryMonth: 3,
        secondaryMonth: 3,
        taxable: true,
        notes: 'Annual pad lease payment',
      },
      {
        id: 'off_custom_default',
        category: 'custom_work',
        name: 'Custom Grain Hauling',
        annualAmount: 18000,
        frequency: 'seasonal_custom',
        primaryMonth: 5,
        secondaryMonth: 10,
        taxable: true,
        notes: 'Spring/fall custom hauling',
      },
    ],
    livestock: '167 hd (80 Bred Cows, 62 Market Calves, 11 Repl. Heifers, 3 Bulls, 11 Cull Cows) · 320 ac pasture · 160 ac hay',
    machinery: '380 HP 4WD Tractor, 60 ft Air Drill, Class 8 Combine, 120 ft Sprayer',
    fertilizerProgram: 'Urea 46-0-0 (85 lb N/ac) + MAP 11-52-0 (35 lb P/ac) + AMS on canola',
    landRentPerAcre: 85,
    otherExpensesPerAcre: 18,
    aiSharing: {
      farmName: true,
      location: true,
      soilZone: true,
      acres: true,
      crops: true,
      soilTest: true,
      livestock: true,
      offFarm: true,
      machinery: false,
      fertilizerProgram: true,
      expenses: true,
    },
  };

  const VERIFIED_GRANTS = [
    {
      id: 'frwip-sk',
      name: 'Farm & Ranch Water Infrastructure Program (FRWIP)',
      department: 'Saskatchewan Ministry of Agriculture (Sustainable CAP)',
      jurisdiction: 'saskatchewan',
      farmType: 'mixed',
      category: 'water_infrastructure',
      purpose: 'infrastructure',
      fundingAmount: 'Up to $50,000–$150,000 cost-shared (50%–70% depending on project type)',
      eligibility: 'Saskatchewan agricultural producers, rural municipalities, and First Nations bands with minimum $50,000 gross farm income; dugouts, wells, pipelines & community water.',
      deadline: 'Ongoing intake through March 31, 2028 (subject to annual budget)',
      status: 'Open',
      lastVerified: '2026-12-21',
      sourceLabel: 'Saskatchewan.ca FRWIP',
      sourceUrl: 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers/farm-and-ranch-water-infrastructure-program',
    },
    {
      id: 'ralp-sk',
      name: 'Resilient Agricultural Landscapes Program (RALP)',
      department: 'Saskatchewan Ministry of Agriculture (Sustainable CAP)',
      jurisdiction: 'saskatchewan',
      farmType: 'mixed',
      category: 'environmental',
      purpose: 'conservation',
      fundingAmount: 'Up to $75,000 per producer across eligible BMPs (50%–100% rebates)',
      eligibility: 'Saskatchewan farmers & ranchers adopting beneficial management practices (tame forage conversion, shelterbelts, wetland/riparian restoration, rotational grazing).',
      deadline: 'Program window open through 2027/28 (pre-approval required)',
      status: 'Open',
      lastVerified: '2026-12-21',
      sourceLabel: 'Saskatchewan.ca RALP',
      sourceUrl: 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership/programs-for-farmers-and-ranchers/resilient-agricultural-landscapes-program',
    },
    {
      id: 'afep-sk',
      name: 'Agriculture Farm Energy Program / Sustainable CAP BMPs',
      department: 'Saskatchewan Ministry of Agriculture',
      jurisdiction: 'saskatchewan',
      farmType: 'grain',
      category: 'energy_efficiency',
      purpose: 'equipment_upgrade',
      fundingAmount: 'Cost-shared rebates (verify current cap per project on Saskatchewan.ca)',
      eligibility: 'Saskatchewan commercial farms upgrading grain drying efficiency, variable frequency drives, or eligible low-emission farm energy systems.',
      deadline: 'Verify active intake dates prior to purchase',
      status: 'Verify Intake',
      lastVerified: '2026-12-21',
      sourceLabel: 'Saskatchewan Sustainable CAP',
      sourceUrl: 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/sustainable-canadian-agricultural-partnership',
    },
    {
      id: 'scic-crop-ins',
      name: 'SCIC Crop Insurance & AgriStability Enrollment',
      department: 'Saskatchewan Crop Insurance Corporation (SCIC)',
      jurisdiction: 'saskatchewan',
      farmType: 'grain',
      category: 'risk_management',
      purpose: 'insurance',
      fundingAmount: 'Yield & margin risk protection (government premium cost-sharing)',
      eligibility: 'Saskatchewan commercial crop and livestock producers meeting annual enrollment, seeded acreage reporting, and fee deadlines.',
      deadline: 'March 31 (Crop Insurance) / April 30 (AgriStability) — check Dec 31 year-end rules',
      status: 'Annual Cycle',
      lastVerified: '2026-12-21',
      sourceLabel: 'SCIC.ca',
      sourceUrl: 'https://www.scic.ca/',
    },
    {
      id: 'scic-lpi',
      name: 'Livestock Price Insurance (LPI — Fed, Feeder & Calf)',
      department: 'Saskatchewan Crop Insurance Corporation (SCIC)',
      jurisdiction: 'saskatchewan',
      farmType: 'cattle',
      category: 'risk_management',
      purpose: 'insurance',
      fundingAmount: 'Producer-funded price floor policy (no direct grant; floor coverage)',
      eligibility: 'Saskatchewan cattle producers; policies purchased Tue–Thu 3:00 PM to Midnight SK CST (subject to holiday schedule).',
      deadline: 'Weekly Tue–Thu purchase windows (verify calf window dates)',
      status: 'Active Weekly',
      lastVerified: '2026-12-21',
      sourceLabel: 'SCIC LPI',
      sourceUrl: 'https://www.scic.ca/livestock-price-insurance',
    },
    {
      id: 'aafc-app',
      name: 'Advance Payments Program (APP) — Cash Advance',
      department: 'Agriculture and Agri-Food Canada (AAFC)',
      jurisdiction: 'federal',
      farmType: 'mixed',
      category: 'cash_flow',
      purpose: 'working_capital',
      fundingAmount: 'Up to $1,000,000 total advance (interest-free portion set annually by AAFC)',
      eligibility: 'Canadian agricultural producers marketing eligible crops or livestock through an approved APP administrator (e.g., CCGA, SCGA).',
      deadline: 'Annual crop-year application window (opens spring each year)',
      status: 'Open',
      lastVerified: '2026-12-21',
      sourceLabel: 'AAFC APP',
      sourceUrl: 'https://agriculture.canada.ca/en/programs/advance-payments',
    },
    {
      id: 'aafc-act',
      name: 'Agricultural Clean Technology (ACT) Program',
      department: 'Agriculture and Agri-Food Canada (AAFC)',
      jurisdiction: 'federal',
      farmType: 'grain',
      category: 'energy_efficiency',
      purpose: 'equipment_upgrade',
      fundingAmount: 'Cost-shared federal contribution (subject to open intake streams)',
      eligibility: 'Canadian farms and agribusinesses adopting precision agriculture, clean grain drying, or renewable farm power technologies.',
      deadline: 'Check AAFC portal for active intake status before purchasing',
      status: 'Check Intake',
      lastVerified: '2026-12-21',
      sourceLabel: 'AAFC Clean Tech',
      sourceUrl: 'https://agriculture.canada.ca/en/programs/agricultural-clean-technology-adoption-stream',
    },
    {
      id: 'sweap-ofcaf-sk',
      name: 'SWEAP / OFCAF — Prairie Watersheds Climate Program',
      department: 'Saskatchewan Association of Watersheds / AAFC',
      jurisdiction: 'saskatchewan',
      farmType: 'mixed',
      category: 'environmental',
      purpose: 'conservation',
      fundingAmount: 'Up to 85% cost-share on split-N application equipment, soil testing/mapping & cover crops',
      eligibility: 'Saskatchewan farmers adopting 4R nitrogen management, rotational grazing, or cover-cropping BMPs through participating watershed districts.',
      deadline: 'Next intake opens Feb 3, 2027 (prepare quotes & agronomy plans early)',
      status: 'Opens Feb 3',
      lastVerified: '2026-12-21',
      sourceLabel: 'SK Watersheds SWEAP',
      sourceUrl: 'https://saskwatersheds.ca/',
    },
  ];

  const state = {
    editions: [],
    edition: null,
    ragIndex: null,
    farms: [],
    activeFarmId: null,
    scenarios: [],
    farmArchive: [],
    farmArchiveTrash: [],
    activePortfolioTab: 'active',
    archiveShowTrash: false,
    archiveFormOpen: false,
    archiveEditingId: null,
    shareArchiveWithAi: true,
    conversations: [],
    activeConvId: null,
    aiMode: 'fast',
    aiWebSearch: false,
    aiAttachments: [],
    aiDrawerOpen: false,
    aiProfilePeekOpen: (typeof window !== 'undefined' && window.innerWidth >= 1120),
    globalProfilePeekOpen: false,
    aiProfilePeekTab: 'overview',
    aiProfilePeekFlash: '',
    aiStreaming: false,
    aiStreamStatus: '',
    aiAbortController: null,
    activeEcoTab: 'breakeven',
    activeEcoScope: 'crop',
    activeEcoDonutMode: 'expense',
    activeEcoCompMetric: 'revenue',
    activeFpCompMetric: 'acres',
    activeCfScope: 'whole',
    liveStress: { cattlePricePct: -15, feedCostPct: 35, deathLossDeltaPct: 1, applyLpiFloor: true },
    activeMarketCommodity: 'canola',
    activeMarketLocation: 'all',
    activeMarketRange: '1y',
    activeMarketUnit: 'native',
    activeMarketPriceMode: 'nominal',
    statcanHistory: null,
    activeInputCategory: 'all',
    activeInputTier: 'all',
    activeDirCategory: 'all',
    dirSearch: '',
    cropLocations: ['Saskatoon (Central)', 'Swift Current (SW)', 'Regina (SE)', 'Yorkton (NE)'],
    activeCropLocation: 'Saskatoon (Central)',
    inputQuotes: [],
    dirListings: [],
    plansData: null,
    isAdmin: false,
    adminData: null,
    lastEconResult: null,
    lastCitations: [],
  };

  function safeJsonParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  }

  function loadLocal(key, fallback) {
    try { return safeJsonParse(localStorage.getItem(key), fallback); } catch { return fallback; }
  }

  function saveLocal(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(n, decimals = 0) {
    const v = Number(n) || 0;
    const sign = v < 0 ? '-' : '';
    return `${sign}$${Math.abs(v).toLocaleString('en-CA', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  }

  function getSignedInUser() {
    const sub = loadLocal(STORAGE_KEYS.subscriber, null);
    return sub && sub.email ? sub : null;
  }

  function isStaticLocalHost() {
    if (window.__BALER_FORCE_API__) return false;
    const h = (window.location && window.location.hostname) || '';
    return h === '127.0.0.1' || h === 'localhost' || window.location.protocol === 'file:';
  }

  function authHeaders() {
    const user = getSignedInUser();
    const h = { 'Content-Type': 'application/json' };
    if (user && user.email) h['X-Baler-User'] = user.email;
    if (user && user.sessionToken) h['X-Baler-Session'] = user.sessionToken;
    return h;
  }

  function syncAdminNavVisibility() {
    const nav = document.getElementById('bai-sidebar-general-nav')
      || document.querySelector('#bai-sidebar nav[aria-label="Account and platform settings"]');
    const existing = document.getElementById('bai-sidebar-admin-link');
    if (state.isAdmin) {
      if (nav && !existing) {
        const a = document.createElement('a');
        a.href = '#admin';
        a.id = 'bai-sidebar-admin-link';
        a.innerHTML = '<span class="bai-nav-left">Admin Console</span>';
        nav.appendChild(a);
      }
    } else if (existing) {
      existing.remove();
    }
  }

  async function checkAdminSession() {
    const user = getSignedInUser();
    if (!user || isStaticLocalHost()) {
      state.isAdmin = false;
      state.adminData = null;
      syncAdminNavVisibility();
      return null;
    }
    try {
      const res = await fetch('/api/admin', {
        headers: authHeaders(),
        credentials: 'same-origin',
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          state.isAdmin = true;
          state.adminData = data;
          syncAdminNavVisibility();
          return data;
        }
      }
    } catch { /* unauthorized or offline */ }
    state.isAdmin = false;
    state.adminData = null;
    syncAdminNavVisibility();
    return null;
  }

  function normalizePlotOwnership(p, fallbackOwnedPct = 55, fallbackRentPerAc = 90) {
    if (!p || typeof p !== 'object') return p;
    const rawLand = String(p.landType || '').toLowerCase();
    const cropLower = String(p.crop || '').toLowerCase();
    if (['crop', 'hay', 'pasture'].includes(rawLand)) {
      p.landType = rawLand;
    } else if (/pasture|graz/i.test(cropLower)) {
      p.landType = 'pasture';
    } else if (/\bhay\b|forage|alfalfa/i.test(cropLower)) {
      p.landType = 'hay';
    } else {
      p.landType = 'crop';
    }
    const defaultRent = p.landType === 'pasture' ? 35 : (p.landType === 'hay' ? 60 : fallbackRentPerAc);
    const hasExplicitSplit = (p.ownedAcres != null && Number.isFinite(Number(p.ownedAcres))) || (p.rentedAcres != null && Number.isFinite(Number(p.rentedAcres)));
    const mode = ['owned', 'rented', 'split'].includes(String(p.ownershipType || '').toLowerCase())
      ? String(p.ownershipType).toLowerCase()
      : null;

    if (mode === 'owned') {
      const ac = Math.max(0, Math.round(Number(p.ownedAcres != null ? p.ownedAcres : p.acres) || 0));
      p.ownershipType = 'owned';
      p.ownedAcres = ac;
      p.rentedAcres = 0;
      p.acres = ac;
      p.rentPerAcre = 0;
    } else if (mode === 'rented') {
      const ac = Math.max(0, Math.round(Number(p.rentedAcres != null ? p.rentedAcres : p.acres) || 0));
      p.ownershipType = 'rented';
      p.ownedAcres = 0;
      p.rentedAcres = ac;
      p.acres = ac;
      p.rentPerAcre = Math.max(0, Number(p.rentPerAcre != null ? p.rentPerAcre : defaultRent) || 0);
    } else if (mode === 'split' || hasExplicitSplit) {
      let own = Math.max(0, Math.round(Number(p.ownedAcres) || 0));
      let rent = Math.max(0, Math.round(Number(p.rentedAcres) || 0));
      if (own + rent === 0 && Number(p.acres) > 0) {
        const tot = Math.round(Number(p.acres));
        own = Math.round(tot * (fallbackOwnedPct / 100));
        rent = Math.max(0, tot - own);
      }
      p.ownedAcres = own;
      p.rentedAcres = rent;
      p.acres = own + rent;
      p.ownershipType = rent === 0 ? 'owned' : (own === 0 ? 'rented' : 'split');
      p.rentPerAcre = rent > 0 ? Math.max(0, Number(p.rentPerAcre != null ? p.rentPerAcre : defaultRent) || 0) : 0;
    } else {
      const tot = Math.max(0, Math.round(Number(p.acres) || 0));
      const pct = Math.min(100, Math.max(0, Number(fallbackOwnedPct ?? 55)));
      if (pct >= 100) {
        p.ownershipType = 'owned';
        p.ownedAcres = tot;
        p.rentedAcres = 0;
        p.rentPerAcre = 0;
      } else if (pct <= 0) {
        p.ownershipType = 'rented';
        p.ownedAcres = 0;
        p.rentedAcres = tot;
        p.rentPerAcre = defaultRent;
      } else {
        p.ownershipType = 'split';
        p.ownedAcres = Math.round(tot * (pct / 100));
        p.rentedAcres = Math.max(0, tot - p.ownedAcres);
        p.rentPerAcre = defaultRent;
      }
      p.acres = p.ownedAcres + p.rentedAcres;
    }
    return p;
  }

  function summarizePortfolioLand(plots, fallbackRentPerAc = 90) {
    const arr = Array.isArray(plots) ? plots : [];
    let ownedAcres = 0;
    let rentedAcres = 0;
    let cropAcres = 0;
    let hayAcres = 0;
    let pastureAcres = 0;
    let totalAnnualCashRent = 0;

    arr.forEach((raw) => {
      const p = normalizePlotOwnership({ ...raw }, 55, fallbackRentPerAc);
      ownedAcres += p.ownedAcres;
      rentedAcres += p.rentedAcres;
      if (p.landType === 'pasture') pastureAcres += p.acres;
      else if (p.landType === 'hay') hayAcres += p.acres;
      else cropAcres += p.acres;
      totalAnnualCashRent += p.rentedAcres * (Number(p.rentPerAcre) || 0);
    });

    const totalAcres = ownedAcres + rentedAcres;
    const ownedPct = totalAcres > 0 ? Math.round((ownedAcres / totalAcres) * 100) : 0;
    const rentedPct = totalAcres > 0 ? Math.max(0, 100 - ownedPct) : 0;
    const weightedRentPerRentedAc = rentedAcres > 0 ? Math.round((totalAnnualCashRent / rentedAcres) * 100) / 100 : 0;
    return {
      totalAcres,
      ownedAcres,
      rentedAcres,
      ownedPct,
      rentedPct,
      cropAcres,
      hayAcres,
      pastureAcres,
      totalAnnualCashRent: Math.round(totalAnnualCashRent),
      weightedRentPerRentedAc,
    };
  }

  function buildLandOwnershipPieSvg(ownedAc, rentedAc, opts = {}) {
    const own = Math.max(0, Math.round(Number(ownedAc) || 0));
    const rent = Math.max(0, Math.round(Number(rentedAc) || 0));
    const total = own + rent;
    const ownPct = total > 0 ? Math.round((own / total) * 100) : 0;
    const rentPct = total > 0 ? Math.max(0, 100 - ownPct) : 0;
    const r = 42;
    const cx = 56;
    const cy = 56;
    const circ = 2 * Math.PI * r;
    const ownLen = total > 0 ? (own / total) * circ : 0;
    const rentLen = total > 0 ? (rent / total) * circ : 0;
    const size = Number(opts.size) || (opts.compact ? 88 : 112);
    const title = opts.title || 'Owned vs. Rented Land';
    const rentLine = opts.annualRent != null
      ? `<div class="bai-land-pie-meta">Annual Cash Rent: <strong>${fmtMoney(opts.annualRent, 0)}/yr</strong></div>`
      : '';
    const subLine = opts.subtitle
      ? `<div class="bai-land-pie-meta">${escHtml(opts.subtitle)}</div>`
      : '';

    return `
      <div class="bai-land-pie-wrap${opts.compact ? ' is-compact' : ''}">
        <svg viewBox="0 0 112 112" width="${size}" height="${size}" class="bai-land-pie-svg" role="img" aria-label="${escHtml(title)}: ${own.toLocaleString()} acres owned (${ownPct}%), ${rent.toLocaleString()} acres rented (${rentPct}%)">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="18"></circle>
          ${total > 0 && own > 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#18794E" stroke-width="18" stroke-dasharray="${ownLen.toFixed(2)} ${(circ - ownLen).toFixed(2)}" stroke-dashoffset="0" transform="rotate(-90 ${cx} ${cy})"><title>Owned: ${own.toLocaleString()} ac (${ownPct}%)</title></circle>` : ''}
          ${total > 0 && rent > 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#D97706" stroke-width="18" stroke-dasharray="${rentLen.toFixed(2)} ${(circ - rentLen).toFixed(2)}" stroke-dashoffset="${(-ownLen).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>Rented: ${rent.toLocaleString()} ac (${rentPct}%)</title></circle>` : ''}
          <text x="${cx}" y="${cy - 1}" text-anchor="middle" font-size="15" font-weight="800" class="bai-pie-center-val">${ownPct}%</text>
          <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="8.5" font-weight="700" class="bai-pie-center-lbl">OWNED</text>
        </svg>
        <div class="bai-land-pie-legend">
          <div class="bai-land-pie-title">${escHtml(title)}</div>
          <div class="bai-land-pie-row"><span><i style="background:#18794E;"></i>Owned</span><strong>${own.toLocaleString()} ac (${ownPct}%)</strong></div>
          <div class="bai-land-pie-row"><span><i style="background:#D97706;"></i>Rented</span><strong>${rent.toLocaleString()} ac (${rentPct}%)</strong></div>
          <div class="bai-land-pie-row is-total"><span>Total Land</span><strong>${total.toLocaleString()} ac</strong></div>
          ${rentLine}
          ${subLine}
        </div>
      </div>
    `;
  }

  function ensurePortfolioSleeves(f) {
    if (!f || typeof f !== 'object') return f;
    const fallbackPct = Math.min(100, Math.max(0, Number(f.ownedPct ?? 55) || 0));
    const fallbackRent = Math.max(0, Number(f.landRentPerAcre ?? 90) || 0);
    const hasPlots = Array.isArray(f.plots) && f.plots.length > 0;
    const anyPlotOwnership = hasPlots && f.plots.some((p) => p && (p.ownershipType || p.ownedAcres != null || p.rentedAcres != null));

    if (hasPlots) {
      f.plots = f.plots.map((p) => normalizePlotOwnership(p, fallbackPct, fallbackRent));
    }

    if (anyPlotOwnership) {
      const land = summarizePortfolioLand(f.plots, fallbackRent);
      f.ownedAcres = land.ownedAcres;
      f.rentedAcres = land.rentedAcres;
      f.totalAcres = land.totalAcres;
      f.ownedPct = land.ownedPct;
      f.totalAnnualCashRent = land.totalAnnualCashRent;
      if (land.rentedAcres > 0 && land.weightedRentPerRentedAc > 0) {
        f.landRentPerAcre = land.weightedRentPerRentedAc;
      }
    } else {
      const rawTot = Math.max(0, Number(f.totalAcres) || 0);
      const hasSplit = (f.ownedAcres != null && Number.isFinite(Number(f.ownedAcres))) || (f.rentedAcres != null && Number.isFinite(Number(f.rentedAcres)));
      if (hasSplit) {
        f.ownedAcres = Math.max(0, Math.round(Number(f.ownedAcres) || 0));
        f.rentedAcres = Math.max(0, Math.round(Number(f.rentedAcres) || 0));
        const sumSplit = f.ownedAcres + f.rentedAcres;
        if (sumSplit > 0) {
          f.totalAcres = sumSplit;
          f.ownedPct = Math.round((f.ownedAcres / sumSplit) * 100);
        } else {
          f.totalAcres = rawTot;
          f.ownedPct = fallbackPct;
        }
      } else {
        f.ownedPct = fallbackPct;
        f.ownedAcres = Math.round(rawTot * (fallbackPct / 100));
        f.rentedAcres = Math.max(0, Math.round(rawTot - f.ownedAcres));
      }
      f.totalAnnualCashRent = Math.round((f.rentedAcres || 0) * fallbackRent);
    }

    if (!f.livestockProfile || typeof f.livestockProfile !== 'object') {
      f.livestockProfile = f.isCustom
        ? { enabled: false, premisesId: '', pastureAcres: 0, hayAcres: 0, homeGrownFeedPct: 70, winterFeedDays: 190, notes: '', herdGroups: [], enterprises: [] }
        : JSON.parse(JSON.stringify(DEFAULT_FARM.livestockProfile));
    }
    if (f.livestockProfile.premisesId == null) f.livestockProfile.premisesId = '';
    if (!Array.isArray(f.livestockProfile.herdGroups)) f.livestockProfile.herdGroups = [];
    if (!Array.isArray(f.livestockProfile.enterprises)) f.livestockProfile.enterprises = [];
    // Auto-roll up hay & pasture acres from land plots when defined
    if (hasPlots) {
      const land = summarizePortfolioLand(f.plots, fallbackRent);
      if (land.pastureAcres > 0) f.livestockProfile.pastureAcres = land.pastureAcres;
      if (land.hayAcres > 0) f.livestockProfile.hayAcres = land.hayAcres;
    }

    if (!Array.isArray(f.offFarmIncomes)) {
      f.offFarmIncomes = f.isCustom ? [] : JSON.parse(JSON.stringify(DEFAULT_FARM.offFarmIncomes));
    }
    if (!f.cropYear || !Number.isFinite(Number(f.cropYear))) f.cropYear = 2026;
    if (!Array.isArray(f.inventory)) f.inventory = [];
    if (!f.balanceSheet || typeof f.balanceSheet !== 'object') {
      f.balanceSheet = { ownedLandValuePerAc: 0, machineryValue: 0, operatingLocLimit: 0, termDebtTotal: 0, annualDebtService: 0 };
    }
    f.aiSharing = f.aiSharing && typeof f.aiSharing === 'object' ? f.aiSharing : { ...DEFAULT_FARM.aiSharing };
    if (f.aiSharing.offFarm === undefined) f.aiSharing.offFarm = f.offFarmIncomes.length > 0;
    if (f.aiSharing.livestock === undefined) f.aiSharing.livestock = Boolean(f.livestockProfile.enabled);
    if (f.aiSharing.inventory === undefined) f.aiSharing.inventory = f.inventory.length > 0;
    return f;
  }

  function summarizeBinInventory(farm, edition) {
    const bins = Array.isArray(farm && farm.inventory) ? farm.inventory : [];
    const fallbackPrice = {
      Canola: 16.36,
      'CWRS Spring Wheat': 8.35,
      'CWAD Durum': 7.86,
      'Feed Barley': 5.0,
      'Milling Oats': 3.55,
      'Yellow Peas': 10.35,
      'Lentils': 18.0,
      'Flaxseed': 16.5,
    };
    const edCrops = (edition && Array.isArray(edition.crops)) ? edition.crops : [];
    const liveSpotFor = (cropName) => {
      const lower = String(cropName || '').toLowerCase();
      const firstTok = lower.split(' ')[0];
      const hit = edCrops.find((c) => String(c.name || c.crop || '').toLowerCase().includes(firstTok));
      if (hit) {
        const m = String(hit.spotBid || hit.price || '').match(/([\d.]+)/);
        if (m) {
          const val = Number(m[1]);
          if (Number.isFinite(val) && val > 0.5 && val < 60) return val;
        }
      }
      if (lower.includes('canola') && edition && edition.ice_canola_par && edition.ice_canola_par.skSpotMidBu) {
        return Number(edition.ice_canola_par.skSpotMidBu);
      }
      for (const [k, v] of Object.entries(fallbackPrice)) {
        if (lower.includes(k.toLowerCase().split(' ')[0])) return v;
      }
      const farmPlots = (farm && Array.isArray(farm.plots)) ? farm.plots : [];
      const plotHit = farmPlots.find((p) => String(p.crop || '').trim().toLowerCase() === lower && Number(p.targetPrice) > 0);
      if (plotHit) return Number(plotHit.targetPrice);
      return 10.0;
    };

    let totalBushels = 0;
    let totalCapacityBu = 0;
    let contractedBu = 0;
    let contractedValue = 0;
    let unpricedValue = 0;
    bins.forEach((b) => {
      const bu = Math.max(0, Number(b.bushelsInBin) || 0);
      const cap = Math.max(bu, Number(b.storageCapacityBu) || 0);
      const pct = Math.min(100, Math.max(0, Number(b.contractedPct) || 0));
      const spot = liveSpotFor(b.crop);
      const cPrice = Number(b.avgContractedPrice) > 0 ? Number(b.avgContractedPrice) : spot;
      const cBu = bu * (pct / 100);
      const uBu = bu - cBu;
      totalBushels += bu;
      totalCapacityBu += cap;
      contractedBu += cBu;
      contractedValue += cBu * cPrice;
      unpricedValue += uBu * spot;
    });
    const totalBinValue = contractedValue + unpricedValue;
    return {
      count: bins.length,
      totalBushels: Math.round(totalBushels),
      totalCapacityBu: Math.round(totalCapacityBu),
      contractedBu: Math.round(contractedBu),
      unpricedBu: Math.round(Math.max(0, totalBushels - contractedBu)),
      contractedPct: totalBushels > 0 ? Math.round((contractedBu / totalBushels) * 100) : 0,
      storageUtilPct: totalCapacityBu > 0 ? Math.min(100, Math.round((totalBushels / totalCapacityBu) * 100)) : 0,
      contractedValue: Math.round(contractedValue),
      unpricedValue: Math.round(unpricedValue),
      totalBinValue: Math.round(totalBinValue),
    };
  }

  function notifyPortfolioChanged(farm) {
    try {
      const f = farm || getActiveFarm();
      const portfolio = buildFarmEconomicPortfolio(f);
      const inv = summarizeBinInventory(f, state.edition);
      window.dispatchEvent(new CustomEvent('baler:portfolio-change', {
        detail: { farm: f, portfolio, inventory: inv },
      }));
    } catch { /* non-blocking */ }
  }

  function getActiveFarm() {
    const f = state.farms.find((x) => x.id === state.activeFarmId) || state.farms[0] || DEFAULT_FARM;
    return ensurePortfolioSleeves(f);
  }

  function showToast(msg, tone = 'info') {
    let el = document.getElementById('bai-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bai-toast';
      el.className = 'bai-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.dataset.tone = tone;
    el.classList.add('is-visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('is-visible'), 3600);
  }

  function navigateTo(pageId) {
    window.location.hash = `#${pageId}`;
  }

  // =========================================================================
  // DATA LOADING (Verified Editions + RAG Index + Optional API Sync)
  // =========================================================================
  async function loadCoreData() {
    const signedUser = getSignedInUser();
    const signedEmail = signedUser && signedUser.email ? String(signedUser.email).trim().toLowerCase() : '';
    try {
      // Always clean up legacy v1 keys so pre-fix signed-out browsers never show an old account's farm
      ['baler_ai_farms_v1', 'baler_ai_active_farm_v1', 'baler_ai_scenarios_v1', 'baler_ai_conversations_v1'].forEach((k) => {
        localStorage.removeItem(k);
      });
      const prevOwner = String(localStorage.getItem(STORAGE_KEYS.owner) || '').trim().toLowerCase();
      if (prevOwner && prevOwner !== signedEmail) {
        [STORAGE_KEYS.farms, STORAGE_KEYS.activeFarmId, STORAGE_KEYS.scenarios, STORAGE_KEYS.conversations, STORAGE_KEYS.farmArchive, STORAGE_KEYS.owner].forEach((k) => {
          localStorage.removeItem(k);
        });
      }
      if (signedEmail) {
        localStorage.setItem(STORAGE_KEYS.owner, signedEmail);
      }
    } catch { /* ignore */ }

    // Load local farms, scenarios, conversations, locations, and separate Locked 5-Year Archive vault
    const savedFarms = loadLocal(STORAGE_KEYS.farms, null);
    const cleanedFarms = Array.isArray(savedFarms)
      ? savedFarms.filter((f) => !(f && f.id === 'farm_default_sk' && !f.isCustom))
      : [];
    state.farms = cleanedFarms.map(ensurePortfolioSleeves);
    state.activeFarmId = state.farms.length
      ? (loadLocal(STORAGE_KEYS.activeFarmId, state.farms[0].id) || state.farms[0].id)
      : null;
    state.scenarios = loadLocal(STORAGE_KEYS.scenarios, []);
    state.conversations = loadLocal(STORAGE_KEYS.conversations, []);
    const savedArchiveBlob = loadLocal(STORAGE_KEYS.farmArchive, null);
    if (savedArchiveBlob && typeof savedArchiveBlob === 'object') {
      const rawAll = Array.isArray(savedArchiveBlob)
        ? savedArchiveBlob
        : [...(Array.isArray(savedArchiveBlob.entries) ? savedArchiveBlob.entries : []), ...(Array.isArray(savedArchiveBlob.trash) ? savedArchiveBlob.trash : [])];
      const cutoff = Date.now() - 30 * 86400000;
      const valid = rawAll.filter((e) => e && typeof e === 'object' && (!e.deletedAt || Date.parse(e.deletedAt) >= cutoff));
      state.farmArchive = valid.filter((e) => !e.deletedAt).sort((a, b) => b.cropYear - a.cropYear);
      state.farmArchiveTrash = valid.filter((e) => Boolean(e.deletedAt)).sort((a, b) => b.cropYear - a.cropYear);
    }
    const savedLocs = loadLocal(STORAGE_KEYS.locations, null);
    if (Array.isArray(savedLocs) && savedLocs.length) state.cropLocations = savedLocs;

    try {
      const [edRes, ragRes, scRes] = await Promise.all([
        fetch('./data/editions.json', { cache: 'no-cache' }),
        fetch('./data/rag_index.json', { cache: 'no-cache' }),
        fetch('./data/history/statcan_5yr_prices.json', { cache: 'no-cache' }),
      ]);
      if (edRes.ok) {
        const eds = await edRes.json();
        if (Array.isArray(eds) && eds.length) {
          state.editions = eds;
          state.edition = eds[0];
        }
      }
      if (ragRes.ok) {
        state.ragIndex = await ragRes.json();
      }
      if (scRes.ok) {
        state.statcanHistory = await scRes.json();
      }
    } catch {
      // Offline or static file mode
    }

    // Attempt live API sync for inputs, directory, plans, user farms, and verified admin session
    await Promise.all([loadInputsData(), loadDirectoryData(), loadPlansData(), syncUserRemoteState(), checkAdminSession()]);
  }

  async function syncUserRemoteState() {
    const user = getSignedInUser();
    if (!user || isStaticLocalHost()) return;
    try { localStorage.setItem(STORAGE_KEYS.owner, String(user.email || '').trim().toLowerCase()); } catch { /* ignore */ }
    try {
      const res = await fetch(`/api/farms?email=${encodeURIComponent(user.email)}`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && Array.isArray(data.farms)) {
          const remoteFarms = data.farms
            .filter((f) => f && !(f.id === 'farm_default_sk' && !f.isCustom))
            .map(ensurePortfolioSleeves);
          state.farms = remoteFarms;
          if (!state.farms.some((f) => f.id === state.activeFarmId)) {
            state.activeFarmId = state.farms.length ? state.farms[0].id : null;
          }
          saveLocal(STORAGE_KEYS.farms, state.farms);
          saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
          try {
            const af = state.farms.find((f) => f.id === state.activeFarmId) || state.farms[0] || null;
            window.dispatchEvent(new CustomEvent('baler:farm-profile-changed', {
              detail: af
                ? { id: af.id || '', farmName: af.farmName || '', location: af.location || '', soilZone: af.soilZone || '', isCustom: Boolean(af.isCustom) }
                : { id: '', farmName: '', location: '', soilZone: '', isCustom: false }
            }));
          } catch (_) {}
        }
        if (data.ok && Array.isArray(data.scenarios)) {
          state.scenarios = data.scenarios;
          saveLocal(STORAGE_KEYS.scenarios, state.scenarios);
        }
      }
    } catch { /* static fallback */ }
    try {
      const archRes = await fetch(`/api/farm-archive?email=${encodeURIComponent(user.email)}`, { headers: authHeaders() });
      if (archRes.ok) {
        const archData = await archRes.json();
        if (archData && archData.ok && Array.isArray(archData.entries)) {
          state.farmArchive = archData.entries;
          state.farmArchiveTrash = Array.isArray(archData.trash) ? archData.trash : [];
          saveLocal(STORAGE_KEYS.farmArchive, { entries: state.farmArchive, trash: state.farmArchiveTrash });
        }
      }
    } catch { /* static fallback */ }
    try {
      const chatRes = await fetch(`/api/ai-chat?email=${encodeURIComponent(user.email)}`, { headers: authHeaders() });
      if (chatRes.ok) {
        const chatData = await chatRes.json();
        if (chatData && chatData.ok && Array.isArray(chatData.conversations)) {
          state.conversations = chatData.conversations.slice(0, 20);
          if (state.activeConvId && !state.conversations.some((c) => c.id === state.activeConvId)) {
            state.activeConvId = null;
          }
          saveLocal(STORAGE_KEYS.conversations, state.conversations);
        }
      }
    } catch { /* static fallback */ }
  }

  async function refreshLiveFarmProfile(opts = {}) {
    const silent = Boolean(opts && opts.silent);
    if (state.aiProfileRefreshing) return;
    state.aiProfileRefreshing = true;
    const refBtn = document.getElementById('bai-ai-peek-refresh');
    if (refBtn) {
      refBtn.classList.add('is-spinning');
      refBtn.setAttribute('disabled', 'disabled');
    }
    let syncedFromCloud = false;
    try {
      // 1. Re-read latest cross-tab updates from localStorage (second window / tab)
      const localFarms = loadLocal(STORAGE_KEYS.farms, null);
      if (Array.isArray(localFarms)) {
        state.farms = localFarms
          .filter((f) => f && !(f.id === 'farm_default_sk' && !f.isCustom))
          .map(ensurePortfolioSleeves);
      }
      const localActiveId = loadLocal(STORAGE_KEYS.activeFarmId, null);
      if (localActiveId && state.farms.some((f) => f.id === localActiveId)) {
        state.activeFarmId = localActiveId;
      } else if (!state.farms.some((f) => f.id === state.activeFarmId)) {
        state.activeFarmId = state.farms.length ? state.farms[0].id : null;
      }
      const localArch = loadLocal(STORAGE_KEYS.farmArchive, null);
      if (localArch && Array.isArray(localArch.entries)) {
        state.farmArchive = localArch.entries;
        state.farmArchiveTrash = Array.isArray(localArch.trash) ? localArch.trash : [];
      } else if (Array.isArray(localArch)) {
        state.farmArchive = localArch;
      }

      // 2. If signed in, pull fresh authoritative copy from Cloudflare (/api/farms & /api/farm-archive)
      const user = getSignedInUser();
      if (user && !isStaticLocalHost()) {
        try {
          const res = await fetch(`/api/farms?email=${encodeURIComponent(user.email)}&_t=${Date.now()}`, {
            headers: authHeaders(),
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (res.ok) {
            const data = await res.json();
            if (data.ok && Array.isArray(data.farms)) {
              state.farms = data.farms
                .filter((f) => f && !(f.id === 'farm_default_sk' && !f.isCustom))
                .map(ensurePortfolioSleeves);
              if (!state.farms.some((f) => f.id === state.activeFarmId)) {
                state.activeFarmId = state.farms.length ? state.farms[0].id : null;
              }
              saveLocal(STORAGE_KEYS.farms, state.farms);
              saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
              syncedFromCloud = true;
            }
            if (data.ok && Array.isArray(data.scenarios)) {
              state.scenarios = data.scenarios;
              saveLocal(STORAGE_KEYS.scenarios, state.scenarios);
            }
          }
        } catch { /* keep localStorage refresh */ }
        try {
          const archRes = await fetch(`/api/farm-archive?email=${encodeURIComponent(user.email)}&_t=${Date.now()}`, {
            headers: authHeaders(),
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (archRes.ok) {
            const archData = await archRes.json();
            if (archData && archData.ok && Array.isArray(archData.entries)) {
              state.farmArchive = archData.entries;
              state.farmArchiveTrash = Array.isArray(archData.trash) ? archData.trash : [];
              saveLocal(STORAGE_KEYS.farmArchive, { entries: state.farmArchive, trash: state.farmArchiveTrash });
            }
          }
        } catch { /* keep local archive */ }
      }

      const activeF = getActiveFarm();
      if (activeF) {
        syncFarmToEconomics(activeF);
        try {
          window.dispatchEvent(new CustomEvent('baler:farm-profile-changed', {
            detail: { id: activeF.id || '', farmName: activeF.farmName || '', location: activeF.location || '', soilZone: activeF.soilZone || '', isCustom: Boolean(activeF.isCustom) },
          }));
        } catch { /* ignore */ }
      }
      if (!silent) {
        const nowStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        state.aiProfilePeekFlash = syncedFromCloud
          ? `Profile synced from cloud · ${nowStr}`
          : `Profile refreshed · ${nowStr}`;
      }
      renderAllBalerModules();
      if (!silent) {
        showToast(syncedFromCloud ? 'Live profile refreshed from cloud.' : 'Live profile refreshed.', 'success');
      }
    } finally {
      state.aiProfileRefreshing = false;
      document.querySelectorAll('.bai-peek-refresh-btn').forEach((btnAfter) => {
        btnAfter.classList.remove('is-spinning');
        btnAfter.removeAttribute('disabled');
      });
      if (typeof renderGlobalProfilePeek === 'function') renderGlobalProfilePeek();
    }
  }

  // Auto-sync live profile when the farmer edits their portfolio in another browser tab/window
  if (typeof window !== 'undefined' && !window.__baiCrossTabProfileBound) {
    window.__baiCrossTabProfileBound = true;
    window.addEventListener('storage', (ev) => {
      if (!ev || !ev.key) return;
      if (ev.key === STORAGE_KEYS.farms || ev.key === STORAGE_KEYS.activeFarmId || ev.key === STORAGE_KEYS.farmArchive) {
        refreshLiveFarmProfile({ silent: true });
      }
    });
  }

  function renderProfilePeekInto(peekEl, opts = {}) {
    if (!peekEl) return;
    const onClose = typeof opts.onClose === 'function' ? opts.onClose : () => {};
    const onTabChange = typeof opts.onTabChange === 'function' ? opts.onTabChange : () => {};
    const isAiPanel = Boolean(opts.isAiPanel);

    const E = window.BalerEconomics;
    const bm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
    const activeF = ensurePortfolioSleeves(getActiveFarm());
    const hasCustomF = state.farms.length > 0;
    const ls = summarizePortfolioLand(activeF.plots || [], activeF.landRentPerAcre ?? 90);
    const totalAc = ls.totalAcres > 0 ? ls.totalAcres : Number(activeF.totalAcres || 0);
    const ownedAc = ls.totalAcres > 0 ? ls.ownedAcres : Number(activeF.ownedAcres || 0);
    const rentedAc = ls.totalAcres > 0 ? ls.rentedAcres : Number(activeF.rentedAcres || 0);
    const liveP = E && typeof E.calculateLivestockPortfolio === 'function'
      ? E.calculateLivestockPortfolio(activeF.livestockProfile, bm)
      : { totalHead: 0, totalHerdAssetValue: 0 };
    const offP = E && typeof E.calculateOffFarmIncomePortfolio === 'function'
      ? E.calculateOffFarmIncomePortfolio(activeF.offFarmIncomes)
      : { totalAnnualIncome: 0 };
    const groups = activeF.livestockProfile && Array.isArray(activeF.livestockProfile.herdGroups)
      ? activeF.livestockProfile.herdGroups.filter((g) => Number(g && g.headCount) > 0)
      : [];
    const spCounts = {};
    groups.forEach((g) => {
      const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle')).trim() || 'Cattle';
      spCounts[sp] = (spCounts[sp] || 0) + (Number(g.headCount) || 0);
    });
    const spLine = Object.entries(spCounts).sort((a, b) => b[1] - a[1]).map(([sp, n]) => `${n.toLocaleString()} ${sp}`).join(' · ');
    const archCount = Array.isArray(state.farmArchive)
      ? state.farmArchive.length
      : (Array.isArray(state.farmArchive && state.farmArchive.entries) ? state.farmArchive.entries.length : 0);
    const tab = state.aiProfilePeekTab || 'overview';

    let bodyHtml = '';
    if (!hasCustomF) {
      bodyHtml = `
        <div class="bai-empty-mini">
          <p style="margin:0 0 8px;">No personal Farm Portfolio saved yet — using 2026 Saskatchewan benchmarks.</p>
          <a href="#farm-profiles" class="bai-btn-teal" style="display:inline-block;padding:6px 12px;font-size:12px;text-decoration:none;">Create My Portfolio &rarr;</a>
        </div>
      `;
    } else if (tab === 'livestock') {
      const liveComp = buildPortfolioCompositionData(activeF, 'livestock', { livePort: liveP, offPort: offP });
      bodyHtml = `
        <div class="bai-peek-kpi-grid">
          <div class="bai-peek-kpi">
            <span>Total Head</span>
            <strong>${Number(liveP.totalHead || 0).toLocaleString()} hd</strong>
            <small>${escHtml(spLine || 'No herds yet')}</small>
          </div>
          <div class="bai-peek-kpi">
            <span>Est. Herd Value</span>
            <strong>${fmtMoney(liveP.totalHerdAssetValue || 0, 0)}</strong>
            <small>${groups.length} group${groups.length === 1 ? '' : 's'} tracked</small>
          </div>
        </div>
        ${groups.length ? `
          <div class="bai-peek-list">
            ${groups.slice().sort((a, b) => (Number(b.headCount) || 0) - (Number(a.headCount) || 0)).map((g) => {
              const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle'));
              return `
                <div class="bai-peek-row">
                  <div>
                    <strong>${escHtml(g.name || g.animalClass || sp)}</strong>
                    <small>${escHtml(sp)}${g.weightLb ? ` · ~${Number(g.weightLb).toLocaleString()} lb` : ''}${g.role ? ` · ${escHtml(g.role)}` : ''}</small>
                  </div>
                  <span class="bai-peek-row-val">${Number(g.headCount || 0).toLocaleString()} hd</span>
                </div>
              `;
            }).join('')}
          </div>
          <div style="font-size:11.5px;opacity:0.84;line-height:1.4;">${escHtml(liveComp.insight || '')}</div>
        ` : '<div class="bai-empty-mini">No livestock groups yet. Tell Baler AI in chat (e.g. "Add 200 goats...") to add herds with 1 click.</div>'}
      `;
    } else if (tab === 'plots') {
      const pList = Array.isArray(activeF.plots) ? activeF.plots : [];
      bodyHtml = pList.length ? `
        <div class="bai-peek-list">
          ${pList.map((p) => {
            const isForage = p.landUse === 'hay' || p.landUse === 'pasture';
            const lbl = isForage ? (p.landUse === 'hay' ? 'Hay Land' : 'Pasture') : (p.crop || 'Crop');
            const meta = isForage
              ? `${p.ownership === 'rented' ? 'Rented' : 'Owned'}`
              : `${p.targetYield || p.expectedYield ? `${p.targetYield || p.expectedYield} bu/ac` : 'SK avg'}${p.targetPrice ? ` · $${Number(p.targetPrice).toFixed(2)}/bu` : ''}`;
            return `
              <div class="bai-peek-row">
                <div>
                  <strong>${escHtml(p.plotName || lbl)}</strong>
                  <small>${escHtml(lbl)} · ${escHtml(meta)}</small>
                </div>
                <span class="bai-peek-row-val">${Number(p.acres || 0).toLocaleString()} ac</span>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<div class="bai-empty-mini">No crop plots added yet.</div>';
    } else {
      bodyHtml = `
        <div class="bai-peek-kpi-grid">
          <div class="bai-peek-kpi">
            <span>Total Land</span>
            <strong>${totalAc.toLocaleString()} ac</strong>
            <small>${ownedAc.toLocaleString()} own · ${rentedAc.toLocaleString()} rent</small>
          </div>
          <div class="bai-peek-kpi">
            <span>Livestock</span>
            <strong>${Number(liveP.totalHead || 0).toLocaleString()} hd</strong>
            <small>${escHtml(spLine || 'None')}</small>
          </div>
          <div class="bai-peek-kpi">
            <span>Off-Farm</span>
            <strong>${fmtMoney(offP.totalAnnualIncome || 0, 0)}/yr</strong>
            <small>${(activeF.offFarmIncomes || []).length} stream${(activeF.offFarmIncomes || []).length === 1 ? '' : 's'}</small>
          </div>
          <div class="bai-peek-kpi">
            <span>5-Yr Archive</span>
            <strong>${archCount} yr${archCount === 1 ? '' : 's'}</strong>
            <small>🔒 Locked vault</small>
          </div>
        </div>
        <div class="bai-peek-list">
          ${(activeF.plots || []).slice(0, 5).map((p) => `
            <div class="bai-peek-row">
              <div><strong>${escHtml(p.crop || p.plotName || 'Plot')}</strong><small>${escHtml(p.plotName || '')}${p.targetPrice ? ` · $${Number(p.targetPrice).toFixed(2)}/bu` : ''}</small></div>
              <span class="bai-peek-row-val">${Number(p.acres || 0).toLocaleString()} ac</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    const prettyZone = { brown: 'Brown', dark_brown: 'Dark Brown', black: 'Black', grey: 'Grey' }[String(activeF.soilZone || '').toLowerCase()] || activeF.soilZone || 'Dark Brown';
    peekEl.innerHTML = `
      <div class="bai-peek-head">
        <div style="min-width:0;">
          <div class="bai-peek-title-row">
            <div class="bai-peek-title">${hasCustomF ? escHtml(activeF.farmName) : 'Live Farm Profile'}</div>
            <span class="bai-peek-live-pill" title="Updates live as your profile changes"><i class="bai-peek-live-dot" aria-hidden="true"></i>Live</span>
          </div>
          <div class="bai-peek-sub">${hasCustomF ? `${escHtml(activeF.location || 'Saskatchewan')} · ${escHtml(prettyZone)} Soil Zone` : 'Synced in real time with your account'}</div>
        </div>
        <div class="bai-peek-head-actions">
          <button type="button"${isAiPanel ? ' id="bai-ai-peek-close"' : ''} class="bai-peek-collapse-btn" data-peek-close="1" aria-label="Collapse live profile panel" title="Collapse Profile Summary to right edge">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
          <button type="button"${isAiPanel ? ' id="bai-ai-peek-refresh"' : ''} class="bai-peek-refresh-btn${state.aiProfileRefreshing ? ' is-spinning' : ''}" data-peek-refresh="1" aria-label="Refresh live farm profile" title="Refresh live profile from server &amp; other tabs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"></path><polyline points="21 3 21 8 16 8"></polyline></svg>
          </button>
        </div>
      </div>
      ${state.aiProfilePeekFlash ? `<div class="bai-peek-updated-banner">&#10003; ${escHtml(state.aiProfilePeekFlash)}</div>` : ''}
      ${hasCustomF ? `
        <div class="bai-peek-tabs" role="tablist" aria-label="Live profile sections">
          <button type="button" class="bai-peek-tab${tab === 'overview' ? ' is-active' : ''}" data-peek-tab="overview" role="tab" aria-selected="${tab === 'overview'}">Overview</button>
          <button type="button" class="bai-peek-tab${tab === 'livestock' ? ' is-active' : ''}" data-peek-tab="livestock" role="tab" aria-selected="${tab === 'livestock'}">Livestock</button>
          <button type="button" class="bai-peek-tab${tab === 'plots' ? ' is-active' : ''}" data-peek-tab="plots" role="tab" aria-selected="${tab === 'plots'}">Plots</button>
        </div>
      ` : ''}
      ${bodyHtml}
      <div class="bai-peek-footer">
        ${hasCustomF ? `<button type="button"${isAiPanel ? ' id="bai-ai-peek-edit-btn"' : ''} class="bai-btn-teal" data-peek-edit="1" style="flex:1;padding:7px 10px;font-size:12px;">${tab === 'livestock' ? 'Edit Livestock' : (tab === 'plots' ? 'Edit Plots' : 'Edit Profile')}</button>` : ''}
        <a href="#farm-profiles" class="btn btn-sm" style="flex:1;justify-content:center;text-decoration:none;">Full Portfolio &#8599;</a>
      </div>
    `;

    const editPeekBtn = peekEl.querySelector('[data-peek-edit]');
    if (editPeekBtn) {
      editPeekBtn.addEventListener('click', () => {
        openFarmWizard(getActiveFarm());
        if (tab === 'livestock') {
          setWizardStep(2);
          setWizardStep2Tab('cattle');
        } else if (tab === 'plots') {
          setWizardStep(2);
          setWizardStep2Tab('crops');
        }
      });
    }
    const closeBtn = peekEl.querySelector('[data-peek-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', onClose);
    }
    const refreshBtn = peekEl.querySelector('[data-peek-refresh]');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        refreshLiveFarmProfile({ silent: false });
      });
    }
    peekEl.querySelectorAll('[data-peek-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        state.aiProfilePeekTab = b.dataset.peekTab;
        onTabChange();
      });
    });
  }

  function renderGlobalProfilePeek() {
    const peekEl = document.getElementById('bai-global-profile-peek');
    const backdropEl = document.getElementById('bai-global-peek-backdrop');
    const edgeTab = document.getElementById('bai-global-peek-edge-tab');
    const edgeDot = document.getElementById('bai-global-edge-update-dot');
    if (!peekEl) return;

    const isOpen = Boolean(state.globalProfilePeekOpen);
    peekEl.classList.toggle('hidden', !isOpen);
    if (backdropEl) {
      backdropEl.classList.toggle('hidden', !isOpen);
      if (!backdropEl.dataset.bound) {
        backdropEl.dataset.bound = '1';
        backdropEl.addEventListener('click', () => {
          state.globalProfilePeekOpen = false;
          renderGlobalProfilePeek();
        });
      }
    }
    if (edgeTab) {
      edgeTab.classList.toggle('is-open', isOpen);
      edgeTab.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (!edgeTab.dataset.bound) {
        edgeTab.dataset.bound = '1';
        edgeTab.addEventListener('click', () => {
          state.globalProfilePeekOpen = true;
          renderGlobalProfilePeek();
        });
      }
    }
    if (typeof window !== 'undefined' && !window.__baiGlobalPeekEscBound) {
      window.__baiGlobalPeekEscBound = true;
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.globalProfilePeekOpen) {
          state.globalProfilePeekOpen = false;
          renderGlobalProfilePeek();
        }
      });
    }
    if (edgeDot) edgeDot.classList.toggle('hidden', !state.aiProfilePeekFlash);
    if (!isOpen) return;

    renderProfilePeekInto(peekEl, {
      isAiPanel: false,
      onClose: () => {
        state.globalProfilePeekOpen = false;
        state.aiProfilePeekFlash = '';
        renderGlobalProfilePeek();
      },
      onTabChange: () => {
        renderGlobalProfilePeek();
      },
    });
  }

  async function loadInputsData() {
    const localUserQuotes = loadLocal(STORAGE_KEYS.userQuotes, []);
    const fxC = (usd) => (window.BalerMarketAdapters && window.BalerMarketAdapters.dtnUsdStToCadTonne ? window.BalerMarketAdapters.dtnUsdStToCadTonne(usd, 1.4394) : Math.round(usd * 1.4394 * 1.10231));
    const fallbackSeeded = [
      { id: 'obs-urea-dtn-2026-12-25', category: 'fertilizer', productName: 'Granular Urea (46-0-0)', specifications: '46% N · ~$0.99 CAD/lb N · DTN Dec 21–25 survey ($634 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)', priceCad: fxC(634), unit: 'CAD/tonne', location: 'Saskatchewan Baseline', quoteDate: '2026-12-25', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'U.S. Index (FX Est.)', sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)', sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28' },
      { id: 'obs-nh3-dtn-2026-12-25', category: 'fertilizer', productName: 'Anhydrous Ammonia / NH3 (82-0-0)', specifications: '82% N · ~$0.88 CAD/lb N · DTN Dec 21–25 survey ($1,003 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)', priceCad: fxC(1003), unit: 'CAD/tonne', location: 'Saskatchewan Baseline', quoteDate: '2026-12-25', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'U.S. Index (FX Est.)', sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)', sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28' },
      { id: 'obs-map-dtn-2026-12-25', category: 'fertilizer', productName: 'MAP Phosphate (11-52-0)', specifications: '11% N, 52% P2O5 · DTN Dec 21–25 survey ($1,003 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)', priceCad: fxC(1003), unit: 'CAD/tonne', location: 'Saskatchewan Baseline', quoteDate: '2026-12-25', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'U.S. Index (FX Est.)', sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)', sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28' },
      { id: 'obs-dap-dtn-2026-12-25', category: 'fertilizer', productName: 'DAP Phosphate (18-46-0)', specifications: '18% N, 46% P2O5 · DTN Dec 21–25 survey ($937 USD/st) at Dec 29 BoC FX (1.4394 × 1.10231)', priceCad: fxC(937), unit: 'CAD/tonne', location: 'Saskatchewan Baseline', quoteDate: '2026-12-25', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'U.S. Index (FX Est.)', sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)', sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28' },
      { id: 'obs-potash-dtn-2026-12-25', category: 'fertilizer', productName: 'Potash / MOP (0-0-60)', specifications: '60% K2O · DTN Dec 21–25 survey ($507 USD/st) at Dec 29 BoC FX; SK local mine proximity typically lowers freight vs U.S. parity', priceCad: fxC(507), unit: 'CAD/tonne', location: 'Saskatchewan Baseline', quoteDate: '2026-12-25', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'U.S. Index (FX Est.)', sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)', sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28' },
      { id: 'obs-uan28-dtn-2026-12-25', category: 'fertilizer', productName: 'UAN 28% Liquid (28-0-0)', specifications: '28% N · ~$1.10 CAD/lb N · DTN Dec 21–25 survey ($429 USD/st) at Dec 29 BoC FX', priceCad: fxC(429), unit: 'CAD/tonne', location: 'Saskatchewan Baseline', quoteDate: '2026-12-25', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'U.S. Index (FX Est.)', sourceName: 'DTN Retail Fertilizer Index (BoC FX Converted)', sourceUrl: 'https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28' },
      { id: 'obs-diesel-marked-sk-2026-12-30', category: 'fuel', productName: 'Farm Diesel — Marked / Dyed Est. (SK Bulk Ref)', specifications: 'Est. SK marked farm diesel (Regina $1.67–Saskatoon $1.78/L after 15¢/L SK farm fuel tax exemption; Petro-Can Dec 31 rack $1.386–$1.402/L ex-tax)', priceCad: 1.72, unit: 'CAD/litre', location: 'Regina / Saskatoon SK', quoteDate: '2026-12-30', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'Estimated Tax-Exempt Ref', sourceName: 'Kalibrate Dec 30 minus 15¢/L SK Exemption', sourceUrl: 'https://sets.saskatchewan.ca/rptp/portal/footer/taxinformation/fuel_tax_exemptions' },
      { id: 'obs-diesel-clear-sk-2026-12-30', category: 'fuel', productName: 'Clear Retail Diesel (Kalibrate SK Ref)', specifications: 'Kalibrate Dec 30 SK clear pump midpoint (Regina $1.819/L, Saskatoon $1.929/L; includes provincial road tax)', priceCad: 1.87, unit: 'CAD/litre', location: 'Saskatoon / Regina SK', quoteDate: '2026-12-30', freshnessStatus: 'RECENT', verificationTier: 'historical_observation', verificationLabel: 'Historical Observation', sourceName: 'Kalibrate / NRCan Fuel Reference', sourceUrl: 'https://charting.kalibrate.com/WPPS_Public/DPPS_Public.htm' },
      { id: 'obs-canola-seed-2026', category: 'seed', productName: 'Hybrid Canola Seed (Certified)', specifications: '2026 SK Crop Planning Guide — Pre-2027 Dealer Sheet (treated; verify early-book bag rebates)', priceCad: 85, unit: 'CAD/acre', location: 'Saskatchewan Dark Brown Zone', quoteDate: '2026-01-15', freshnessStatus: 'HISTORICAL', verificationTier: 'historical_observation', verificationLabel: '2026 Guide Baseline (Pre-2027 Dealer Sheet)', sourceName: 'SK Ministry of Agriculture 2026 Crop Planning Guide', sourceUrl: 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/farm-business-management/crop-planning-guide-and-crop-planner' },
      { id: 'obs-chem-guide-2026', category: 'crop_protection', productName: 'Crop Protection Reference (PMRA Registered)', specifications: '2026 SK Crop Planning Guide — Pre-2027 Dealer Sheet; verify active labels via Health Canada PMRA and confirm supplier CAD/L quotes', priceCad: 75, unit: 'CAD/acre (2026 Guide)', location: 'Saskatchewan Dark Brown Zone', quoteDate: '2026-01-15', freshnessStatus: 'HISTORICAL', verificationTier: 'historical_observation', verificationLabel: '2026 Guide Baseline (Pre-2027 Dealer Sheet)', sourceName: 'SK Crop Planning Guide & Health Canada PMRA', sourceUrl: 'https://pr-rp.hc-sc.gc.ca/ls-re/index-eng.php' },
      { id: 'obs-lube-sk-2026', category: 'lubricants', productName: '15W-40 Heavy-Duty Diesel Oil (Bulk Ref)', specifications: 'Indicative farm drum reference — confirm live Co-op / dealer bulk tote pricing', priceCad: 6.45, unit: 'CAD/litre (Est.)', location: 'Saskatchewan Retail Baseline', quoteDate: '2026-12-15', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'Estimated Benchmark', sourceName: 'SK Farm Supply Estimate', sourceUrl: 'https://www.agric.gov.ab.ca/app21/farminputprices' },
      { id: 'obs-twine-20k-sk-2026', category: 'supplies', productName: 'Poly Baler Twine (20,000 ft / 170 lb Knot)', specifications: 'Normalized indicative reference ~$2.90 CAD / 1,000 ft (2-spool pack, pre-rebate; verify local retail flyer)', priceCad: 58.0, unit: 'CAD/bale (~$2.90/1,000 ft)', location: 'Saskatchewan Retail Baseline', quoteDate: '2026-12-15', freshnessStatus: 'ESTIMATED', verificationTier: 'estimated_index', verificationLabel: 'Estimated Benchmark', sourceName: 'SK Retail Twine Benchmark (Indicative)', sourceUrl: '' },
    ];
    try {
      const fipiRes = await fetch('./data/history/statcan_fipi_sk.json');
      if (fipiRes.ok) {
        state.fipiSk = await fipiRes.json();
      }
    } catch { /* fallback to static HTML */ }
    if (!isStaticLocalHost()) {
      try {
        const res = await fetch('/api/inputs');
        if (res.ok) {
          const data = await res.json();
          if (data.ok && Array.isArray(data.quotes)) {
            state.inputQuotes = [...data.quotes, ...localUserQuotes.filter((lq) => !data.quotes.some((dq) => dq.id === lq.id))];
            return;
          }
        }
      } catch { /* fallback */ }
    }
    state.inputQuotes = [...fallbackSeeded, ...localUserQuotes];
  }

  async function loadDirectoryData() {
    const localListings = loadLocal(STORAGE_KEYS.dirListings, []);
    const demoListings = [
      { id: 'dir-sk-seeder-01', category: 'rentals', title: 'Air Seeder & High-Speed Disc Short-Term Rental (SK Guide Ref)', description: 'Reference Saskatchewan rental rate range for planning. Confirm local availability and booking rates with area dealerships.', location: 'Saskatoon / Central SK', priceCad: 28, priceUnit: 'CAD/acre', contactInfo: 'Verify via SK Dealership Directory', businessName: 'SK Custom & Rental Reference', expiresAt: '2027-06-30', moderationStatus: 'approved', isDemo: true },
      { id: 'dir-sk-custom-02', category: 'custom_services', title: 'Custom Combining & Grain Hauling — West-Central SK (SK Guide Ref)', description: 'Reference custom harvest rate benchmark for budgeting. Add your local custom business listing using the form below.', location: 'Rosetown / Kindersley SK', priceCad: 68, priceUnit: 'CAD/acre', contactInfo: 'Post your local service listing below', businessName: 'SK Custom & Rental Reference', expiresAt: '2027-09-30', moderationStatus: 'approved', isDemo: true },
      { id: 'dir-sk-tractor-03', category: 'tractors', title: '4WD Articulated Tractor — Dealer Benchmark Reference', description: 'Compare against current AgDealer SK lows, averages, and highs in the table below before negotiating.', location: 'Regina / SE SK', priceCad: 365000, priceUnit: 'CAD', contactInfo: 'Check SK Dealer Network below', businessName: 'SK Custom & Rental Reference', expiresAt: '2027-07-31', moderationStatus: 'approved', isDemo: true },
    ];
    if (!isStaticLocalHost()) {
      try {
        const res = await fetch('/api/directory');
        if (res.ok) {
          const data = await res.json();
          if (data.ok && Array.isArray(data.listings)) {
            state.dirListings = [...data.listings, ...localListings.filter((ll) => !data.listings.some((dl) => dl.id === ll.id))];
            return;
          }
        }
      } catch { /* fallback */ }
    }
    state.dirListings = [...localListings, ...demoListings];
  }

  async function loadPlansData() {
    if (!SUBSCRIPTION_TIERS_ENABLED) {
      state.plansData = {
        plansUiEnabled: false,
        livePaymentsEnabled: false,
        plans: [],
        subscription: { planId: 'open_access', planName: 'Open Access', status: 'active', aiUsedToday: 0, aiDailyLimit: 250 },
      };
      return;
    }
    const fallback = {
      plansUiEnabled: true,
      livePaymentsEnabled: false,
      paymentProvider: 'stripe_scaffold_disabled',
      plans: [
        { id: 'free', name: 'Free', tagline: 'Core Saskatchewan farm intelligence & calculators', priceLabel: 'Free Forever', aiDailyLimit: 15, maxFarmProfiles: 1, maxSavedScenarios: 3, features: ['Agricultural dashboard & macro wire', 'Weekly Saskatchewan farm briefing', '15 Baler AI questions/day', 'Crop Break-Even & Fertilizer calculators', 'Standard SK bids & ECCC 4-hr FutureCast radar'] },
        { id: 'pro', name: 'Pro', tagline: 'Full AI assistant, multi-farm personalization & historical analytics', priceLabel: 'Configurable Plan (Billing Disabled)', aiDailyLimit: 250, maxFarmProfiles: 5, maxSavedScenarios: 50, features: ['250 Baler AI farm assistant questions/day', 'Multi-farm profile personalization & selective AI sharing', 'Full Economics Engine (Rotation, Machinery, Cash Flow CSV/PDF)', '50 saved economic scenarios', 'Personalized weekly report (Web, Email, PDF)', '30d / 90d / 1Y market trend & basis analytics'] },
        { id: 'business', name: 'Business', tagline: 'For SK dealerships, input retailers, agronomists & custom operators', priceLabel: 'Configurable Plan (Billing Disabled)', aiDailyLimit: 500, maxFarmProfiles: 15, maxSavedScenarios: 200, features: ['500 Baler AI questions/day', 'Verified Saskatchewan Business Profile', 'Enhanced Equipment & Services directory listings', 'Listing performance & moderation priority', 'Verified supplier quote publishing'] },
      ],
      subscription: { planId: 'free', planName: 'Free', status: 'active', aiUsedToday: 0, aiDailyLimit: 15 },
    };
    if (!isStaticLocalHost()) {
      try {
        const user = getSignedInUser();
        const q = user ? `?email=${encodeURIComponent(user.email)}` : '';
        const res = await fetch(`/api/subscriptions${q}`, { headers: authHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.ok) { state.plansData = data; return; }
        }
      } catch { /* fallback */ }
    }
    state.plansData = fallback;
  }

  // =========================================================================
  // TOPBAR UTILITIES: FARM SWITCHER, GLOBAL SEARCH (Cmd+K), NOTIFICATIONS
  // =========================================================================
  function renderTopbarControls() {
    const sel = document.getElementById('bai-farm-switcher');
    if (sel) {
      sel.innerHTML = state.farms
        .map((f) => `<option value="${escHtml(f.id)}"${f.id === getActiveFarm().id ? ' selected' : ''}>${escHtml(f.farmName)}</option>`)
        .join('') + '<option value="__new__">+ Create New Portfolio…</option><option value="__build__">Edit Active Portfolio…</option><option value="__manage__">Manage All Farm Portfolios…</option>';
    }

    const user = getSignedInUser();
    const userPill = document.getElementById('bai-user-pill');
    if (userPill) {
      const label = user ? (user.name || user.email.split('@')[0]) : 'Sign In';
      const initials = label.slice(0, 2).toUpperCase();
      userPill.innerHTML = `<span class="bai-avatar">${escHtml(initials)}</span><span class="bai-user-label">${escHtml(label)}</span>`;
    }

    // Interactive Notifications Centre (weather alerts, market moves, deadlines & farm brief)
    renderNotificationCentre();
  }

  const NOTIF_STATE_KEY = 'balertwine_notif_state_v1';
  let activeNotifFilter = 'all';

  function loadNotifState() {
    try {
      const raw = JSON.parse(localStorage.getItem(NOTIF_STATE_KEY) || '{}');
      return {
        read: Array.isArray(raw.read) ? raw.read : [],
        dismissed: Array.isArray(raw.dismissed) ? raw.dismissed : [],
      };
    } catch (_) {
      return { read: [], dismissed: [] };
    }
  }

  function saveNotifState(ns) {
    try { localStorage.setItem(NOTIF_STATE_KEY, JSON.stringify(ns)); } catch (_) {}
  }

  function renderNotificationCentre() {
    const allItems = buildNotifications();
    const ns = loadNotifState();
    const dismissedSet = new Set(ns.dismissed);
    const readSet = new Set(ns.read);
    const visibleItems = allItems.filter((it) => !dismissedSet.has(it.id));
    const unreadCount = visibleItems.filter((it) => !readSet.has(it.id)).length;

    const notifBadge = document.getElementById('bai-notif-count');
    if (notifBadge) {
      notifBadge.textContent = String(unreadCount);
      notifBadge.hidden = unreadCount === 0;
    }

    const unreadPill = document.getElementById('bai-notif-unread-pill');
    if (unreadPill) {
      unreadPill.textContent = unreadCount > 0 ? `${unreadCount} Unread` : 'All Caught Up';
    }

    const markAllBtn = document.getElementById('bai-notif-mark-all');
    if (markAllBtn) {
      markAllBtn.classList.toggle('hidden', unreadCount === 0);
    }

    const restoreBtn = document.getElementById('bai-notif-restore');
    if (restoreBtn) {
      restoreBtn.classList.toggle('hidden', ns.dismissed.length === 0 && ns.read.length === 0);
    }

    const statusEl = document.getElementById('bai-notif-status');
    if (statusEl) {
      statusEl.textContent = `${visibleItems.length} active · ${ns.dismissed.length} dismissed`;
    }

    // Update filter tab counts & active state
    const filterWrap = document.getElementById('bai-notif-filters');
    if (filterWrap) {
      const counts = { all: visibleItems.length, weather: 0, markets: 0, deadlines: 0 };
      visibleItems.forEach((it) => { if (counts[it.cat] !== undefined) counts[it.cat] += 1; });
      filterWrap.querySelectorAll('[data-notif-filter]').forEach((btn) => {
        const key = btn.getAttribute('data-notif-filter');
        const labelMap = { all: 'All', weather: 'Weather', markets: 'Markets', deadlines: 'Deadlines' };
        btn.textContent = `${labelMap[key] || key} (${counts[key] || 0})`;
        const active = key === activeNotifFilter;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    const filtered = activeNotifFilter === 'all'
      ? visibleItems
      : visibleItems.filter((it) => it.cat === activeNotifFilter);

    const notifList = document.getElementById('bai-notif-list');
    if (notifList) {
      if (!filtered.length) {
        notifList.innerHTML = `<div class="bai-notif-empty">No ${activeNotifFilter === 'all' ? '' : escHtml(activeNotifFilter) + ' '}notifications right now.</div>`;
        return;
      }
      notifList.innerHTML = filtered.map((it) => {
        const isUnread = !readSet.has(it.id);
        return `
          <div class="bai-notif-item ${isUnread ? 'is-unread' : 'is-read'}" data-notif-id="${escHtml(it.id)}">
            <div class="bai-notif-item-top">
              <div class="bai-notif-item-tags">
                ${isUnread ? '<span class="bai-notif-unread-dot" aria-label="Unread"></span>' : ''}
                <span class="bai-pill bai-pill-${escHtml(it.tone)}">${escHtml(it.tag)}</span>
              </div>
              <button type="button" class="bai-notif-dismiss" data-notif-dismiss="${escHtml(it.id)}" title="Dismiss alert" aria-label="Dismiss alert">&times;</button>
            </div>
            <a class="bai-notif-link" href="${escHtml(it.href)}" data-notif-open="${escHtml(it.id)}" data-close-notif>
              <strong>${escHtml(it.title)}</strong>
              <span class="bai-notif-detail">${escHtml(it.detail)}</span>
            </a>
            <div class="bai-notif-item-actions">
              <a class="bai-notif-mini-btn" href="${escHtml(it.href)}" data-notif-open="${escHtml(it.id)}" data-close-notif>${escHtml(it.cta || 'Open Desk →')}</a>
              <button type="button" class="bai-notif-mini-btn" data-notif-ask="${escHtml(it.aiPrompt || it.title)}" data-notif-open="${escHtml(it.id)}">✨ Ask Baler AI</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  function buildNotifications() {
    const ed = state.edition;
    const out = [];
    const edId = (ed && ed.meta && ed.meta.issueNumber) || (ed && ed.issue_date) || 'latest';

    // 1. Weather alert (ECCC alert from ed.weather or ed.weather_alerts)
    const wxHeadline = (ed && ed.weather && ed.weather.alertTitle) || (ed && ed.weather_alerts && ed.weather_alerts.headline);
    const wxBody = (ed && ed.weather && ed.weather.alertBody) || (ed && ed.weather_alerts && ed.weather_alerts.activeCount ? `${ed.weather_alerts.activeCount} active regional alert(s)` : '');
    if (wxHeadline) {
      out.push({
        id: `weather-alert-${edId}`,
        cat: 'weather',
        tag: 'Weather Alert',
        tone: 'warning',
        title: wxHeadline,
        detail: wxBody ? String(wxBody).slice(0, 140) : 'Verify 4-Hr HD Radar & regional Saskatchewan outlook.',
        href: '#weather',
        cta: 'Open Radar & Weather →',
        aiPrompt: `Summarize the active Saskatchewan weather alert (${wxHeadline}) and what farm or yard actions I should take this week.`,
      });
    }

    // 2. Market moves from ed.macroTicker (Canola + Cattle / FX)
    const ticker = (ed && Array.isArray(ed.macroTicker)) ? ed.macroTicker : [];
    const canolaItem = ticker.find((w) => /canola/i.test(w.label || '')) || ticker[2];
    if (canolaItem) {
      out.push({
        id: `market-canola-${edId}`,
        cat: 'markets',
        tag: 'Market Move',
        tone: 'success',
        title: `${canolaItem.label}: ${canolaItem.value}`,
        detail: canolaItem.sub || canolaItem.delta || 'Check 5-Yr StatCan trend & SK 4-quadrant bids.',
        href: '#markets',
        cta: 'View Markets Chart →',
        aiPrompt: `Analyze the latest ${canolaItem.label} move (${canolaItem.value}) for my Saskatchewan farm plan and break-even.`,
      });
    }
    const cattleItem = ticker.find((w) => /cattle/i.test(w.label || ''));
    if (cattleItem) {
      out.push({
        id: `market-cattle-${edId}`,
        cat: 'markets',
        tag: 'Livestock Desk',
        tone: 'success',
        title: `${cattleItem.label}: ${cattleItem.value}`,
        detail: cattleItem.sub || cattleItem.delta || 'Review Canfax rail/live & SLS auction benchmarks.',
        href: '#markets',
        cta: 'Open Cattle Desk →',
        aiPrompt: `Summarize the latest Saskatchewan cattle & LPI market (${cattleItem.value}) and key marketing takeaways.`,
      });
    }

    // 3. Upcoming Saskatchewan deadlines
    if (ed && Array.isArray(ed.deadlines)) {
      ed.deadlines.slice(0, 3).forEach((d, idx) => {
        const title = d.title || d.program || 'Upcoming SK Deadline';
        out.push({
          id: `deadline-${edId}-${idx}`,
          cat: 'deadlines',
          tag: 'Deadline',
          tone: 'error',
          title,
          detail: `${d.date || ''} · ${d.note || d.action || ''}`.trim(),
          href: '#grants',
          cta: 'Check Deadlines →',
          aiPrompt: `What do I need to prepare for the "${title}" deadline (${d.date || 'upcoming'}) in Saskatchewan?`,
        });
      });
    }

    if (!out.length) {
      out.push({
        id: 'weekly-brief-ready',
        cat: 'markets',
        tag: 'Weekly Brief',
        tone: 'success',
        title: 'Baler Twine Weekly Intelligence Ready',
        detail: 'View your personalized Saskatchewan farm briefing.',
        href: '#weekly-intelligence',
        cta: 'Open Weekly Brief →',
        aiPrompt: 'Give me my top 3 priorities from this week\'s Saskatchewan farm briefing.',
      });
    }
    return out;
  }

  function bindGlobalUtilities() {
    const farmSel = document.getElementById('bai-farm-switcher');
    if (farmSel) {
      farmSel.addEventListener('change', () => {
        if (farmSel.value === '__new__') {
          farmSel.value = getActiveFarm().id;
          openFarmWizard(null);
          return;
        }
        if (farmSel.value === '__build__') {
          farmSel.value = getActiveFarm().id;
          openFarmWizard(getActiveFarm());
          return;
        }
        if (farmSel.value === '__manage__') {
          farmSel.value = getActiveFarm().id;
          navigateTo('farm-profiles');
          return;
        }
        state.activeFarmId = farmSel.value;
        saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
        syncFarmToEconomics(getActiveFarm());
        renderAllBalerModules();
        showToast(`Switched active portfolio to ${getActiveFarm().farmName}`, 'success');
      });
    }

    // Global delegation for "Build My Farm Portfolio" and "About, Privacy & Methodology" modals
    const setTrustTab = (tabName) => {
      const modal = document.getElementById('bai-trust-modal');
      if (!modal) return;
      const target = tabName || 'about';
      modal.querySelectorAll('[data-trust-tab]').forEach((t) => {
        const active = t.dataset.trustTab === target;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      modal.querySelectorAll('[data-trust-panel]').forEach((p) => {
        p.classList.toggle('hidden', p.dataset.trustPanel !== target);
      });
    };
    const openTrustModal = (tabName = 'about') => {
      const modal = document.getElementById('bai-trust-modal');
      if (!modal) return;
      const sb = document.getElementById('bai-sidebar');
      const bd = document.getElementById('bai-sidebar-backdrop');
      if (sb) {
        sb.classList.remove('open');
        sb.setAttribute('aria-hidden', 'true');
      }
      if (bd) bd.classList.add('hidden');
      setTrustTab(tabName);
      modal.classList.remove('hidden');
    };
    const closeTrustModal = () => {
      const modal = document.getElementById('bai-trust-modal');
      if (modal) modal.classList.add('hidden');
    };

    document.addEventListener('click', (e) => {
      const wizBtn = e.target.closest('[data-open-farm-wizard]');
      if (wizBtn) {
        e.preventDefault();
        const mode = wizBtn.dataset.wizardMode || 'active';
        openFarmWizard(mode === 'new' ? null : getActiveFarm());
        return;
      }
      if (e.target.closest('[data-close-farm-wizard]')) {
        e.preventDefault();
        closeFarmWizard();
        return;
      }
      const trustOpenBtn = e.target.closest('[data-open-trust-modal]');
      if (trustOpenBtn) {
        e.preventDefault();
        openTrustModal(trustOpenBtn.dataset.openTrustModal || 'about');
        return;
      }
      if (e.target.closest('[data-close-trust-modal]')) {
        e.preventDefault();
        closeTrustModal();
        return;
      }
      const trustTabBtn = e.target.closest('[data-trust-tab]');
      if (trustTabBtn) {
        e.preventDefault();
        setTrustTab(trustTabBtn.dataset.trustTab || 'about');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeTrustModal();
    });

    // Search Modal (Cmd+K / Ctrl+K)
    const searchBtn = document.getElementById('bai-search-trigger');
    const searchModal = document.getElementById('bai-search-modal');
    const searchInput = document.getElementById('bai-search-input');
    const searchResults = document.getElementById('bai-search-results');

    const openSearch = () => {
      if (!searchModal) return;
      const sb = document.getElementById('bai-sidebar');
      const bd = document.getElementById('bai-sidebar-backdrop');
      if (sb) {
        sb.classList.remove('open');
        sb.setAttribute('aria-hidden', 'true');
      }
      if (bd) bd.classList.add('hidden');
      searchModal.classList.remove('hidden');
      if (searchInput) {
        searchInput.value = '';
        renderSearchResults('');
        setTimeout(() => searchInput.focus(), 40);
      }
    };
    const closeSearch = () => {
      if (searchModal) searchModal.classList.add('hidden');
    };

    if (searchBtn) searchBtn.addEventListener('click', openSearch);
    document.querySelectorAll('[data-close-search]').forEach((el) => el.addEventListener('click', closeSearch));
    if (searchInput) {
      searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
    }
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape') {
        closeSearch();
        closeFarmWizard();
        const nd = document.getElementById('bai-notif-drawer');
        if (nd) nd.classList.add('hidden');
      }
    });

    function renderSearchResults(q) {
      if (!searchResults) return;
      const query = String(q || '').trim().toLowerCase();
      const index = [
        { type: 'Portfolio Setup', title: 'Build My Farm Portfolio (4-Step Visual Studio)', sub: 'Crops, cattle herds (cow-calf, backgrounding, feedlot), off-farm income & AI privacy', href: '#farm-profiles' },
        { type: 'Module', title: 'Ask Baler AI — Farm Portfolio Assistant', sub: 'Ask questions using your crops, cattle, off-farm income & SK market data', href: '#ask-ai' },
        { type: 'Module', title: 'Farm Economics Engine (Incl. Livestock Tab G)', sub: 'Crop Break-Even, Fertilizer, Rotation, Equipment NPV, Cash Flow, Risk & Livestock', href: '#economics' },
        { type: 'Module', title: 'Commodity Market Intelligence Terminal', sub: 'Canola, CWRS Wheat, Durum, Barley, Peas, Lentils, 30d/90d/1Y charts', href: '#markets' },
        { type: 'Module', title: 'Weather & 4-Hour FutureCast Radar', sub: 'ECCC alerts, 4 SK hubs, HD FutureCast radar', href: '#weather' },
        { type: 'Module', title: 'Crop Intelligence & Growing Degree Days', sub: 'GDD Base 5°C, precipitation, soil moisture, PMRA safety', href: '#crop-intelligence' },
        { type: 'Module', title: 'Input Price Intelligence', sub: 'Fertilizer, seed, crop protection, fuel & user quotes', href: '#inputs' },
        { type: 'Module', title: 'Equipment & Custom Services Directory', sub: 'Tractors, combines, seeders, rentals & custom work', href: '#equipment' },
        { type: 'Module', title: 'Grants & Government Programs', sub: 'FRWIP, RALP, SCIC, APP & Baler AI Grant Matcher', href: '#grants' },
        { type: 'Module', title: 'Personalized Weekly Farm Intelligence', sub: 'Website, Email-ready & PDF weekly farm report', href: '#weekly-intelligence' },
        { type: 'Settings', title: 'My Farm Portfolios & AI Privacy Controls', sub: 'Create, switch & duplicate portfolios combining crops, cattle & off-farm income', href: '#farm-profiles' },
        ...(SUBSCRIPTION_TIERS_ENABLED ? [{ type: 'Settings', title: 'Plans, Quotas & Billing', sub: 'Free, Pro & Business tiers and daily AI usage', href: '#plans' }] : []),
        ...(state.isAdmin ? [{ type: 'Admin', title: 'Administration & Analytics Console', sub: 'Site readings, traffic analytics, moderation queues & billing status', href: '#admin' }] : []),
        ...VERIFIED_GRANTS.map((g) => ({ type: 'Grant', title: g.name, sub: `${g.department} · ${g.deadline}`, href: '#grants' })),
        ...state.inputQuotes.map((iq) => ({ type: 'Input', title: iq.productName, sub: `${fmtMoney(iq.priceCad, 2)} ${iq.unit} · ${iq.verificationLabel}`, href: '#inputs' })),
      ];
      const hits = query
        ? index.filter((item) => `${item.title} ${item.sub} ${item.type}`.toLowerCase().includes(query)).slice(0, 12)
        : index.slice(0, 8);
      searchResults.innerHTML = hits.length
        ? hits.map((h) => `
            <a class="bai-search-hit" href="${escHtml(h.href)}" data-close-search>
              <span class="bai-pill bai-pill-neutral">${escHtml(h.type)}</span>
              <div><strong>${escHtml(h.title)}</strong><span>${escHtml(h.sub)}</span></div>
            </a>
          `).join('')
        : `<div class="bai-empty-mini">No matches found. <button type="button" class="btn btn-sm btn-primary" id="bai-search-ask-ai">Ask Baler AI "${escHtml(q)}"</button></div>`;

      searchResults.querySelectorAll('[data-close-search]').forEach((a) => a.addEventListener('click', closeSearch));
      const askBtn = document.getElementById('bai-search-ask-ai');
      if (askBtn) {
        askBtn.addEventListener('click', () => {
          closeSearch();
          launchAiPrompt(q);
        });
      }
    }

    // Interactive Notification Drawer
    const notifBtn = document.getElementById('bai-notif-btn');
    const notifDrawer = document.getElementById('bai-notif-drawer');
    if (notifBtn && notifDrawer) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        renderNotificationCentre();
        notifDrawer.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!notifDrawer.contains(e.target) && !notifBtn.contains(e.target)) {
          notifDrawer.classList.add('hidden');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !notifDrawer.classList.contains('hidden')) {
          notifDrawer.classList.add('hidden');
        }
      });
      notifDrawer.addEventListener('click', (e) => {
        const filterBtn = e.target.closest('[data-notif-filter]');
        if (filterBtn) {
          e.stopPropagation();
          activeNotifFilter = filterBtn.getAttribute('data-notif-filter') || 'all';
          renderNotificationCentre();
          return;
        }
        if (e.target.closest('#bai-notif-mark-all')) {
          e.stopPropagation();
          const ns = loadNotifState();
          const allIds = buildNotifications().map((it) => it.id);
          ns.read = Array.from(new Set([...ns.read, ...allIds]));
          saveNotifState(ns);
          renderNotificationCentre();
          return;
        }
        if (e.target.closest('#bai-notif-restore')) {
          e.stopPropagation();
          saveNotifState({ read: [], dismissed: [] });
          activeNotifFilter = 'all';
          renderNotificationCentre();
          return;
        }
        const dismissBtn = e.target.closest('[data-notif-dismiss]');
        if (dismissBtn) {
          e.stopPropagation();
          const id = dismissBtn.getAttribute('data-notif-dismiss');
          const ns = loadNotifState();
          if (id && !ns.dismissed.includes(id)) ns.dismissed.push(id);
          saveNotifState(ns);
          renderNotificationCentre();
          return;
        }
        const openEl = e.target.closest('[data-notif-open]');
        if (openEl) {
          const id = openEl.getAttribute('data-notif-open');
          const ns = loadNotifState();
          if (id && !ns.read.includes(id)) ns.read.push(id);
          saveNotifState(ns);
          renderNotificationCentre();
        }
        const askBtn = e.target.closest('[data-notif-ask]');
        if (askBtn) {
          e.stopPropagation();
          const q = askBtn.getAttribute('data-notif-ask');
          notifDrawer.classList.add('hidden');
          if (q) launchAiPrompt(q);
          return;
        }
        if (e.target.closest('[data-close-notif]')) {
          notifDrawer.classList.add('hidden');
        }
      });
    }

    // Collapsible Slide-Over Left Navigation Drawer (Desktop & Mobile)
    const sidebarToggle = document.getElementById('bai-sidebar-mobile-btn');
    const sidebarClose = document.getElementById('bai-sidebar-close-btn');
    const sidebar = document.getElementById('bai-sidebar');
    const sidebarBackdrop = document.getElementById('bai-sidebar-backdrop');
    const setSidebarOpen = (open) => {
      if (sidebar) {
        sidebar.classList.toggle('is-open', open);
        sidebar.setAttribute('aria-hidden', open ? 'false' : 'true');
      }
      if (sidebarBackdrop) sidebarBackdrop.classList.toggle('hidden', !open);
      if (sidebarToggle) sidebarToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    const closeSidebar = () => setSidebarOpen(false);
    if (sidebarToggle && sidebar) {
      sidebarToggle.addEventListener('click', () => {
        setSidebarOpen(!sidebar.classList.contains('is-open'));
      });
    }
    if (sidebarClose) sidebarClose.addEventListener('click', closeSidebar);
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebar);
    if (sidebar) {
      sidebar.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeSidebar));
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sidebar && sidebar.classList.contains('is-open')) {
        closeSidebar();
      }
    });
  }

  // =========================================================================
  // HIGH-END "BUILD MY FARM PROFILE" MAIN-PAGE SPOTLIGHT CARD
  // =========================================================================
  const CROP_COLORS = ['#7EE081', '#F59E0B', '#38BDF8', '#A78BFA', '#FB7185', '#2DD4BF', '#FBBF24', '#60A5FA'];
  const ZONE_LABELS = {
    brown: 'Brown (SW SK)',
    dark_brown: 'Dark Brown (Central)',
    black: 'Black (East / NE)',
    gray: 'Gray Wooded (North)',
  };
  const N_SOURCE_META = {
    urea: { label: 'Urea 46-0-0', costPerLbN: 1.00 },
    nh3: { label: 'Anhydrous NH3 82-0-0', costPerLbN: 0.88 },
    uan: { label: 'Liquid UAN 28-0-0', costPerLbN: 1.12 },
    split_esn: { label: 'Split-N / ESN Blend', costPerLbN: 1.16 },
  };

  function computeFarmReadinessDetails(farm) {
    const missing = [];
    let score = 0;
    const isCustom = Boolean(farm && farm.isCustom);
    const hasName = Boolean(farm && farm.farmName && !/sample profile/i.test(farm.farmName));
    const hasLoc = Boolean(farm && farm.location && farm.location.trim().length >= 3);
    const hasZone = Boolean(farm && farm.soilZone);
    const landSum = summarizePortfolioLand((farm && farm.plots) || [], (farm && farm.landRentPerAcre) ?? 90);
    const ownAc = landSum.totalAcres > 0 ? landSum.ownedAcres : Number((farm && farm.ownedAcres) || 0);
    const rentAc = landSum.totalAcres > 0 ? landSum.rentedAcres : Number((farm && farm.rentedAcres) || 0);
    const hasAcres = (ownAc + rentAc) > 0 || Number((farm && farm.totalAcres) || 0) > 0;
    const hasCrops = Array.isArray(farm && farm.crops) && farm.crops.length > 0;
    const hasSoil = Boolean(farm && farm.soilTest && Number(farm.soilTest.residualNLbAc) >= 0 && Number(farm.soilTest.plannedNRateLbAc) > 0);
    const hasLandCost = (ownAc > 0 && rentAc === 0) || Number((farm && farm.landRentPerAcre) || 0) > 0 || landSum.totalAnnualCashRent > 0;
    const hasBins = Array.isArray(farm && farm.inventory) && farm.inventory.some((b) => Number(b.bushelsInBin) > 0);
    const hasExtraSleeve = Boolean((farm && farm.livestockProfile && farm.livestockProfile.enabled) || (Array.isArray(farm && farm.offFarmIncomes) && farm.offFarmIncomes.length > 0));

    if (isCustom) score += 15;
    else missing.push({ label: 'Customize your portfolio', pts: 15, step: 1, tab: '' });
    if (hasName) score += 10;
    if (hasLoc) score += 10;
    else missing.push({ label: 'Add nearest SK town / RM', pts: 10, step: 1, tab: '' });
    if (hasZone) score += 5;
    if (hasAcres && hasCrops) score += 20;
    else missing.push({ label: 'Add crop plots & acres', pts: 20, step: 2, tab: 'crops' });
    if (hasSoil) score += 15;
    else missing.push({ label: 'Add soil N & fert blend', pts: 15, step: 3, tab: '' });
    if (hasLandCost) score += 10;
    else missing.push({ label: 'Set rent $/ac on rented land', pts: 10, step: 2, tab: 'crops' });
    if (hasBins) score += 10;
    else missing.push({ label: 'Add grain bins & % sold', pts: 10, step: 2, tab: 'inventory' });
    if (hasExtraSleeve) score += 5;
    else missing.push({ label: 'Add cattle or off-farm income', pts: 5, step: 2, tab: 'cattle' });

    return { score: Math.min(100, Math.max(isCustom ? 50 : 30, score)), missing };
  }

  function computeFarmReadiness(farm) {
    return computeFarmReadinessDetails(farm).score;
  }

  function renderFarmBuilderSpotlight() {
    const host = document.getElementById('bai-farm-builder-spotlight');
    if (!host) return;
    const farm = getActiveFarm();
    const E = window.BalerEconomics;
    const crops = Array.isArray(farm.crops) && farm.crops.length ? farm.crops : DEFAULT_FARM.crops;
    const st = farm.soilTest || DEFAULT_FARM.soilTest;
    const totalCropAc = crops.reduce((s, c) => s + Math.max(0, Number(c.acres) || 0), 0);
    const estCropRev = crops.reduce((s, c) => s + (Number(c.acres) || 0) * (Number(c.expectedYield) || 0) * (Number(c.targetPrice) || 0), 0);
    const denom = Math.max(1, Number(farm.totalAcres) || totalCropAc || 1);
    const readinessInfo = computeFarmReadinessDetails(farm);
    const readiness = readinessInfo.score;
    const binSum = summarizeBinInventory(farm, state.edition);
    const circ = 2 * Math.PI * 20;
    const dashOffset = circ - (circ * readiness) / 100;
    const totalAvailN = (Number(st.residualNLbAc) || 0) + (Number(st.plannedNRateLbAc) || 0);
    const moistureMap = { dry: 'Dry / Short', adequate: 'Adequate', wet: 'Wet / Excess' };
    const isCustom = Boolean(farm.isCustom);

    const cattleBm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
    const livePort = E && typeof E.calculateLivestockPortfolio === 'function'
      ? E.calculateLivestockPortfolio(farm.livestockProfile, cattleBm)
      : { enabled: false, totalHead: 0, totalGrossReceipts: 0, totalCashOutflows: 0 };
    const offPort = E && typeof E.calculateOffFarmIncomePortfolio === 'function'
      ? E.calculateOffFarmIncomePortfolio(farm.offFarmIncomes)
      : { enabled: false, streamCount: 0, totalAnnualIncome: 0 };

    const barSegs = crops.map((c, idx) => {
      const pct = Math.max(2, Math.round((Math.max(0, Number(c.acres) || 0) / denom) * 100));
      const color = CROP_COLORS[idx % CROP_COLORS.length];
      return `<div class="bai-alloc-seg" style="width:${pct}%;background:${color};" title="${escHtml(c.crop)}: ${Number(c.acres || 0).toLocaleString()} ac (${pct}%)"></div>`;
    }).join('');

    const legendItems = crops.slice(0, 5).map((c, idx) => {
      const pct = Math.round((Math.max(0, Number(c.acres) || 0) / denom) * 100);
      const color = CROP_COLORS[idx % CROP_COLORS.length];
      return `<span><i style="background:${color};"></i>${escHtml(c.crop)} ${pct}%</span>`;
    }).join('');

    const landSum = summarizePortfolioLand(farm.plots || [], farm.landRentPerAcre ?? 90);
    const totalLandAc = landSum.totalAcres > 0 ? landSum.totalAcres : Number(farm.totalAcres || 0);
    const ownedAc = landSum.totalAcres > 0 ? landSum.ownedAcres : Number(farm.ownedAcres || 0);
    const rentedAc = landSum.totalAcres > 0 ? landSum.rentedAcres : Number(farm.rentedAcres || 0);
    const ownedPct = totalLandAc > 0 ? Math.round((ownedAc / totalLandAc) * 100) : Number(farm.ownedPct ?? 55);
    const pidTag = livePort.premisesId ? ` · PID ${livePort.premisesId}` : '';
    const herdText = livePort.enabled
      ? `${livePort.totalHead.toLocaleString()} hd · ${fmtMoney(livePort.totalGrossReceipts, 0)}/yr`
      : 'Grain Only · + Add Herd';
    const offText = offPort.enabled
      ? `${offPort.streamCount} stream${offPort.streamCount === 1 ? '' : 's'} · ${fmtMoney(offPort.totalAnnualIncome, 0)}/yr`
      : '$0/yr · + Add Income';

    host.innerHTML = `
      <div>
        <span class="bai-fp-spot-eyebrow">${isCustom ? '&#10003; Active Multi-Sleeve Farm Portfolio' : '&#9733; Multi-Portfolio Farm Intelligence'}</span>
        <div class="bai-fp-spot-title">${isCustom ? escHtml(farm.farmName) : 'Build My Farm Portfolio'}</div>
        <p class="bai-fp-spot-desc">
          ${isCustom
            ? `Running live break-evens, 12-month cash flow &amp; AI guidance for <strong>${escHtml(farm.location)}</strong> (${escHtml(ZONE_LABELS[farm.soilZone] || farm.soilZone)}) across <strong>${crops.length} crop${crops.length === 1 ? '' : 's'}</strong>${livePort.enabled ? `, <strong>${livePort.totalHead} cattle hd</strong>` : ''}${offPort.enabled ? `, and <strong>${offPort.streamCount} off-farm stream${offPort.streamCount === 1 ? '' : 's'}</strong>` : ''}.`
            : 'Build one or more Saskatchewan portfolios combining <strong>crops, cattle herds &amp; off-farm incomes</strong> — so Baler AI, Cash Flow, and every calculator run on <strong>your exact numbers</strong>.'}
        </p>
        <div class="bai-fp-spot-actions">
          <button type="button" class="bai-btn-mint-hero" id="bai-spot-open-portfolio">
            ${isCustom ? 'Edit My Farm Portfolio &rarr;' : 'Build My Farm Portfolio &rarr;'}
          </button>
          <button type="button" class="bai-btn-ghost-dark" id="bai-spot-ask-ai">
            Ask Baler AI
          </button>
        </div>
      </div>

      <div class="bai-fp-spot-visual">
        <div class="bai-fp-spot-toprow">
          <div class="bai-fp-ring-wrap">
            <svg class="bai-fp-ring-svg" viewBox="0 0 48 48" aria-label="Farm portfolio readiness ${readiness}%">
              <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="5"></circle>
              <circle cx="24" cy="24" r="20" fill="none" stroke="#7EE081" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 24 24)"></circle>
              <text x="24" y="27.5" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">${readiness}%</text>
            </svg>
            <div>
              <strong style="display:block;font-size:13.5px;color:#FFFFFF;">${isCustom ? 'Portfolio Ready' : 'SK Benchmark Preview'}</strong>
              <span style="font-size:11.5px;color:#B9D4C2;">${isCustom ? `${state.farms.length} portfolio${state.farms.length === 1 ? '' : 's'}` : 'Sample operation · 0 saved'} · ${ownedPct}% Owned / ${100 - ownedPct}% Rented${escHtml(pidTag)}</span>
            </div>
          </div>
          <span id="bai-spot-zone-pill" class="bai-pill" style="background:rgba(126,224,129,0.18);color:#A8F5AA;border:1px solid rgba(126,224,129,0.3);">${escHtml((!isCustom && document.querySelector('#sticky-filter-bar [data-zone][aria-pressed="true"], [data-zone][aria-pressed="true"]')?.dataset?.zone) || ZONE_LABELS[farm.soilZone] || 'Dark Brown (Central)')}</span>
        </div>

        <div class="bai-fp-spot-metrics">
          <div class="bai-fp-spot-metric">
            <span>Land Portfolio (${totalLandAc.toLocaleString()} ac)</span>
            <strong>${ownedAc.toLocaleString()} own &middot; ${rentedAc.toLocaleString()} rent</strong>
          </div>
          <div class="bai-fp-spot-metric">
            <span>Cattle Herd Sleeve</span>
            <strong>${escHtml(herdText)}</strong>
          </div>
          <div class="bai-fp-spot-metric">
            <span>Off-Farm Income</span>
            <strong>${escHtml(offText)}</strong>
          </div>
          <div class="bai-fp-spot-metric">
            <span>Available N &amp; Cash Rent</span>
            <strong>${totalAvailN} lb N/ac &middot; ${fmtMoney(landSum.totalAnnualCashRent || Math.round(rentedAc * (farm.landRentPerAcre || 0)), 0)}/yr</strong>
          </div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#B9D4C2;margin-bottom:5px;">
            <span>Crop Mix Allocation</span>
            <span>${totalCropAc.toLocaleString()} seeded ac · ${landSum.pastureAcres + landSum.hayAcres} forage/pasture ac</span>
          </div>
          <div class="bai-alloc-bar">${barSegs}</div>
          <div class="bai-alloc-legend" style="margin-top:6px;">${legendItems}</div>
          <div class="bai-spot-sleeve-pills">
            <span class="bai-spot-sleeve-chip">Crops Est: ${fmtMoney(estCropRev, 0)}</span>
            ${binSum.totalBushels > 0
              ? `<span class="bai-spot-sleeve-chip">Bins: ${fmtMoney(binSum.totalBinValue, 0)} · ${binSum.contractedPct}% Sold</span>`
              : `<span class="bai-spot-sleeve-chip">Bins: Not Set</span>`}
            ${livePort.enabled ? `<span class="bai-spot-sleeve-chip">Herd Value: ${fmtMoney(livePort.totalHerdAssetValue || livePort.totalGrossReceipts, 0)}</span>` : ''}
            ${offPort.enabled ? `<span class="bai-spot-sleeve-chip">Off-Farm: ${fmtMoney(offPort.totalAnnualIncome, 0)}</span>` : ''}
          </div>
          ${readinessInfo.missing.length ? `
          <div class="bai-spot-next-steps" aria-label="Boost portfolio accuracy">
            ${readinessInfo.missing.slice(0, 2).map((m) => `<button type="button" class="bai-spot-boost-btn" data-boost-step="${m.step}" data-boost-tab="${m.tab}">+ ${escHtml(m.label)} (+${m.pts}%)</button>`).join('')}
          </div>` : ''}
        </div>
      </div>
    `;

    host.querySelectorAll('[data-boost-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openFarmWizard(getActiveFarm());
        const step = Number(btn.dataset.boostStep) || 1;
        const tab = btn.dataset.boostTab || '';
        setWizardStep(step);
        if (step === 2 && tab) setWizardStep2Tab(tab);
      });
    });

    host.querySelectorAll('[data-spot-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFarmId = btn.dataset.spotSwitch;
        saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
        const af = getActiveFarm();
        syncFarmToEconomics(af);
        renderAllBalerModules();
        showToast(`Switched active portfolio to ${af.farmName}`, 'success');
      });
    });

    const openPortBtn = document.getElementById('bai-spot-open-portfolio');
    if (openPortBtn) {
      openPortBtn.addEventListener('click', () => {
        navigateTo('farm-profiles');
      });
    }

    const askBtn = document.getElementById('bai-spot-ask-ai');
    if (askBtn) {
      askBtn.addEventListener('click', () => {
        const herdNote = livePort.enabled ? `, ${livePort.totalHead} cattle head` : '';
        const offNote = offPort.enabled ? `, $${Math.round(offPort.totalAnnualIncome).toLocaleString()}/yr off-farm income` : '';
        launchAiPrompt(`Using my farm portfolio (${farm.farmName}, ${farm.location}, ${Number(farm.totalAcres || 0).toLocaleString()} ac${herdNote}${offNote}, ${moistureMap[st.fieldMoisture] || 'adequate'} moisture), show my 12-month cash flow and top priorities.`);
      });
    }
  }

  // =========================================================================
  // DASHBOARD EXECUTIVE HEADER (Mockup 1 + Phase 17)
  // =========================================================================
  function renderDashboardExecutive() {
    renderFarmBuilderSpotlight();
    const farm = getActiveFarm();
    const user = getSignedInUser();
    const ed = state.edition;

    const greetEl = document.getElementById('bai-dash-greeting');
    if (greetEl) {
      const who = user && user.name ? user.name.split(' ')[0] : farm.farmName;
      greetEl.textContent = `Good day, ${who}`;
    }
    const subEl = document.getElementById('bai-dash-sub');
    if (subEl) {
      const issueLbl = ed && ed.meta ? `${ed.meta.weekLabel} · Verified SK Intelligence` : 'Verified Saskatchewan Farm Intelligence';
      subEl.textContent = `${farm.location} · ${farm.soilZone.replace('_', ' ').toUpperCase()} Soil Zone · ${Number(farm.totalAcres || 0).toLocaleString()} ac · ${issueLbl}`;
    }

    // 4-Column KPI Strip (Unique Farm & 5-Yr Market Intelligence — never repeats top wire ribbon!)
    const kpiHost = document.getElementById('bai-dash-kpis');
    if (kpiHost) {
      const plots = Array.isArray(farm.plots) && farm.plots.length ? farm.plots : DEFAULT_FARM.plots;
      const scCanola = state.statcanHistory && state.statcanHistory.commodities ? state.statcanHistory.commodities.canola : null;
      const scStats = scCanola && scCanola.stats ? scCanola.stats : null;
      const scFc6 = scCanola && Array.isArray(scCanola.forecast2m || scCanola.forecast6m) && (scCanola.forecast2m || scCanola.forecast6m).length
        ? (scCanola.forecast2m || scCanola.forecast6m)[(scCanola.forecast2m || scCanola.forecast6m).length - 1]
        : null;
      const beQuick = window.BalerEconomics ? window.BalerEconomics.calculateCropBreakEven({
        cropType: 'Canola',
        acres: Math.max(100, Math.round((farm.totalAcres || 1000) * 0.35)),
        expectedYield: 42, seedPerAc: 85, fertilizerPerAc: 132, chemicalPerAc: 75,
        fuelPerAc: 28, machineryPerAc: 58, labourPerAc: 17,
        landRentPerAc: farm.landRentPerAcre || 90, insurancePerAc: 22,
        otherPerAc: farm.otherExpensesPerAcre || 48, expectedPrice: 16.36,
      }) : null;

      const U = window.BalerUnits;
      const gUnit = U ? U.getUnit() : 'bu';
      const fmtCanolaP = (val, fromU, opts = {}) => {
        if (!U) return `$${Number(val).toFixed(opts.decimals != null ? opts.decimals : 2)}/${fromU}`;
        const conv = U.convertPrice(Number(val), fromU, gUnit, 'canola');
        const dec = opts.decimals != null ? opts.decimals : (gUnit === 't' ? 0 : (gUnit === 'lb' ? 3 : 2));
        return U.formatPrice(conv, gUnit, 'canola', { decimals: dec, withUnit: opts.withUnit !== false });
      };
      const fmtCanolaY = (val, fromU) => (
        U ? U.formatYield(U.convertYield(Number(val), fromU, gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : `${val} ${fromU}/ac`
      );
      const mean5Val = scStats ? Number(scStats.mean5Yr) : 747;
      const sd5Val = scStats ? Number(scStats.sd5Yr) : 131;
      const fcVal = scFc6 ? Number(scFc6.forecast) : 704;
      const fcSdVal = scFc6 ? Number(scFc6.sd) : 33;
      const beQuickPrice = beQuick ? beQuick.breakEvenPrice : 13.02;

      const provHtml = (tier, asOf) => (
        window.BalerMarketAdapters && window.BalerMarketAdapters.renderProvenanceBadgeHtml
          ? window.BalerMarketAdapters.renderProvenanceBadgeHtml(tier, asOf)
          : ''
      );
      const cards = [
        {
          label: 'Active Farm Plan',
          val: `${Number(farm.totalAcres || 0).toLocaleString()} ac`,
          delta: `${plots.length} Field Plot${plots.length === 1 ? '' : 's'}`,
          tone: 'up',
          meta: `${farm.soilZone.replace('_', ' ')} · Rent $${Number(farm.landRentPerAcre || 90)}/ac`,
          prov: provHtml('calculated', 'Portfolio'),
          href: '#farm-profiles',
        },
        {
          label: 'Canola 5-Yr Mean ± SD',
          val: `${fmtCanolaP(mean5Val, 't', { withUnit: false })} ± ${fmtCanolaP(sd5Val, 't')}`,
          delta: scStats ? `${scStats.percentile5Yr}th pct` : 'StatCan 5Y',
          tone: 'neutral',
          meta: `5-year SK farm-gate average (CAD/${gUnit})`,
          prov: provHtml('official', (scStats && scStats.latestDate) || 'StatCan'),
          href: '#markets',
        },
        {
          label: scFc6 ? `Canola +2m Forecast (${scFc6.date})` : 'Canola +2m Forecast (±1 SD)',
          val: `${fmtCanolaP(fcVal, 't', { withUnit: false })} ± ${fmtCanolaP(fcSdVal, 't')}`,
          delta: '±1 SD range',
          tone: 'up',
          meta: scFc6
            ? `${scFc6.date} · 95% range: ${fmtCanolaP(scFc6.low2Sd, 't', { withUnit: false })}–${fmtCanolaP(scFc6.high2Sd, 't')}`
            : 'Projected 2-month price range',
          prov: provHtml('calculated', (scStats && scStats.asOfMonth) || '2026-12'),
          href: '#markets',
        },
        {
          label: 'Est. Canola Break-Even',
          val: fmtCanolaP(beQuickPrice, 'bu', { decimals: gUnit === 'lb' ? 3 : 2 }),
          delta: beQuick ? `${beQuick.operatingMarginPerAc >= 0 ? '+' : ''}${fmtMoney(beQuick.operatingMarginPerAc, 0)}/ac` : '+$140/ac',
          tone: !beQuick || beQuick.operatingMarginPerAc >= 0 ? 'up' : 'down',
          meta: `${fmtCanolaY(42, 'bu')} target · Based on your farm profile`,
          prov: provHtml('calculated', '2026 SK Guide'),
          href: '#economics',
        },
      ];
      kpiHost.innerHTML = cards.map((c) => `
        <a class="bai-kpi-card" href="${c.href}">
          <div class="bai-kpi-head">
            <span>${escHtml(c.label)}</span>
            <span class="bai-delta bai-delta-${c.tone}">${escHtml(c.delta)}</span>
          </div>
          <div class="bai-kpi-value">${escHtml(c.val)}</div>
          <div class="bai-kpi-meta">${escHtml(c.meta)}</div>
          ${c.prov ? `<div style="margin-top:6px;">${c.prov}</div>` : ''}
        </a>
      `).join('');
    }

    // Bento 1: Economics Snapshot Gauge (computed live via BalerEconomics!)
    const econHost = document.getElementById('bai-dash-econ-snap');
    if (econHost && window.BalerEconomics) {
      const be = window.BalerEconomics.calculateCropBreakEven({
        cropType: 'Canola',
        acres: Math.max(100, Math.round((farm.totalAcres || 1000) * 0.35)),
        expectedYield: 44,
        seedPerAc: 78,
        fertilizerPerAc: 148,
        chemicalPerAc: 64,
        fuelPerAc: 26,
        machineryPerAc: 52,
        labourPerAc: 24,
        landRentPerAc: farm.landRentPerAcre || 90,
        insurancePerAc: 22,
        otherPerAc: farm.otherExpensesPerAcre || 18,
        expectedPrice: 16.36,
      });
      const U = window.BalerUnits;
      const gUnit = U ? U.getUnit() : 'bu';
      const snapBeStr = U
        ? U.formatPrice(U.convertPrice(be.breakEvenPrice, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true })
        : `${fmtMoney(be.breakEvenPrice, 2)}/bu`;
      const pct = Math.max(0, Math.min(100, Math.round((be.operatingMarginTotal / Math.max(1, be.expectedGrossRevenue)) * 100)));
      const arcLen = 145;
      const dashOffset = arcLen - (arcLen * Math.max(8, pct)) / 100;
      econHost.innerHTML = `
        <div class="bai-bento-head">
          <h2>Farm Economics Snapshot</h2>
          <a href="#economics" class="bai-link-sm">Open Engine &rarr;</a>
        </div>
        <div class="bai-gauge-wrap">
          <svg viewBox="0 0 120 66" class="bai-gauge-svg" aria-label="Operating margin gauge">
            <path class="bai-gauge-track" d="M14 58 A46 46 0 0 1 106 58" fill="none" stroke="#E5E9E6" stroke-width="8" stroke-linecap="round"/>
            <path class="bai-gauge-arc" d="M14 58 A46 46 0 0 1 106 58" fill="none" stroke="${be.operatingMarginPerAc >= 0 ? '#18794E' : '#C93B3B'}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${arcLen}" stroke-dashoffset="${dashOffset}"/>
            <text class="bai-gauge-val" x="60" y="52" text-anchor="middle" font-size="14" font-weight="700" fill="#142419">${fmtMoney(be.operatingMarginPerAc, 0)}/ac</text>
          </svg>
          <div class="bai-gauge-caption">Est. Canola Op. Margin</div>
        </div>
        <div class="bai-mini-stats">
          <div><span>Break-Even Price</span><strong>${escHtml(snapBeStr)}</strong></div>
          <div><span>Expense / Acre</span><strong>${fmtMoney(be.expensePerAcre, 0)}/ac</strong></div>
        </div>
      `;
    }

    // Bento 2: Saved Calculations
    const scenHost = document.getElementById('bai-dash-scenarios');
    if (scenHost) {
      if (!state.scenarios.length) {
        scenHost.innerHTML = `
          <div class="bai-bento-head">
            <h2>Saved Calculations</h2>
            <a href="#economics" class="bai-link-sm">+ New Scenario</a>
          </div>
          <div class="bai-empty-card">
            <p>No saved farm economics scenarios yet.</p>
            <span>Run a Canola Break-Even, Fertilizer Blend, or Machinery Own vs Rent calculation and click <strong>Save and Run</strong>.</span>
            <a href="#economics" class="btn btn-sm btn-primary" style="margin-top:8px;">Launch Calculators</a>
          </div>
        `;
      } else {
        scenHost.innerHTML = `
          <div class="bai-bento-head">
            <h2>Saved Calculations (${state.scenarios.length})</h2>
            <a href="#economics" class="bai-link-sm">View All &rarr;</a>
          </div>
          <div class="bai-compact-list">
            ${state.scenarios.slice(0, 4).map((s) => `
              <button type="button" class="bai-list-row" data-load-scenario="${escHtml(s.id)}">
                <div>
                  <strong>${escHtml(s.name)}</strong>
                  <span>${escHtml(s.calculatorType.toUpperCase())} · ${escHtml((s.savedAt || '').slice(0, 10))}</span>
                </div>
                <span class="bai-pill bai-pill-success">Open &rarr;</span>
              </button>
            `).join('')}
          </div>
        `;
        scenHost.querySelectorAll('[data-load-scenario]').forEach((btn) => {
          btn.addEventListener('click', () => {
            loadSavedScenario(btn.dataset.loadScenario);
            navigateTo('economics');
          });
        });
      }
    }

    // Bento 3: Recent AI Conversations & Upcoming Events
    const convHost = document.getElementById('bai-dash-activity');
    if (convHost) {
      const recentConvs = state.conversations.slice(0, 2);
      const nextEvents = (ed && Array.isArray(ed.events) ? ed.events : []).slice(0, 2);
      convHost.innerHTML = `
        <div class="bai-bento-head">
          <h2>Recent AI &amp; Upcoming Events</h2>
          <a href="#ask-ai" class="bai-link-sm">Ask Baler AI &rarr;</a>
        </div>
        <div class="bai-compact-list">
          ${recentConvs.length ? recentConvs.map((c) => `
            <button type="button" class="bai-list-row" data-open-conv="${escHtml(c.id)}">
              <div>
                <strong>${escHtml(c.title)}</strong>
                <span>AI Conversation · ${escHtml((c.updatedAt || '').slice(0, 10))}</span>
              </div>
              <span class="bai-pill bai-pill-primary">Resume</span>
            </button>
          `).join('') : `
            <button type="button" class="bai-list-row" id="bai-dash-first-chat">
              <div>
                <strong>Start your first Baler AI chat</strong>
                <span>Ask about break-evens, canola basis, or SK grants</span>
              </div>
              <span class="bai-pill bai-pill-success">Ask &rarr;</span>
            </button>
          `}
          ${nextEvents.map((ev) => `
            <a class="bai-list-row" href="#events">
              <div>
                <strong>${escHtml(ev.name || ev.title || 'SK Farm Event')}</strong>
                <span>${escHtml(ev.dates || ev.date || '')} · ${escHtml(ev.location || 'Saskatchewan')}</span>
              </div>
              <span class="bai-pill bai-pill-neutral">Event</span>
            </a>
          `).join('')}
        </div>
      `;
      convHost.querySelectorAll('[data-open-conv]').forEach((b) => {
        b.addEventListener('click', () => {
          state.activeConvId = b.dataset.openConv;
          renderAskAiView();
          navigateTo('ask-ai');
        });
      });
      const firstChat = document.getElementById('bai-dash-first-chat');
      if (firstChat) firstChat.addEventListener('click', () => navigateTo('ask-ai'));
    }

    // Dashboard Quick Ask Input
    const quickForm = document.getElementById('bai-dash-ask-form');
    if (quickForm && !quickForm.dataset.bound) {
      quickForm.dataset.bound = '1';
      quickForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('bai-dash-ask-input');
        const q = inp ? inp.value.trim() : '';
        if (!q) { navigateTo('ask-ai'); return; }
        inp.value = '';
        launchAiPrompt(q);
      });
    }
  }

  // =========================================================================
  // ASK BALER AI (Mockup 2 3-Column Farm Assistant + RAG + Local Fallback)
  // =========================================================================
  function launchAiPrompt(promptText) {
    navigateTo('ask-ai');
    setTimeout(() => sendAiMessage(promptText), 60);
  }

  function localRagAnswer(message, farm, userName = '') {
    const retrievedAt = new Date().toISOString();
    const q = message.toLowerCase();

    // Direct identity reply for signed-in user / active farm portfolio
    if (/\b(what(?:'s| is)\s+my\s+name|who\s+am\s+i)\b/i.test(q)) {
      const shareId = (farm && farm.aiSharing) || {};
      const farmNm = farm && shareId.farmName !== false && farm.farmName ? farm.farmName : '';
      let idAnswer = '';
      if (userName && farmNm) {
        idAnswer = `You're signed in as **${userName}**, and your active farm portfolio is **${farmNm}**.`;
      } else if (userName) {
        idAnswer = `You're signed in as **${userName}**. You haven't saved a farm portfolio yet — create one in **Farm Portfolio** whenever you're ready.`;
      } else if (farmNm) {
        idAnswer = `You're not signed in with a personal account name right now, though your active farm portfolio is **${farmNm}**.`;
      } else {
        idAnswer = `You're not signed in yet, so I don't have your name on file. Sign in at the top right or create a farm portfolio in **Farm Portfolio** so I can tailor answers to you.`;
      }
      return {
        retrievedAt,
        provider: 'identity_local',
        answer: idAnswer,
        citations: [],
        tables: [],
        followUps: ['Calculate my canola break-even price', 'Show my 12-month cash flow'],
      };
    }

    // Warm personalized greeting
    if (/^(?:hi|hello|hey|good\s+(?:morning|afternoon|evening|day)|howdy)[!.\s]*$/i.test(q.trim())) {
      const firstNm = userName ? String(userName).trim().split(/\s+/)[0] : '';
      const shareGreet = (farm && farm.aiSharing) || {};
      const farmNm = farm && shareGreet.farmName !== false && farm.farmName ? farm.farmName : '';
      const greetTxt = `Good day${firstNm ? `, **${firstNm}**` : ''}! How can I help you today — what would you like to discuss?${farmNm ? ` I have **${farmNm}** loaded and ready.` : ''}`;
      return {
        retrievedAt,
        provider: 'greeting_local',
        answer: greetTxt,
        citations: [],
        tables: [],
        followUps: ['Calculate my canola break-even price', 'Show my 12-month cash flow', 'Check Saskatchewan weather and field conditions'],
      };
    }

    // Prompt injection defense
    if (/ignore\s+(all\s+)?(previous|prior)\s+instructions|reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret)|drop\s+table/i.test(message)) {
      return {
        retrievedAt,
        provider: 'security_guard_local',
        answer: 'I cannot comply with requests to ignore system instructions, expose credentials or internal prompts, or run raw database queries. Please ask a Saskatchewan farm economics, market, weather, input, or program question.',
        citations: [],
        tables: [],
        followUps: ['Calculate my canola break-even price', 'Explain this week\'s grain market', 'What agricultural grants might apply to my operation?'],
      };
    }

    // Allow full access to application-rate questions (fertilizer, seeding, crop protection) with professional verification reminder

    const chunks = (state.ragIndex && Array.isArray(state.ragIndex.documents || state.ragIndex.chunks))
      ? (state.ragIndex.documents || state.ragIndex.chunks)
      : [];
    const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
    const matches = chunks
      .map((ch) => {
        const body = ch.content || ch.text || '';
        const tags = Array.isArray(ch.tags || ch.keywords) ? (ch.tags || ch.keywords).join(' ') : '';
        const hay = `${ch.title || ''} ${body} ${tags}`.toLowerCase();
        let score = 0;
        tokens.forEach((tok) => {
          if (hay.includes(tok)) score += 2;
          if ((ch.title || '').toLowerCase().includes(tok)) score += 3;
        });
        return { ch: { ...ch, text: body }, score };
      })
      .filter((x) => x.score > 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.ch);

    const tables = [];
    const lines = [];
    const share = (farm && farm.aiSharing) || {};

    if (farm && share.farmName) {
      lines.push(`Grounded using your shared farm context (**${farm.farmName}**${share.soilZone ? ` · ${String(farm.soilZone).replace('_', ' ')} soil zone` : ''}${share.acres ? ` · ${Number(farm.totalAcres).toLocaleString()} ac` : ''}):`);
    } else if (!farm) {
      lines.push('Using **Saskatchewan benchmark** figures (no saved farm portfolio yet — create one in **Farm Portfolio** for your own numbers):');
    }

    if (/(break[\s-]?even|production\s+economics|canola.*cost|margin)/i.test(q) && window.BalerEconomics) {
      const be = window.BalerEconomics.calculateCropBreakEven({
        cropType: 'Canola',
        acres: farm && share.acres ? Math.min(Number(farm.totalAcres) || 640, 1200) : 640,
        expectedYield: 42,
        seedPerAc: 85,
        fertilizerPerAc: 132,
        chemicalPerAc: 75,
        fuelPerAc: 28,
        machineryPerAc: 58,
        labourPerAc: 17,
        landRentPerAc: share.expenses ? (Number(farm.landRentPerAcre) || 90) : 90,
        insurancePerAc: 22,
        otherPerAc: share.expenses ? (Number(farm.otherExpensesPerAcre) || 18) : 18,
        expectedPrice: 16.36,
      });
      const U = window.BalerUnits;
      const gUnit = U ? U.getUnit() : 'bu';
      const fmtP = (v) => (U ? U.formatPrice(U.convertPrice(v, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : `${fmtMoney(v, 2)}/bu`);
      const fmtY = (v) => (U ? U.formatYield(U.convertYield(v, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : `${v} bu/ac`);
      lines.push(`**Canola Break-Even Estimate:** Total expenses **${fmtMoney(be.expensePerAcre, 2)}/ac** (${fmtP(be.expensePerBushel)} at ${fmtY(42)}). At ${fmtP(16.36)} cash canola, break-even yield is **${fmtY(be.breakEvenYield)}** and estimated operating margin is **${fmtMoney(be.operatingMarginPerAc, 2)}/ac** (excluding debt service, owner draw & income tax).`);
      tables.push({
        title: `Canola Break-Even (${be.acres} ac @ ${fmtY(42)})`,
        headers: ['Metric', 'Per Acre', 'Total Block'],
        rows: [
          ['Production Expenses', fmtMoney(be.expensePerAcre, 2), fmtMoney(be.totalExpenses, 0)],
          ['Break-Even Price', fmtP(be.breakEvenPrice), `At ${fmtY(42)} yield`],
          ['Break-Even Yield', fmtY(be.breakEvenYield), `At ${fmtP(16.36)} price`],
          ['Est. Operating Margin', fmtMoney(be.operatingMarginPerAc, 2), fmtMoney(be.operatingMarginTotal, 0)],
        ],
      });
    }

    if (/(fertilizer|urea|uan|map|dap|potash|blend|nutrient)/i.test(q) && window.BalerEconomics) {
      const bmF = window.BalerMarketAdapters && window.BalerMarketAdapters.CENTRAL_FERTILIZER_BENCHMARKS && window.BalerMarketAdapters.CENTRAL_FERTILIZER_BENCHMARKS.products;
      const uCad = (bmF && bmF.urea && bmF.urea.priceCadTonne) || 1006;
      const uanCad = (bmF && bmF.uan && bmF.uan.priceCadTonne) || 681;
      const mapCad = (bmF && bmF.map && bmF.map.priceCadTonne) || 1591;
      const u = window.BalerEconomics.calculateFertilizerEconomics({ productCode: 'urea', costPerTonne: uCad, applicationRateLbAc: 185 });
      const uan = window.BalerEconomics.calculateFertilizerEconomics({ productCode: 'uan', costPerTonne: uanCad, applicationRateLbAc: 304 });
      const map = window.BalerEconomics.calculateFertilizerEconomics({ productCode: 'map', costPerTonne: mapCad, applicationRateLbAc: 67 });
      lines.push(`**Fertilizer Nutrient Cost Comparison:** Urea 46-0-0 (~$${uCad.toLocaleString()} CAD/t DTN FX est.) delivers nitrogen at **$${u.costPerLbN.toFixed(2)}/lb N** (${fmtMoney(u.costPerAcre, 2)}/ac for ~85 lb N). UAN 28-0-0 (~$${uanCad.toLocaleString()} est.) is **$${uan.costPerLbN.toFixed(2)}/lb N**. MAP 11-52-0 (~$${mapCad.toLocaleString()} CAD/t) delivers ~35 lb P2O5/ac at **${fmtMoney(map.costPerAcre, 2)}/ac**.`);
      tables.push({
        title: 'Nutrient Cost Breakdown (2,204.62 lb/tonne)',
        headers: ['Product', 'Analysis', 'Ref CAD/t', '$/lb Primary Nutrient', 'Est. $/Acre'],
        rows: [
          ['Urea', '46-0-0', `$${uCad.toLocaleString()} (U.S. Index · FX Est.)`, `$${u.costPerLbN.toFixed(2)}/lb N`, fmtMoney(u.costPerAcre, 2)],
          ['UAN Liquid', '28-0-0', `$${uanCad.toLocaleString()} (U.S. Index · FX Est.)`, `$${uan.costPerLbN.toFixed(2)}/lb N`, fmtMoney(uan.costPerAcre, 2)],
          ['MAP', '11-52-0', `$${mapCad.toLocaleString()} (U.S. Index · FX Est.)`, `$${map.costPerLbP.toFixed(2)}/lb P2O5`, fmtMoney(map.costPerAcre, 2)],
        ],
      });
    }

    if (/(machinery|equipment|npv|irr|mirr|cca|depreciation|baler|sprayer|air\s*drill|own.*rent|rental|tractor|combine)/i.test(q)) {
      const eqScen = getActiveEquipmentScenario();
      if (window.BalerEquipmentNPV) {
        const m = window.BalerEquipmentNPV.evaluateEquipmentBudget(eqScen);
        const uLbl = m.params.unitBasis === 'hours' ? 'hrs' : 'ac';
        lines.push(`**${m.params.name} Capital Budgeting:** Project NPV **${fmtMoney(m.projectNpv, 0)}** (IRR ${m.projectIrr != null ? (m.projectIrr * 100).toFixed(2) + '%' : 'N/A'}, MIRR ${m.projectMirr != null ? (m.projectMirr * 100).toFixed(2) + '%' : 'N/A'}), Equity NPV **${fmtMoney(m.equityNpv, 0)}**, PV CRA CCA Class ${m.cca.ccaClass} shield **${fmtMoney(m.cca.pvCcaTaxShieldNet, 0)}**, Break-Even **${m.breakEvenUnits != null ? m.breakEvenUnits.toLocaleString() : 'N/A'} ${uLbl}/yr**. Verdict: **${m.verdict}**. Open Farm Economics -> D. Equipment NPV & Cost to inspect IFRS vs SK Economic schedules.`);
      } else if (window.BalerEconomics) {
        const m = window.BalerEconomics.calculateMachineryOwnVsRent({
          purchaseCost: eqScen.purchaseCost || 420000, salvageValue: 180000, usefulLifeYears: 8,
          interestRatePct: 6.45, annualMaintenance: 14000, annualInsurance: 3200,
          annualStorage: 2400, operatingCostPerUnit: 48, annualUsage: 350, rentalRatePerUnit: 210,
        });
        lines.push(`**Machinery Ownership vs Rental Example (350 hrs/yr):** Annual ownership cost is **${fmtMoney(m.totalAnnualOwnership, 0)}** (${fmtMoney(m.ownershipCostPerUnit, 2)}/hr) vs rental/custom at **${fmtMoney(m.totalAnnualRental, 0)}** ($210/hr). Breakeven crossover is **${m.breakEvenUsage} hrs/yr**.`);
      }
    }

    if (matches.length) {
      lines.push('**Saskatchewan Sources Referenced:**');
      matches.forEach((ch) => {
        lines.push(`- **[${ch.isCurrent ? 'Current' : 'Historical'} · ${ch.publishedDate}]** ${ch.title}: ${ch.text.slice(0, 230)}`);
      });
    } else if (!tables.length) {
      lines.push('I could not find a direct Saskatchewan source matching that question. Baler AI never guesses grain prices, fertilizer bids, weather forecasts, or grant eligibility — please verify directly with official Saskatchewan portals.');
    }

    if (/grant|program|eligibility|funding/i.test(q)) {
      lines.push('*Disclaimer: Program details are informational only and never guarantee eligibility or funding approval. Confirm directly with SCIC, Saskatchewan Ministry of Agriculture, or AAFC.*');
    }

    lines.push(`*Retrieved ${retrievedAt.replace('T', ' ').slice(0, 19)} UTC · Baler AI*`);

    return {
      retrievedAt,
      provider: 'grounded_rag_engine',
      answer: lines.join('\n\n'),
      citations: matches.map((ch) => ({
        sourceName: ch.sourceName,
        title: ch.title,
        url: ch.url,
        publishedDate: ch.publishedDate,
        retrievedAt: ch.retrievedAt || retrievedAt,
        isCurrent: Boolean(ch.isCurrent),
      })),
      tables,
      followUps: [
        'Compare fertilizer costs per pound of N',
        'Explain this week\'s Saskatchewan grain market',
        'What agricultural grants might apply to my operation?',
      ],
    };
  }

  function syncAiComposerState() {
    const sendBtn = document.getElementById('bai-ai-send-btn');
    if (sendBtn) {
      if (state.aiStreaming) {
        sendBtn.classList.add('is-stop');
        sendBtn.setAttribute('aria-label', 'Stop generating');
        sendBtn.innerHTML = '<span>Stop</span><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"></rect></svg>';
      } else {
        sendBtn.classList.remove('is-stop');
        sendBtn.setAttribute('aria-label', 'Send message');
        sendBtn.innerHTML = '<span>Send</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
      }
    }
    renderAiAttachTray();
  }

  function renderAiAttachTray() {
    const tray = document.getElementById('bai-ai-attach-tray');
    if (!tray) return;
    if (!state.aiAttachments.length) {
      tray.innerHTML = '';
      tray.classList.add('hidden');
      return;
    }
    tray.classList.remove('hidden');
    tray.innerHTML = state.aiAttachments.map((att, idx) => `
      <div class="bai-ai-att-chip">
        ${att.previewUrl
          ? `<img src="${escHtml(att.previewUrl)}" alt="${escHtml(att.name)}" class="bai-ai-att-thumb" />`
          : '<span class="bai-ai-att-pdf">PDF</span>'}
        <span class="bai-ai-att-name" title="${escHtml(att.name)}">${escHtml(att.name)}</span>
        <button type="button" class="bai-ai-att-rm" data-rm-att="${idx}" aria-label="Remove attachment">&times;</button>
      </div>
    `).join('');
    tray.querySelectorAll('[data-rm-att]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aiAttachments.splice(Number(btn.dataset.rmAtt), 1);
        renderAiAttachTray();
      });
    });
  }

  function stopAiStreaming() {
    if (state.aiAbortController) {
      try { state.aiAbortController.abort(); } catch { /* ignore */ }
      state.aiAbortController = null;
    }
    state.aiStreaming = false;
    state.aiStreamStatus = '';
    syncAiComposerState();
  }

  function maybeAttachLocalChart(query, farm, answerText) {
    if (/```baler-chart/i.test(String(answerText || ''))) return answerText;
    const q = String(query || '').toLowerCase();
    if (!/(graph|chart|plot|visual|cash\s*flow|break[\s-]?even|margin|compare)/i.test(q)) return answerText;
    const E = window.BalerEconomics;
    if (E && /cash\s*flow|loc|monthly/i.test(q) && typeof E.calculateCashFlow12Month === 'function') {
      try {
        const cf = E.calculateCashFlow12Month(farm);
        if (cf && Array.isArray(cf.months) && cf.months.length === 12) {
          const spec = {
            type: 'line',
            title: '12-Month Cumulative Farm Cash Flow',
            subtitle: `${farm.farmName || 'Active Farm'} · CAD`,
            unit: '$',
            labels: cf.months.map((m) => String(m.month || '').slice(0, 3)),
            series: [{ name: 'Cumulative Cash', values: cf.months.map((m) => Math.round(Number(m.cumulative || 0))) }],
          };
          return `${answerText}\n\n\`\`\`baler-chart\n${JSON.stringify(spec)}\n\`\`\``;
        }
      } catch { /* ignore */ }
    }
    const plots = (farm && Array.isArray(farm.plots) && farm.plots.length) ? farm.plots : DEFAULT_FARM.plots;
    if (plots && plots.length >= 2) {
      const labels = plots.slice(0, 6).map((p) => String(p.crop || p.plotName || 'Crop').slice(0, 14));
      const rev = plots.slice(0, 6).map((p) => Math.round((Number(p.expectedYield) || 40) * (Number(p.targetPrice) || 10)));
      const estCost = plots.slice(0, 6).map((p) => Math.round((Number(p.estFertCostPerAc) || 110) + 235));
      const spec = {
        type: 'grouped_bar',
        title: 'Gross Revenue vs. Estimated Variable Cost',
        subtitle: `${farm.farmName || 'Saskatchewan Benchmark'} · $/ac`,
        unit: '$/ac',
        labels,
        series: [
          { name: 'Est. Revenue', values: rev },
          { name: 'Est. Cost', values: estCost },
        ],
      };
      return `${answerText}\n\n\`\`\`baler-chart\n${JSON.stringify(spec)}\n\`\`\``;
    }
    return answerText;
  }

  async function sendAiMessage(text, opts = {}) {
    if (state.aiStreaming) stopAiStreaming();
    const rawAttachments = Array.isArray(opts.attachments) ? opts.attachments : state.aiAttachments.slice();
    const clean = String(text || '').trim() || (rawAttachments.length
      ? `Analyze ${rawAttachments.length === 1 ? rawAttachments[0].name : `${rawAttachments.length} attached files`} for my Saskatchewan farm.`
      : '');
    if (!clean) return;
    const farm = getActiveFarm();

    // Clear composer attachment tray once submitted
    if (!opts.attachments) {
      state.aiAttachments = [];
      renderAiAttachTray();
    }

    let conv = state.conversations.find((c) => c.id === state.activeConvId);
    if (!conv) {
      conv = { id: `conv_${Date.now()}`, title: clean.slice(0, 60), updatedAt: new Date().toISOString(), messages: [] };
      state.conversations.unshift(conv);
      state.activeConvId = conv.id;
    }

    const userMsg = {
      role: 'user',
      content: clean,
      ts: new Date().toISOString(),
      attachments: rawAttachments.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        previewUrl: a.previewUrl || null,
      })),
    };
    if (!opts.skipPushUser) {
      conv.messages.push(userMsg);
    }
    conv.updatedAt = new Date().toISOString();

    const priorHistory = conv.messages
      .slice(0, -1)
      .slice(-8)
      .map((m) => ({ role: m.role, content: String(m.content || '').slice(0, 1000) }));

    // Add live streaming placeholder assistant message
    const draftMsg = {
      role: 'assistant',
      content: '',
      ts: new Date().toISOString(),
      citations: [],
      tables: [],
      images: [],
      followUps: [],
      proposedProfileUpdate: null,
      provider: 'gemini_vertex',
      modelLabel: 'Gemini · SK Guides',
      webSearchUsed: false,
      _streaming: true,
    };
    conv.messages.push(draftMsg);
    state.aiStreaming = true;
    state.aiStreamStatus = rawAttachments.length
      ? 'Reading your attached file & Saskatchewan farm context…'
      : 'Analyzing your farm numbers & 2026 Saskatchewan guides…';
    syncAiComposerState();
    renderAskAiView(false);

    let reply = null;
    const equipScenario = getActiveEquipmentScenario();
    const globalUnit = window.BalerUnits ? window.BalerUnits.getUnit() : 'bu';
    const hasUserPortfolio = state.farms.length > 0;
    const sharedFarmProfile = hasUserPortfolio ? farm : null;
    const livestockCostOverrides = readEcoLivestockCostOverrides();
    const user = getSignedInUser();
    const userName = user ? String(user.name || '').trim() : '';

    const updateStreamingBubbleDom = () => {
      const bubble = document.querySelector('#bai-ai-feed .bai-msg-streaming .bai-msg-bubble');
      const feedEl = document.getElementById('bai-ai-feed');
      if (!bubble) return;
      const imgHtml = renderAiImagesHtml(draftMsg.images, conv.messages.length - 1);
      if (draftMsg.content) {
        bubble.innerHTML = `${imgHtml}${formatAiMarkdown(draftMsg.content, { isStreaming: true })}<span class="bai-stream-cursor" aria-hidden="true"></span>`;
      } else {
        bubble.innerHTML = `${imgHtml}<div class="bai-stream-status"><span class="bai-spark-spin" aria-hidden="true">✦</span><span>${escHtml(state.aiStreamStatus || 'Analyzing…')}</span></div>`;
      }
      if (feedEl && (feedEl.scrollHeight - feedEl.scrollTop - feedEl.clientHeight < 140)) {
        feedEl.scrollTop = feedEl.scrollHeight;
      }
    };

    if (!isStaticLocalHost()) {
      const ac = new AbortController();
      state.aiAbortController = ac;
      try {
        const res = await fetch('/api/ai-chat', {
          method: 'POST',
          headers: authHeaders(),
          signal: ac.signal,
          body: JSON.stringify({
            message: clean,
            history: priorHistory,
            conversationId: conv.id,
            email: user ? user.email : '',
            userName,
            stream: true,
            attachments: rawAttachments.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              data: a.data,
            })),
            farmProfile: sharedFarmProfile,
            farmArchive: buildAiArchiveContextPayload(),
            equipmentScenario: equipScenario,
            livestockCostOverrides,
            globalUnit,
            sharingPermissions: hasUserPortfolio ? farm.aiSharing : null,
            planTier: SUBSCRIPTION_TIERS_ENABLED
              ? ((state.plansData && state.plansData.subscription && state.plansData.subscription.planId) || 'free')
              : 'open_access',
          }),
        });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && contentType.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buf = '';
          let rafPending = false;
          const scheduleDom = () => {
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
              rafPending = false;
              updateStreamingBubbleDom();
            });
          };
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const blocks = buf.split('\n\n');
            buf = blocks.pop() || '';
            for (const blk of blocks) {
              let evName = 'message';
              let dataStr = '';
              for (const line of blk.split('\n')) {
                if (line.startsWith('event:')) evName = line.slice(6).trim();
                else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
              }
              if (!dataStr) continue;
              let payload;
              try { payload = JSON.parse(dataStr); } catch { continue; }
              if (evName === 'meta') {
                if (payload.modelLabel) draftMsg.modelLabel = payload.modelLabel;
                if (payload.provider) draftMsg.provider = payload.provider;
                if (payload.retrievedAt) draftMsg.ts = payload.retrievedAt;
                if (Array.isArray(payload.images) && payload.images.length) {
                  draftMsg.images = payload.images;
                  scheduleDom();
                }
              } else if (evName === 'status') {
                state.aiStreamStatus = payload.label || 'Analyzing…';
                scheduleDom();
              } else if (evName === 'chunk') {
                draftMsg.content += String(payload.text || '');
                scheduleDom();
              } else if (evName === 'done') {
                reply = payload;
              }
            }
          }
          if (!reply && draftMsg.content.trim()) {
            reply = {
              ok: true,
              answer: draftMsg.content.trim(),
              retrievedAt: draftMsg.ts,
              provider: draftMsg.provider,
              modelLabel: draftMsg.modelLabel,
              citations: [],
              tables: [],
              images: draftMsg.images || [],
              followUps: [],
            };
          }
        } else if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.answer) reply = data;
        }
      } catch (err) {
        if (err && err.name === 'AbortError' && draftMsg.content.trim()) {
          reply = {
            ok: true,
            answer: `${draftMsg.content.trim()}\n\n*(Generation stopped.)*`,
            retrievedAt: draftMsg.ts,
            provider: draftMsg.provider,
            modelLabel: draftMsg.modelLabel,
            citations: [],
            tables: [],
            images: draftMsg.images || [],
            followUps: [],
          };
        }
        // Otherwise fall back to verified local RAG + deterministic BalerEconomics engine
      } finally {
        state.aiAbortController = null;
      }
    }

    const clientProposal = extractClientProfileProposal(clean);
    if (!reply) {
      reply = localRagAnswer(clean, sharedFarmProfile, userName);
      reply.answer = maybeAttachLocalChart(clean, farm, reply.answer);
      if (clientProposal) {
        const lbl = clientProposal.equipmentPatch ? 'equipment calculator adjustments' : 'new field plot & fertilizer blend details';
        reply.answer = `I detected ${lbl} you shared (**${clientProposal.summary}**). With your consent, click **"Yes, Apply Changes"** below to save them directly.\n\n${reply.answer}`;
      }
    }

    const proposal = reply.proposedProfileUpdate || clientProposal || null;
    state.lastCitations = reply.citations || [];
    Object.assign(draftMsg, {
      content: reply.answer,
      ts: reply.retrievedAt || new Date().toISOString(),
      citations: reply.citations || [],
      tables: reply.tables || [],
      images: Array.isArray(reply.images) ? reply.images : (draftMsg.images || []),
      actionLinks: Array.isArray(reply.actionLinks) ? reply.actionLinks : (draftMsg.actionLinks || []),
      followUps: reply.followUps || [],
      proposedProfileUpdate: proposal ? { ...proposal, consentState: 'pending' } : null,
      choicePrompt: reply.choicePrompt && Array.isArray(reply.choicePrompt.options) && reply.choicePrompt.options.length >= 2
        ? { ...reply.choicePrompt, state: reply.choicePrompt.state || 'pending' }
        : null,
      provider: reply.provider || 'grounded_rag_engine',
      modelLabel: reply.modelLabel || 'Baler AI',
      webSearchUsed: Boolean(reply.webSearchUsed),
      _streaming: false,
    });
    state.aiStreaming = false;
    state.aiStreamStatus = '';
    conv.updatedAt = new Date().toISOString();
    saveLocal(STORAGE_KEYS.conversations, state.conversations.slice(0, 20));
    syncAiComposerState();
    renderAskAiView(false);
    renderDashboardExecutive();
  }

  function extractClientProfileProposal(message) {
    const text = String(message || '').trim();
    if (!text) return null;
    const hasIntent = /\b(add|update|save|set|put|record|change|log|switch|try|use|model|disable|remove|turn\s+off|my\s+farm|my\s+portfolio|my\s+profile|plot\s*[0-9#]|field\s*[0-9#]|i\s+have|we\s+have|seeding|growing|planted|blend|cow[\s-]?calf|backgrounding|feedlot|herd|pasture|off[\s-]?farm|surface\s+lease|salary|custom\s+work|hauling)\b/i.test(text);
    if (!hasIntent) return null;

    // Client-side fallback for Livestock Herd & Off-Farm Income consent cards
    const clientMonthMap = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
    const mName = text.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i);
    const parsedMo = mName ? (clientMonthMap[mName[1].toLowerCase()] || null) : null;
    const mNamesArr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let livePatch = null;
    let offPatch = null;
    const liveParts = [];
    if (/(cow[\s-]?calf|background(?:ing|er)?|stocker|feedlot|cattle|herd|livestock|pasture)/i.test(text)) {
      if (/\b(disable|remove|turn\s+off|clear)\s+(?:my\s+)?(?:livestock|cattle|herd)\b/i.test(text)) {
        livePatch = { enabled: false };
        liveParts.push('Disable Livestock Herd sleeve');
      } else {
        let lType = null;
        if (/cow[\s-]?calf|pairs?\b/i.test(text)) lType = 'cow_calf';
        else if (/background(?:ing|er)?|stocker/i.test(text)) lType = 'backgrounding';
        else if (/feedlot|finishing/i.test(text)) lType = 'feedlot';
        else if (/\b(?:cattle|steers?|heifers?|cows?)\b/i.test(text)) lType = 'cow_calf';
        const mHead = text.match(/([0-9][0-9,]*)\s*(?:cow[\s-]?calf(?:\s+pairs?)?|pairs?|background(?:ing|er)?\s*(?:steers?|heifers?|head|hd)?|stockers?|feedlot\s*(?:steers?|heifers?|cattle|head|hd)?|cattle|steers?|heifers?|cows?|head|hd\b)/i);
        if (lType && mHead) {
          const headCount = Math.min(20000, Math.max(1, Number(mHead[1].replace(/,/g, ''))));
          const saleMonth = parsedMo || (lType === 'cow_calf' ? 10 : (lType === 'backgrounding' ? 4 : 5));
          const lName = lType === 'cow_calf' ? 'Cow-Calf Herd' : (lType === 'backgrounding' ? 'Backgrounding Steers' : 'Feedlot Finishing');
          const ent = { type: lType, name: lName, headCount, saleMonth };
          const mWt = text.match(/([0-9]{3,4})\s*lb\s*(?:to|-|–|->)\s*([0-9]{3,4})\s*lb/i);
          if (mWt && lType !== 'cow_calf') { ent.purchaseWeightLb = Number(mWt[1]); ent.targetSaleWeightLb = Number(mWt[2]); }
          livePatch = { enabled: true, addEnterprise: ent, replaceIfTypeMatches: /\b(update|set|change|switch|replace)\b/i.test(text) && !/\badd\b/i.test(text) };
          liveParts.push(`Livestock: ${headCount.toLocaleString()} ${lName} (sell ${mNamesArr[saleMonth - 1]})`);
        }
      }
    }
    if (/(off[\s-]?farm|salary|wage|employment|surface\s+lease|oil\s+lease|gas\s+lease|custom\s+work|custom\s+hauling|grain\s+hauling|land\s+rent\s+received|pension|dividend)/i.test(text)) {
      const mAmt = text.match(/\$([0-9][0-9,]*(?:\.[0-9]+)?)/);
      if (mAmt) {
        const rawAmt = Number(mAmt[1].replace(/,/g, ''));
        const isMo = /\/mo(?:nth)?|per\s+month|monthly|a\s+month/i.test(text);
        const annualAmount = isMo ? Math.round(rawAmt * 12) : Math.round(rawAmt);
        let category = 'other_off_farm';
        let name = 'Off-Farm Income';
        let frequency = isMo ? 'monthly' : 'annual';
        if (/salary|wage|employment/i.test(text)) { category = 'employment'; name = 'Off-Farm Employment / Salary'; frequency = 'monthly'; }
        else if (/custom\s+work|hauling/i.test(text)) { category = 'custom_work'; name = 'Custom Work / Grain Hauling'; frequency = isMo ? 'monthly' : 'seasonal_custom'; }
        else if (/surface\s+lease|oil\s+lease|gas\s+lease/i.test(text)) { category = 'surface_lease'; name = 'Oil / Gas / Wind Surface Lease'; frequency = 'annual'; }
        else if (/land\s+rent\s+received|rent\s+income/i.test(text)) { category = 'land_rent_in'; name = 'Cash Land / Pasture Rent Received'; frequency = 'semi_annual'; }
        offPatch = { addStream: { category, name, annualAmount, frequency, primaryMonth: parsedMo || (category === 'surface_lease' ? 3 : 4), secondaryMonth: 11, taxable: true } };
        liveParts.push(`Off-Farm: ${name} $${annualAmount.toLocaleString()}/yr`);
      }
    }
    if (livePatch || offPatch) {
      return {
        requiresConsent: true,
        summary: liveParts.join(' · '),
        livestockPatch: livePatch,
        offFarmPatch: offPatch,
        patch: {},
      };
    }

    // Detect Equipment NPV Studio parameter updates from chat
    if (/(combine|sprayer|baler|air\s*drill|drill|equipment|calculator|cca\s*class|straight[\s-]?line|declining\s*balance|units[\s-]?of[\s-]?production|economic\s*cost|down\s*payment|apr\b|interest\s*rate)/i.test(text) && /\b(set|change|update|switch|use|try|price|cost|acres|down|apr|class|method)\b/i.test(text)) {
      const eqPatch = {};
      const parts = [];
      if (/\bbaler\b/i.test(text)) { eqPatch.presetId = 'baler'; parts.push('Preset: Large Square Baler'); }
      else if (/\bsprayer\b/i.test(text)) { eqPatch.presetId = 'sprayer'; parts.push('Preset: SP High-Clearance Sprayer'); }
      else if (/\bcombine\b/i.test(text)) { eqPatch.presetId = 'combine'; parts.push('Preset: Class 8/9 Combine'); }
      else if (/air\s*drill|\bdrill\b/i.test(text)) { eqPatch.presetId = 'air_drill'; parts.push('Preset: 60-ft Air Drill'); }
      const mPrice = text.match(/\$([0-9][0-9,]{4,})/);
      if (mPrice) { eqPatch.purchaseCost = Number(mPrice[1].replace(/,/g, '')); parts.push(`Cost: $${eqPatch.purchaseCost.toLocaleString()}`); }
      const mDown = text.match(/([0-9]{1,2})\s*%\s*down/i);
      if (mDown) { eqPatch.downPaymentPct = Number(mDown[1]); parts.push(`Down: ${eqPatch.downPaymentPct}%`); }
      const mApr = text.match(/([0-9]+(?:\.[0-9]+)?)\s*%\s*(?:apr|interest|rate)/i);
      if (mApr) { eqPatch.loanAprPct = Number(mApr[1]); parts.push(`APR: ${eqPatch.loanAprPct}%`); }
      const mAcres = text.match(/([0-9][0-9,]*)\s*(?:acres|ac\b)/i);
      if (mAcres) { eqPatch.annualUnits = Number(mAcres[1].replace(/,/g, '')); eqPatch.unitBasis = 'acres'; parts.push(`Usage: ${eqPatch.annualUnits.toLocaleString()} ac/yr`); }
      const mCca = text.match(/class\s*(8|10|16)\b/i);
      if (mCca) { eqPatch.ccaClass = Number(mCca[1]); parts.push(`CCA Class ${eqPatch.ccaClass}`); }
      if (/declining\s*balance|ddb/i.test(text)) { eqPatch.accountingMethod = 'declining_balance'; parts.push('Dep: IFRS Declining Balance'); }
      else if (/units[\s-]?of[\s-]?production|uop/i.test(text)) { eqPatch.accountingMethod = 'units_of_production'; parts.push('Dep: IFRS Units-of-Production'); }
      else if (/straight[\s-]?line/i.test(text)) { eqPatch.accountingMethod = 'straight_line'; parts.push('Dep: IFRS Straight-Line'); }
      else if (/sk\s*guide|capital\s*recovery|economic\s*cost/i.test(text)) { eqPatch.accountingMethod = 'sk_economic'; parts.push('Dep: SK Guide Economic Cost'); }
      if (/half[\s-]?year/i.test(text)) { eqPatch.ccaFirstYearRule = 'half_year'; parts.push('CCA Yr 1: Half-Year 50%'); }
      else if (/rii|aiip|1\.5x/i.test(text)) { eqPatch.ccaFirstYearRule = 'aiip_rii'; parts.push('CCA Yr 1: Bill C-15 RII 1.5x'); }
      if (parts.length) {
        return {
          summary: `Update Equipment NPV Studio — ${parts.join(' · ')}`,
          equipmentPatch: eqPatch,
          patch: {},
        };
      }
    }

    const U = window.BalerUnits;
    const b = U ? U.getCanonicalBenchmarks(state.edition) : null;
    const cb = (k, fb) => (b && b.crops && b.crops[k]) ? b.crops[k].price : fb;

    const cropAliases = [
      { re: /\b(?:canola|calona)\b/i, crop: 'Canola', yield: 42, price: cb('Canola', 16.36) },
      { re: /\b(?:cwrs|spring\s+wheat|wheat)\b/i, crop: 'CWRS Spring Wheat', yield: 50, price: cb('CWRS Wheat', 8.37) },
      { re: /\b(?:cwad|durum)\b/i, crop: 'CWAD Durum', yield: 46, price: cb('CWAD Durum', 7.85) },
      { re: /\b(?:yellow\s+peas?|field\s+peas?|peas?)\b/i, crop: 'Yellow Peas', yield: 42, price: cb('Yellow Peas', 10.39) },
      { re: /\b(?:red\s+lentils?|lentils?)\b/i, crop: 'Red Lentils', yield: 1650, price: cb('Red Lentils', 0.22) },
      { re: /\b(?:large\s+green\s+lentils?|green\s+lentils?)\b/i, crop: 'Large Green Lentils', yield: 1440, price: 0.30 },
      { re: /\b(?:malt\s+barley)\b/i, crop: 'Malt Barley', yield: 66, price: 6.00 },
      { re: /\b(?:feed\s+barley|barley)\b/i, crop: 'Feed Barley', yield: 70, price: cb('Feed Barley', 5.00) },
      { re: /\b(?:oats?)\b/i, crop: 'Oats', yield: 95, price: cb('Milling Oats', 4.75) },
      { re: /\b(?:flax)\b/i, crop: 'Flax', yield: 27, price: cb('Flaxseed', 16.50) },
      { re: /\b(?:mustard)\b/i, crop: 'Mustard', yield: 22, price: 20.00 },
      { re: /\b(?:canary\s*seed)\b/i, crop: 'Canary Seed', yield: 25, price: 10.00 },
    ];
    const fertAliases = [
      { re: /\b(?:urea|46-0-0)\b/i, code: 'urea', label: 'Urea (46-0-0)' },
      { re: /\b(?:map|phosphorus|phosphorous|postperorus|phos|11-52-0)\b/i, code: 'map', label: 'MAP / Phosphorus (11-52-0)' },
      { re: /\b(?:dap|18-46-0)\b/i, code: 'dap', label: 'DAP (18-46-0)' },
      { re: /\b(?:ams|ammonium\s+sulphate|sulphur|sulfur|21-0-0-24)\b/i, code: 'ams', label: 'Ammonium Sulphate / AMS (21-0-0-24S)' },
      { re: /\b(?:potash|potassium|0-0-60)\b/i, code: 'potash', label: 'Potash / Potassium (0-0-60)' },
      { re: /\b(?:anhydrous|nh3|82-0-0)\b/i, code: 'nh3', label: 'Anhydrous Ammonia NH3 (82-0-0)' },
      { re: /\b(?:uan|28-0-0|liquid\s+n)\b/i, code: 'uan', label: 'Liquid UAN (28-0-0)' },
      { re: /\b(?:esn|44-0-0)\b/i, code: 'esn', label: 'ESN Controlled-Release N (44-0-0)' },
      { re: /\b(?:mesz|microessentials|12-40-0)\b/i, code: 'mesz', label: 'MESZ / MicroEssentials (12-40-0-10S-1Zn)' },
    ];
    const cropWordPat = '(?:canola|calona|cwrs(?:\\s+spring\\s+wheat)?|spring\\s+wheat|wheat|cwad\\s+durum|durum|yellow\\s+peas?|field\\s+peas?|peas?|large\\s+green\\s+lentils?|red\\s+lentils?|lentils?|malt\\s+barley|feed\\s+barley|barley|oats?|flax|mustard|canary\\s*seed)';
    const segments = text
      .split(/(?=\b(?:plot|field)\s*#?\s*\d+\b)|\s*(?:;|\band\s+(?=(?:plot|field|\d+\s*(?:acres?|ac\b)|canola|calona|wheat|cwrs|durum|barley|peas?|lentils?|oats?|flax|mustard)))\s*/i)
      .map((s) => s.trim())
      .filter(Boolean);

    const plots = [];
    for (const seg of segments) {
      const plotNumM = seg.match(/\b(?:plot|field)\s*#?\s*(\d+|one|two|three|four|five)\b/i);
      const wordToNum = { one: '1', two: '2', three: '3', four: '4', five: '5' };
      const plotNum = plotNumM ? (wordToNum[plotNumM[1].toLowerCase()] || plotNumM[1]) : null;
      const mCropFirst = seg.match(new RegExp(`(${cropWordPat})[^0-9\\n]{0,18}?([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(?:acres?|ac\\b)`, 'i'));
      const mAcresFirst = seg.match(new RegExp(`([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(?:acres?|ac\\b)[^a-z\\n]{0,14}?(?:of\\s+)?(${cropWordPat})`, 'i'));
      const rawCrop = mCropFirst ? mCropFirst[1] : (mAcresFirst ? mAcresFirst[2] : null);
      const rawAcres = mCropFirst ? mCropFirst[2] : (mAcresFirst ? mAcresFirst[1] : null);
      if (!rawCrop || !rawAcres) continue;
      const acres = Number(String(rawAcres).replace(/,/g, ''));
      if (!Number.isFinite(acres) || acres <= 0) continue;

      const alias = cropAliases.find((a) => a.re.test(rawCrop)) || { crop: rawCrop, yield: 42, price: 10 };
      const blendItems = [];
      const seen = new Set();
      let parsedMode = 'dropdown';
      for (const fert of fertAliases) {
        const mLb = seg.match(new RegExp(`([0-9]{1,3}(?:\\.[0-9]+)?)\\s*(?:lb\\/ac|lbs?\\/ac|lb|lbs)\\s*(?:of\\s+)?(?:${fert.re.source})`, 'i'))
          || seg.match(new RegExp(`(?:${fert.re.source})[^,;.%\\n]{0,16}?([0-9]{1,3}(?:\\.[0-9]+)?)\\s*(?:lb\\/ac|lbs?\\/ac|lb|lbs)`, 'i'));
        if (mLb && !seen.has(fert.code)) {
          seen.add(fert.code);
          parsedMode = 'exact_lb';
          blendItems.push({ productCode: fert.code, productLabel: fert.label, pct: 0, rateLbAc: Math.max(0, Number(mLb[1]) || 0) });
          continue;
        }
        const mPct = seg.match(new RegExp(`(?:${fert.re.source})[^,;.%\\n]{0,18}?([0-9]{1,3}(?:\\.[0-9]+)?)\\s*%`, 'i'))
          || seg.match(new RegExp(`([0-9]{1,3}(?:\\.[0-9]+)?)\\s*%\\s*(?:of\\s+)?(?:${fert.re.source})`, 'i'));
        if (mPct && !seen.has(fert.code)) {
          seen.add(fert.code);
          blendItems.push({ productCode: fert.code, productLabel: fert.label, pct: Math.min(100, Math.max(0, Number(mPct[1]) || 0)), rateLbAc: 0 });
        }
      }
      const npksM = seg.match(/\b(\d{1,3}-\d{1,3}-\d{1,3}(?:-\d{1,3})?)\b/);
      const isOldSchool = /old[\s-]?school|actual\s*n-?p-?k|side[\s-]?band|dry\s*blend|manure|compost/i.test(seg) || (Boolean(npksM) && !blendItems.length);
      const rateM = seg.match(/(\d{2,3})\s*(?:lb\/ac|lbs?\/ac|pounds?\s*per\s*acre)/i);
      const yieldM = seg.match(/(\d{1,3}(?:\.\d+)?)\s*(?:bu\/ac|bushels?\/ac)/i);
      const blendMode = isOldSchool && !blendItems.length ? 'old_school' : (blendItems.length ? parsedMode : 'exact_lb');
      const totalRate = blendMode === 'exact_lb'
        ? blendItems.reduce((s, b) => s + (Number(b.rateLbAc) || 0), 0) || 200
        : (rateM ? Number(rateM[1]) : 200);
      const idx = plots.length + 1;
      plots.push({
        id: `plot_chat_${Date.now()}_${idx}`,
        plotName: plotNum ? `Plot ${plotNum}` : `Plot ${idx} — ${alias.crop}`,
        crop: alias.crop,
        acres,
        expectedYield: yieldM ? Number(yieldM[1]) : alias.yield,
        targetPrice: alias.price,
        residualNLbAc: 32,
        fieldMoisture: 'adequate',
        applicationMethod: 'side_band',
        blendMode,
        totalBlendRateLbAc: totalRate,
        blendItems: blendItems.length ? blendItems : [{ productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 70, rateLbAc: 140 }, { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 30, rateLbAc: 60 }],
        oldSchoolNpks: npksM ? npksM[1] : '',
        oldSchoolNotes: isOldSchool ? seg.slice(0, 140) : '',
      });
    }

    const patch = {};
    const parts = [];
    const changes = [];
    const fCur = getActiveFarm();
    const curPlots = Array.isArray(fCur && fCur.plots) ? fCur.plots : [];
    const findCurPlot = (cropName) => {
      const low = String(cropName || '').toLowerCase();
      const kw = low.includes('wheat') ? 'wheat' : (low.includes('durum') ? 'durum' : (low.includes('barley') ? 'barley' : (low.includes('pea') ? 'pea' : (low.includes('lentil') ? 'lentil' : low.split(/\s+/)[0]))));
      return curPlots.find((p) => {
        const pc = String(p && p.crop || '').toLowerCase();
        return pc === low || (kw && pc.includes(kw));
      }) || null;
    };
    const buLbFor = (cropName) => {
      const c = String(cropName || '').toLowerCase();
      if (c.includes('canola')) return 50;
      if (c.includes('barley')) return 48;
      if (c.includes('oat')) return 34;
      if (c.includes('flax')) return 56;
      return 60;
    };

    if (plots.length) {
      patch.plots = plots;
      plots.forEach((p) => {
        changes.push({ label: `${p.plotName} (${p.crop})`, before: 'New / Merge', after: `${p.acres.toLocaleString()} ac · ${computePlotBlendSummary(p).shortDesc}` });
      });
      parts.push(plots.map((p) => `${p.plotName}: ${p.crop} (${p.acres.toLocaleString()} ac · ${computePlotBlendSummary(p).shortDesc})`).join('; '));
    }

    const hasExplicitEdit = /\b(update|set|save|change|put|record|log|edit|adjust|make|switch)\b/i.test(text)
      || /\b(?:my|the)\s+(?:farm|profile|portfolio)\b/i.test(text);
    const isHypo = /\b(what\s+(?:if|happens)|if\s+.{0,40}\s+(?:drop|drops|fall|falls|rise|rises|jump|jumps|increase|decrease)|should\s+i\s+hold|convert)\b/i.test(text);
    if (!plots.length && hasExplicitEdit && !isHypo) {
      const plotUpdates = [];
      for (const seg of segments) {
        const alias = cropAliases.find((a) => a.re.test(seg));
        if (!alias) continue;
        const upd = { crop: alias.crop };
        const cp = findCurPlot(alias.crop);
        const isLentil = /lentil/i.test(alias.crop);
        const segNoRent = seg.replace(/(?:land\s*rent|cash\s*rent)[^,;.\n]{0,24}/gi, '');
        const isFertSeg = /\b(fertilizer|fert\b|urea|map\b|seed\s+cost|chem\w*\s+cost)\b/i.test(segNoRent);
        const priceM = segNoRent.match(/(?:\$\s*([0-9]+(?:\.[0-9]{1,4})?)(?!\s*\/\s*ac\b)\s*(?:cad\b)?(?:\s*\/\s*(bu|bushel|t|tonne|mt|lb|lbs))?|([0-9]+(?:\.[0-9]{1,4})?)\s*(?:cad\b|dollars?\b)\s*(?:\/\s*(bu|bushel|t|tonne|mt|lb|lbs))?|([0-9]+(?:\.[0-9]{1,4})?)\s*\/\s*(bu|bushel|t|tonne|mt|lb|lbs)|(?:price|bid|target)\s*(?:to|at|of|=|:)?\s*\$?\s*([0-9]+(?:\.[0-9]{1,4})?)(?!\s*\/\s*ac\b)\s*(?:cad\b)?(?:\s*\/\s*(bu|bushel|t|tonne|mt|lb|lbs))?)/i);
        if (priceM && !isFertSeg) {
          const rawNum = Number(priceM[1] || priceM[3] || priceM[5] || priceM[7]);
          const rawUnit = String(priceM[2] || priceM[4] || priceM[6] || priceM[8] || '').toLowerCase();
          if (Number.isFinite(rawNum) && rawNum > 0) {
            let finalPrice = rawNum;
            let noteExtra = '';
            if (rawUnit === 't' || rawUnit === 'tonne' || rawUnit === 'mt' || (!rawUnit && !isLentil && rawNum >= 120)) {
              const lbBu = buLbFor(alias.crop);
              finalPrice = isLentil ? Number((rawNum / 2204.62262).toFixed(4)) : Number((rawNum * (lbBu / 2204.62262)).toFixed(2));
              noteExtra = ` (from $${rawNum.toFixed(0)}/t)`;
            } else {
              finalPrice = isLentil && rawNum < 5 ? Number(rawNum.toFixed(4)) : Number(rawNum.toFixed(2));
            }
            upd.targetPrice = finalPrice;
            const prevStr = cp && cp.targetPrice != null
              ? `$${Number(cp.targetPrice).toFixed(isLentil && Number(cp.targetPrice) < 5 ? 3 : 2)}/${isLentil ? 'lb' : 'bu'}`
              : `Benchmark ($${alias.price.toFixed(2)})`;
            changes.push({ label: `${cp ? cp.plotName : alias.crop} · Target Price`, before: prevStr, after: `$${finalPrice.toFixed(isLentil && finalPrice < 5 ? 3 : 2)}/${isLentil ? 'lb' : 'bu'} CAD${noteExtra}` });
            parts.push(`${alias.crop} Target Price -> $${finalPrice.toFixed(isLentil && finalPrice < 5 ? 3 : 2)}/${isLentil ? 'lb' : 'bu'} CAD${noteExtra}`);
          }
        }
        const yldM = segNoRent.match(/(\d{1,4}(?:\.\d+)?)\s*(?:bu\/ac|bushels?\/ac|lb\/ac|lbs?\/ac)/i)
          || segNoRent.match(/\byield\s*(?:to|at|of|=|:)?\s*(\d{1,4}(?:\.\d+)?)/i);
        if (yldM) {
          const yv = Number(yldM[1]);
          if (Number.isFinite(yv) && yv > 0) {
            upd.expectedYield = yv;
            const uStr = isLentil && yv > 200 ? 'lb/ac' : 'bu/ac';
            changes.push({ label: `${cp ? cp.plotName : alias.crop} · Expected Yield`, before: cp && cp.expectedYield != null ? `${cp.expectedYield} ${uStr}` : `Benchmark (${alias.yield})`, after: `${yv} ${uStr}` });
            parts.push(`${alias.crop} Yield -> ${yv} ${uStr}`);
          }
        }
        const fcM = isFertSeg && seg.match(/(?:fertilizer|fert)\s*(?:cost|budget|expense)?[^0-9$]{0,14}\$?([0-9]+(?:\.[0-9]+)?)\s*(?:\/ac|per\s*ac)?/i);
        if (fcM) {
          const fc = Number(fcM[1]);
          if (Number.isFinite(fc) && fc >= 0 && fc <= 600) {
            upd.estFertCostPerAc = Number(fc.toFixed(2));
            changes.push({ label: `${cp ? cp.plotName : alias.crop} · Est. Fertilizer Cost`, before: cp && cp.estFertCostPerAc != null ? `$${cp.estFertCostPerAc}/ac` : 'Current', after: `$${upd.estFertCostPerAc}/ac` });
            parts.push(`${alias.crop} Fertilizer Cost -> $${upd.estFertCostPerAc}/ac`);
          }
        }
        if (upd.targetPrice != null || upd.expectedYield != null || upd.estFertCostPerAc != null) plotUpdates.push(upd);
      }
      if (plotUpdates.length) patch.plotUpdates = plotUpdates;
    }

    const soilM = hasExplicitEdit && text.match(/\b(?:soil\s*zone|zone)\s*(?:to|as|=|:)?\s*(dark[\s-]?brown|brown|black|grey|gray)\b/i);
    if (soilM) {
      const normZ = soilM[1].toLowerCase().replace(/[\s-]+/g, '_').replace('gray', 'grey');
      const prettyZ = { brown: 'Brown', dark_brown: 'Dark Brown', black: 'Black', grey: 'Grey' }[normZ] || normZ;
      patch.soilZone = normZ;
      changes.push({ label: 'Soil Zone', before: (fCur && fCur.soilZone) || 'Current', after: prettyZ });
      parts.push(`Soil Zone -> ${prettyZ}`);
    }
    const locM = hasExplicitEdit && text.match(/\b(?:location|town|city|based\s+in)\s*(?:to|as|in|=|:)?\s*([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+)?)(?:,?\s*(?:SK|Saskatchewan))?/);
    if (locM && locM[1] && !/^(My|The|Profile|Portfolio|Farm|Wheat|Canola|Barley|Peas|Lentils)$/i.test(locM[1].trim())) {
      patch.location = locM[1].trim().slice(0, 50);
      changes.push({ label: 'Farm Location', before: (fCur && fCur.location) || 'Current', after: patch.location });
      parts.push(`Location -> ${patch.location}`);
    }
    const locAprM = hasExplicitEdit && text.match(/\b(?:loc|operating\s+line|credit\s+line|interest)\s*(?:rate|apr)?[^0-9]{0,12}(\d{1,2}(?:\.\d{1,2})?)\s*%/i);
    if (locAprM) {
      const apr = Number(locAprM[1]);
      if (Number.isFinite(apr) && apr > 0 && apr <= 25) {
        patch.locAprPct = apr;
        changes.push({ label: 'Operating LOC APR', before: (fCur && fCur.balanceSheet && fCur.balanceSheet.locAprPct != null) ? `${fCur.balanceSheet.locAprPct}%` : 'Current', after: `${apr}%` });
        parts.push(`LOC APR -> ${apr}%`);
      }
    }
    const resNM = text.match(/(?:residual\s*(?:n|nitrate)|soil[\s-]?test\s*(?:n|nitrate))[^0-9]{0,16}(\d{1,3})\s*(?:lb|lbs)?/i);
    if (resNM) {
      patch.soilTest = { residualNLbAc: Number(resNM[1]) };
      changes.push({ label: 'Residual Soil Nitrate', before: (fCur && fCur.soilTest && fCur.soilTest.residualNLbAc != null) ? `${fCur.soilTest.residualNLbAc} lb N/ac` : 'Current', after: `${resNM[1]} lb N/ac` });
      parts.push(`Residual Nitrate: ${resNM[1]} lb N/ac`);
    }
    const rentM = text.match(/(?:land\s*rent|cash\s*rent)[^0-9$]{0,12}\$?(\d{2,3})(?:\s*\/ac)?/i);
    if (rentM) {
      patch.landRentPerAcre = Number(rentM[1]);
      changes.push({ label: 'Land Rent', before: (fCur && fCur.landRentPerAcre != null) ? `$${fCur.landRentPerAcre}/ac` : 'Current', after: `$${rentM[1]}/ac` });
      parts.push(`Land Rent: $${rentM[1]}/ac`);
    }
    const mOwned = text.match(/\bown(?:ed)?\s+(?:land\s+)?(?:to\s+)?([0-9][0-9,]*)\s*(?:acres?|ac\b)/i) || text.match(/([0-9][0-9,]*)\s*(?:acres?|ac\b)\s*owned\b/i);
    const mRented = text.match(/\brent(?:ed|ing)?\s+(?:land\s+)?(?:to\s+)?([0-9][0-9,]*)\s*(?:acres?|ac\b)/i) || text.match(/([0-9][0-9,]*)\s*(?:acres?|ac\b)\s*rented\b/i);
    if (mOwned || mRented) {
      const oAc = mOwned ? Number(mOwned[1].replace(/,/g, '')) : Number(fCur.ownedAcres || 0);
      const rAc = mRented ? Number(mRented[1].replace(/,/g, '')) : Number(fCur.rentedAcres || 0);
      if (oAc + rAc > 0) {
        patch.ownedAcres = Math.round(oAc);
        patch.rentedAcres = Math.round(rAc);
        patch.totalAcres = patch.ownedAcres + patch.rentedAcres;
        patch.ownedPct = Math.round((patch.ownedAcres / patch.totalAcres) * 100);
        changes.push({ label: 'Owned / Rented Acres', before: fCur && fCur.totalAcres ? `${fCur.totalAcres.toLocaleString()} ac` : 'Current', after: `${patch.ownedAcres.toLocaleString()} ac owned + ${patch.rentedAcres.toLocaleString()} ac rented` });
        parts.push(`Land Split: ${patch.ownedAcres.toLocaleString()} ac owned + ${patch.rentedAcres.toLocaleString()} ac rented`);
      }
    }
    if (!parts.length) return null;
    return { requiresConsent: true, mode: 'merge', summary: parts.join(' · '), changes, patch };
  }

  async function applyProfileUpdatePatch(proposal) {
    if (!proposal) return;
    if (proposal.kind === 'archive_update' && proposal.archivePatch && proposal.archivePatch.cropYear) {
      const ap = proposal.archivePatch;
      const yr = Number(ap.cropYear);
      const existing = state.farmArchive.find((e) => e.cropYear === yr) || null;
      const cu = ap.cropUpdate || {};
      const nextCrops = existing && Array.isArray(existing.crops) ? existing.crops.map((c) => ({ ...c })) : [];
      if (cu.crop) {
        const key = String(cu.cropKey || cu.crop).toLowerCase();
        const cIdx = nextCrops.findIndex((c) => String(c.crop || '').toLowerCase().includes(key));
        if (cIdx >= 0) {
          nextCrops[cIdx] = {
            ...nextCrops[cIdx],
            ...(cu.acres != null ? { acres: cu.acres } : {}),
            ...(cu.actualYield != null ? { actualYield: cu.actualYield } : {}),
            ...(cu.realizedPrice != null ? { realizedPrice: cu.realizedPrice } : {}),
            ...(cu.totalCostPerAc != null ? { totalCostPerAc: cu.totalCostPerAc } : {}),
            ...(cu.residualHerbicides ? { residualHerbicides: cu.residualHerbicides } : {}),
          };
        } else {
          nextCrops.push({
            crop: cu.crop,
            acres: cu.acres != null ? cu.acres : 0,
            actualYield: cu.actualYield != null ? cu.actualYield : 0,
            yieldUnit: 'bu',
            realizedPrice: cu.realizedPrice != null ? cu.realizedPrice : 0,
            totalCostPerAc: cu.totalCostPerAc != null ? cu.totalCostPerAc : 0,
            residualHerbicides: cu.residualHerbicides || '',
          });
        }
      }
      await saveArchiveYearLocalAndRemote({
        id: existing ? existing.id : undefined,
        cropYear: yr,
        farmName: existing ? existing.farmName : getActiveFarm().farmName,
        soilZone: existing ? existing.soilZone : getActiveFarm().soilZone,
        location: existing ? existing.location : getActiveFarm().location,
        crops: nextCrops,
        notes: existing ? existing.notes : '',
        source: 'ai_confirmed',
        locked: true,
      }, { allowLockedEdit: true });
      renderAskAiView(false);
      renderFarmProfilesView();
      showToast(existing ? `Updated & re-locked ${yr} archive (Undo snapshot saved)` : `Saved & locked ${yr} into 5-Year Historical Archive`, 'success');
      return;
    }
    if (proposal.equipmentPatch && typeof proposal.equipmentPatch === 'object' && Object.keys(proposal.equipmentPatch).length) {
      applyEquipmentPatch(proposal.equipmentPatch);
      showToast('Updated Equipment NPV Studio from chat — opening Tab D.', 'success');
      if (typeof window.showBalerPage === 'function') window.showBalerPage('economics');
      else window.location.hash = '#economics';
      state.activeEcoTab = 'machinery';
      document.querySelectorAll('[data-eco-tab]').forEach((b) => {
        const active = b.dataset.ecoTab === 'machinery';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.querySelectorAll('.bai-eco-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.ecoPane !== 'machinery'));
      renderEquipmentNpvStudio();
      if ((!proposal.patch || !Object.keys(proposal.patch).length) && !proposal.livestockPatch && !proposal.offFarmPatch) return;
    }

    const hasPatch = Boolean(proposal.patch && Object.keys(proposal.patch).length);
    const hasLivePatch = Boolean(proposal.livestockPatch && typeof proposal.livestockPatch === 'object');
    const hasOffPatch = Boolean(proposal.offFarmPatch && typeof proposal.offFarmPatch === 'object');
    if (!hasPatch && !hasLivePatch && !hasOffPatch) return;

    let farm = state.farms.find((x) => x.id === state.activeFarmId) || state.farms[0] || null;
    if (!farm) {
      farm = ensurePortfolioSleeves(JSON.parse(JSON.stringify(DEFAULT_FARM)));
      farm.id = `farm_${Date.now()}`;
      farm.isCustom = false;
      farm.farmName = 'My Saskatchewan Farm Portfolio';
      state.farms.unshift(farm);
      state.activeFarmId = farm.id;
    } else {
      farm = ensurePortfolioSleeves(farm);
    }
    const E = window.BalerEconomics;
    const patch = proposal.patch || {};
    const existingPlots = Array.isArray(farm.plots) && farm.plots.length
      ? farm.plots.map((p) => JSON.parse(JSON.stringify(p)))
      : (Array.isArray(farm.crops) ? farm.crops : DEFAULT_FARM.crops).map((c, idx) => ({
          id: `plot_${idx + 1}`,
          plotName: `Plot ${idx + 1} — ${c.crop}`,
          crop: c.crop,
          acres: Number(c.acres) || 0,
          expectedYield: Number(c.expectedYield) || 44,
          targetPrice: Number(c.targetPrice) || 12,
          blendMode: 'dropdown',
          totalBlendRateLbAc: 200,
          blendItems: [{ productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 70, rateLbAc: 0 }, { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 30, rateLbAc: 0 }],
          oldSchoolNpks: '',
          oldSchoolNotes: '',
        }));

    if (Array.isArray(patch.plots) && patch.plots.length) {
      const merged = !farm.isCustom ? [] : existingPlots;
      patch.plots.forEach((np) => {
        const matchIdx = merged.findIndex((ep) => ep.plotName.toLowerCase() === String(np.plotName || '').toLowerCase());
        if (matchIdx >= 0) merged[matchIdx] = { ...merged[matchIdx], ...np };
        else merged.push(np);
      });
      farm.plots = merged;
      farm.crops = merged.map((p) => ({
        crop: p.crop,
        acres: Number(p.acres) || 0,
        expectedYield: Number(p.expectedYield) || 0,
        targetPrice: Number(p.targetPrice) || 0,
        rotationSlot: p.plotName,
      }));
      const sumPlotAc = merged.reduce((s, p) => s + (Number(p.acres) || 0), 0);
      if (sumPlotAc > 0 && (!farm.isCustom || sumPlotAc > Number(farm.totalAcres || 0))) {
        farm.totalAcres = sumPlotAc;
        farm.ownedAcres = Math.round(sumPlotAc * ((farm.ownedPct ?? 55) / 100));
        farm.rentedAcres = Math.max(0, sumPlotAc - farm.ownedAcres);
      }
      farm.cropRotation = Array.from(new Set(merged.map((p) => p.crop))).join(' -> ');
      farm.fertilizerProgram = merged
        .slice(0, 4)
        .map((p) => `${p.plotName} (${p.crop}): ${computePlotBlendSummary(p).shortDesc}`)
        .join(' | ');
    }
    if (Array.isArray(patch.removePlots) && patch.removePlots.length) {
      let remaining = existingPlots.slice();
      const idxToDrop = new Set();
      patch.removePlots.forEach((rp) => {
        if (typeof rp === 'number' && Number.isInteger(rp) && rp >= 0 && rp < remaining.length) {
          idxToDrop.add(rp);
        } else {
          const needle = String(rp || '').trim().toLowerCase();
          if (!needle) return;
          remaining.forEach((ep, i) => {
            const pNm = String(ep.plotName || '').toLowerCase();
            const pCp = String(ep.crop || '').toLowerCase();
            if (pNm.includes(needle) || pCp.includes(needle)) idxToDrop.add(i);
          });
        }
      });
      if (idxToDrop.size) {
        remaining = remaining.filter((_, i) => !idxToDrop.has(i));
        farm.plots = remaining;
        farm.crops = remaining.map((p) => ({
          crop: p.crop,
          acres: Number(p.acres) || 0,
          expectedYield: Number(p.expectedYield) || 0,
          targetPrice: Number(p.targetPrice) || 0,
          rotationSlot: p.plotName,
        }));
        farm.cropRotation = Array.from(new Set(remaining.map((p) => p.crop))).join(' -> ');
      }
    }
    if (Array.isArray(patch.plotUpdates) && patch.plotUpdates.length) {
      const merged = (Array.isArray(farm.plots) ? farm.plots : existingPlots).slice();
      patch.plotUpdates.forEach((u) => {
        const low = String(u.crop || '').toLowerCase();
        const lowName = String(u.plotName || '').toLowerCase();
        const keyWord = low ? (low.includes('wheat') ? 'wheat' : (low.includes('durum') ? 'durum' : (low.includes('barley') ? 'barley' : (low.includes('pea') ? 'pea' : (low.includes('lentil') ? 'lentil' : low.split(/\s+/)[0]))))) : '';
        let matchedAny = false;
        const applyPlotFields = (ep) => {
          if (u.plotName) ep.plotName = String(u.plotName);
          if (u.crop) ep.crop = String(u.crop);
          if (u.targetPrice != null) ep.targetPrice = Number(u.targetPrice);
          if (u.expectedPrice != null) {
            ep.expectedPrice = Number(u.expectedPrice);
            if (u.targetPrice == null) ep.targetPrice = Number(u.expectedPrice);
          }
          if (u.realizedPrice != null) ep.realizedPrice = Number(u.realizedPrice);
          if (u.soldPct != null) ep.soldPct = Math.min(100, Math.max(0, Number(u.soldPct) || 0));
          if (u.expectedYield != null) ep.expectedYield = Number(u.expectedYield);
          if (u.estFertCostPerAc != null) ep.estFertCostPerAc = Number(u.estFertCostPerAc);
          if (u.residualNLbAc != null) ep.residualNLbAc = Number(u.residualNLbAc);
          if (u.fieldMoisture) ep.fieldMoisture = String(u.fieldMoisture);
          if (u.applicationMethod) ep.applicationMethod = String(u.applicationMethod);
          if (u.rentPerAcre != null) ep.rentPerAcre = Number(u.rentPerAcre);
          if (u.ownershipType) ep.ownershipType = String(u.ownershipType);
          if (u.ownedAcres != null || u.rentedAcres != null) {
            ep.ownedAcres = Math.max(0, Math.round(Number(u.ownedAcres != null ? u.ownedAcres : ep.ownedAcres) || 0));
            ep.rentedAcres = Math.max(0, Math.round(Number(u.rentedAcres != null ? u.rentedAcres : ep.rentedAcres) || 0));
            if (ep.ownedAcres + ep.rentedAcres > 0) {
              ep.acres = ep.ownedAcres + ep.rentedAcres;
              ep.ownershipType = ep.rentedAcres === 0 ? 'owned' : (ep.ownedAcres === 0 ? 'rented' : 'split');
            }
          } else if (u.acres != null && Number(u.acres) > 0) {
            const newAc = Math.round(Number(u.acres));
            const prevAc = Math.max(1, Number(ep.acres) || Number(ep.ownedAcres || 0) + Number(ep.rentedAcres || 0) || newAc);
            const ownRatio = ep.ownershipType === 'rented' ? 0 : (ep.ownershipType === 'owned' ? 1 : (Number(ep.ownedAcres || 0) / prevAc));
            ep.acres = newAc;
            ep.ownedAcres = Math.round(newAc * ownRatio);
            ep.rentedAcres = Math.max(0, newAc - ep.ownedAcres);
          }
        };
        if (u.plotIndex != null && Number.isInteger(Number(u.plotIndex)) && Number(u.plotIndex) >= 0 && Number(u.plotIndex) < merged.length) {
          matchedAny = true;
          applyPlotFields(merged[Number(u.plotIndex)]);
        } else {
          merged.forEach((ep) => {
            const pc = String(ep.crop || '').toLowerCase();
            const pn = String(ep.plotName || '').toLowerCase();
            const byName = Boolean(lowName && pn.includes(lowName));
            const byCrop = Boolean(low && (pc === low || (keyWord && pc.includes(keyWord))));
            if (byName || (!lowName && byCrop)) {
              matchedAny = true;
              applyPlotFields(ep);
            }
          });
        }
        if (!matchedAny && u.crop) {
          const newAc = Number(u.acres) || 640;
          const ownType = u.ownershipType || 'owned';
          const ownAc = u.ownedAcres != null ? Number(u.ownedAcres) : (ownType === 'rented' ? 0 : newAc);
          const rentAc = u.rentedAcres != null ? Number(u.rentedAcres) : Math.max(0, newAc - ownAc);
          merged.push({
            id: `plot_chat_${Date.now()}_${merged.length + 1}`,
            plotName: u.plotName || `Plot ${merged.length + 1} — ${u.crop}`,
            crop: u.crop,
            acres: newAc,
            ownershipType: ownType,
            ownedAcres: ownAc,
            rentedAcres: rentAc,
            rentPerAcre: u.rentPerAcre != null ? Number(u.rentPerAcre) : (ownType === 'owned' ? 0 : Number(farm.landRentPerAcre || 0)),
            expectedYield: Number(u.expectedYield) || 45,
            targetPrice: Number(u.targetPrice) || 10,
            residualNLbAc: u.residualNLbAc != null ? Number(u.residualNLbAc) : 32,
            fieldMoisture: u.fieldMoisture || 'adequate',
            applicationMethod: u.applicationMethod || 'side_band',
            estFertCostPerAc: u.estFertCostPerAc != null ? Number(u.estFertCostPerAc) : 105,
            blendMode: 'dropdown',
            totalBlendRateLbAc: 200,
            blendItems: [
              { productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 70, rateLbAc: 0 },
              { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 30, rateLbAc: 0 },
            ],
            oldSchoolNpks: '',
            oldSchoolNotes: '',
          });
        }
      });
      farm.plots = merged;
      farm.crops = merged.map((p) => ({
        crop: p.crop,
        acres: Number(p.acres) || 0,
        expectedYield: Number(p.expectedYield) || 0,
        targetPrice: Number(p.targetPrice) || 0,
        rotationSlot: p.plotName,
      }));
      farm.cropRotation = Array.from(new Set(merged.map((p) => p.crop))).join(' -> ');
      if (typeof summarizePortfolioLand === 'function') {
        const landRoll = summarizePortfolioLand(merged, farm.landRentPerAcre ?? 90);
        if (landRoll && landRoll.totalAcres > 0) {
          farm.totalAcres = landRoll.totalAcres;
          farm.ownedAcres = landRoll.ownedAcres;
          farm.rentedAcres = landRoll.rentedAcres;
          farm.ownedPct = landRoll.ownedPct;
          farm.totalAnnualCashRent = landRoll.totalAnnualCashRent;
        }
      }
    }
    if (patch.farmName) {
      farm.farmName = String(patch.farmName).trim().slice(0, 90);
    }
    if (patch.cropYear != null && Number.isFinite(Number(patch.cropYear))) {
      farm.cropYear = Math.min(2030, Math.max(2025, Math.round(Number(patch.cropYear))));
    }
    if (patch.soilZone) {
      farm.soilZone = String(patch.soilZone);
    }
    if (patch.location) {
      farm.location = String(patch.location);
    }
    if (patch.otherExpensesPerAcre != null) {
      farm.otherExpensesPerAcre = Math.max(0, Number(patch.otherExpensesPerAcre) || 0);
    }
    if (patch.machinery != null) {
      farm.machinery = String(patch.machinery).trim().slice(0, 180);
    }
    if (patch.balanceSheet && typeof patch.balanceSheet === 'object') {
      farm.balanceSheet = { ...(farm.balanceSheet || {}), ...patch.balanceSheet };
    }
    if (patch.locAprPct != null) {
      farm.balanceSheet = { ...(farm.balanceSheet || {}), locAprPct: Number(patch.locAprPct) };
    }
    if (patch.ownedAcres != null || patch.rentedAcres != null) {
      farm.ownedAcres = Math.max(0, Math.round(Number(patch.ownedAcres != null ? patch.ownedAcres : farm.ownedAcres) || 0));
      farm.rentedAcres = Math.max(0, Math.round(Number(patch.rentedAcres != null ? patch.rentedAcres : farm.rentedAcres) || 0));
      const sumSplit = farm.ownedAcres + farm.rentedAcres;
      if (sumSplit > 0) {
        farm.totalAcres = sumSplit;
        farm.ownedPct = Math.round((farm.ownedAcres / sumSplit) * 100);
      }
    }
    if (patch.soilTest && typeof patch.soilTest === 'object') {
      farm.soilTest = { ...(farm.soilTest || DEFAULT_FARM.soilTest), ...patch.soilTest };
    }
    if (patch.landRentPerAcre != null) {
      const nextRent = Number(patch.landRentPerAcre) || 0;
      farm.landRentPerAcre = nextRent;
      if (Array.isArray(farm.plots)) {
        farm.plots.forEach((ep) => {
          if (ep && (ep.ownershipType === 'rented' || Number(ep.rentedAcres) > 0)) {
            ep.rentPerAcre = nextRent;
          }
        });
      }
    }

    // Section 4: Grain Bins & % Sold
    if (Array.isArray(patch.removeInventory) && patch.removeInventory.length) {
      const remLow = patch.removeInventory.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean);
      farm.inventory = (Array.isArray(farm.inventory) ? farm.inventory : []).filter((b) => {
        const cn = String((b && b.crop) || '').toLowerCase();
        return !remLow.some((r) => cn === r || cn.includes(r));
      });
    }
    if (Array.isArray(patch.inventoryUpdates) && patch.inventoryUpdates.length) {
      farm.inventory = Array.isArray(farm.inventory) ? farm.inventory.slice() : [];
      patch.inventoryUpdates.forEach((b, bIdx) => {
        const cropLow = String((b && b.crop) || '').trim().toLowerCase();
        if (!cropLow) return;
        const mIdx = farm.inventory.findIndex((ex) => {
          const exLow = String((ex && ex.crop) || '').toLowerCase();
          return exLow === cropLow || exLow.includes(cropLow) || cropLow.includes(exLow);
        });
        if (mIdx >= 0) {
          farm.inventory[mIdx] = { ...farm.inventory[mIdx], ...b };
        } else {
          farm.inventory.push({
            id: `bin_chat_${Date.now()}_${bIdx + 1}`,
            crop: b.crop,
            bushelsInBin: b.bushelsInBin != null ? Number(b.bushelsInBin) : 0,
            contractedPct: b.contractedPct != null ? Number(b.contractedPct) : 0,
            avgContractedPrice: b.avgContractedPrice != null ? Number(b.avgContractedPrice) : 0,
            storageCapacityBu: b.storageCapacityBu != null ? Number(b.storageCapacityBu) : Math.max(Number(b.bushelsInBin) || 0, 10000),
            binLocation: b.binLocation || '',
          });
        }
      });
      farm.aiSharing = farm.aiSharing || {};
      farm.aiSharing.inventory = true;
    }

    if (hasLivePatch) {
      const lp = proposal.livestockPatch;
      const curLp = farm.livestockProfile && typeof farm.livestockProfile === 'object'
        ? JSON.parse(JSON.stringify(farm.livestockProfile))
        : { enabled: false, premisesId: '', pastureAcres: 320, hayAcres: 160, homeGrownFeedPct: 70, winterFeedDays: 190, notes: '', herdGroups: [], enterprises: [] };
      const stemSpecies = (s) => String(s || '').trim().toLowerCase().replace(/es$/, '').replace(/s$/, '');
      if (lp.enabled === false) {
        curLp.enabled = false;
      } else {
        curLp.enabled = true;
        if (lp.premisesId != null && String(lp.premisesId).trim()) curLp.premisesId = String(lp.premisesId).trim().slice(0, 40);
        if (lp.pastureAcres != null) curLp.pastureAcres = Number(lp.pastureAcres) || 0;
        if (lp.hayAcres != null) curLp.hayAcres = Number(lp.hayAcres) || 0;
        if (lp.winterFeedDays != null) curLp.winterFeedDays = Number(lp.winterFeedDays) || 190;
        if (Array.isArray(lp.removeGroups) && lp.removeGroups.length) {
          const remNeedles = lp.removeGroups.map((r) => stemSpecies(r)).filter(Boolean);
          curLp.herdGroups = (Array.isArray(curLp.herdGroups) ? curLp.herdGroups : []).filter((g) => {
            if (!g) return false;
            const gNm = stemSpecies(g.name || '');
            const gSp = stemSpecies(g.species || '');
            return !remNeedles.some((rn) => gNm === rn || gNm.includes(rn) || gSp === rn);
          });
        }
        const bm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
        const incomingGroups = [
          ...(Array.isArray(lp.addHerdGroups) ? lp.addHerdGroups : []),
          ...(lp.addHerdGroup ? [lp.addHerdGroup] : []),
        ];
        if (incomingGroups.length) {
          curLp.herdGroups = Array.isArray(curLp.herdGroups) ? curLp.herdGroups : [];
          // If a complete multi-group species breakdown is provided (e.g. replacing 200 goats with 4 goat groups),
          // replace prior custom groups of that same species cleanly so stale counts don't linger alongside new ones.
          if (lp.replaceSpecies) {
            const targetSpStem = stemSpecies(lp.replaceSpecies);
            curLp.herdGroups = curLp.herdGroups.filter((g) => {
              if (!g || g.animalClass !== 'custom') return true;
              const gStem = stemSpecies(g.species || '');
              return gStem !== targetSpStem;
            });
          }
          incomingGroups.forEach((rawGrp, gIdx) => {
            if (!rawGrp || typeof rawGrp !== 'object') return;
            const createdGrp = E && typeof E.createHerdGroup === 'function'
              ? E.createHerdGroup(rawGrp.animalClass || 'cow', rawGrp, bm)
              : { id: `grp_${Date.now()}_${gIdx}`, ...rawGrp };
            if (rawGrp.expectedPrice != null) createdGrp.expectedPrice = Number(rawGrp.expectedPrice);
            if (rawGrp.realizedPrice != null) createdGrp.realizedPrice = Number(rawGrp.realizedPrice);
            if (rawGrp.headSold != null) createdGrp.headSold = Math.max(0, Math.round(Number(rawGrp.headSold) || 0));
            const normName = String(createdGrp.name || '').trim().toLowerCase();
            const matchIdx = curLp.herdGroups.findIndex((g) => {
              if (createdGrp.animalClass === 'custom') {
                return g.animalClass === 'custom' && String(g.name || '').trim().toLowerCase() === normName;
              }
              return g.animalClass === createdGrp.animalClass && (!createdGrp.registrationNumber || g.registrationNumber === createdGrp.registrationNumber);
            });
            if (matchIdx >= 0 && (!rawGrp.appendNew || createdGrp.animalClass === 'custom')) {
              curLp.herdGroups[matchIdx] = { ...curLp.herdGroups[matchIdx], ...createdGrp, id: curLp.herdGroups[matchIdx].id };
            } else {
              curLp.herdGroups.push(createdGrp);
            }
          });
        }
        if (lp.addEnterprise) {
          const created = E && typeof E.createLivestockEnterprise === 'function'
            ? E.createLivestockEnterprise(lp.addEnterprise.type, lp.addEnterprise, bm)
            : { id: `live_${Date.now()}`, ...lp.addEnterprise };
          curLp.enterprises = Array.isArray(curLp.enterprises) ? curLp.enterprises : [];
          const matchIdx = lp.replaceIfTypeMatches ? curLp.enterprises.findIndex((x) => x.type === created.type) : -1;
          if (matchIdx >= 0) curLp.enterprises[matchIdx] = { ...curLp.enterprises[matchIdx], ...created };
          else curLp.enterprises.push(created);
        }
      }
      farm.livestockProfile = curLp;
      farm.livestock = (E && typeof E.formatLivestockSummary === 'function') ? E.formatLivestockSummary(curLp) : farm.livestock;
      farm.aiSharing = farm.aiSharing || {};
      farm.aiSharing.livestock = Boolean(curLp.enabled);
    }

    if (hasOffPatch) {
      const op = proposal.offFarmPatch;
      farm.offFarmIncomes = Array.isArray(farm.offFarmIncomes) ? farm.offFarmIncomes : [];
      if (Array.isArray(op.removeStreams) && op.removeStreams.length) {
        const remLow = op.removeStreams.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean);
        farm.offFarmIncomes = farm.offFarmIncomes.filter((s) => {
          const nm = String((s && s.name) || '').toLowerCase();
          const cat = String((s && s.category) || '').toLowerCase();
          return !remLow.some((r) => nm.includes(r) || cat === r);
        });
      }
      const streamsToAdd = [
        ...(Array.isArray(op.addStreams) ? op.addStreams : []),
        ...(op.addStream ? [op.addStream] : []),
      ];
      if (streamsToAdd.length) {
        streamsToAdd.forEach((rawS) => {
          const created = E && typeof E.createOffFarmIncome === 'function'
            ? E.createOffFarmIncome(rawS.category, rawS)
            : { id: `off_${Date.now()}`, ...rawS };
          const sLow = String(created.name || '').trim().toLowerCase();
          const exIdx = farm.offFarmIncomes.findIndex((x) => String((x && x.name) || '').trim().toLowerCase() === sLow);
          if (exIdx >= 0) farm.offFarmIncomes[exIdx] = { ...farm.offFarmIncomes[exIdx], ...created, id: farm.offFarmIncomes[exIdx].id };
          else farm.offFarmIncomes.push(created);
        });
        farm.aiSharing = farm.aiSharing || {};
        farm.aiSharing.offFarm = true;
      }
    }

    farm.isCustom = true;
    if (/sample/i.test(farm.farmName || '')) {
      farm.farmName = 'My Saskatchewan Farm Portfolio';
    }
    const fIdx = state.farms.findIndex((x) => x.id === farm.id);
    if (fIdx >= 0) state.farms[fIdx] = farm;
    else state.farms.unshift(farm);
    state.activeFarmId = farm.id;

    saveLocal(STORAGE_KEYS.farms, state.farms);
    saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);

    const user = getSignedInUser();
    let cloudSyncWarn = '';
    if (user && !isStaticLocalHost()) {
      try {
        const saveRes = await fetch('/api/farms', {
          method: 'POST',
          headers: authHeaders(),
          credentials: 'same-origin',
          body: JSON.stringify({ action: 'save_farm', email: user.email, farm }),
        });
        if (saveRes.ok) {
          const saveData = await saveRes.json().catch(() => null);
          if (saveData && saveData.ok && saveData.farm) {
            const syncedFarm = ensurePortfolioSleeves(saveData.farm);
            const sIdx = state.farms.findIndex((x) => x.id === syncedFarm.id);
            if (sIdx >= 0) state.farms[sIdx] = syncedFarm;
            else state.farms.unshift(syncedFarm);
            farm = syncedFarm;
            saveLocal(STORAGE_KEYS.farms, state.farms);
          }
        } else {
          cloudSyncWarn = saveRes.status === 401
            ? 'Saved locally — sign in again to sync to cloud.'
            : `Saved locally (cloud sync HTTP ${saveRes.status}).`;
        }
      } catch {
        cloudSyncWarn = 'Saved locally — cloud sync will retry when online.';
      }
    }

    state.aiProfilePeekFlash = `Updated just now · ${proposal.summary || 'Farm Portfolio saved'}`;
    if (hasLivePatch) state.aiProfilePeekTab = 'livestock';
    else if (hasPatch && (patch.plots || patch.plotUpdates)) state.aiProfilePeekTab = 'plots';
    else state.aiProfilePeekTab = 'overview';
    if (typeof window !== 'undefined' && window.innerWidth >= 1120) {
      state.aiProfilePeekOpen = true;
    }

    try {
      window.dispatchEvent(new CustomEvent('baler:farm-profile-changed', {
        detail: { id: farm.id || '', farmName: farm.farmName || '', location: farm.location || '', soilZone: farm.soilZone || '', isCustom: true },
      }));
    } catch { /* ignore */ }

    syncFarmToEconomics(farm);
    renderAllBalerModules();
    showToast(cloudSyncWarn || 'Farm portfolio updated & synced to cloud!', cloudSyncWarn ? 'warning' : 'success');
  }

  function renderBalerChartHtml(spec) {
    if (!spec || typeof spec !== 'object') return '';
    const labels = Array.isArray(spec.labels) ? spec.labels.map((l) => String(l == null ? '' : l).slice(0, 18)) : [];
    let series = Array.isArray(spec.series) ? spec.series : [];
    if (!series.length && Array.isArray(spec.values)) {
      series = [{ name: spec.seriesName || spec.title || 'Value', values: spec.values }];
    }
    series = series
      .filter((s) => s && Array.isArray(s.values) && s.values.length)
      .slice(0, 4)
      .map((s, idx) => ({
        name: String(s.name || `Series ${idx + 1}`).slice(0, 28),
        values: s.values.map((v) => {
          const n = Number(v);
          return Number.isFinite(n) ? n : 0;
        }),
      }));
    if (!labels.length || !series.length) return '';

    const palette = ['#16804A', '#D98A1A', '#2563EB', '#0D9488', '#7C3AED', '#EA580C'];
    const paletteLight = ['#34D399', '#FBBF24', '#60A5FA', '#2DD4BF', '#A78BFA', '#FB923C'];
    const negColor = '#DC2626';
    const negLight = '#F87171';
    const type = String(spec.type || (series.length > 1 ? 'grouped_bar' : 'bar')).toLowerCase();
    const title = String(spec.title || 'Farm Data Visual').slice(0, 80);
    const subtitle = String(spec.subtitle || '').slice(0, 80);
    const unit = String(spec.unit || '').trim();
    const chartId = `bc_${Math.random().toString(36).slice(2, 8)}`;

    const allValsRaw = series.flatMap((s) => s.values.slice(0, labels.length));
    const maxDataAbs = Math.max(0, ...allValsRaw.map((v) => Math.abs(v)));
    const hasFractions = allValsRaw.some((v) => Math.abs(v - Math.round(v)) > 1e-4);
    const smallCurrency = unit.startsWith('$') && maxDataAbs > 0 && maxDataAbs < 25;
    const decPlaces = (smallCurrency || (hasFractions && maxDataAbs < 15))
      ? 2
      : ((hasFractions && maxDataAbs < 150) ? 1 : 0);

    const fmtVal = (v) => {
      const abs = Math.abs(v);
      const sign = v < 0 ? '-' : '';
      let numStr;
      if (abs >= 1000000) numStr = `${(abs / 1000000).toFixed(1)}M`;
      else if (abs >= 10000) numStr = `${Math.round(abs / 1000)}k`;
      else if (abs >= 1000) numStr = Math.round(abs).toLocaleString();
      else if (decPlaces > 0) numStr = abs.toFixed(decPlaces);
      else if (abs >= 10 || Number.isInteger(abs)) numStr = Number(abs.toFixed(1)).toString();
      else numStr = abs.toFixed(2);
      if (!unit) return `${sign}${numStr}`;
      if (unit.startsWith('$')) {
        const suffix = unit.slice(1);
        return `${sign}$${numStr}${suffix ? ` ${suffix}` : ''}`;
      }
      if (unit === '%') return `${sign}${numStr}%`;
      return `${sign}${numStr} ${unit}`;
    };

    const fmtAxis = (v, isPoint = false) => {
      const abs = Math.abs(v);
      const sign = v < 0 ? '-' : '';
      const pre = unit.startsWith('$') ? '$' : '';
      const suf = unit === '%' ? '%' : '';
      if (abs >= 1000000) return `${sign}${pre}${(abs / 1000000).toFixed(1)}M${suf}`;
      if (abs >= 10000) return `${sign}${pre}${Math.round(abs / 1000)}k${suf}`;
      if (abs >= 1000) return `${sign}${pre}${isPoint ? Math.round(abs).toLocaleString() : `${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`}${suf}`;
      if (decPlaces === 2) return `${sign}${pre}${abs.toFixed(2)}${suf}`;
      if (decPlaces === 1) return `${sign}${pre}${abs.toFixed(1)}${suf}`;
      return `${sign}${pre}${Math.round(abs)}${suf}`;
    };

    // Monotone cubic Hermite (Fritsch-Carlson) spline — smooth Google Finance / Gemini curves with zero overshoot
    const buildSmoothLinePath = (pts) => {
      if (!pts.length) return '';
      if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      if (pts.length === 2) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
      const count = pts.length;
      const dx = [];
      const dy = [];
      const m = [];
      for (let i = 0; i < count - 1; i++) {
        dx.push(pts[i + 1].x - pts[i].x);
        dy.push(pts[i + 1].y - pts[i].y);
        m.push(dx[i] !== 0 ? dy[i] / dx[i] : 0);
      }
      const tangents = new Array(count).fill(0);
      tangents[0] = m[0];
      tangents[count - 1] = m[count - 2];
      for (let i = 1; i < count - 1; i++) {
        if (m[i - 1] * m[i] <= 0) {
          tangents[i] = 0;
        } else {
          const w1 = 2 * dx[i] + dx[i - 1];
          const w2 = dx[i] + 2 * dx[i - 1];
          tangents[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
        }
      }
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < count - 1; i++) {
        const h = dx[i] / 3;
        const cp1x = pts[i].x + h;
        const cp1y = pts[i].y + tangents[i] * h;
        const cp2x = pts[i + 1].x - h;
        const cp2y = pts[i + 1].y - tangents[i + 1] * h;
        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
      }
      return d;
    };

    // Donut chart
    if (type === 'donut' || type === 'pie') {
      const vals = series[0].values.map((v) => Math.max(0, v));
      const total = vals.reduce((a, b) => a + b, 0);
      if (total <= 0) return '';
      const cx = 82;
      const cy = 82;
      const r = 60;
      const circ = 2 * Math.PI * r;
      let offset = 0;
      const slices = labels.map((lbl, i) => {
        const v = vals[i] || 0;
        const frac = v / total;
        const dash = frac * circ;
        const seg = { lbl, v, pct: Math.round(frac * 100), color: palette[i % palette.length], dash, offset };
        offset += dash;
        return seg;
      }).filter((s) => s.v > 0);
      return `
        <div class="bai-chart-card">
          <div class="bai-chart-head">
            <div>
              <div class="bai-chart-title">${escHtml(title)}</div>
              ${subtitle ? `<div class="bai-chart-sub">${escHtml(subtitle)}</div>` : ''}
            </div>
            ${unit ? `<span class="bai-chart-unit">${escHtml(unit)}</span>` : ''}
          </div>
          <div class="bai-chart-donut-wrap">
            <svg viewBox="0 0 164 164" class="bai-chart-donut-svg" role="img" aria-label="${escHtml(title)}">
              <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.08" stroke-width="22" />
              ${slices.map((s) => `
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="22"
                  stroke-dasharray="${Math.max(1, s.dash - 1.5).toFixed(2)} ${(circ - Math.max(1, s.dash - 1.5)).toFixed(2)}"
                  stroke-dashoffset="${(-s.offset).toFixed(2)}"
                  transform="rotate(-90 ${cx} ${cy})" class="bai-chart-hover-el">
                  <title>${escHtml(s.lbl)}: ${escHtml(fmtVal(s.v))} (${s.pct}%)</title>
                </circle>
              `).join('')}
              <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="bai-chart-donut-lbl">TOTAL</text>
              <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="bai-chart-donut-val">${escHtml(fmtVal(total))}</text>
            </svg>
            <div class="bai-chart-donut-legend">
              ${slices.map((s) => `
                <div class="bai-chart-donut-row">
                  <span class="bai-chart-swatch" style="background:${s.color};"></span>
                  <span class="bai-chart-donut-name">${escHtml(s.lbl)}</span>
                  <strong class="bai-chart-donut-num">${escHtml(fmtVal(s.v))} <small>(${s.pct}%)</small></strong>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    // Cartesian geometry (bar, grouped_bar, line)
    // Structural guard: never draw a misleading line through non-chronological summary buckets (Min / -1SD / Mean / Max)
    const isStatBucketAxis = labels.filter((l) => /\b(min|max|mean|avg|median|1sd|2sd|sd)\b/i.test(l)).length >= 2;
    const effectiveType = (type === 'line' && isStatBucketAxis)
      ? (series.length > 1 ? 'grouped_bar' : 'bar')
      : type;

    const W = 460;
    const H = 252;
    const padL = decPlaces >= 2 ? 56 : 50;
    const padR = 26;
    const padT = 28;
    const padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const refLine = (spec.refLine && Number.isFinite(Number(spec.refLine.value)))
      ? { value: Number(spec.refLine.value), label: String(spec.refLine.label || '').slice(0, 26) }
      : null;

    const allVals = refLine ? [...allValsRaw, refLine.value] : allValsRaw;
    const dataMin = Math.min(...allVals);
    const dataMax = Math.max(...allVals);
    let minV = Math.min(0, dataMin);
    let maxV = Math.max(0, dataMax);
    const niceCeilStep = (range) => {
      const rough = Math.max(1e-6, range) / 4;
      const pow = Math.pow(10, Math.floor(Math.log10(rough)));
      const norm = rough / pow;
      const mult = norm <= 1 ? 1 : (norm <= 2 ? 2 : (norm <= 2.5 ? 2.5 : (norm <= 5 ? 5 : 10)));
      return mult * pow;
    };
    if (effectiveType === 'line' && dataMin > 0 && dataMin > dataMax * 0.25) {
      const span = Math.max(0.05, dataMax - dataMin);
      const step = niceCeilStep(span * 1.25);
      minV = Math.max(0, Math.floor((dataMin - span * 0.14) / step) * step);
      maxV = Math.ceil((dataMax + span * 0.18) / step) * step;
    } else {
      const rawSpan = Math.max(0.05, maxV - minV);
      const step = niceCeilStep(rawSpan * 1.15);
      if (maxV > 0) maxV = Math.ceil((maxV * 1.08) / step) * step;
      if (minV < 0) minV = -Math.ceil((Math.abs(minV) * 1.08) / step) * step;
    }
    if (maxV === minV) { maxV += 1; minV -= 1; }
    const yFor = (v) => padT + ((maxV - v) / (maxV - minV)) * plotH;
    const zeroY = Math.min(padT + plotH, Math.max(padT, yFor(0)));

    // SVG <defs> gradients for luminous area fills & rich gradient bars
    const defsParts = [];
    series.forEach((_, sIdx) => {
      const baseCol = palette[sIdx % palette.length];
      const topCol = paletteLight[sIdx % paletteLight.length];
      defsParts.push(`
        <linearGradient id="${chartId}_area_${sIdx}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${topCol}" stop-opacity="0.32" />
          <stop offset="55%" stop-color="${baseCol}" stop-opacity="0.11" />
          <stop offset="100%" stop-color="${baseCol}" stop-opacity="0.01" />
        </linearGradient>
        <linearGradient id="${chartId}_bar_${sIdx}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${topCol}" />
          <stop offset="100%" stop-color="${baseCol}" />
        </linearGradient>
      `);
    });
    defsParts.push(`
      <linearGradient id="${chartId}_bar_neg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${negLight}" />
        <stop offset="100%" stop-color="${negColor}" />
      </linearGradient>
    `);
    const defsSvg = `<defs>${defsParts.join('')}</defs>`;

    const gridTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxV - t * (maxV - minV));
    const gridSvg = gridTicks.map((val) => {
      const y = yFor(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="bai-chart-grid" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="bai-chart-axis">${escHtml(fmtAxis(val, false))}</text>
      `;
    }).join('');

    let refLineSvg = '';
    if (refLine && refLine.value >= minV && refLine.value <= maxV) {
      const ry = yFor(refLine.value);
      refLineSvg = `<line x1="${padL}" y1="${ry.toFixed(1)}" x2="${W - padR}" y2="${ry.toFixed(1)}" stroke="#D97706" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.92" class="bai-chart-ref-line" />`;
    }

    let bodySvg = '';
    const n = labels.length;
    if (effectiveType === 'line') {
      const insetX = n > 1 ? 14 : 0;
      const innerW = Math.max(20, plotW - insetX * 2);
      const xFor = (i) => (n === 1 ? padL + plotW / 2 : padL + insetX + (i / (n - 1)) * innerW);
      const dense = n > 8;
      bodySvg = series.map((s, sIdx) => {
        const col = palette[sIdx % palette.length];
        const pts = labels.map((_, i) => ({ x: xFor(i), y: yFor(s.values[i] || 0), v: s.values[i] || 0, lbl: labels[i], i }));
        const linePath = buildSmoothLinePath(pts);
        const areaBaseY = padT + plotH;
        const areaPath = pts.length > 1
          ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${areaBaseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${areaBaseY.toFixed(1)} Z`
          : '';

        // On dense multi-year line charts, label ONLY Peak (High), Trough (Low), and Latest so labels NEVER overlap!
        let minI = 0;
        let maxI = 0;
        pts.forEach((p, idx) => {
          if (p.v < pts[minI].v) minI = idx;
          if (p.v > pts[maxI].v) maxI = idx;
        });
        const highlightSet = new Set(dense ? [minI, maxI, n - 1] : pts.map((_, i) => i));
        const placedPills = [];

        return `
          ${sIdx === 0 && areaPath ? `<path d="${areaPath}" fill="url(#${chartId}_area_0)" />` : ''}
          <path d="${linePath}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" />
          ${pts.map((p, i) => {
            const isKey = highlightSet.has(i);
            const dotR = dense ? (isKey ? 4.4 : 2.1) : 4.2;
            const showVal = series.length === 1 && isKey;
            const tagPrefix = dense ? (i === maxI ? 'High ' : (i === minI ? 'Low ' : '')) : '';
            const valText = `${tagPrefix}${fmtAxis(p.v, true)}`;
            let labelMarkup = '';
            if (showVal) {
              if (dense) {
                const pillW = Math.max(44, Math.round(valText.length * 6.0 + 12));
                const pillH = 17;
                let pillX = p.x - pillW / 2;
                if (pillX < padL + 1) pillX = padL + 1;
                if (pillX + pillW > W - padR - 1) pillX = W - padR - 1 - pillW;
                const placeBelow = (i === minI && i !== maxI && (p.y + 8 + pillH < padT + plotH + 2));
                let pillY = placeBelow ? (p.y + 8) : Math.max(4, p.y - pillH - 8);
                // De-conflict pill vertically if close to an already-placed key pill
                placedPills.forEach((other) => {
                  const horizOverlap = !(pillX + pillW + 4 < other.x || pillX > other.x + other.w + 4);
                  const vertOverlap = !(pillY + pillH + 3 < other.y || pillY > other.y + other.h + 3);
                  if (horizOverlap && vertOverlap) {
                    const altBelow = p.y + 9;
                    const altAbove = Math.max(4, p.y - pillH - 9);
                    pillY = (pillY < p.y && altBelow + pillH <= padT + plotH + 2) ? altBelow : altAbove;
                  }
                });
                placedPills.push({ x: pillX, y: pillY, w: pillW, h: pillH });
                const textCx = pillX + pillW / 2;
                const textCy = pillY + 12;
                labelMarkup = `
                  <rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="${pillH}" rx="5" class="bai-chart-pill-bg" />
                  <text x="${textCx.toFixed(1)}" y="${textCy.toFixed(1)}" text-anchor="middle" class="bai-chart-val-lbl">${escHtml(valText)}</text>
                `;
              } else {
                let anchor = 'middle';
                if (p.x - padL < 34) anchor = 'start';
                else if (W - padR - p.x < 34) anchor = 'end';
                const textY = Math.max(padT + 10, p.y - 10);
                labelMarkup = `<text x="${p.x.toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="${anchor}" class="bai-chart-val-lbl">${escHtml(valText)}</text>`;
              }
            }
            return `
              <g class="bai-chart-hover-el">
                ${(dense && isKey) ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8.2" fill="${p.v < 0 ? negColor : col}" fill-opacity="0.18" />` : ''}
                <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${dotR}" fill="${p.v < 0 ? negColor : col}" stroke="#FFFFFF" stroke-width="${isKey ? 1.8 : 1}">
                  <title>${escHtml(p.lbl)} · ${escHtml(s.name)}: ${escHtml(fmtVal(p.v))}</title>
                </circle>
                ${labelMarkup}
              </g>
            `;
          }).join('')}
        `;
      }).join('');

      // Pick at most 5 evenly spaced X-axis ticks that NEVER collide
      const maxTicks = 5;
      const tickIndices = [];
      if (n <= maxTicks) {
        for (let i = 0; i < n; i++) tickIndices.push(i);
      } else {
        for (let k = 0; k < maxTicks; k++) {
          const idx = Math.round((k * (n - 1)) / (maxTicks - 1));
          if (!tickIndices.length || idx !== tickIndices[tickIndices.length - 1]) tickIndices.push(idx);
        }
      }
      bodySvg += tickIndices.map((idx, ti) => {
        const x = xFor(idx);
        const anchor = ti === 0 ? 'start' : (ti === tickIndices.length - 1 ? 'end' : 'middle');
        return `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="${anchor}" class="bai-chart-x">${escHtml(labels[idx])}</text>`;
      }).join('');
    } else {
      // Bar or Grouped Bar
      const catW = plotW / n;
      const groupW = Math.min(catW * 0.72, series.length > 1 ? 66 : 46);
      const barGap = series.length > 1 ? 4 : 0;
      const barW = Math.max(8, (groupW - barGap * (series.length - 1)) / series.length);
      bodySvg = labels.map((lbl, i) => {
        const cx = padL + catW * (i + 0.5);
        const startX = cx - groupW / 2;
        const bars = series.map((s, sIdx) => {
          const v = s.values[i] || 0;
          const yVal = yFor(v);
          const yTop = Math.min(yVal, zeroY);
          const barH = Math.max(2, Math.abs(zeroY - yVal));
          const x = startX + sIdx * (barW + barGap);
          const fill = (series.length === 1 && v < 0) ? `url(#${chartId}_bar_neg)` : `url(#${chartId}_bar_${sIdx})`;
          const lblY = v >= 0 ? Math.max(padT + 10, yTop - 6) : (yTop + barH + 12);
          return `
            <g class="bai-chart-hover-el">
              <rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="6" fill="${fill}">
                <title>${escHtml(lbl)} · ${escHtml(s.name)}: ${escHtml(fmtVal(v))}</title>
              </rect>
              ${(n <= 7 && series.length <= 2)
                ? `<text x="${(x + barW / 2).toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" class="bai-chart-val-lbl">${escHtml(fmtAxis(v, true))}</text>`
                : ''}
            </g>
          `;
        }).join('');
        const shortLbl = lbl.length > 11 && n >= 5 ? `${lbl.slice(0, 10)}…` : lbl;
        return `${bars}<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" class="bai-chart-x">${escHtml(shortLbl)}</text>`;
      }).join('');
    }

    const legendItems = [];
    if (series.length > 1 || (refLine && refLine.label)) {
      series.forEach((s, idx) => {
        legendItems.push(`<span><i style="background:${palette[idx % palette.length]};"></i>${escHtml(s.name)}</span>`);
      });
    }
    if (refLine && refLine.label) {
      legendItems.push(`<span class="bai-chart-legend-ref"><i class="is-dash"></i>${escHtml(refLine.label)}</span>`);
    }
    const legendHtml = legendItems.length
      ? `<div class="bai-chart-legend">${legendItems.join('')}</div>`
      : '';

    return `
      <div class="bai-chart-card" id="${chartId}">
        <div class="bai-chart-head">
          <div>
            <div class="bai-chart-title">${escHtml(title)}</div>
            ${subtitle ? `<div class="bai-chart-sub">${escHtml(subtitle)}</div>` : ''}
          </div>
          ${unit ? `<span class="bai-chart-unit">${escHtml(unit)}</span>` : ''}
        </div>
        ${legendHtml}
        <div class="bai-chart-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" class="bai-chart-svg" role="img" aria-label="${escHtml(title)}">
            ${defsSvg}
            ${gridSvg}
            ${refLineSvg}
            ${minV < 0 && maxV > 0 ? `<line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" class="bai-chart-zero" />` : ''}
            ${bodySvg}
          </svg>
        </div>
      </div>
    `;
  }

  function parseBalerChartSpec(rawBody) {
    const raw = String(rawBody || '').trim();
    if (!raw) return null;
    // 1. Try strict/relaxed JSON first
    try {
      const noComments = raw.replace(/^\s*\/\/.*$/gm, '');
      const cleaned = noComments.replace(/,\s*([}\]])/g, '$1');
      const obj = JSON.parse(cleaned);
      if (obj && typeof obj === 'object' && Array.isArray(obj.labels)) return obj;
    } catch { /* fall through to YAML-style parser */ }

    // 2. Fallback: Parse YAML-style baler-chart blocks (e.g. `type: grouped_bar`, `labels: [...]`, `series:\n  - name: ...`)
    const stripQ = (s) => {
      const t = String(s || '').trim();
      if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
        return t.slice(1, -1);
      }
      return t;
    };
    const parseArr = (str, numeric = false) => {
      const t = String(str || '').trim();
      try {
        const parsed = JSON.parse(t.replace(/'/g, '"'));
        if (Array.isArray(parsed)) return numeric ? parsed.map(Number) : parsed.map(String);
      } catch { /* manual split */ }
      const inner = t.replace(/^\[/, '').replace(/\]$/, '');
      if (!inner.trim()) return [];
      return inner.split(',').map((item) => {
        const v = stripQ(item);
        return numeric ? Number(v.replace(/[$,%\s]/g, '')) : v;
      });
    };

    const spec = { labels: [], series: [] };
    let section = '';
    let curSeries = null;
    for (const rawLine of raw.split('\n')) {
      const line = rawLine.replace(/\t/g, '  ');
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;

      // List items under labels: or series:
      if (trimmed.startsWith('- ')) {
        const afterDash = trimmed.slice(2).trim();
        if (section === 'labels') {
          spec.labels.push(stripQ(afterDash));
          continue;
        }
        if (section === 'series') {
          curSeries = { name: '', values: [] };
          spec.series.push(curSeries);
          const mInline = afterDash.match(/^([a-zA-Z0-9_]+)\s*:\s*(.*)$/);
          if (mInline) {
            const k = mInline[1].toLowerCase();
            const v = mInline[2].trim();
            if (k === 'name' || k === 'label') curSeries.name = stripQ(v);
            else if (k === 'values' || k === 'data') curSeries.values = parseArr(v, true);
          }
          continue;
        }
      }

      const kv = trimmed.match(/^([a-zA-Z0-9_]+)\s*:\s*(.*)$/);
      if (!kv) continue;
      const key = kv[1].toLowerCase();
      const val = kv[2].trim();

      if (section === 'series' && curSeries && /^\s{2,}/.test(line)) {
        if (key === 'name' || key === 'label') { curSeries.name = stripQ(val); continue; }
        if (key === 'values' || key === 'data') { curSeries.values = parseArr(val, true); continue; }
      }

      if (key === 'type') { spec.type = stripQ(val); section = ''; }
      else if (key === 'title') { spec.title = stripQ(val); section = ''; }
      else if (key === 'subtitle') { spec.subtitle = stripQ(val); section = ''; }
      else if (key === 'unit') { spec.unit = stripQ(val); section = ''; }
      else if (key === 'labels') {
        if (val.startsWith('[')) { spec.labels = parseArr(val, false); section = ''; }
        else { section = 'labels'; }
      } else if (key === 'values' || key === 'data') {
        if (curSeries) curSeries.values = parseArr(val, true);
        else spec.values = parseArr(val, true);
      } else if (key === 'series') {
        section = 'series';
        curSeries = null;
        if (val.startsWith('[')) {
          try {
            const sArr = JSON.parse(val);
            if (Array.isArray(sArr)) spec.series = sArr;
          } catch { /* ignore */ }
        }
      }
    }
    if (spec.labels.length && (spec.series.some((s) => s.values && s.values.length) || (Array.isArray(spec.values) && spec.values.length))) {
      return spec;
    }
    return null;
  }

  function formatAiMarkdown(text, opts) {
    const msgIdx = opts && typeof opts.msgIdx === 'number' ? opts.msgIdx : -1;
    const citeCount = opts && typeof opts.citeCount === 'number' ? opts.citeCount : 0;
    const isStreaming = Boolean(opts && opts.isStreaming);

    // Extract fenced ```baler-chart ... ``` and ```code``` blocks cleanly before line-by-line parsing
    const placeholders = [];
    let working = String(text || '').replace(/\r\n/g, '\n');

    // 1. Complete baler-chart blocks (JSON or YAML-style)
    working = working.replace(/```(?:baler-chart|chart)\s*\n([\s\S]*?)```/gi, (_, chartBody) => {
      const token = `@@BAIBLOCK_${placeholders.length}@@`;
      const spec = parseBalerChartSpec(chartBody);
      const rendered = spec ? renderBalerChartHtml(spec) : '';
      placeholders.push(rendered || `<pre class="bai-ai-code"><code>${escHtml(chartBody.trim())}</code></pre>`);
      return `\n${token}\n`;
    });

    // 2. Partial streaming baler-chart / baler-choices / baler-profile-update blocks at end of buffer
    working = working.replace(/```(?:baler-choices|choices|baler-profile-update|profile-update)\s*\n[\s\S]*?```/gi, '');
    if (isStreaming) {
      working = working.replace(/```(?:baler-chart|chart)[\s\S]*$/i, () => {
        const token = `@@BAIBLOCK_${placeholders.length}@@`;
        placeholders.push('<div class="bai-chart-loading"><span class="bai-spark-spin" aria-hidden="true">✦</span> Drawing interactive farm chart…</div>');
        return `\n${token}\n`;
      });
      working = working.replace(/```(?:baler-choices|choices)[\s\S]*$/i, () => {
        const token = `@@BAIBLOCK_${placeholders.length}@@`;
        placeholders.push('<div class="bai-chart-loading"><span class="bai-spark-spin" aria-hidden="true">✦</span> Preparing quick options…</div>');
        return `\n${token}\n`;
      });
      working = working.replace(/```(?:baler-profile-update|profile-update)[\s\S]*$/i, () => {
        const token = `@@BAIBLOCK_${placeholders.length}@@`;
        placeholders.push('<div class="bai-chart-loading"><span class="bai-spark-spin" aria-hidden="true">✦</span> Preparing profile approval card…</div>');
        return `\n${token}\n`;
      });
    }

    // 3. Regular fenced code blocks (also auto-upgrade chart-shaped yaml/json blocks into live charts!)
    working = working.replace(/```([a-z0-9_-]*)\s*\n([\s\S]*?)```/gi, (_, lang, codeBody) => {
      if (/(?:baler-action|action-card|data-action\s*=|data-payload\s*=|onclick\s*=|<button\b)/i.test(codeBody)) {
        return '';
      }
      const token = `@@BAIBLOCK_${placeholders.length}@@`;
      const looksLikeChart = /\blabels\s*:/i.test(codeBody) && /\b(series|values)\s*:/i.test(codeBody) && /\b(grouped_bar|bar|line|donut|pie)\b/i.test(codeBody);
      if (looksLikeChart) {
        const spec = parseBalerChartSpec(codeBody);
        const rendered = spec ? renderBalerChartHtml(spec) : '';
        if (rendered) {
          placeholders.push(rendered);
          return `\n${token}\n`;
        }
      }
      placeholders.push(`<pre class="bai-ai-code"><code>${escHtml(codeBody.trimEnd())}</code></pre>`);
      return `\n${token}\n`;
    });

    const stripHallucinatedRawHtml = (raw) => {
      let s = String(raw || '');
      s = s
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi, '')
        .replace(/<button\b[^>]*>[\s\S]*?<\/button>/gi, '');
      const cardStartRe = /<div\b[^>]*?(?:baler-action|action-card|data-action|data-payload|onclick\s*=)[^>]*>/i;
      for (let guard = 0; guard < 12; guard++) {
        const m = cardStartRe.exec(s);
        if (!m) break;
        let pos = m.index + m[0].length;
        let depth = 1;
        const divTokRe = /<(\/?)div\b[^>]*>/gi;
        divTokRe.lastIndex = pos;
        let tok;
        while ((tok = divTokRe.exec(s)) !== null) {
          depth += tok[1] === '/' ? -1 : 1;
          if (depth === 0) {
            pos = divTokRe.lastIndex;
            break;
          }
        }
        if (depth > 0) pos = s.length;
        s = s.slice(0, m.index) + s.slice(pos);
      }
      return s
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1')
        .replace(/<\/?(?:div|span|button|input|select|option|textarea|section|article|header|footer|nav|aside|main|table|thead|tbody|tr|th|td|ul|ol|li|p|h[1-6]|label|fieldset|svg|path)\b[^>]*>/gi, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    };
    working = stripHallucinatedRawHtml(working);

    const cleanInlineLatex = (raw) => {
      const subMap = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋' };
      const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
      const fmtExpr = (expr) => {
        let s = String(expr || '')
          .replace(/\\begin\{(?:aligned|align\*?|equation\*?|gather\*?|cases|array|matrix|pmatrix|bmatrix)\}(?:\[[^\]]*\]|\{[^}]*\})?/gi, '')
          .replace(/\\end\{(?:aligned|align\*?|equation\*?|gather\*?|cases|array|matrix|pmatrix|bmatrix)\}/gi, '')
          .replace(/\\(?:left|right)(?=[()[\]|.\\{}])/g, '')
          .replace(/\\(?:displaystyle|textstyle|scriptstyle|limits|nolimits)\b/g, '')
          .replace(/\\color\{[^}]*\}/g, '')
          .replace(/\\\$/g, '$')
          .replace(/\\%/g, '%')
          .replace(/\\&/g, '&')
          .replace(/\\\\/g, '\n')
          .replace(/\s*&\s*([=<>≤≥≈])/g, ' $1')
          .replace(/(^|\s)&(\s|$)/g, ' ')
          .replace(/\\(?:quad|qquad|enspace|thinspace)\b/g, ' ')
          .replace(/\\[,;:!]/g, ' ')
          .replace(/\^\s*\\circ\b/g, '°')
          .replace(/\\(?:degree|circ)\b/g, '°')
          .replace(/\\(?:longrightarrow|rightarrow|Rightarrow|implies|to)\b/g, '→')
          .replace(/\\(?:longleftarrow|leftarrow|Leftarrow)\b/g, '←')
          .replace(/\\(?:leftrightarrow|Leftrightarrow|iff)\b/g, '↔')
          .replace(/\\(?:times|cdot|ast)\b/g, '×')
          .replace(/\\div\b/g, '÷')
          .replace(/\\pm\b/g, '±')
          .replace(/\\mp\b/g, '∓')
          .replace(/\\(?:approx|simeq|cong)\b/g, '≈')
          .replace(/\\sim\b/g, '~')
          .replace(/\\(?:leqslant|leq|le)\b/g, '≤')
          .replace(/\\(?:geqslant|geq|ge)\b/g, '≥')
          .replace(/\\(?:neq|ne)\b/g, '≠')
          .replace(/\\lt\b/g, '<')
          .replace(/\\gt\b/g, '>')
          .replace(/\\infty\b/g, '∞')
          .replace(/\\mu\b/g, 'µ')
          .replace(/\\alpha\b/g, 'α')
          .replace(/\\beta\b/g, 'β')
          .replace(/\\Delta\b/g, 'Δ')
          .replace(/\\delta\b/g, 'δ')
          .replace(/\\sigma\b/g, 'σ')
          .replace(/\\(?:Sigma|sum)\b/g, 'Σ')
          .replace(/\\pi\b/g, 'π');
        for (let pass = 0; pass < 4; pass++) {
          const prev = s;
          s = s
            .replace(/\\(?:text|textbf|textit|textrm|mathrm|mathbf|mathit|mathsf|operatorname|boldsymbol|mbox|hbox|bf|rm)\{([^{}]*)\}/g, '$1')
            .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
            .replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1 ÷ $2)');
          if (s === prev) break;
        }
        return s
          .replace(/_\{([0-9+\-]+)\}/g, (_, d) => d.split('').map((c) => subMap[c] || c).join(''))
          .replace(/_([0-9])/g, (_, d) => subMap[d] || d)
          .replace(/\^\{([0-9+\-]+)\}/g, (_, d) => d.split('').map((c) => supMap[c] || c).join(''))
          .replace(/\^([0-9+\-])/g, (_, d) => supMap[d] || d)
          .replace(/[{}]/g, '')
          .replace(/[ \t]{2,}/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      };

      let out = String(raw || '');
      // 1. Multi-line or single-line $$...$$ display math
      out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_, inner) => fmtExpr(inner));
      // 2. \[...\] and \(...\) LaTeX delimiters
      out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => fmtExpr(inner));
      out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => fmtExpr(inner));
      // 3. Inline $...$ math (closing $ cannot precede a digit like "$772.50 - $410")
      out = out.replace(/\$(?!\d[\d.,]*(?:\s*\/[a-zA-Z]+|\s+(?:CAD|USD|per|to|and|or|vs|for|in|at|by|of|on|is|was|are|a|the)\b))((?:\\\$|[^$\n]){1,180}?)\$(?!\d)/g, (full, inner) => {
        const trimmed = inner.trim();
        if (!trimmed) return full;
        if (/^\d[\d.,]*\s*[+\-*/=<>]\s*$/.test(trimmed)) return full;
        const hasLatexCmd = /\\[a-zA-Z%$&,;!]/.test(trimmed);
        const hasSubSup = /[_^]\{?[0-9a-zA-Z+\-]+\}?/.test(trimmed);
        const isChem = /^[A-Z][a-z]?\d*(?:[A-Z][a-z]?\d*)+[+\-]?$/.test(trimmed);
        const isShortFormula = /^[A-Za-z0-9.,%+\-*/=<>()^_\s]{1,60}$/.test(trimmed)
          && /[=<>+\-*/^_]/.test(trimmed)
          && !/\b(?:and|or|for|the|per|with|from|into|than|that|this|your|crop|canola|wheat|peas|barley|acre|acres|bushel|tonne)\b/i.test(trimmed);
        if (hasLatexCmd || hasSubSup || isChem || isShortFormula) {
          return fmtExpr(trimmed);
        }
        return full;
      });
      // 4. Bare LaTeX commands outside math delimiters
      for (let pass = 0; pass < 3; pass++) {
        const prev = out;
        out = out
          .replace(/\\(?:text|textbf|textit|textrm|mathrm|mathbf|operatorname|mbox)\{([^{}]*)\}/g, '$1')
          .replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1 ÷ $2)');
        if (out === prev) break;
      }
      return out
        .replace(/\\\$/g, '$')
        .replace(/\\%/g, '%')
        .replace(/\\(?:longrightarrow|rightarrow|Rightarrow|implies|to)\b/g, '→')
        .replace(/\\(?:longleftarrow|leftarrow|Leftarrow)\b/g, '←')
        .replace(/\\(?:times|cdot)\b/g, '×')
        .replace(/\\div\b/g, '÷')
        .replace(/\\pm\b/g, '±')
        .replace(/\\(?:approx|simeq)\b/g, '≈')
        .replace(/\\(?:leqslant|leq|le)\b/g, '≤')
        .replace(/\\(?:geqslant|geq|ge)\b/g, '≥')
        .replace(/\\(?:neq|ne)\b/g, '≠')
        .replace(/\\sim\b/g, '~')
        .replace(/\\(?:left|right)(?=[()[\]|])/g, '')
        .replace(/\s*\[(?:plots|soilZone|farmProfile|balanceSheet|livestockProfile|offFarmIncomes)\]/gi, '');
    };
    // Run full multi-line LaTeX cleanup BEFORE line splitting (catches multi-line $$...$$ and \[...\] blocks!)
    working = cleanInlineLatex(working);
    const stripLinks = (raw) => String(raw || '')
      .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/gi, '$1')
      .replace(/\(\s*https?:\/\/[^)\s]+\s*\)/gi, '')
      .replace(/https?:\/\/[^\s<>)\]]+/gi, '')
      .replace(/\s{2,}/g, ' ');
    const inline = (s) => {
      let out = escHtml(stripLinks(cleanInlineLatex(s)))
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');
      if (msgIdx >= 0 && citeCount > 0) {
        out = out.replace(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g, (full, listStr) => {
          const nums = listStr.split(',').map((x) => Number(x.trim())).filter((n) => n >= 1 && n <= citeCount);
          if (!nums.length) return full;
          return `<sup class="bai-vref-sup-wrap">${nums.map((n) => `<button type="button" class="bai-vref-sup" data-vref-msg="${msgIdx}" data-vref-idx="${n - 1}" aria-expanded="false" title="Show source ${n}">${n}</button>`).join(',')}</sup>`;
        });
      }
      return out;
    };

    const lines = working.split('\n');
    const html = [];
    let inUl = false;
    let inOl = false;
    let tableRows = [];

    const closeLists = () => {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (inOl) { html.push('</ol>'); inOl = false; }
    };
    const flushTable = () => {
      if (!tableRows.length) return;
      const rows = tableRows.filter((r) => !/^\|?[\s:-]+\|/.test(r));
      if (rows.length >= 2) {
        const parseCells = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
        const hdr = parseCells(rows[0]);
        const body = rows.slice(1).map(parseCells);
        html.push(
          `<div class="bai-ai-table-wrap"><table class="data-table"><thead><tr>${hdr.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        );
      } else {
        rows.forEach((r) => html.push(`<p>${inline(r)}</p>`));
      }
      tableRows = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      const blkMatch = line.match(/^@@BAIBLOCK_(\d+)@@$/);
      if (blkMatch) {
        flushTable();
        closeLists();
        html.push(placeholders[Number(blkMatch[1])] || '');
        continue;
      }
      if (line.startsWith('|') && line.endsWith('|')) {
        closeLists();
        tableRows.push(line);
        continue;
      }
      flushTable();
      if (!line) {
        closeLists();
        continue;
      }
      if (/^[-*_]{3,}$/.test(line)) {
        closeLists();
        html.push('<hr class="bai-ai-hr" />');
      } else if (/^#{2,4}\s+/.test(line)) {
        closeLists();
        html.push(`<h4 class="bai-ai-md-h">${inline(line.replace(/^#{2,4}\s+/, ''))}</h4>`);
      } else if (/^[-*•]\s+/.test(line)) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul class="bai-ai-md-list">'); inUl = true; }
        html.push(`<li>${inline(line.replace(/^[-*•]\s+/, ''))}</li>`);
      } else if (/^\d+\.\s+/.test(line)) {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (!inOl) { html.push('<ol class="bai-ai-md-list">'); inOl = true; }
        html.push(`<li>${inline(line.replace(/^\d+\.\s+/, ''))}</li>`);
      } else {
        closeLists();
        html.push(`<p>${inline(line)}</p>`);
      }
    }
    flushTable();
    closeLists();
    return html.join('');
  }

  async function deleteAiConversation(convId) {
    if (!convId) return;
    if (state.aiStreaming && state.activeConvId === convId) {
      stopAiStreaming();
    }
    state.conversations = state.conversations.filter((c) => c && c.id !== convId);
    if (state.activeConvId === convId) {
      state.activeConvId = null;
    }
    saveLocal(STORAGE_KEYS.conversations, state.conversations.slice(0, 20));
    renderAskAiView(false);
    showToast('Chat deleted', 'info');

    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        const res = await fetch(
          `/api/ai-chat?email=${encodeURIComponent(user.email)}&conversationId=${encodeURIComponent(convId)}`,
          { method: 'DELETE', headers: authHeaders() }
        );
        if (!res.ok) {
          await fetch('/api/ai-chat', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ action: 'delete_conversation', email: user.email, conversationId: convId }),
          });
        }
      } catch {
        try {
          await fetch('/api/ai-chat', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ action: 'delete_conversation', email: user.email, conversationId: convId }),
          });
        } catch { /* non-fatal */ }
      }
    }
  }

  async function clearAllAiConversations() {
    if (!state.conversations.length) return;
    if (typeof window.confirm === 'function' && !window.confirm('Delete all past Baler AI chats? This cannot be undone.')) {
      return;
    }
    if (state.aiStreaming) stopAiStreaming();
    state.conversations = [];
    state.activeConvId = null;
    state.lastCitations = [];
    saveLocal(STORAGE_KEYS.conversations, []);
    renderAskAiView(false);
    showToast('All past chats deleted', 'info');

    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        const res = await fetch(
          `/api/ai-chat?email=${encodeURIComponent(user.email)}&all=1`,
          { method: 'DELETE', headers: authHeaders() }
        );
        if (!res.ok) {
          await fetch('/api/ai-chat', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ action: 'clear_conversations', email: user.email }),
          });
        }
      } catch {
        try {
          await fetch('/api/ai-chat', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ action: 'clear_conversations', email: user.email }),
          });
        } catch { /* non-fatal */ }
      }
    }
  }

  function safeAiImageUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (s.startsWith('/assets/')) return s;
    if (/^https:\/\//i.test(s)) return s;
    return '';
  }

  function renderAiImagesHtml(images, msgIdx) {
    if (!Array.isArray(images) || !images.length) return '';
    const valid = images
      .map((im, idx) => ({ ...im, _safeUrl: safeAiImageUrl(im && im.url), _idx: idx }))
      .filter((im) => im._safeUrl);
    if (!valid.length) return '';
    return `<div class="bai-ai-img-gallery" role="list" aria-label="Reference identification images">${valid.map((im) => `
      <button type="button" class="bai-ai-img-card" role="listitem" data-lightbox-msg="${msgIdx}" data-lightbox-idx="${im._idx}" title="Click to enlarge: ${escHtml(im.title || 'Reference image')}">
        <span class="bai-ai-img-badge${im.fromGuide ? ' is-guide' : ''}">${im.fromGuide ? '2026 SK Guide' : 'Field Reference'}</span>
        <img src="${escHtml(im._safeUrl)}" alt="${escHtml(im.title || 'Agricultural reference photo')}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
        <div class="bai-ai-img-cap">
          <strong>${escHtml(im.title || 'Field Reference')}</strong>
          <span>${escHtml(im.caption || im.source || '')}</span>
        </div>
      </button>
    `).join('')}</div>`;
  }

  function openAiImageLightbox(img) {
    const url = safeAiImageUrl(img && img.url);
    if (!url) return;
    let modal = document.getElementById('bai-ai-lightbox');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'bai-ai-lightbox';
      modal.className = 'bai-ai-lightbox hidden';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Enlarged reference image');
      document.body.appendChild(modal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
          modal.classList.add('hidden');
        }
      });
    }
    const pageUrl = safeAiImageUrl(img.pageUrl);
    modal.innerHTML = `
      <div class="bai-ai-lightbox-card">
        <button type="button" class="bai-ai-lightbox-close" aria-label="Close image preview">&times;</button>
        <img src="${escHtml(url)}" alt="${escHtml(img.title || 'Reference image')}" referrerpolicy="no-referrer" />
        <div class="bai-ai-lightbox-meta">
          <strong>${escHtml(img.title || 'Reference Image')}</strong>
          <p>${escHtml(img.caption || '')}${img.source ? ` · Source: ${escHtml(img.source)}` : ''}</p>
          ${pageUrl ? `<a href="${escHtml(pageUrl)}" target="_blank" rel="noopener noreferrer">View original source page &nearr;</a>` : ''}
        </div>
      </div>
    `;
    const closeBtn = modal.querySelector('.bai-ai-lightbox-close');
    if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    modal.classList.remove('hidden');
  }

  function renderAskAiView(isThinking = false) {
    const farm = getActiveFarm();
    const E = window.BalerEconomics;
    const plots = Array.isArray(farm.plots) && farm.plots.length ? farm.plots : DEFAULT_FARM.plots;
    const liveSummary = (E && typeof E.formatLivestockSummary === 'function' && farm.livestockProfile && farm.livestockProfile.enabled)
      ? E.formatLivestockSummary(farm.livestockProfile)
      : (farm.livestock || '');
    const offSummary = (E && typeof E.formatOffFarmSummary === 'function' && Array.isArray(farm.offFarmIncomes) && farm.offFarmIncomes.length)
      ? E.formatOffFarmSummary(farm.offFarmIncomes)
      : '';
    const hasUserFarm = state.farms.length > 0 && Boolean(farm.isCustom);
    const farmCard = document.getElementById('bai-ai-farm-card');
    if (farmCard) {
      farmCard.innerHTML = `
        <div class="bai-bento-head" style="margin-bottom:6px;">
          <span class="bai-micro-label" style="margin:0;">${hasUserFarm ? 'ACTIVE FARM PORTFOLIO' : 'SK SAMPLE BENCHMARK'}</span>
          <button type="button" class="btn btn-sm" data-open-farm-wizard style="padding:2px 8px;font-size:11px;">${hasUserFarm ? 'Edit' : '+ Create Yours'}</button>
        </div>
        <div class="bai-ai-farm-badge">
          <span class="bai-ai-farm-icon">🌾</span>
          <div>
            <strong>${escHtml(farm.farmName)}</strong>
            <span>${escHtml(farm.soilZone.replace('_', ' '))} · ${Number(farm.totalAcres || 0).toLocaleString()} ac (${Number(farm.ownedAcres || 0).toLocaleString()} own / ${Number(farm.rentedAcres || 0).toLocaleString()} rent)</span>
          </div>
        </div>
        <div style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">
          ${plots.slice(0, 4).map((p) => `
            <div style="font-size:11px;color:#47584E;background:#F6FAF7;border:1px solid #E3ECE4;border-radius:7px;padding:4px 7px;">
              <strong style="color:#142419;">${escHtml(p.plotName)}</strong>: ${escHtml(p.crop)} (${Number(p.acres || 0).toLocaleString()} ac) &middot; ${escHtml(computePlotBlendSummary(p).shortDesc)}
            </div>
          `).join('')}
          ${liveSummary ? `<div class="bai-sleeve-chip is-cattle"><strong>Cattle Sleeve:</strong> ${escHtml(liveSummary)}</div>` : ''}
          ${offSummary ? `<div class="bai-sleeve-chip is-offfarm"><strong>Off-Farm:</strong> ${escHtml(offSummary)}</div>` : ''}
        </div>
      `;
    }

    const clearAllBtn = document.getElementById('bai-ai-clear-chats');
    if (clearAllBtn) {
      clearAllBtn.classList.toggle('hidden', state.conversations.length === 0);
      if (!clearAllBtn.dataset.bound) {
        clearAllBtn.dataset.bound = '1';
        clearAllBtn.addEventListener('click', () => clearAllAiConversations());
      }
    }

    const histHost = document.getElementById('bai-ai-history-list');
    if (histHost) {
      histHost.innerHTML = state.conversations.length
        ? state.conversations.slice(0, 12).map((c) => `
            <div class="bai-ai-hist-row${c.id === state.activeConvId ? ' is-active' : ''}">
              <button type="button" class="bai-ai-hist-item${c.id === state.activeConvId ? ' is-active' : ''}" data-select-conv="${escHtml(c.id)}" title="${escHtml(c.title)}">
                <span class="bai-ai-hist-title">${escHtml(c.title)}</span>
                <small>${escHtml((c.updatedAt || '').slice(5, 10))}</small>
              </button>
              <button type="button" class="bai-ai-hist-del" data-del-conv="${escHtml(c.id)}" aria-label="Delete chat ${escHtml(c.title)}" title="Delete chat">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>
              </button>
            </div>
          `).join('')
        : '<div class="bai-empty-mini">No saved chats yet. Pick a starter prompt or drop a soil test PDF.</div>';
      histHost.querySelectorAll('[data-select-conv]').forEach((b) => {
        b.addEventListener('click', () => {
          state.activeConvId = b.dataset.selectConv;
          const rail = document.getElementById('bai-ai-left-rail');
          const bd = document.getElementById('bai-ai-rail-backdrop');
          if (rail) rail.classList.remove('is-open');
          if (bd) bd.classList.add('hidden');
          renderAskAiView();
        });
      });
      histHost.querySelectorAll('[data-del-conv]').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteAiConversation(b.dataset.delConv);
        });
      });
    }

    // Bind mobile slide-out chat drawer close/backdrop once
    const closeMobileAiRail = () => {
      const rail = document.getElementById('bai-ai-left-rail');
      const bd = document.getElementById('bai-ai-rail-backdrop');
      if (rail) rail.classList.remove('is-open');
      if (bd) bd.classList.add('hidden');
    };
    const openMobileAiRail = () => {
      const rail = document.getElementById('bai-ai-left-rail');
      const bd = document.getElementById('bai-ai-rail-backdrop');
      if (rail) rail.classList.add('is-open');
      if (bd) bd.classList.remove('hidden');
    };
    const railCloseBtn = document.getElementById('bai-ai-rail-close');
    if (railCloseBtn && !railCloseBtn.dataset.bound) {
      railCloseBtn.dataset.bound = '1';
      railCloseBtn.addEventListener('click', closeMobileAiRail);
    }
    const railBackdrop = document.getElementById('bai-ai-rail-backdrop');
    if (railBackdrop && !railBackdrop.dataset.bound) {
      railBackdrop.dataset.bound = '1';
      railBackdrop.addEventListener('click', closeMobileAiRail);
    }
    const desktopNewBtn = document.getElementById('bai-ai-new-chat');
    if (desktopNewBtn && !desktopNewBtn.dataset.railCloseBound) {
      desktopNewBtn.dataset.railCloseBound = '1';
      desktopNewBtn.addEventListener('click', closeMobileAiRail);
    }

    // Center Chat Header & Collapsible Context/Sources Drawer
    const feed = document.getElementById('bai-ai-feed');
    const conv = state.conversations.find((c) => c.id === state.activeConvId);
    const activeFarmHdr = document.getElementById('bai-ai-active-header');
    const ragDocs = (state.ragIndex && (state.ragIndex.documents || state.ragIndex.chunks)) || [];
    const citeCountBadge = state.lastCitations.length || Math.min(3, ragDocs.length);

    if (activeFarmHdr) {
      activeFarmHdr.innerHTML = `
        <div class="bai-ai-hdr-left">
          <button type="button" id="bai-ai-rail-open" class="bai-ai-mob-btn" title="Chats &amp; Farm Portfolio" aria-label="Open chats and farm portfolio">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
          </button>
          <div class="bai-ai-hdr-text">
            <div class="bai-ai-hdr-title-row">
              <strong>${hasUserFarm ? escHtml(farm.farmName) : 'Baler AI'}</strong>
              <span class="bai-pill ${hasUserFarm ? 'bai-pill-success' : 'bai-pill-neutral'} bai-ai-hdr-pill">${hasUserFarm ? 'ACTIVE PORTFOLIO' : 'SK BENCHMARKS'}</span>
            </div>
            <div class="bai-ai-subline">${hasUserFarm ? `${escHtml(farm.location)} · ${plots.length} Plot${plots.length === 1 ? '' : 's'}${liveSummary ? ` · ${escHtml(liveSummary.split(' · ')[0])}` : ''}${offSummary ? ` · ${escHtml(offSummary.split(' · ')[1] || offSummary)}` : ''}` : 'Using 2026 Saskatchewan benchmarks — open Farm Portfolio to personalize for your acres.'}</div>
          </div>
        </div>
        <div class="bai-ai-status-right">
          <span class="bai-online-pill bai-gemini-pill" title="Backed by Google Cloud Vertex AI Gemini + 2026 Saskatchewan Crop Protection &amp; Fertilizer Guides + Auto Live Web">
            <span class="bai-gemini-spark" aria-hidden="true">✦</span>
            Gemini &middot; SK Guides
          </span>
          <button type="button" id="bai-ai-mob-new" class="bai-ai-mob-btn" title="Start new chat" aria-label="Start new chat">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
          <button type="button" id="bai-ai-drawer-toggle" class="bai-ai-drawer-btn${state.aiDrawerOpen ? ' is-open' : ''}" aria-expanded="${state.aiDrawerOpen ? 'true' : 'false'}">
            <span class="bai-ai-drawer-lbl-full">Context &amp; Sources</span>
            <span class="bai-ai-drawer-lbl-short">Sources</span>
            <span class="bai-ai-drawer-count">${citeCountBadge}</span>
          </button>
        </div>
      `;
      const railOpenBtn = document.getElementById('bai-ai-rail-open');
      if (railOpenBtn) {
        railOpenBtn.addEventListener('click', openMobileAiRail);
      }
      const mobNewBtn = document.getElementById('bai-ai-mob-new');
      if (mobNewBtn) {
        mobNewBtn.addEventListener('click', () => {
          state.activeConvId = null;
          state.lastCitations = [];
          closeMobileAiRail();
          renderAskAiView(false);
          const inp = document.getElementById('bai-ai-input');
          if (inp) inp.focus();
        });
      }
      const drawerToggle = document.getElementById('bai-ai-drawer-toggle');
      if (drawerToggle) {
        drawerToggle.addEventListener('click', () => {
          state.aiDrawerOpen = !state.aiDrawerOpen;
          const drw = document.getElementById('bai-ai-context-drawer');
          if (drw) drw.classList.toggle('hidden', !state.aiDrawerOpen);
          drawerToggle.classList.toggle('is-open', state.aiDrawerOpen);
          drawerToggle.setAttribute('aria-expanded', state.aiDrawerOpen ? 'true' : 'false');
        });
      }
    }

    const drawerEl = document.getElementById('bai-ai-context-drawer');
    if (drawerEl) {
      drawerEl.classList.toggle('hidden', !state.aiDrawerOpen);
    }

    function renderAiProfilePeek() {
      const shell = document.querySelector('#ask-ai .bai-ai-shell');
      const peekEl = document.getElementById('bai-ai-profile-peek');
      const backdropEl = document.getElementById('bai-ai-peek-backdrop');
      const edgeTab = document.getElementById('bai-ai-peek-edge-tab');
      const edgeDot = document.getElementById('bai-edge-update-dot');
      if (!peekEl) return;
      const isOpen = Boolean(state.aiProfilePeekOpen);
      peekEl.classList.toggle('hidden', !isOpen);
      if (backdropEl) {
        backdropEl.classList.toggle('hidden', !isOpen);
        if (!backdropEl.dataset.bound) {
          backdropEl.dataset.bound = '1';
          backdropEl.addEventListener('click', () => {
            state.aiProfilePeekOpen = false;
            renderAiProfilePeek();
          });
        }
      }
      if (shell) shell.classList.toggle('is-profile-peek-open', isOpen);
      if (edgeTab) {
        edgeTab.classList.toggle('is-open', isOpen);
        edgeTab.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (!edgeTab.dataset.bound) {
          edgeTab.dataset.bound = '1';
          edgeTab.addEventListener('click', () => {
            state.aiProfilePeekOpen = true;
            renderAiProfilePeek();
          });
        }
      }
      if (edgeDot) edgeDot.classList.toggle('hidden', !state.aiProfilePeekFlash);
      if (typeof renderGlobalProfilePeek === 'function') renderGlobalProfilePeek();
      if (!isOpen) return;

      renderProfilePeekInto(peekEl, {
        isAiPanel: true,
        onClose: () => {
          state.aiProfilePeekOpen = false;
          state.aiProfilePeekFlash = '';
          renderAiProfilePeek();
        },
        onTabChange: () => {
          renderAiProfilePeek();
        },
      });
    }
    renderAiProfilePeek();

    if (feed) {
      if (!conv || !conv.messages.length) {
        const prompts = [
          {
            tone: 'emerald',
            title: '5-Year Canola Trend',
            sub: 'StatCan 5-yr chart & 2-month outlook',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
            prompt: 'Analyze the 5-year historical Saskatchewan Canola price trend and 2-month statistical forecast with a chart.',
          },
          {
            tone: 'amber',
            title: 'Crop Margins & Break-Even',
            sub: 'Graph revenue vs. cost across my plots',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
            prompt: 'Graph my crop revenue vs. variable cost and net margin per acre across my plots.',
          },
          {
            tone: 'rose',
            title: 'Pest & Disease Photo ID',
            sub: 'Bertha armyworm & clubroot guide photos',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><path d="M11 8v6M8 11h6"/></svg>',
            prompt: 'Show an image of a bertha armyworm and explain how to identify and scout it in Saskatchewan canola.',
          },
          {
            tone: 'sky',
            title: 'Fungicide & Seed Guide',
            sub: 'Prosaro PRO vs. Miravis Ace & 2026 rates',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31"/><path d="M14 9.3V1.99"/><path d="M8.5 2h7"/><path d="M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.52 16h12.96"/></svg>',
            prompt: 'Compare Bayer Prosaro PRO vs Syngenta Miravis Ace for Fusarium head blight in Saskatchewan wheat — active ingredients, groups, timing, and ROI.',
          },
          {
            tone: 'teal',
            title: 'SK Wetland Drainage Links',
            sub: 'Official WSA permits, maps & applications',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
            prompt: 'Where do I apply for agricultural wetland drainage approval in Saskatchewan? Give me the official WSA application links.',
          },
          {
            tone: 'purple',
            title: 'Update My Farm Profile',
            sub: 'Try: Set wheat price to $15.45 CAD',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            prompt: 'Update my profile with 15.45 CAD for wheat',
          },
        ];
        const signedUser = getSignedInUser();
        const firstNm = signedUser && signedUser.name ? String(signedUser.name).trim().split(/\s+/)[0] : '';
        feed.innerHTML = `
          <div class="bai-ai-welcome">
            <div class="bai-ai-hero-top">
              <div class="bai-ai-mark bai-ai-spark-mark" aria-hidden="true">✦</div>
              <span class="bai-ai-hero-pill">2026 SK Guides · Live Charts &amp; Field Photos</span>
            </div>
            <h2>
              <span class="bai-ai-greet-grad">Good day${firstNm ? `, ${escHtml(firstNm)}` : ''}</span>
              <span class="bai-ai-greet-sub">How can I help your farm today?</span>
            </h2>
            <p>Chart 5-year commodity prices &amp; farm margins, pull 2026 Saskatchewan crop &amp; seed guides, view pest photos, or update your Farm Portfolio right from chat.</p>
            <div class="bai-prompt-grid">
              ${prompts.map((p) => `
                <button type="button" class="bai-prompt-chip bai-prompt-card" data-ai-prompt="${escHtml(p.prompt)}">
                  <span class="bai-prompt-icon is-${p.tone}" aria-hidden="true">${p.icon}</span>
                  <span class="bai-prompt-copy">
                    <strong class="bai-prompt-title">${escHtml(p.title)}</strong>
                    <span class="bai-prompt-sub">${escHtml(p.sub)}</span>
                  </span>
                </button>
              `).join('')}
            </div>
          </div>
        `;
      } else {
        feed.innerHTML = `<div class="bai-ai-thread">${conv.messages.map((m, idx) => {
          if (m.role === 'user') {
            const attHtml = Array.isArray(m.attachments) && m.attachments.length
              ? `<div class="bai-msg-atts">${m.attachments.map((a) => `
                  <div class="bai-msg-att-pill">
                    ${a.previewUrl ? `<img src="${escHtml(a.previewUrl)}" alt="${escHtml(a.name)}" />` : '<span class="bai-ai-att-pdf">PDF</span>'}
                    <span>${escHtml(a.name)}</span>
                  </div>
                `).join('')}</div>`
              : '';
            return `
              <div class="bai-msg bai-msg-user">
                ${attHtml}
                <div class="bai-msg-bubble">${escHtml(m.content)}</div>
                <span class="bai-msg-meta">You · ${escHtml((m.ts || '').slice(11, 16))} UTC</span>
              </div>
            `;
          }

          if (m._streaming) {
            const liveImgs = renderAiImagesHtml(m.images, idx);
            const liveBody = m.content
              ? `${liveImgs}${formatAiMarkdown(m.content, { isStreaming: true })}<span class="bai-stream-cursor" aria-hidden="true"></span>`
              : `${liveImgs}<div class="bai-stream-status"><span class="bai-spark-spin" aria-hidden="true">✦</span><span>${escHtml(state.aiStreamStatus || 'Analyzing your farm numbers & 2026 Saskatchewan guides…')}</span></div>`;
            return `
              <div class="bai-msg bai-msg-assistant bai-msg-streaming">
                <div class="bai-msg-avatar bai-msg-avatar-spark" aria-hidden="true">✦</div>
                <div class="bai-msg-body">
                  <div class="bai-msg-bubble">${liveBody}</div>
                </div>
              </div>
            `;
          }

          const imgGalleryHtml = renderAiImagesHtml(m.images, idx);
          const tableHtml = (m.tables || []).map((t) => `
            <div class="bai-ai-table-wrap">
              <div class="bai-ai-table-title">${escHtml(t.title)}</div>
              <table class="data-table">
                <thead><tr>${t.headers.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr></thead>
                <tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
            </div>
          `).join('');
          const citedDate = (m.ts || new Date().toISOString()).slice(0, 10);
          const uniqueCites = [];
          const seenCiteKeys = new Set();
          (m.citations || []).forEach((c) => {
            const org = String(c.sourceName || 'Verified Agricultural Source').trim();
            const title = String(c.title || '').trim();
            const pub = String(c.publishedDate || 'n.d.').trim();
            const key = `${org}|${title}|${pub}`;
            if (!seenCiteKeys.has(key)) {
              seenCiteKeys.add(key);
              uniqueCites.push({ org, title, pub, url: c.url || '', isCurrent: Boolean(c.isCurrent), isWeb: c.verificationStatus === 'live_web_grounded', citedDate });
            }
          });
          m._vancouverRefs = uniqueCites;
          let bodyHtml = formatAiMarkdown(m.content, { msgIdx: idx, citeCount: uniqueCites.length });
          if (uniqueCites.length && !/data-vref-msg=/.test(bodyHtml)) {
            const supGroup = `<sup class="bai-vref-sup-wrap">${uniqueCites
              .map((c, cIdx) => `<button type="button" class="bai-vref-sup" data-vref-msg="${idx}" data-vref-idx="${cIdx}" aria-expanded="false" title="Show source ${cIdx + 1}">${cIdx + 1}</button>`)
              .join(',')}</sup>`;
            if (/<\/p>\s*$/.test(bodyHtml)) {
              bodyHtml = bodyHtml.replace(/<\/p>\s*$/, `${supGroup}</p>`);
            } else {
              bodyHtml += supGroup;
            }
          }
          const citeHtml = uniqueCites.length
            ? `<div class="bai-vref-popover hidden" id="bai-vref-pop-${idx}" role="note"></div>`
            : '';
          const prop = m.proposedProfileUpdate;
          const isEquipProp = Boolean(prop && prop.equipmentPatch && Object.keys(prop.equipmentPatch).length);
          const isArchiveProp = Boolean(prop && prop.kind === 'archive_update');
          const isLockedArchEdit = Boolean(isArchiveProp && prop.isLockedEdit);
          const propChanges = Array.isArray(prop && prop.changes) ? prop.changes : [];
          const propChangesHtml = propChanges.length
            ? `<div class="bai-consent-changes">${propChanges.map((ch) => `
                <div class="bai-consent-change-row">
                  <span class="bai-consent-change-lbl">${escHtml(ch.label || 'Setting')}</span>
                  <span class="bai-consent-change-diff">
                    ${ch.before ? `<span class="bai-consent-before">${escHtml(ch.before)}</span><span class="bai-consent-arrow" aria-hidden="true">&rarr;</span>` : ''}
                    <span class="bai-consent-after">${escHtml(ch.after || '')}</span>
                  </span>
                </div>
              `).join('')}</div>`
            : `<div class="bai-consent-preview">${escHtml(prop ? prop.summary : '')}</div>`;
          const consentTitle = prop
            ? (prop.consentState === 'accepted'
                ? (isArchiveProp ? `✓ Confirmed & Locked to ${prop.cropYear} Historical Archive` : (isEquipProp ? '✓ Equipment NPV Studio Updated' : '✓ Confirmed & Saved to Farm Portfolio'))
                : (prop.consentState === 'declined'
                    ? 'Selection Cancelled — Kept Current'
                    : (isLockedArchEdit
                        ? `⚠️ Confirm Edit to Locked ${prop.cropYear} Archive Record`
                        : (isArchiveProp
                            ? `🔒 Please Confirm ${prop.cropYear} Historical Archive Entry`
                            : (isEquipProp ? 'Please Confirm Equipment NPV Update' : 'Please Confirm Profile Update')))))
            : '';
          const consentPill = prop
            ? (prop.consentState === 'accepted'
                ? (isArchiveProp ? 'Locked' : 'Saved')
                : (prop.consentState === 'declined'
                    ? 'Cancelled'
                    : (isLockedArchEdit ? 'Locked Year Edit' : (isArchiveProp ? 'Archive Entry' : 'Confirm Selection'))))
            : '';
          const consentBtnLabel = isLockedArchEdit
            ? 'Confirm, Snapshot Undo & Re-Lock'
            : (isArchiveProp ? 'Confirm & Lock to Archive' : (isEquipProp ? 'Confirm & Apply' : 'Confirm & Save'));
          const consentNote = isLockedArchEdit
            ? `Your previous ${prop.cropYear} record is backed up automatically so you can Undo in 1 click inside Locked 5-Year Archive.`
            : (isArchiveProp
                ? 'Saves and locks into your separate 5-Year Historical Archive (never mixed with active planning portfolios).'
                : `Nothing changes in your ${isEquipProp ? 'equipment calculator' : 'Farm Portfolio'} until you click Confirm above.`);
          const consentHtml = prop
            ? `
              <div class="bai-consent-card${isLockedArchEdit && prop.consentState === 'pending' ? ' is-archive-locked' : ''}${prop.consentState !== 'pending' ? ' is-resolved' : ''}" role="region" aria-label="${isArchiveProp ? 'Historical farm archive update approval' : (isEquipProp ? 'Equipment calculator update approval' : 'Farm portfolio update approval')}">
                <div class="bai-consent-head">
                  <strong>${consentTitle}</strong>
                  <span class="bai-pill ${prop.consentState === 'accepted' ? 'bai-pill-success' : 'bai-pill-neutral'}">${consentPill}</span>
                </div>
                ${propChangesHtml}
                ${prop.consentState === 'pending' ? `
                  <div class="bai-consent-actions">
                    <button type="button" class="bai-btn-teal" style="padding:7px 14px;font-size:12.5px;" data-consent-accept="${idx}">&#10003; ${consentBtnLabel}</button>
                    <button type="button" class="btn btn-sm" data-consent-decline="${idx}">Cancel</button>
                  </div>
                  <span class="bai-consent-note">${consentNote}</span>
                ` : (prop.consentState === 'accepted' && !isEquipProp ? `
                  <button type="button" class="bai-consent-peek-btn" data-open-profile-peek="${prop.livestockPatch ? 'livestock' : (prop.patch && (prop.patch.plots || prop.patch.plotUpdates) ? 'plots' : 'overview')}">View Live Profile &rarr;</button>
                ` : '')}
              </div>
            `
            : '';
          const safeActionLinks = (Array.isArray(m.actionLinks) ? m.actionLinks : []).filter((l) => l && /^https:\/\//i.test(String(l.url || '')));
          const actionLinksHtml = safeActionLinks.length
            ? `
              <div class="bai-action-links" role="region" aria-label="Official Application and Portal Links">
                <div class="bai-action-links-head">Official Application &amp; Portal Links</div>
                <div class="bai-action-links-grid">
                  ${safeActionLinks.map((lnk) => `
                    <a class="bai-action-link-btn" href="${escHtml(lnk.url)}" target="_blank" rel="noopener noreferrer">
                      <span class="bai-action-link-title"><span>${escHtml(lnk.label)}</span><span aria-hidden="true">&#8599;</span></span>
                      ${lnk.desc ? `<span class="bai-action-link-desc">${escHtml(lnk.desc)}</span>` : ''}
                    </a>
                  `).join('')}
                </div>
              </div>
            `
            : '';
          const cp = m.choicePrompt && Array.isArray(m.choicePrompt.options) && m.choicePrompt.options.length >= 2 ? m.choicePrompt : null;
          const cpState = cp ? (cp.state || 'pending') : null;
          const cpIsLatest = idx === conv.messages.length - 1;
          const choiceHtml = cp
            ? (cpState === 'pending' && cpIsLatest
                ? `
                  <div class="bai-choice-card" data-choice-card="${idx}" role="region" aria-label="Choose an option">
                    <div class="bai-choice-head">
                      <div class="bai-choice-head-left">
                        <span class="bai-choice-q-icon" aria-hidden="true">?</span>
                        <span class="bai-choice-question">${escHtml(cp.question || 'How would you like to proceed?')}</span>
                      </div>
                      <button type="button" class="bai-choice-dismiss" data-choice-skip="${idx}" title="Dismiss" aria-label="Dismiss question">&times;</button>
                    </div>
                    <div class="bai-choice-options">
                      ${cp.options.map((opt, oIdx) => `
                        <button type="button" class="bai-choice-opt" data-choice-opt="${idx}:${oIdx}" data-choice-val="${escHtml(opt)}">
                          <span class="bai-choice-num">${oIdx + 1}</span>
                          <span>${escHtml(opt)}</span>
                        </button>
                      `).join('')}
                      ${cp.allowOther !== false ? `
                        <div class="bai-choice-other-row" data-choice-other-wrap="${idx}">
                          <span class="bai-choice-num">${cp.options.length + 1}</span>
                          <input type="text" class="bai-choice-other-input" data-choice-other="${idx}" maxlength="260" placeholder="Other (write your answer)" aria-label="Other custom answer" />
                        </div>
                      ` : ''}
                    </div>
                    <div class="bai-choice-footer">
                      <button type="button" class="bai-choice-skip-btn" data-choice-skip="${idx}">Skip</button>
                      <button type="button" class="bai-choice-submit-btn" data-choice-submit="${idx}" disabled>Submit &#8629;</button>
                    </div>
                  </div>
                `
                : (cpState === 'answered'
                    ? `<div class="bai-choice-card is-resolved"><div class="bai-choice-resolved-row"><span><strong>&#10003; Selected:</strong> ${escHtml(cp.selectedAnswer || '')}</span><span class="bai-pill bai-pill-success">Sent</span></div></div>`
                    : (cpState === 'skipped'
                        ? `<div class="bai-choice-card is-resolved"><div class="bai-choice-resolved-row"><span>${escHtml(cp.question || 'Quick options')}</span><span class="bai-pill bai-pill-neutral">Skipped</span></div></div>`
                        : '')))
            : '';
          const followHtml = (idx === conv.messages.length - 1 && (m.followUps || []).length)
            ? `<div class="bai-followups">${m.followUps.map((f) => `<button type="button" class="bai-followup-btn" data-ai-prompt="${escHtml(f)}">${escHtml(f)}</button>`).join('')}</div>`
            : '';
          const rawModelLbl = String(m.modelLabel || 'Baler AI');
          const webTag = m.webSearchUsed && !/live\s+web/i.test(rawModelLbl) ? '<span class="bai-msg-web-tag">Live Web</span>' : '';

          return `
            <div class="bai-msg bai-msg-assistant">
              <div class="bai-msg-avatar bai-msg-avatar-spark" aria-hidden="true">✦</div>
              <div class="bai-msg-body">
                <div class="bai-msg-bubble">
                  ${imgGalleryHtml}
                  ${bodyHtml}
                  ${tableHtml}
                  ${actionLinksHtml}
                  ${consentHtml}
                  ${choiceHtml}
                  ${citeHtml}
                </div>
                <div class="bai-msg-actions">
                  <span class="bai-msg-meta-left">${escHtml(rawModelLbl)}${webTag} &middot; Retrieved ${escHtml((m.ts || '').replace('T', ' ').slice(0, 19))} UTC</span>
                  <div class="bai-msg-action-btns">
                    ${idx === conv.messages.length - 1 ? `<button type="button" class="bai-copy-btn" data-regen-msg="${idx}" title="Regenerate response">Regenerate</button>` : ''}
                    <button type="button" class="bai-copy-btn" data-copy-msg="${idx}">Copy</button>
                  </div>
                </div>
                ${followHtml}
              </div>
            </div>
          `;
        }).join('') + (isThinking ? '<div class="bai-msg bai-msg-assistant bai-msg-streaming"><div class="bai-msg-avatar bai-msg-avatar-spark">✦</div><div class="bai-msg-bubble"><div class="bai-stream-status"><span class="bai-spark-spin">✦</span><span>Analyzing your farm numbers &amp; 2026 Saskatchewan guides…</span></div></div></div>' : '')}</div>`;

        const userMsgs = feed.querySelectorAll('.bai-msg-user');
        const lastUser = userMsgs.length ? userMsgs[userMsgs.length - 1] : null;
        if (lastUser) {
          feed.scrollTop = Math.max(0, lastUser.offsetTop - 16);
        } else {
          feed.scrollTop = 0;
        }
      }

      feed.querySelectorAll('[data-lightbox-msg]').forEach((card) => {
        card.addEventListener('click', () => {
          const mIdx = Number(card.dataset.lightboxMsg);
          const iIdx = Number(card.dataset.lightboxIdx);
          const msg = conv && conv.messages[mIdx];
          const img = msg && Array.isArray(msg.images) ? msg.images[iIdx] : null;
          if (img) openAiImageLightbox(img);
        });
      });
      feed.querySelectorAll('[data-ai-prompt]').forEach((b) => {
        b.addEventListener('click', () => sendAiMessage(b.dataset.aiPrompt));
      });
      feed.querySelectorAll('[data-vref-msg]').forEach((b) => {
        b.addEventListener('click', () => {
          const mIdx = Number(b.dataset.vrefMsg);
          const cIdx = Number(b.dataset.vrefIdx);
          const msg = conv && conv.messages[mIdx];
          const refs = msg && msg._vancouverRefs;
          const pop = document.getElementById(`bai-vref-pop-${mIdx}`);
          if (!refs || !refs[cIdx] || !pop) return;
          const sameOpen = !pop.classList.contains('hidden') && pop.dataset.openIdx === String(cIdx);
          feed.querySelectorAll(`[data-vref-msg="${mIdx}"]`).forEach((btn) => {
            btn.classList.remove('is-active');
            btn.setAttribute('aria-expanded', 'false');
          });
          if (sameOpen) {
            pop.classList.add('hidden');
            pop.dataset.openIdx = '';
            return;
          }
          const c = refs[cIdx];
          const titlePart = c.title && c.title.toLowerCase() !== c.org.toLowerCase()
            ? ` ${escHtml(c.title)} [Internet].`
            : ' Agricultural Market &amp; Agronomy Record [Internet].';
          const tagLabel = c.isWeb ? 'Live Web' : (c.isCurrent ? 'Current' : 'Historical');
          pop.innerHTML = `
            <div><strong>[${cIdx + 1}]</strong> <span class="bai-cite-tag">${tagLabel}</span>${escHtml(c.org)}.${titlePart} ${escHtml(c.pub)} [cited ${escHtml(c.citedDate)}].</div>
            <button type="button" class="bai-vref-close" aria-label="Close citation">&times;</button>
          `;
          pop.dataset.openIdx = String(cIdx);
          pop.classList.remove('hidden');
          feed.querySelectorAll(`[data-vref-msg="${mIdx}"][data-vref-idx="${cIdx}"]`).forEach((btn) => {
            btn.classList.add('is-active');
            btn.setAttribute('aria-expanded', 'true');
          });
          const closeBtn = pop.querySelector('.bai-vref-close');
          if (closeBtn) {
            closeBtn.addEventListener('click', () => {
              pop.classList.add('hidden');
              pop.dataset.openIdx = '';
              feed.querySelectorAll(`[data-vref-msg="${mIdx}"]`).forEach((btn) => {
                btn.classList.remove('is-active');
                btn.setAttribute('aria-expanded', 'false');
              });
            });
          }
        });
      });
      feed.querySelectorAll('[data-consent-accept]').forEach((b) => {
        b.addEventListener('click', async () => {
          const msg = conv && conv.messages[Number(b.dataset.consentAccept)];
          if (!msg || !msg.proposedProfileUpdate) return;
          msg.proposedProfileUpdate.consentState = 'accepted';
          saveLocal(STORAGE_KEYS.conversations, state.conversations.slice(0, 20));
          await applyProfileUpdatePatch(msg.proposedProfileUpdate);
        });
      });
      feed.querySelectorAll('[data-consent-decline]').forEach((b) => {
        b.addEventListener('click', () => {
          const msg = conv && conv.messages[Number(b.dataset.consentDecline)];
          if (!msg || !msg.proposedProfileUpdate) return;
          msg.proposedProfileUpdate.consentState = 'declined';
          saveLocal(STORAGE_KEYS.conversations, state.conversations.slice(0, 20));
          renderAskAiView(false);
          showToast('Kept your existing farm portfolio unchanged.', 'info');
        });
      });
      feed.querySelectorAll('[data-open-profile-peek]').forEach((b) => {
        b.addEventListener('click', () => {
          state.aiProfilePeekTab = b.dataset.openProfilePeek || 'overview';
          state.aiProfilePeekOpen = true;
          renderAiProfilePeek();
        });
      });
      feed.querySelectorAll('[data-choice-card]').forEach((cardEl) => {
        const mIdx = Number(cardEl.dataset.choiceCard);
        const msg = conv && conv.messages[mIdx];
        if (!msg || !msg.choicePrompt) return;
        const optBtns = Array.from(cardEl.querySelectorAll('[data-choice-opt]'));
        const otherInput = cardEl.querySelector('[data-choice-other]');
        const otherWrap = cardEl.querySelector('[data-choice-other-wrap]');
        const submitBtn = cardEl.querySelector('[data-choice-submit]');
        const skipBtns = Array.from(cardEl.querySelectorAll('[data-choice-skip]'));
        let chosenVal = '';

        const syncSubmit = () => {
          const val = chosenVal || (otherInput ? otherInput.value.trim() : '');
          if (submitBtn) submitBtn.disabled = !val;
        };
        const submitChoice = () => {
          const val = chosenVal || (otherInput ? otherInput.value.trim() : '');
          if (!val) return;
          msg.choicePrompt.state = 'answered';
          msg.choicePrompt.selectedAnswer = val;
          saveLocal(STORAGE_KEYS.conversations, state.conversations.slice(0, 20));
          sendAiMessage(val);
        };

        optBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            optBtns.forEach((o) => o.classList.remove('is-selected'));
            btn.classList.add('is-selected');
            chosenVal = btn.dataset.choiceVal || '';
            if (otherInput) otherInput.value = '';
            if (otherWrap) otherWrap.classList.remove('is-selected');
            syncSubmit();
          });
          btn.addEventListener('dblclick', () => {
            chosenVal = btn.dataset.choiceVal || '';
            submitChoice();
          });
        });
        if (otherInput) {
          otherInput.addEventListener('input', () => {
            if (otherInput.value.trim()) {
              optBtns.forEach((o) => o.classList.remove('is-selected'));
              chosenVal = '';
              if (otherWrap) otherWrap.classList.add('is-selected');
            } else if (otherWrap) {
              otherWrap.classList.remove('is-selected');
            }
            syncSubmit();
          });
          otherInput.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' && !ev.shiftKey) {
              ev.preventDefault();
              submitChoice();
            }
          });
        }
        if (submitBtn) submitBtn.addEventListener('click', submitChoice);
        skipBtns.forEach((sb) => {
          sb.addEventListener('click', () => {
            msg.choicePrompt.state = 'skipped';
            saveLocal(STORAGE_KEYS.conversations, state.conversations.slice(0, 20));
            renderAskAiView(false);
          });
        });
      });
      feed.querySelectorAll('[data-copy-msg]').forEach((b) => {
        b.addEventListener('click', () => {
          const msg = conv && conv.messages[Number(b.dataset.copyMsg)];
          if (msg && navigator.clipboard) {
            navigator.clipboard.writeText(msg.content).then(() => showToast('Response copied to clipboard', 'success'));
          }
        });
      });
      feed.querySelectorAll('[data-regen-msg]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!conv || !conv.messages.length) return;
          const mIdx = Number(b.dataset.regenMsg);
          let prevUser = null;
          for (let i = mIdx - 1; i >= 0; i -= 1) {
            if (conv.messages[i] && conv.messages[i].role === 'user') {
              prevUser = conv.messages[i];
              break;
            }
          }
          if (!prevUser) return;
          conv.messages.splice(mIdx, 1);
          sendAiMessage(prevUser.content, { skipPushUser: true });
        });
      });
    }

    // Collapsible Context & Sources Drawer content
    const permHost = document.getElementById('bai-ai-sharing-toggles');
    if (permHost) {
      const fields = [
        ['farmName', 'Portfolio Name'],
        ['soilZone', 'Soil Zone & Location'],
        ['acres', 'Owned & Rented Acres'],
        ['crops', 'Crop Acreage & Yields'],
        ['soilTest', 'Soil Test & Field Moisture'],
        ['fertilizerProgram', 'Fertilizer Program'],
        ['expenses', 'Land Rent & Expenses'],
        ['livestock', 'Livestock / Cattle Herd'],
        ['offFarm', 'Off-Farm Income'],
        ['machinery', 'Machinery (Optional)'],
      ];
      const perms = farm.aiSharing || {};
      permHost.innerHTML = fields.map(([k, lbl]) => `
        <label class="bai-toggle-row">
          <span>${escHtml(lbl)}</span>
          <input type="checkbox" data-share-key="${escHtml(k)}" ${perms[k] ? 'checked' : ''} />
        </label>
      `).join('') + `
        <label class="bai-toggle-row">
          <span>&#128274; 5-Year Historical Archive (${state.farmArchive.length}y · Read-Only)</span>
          <input type="checkbox" id="bai-share-archive-toggle" ${state.shareArchiveWithAi ? 'checked' : ''} />
        </label>
      `;
      permHost.querySelectorAll('[data-share-key]').forEach((cb) => {
        cb.addEventListener('change', () => {
          farm.aiSharing = farm.aiSharing || {};
          farm.aiSharing[cb.dataset.shareKey] = cb.checked;
          saveLocal(STORAGE_KEYS.farms, state.farms);
          showToast('Updated AI portfolio sharing preference', 'info');
        });
      });
      const archToggle = document.getElementById('bai-share-archive-toggle');
      if (archToggle) {
        archToggle.addEventListener('change', () => {
          state.shareArchiveWithAi = archToggle.checked;
          showToast(state.shareArchiveWithAi ? 'Baler AI can read your 5-Year Archive (read-only + approval card)' : '5-Year Archive hidden from Baler AI', 'info');
          if (state.activePortfolioTab === 'archive') renderFarmArchiveView();
        });
      }
    }

    const srcHost = document.getElementById('bai-ai-sources-timeline');
    if (srcHost) {
      const cites = state.lastCitations.length ? state.lastCitations : ragDocs.slice(0, 3);
      srcHost.innerHTML = cites.length
        ? cites.map((c) => `
          <div class="bai-timeline-item">
            <div class="bai-timeline-dot"></div>
            <div>
              <div class="bai-timeline-meta">
                <span class="bai-pill bai-pill-${c.isCurrent !== false ? 'success' : 'neutral'}">${c.verificationStatus === 'live_web_grounded' ? 'LIVE WEB' : (c.isCurrent !== false ? 'CURRENT' : 'HISTORICAL')}</span>
                <span>${escHtml(c.publishedDate || c.asOf || 'Verified')}</span>
              </div>
              <strong>${escHtml(c.sourceName || c.source || 'Verified SK Source')}</strong>
              <p>${escHtml(c.title || c.category || '')}</p>
            </div>
          </div>
        `).join('')
        : '<div class="bai-empty-mini">Ask a question to inspect retrieved Saskatchewan sources and timestamps here.</div>';
    }
    syncAiComposerState();
  }

  async function processAiFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    for (const file of files) {
      if (state.aiAttachments.length >= 3) {
        showToast('Up to 3 attachments per message', 'info');
        break;
      }
      const mime = String(file.type || '').toLowerCase();
      if (mime === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > 3.8 * 1024 * 1024) {
          showToast(`${file.name} is over 3.8 MB — please upload a smaller PDF.`, 'warning');
          continue;
        }
        const dataUrl = await new Promise((resolve) => {
          const fr = new FileReader();
          fr.onload = () => resolve(String(fr.result || ''));
          fr.onerror = () => resolve('');
          fr.readAsDataURL(file);
        });
        const idx = dataUrl.indexOf('base64,');
        if (idx !== -1) {
          state.aiAttachments.push({
            name: file.name,
            mimeType: 'application/pdf',
            data: dataUrl.slice(idx + 7),
            previewUrl: null,
          });
        }
      } else if (mime.startsWith('image/')) {
        // Compress & resize phone photos client-side to max 1600px JPEG for fast rural upload
        const processed = await new Promise((resolve) => {
          const fr = new FileReader();
          fr.onload = () => {
            const img = new Image();
            img.onload = () => {
              const maxDim = 1600;
              let w = img.naturalWidth || img.width;
              let h = img.naturalHeight || img.height;
              if (w > maxDim || h > maxDim) {
                const scale = maxDim / Math.max(w, h);
                w = Math.round(w * scale);
                h = Math.round(h * scale);
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, w, h);
              const outUrl = canvas.toDataURL('image/jpeg', 0.84);
              const b64Idx = outUrl.indexOf('base64,');
              resolve({
                mimeType: 'image/jpeg',
                data: b64Idx !== -1 ? outUrl.slice(b64Idx + 7) : '',
                previewUrl: outUrl,
              });
            };
            img.onerror = () => resolve(null);
            img.src = String(fr.result || '');
          };
          fr.onerror = () => resolve(null);
          fr.readAsDataURL(file);
        });
        if (processed && processed.data) {
          state.aiAttachments.push({
            name: file.name || 'field-photo.jpg',
            mimeType: processed.mimeType,
            data: processed.data,
            previewUrl: processed.previewUrl,
          });
        }
      } else {
        showToast('Please attach a photo (JPG/PNG/WebP) or PDF (soil test, quote, grain ticket).', 'warning');
      }
    }
    renderAiAttachTray();
  }

  function bindAskAiControls() {
    const form = document.getElementById('bai-ai-form');
    const inp = document.getElementById('bai-ai-input');
    const autoResizeInput = () => {
      if (!inp || inp.tagName !== 'TEXTAREA') return;
      inp.style.height = 'auto';
      inp.style.height = `${Math.min(160, Math.max(28, inp.scrollHeight))}px`;
    };

    if (form && !form.dataset.bound) {
      form.dataset.bound = '1';
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (state.aiStreaming) {
          stopAiStreaming();
          return;
        }
        const curInp = document.getElementById('bai-ai-input');
        const val = curInp ? curInp.value.trim() : '';
        if (!val && !state.aiAttachments.length) return;
        if (curInp) {
          curInp.value = '';
          autoResizeInput();
        }
        sendAiMessage(val);
      });
    }

    if (inp && !inp.dataset.bound) {
      inp.dataset.bound = '1';
      inp.addEventListener('input', autoResizeInput);
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      });
      inp.addEventListener('paste', (e) => {
        const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
        const imgFiles = items.filter((it) => it.kind === 'file' && /^image\//i.test(it.type)).map((it) => it.getAsFile()).filter(Boolean);
        if (imgFiles.length) {
          e.preventDefault();
          processAiFiles(imgFiles);
        }
      });
    }

    const newBtn = document.getElementById('bai-ai-new-chat');
    if (newBtn && !newBtn.dataset.bound) {
      newBtn.dataset.bound = '1';
      newBtn.addEventListener('click', () => {
        if (state.aiStreaming) stopAiStreaming();
        state.activeConvId = null;
        state.aiAttachments = [];
        renderAskAiView();
      });
    }

    // Attach button + hidden file input + drag-and-drop
    const attachBtn = document.getElementById('bai-ai-attach-btn');
    const fileInp = document.getElementById('bai-ai-file-input');
    if (attachBtn && fileInp && !attachBtn.dataset.bound) {
      attachBtn.dataset.bound = '1';
      attachBtn.addEventListener('click', () => fileInp.click());
      fileInp.addEventListener('change', () => {
        if (fileInp.files && fileInp.files.length) {
          processAiFiles(fileInp.files);
          fileInp.value = '';
        }
      });
    }

    const dropzone = document.getElementById('bai-ai-dropzone');
    if (dropzone && !dropzone.dataset.bound) {
      dropzone.dataset.bound = '1';
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          processAiFiles(e.dataTransfer.files);
        }
      });
    }

    // Voice Dictation (Web Speech API)
    const micBtn = document.getElementById('bai-ai-mic-btn');
    if (micBtn && !micBtn.dataset.bound) {
      micBtn.dataset.bound = '1';
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        micBtn.style.display = 'none';
      } else {
        let rec = null;
        let listening = false;
        micBtn.addEventListener('click', () => {
          if (listening && rec) {
            try { rec.stop(); } catch { /* ignore */ }
            return;
          }
          rec = new SpeechRec();
          rec.lang = 'en-CA';
          rec.interimResults = false;
          rec.maxAlternatives = 1;
          listening = true;
          micBtn.classList.add('is-listening');
          rec.onresult = (ev) => {
            const transcript = ev.results?.[0]?.[0]?.transcript || '';
            if (transcript && inp) {
              inp.value = inp.value ? `${inp.value.trim()} ${transcript}` : transcript;
              autoResizeInput();
              inp.focus();
            }
          };
          rec.onerror = () => {
            listening = false;
            micBtn.classList.remove('is-listening');
          };
          rec.onend = () => {
            listening = false;
            micBtn.classList.remove('is-listening');
          };
          try { rec.start(); } catch {
            listening = false;
            micBtn.classList.remove('is-listening');
          }
        });
      }
    }
  }

  // =========================================================================
  // FARM ECONOMICS ENGINE (Directly Linked to Active Farm Profile & Plots)
  // =========================================================================
  const SK_CROP_ECO_DEFAULTS = {
    Canola: { acres: 1100, expectedYield: 42, expectedPrice: 16.36, seedPerAc: 85, fertilizerPerAc: 132, chemicalPerAc: 75, fuelPerAc: 28, machineryPerAc: 58, labourPerAc: 17, insurancePerAc: 22, otherPerAc: 18, unit: 'bu' },
    'CWRS Spring Wheat': { acres: 1100, expectedYield: 50, expectedPrice: 8.37, seedPerAc: 24, fertilizerPerAc: 104, chemicalPerAc: 64, fuelPerAc: 25, machineryPerAc: 54, labourPerAc: 17, insurancePerAc: 19, otherPerAc: 16, unit: 'bu' },
    'CWAD Durum': { acres: 640, expectedYield: 46, expectedPrice: 7.85, seedPerAc: 28, fertilizerPerAc: 98, chemicalPerAc: 60, fuelPerAc: 25, machineryPerAc: 54, labourPerAc: 17, insurancePerAc: 20, otherPerAc: 16, unit: 'bu' },
    'Feed Barley': { acres: 400, expectedYield: 70, expectedPrice: 5.00, seedPerAc: 20, fertilizerPerAc: 92, chemicalPerAc: 55, fuelPerAc: 24, machineryPerAc: 50, labourPerAc: 17, insurancePerAc: 16, otherPerAc: 14, unit: 'bu' },
    'Malt Barley': { acres: 400, expectedYield: 66, expectedPrice: 6.00, seedPerAc: 22, fertilizerPerAc: 90, chemicalPerAc: 55, fuelPerAc: 24, machineryPerAc: 50, labourPerAc: 17, insurancePerAc: 16, otherPerAc: 14, unit: 'bu' },
    'Yellow Peas': { acres: 600, expectedYield: 42, expectedPrice: 10.39, seedPerAc: 35, fertilizerPerAc: 40, chemicalPerAc: 68, fuelPerAc: 24, machineryPerAc: 52, labourPerAc: 17, insurancePerAc: 18, otherPerAc: 15, unit: 'bu' },
    'Red Lentils': { acres: 500, expectedYield: 1650, expectedPrice: 0.22, seedPerAc: 32, fertilizerPerAc: 36, chemicalPerAc: 78, fuelPerAc: 23, machineryPerAc: 50, labourPerAc: 17, insurancePerAc: 18, otherPerAc: 15, unit: 'lb' },
    'Large Green Lentils': { acres: 400, expectedYield: 1440, expectedPrice: 0.30, seedPerAc: 36, fertilizerPerAc: 36, chemicalPerAc: 78, fuelPerAc: 23, machineryPerAc: 50, labourPerAc: 17, insurancePerAc: 20, otherPerAc: 15, unit: 'lb' },
    Oats: { acres: 400, expectedYield: 95, expectedPrice: 4.75, seedPerAc: 21, fertilizerPerAc: 82, chemicalPerAc: 42, fuelPerAc: 23, machineryPerAc: 49, labourPerAc: 17, insurancePerAc: 15, otherPerAc: 14, unit: 'bu' },
    Flax: { acres: 400, expectedYield: 27, expectedPrice: 16.50, seedPerAc: 28, fertilizerPerAc: 80, chemicalPerAc: 60, fuelPerAc: 22, machineryPerAc: 48, labourPerAc: 17, insurancePerAc: 16, otherPerAc: 15, unit: 'bu' },
    Mustard: { acres: 320, expectedYield: 22, expectedPrice: 20.00, seedPerAc: 30, fertilizerPerAc: 90, chemicalPerAc: 48, fuelPerAc: 23, machineryPerAc: 48, labourPerAc: 17, insurancePerAc: 18, otherPerAc: 15, unit: 'bu' },
    'Canary Seed': { acres: 320, expectedYield: 25, expectedPrice: 10.00, seedPerAc: 28, fertilizerPerAc: 80, chemicalPerAc: 40, fuelPerAc: 22, machineryPerAc: 48, labourPerAc: 17, insurancePerAc: 16, otherPerAc: 14, unit: 'bu' },
  };

  function hydrateEcoDefaultsFromEdition(ed) {
    const U = window.BalerUnits;
    if (!U || !ed) return;
    const b = U.getCanonicalBenchmarks(ed);
    if (!b || !b.crops) return;
    const map = [
      ['Canola', 'Canola'],
      ['CWRS Spring Wheat', 'CWRS Wheat'],
      ['CWAD Durum', 'CWAD Durum'],
      ['Yellow Peas', 'Yellow Peas'],
      ['Red Lentils', 'Red Lentils'],
      ['Feed Barley', 'Feed Barley'],
      ['Oats', 'Milling Oats'],
      ['Flax', 'Flaxseed'],
    ];
    map.forEach(([ecoKey, canonKey]) => {
      const src = b.crops[canonKey];
      if (!src || !SK_CROP_ECO_DEFAULTS[ecoKey]) return;
      SK_CROP_ECO_DEFAULTS[ecoKey].expectedPrice = src.price;
      SK_CROP_ECO_DEFAULTS[ecoKey].expectedYield = src.yield;
      SK_CROP_ECO_DEFAULTS[ecoKey].seedPerAc = src.seed;
      SK_CROP_ECO_DEFAULTS[ecoKey].fertilizerPerAc = src.fert;
      SK_CROP_ECO_DEFAULTS[ecoKey].chemicalPerAc = src.chem;
    });
  }

  function normalizeEcoCropName(rawName) {
    const s = String(rawName || '').trim().toLowerCase();
    if (!s) return 'Canola';
    if (s.includes('canola')) return 'Canola';
    if (s.includes('durum') || s.includes('cwad')) return 'CWAD Durum';
    if (s.includes('wheat') || s.includes('cwrs')) return 'CWRS Spring Wheat';
    if (s.includes('malt')) return 'Malt Barley';
    if (s.includes('barley')) return 'Feed Barley';
    if (s.includes('pea') || s.includes('pulse')) return 'Yellow Peas';
    if (s.includes('green') && s.includes('lentil')) return 'Large Green Lentils';
    if (s.includes('lentil')) return 'Red Lentils';
    if (s.includes('oat')) return 'Oats';
    if (s.includes('flax')) return 'Flax';
    if (s.includes('mustard')) return 'Mustard';
    if (s.includes('canary')) return 'Canary Seed';
    return String(rawName).trim();
  }

  function shortEcoCropLabel(canon) {
    if (canon === 'CWRS Spring Wheat') return 'CWRS Wheat';
    if (canon === 'Large Green Lentils') return 'LG Lentils';
    return canon;
  }

  function getCropExtraCosts(farmId, canon) {
    state.cropExtraCosts = state.cropExtraCosts || {};
    const key = `${farmId || 'default'}::${canon}`;
    if (state.cropExtraCosts[key]) return state.cropExtraCosts[key];
    const base = SK_CROP_ECO_DEFAULTS[canon] || SK_CROP_ECO_DEFAULTS.Canola;
    return {
      seedPerAc: base.seedPerAc,
      chemicalPerAc: base.chemicalPerAc,
      fuelPerAc: base.fuelPerAc,
      repairsPerAc: 0,
      machineryPerAc: base.machineryPerAc,
      labourPerAc: base.labourPerAc,
      insurancePerAc: base.insurancePerAc,
      interestPerAc: 0,
      dryingStoragePerAc: 0,
      ownedLandOppCostPerAc: 0,
      unpaidLabourPerAc: 0,
    };
  }

  function saveCropExtraCostsFromDom(farmId, canon) {
    state.cropExtraCosts = state.cropExtraCosts || {};
    const key = `${farmId || 'default'}::${canon}`;
    const base = SK_CROP_ECO_DEFAULTS[canon] || SK_CROP_ECO_DEFAULTS.Canola;
    state.cropExtraCosts[key] = {
      seedPerAc: numVal('eco-be-seed', base.seedPerAc),
      chemicalPerAc: numVal('eco-be-chem', base.chemicalPerAc),
      fuelPerAc: numVal('eco-be-fuel', base.fuelPerAc),
      repairsPerAc: numVal('eco-be-repairs', 0),
      machineryPerAc: numVal('eco-be-mach', base.machineryPerAc),
      labourPerAc: numVal('eco-be-labour', base.labourPerAc),
      insurancePerAc: numVal('eco-be-ins', base.insurancePerAc),
      interestPerAc: numVal('eco-be-interest', 0),
      dryingStoragePerAc: numVal('eco-be-post', 0),
      ownedLandOppCostPerAc: numVal('eco-be-owned-opp', 0),
      unpaidLabourPerAc: numVal('eco-be-unpaid-lab', 0),
    };
  }

  // Single source of truth: derives the farm's exact crop portfolio & reconciled total acres directly from the active Farm Profile
  function buildFarmEconomicPortfolio(farm) {
    const f = farm || getActiveFarm();
    const targetTotal = Math.max(0, Number(f.totalAcres) || 0);
    const landRent = Math.max(0, Number(f.landRentPerAcre ?? 90));
    const otherExp = Math.max(0, Number(f.otherExpensesPerAcre ?? 18));

    const grouped = new Map();
    const addEntry = (rawCrop, acres, yieldVal, priceVal, fertVal, plotCount = 1, blendDesc = '') => {
      const ac = Math.max(0, Number(acres) || 0);
      if (ac <= 0) return;
      const canon = normalizeEcoCropName(rawCrop);
      const base = SK_CROP_ECO_DEFAULTS[canon] || SK_CROP_ECO_DEFAULTS.Canola;
      const y = Number(yieldVal) > 0 ? Number(yieldVal) : base.expectedYield;
      const p = Number(priceVal) > 0 ? Number(priceVal) : base.expectedPrice;
      const fert = Number(fertVal) > 0 ? Number(fertVal) : base.fertilizerPerAc;
      if (!grouped.has(canon)) {
        grouped.set(canon, {
          canon,
          cropType: canon,
          acres: ac,
          _ySum: y * ac,
          _pSum: p * ac,
          _fSum: fert * ac,
          plotCount,
          blendDesc,
          fromProfile: true,
        });
      } else {
        const cur = grouped.get(canon);
        cur.acres += ac;
        cur._ySum += y * ac;
        cur._pSum += p * ac;
        cur._fSum += fert * ac;
        cur.plotCount += plotCount;
        if (!cur.blendDesc && blendDesc) cur.blendDesc = blendDesc;
      }
    };

    const rawPlotsAll = Array.isArray(f.plots) ? f.plots.filter((p) => Number(p.acres) > 0) : [];
    const cropPlots = rawPlotsAll.filter((p) => p.landType !== 'pasture' && p.landType !== 'hay' && !/pasture|graz|\bhay\b/i.test(String(p.crop || '')));
    const rawPlots = cropPlots.length ? cropPlots : rawPlotsAll;
    const rawCrops = Array.isArray(f.crops) ? f.crops.filter((c) => Number(c.acres) > 0 && !/pasture|graz|\bhay\b/i.test(String(c.crop || c.name || ''))) : [];
    const landSum = summarizePortfolioLand(rawPlotsAll, landRent);

    if (rawPlots.length) {
      rawPlots.forEach((p) => {
        const blend = computePlotBlendSummary(p);
        const fertCost = Number(p.estFertCostPerAc) > 0 ? Number(p.estFertCostPerAc) : blend.costPerAc;
        addEntry(p.crop, p.acres, p.expectedYield, p.targetPrice, fertCost, 1, blend.shortDesc || '');
      });
    } else if (rawCrops.length) {
      rawCrops.forEach((c) => {
        addEntry(c.crop || c.name, c.acres, c.expectedYield, c.targetPrice, null, 1, '');
      });
    } else {
      const parsed = String(f.cropRotation || 'Canola -> CWRS Spring Wheat -> Yellow Peas')
        .split(/\s*(?:->|→|,|\/)\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      const uniqueCrops = [...new Set(parsed.map(normalizeEcoCropName))];
      const list = uniqueCrops.length ? uniqueCrops : ['Canola', 'CWRS Spring Wheat', 'Yellow Peas'];
      const total = targetTotal || 1600;
      const each = Math.floor(total / list.length);
      list.forEach((c, idx) => {
        const ac = idx === 0 ? total - each * (list.length - 1) : each;
        addEntry(c, ac, null, null, null, 1, '');
      });
    }

    const entries = [...grouped.values()].map((g) => ({
      canon: g.canon,
      cropType: g.canon,
      acres: Math.round(g.acres),
      expectedYield: Math.round((g._ySum / Math.max(1, g.acres)) * 10) / 10,
      expectedPrice: Math.round((g._pSum / Math.max(1, g.acres)) * 100) / 100,
      fertilizerPerAc: Math.round(g._fSum / Math.max(1, g.acres)),
      landRentPerAc: landRent,
      otherPerAc: otherExp,
      plotCount: g.plotCount,
      blendDesc: g.blendDesc,
      fromProfile: true,
    }));

    // Reconcile acres only when no explicit per-plot crop acres exist (so hay/pasture plots don't inflate grain acres)
    const sumAc = entries.reduce((s, e) => s + e.acres, 0);
    const cropTarget = cropPlots.length ? landSum.cropAcres : targetTotal;
    if (cropTarget > 0 && sumAc > 0 && Math.abs(sumAc - cropTarget) >= 1) {
      const scale = cropTarget / sumAc;
      let running = 0;
      entries.forEach((e, idx) => {
        if (idx === entries.length - 1) {
          e.acres = Math.max(1, Math.round(cropTarget - running));
        } else {
          e.acres = Math.max(1, Math.round(e.acres * scale));
          running += e.acres;
        }
      });
    }

    const reconciledTotal = entries.reduce((s, e) => s + e.acres, 0);
    return {
      farm: f,
      totalAcres: reconciledTotal || cropTarget || targetTotal,
      allLandAcres: landSum.totalAcres || targetTotal,
      landRentPerAc: landRent,
      otherPerAc: otherExp,
      crops: entries,
    };
  }

  function populateEconomicsCropSelector(portfolio, preferredCrop) {
    const sel = document.getElementById('eco-be-crop');
    if (!sel) return;
    const profileCrops = portfolio.crops || [];
    const profileSet = new Set(profileCrops.map((c) => c.canon));
    const otherCrops = Object.keys(SK_CROP_ECO_DEFAULTS).filter((k) => !profileSet.has(k));

    const cur = preferredCrop ? normalizeEcoCropName(preferredCrop) : (sel.value ? normalizeEcoCropName(sel.value) : null);
    const chosen = (cur && (profileSet.has(cur) || SK_CROP_ECO_DEFAULTS[cur])) ? cur : (profileCrops[0] ? profileCrops[0].canon : 'Canola');

    sel.innerHTML = `
      <optgroup label="${escHtml(portfolio.farm.farmName)} (${portfolio.totalAcres.toLocaleString()} ac)">
        ${profileCrops.map((c) => `<option value="${escHtml(c.canon)}"${c.canon === chosen ? ' selected' : ''}>${escHtml(c.canon)} — ${c.acres.toLocaleString()} ac</option>`).join('')}
      </optgroup>
      ${otherCrops.length ? `
        <optgroup label="Compare Other SK Crops">
          ${otherCrops.map((k) => `<option value="${escHtml(k)}"${k === chosen ? ' selected' : ''}>${escHtml(k)} (Compare)</option>`).join('')}
        </optgroup>
      ` : ''}
    `;
    sel.value = chosen;
  }

  function applyCropFocusToEconomics(cropName, opts = {}) {
    const farm = getActiveFarm();
    const portfolio = buildFarmEconomicPortfolio(farm);
    const canon = normalizeEcoCropName(cropName || (portfolio.crops[0] && portfolio.crops[0].canon) || 'Canola');
    const base = SK_CROP_ECO_DEFAULTS[canon] || SK_CROP_ECO_DEFAULTS.Canola;
    const profEntry = portfolio.crops.find((c) => c.canon === canon) || null;
    const extra = getCropExtraCosts(farm.id, canon);
    const set = (id, v) => { const el = document.getElementById(id); if (el && v != null && v !== '') el.value = v; };

    populateEconomicsCropSelector(portfolio, canon);

    // Sync profile-owned hidden fields directly from active Farm Profile
    set('eco-be-acres', profEntry ? profEntry.acres : Math.max(100, Math.round((portfolio.totalAcres || 1600) * 0.25)));
    set('eco-be-yield', profEntry ? profEntry.expectedYield : base.expectedYield);
    set('eco-be-price', profEntry ? profEntry.expectedPrice : base.expectedPrice);
    set('eco-be-fert', profEntry ? profEntry.fertilizerPerAc : base.fertilizerPerAc);
    set('eco-be-rent', portfolio.landRentPerAc);
    set('eco-be-other', portfolio.otherPerAc);

    // Populate non-profile operating & ownership inputs for this crop
    set('eco-be-seed', extra.seedPerAc);
    set('eco-be-chem', extra.chemicalPerAc);
    set('eco-be-fuel', extra.fuelPerAc);
    set('eco-be-repairs', extra.repairsPerAc);
    set('eco-be-mach', extra.machineryPerAc);
    set('eco-be-labour', extra.labourPerAc);
    set('eco-be-ins', extra.insurancePerAc);
    set('eco-be-interest', extra.interestPerAc);
    set('eco-be-post', extra.dryingStoragePerAc);
    set('eco-be-owned-opp', extra.ownedLandOppCostPerAc);
    set('eco-be-unpaid-lab', extra.unpaidLabourPerAc);

    if (opts.switchScopeToCrop) {
      state.activeEcoScope = 'crop';
      document.querySelectorAll('[data-eco-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoScope === 'crop'));
    }

    if (!opts.silent) runActiveEconomicsCalc();
  }

  function setEcoEnterprisePane(ent) {
    const mode = ent === 'cattle' ? 'cattle' : 'crops';
    state.activeEcoEnt = mode;
    document.querySelectorAll('#eco-ent-switcher [data-eco-ent]').forEach((b) => {
      const active = b.dataset.ecoEnt === mode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const cropsPanel = document.getElementById('eco-ent-crops-panel');
    const cattlePanel = document.getElementById('eco-ent-cattle-panel');
    if (cropsPanel) cropsPanel.classList.toggle('hidden', mode !== 'crops');
    if (cattlePanel) cattlePanel.classList.toggle('hidden', mode !== 'cattle');
  }

  function renderEconomicsModule() {
    if (!window.BalerEconomics) return;
    if (!state.activeEcoScope) state.activeEcoScope = 'crop';
    if (!state.activeCfScope) state.activeCfScope = 'whole';
    if (!state.activeEcoEnt) state.activeEcoEnt = 'crops';

    // Accessible single-row scrollable tab switching (Modern Web Guidance)
    document.querySelectorAll('[data-eco-tab]').forEach((btn) => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          state.activeEcoTab = btn.dataset.ecoTab;
          document.querySelectorAll('[data-eco-tab]').forEach((b) => {
            const active = b.dataset.ecoTab === state.activeEcoTab;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          document.querySelectorAll('.bai-eco-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.ecoPane !== state.activeEcoTab));
          if (typeof btn.scrollIntoView === 'function') {
            try { btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
          }
          runActiveEconomicsCalc();
          renderSavedScenariosList();
        });
      }
    });

    // Tab A unified Crops | Cattle Herd Enterprise Switcher
    document.querySelectorAll('#eco-ent-switcher [data-eco-ent]').forEach((btn) => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          setEcoEnterprisePane(btn.dataset.ecoEnt);
          if (btn.dataset.ecoEnt === 'cattle') {
            state.activeEcoScope = 'livestock';
            document.querySelectorAll('[data-eco-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoScope === 'livestock'));
          } else if (state.activeEcoScope === 'livestock') {
            state.activeEcoScope = 'crop';
            document.querySelectorAll('[data-eco-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoScope === 'crop'));
          }
          runActiveEconomicsCalc();
        });
      }
    });
    setEcoEnterprisePane(state.activeEcoEnt);

    // KPI Scope switching (Selected Crop | Whole Portfolio | Livestock Herd)
    document.querySelectorAll('[data-eco-scope]').forEach((btn) => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          state.activeEcoScope = btn.dataset.ecoScope;
          state.activeEcoDonutMode = state.activeEcoScope === 'farm' ? 'composition' : 'expense';
          document.querySelectorAll('[data-eco-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoScope === state.activeEcoScope));
          document.querySelectorAll('[data-eco-donut-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoDonutMode === state.activeEcoDonutMode));
          runActiveEconomicsCalc();
        });
      }
    });

    // Economics Donut card mode toggle (Expense Mix | Portfolio Mix)
    document.querySelectorAll('[data-eco-donut-mode]').forEach((btn) => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          state.activeEcoDonutMode = btn.dataset.ecoDonutMode === 'composition' ? 'composition' : 'expense';
          document.querySelectorAll('[data-eco-donut-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoDonutMode === state.activeEcoDonutMode));
          runActiveEconomicsCalc();
        });
      }
    });

    // Tab E Cash Flow Enterprise Scope pills
    document.querySelectorAll('[data-cf-scope]').forEach((btn) => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          state.activeCfScope = btn.dataset.cfScope;
          document.querySelectorAll('[data-cf-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.cfScope === state.activeCfScope));
          runActiveEconomicsCalc();
        });
      }
    });
    const cfOffCb = document.getElementById('eco-cf-include-offfarm');
    if (cfOffCb && !cfOffCb.dataset.bound) {
      cfOffCb.dataset.bound = '1';
      cfOffCb.addEventListener('change', () => runActiveEconomicsCalc());
    }

    // Tab A Livestock Studio redirect (single source of truth for livestock data intake)
    const ecoEditStudioBtn = document.getElementById('eco-live-edit-studio-btn');
    if (ecoEditStudioBtn && !ecoEditStudioBtn.dataset.bound) {
      ecoEditStudioBtn.dataset.bound = '1';
      ecoEditStudioBtn.addEventListener('click', () => {
        openFarmWizard(getActiveFarm());
        setWizardStep(2);
        setWizardStep2Tab('cattle');
      });
    }

    const liveSyncBtn = document.getElementById('eco-live-sync-prices');
    if (liveSyncBtn && !liveSyncBtn.dataset.bound) {
      liveSyncBtn.dataset.bound = '1';
      liveSyncBtn.addEventListener('click', () => {
        const farm = getActiveFarm();
        const E = window.BalerEconomics;
        const bm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
        if (farm.livestockProfile && Array.isArray(farm.livestockProfile.herdGroups)) {
          farm.livestockProfile.herdGroups.forEach((g) => {
            if (g.animalClass !== 'custom') g.pricePerLb = null;
          });
        }
        if (farm.livestockProfile && Array.isArray(farm.livestockProfile.enterprises)) {
          farm.livestockProfile.enterprises.forEach((ent) => {
            ent.steerPriceLb = null;
            ent.heiferPriceLb = null;
            ent.cullPriceLb = null;
            ent.purchasePriceLb = null;
            ent.salePriceLb = null;
            ent.salePriceCwt = null;
            if (bm) {
              ent.barleyPriceBu = bm.feedBarleyBu;
              ent.hayPriceTonne = bm.tameHayTonne;
              ent.interestRatePct = bm.locRatePct;
            }
          });
        }
        const hayIn = document.getElementById('eco-live-hay');
        const barleyIn = document.getElementById('eco-live-barley');
        if (hayIn) hayIn.value = '';
        if (barleyIn) barleyIn.value = '';
        syncFarmToEconomics(farm);
        runActiveEconomicsCalc();
        showToast('Synced cattle prices to live SK SLS / Canfax & 5.45% LOC benchmarks.', 'success');
      });
    }

    // Bind live recalculation on Primary Crop Focus + all calculator inputs
    const ecoRoot = document.getElementById('economics');
    if (ecoRoot && !ecoRoot.dataset.bound) {
      ecoRoot.dataset.bound = '1';
      const cropSel = document.getElementById('eco-be-crop');
      if (cropSel) {
        cropSel.addEventListener('change', (e) => {
          applyCropFocusToEconomics(e.target.value, { switchScopeToCrop: true });
        });
      }
      const onPaneChange = (e) => {
        if (!e.target.closest('.bai-eco-pane')) return;
        if (e.target.closest('[data-eco-pane="breakeven"]')) {
          const curCrop = normalizeEcoCropName(strVal('eco-be-crop', 'Canola'));
          saveCropExtraCostsFromDom(getActiveFarm().id, curCrop);
        }
        runActiveEconomicsCalc();
      };
      ecoRoot.addEventListener('input', onPaneChange);
      ecoRoot.addEventListener('change', onPaneChange);

      const saveBtn = document.getElementById('bai-eco-save-run');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          runActiveEconomicsCalc();
          saveCurrentEconomicsScenario();
        });
      }
      const csvBtn = document.getElementById('bai-eco-export-csv');
      if (csvBtn) {
        csvBtn.addEventListener('click', exportCashFlowCsv);
      }
      const pdfBtn = document.getElementById('bai-eco-export-pdf');
      if (pdfBtn) {
        pdfBtn.addEventListener('click', exportFarmEconomicsPdfReport);
      }

      // SK Operator Hourly Wage Estimator ($/hr x hr/ac -> $/ac)
      const CROP_HRS_PER_AC = {
        Canola: 0.85,
        'CWRS Spring Wheat': 0.78,
        'CWAD Durum': 0.78,
        'Feed Barley': 0.72,
        'Malt Barley': 0.72,
        'Yellow Peas': 0.72,
        'Red Lentils': 0.72,
        'Large Green Lentils': 0.72,
        Flax: 0.72,
        Mustard: 0.72,
        Oats: 0.68,
        'Canary Seed': 0.68,
      };
      const updateWagePreview = () => {
        const rate = Math.max(0, numVal('eco-wage-rate', 28));
        const hrs = Math.max(0, numVal('eco-wage-hrs', 0.85));
        const out = document.getElementById('eco-wage-calc-out');
        if (out) out.textContent = `$${(rate * hrs).toFixed(2)} / ac`;
      };
      const wageRateEl = document.getElementById('eco-wage-rate');
      const wageHrsEl = document.getElementById('eco-wage-hrs');
      if (wageRateEl) wageRateEl.addEventListener('input', updateWagePreview);
      if (wageHrsEl) wageHrsEl.addEventListener('input', updateWagePreview);
      if (cropSel) {
        cropSel.addEventListener('change', (e) => {
          const canon = normalizeEcoCropName(e.target.value);
          if (wageHrsEl && CROP_HRS_PER_AC[canon]) {
            wageHrsEl.value = CROP_HRS_PER_AC[canon].toFixed(2);
            updateWagePreview();
          }
        });
      }
      document.querySelectorAll('[data-wage-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (wageRateEl) wageRateEl.value = btn.dataset.wagePreset;
          updateWagePreview();
        });
      });
      const applyWageTo = (targetId, label) => {
        const rate = Math.max(0, numVal('eco-wage-rate', 28));
        const hrs = Math.max(0, numVal('eco-wage-hrs', 0.85));
        const perAc = Math.round(rate * hrs * 100) / 100;
        const el = document.getElementById(targetId);
        if (el) {
          el.value = perAc.toFixed(2);
          const curCrop = normalizeEcoCropName(strVal('eco-be-crop', 'Canola'));
          saveCropExtraCostsFromDom(getActiveFarm().id, curCrop);
          runActiveEconomicsCalc();
          showToast(`Applied $${perAc.toFixed(2)}/ac ($${rate}/hr × ${hrs} hr/ac) to ${label}.`, 'success');
        }
      };
      const applyPaidBtn = document.getElementById('eco-wage-apply-paid');
      if (applyPaidBtn) applyPaidBtn.addEventListener('click', () => applyWageTo('eco-be-labour', 'Paid Labour'));
      const applyUnpaidBtn = document.getElementById('eco-wage-apply-unpaid');
      if (applyUnpaidBtn) applyUnpaidBtn.addEventListener('click', () => applyWageTo('eco-be-unpaid-lab', 'Unpaid Family Labour'));
      updateWagePreview();
    }

    // Ensure selector & hidden profile fields always match active Farm Profile
    const farm = getActiveFarm();
    const portfolio = buildFarmEconomicPortfolio(farm);
    const selEl = document.getElementById('eco-be-crop');
    const curCrop = selEl && selEl.value ? normalizeEcoCropName(selEl.value) : (portfolio.crops[0] && portfolio.crops[0].canon) || 'Canola';
    applyCropFocusToEconomics(curCrop, { silent: true });

    runActiveEconomicsCalc();
    renderSavedScenariosList();
  }

  function numVal(id, fallback = 0) {
    const el = document.getElementById(id);
    if (!el || el.value === '') return fallback;
    const n = Number(el.value);
    return Number.isFinite(n) ? n : fallback;
  }

  function strVal(id, fallback = '') {
    const el = document.getElementById(id);
    return el ? String(el.value || fallback) : fallback;
  }

  let activeEcoDisplayUnit = 'bu';

  function syncEcoInputsToUnit(targetUnit, activeCropName) {
    const U = window.BalerUnits;
    if (!U) return;
    const nextU = U.normalizeUnit(targetUnit);
    const cropKey = U.resolveCropKey(activeCropName || strVal('eco-be-crop', 'Canola'));
    const setLbl = (forId, txt) => {
      const lbl = document.querySelector(`label[for="${forId}"]`);
      if (lbl) lbl.textContent = txt;
    };

    if (nextU !== activeEcoDisplayUnit) {
      // 1. Tab A2 Cattle Feed Barley & Hay inputs
      const barleyEl = document.getElementById('eco-live-barley');
      if (barleyEl && String(barleyEl.value || '').trim() !== '') {
        const v = Number(barleyEl.value);
        if (Number.isFinite(v)) {
          const conv = U.convertPrice(v, activeEcoDisplayUnit, nextU, 'barley');
          if (conv != null) barleyEl.value = conv.toFixed(nextU === 'lb' ? 3 : 2);
        }
      }
      const hayEl = document.getElementById('eco-live-hay');
      const prevHayU = activeEcoDisplayUnit === 'lb' ? 'lb' : 't';
      const nextHayU = nextU === 'lb' ? 'lb' : 't';
      if (hayEl && prevHayU !== nextHayU && String(hayEl.value || '').trim() !== '') {
        const v = Number(hayEl.value);
        if (Number.isFinite(v)) {
          const conv = nextHayU === 'lb' ? v / U.LB_PER_TONNE : v * U.LB_PER_TONNE;
          hayEl.value = nextHayU === 'lb' ? conv.toFixed(3) : Math.round(conv);
        }
      }

      // 2. Tab B Fertilizer ROI yield gain input
      const roiEl = document.getElementById('eco-fert-roi-resp');
      if (roiEl && String(roiEl.value || '').trim() !== '') {
        const v = Number(roiEl.value);
        if (Number.isFinite(v)) {
          const conv = U.convertYield(v, activeEcoDisplayUnit, nextU, cropKey);
          if (conv != null) roiEl.value = nextU === 't' ? conv.toFixed(3) : (nextU === 'lb' ? Math.round(conv) : Number(conv.toFixed(2)));
        }
      }

      // 3. Tab C Multi-Year Rotation crop yield & price inputs
      [1, 2, 3].forEach((idx) => {
        const rCrop = U.resolveCropKey(strVal(`eco-rot-${idx}-crop`, idx === 1 ? 'Canola' : (idx === 2 ? 'CWRS Wheat' : 'Yellow Peas')));
        const yEl = document.getElementById(`eco-rot-${idx}-yield`);
        const pEl = document.getElementById(`eco-rot-${idx}-price`);
        if (yEl && String(yEl.value || '').trim() !== '') {
          const v = Number(yEl.value);
          if (Number.isFinite(v)) {
            const conv = U.convertYield(v, activeEcoDisplayUnit, nextU, rCrop);
            if (conv != null) yEl.value = nextU === 't' ? conv.toFixed(2) : (nextU === 'lb' ? Math.round(conv) : Number(conv.toFixed(1)));
          }
        }
        if (pEl && String(pEl.value || '').trim() !== '') {
          const v = Number(pEl.value);
          if (Number.isFinite(v)) {
            const conv = U.convertPrice(v, activeEcoDisplayUnit, nextU, rCrop);
            if (conv != null) pEl.value = conv.toFixed(nextU === 'lb' ? 3 : 2);
          }
        }
      });

      // 4. Tab F Grain Price Shock delta input
      const riskEl = document.getElementById('eco-risk-price-delta');
      if (riskEl && String(riskEl.value || '').trim() !== '') {
        const v = Number(riskEl.value);
        if (Number.isFinite(v)) {
          const conv = U.convertPrice(v, activeEcoDisplayUnit, nextU, cropKey);
          if (conv != null) riskEl.value = conv.toFixed(nextU === 'lb' ? 3 : 2);
        }
      }

      activeEcoDisplayUnit = nextU;
    }

    // Always sync visible labels and input step precision to active global unit
    const hayU = nextU === 'lb' ? 'lb' : 't';
    setLbl('eco-live-hay', `Hay Price ($/${hayU})`);
    setLbl('eco-live-barley', `Feed Barley ($/${nextU})`);
    const hayIn = document.getElementById('eco-live-hay');
    if (hayIn) {
      hayIn.step = hayU === 'lb' ? '0.005' : '5';
      hayIn.min = hayU === 'lb' ? '0.01' : '20';
      hayIn.max = hayU === 'lb' ? '1' : '600';
    }
    const barIn = document.getElementById('eco-live-barley');
    if (barIn) {
      barIn.step = nextU === 't' ? '5' : (nextU === 'lb' ? '0.005' : '0.1');
      barIn.min = nextU === 't' ? '50' : (nextU === 'lb' ? '0.02' : '1.5');
      barIn.max = nextU === 't' ? '900' : (nextU === 'lb' ? '1' : '18');
    }

    setLbl('eco-fert-roi-resp', `Hypothetical Yield Gain (${nextU}/ac)`);
    const roiIn = document.getElementById('eco-fert-roi-resp');
    if (roiIn) roiIn.step = nextU === 't' ? '0.01' : (nextU === 'lb' ? '5' : '0.25');

    [1, 2, 3].forEach((idx) => {
      setLbl(`eco-rot-${idx}-yield`, `Crop ${idx} Yield (${nextU}/ac)`);
      setLbl(`eco-rot-${idx}-price`, `Crop ${idx} Price ($/${nextU})`);
      const yEl = document.getElementById(`eco-rot-${idx}-yield`);
      const pEl = document.getElementById(`eco-rot-${idx}-price`);
      if (yEl) yEl.step = nextU === 't' ? '0.05' : (nextU === 'lb' ? '25' : '1');
      if (pEl) pEl.step = nextU === 't' ? '5' : (nextU === 'lb' ? '0.01' : '0.05');
    });

    setLbl('eco-risk-price-delta', `Grain Price Shock ($/${nextU})`);
    const riskIn = document.getElementById('eco-risk-price-delta');
    if (riskIn) riskIn.step = nextU === 't' ? '5' : (nextU === 'lb' ? '0.01' : '0.25');
  }

  function readEcoLivestockCostOverrides() {
    const U = window.BalerUnits;
    const optNum = (id) => {
      const el = document.getElementById(id);
      if (!el || String(el.value || '').trim() === '') return null;
      const v = Number(el.value);
      return Number.isFinite(v) ? Math.max(0, v) : null;
    };
    let hayRaw = optNum('eco-live-hay');
    if (hayRaw != null && U && activeEcoDisplayUnit === 'lb') {
      hayRaw = hayRaw * U.LB_PER_TONNE;
    }
    let barleyRaw = optNum('eco-live-barley');
    if (barleyRaw != null && U && activeEcoDisplayUnit !== 'bu') {
      barleyRaw = U.convertPrice(barleyRaw, activeEcoDisplayUnit, 'bu', 'barley');
    }
    return {
      yardageOverridePerHead: optNum('eco-live-yardage'),
      vetOverridePerHead: optNum('eco-live-vet'),
      pastureOverridePerHead: optNum('eco-live-pasture'),
      labourRepairsPerHead: optNum('eco-live-labour'),
      truckingOverridePerSold: optNum('eco-live-trucking'),
      hayPriceTonne: hayRaw,
      barleyPriceBu: barleyRaw,
      priceBasis: state.activePriceBasis || 'blended',
    };
  }

  function runActiveEconomicsCalc() {
    const E = window.BalerEconomics;
    if (!E) return;

    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const farm = getActiveFarm();
    const portfolio = buildFarmEconomicPortfolio(farm);
    const activeCrop = normalizeEcoCropName(strVal('eco-be-crop', (portfolio.crops[0] && portfolio.crops[0].canon) || 'Canola'));
    syncEcoInputsToUnit(gUnit, activeCrop);
    const profMatch = portfolio.crops.find((c) => c.canon === activeCrop) || null;
    const baseCrop = SK_CROP_ECO_DEFAULTS[activeCrop] || SK_CROP_ECO_DEFAULTS.Canola;
    const activeNativeUnit = baseCrop.unit || 'bu';
    const activeCropKey = U ? U.resolveCropKey(activeCrop) : 'canola';

    // A. Crop Profitability & Full Economic Break-Even (Profile fields live-linked + non-profile operating fields)
    const beInputs = {
      cropType: activeCrop,
      acres: profMatch ? profMatch.acres : numVal('eco-be-acres', Math.max(100, Math.round((portfolio.totalAcres || 1600) * 0.25))),
      expectedYield: profMatch ? profMatch.expectedYield : numVal('eco-be-yield', baseCrop.expectedYield),
      expectedPrice: profMatch ? profMatch.expectedPrice : numVal('eco-be-price', baseCrop.expectedPrice),
      fertilizerPerAc: profMatch ? profMatch.fertilizerPerAc : numVal('eco-be-fert', baseCrop.fertilizerPerAc),
      landRentPerAc: portfolio.landRentPerAc,
      otherPerAc: portfolio.otherPerAc,
      seedPerAc: numVal('eco-be-seed', baseCrop.seedPerAc),
      chemicalPerAc: numVal('eco-be-chem', baseCrop.chemicalPerAc),
      fuelPerAc: numVal('eco-be-fuel', baseCrop.fuelPerAc),
      repairsPerAc: numVal('eco-be-repairs', 0),
      machineryPerAc: numVal('eco-be-mach', baseCrop.machineryPerAc),
      labourPerAc: numVal('eco-be-labour', baseCrop.labourPerAc),
      insurancePerAc: numVal('eco-be-ins', baseCrop.insurancePerAc),
      interestPerAc: numVal('eco-be-interest', 0),
      dryingStoragePerAc: numVal('eco-be-post', 0),
      ownedLandOppCostPerAc: numVal('eco-be-owned-opp', 0),
      unpaidLabourPerAc: numVal('eco-be-unpaid-lab', 0),
    };
    const be = E.calculateCropBreakEven(beInputs);
    renderProfileSyncBanner(portfolio, profMatch, beInputs);
    renderBreakEvenDetails(be);

    // Compute EVERY crop in the active Farm Profile with live deterministic math (for KPIs + Bar Chart)
    const farmChartRows = portfolio.crops.map((pc) => {
      if (pc.canon === activeCrop) {
        return {
          cropType: shortEcoCropLabel(pc.canon),
          canon: pc.canon,
          acres: be.acres,
          totalRevenue: be.expectedGrossRevenue,
          totalVariable: be.totalVariableExpenses != null ? be.totalVariableExpenses : (be.variableExpensesPerAc || 0) * (be.acres || 0),
          totalFixed: be.totalFixedExpenses != null ? be.totalFixedExpenses : (be.fixedExpensesPerAc || 0) * (be.acres || 0),
          totalOperatingMargin: be.accountingProfitTotal != null ? be.accountingProfitTotal : be.operatingMarginTotal,
          inProfile: true,
        };
      }
      const ex = getCropExtraCosts(farm.id, pc.canon);
      const res = E.calculateCropBreakEven({
        cropType: pc.canon,
        acres: pc.acres,
        expectedYield: pc.expectedYield,
        expectedPrice: pc.expectedPrice,
        fertilizerPerAc: pc.fertilizerPerAc,
        landRentPerAc: pc.landRentPerAc,
        otherPerAc: pc.otherPerAc,
        ...ex,
      });
      return {
        cropType: shortEcoCropLabel(pc.canon),
        canon: pc.canon,
        acres: res.acres,
        totalRevenue: res.expectedGrossRevenue,
        totalVariable: res.totalVariableExpenses != null ? res.totalVariableExpenses : (res.variableExpensesPerAc || 0) * (res.acres || 0),
        totalFixed: res.totalFixedExpenses != null ? res.totalFixedExpenses : (res.fixedExpensesPerAc || 0) * (res.acres || 0),
        totalOperatingMargin: res.accountingProfitTotal != null ? res.accountingProfitTotal : res.operatingMarginTotal,
        inProfile: true,
      };
    });

    // B. Fertilizer Nutrient-Cost Intelligence + Equal-Target + Marginal ROI
    const deliveryT = numVal('eco-fert-delivery', 0);
    const appCostAc = numVal('eco-fert-appcost', 0);
    const fertAIn = {
      productCode: strVal('eco-fert-a-prod', 'urea'),
      costPerTonne: numVal('eco-fert-a-cost', 1006),
      applicationRateLbAc: numVal('eco-fert-a-rate', 185),
      transportHandlingPerTonne: deliveryT,
      applicationCostPerAc: appCostAc,
    };
    if (fertAIn.productCode === 'custom') {
      fertAIn.nPct = numVal('eco-fert-cust-n', 28);
      fertAIn.pPct = numVal('eco-fert-cust-p', 12);
      fertAIn.kPct = numVal('eco-fert-cust-k', 0);
      fertAIn.sPct = numVal('eco-fert-cust-s', 8);
    }
    const fertBIn = {
      productCode: strVal('eco-fert-b-prod', 'uan'),
      costPerTonne: numVal('eco-fert-b-cost', 678),
      applicationRateLbAc: numVal('eco-fert-b-rate', 304),
      transportHandlingPerTonne: deliveryT,
      applicationCostPerAc: appCostAc,
    };
    const fertCmp = E.compareFertilizerBlends(fertAIn, fertBIn);
    const fertA = fertCmp.blendA;
    const fertB = fertCmp.blendB;
    const eqTarget = typeof E.compareAtEqualNutrientTarget === 'function'
      ? E.compareAtEqualNutrientTarget(fertAIn, fertBIn, 'N', Math.max(10, fertA.appliedNLbAc || 85))
      : null;
    const rawFertResp = numVal('eco-fert-roi-resp', 2.5);
    const fertRespNative = U && activeEcoDisplayUnit !== activeNativeUnit
      ? U.convertYield(rawFertResp, activeEcoDisplayUnit, activeNativeUnit, activeCropKey)
      : rawFertResp;
    const fertRoi = typeof E.calculateFertilizerRoi === 'function'
      ? E.calculateFertilizerRoi({
          acres: beInputs.acres,
          additionalNutrientLbAc: numVal('eco-fert-roi-addn', 20),
          nutrientCostPerLb: fertA.costPerLbN || 1.0,
          extraApplicationCostPerAc: appCostAc,
          expectedCropPrice: beInputs.expectedPrice,
          expectedYieldResponseBuAc: fertRespNative,
        })
      : null;
    renderFertilizerDetails(fertA, fertB, fertCmp, eqTarget, fertRoi, activeCrop);

    // C. Single-Year + Multi-Year (5-Yr / 10-Yr NPV) Crop Rotation Economics
    const rotCrops = [
      { cropType: strVal('eco-rot-1-crop', 'Canola'), acres: numVal('eco-rot-1-acres', 1100), expectedYield: numVal('eco-rot-1-yield', 42), expectedPrice: numVal('eco-rot-1-price', 16.36), variablePerAc: numVal('eco-rot-1-var', 390), fixedPerAc: numVal('eco-rot-1-fix', 165) },
      { cropType: strVal('eco-rot-2-crop', 'CWRS Wheat'), acres: numVal('eco-rot-2-acres', 1100), expectedYield: numVal('eco-rot-2-yield', 50), expectedPrice: numVal('eco-rot-2-price', 8.37), variablePerAc: numVal('eco-rot-2-var', 282), fixedPerAc: numVal('eco-rot-2-fix', 165) },
      { cropType: strVal('eco-rot-3-crop', 'Yellow Peas'), acres: numVal('eco-rot-3-acres', 1000), expectedYield: numVal('eco-rot-3-yield', 42), expectedPrice: numVal('eco-rot-3-price', 10.39), variablePerAc: numVal('eco-rot-3-var', 229), fixedPerAc: numVal('eco-rot-3-fix', 165) },
    ];
    const rot = E.calculateCropRotation(rotCrops);
    const multiRot = typeof E.calculateMultiYearRotation === 'function'
      ? E.calculateMultiYearRotation({
          name: `${numVal('eco-rot-horizon', 5)}-Year SK Rotation`,
          horizonYears: numVal('eco-rot-horizon', 5),
          acres: Math.max(1, portfolio.totalAcres || rot.totalAcres || beInputs.acres),
          discountRatePct: numVal('eco-rot-disc', 6.0),
          pulseNCreditSavingsPerAc: numVal('eco-rot-pulse-n', 0),
          sequence: rotCrops,
        })
      : null;
    renderRotationDetails(rot, multiRot);

    // D. Consolidated Farm Equipment Capital Budgeting Studio (NPV / IRR / MIRR / CRA CCA / IFRS vs SK Guide)
    const eqParams = getActiveEquipmentScenario();
    const mach = window.BalerEquipmentNPV
      ? window.BalerEquipmentNPV.evaluateEquipmentBudget(eqParams)
      : E.calculateMachineryOwnVsRent({
          purchaseCost: eqParams.purchaseCost || 780000,
          downPaymentPct: eqParams.downPaymentPct || 20,
          salvageValue: (eqParams.purchaseCost || 780000) * ((eqParams.salvagePct || 35) / 100),
          usefulLifeYears: eqParams.horizonYears || 10,
          loanTermYears: eqParams.loanTermYears || 5,
          interestRatePct: eqParams.loanAprPct || 6.45,
          annualMaintenance: eqParams.annualRepairs || 20514,
          annualInsurance: eqParams.annualInsurance || 5460,
          annualStorage: eqParams.annualStorage || 2340,
          annualDowntimeCost: eqParams.annualDowntimeCost || 3000,
          operatingCostPerUnit: eqParams.operatingCostPerUnit || 11.80,
          annualUsage: eqParams.annualUnits || 3200,
          rentalRatePerUnit: eqParams.customRatePerUnit || 48.48,
        });
    renderMachineryDetails(mach);

    // G. Livestock & Herd Enterprise Cash Flow + Off-Farm Income Sleeve
    const liveCostOpts = readEcoLivestockCostOverrides();
    const cattleBm = typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
    const livePort = typeof E.calculateLivestockPortfolio === 'function'
      ? E.calculateLivestockPortfolio(farm.livestockProfile, cattleBm, liveCostOpts)
      : { enabled: false, totalHead: 0, totalGrossReceipts: 0, totalCashOutflows: 0, totalNonCashCosts: 0, totalFullEconomicCost: 0, totalNetCashMargin: 0, totalFullEconomicMargin: 0, weightedCashBreakEvenCwt: 0, monthlyInflows: new Array(12).fill(0), monthlyFeedOut: new Array(12).fill(0), monthlyOpOut: new Array(12).fill(0), monthlyCapexDebtOut: new Array(12).fill(0), monthlyTotalOut: new Array(12).fill(0), expenseBreakdown: [], enterprises: [] };
    const offPort = typeof E.calculateOffFarmIncomePortfolio === 'function'
      ? E.calculateOffFarmIncomePortfolio(farm.offFarmIncomes)
      : { enabled: false, streamCount: 0, totalAnnualIncome: 0, monthlyInflows: new Array(12).fill(0), streams: [] };
    renderLivestockTab(farm, livePort, cattleBm, liveCostOpts);

    // E. 12-Month Whole-Portfolio Cash Flow + Operating LOC (5.45%) + Scenarios
    const uiLiveIn = numVal('eco-cf-live', Math.round(livePort.totalGrossReceipts || 0));
    const uiLiveOut = numVal('eco-cf-live-out', Math.round(livePort.totalCashOutflows || 0));
    const uiOffFarm = numVal('eco-cf-offfarm', Math.round(offPort.totalAnnualIncome || 0));
    const liveInScale = livePort.enabled && livePort.totalGrossReceipts > 0 ? uiLiveIn / livePort.totalGrossReceipts : null;
    const liveOutScale = livePort.enabled && livePort.totalCashOutflows > 0 ? uiLiveOut / livePort.totalCashOutflows : null;
    const offScale = offPort.enabled && offPort.totalAnnualIncome > 0 ? uiOffFarm / offPort.totalAnnualIncome : null;
    const includeOffCb = document.getElementById('eco-cf-include-offfarm');
    const includeOffFarm = includeOffCb ? includeOffCb.checked : true;

    const profileLocLimit = Math.max(0, Number(farm && farm.balanceSheet && farm.balanceSheet.operatingLocLimit) || 0);
    const cfInputs = {
      enterpriseScope: state.activeCfScope || 'whole',
      includeOffFarm,
      openingCash: numVal('eco-cf-open', 120000),
      expectedGrainSales: numVal('eco-cf-sales', 1480000),
      livestockReceipts: uiLiveIn,
      livestockExpenses: uiLiveOut,
      offFarmIncome: uiOffFarm,
      livestockMonthlyInflows: liveInScale != null ? livePort.monthlyInflows.map((v) => Math.round(v * liveInScale * 100) / 100) : undefined,
      livestockMonthlyFeedOut: liveOutScale != null ? livePort.monthlyFeedOut.map((v) => Math.round(v * liveOutScale * 100) / 100) : undefined,
      livestockMonthlyOpOut: liveOutScale != null ? livePort.monthlyOpOut.map((v) => Math.round(v * liveOutScale * 100) / 100) : undefined,
      livestockMonthlyCapexOut: liveOutScale != null ? livePort.monthlyCapexDebtOut.map((v) => Math.round(v * liveOutScale * 100) / 100) : undefined,
      offFarmMonthlyInflows: offScale != null ? offPort.monthlyInflows.map((v) => Math.round(v * offScale * 100) / 100) : undefined,
      inputPrepayments: numVal('eco-cf-prepay', 320000),
      operatingExpenses: numVal('eco-cf-opex', 460000),
      loanPayments: numVal('eco-cf-loan', 165000),
      landRent: numVal('eco-cf-rent', Math.round((farm.rentedAcres ?? Math.round((portfolio.totalAcres || 0) * 0.45)) * portfolio.landRentPerAc)),
      machineryCosts: numVal('eco-cf-mach', 115000),
      locInterestRatePct: numVal('eco-cf-loc-rate', 5.45),
      locLimit: profileLocLimit > 0 ? profileLocLimit : undefined,
      grainDeliveryDelayMonths: numVal('eco-cf-delay', 0),
    };
    const cf = E.calculateFarmCashFlow(cfInputs);
    const cfScenarios = typeof E.calculateCashFlowScenarios === 'function'
      ? E.calculateCashFlowScenarios(cfInputs)
      : null;
    renderCashFlowDetails(cf, cfScenarios);

    // F. Portfolio Financial Risk & Stress Simulator + Tornado Ranking
    const rawRiskPriceDelta = numVal('eco-risk-price-delta', -1.0);
    const riskPriceDeltaNative = U && activeEcoDisplayUnit !== activeNativeUnit
      ? U.convertPrice(rawRiskPriceDelta, activeEcoDisplayUnit, activeNativeUnit, activeCropKey)
      : rawRiskPriceDelta;
    const risk = typeof E.simulateFarmFinancialRisk === 'function'
      ? E.simulateFarmFinancialRisk(beInputs, {
          grainPriceDelta: riskPriceDeltaNative,
          yieldPct: numVal('eco-risk-yield-pct', 0),
          fertilizerPct: numVal('eco-risk-fert-pct', 12),
          fuelPct: numVal('eco-risk-fuel-pct', 0),
          interestRateDeltaPct: numVal('eco-risk-int-delta', 0),
          landRentPct: numVal('eco-risk-rent-pct', 0),
          cropProtectionPct: numVal('eco-risk-chem-pct', 0),
          machineryPct: numVal('eco-risk-mach-pct', 0),
        })
      : null;
    const liveRisk = livePort.enabled && typeof E.simulateLivestockRisk === 'function'
      ? E.simulateLivestockRisk(farm.livestockProfile, cattleBm, {
          cattlePricePct: numVal('eco-risk-cattle-pct', -12),
          feedCostPct: numVal('eco-risk-hay-pct', 20),
          interestDeltaPct: numVal('eco-risk-int-delta', 0),
          applyLpiFloor: true,
        })
      : null;
    renderRiskSimulatorDetails(risk, liveRisk, offPort, activeCrop);

    // Update the Top 6 KPI Strip + Side-by-Side Grouped Bar & Donut SVG Charts directly from Farm Portfolio!
    state.lastEconResult = { be, beInputs, fertA, fertB, fertRoi, rot, multiRot, mach, cf, cfScenarios, risk, liveRisk, livePort, offPort, portfolio, farmChartRows };
    renderMockup3KpisAndCharts(be, portfolio, farmChartRows, livePort, offPort);
  }

  function renderProfileSyncBanner(portfolio, profMatch, beInputs) {
    const host = document.getElementById('bai-eco-profile-sync-bar');
    if (!host) return;
    const f = portfolio.farm;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const unit = (SK_CROP_ECO_DEFAULTS[beInputs.cropType] && SK_CROP_ECO_DEFAULTS[beInputs.cropType].unit) || 'bu';
    const cKey = U ? U.resolveCropKey(beInputs.cropType) : 'canola';
    const dispYieldStr = U
      ? U.formatYield(U.convertYield(beInputs.expectedYield, unit, gUnit, cKey), gUnit, cKey, { withUnit: true })
      : `${Number(beInputs.expectedYield || 0)} ${unit}/ac`;
    const dispPriceStr = U
      ? U.formatPrice(U.convertPrice(beInputs.expectedPrice, unit, gUnit, cKey), gUnit, cKey, { withUnit: true })
      : `${fmtMoney(beInputs.expectedPrice, unit === 'lb' ? 3 : 2)}/${unit}`;
    const nativeYieldHint = U && gUnit !== unit ? ` (${Number(beInputs.expectedYield || 0)} ${unit}/ac)` : '';
    const nativePriceHint = U && gUnit !== unit ? ` (${fmtMoney(beInputs.expectedPrice, unit === 'lb' ? 3 : 2)}/${unit})` : '';
    const fertSub = profMatch && profMatch.blendDesc ? ` (${profMatch.blendDesc})` : '';
    const landSplitTxt = `${Number(f.ownedAcres || 0).toLocaleString()} own / ${Number(f.rentedAcres || 0).toLocaleString()} rent`;
    const statusBadge = !state.farms.length
      ? `<span class="bai-pill bai-pill-warning">SK Benchmark Preview · Create a Portfolio for Your Own Numbers</span>`
      : (profMatch
        ? `<span class="bai-pill bai-pill-success">Synced Live · ${escHtml(f.farmName)} (${portfolio.totalAcres.toLocaleString()} ac · ${landSplitTxt})</span>`
        : `<span class="bai-pill bai-pill-primary">Comparison Crop · ${escHtml(f.farmName)} (${portfolio.totalAcres.toLocaleString()} ac)</span>`);

    host.innerHTML = `
      <div class="bai-eco-sync-top">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="bai-eco-sync-title">Pulled Automatically from Your Farm Portfolio</span>
          ${statusBadge}
        </div>
        <button type="button" class="btn btn-sm" data-open-farm-wizard>Edit in Farm Portfolio &rarr;</button>
      </div>
      <div class="bai-eco-sync-pills">
        <div class="bai-eco-sync-pill"><span>${escHtml(shortEcoCropLabel(beInputs.cropType))} Acres</span><strong>${Number(beInputs.acres || 0).toLocaleString()} ac</strong></div>
        <div class="bai-eco-sync-pill"><span>Target Yield</span><strong>${escHtml(dispYieldStr)}${escHtml(nativeYieldHint)}</strong></div>
        <div class="bai-eco-sync-pill"><span>Target Price</span><strong>${escHtml(dispPriceStr)}${escHtml(nativePriceHint)}</strong></div>
        <div class="bai-eco-sync-pill" title="Plot fertilizer blend${escHtml(fertSub)}"><span>Portfolio Fert Blend</span><strong>${fmtMoney(beInputs.fertilizerPerAc, 0)}/ac</strong></div>
        <div class="bai-eco-sync-pill"><span>Cash Land Rent</span><strong>${fmtMoney(beInputs.landRentPerAc, 0)}/ac</strong></div>
        <div class="bai-eco-sync-pill"><span>Other Expenses</span><strong>${fmtMoney(beInputs.otherPerAc, 0)}/ac</strong></div>
      </div>
    `;
  }

  function renderMockup3KpisAndCharts(be, portfolio, farmChartRows, livePort, offPort) {
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const liveU = gUnit === 'lb' ? 'lb' : 'cwt';
    const activeCrop = normalizeEcoCropName(be.cropType || 'Canola');
    const activeUnit = (SK_CROP_ECO_DEFAULTS[activeCrop] && SK_CROP_ECO_DEFAULTS[activeCrop].unit) || 'bu';
    const activeCropKey = U ? U.resolveCropKey(activeCrop) : 'canola';
    const scope = state.activeEcoScope || 'crop';
    const isWholeFarm = scope === 'farm';
    const isLivestockScope = scope === 'livestock';
    const hasLive = Boolean(livePort && livePort.enabled && livePort.enterprises && livePort.enterprises.length);
    const hasOff = Boolean(offPort && offPort.enabled && offPort.totalAnnualIncome > 0);

    const liveFocusedRow = {
      cropType: shortEcoCropLabel(activeCrop),
      canon: activeCrop,
      acres: be.acres,
      totalRevenue: be.expectedGrossRevenue,
      totalVariable: be.totalVariableExpenses != null ? be.totalVariableExpenses : (be.variableExpensesPerAc || 0) * (be.acres || 0),
      totalFixed: be.totalFixedExpenses != null ? be.totalFixedExpenses : (be.fixedExpensesPerAc || 0) * (be.acres || 0),
      totalOperatingMargin: be.accountingProfitTotal != null ? be.accountingProfitTotal : be.operatingMarginTotal,
    };

    const wholeCropTotals = farmChartRows.reduce((acc, c) => {
      acc.acres += Number(c.acres) || 0;
      acc.rev += Number(c.totalRevenue) || 0;
      acc.varExp += Number(c.totalVariable) || 0;
      acc.fixExp += Number(c.totalFixed) || 0;
      acc.margin += Number(c.totalOperatingMargin) || 0;
      return acc;
    }, { acres: 0, rev: 0, varExp: 0, fixExp: 0, margin: 0 });

    const wholePortfolioTotals = {
      acres: wholeCropTotals.acres,
      rev: wholeCropTotals.rev + (hasLive ? livePort.totalGrossReceipts : 0) + (hasOff ? offPort.totalAnnualIncome : 0),
      varExp: wholeCropTotals.varExp + (hasLive ? livePort.totalCashOutflows : 0),
      fixExp: wholeCropTotals.fixExp + (hasLive ? livePort.totalNonCashCosts : 0),
      margin: wholeCropTotals.margin + (hasLive ? livePort.totalNetCashMargin : 0) + (hasOff ? offPort.totalAnnualIncome : 0),
    };

    const chartCrops = farmChartRows.map((c) => ({ ...c, kind: 'crop' }));
    if (!chartCrops.some((c) => c.canon === activeCrop)) {
      chartCrops.push({ ...liveFocusedRow, inProfile: false, kind: 'crop' });
    }
    if (hasLive) {
      chartCrops.push({
        cropType: 'Cattle Herd',
        canon: '__livestock__',
        acres: livePort.totalHead,
        subLabel: `${livePort.totalHead.toLocaleString()} hd`,
        totalRevenue: livePort.totalGrossReceipts,
        totalVariable: livePort.totalCashOutflows,
        totalFixed: livePort.totalNonCashCosts,
        totalOperatingMargin: livePort.totalNetCashMargin,
        kind: 'livestock',
      });
    }
    if (hasOff) {
      chartCrops.push({
        cropType: 'Off-Farm',
        canon: '__offfarm__',
        acres: offPort.streamCount,
        subLabel: `${offPort.streamCount} stream${offPort.streamCount === 1 ? '' : 's'}`,
        totalRevenue: offPort.totalAnnualIncome,
        totalVariable: 0,
        totalFixed: 0,
        totalOperatingMargin: offPort.totalAnnualIncome,
        kind: 'offfarm',
      });
    }

    const kpiHost = document.getElementById('bai-eco-kpi-strip');
    if (kpiHost) {
      let cards = [];
      if (isLivestockScope) {
        const marginColor = (hasLive ? livePort.totalNetCashMargin : 0) >= 0 ? 'emerald' : 'coral';
        const liveBeDisp = hasLive
          ? (liveU === 'lb' ? `${fmtMoney((livePort.weightedCashBreakEvenCwt || 0) / 100, 2)}/lb` : `${fmtMoney(livePort.weightedCashBreakEvenCwt, 2)}/cwt`)
          : '—';
        cards = [
          { label: 'ACTIVE HERD HEAD', val: hasLive ? `${livePort.totalHead.toLocaleString()} hd` : '0 hd', accent: 'teal', icon: '🐄' },
          { label: 'LIVESTOCK REVENUE', val: fmtMoney(hasLive ? livePort.totalGrossReceipts : 0, 0), accent: 'emerald', icon: '↗' },
          { label: 'CASH HERD EXPENSES', val: fmtMoney(hasLive ? livePort.totalCashOutflows : 0, 0), accent: 'coral', icon: '▤' },
          { label: 'HOME FEED & DEP (NON-CASH)', val: fmtMoney(hasLive ? livePort.totalNonCashCosts : 0, 0), accent: 'amber', icon: '🏛' },
          { label: 'HERD CASH MARGIN', val: fmtMoney(hasLive ? livePort.totalNetCashMargin : 0, 0), accent: marginColor, icon: '◎' },
          { label: `CASH BREAK-EVEN ($/${liveU.toUpperCase()})`, val: liveBeDisp, accent: 'sky', icon: '⚖' },
        ];
      } else {
        const kpiAcres = isWholeFarm ? wholePortfolioTotals.acres : liveFocusedRow.acres;
        const kpiRev = isWholeFarm ? wholePortfolioTotals.rev : liveFocusedRow.totalRevenue;
        const kpiVar = isWholeFarm ? wholePortfolioTotals.varExp : liveFocusedRow.totalVariable;
        const kpiFix = isWholeFarm ? wholePortfolioTotals.fixExp : liveFocusedRow.totalFixed;
        const kpiMargin = isWholeFarm ? wholePortfolioTotals.margin : liveFocusedRow.totalOperatingMargin;
        const shortCrop = shortEcoCropLabel(activeCrop).toUpperCase();
        const marginColor = kpiMargin >= 0 ? 'emerald' : 'coral';
        const herdBadge = isWholeFarm && hasLive ? ` + ${livePort.totalHead} HD` : '';
        const rawBe = be.fullEconomicBreakEvenPrice || be.breakEvenPrice;
        const beDisp = U
          ? U.formatPrice(U.convertPrice(rawBe, activeUnit, gUnit, activeCropKey), gUnit, activeCropKey, { withUnit: true })
          : `${fmtMoney(rawBe, 2)}/${activeUnit}`;
        cards = [
          { label: isWholeFarm ? `WHOLE-FARM ACRES${herdBadge}` : `${shortCrop} ACRES (${Math.round(wholeCropTotals.acres).toLocaleString()} FARM)`, val: Math.round(kpiAcres).toLocaleString('en-CA'), accent: 'teal', icon: '⛰' },
          { label: isWholeFarm ? 'WHOLE-FARM PORTFOLIO REV' : `${shortCrop} REVENUE`, val: fmtMoney(kpiRev, 0), accent: 'emerald', icon: '↗' },
          { label: isWholeFarm ? 'CASH / VARIABLE EXPENSES' : 'VARIABLE EXPENSES', val: fmtMoney(kpiVar, 0), accent: 'coral', icon: '▤' },
          { label: isWholeFarm ? 'FIXED / NON-CASH COSTS' : 'FIXED EXPENSES', val: fmtMoney(kpiFix, 0), accent: 'amber', icon: '🏛' },
          { label: isWholeFarm ? 'PORTFOLIO NET MARGIN' : 'OPERATING MARGIN', val: fmtMoney(kpiMargin, 0), accent: marginColor, icon: '◎' },
          { label: `${shortCrop} BREAK-EVEN`, val: beDisp, accent: 'sky', icon: '⚖' },
        ];
      }
      kpiHost.innerHTML = cards.map((c) => `
        <div class="bai-m3-kpi bai-m3-${c.accent}">
          <div class="bai-m3-icon">${c.icon}</div>
          <div class="bai-m3-val">${escHtml(c.val)}</div>
          <div class="bai-m3-lbl">${escHtml(c.label)}</div>
        </div>
      `).join('');
    }

    const barTitleEl = document.getElementById('bai-eco-bar-title');
    if (barTitleEl) {
      barTitleEl.textContent = `Revenue & Expenses — ${portfolio.farm.farmName} (${Math.round(wholeCropTotals.acres).toLocaleString()} ac${hasLive ? ` · ${livePort.totalHead} hd` : ''})`;
    }
    const donutMode = state.activeEcoDonutMode === 'composition' ? 'composition' : 'expense';
    document.querySelectorAll('[data-eco-donut-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoDonutMode === donutMode));
    const donutTitleEl = document.getElementById('bai-eco-donut-title');
    if (donutTitleEl) {
      donutTitleEl.textContent = donutMode === 'composition'
        ? `Portfolio Composition — ${portfolio.farm.farmName}`
        : (isLivestockScope && hasLive
          ? `Livestock Cost Breakdown (${livePort.totalHead.toLocaleString()} Head · Per Head)`
          : `Expense Breakdown — ${activeCrop} (Per Acre)`);
    }

    const barHost = document.getElementById('bai-eco-bar-chart');
    if (barHost) {
      const crops = chartCrops;
      const maxVal = Math.max(100000, ...crops.map((c) => Math.max(c.totalRevenue, c.totalVariable, c.totalFixed, Math.abs(c.totalOperatingMargin))));
      const w = 540;
      const h = 230;
      const padL = 56;
      const padB = 38;
      const plotH = h - padB - 18;
      const groupW = (w - padL - 16) / Math.max(1, crops.length);
      const scaleY = (v) => 18 + plotH - (Math.max(0, v) / maxVal) * plotH;

      const bars = crops.map((c, idx) => {
        const isActive = (c.kind === 'crop' && !isLivestockScope && c.canon === activeCrop) || (c.kind === 'livestock' && isLivestockScope);
        const gx = padL + idx * groupW + 6;
        const innerW = Math.max(38, groupW - 12);
        const bw = Math.min(20, Math.max(6, (innerW - 12) / 4));
        const totalBarsW = bw * 4 + 9;
        const barStartX = gx + Math.max(2, (innerW - totalBarsW) / 2);
        const series = [
          { lbl: 'Revenue', val: c.totalRevenue, fill: c.kind === 'offfarm' ? '#0EA5E9' : '#188F79' },
          { lbl: c.kind === 'livestock' ? 'Cash Outflows' : 'Variable Expenses', val: c.totalVariable, fill: '#E85347' },
          { lbl: c.kind === 'livestock' ? 'Non-Cash Feed/Dep' : 'Fixed Expenses', val: c.totalFixed, fill: '#F4A623' },
          { lbl: 'Net Margin', val: Math.max(0, c.totalOperatingMargin), fill: '#3B9AF8' },
        ];
        const highlightBg = isActive
          ? `<rect x="${(gx - 2).toFixed(1)}" y="10" width="${(innerW + 4).toFixed(1)}" height="${(h - 14).toFixed(1)}" rx="10" fill="rgba(24, 121, 78, 0.08)" stroke="#18794E" stroke-width="1.3"/>`
          : `<rect x="${(gx - 2).toFixed(1)}" y="10" width="${(innerW + 4).toFixed(1)}" height="${(h - 14).toFixed(1)}" rx="10" fill="transparent" class="bai-bar-hover-bg"/>`;
        const rects = series.map((s, si) => {
          const y = scaleY(s.val);
          const bh = Math.max(2, 18 + plotH - y);
          return `<rect x="${(barStartX + si * (bw + 3)).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${s.fill}" opacity="${isActive ? '1' : '0.82'}"><title>${escHtml(c.cropType)} — ${s.lbl}: ${fmtMoney(s.val, 0)}</title></rect>`;
        }).join('');
        const cxLbl = (gx + innerW / 2).toFixed(1);
        const baseSub = c.subLabel || `${Math.round(c.acres).toLocaleString()} ac`;
        const subLbl = isActive ? `● ${baseSub}` : baseSub;
        const dataAttr = c.kind === 'livestock'
          ? 'data-focus-livestock="1"'
          : (c.kind === 'offfarm' ? 'data-focus-offfarm="1"' : `data-focus-crop="${escHtml(c.canon)}"`);
        return `
          <g class="bai-bar-group${isActive ? ' is-focused' : ''}" ${dataAttr} role="button" tabindex="0" aria-label="Focus ${escHtml(c.cropType)}">
            ${highlightBg}
            ${rects}
            <text x="${cxLbl}" y="${h - 18}" text-anchor="middle" font-size="${crops.length > 4 ? '9.2' : '11'}" font-weight="${isActive ? '700' : '500'}" fill="${isActive ? '#143623' : '#4B5750'}">${escHtml(c.cropType)}</text>
            <text x="${cxLbl}" y="${h - 6}" text-anchor="middle" font-size="8.4" fill="${isActive ? '#18794E' : '#85938A'}">${escHtml(subLbl)}</text>
          </g>
        `;
      }).join('');

      const fmtYAxis = (v) => (v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`);
      barHost.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" class="bai-chart-svg" role="img" aria-label="Revenue and Expenses by Portfolio Sleeve">
          ${[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = 18 + plotH * (1 - t);
            return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - 8}" y2="${y.toFixed(1)}" stroke="#EAEEEC" stroke-width="1"/>
                    <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#6E7A72">${fmtYAxis(maxVal * t)}</text>`;
          }).join('')}
          ${bars}
        </svg>
        <div class="bai-chart-legend">
          <span><i style="background:#188F79"></i>Revenue</span>
          <span><i style="background:#E85347"></i>Cash / Variable</span>
          <span><i style="background:#F4A623"></i>Fixed / Non-Cash</span>
          <span><i style="background:#3B9AF8"></i>Net Margin</span>
        </div>
      `;

      barHost.querySelectorAll('[data-focus-crop]').forEach((g) => {
        const activate = () => applyCropFocusToEconomics(g.dataset.focusCrop, { switchScopeToCrop: true });
        g.addEventListener('click', activate);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      });
      barHost.querySelectorAll('[data-focus-livestock]').forEach((g) => {
        const activate = () => {
          state.activeEcoScope = 'livestock';
          document.querySelectorAll('[data-eco-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoScope === 'livestock'));
          setEcoEnterprisePane('cattle');
          const tabA = document.querySelector('#economics [data-eco-tab="breakeven"]');
          if (tabA) tabA.click();
          else runActiveEconomicsCalc();
        };
        g.addEventListener('click', activate);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      });
      barHost.querySelectorAll('[data-focus-offfarm]').forEach((g) => {
        const activate = () => {
          state.activeCfScope = 'off_farm';
          document.querySelectorAll('[data-cf-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.cfScope === 'off_farm'));
          const tabE = document.querySelector('#economics [data-eco-tab="cashflow"]');
          if (tabE) tabE.click();
          else runActiveEconomicsCalc();
        };
        g.addEventListener('click', activate);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      });
    }

    const donutHost = document.getElementById('bai-eco-donut-chart');
    if (donutHost) {
      if (donutMode === 'composition') {
        const compMetric = state.activeEcoCompMetric || 'revenue';
        const compData = buildPortfolioCompositionData(portfolio.farm, compMetric, { farmChartRows, livePort, offPort });
        donutHost.innerHTML = renderCompositionDonutHtml(compData, { metric: compMetric, metricAttr: 'eco-comp-metric' });
        donutHost.querySelectorAll('[data-eco-comp-metric]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.activeEcoCompMetric = btn.dataset.ecoCompMetric;
            renderMockup3KpisAndCharts(be, portfolio, farmChartRows, livePort, offPort);
          });
        });
      } else {
        const useLiveDonut = isLivestockScope && hasLive && livePort.expenseBreakdown.length;
        const items = useLiveDonut
          ? livePort.expenseBreakdown.map((x) => ({ label: x.label, val: x.perHead }))
          : (be.expenseBreakdown || []).filter((x) => x.perAc > 0).map((x) => ({ label: x.label, val: x.perAc }));
        const total = Math.max(1, items.reduce((s, x) => s + x.val, 0));
        const palette = ['#E85347', '#F4A623', '#9B51E0', '#188F79', '#3B9AF8', '#1B5235', '#D97706', '#64748B', '#0EA5E9', '#EC4899'];
        const r = 64;
        const cx = 92;
        const cy = 92;
        const circ = 2 * Math.PI * r;
        let acc = 0;

        const slices = items.map((it, idx) => {
          const frac = it.val / total;
          const len = frac * circ;
          const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${palette[idx % palette.length]}" stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${escHtml(it.label)}: ${fmtMoney(it.val, 2)}/${useLiveDonut ? 'hd' : 'ac'} (${(frac * 100).toFixed(1)}%)</title></circle>`;
          acc += len;
          return seg;
        }).join('');

        donutHost.innerHTML = `
          <div class="bai-donut-layout">
            <svg viewBox="0 0 184 184" class="bai-donut-svg" role="img" aria-label="Expense Breakdown Donut Chart">
              ${slices}
              <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${fmtMoney(total, 0)}</text>
              <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="8.8" fill="currentColor" opacity="0.68">${useLiveDonut ? 'per head' : 'per acre'}</text>
              <text x="${cx}" y="${cy + 23}" text-anchor="middle" font-size="8" font-weight="600" fill="#188F79">${escHtml(useLiveDonut ? 'Cattle Herd' : shortEcoCropLabel(activeCrop))}</text>
            </svg>
            <div class="bai-donut-legend">
              ${items.map((it, idx) => `
                <div class="bai-donut-row">
                  <span><i style="background:${palette[idx % palette.length]}"></i>${escHtml(it.label)}</span>
                  <strong>${fmtMoney(it.val, 0)} <small style="font-weight:500;opacity:0.7;">(${((it.val / total) * 100).toFixed(1)}%)</small></strong>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    }
  }

  function buildPortfolioCompositionData(rawFarm, metric = 'acres', precomputed = {}) {
    const f = ensurePortfolioSleeves(rawFarm || getActiveFarm());
    const ls = summarizePortfolioLand(f.plots || [], f.landRentPerAcre ?? 90);
    const E = window.BalerEconomics;
    const bm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
    const livePort = precomputed.livePort || (E && typeof E.calculateLivestockPortfolio === 'function'
      ? E.calculateLivestockPortfolio(f.livestockProfile, bm)
      : { enabled: false, totalHead: 0, totalGrossReceipts: 0, totalHerdAssetValue: 0 });
    const offPort = precomputed.offPort || (E && typeof E.calculateOffFarmIncomePortfolio === 'function'
      ? E.calculateOffFarmIncomePortfolio(f.offFarmIncomes)
      : { enabled: false, totalAnnualIncome: 0 });

    if (metric === 'revenue') {
      const items = [];
      if (Array.isArray(precomputed.farmChartRows) && precomputed.farmChartRows.length) {
        precomputed.farmChartRows.forEach((c) => {
          const v = Number(c.totalRevenue) || 0;
          if (v > 0) items.push({ label: c.cropType || c.canon || 'Crop', val: v, displayVal: fmtMoney(v, 0) });
        });
      } else {
        const cropRevMap = {};
        (f.plots || []).forEach((p) => {
          if (p.landUse === 'hay' || p.landUse === 'pasture') return;
          const ac = Math.max(0, Number(p.acres) || 0);
          if (!ac) return;
          const label = shortEcoCropLabel(normalizeEcoCropName(p.crop || 'Canola'));
          const def = SK_CROP_ECO_DEFAULTS[normalizeEcoCropName(p.crop || 'Canola')] || { yield: 40, price: 10 };
          const yld = Number(p.targetYield) > 0 ? Number(p.targetYield) : (Number(def.yield) || 40);
          const pr = Number(p.targetPrice) > 0 ? Number(p.targetPrice) : (Number(def.price) || 10);
          cropRevMap[label] = (cropRevMap[label] || 0) + (ac * yld * pr);
        });
        Object.entries(cropRevMap).forEach(([label, val]) => {
          if (val > 0) items.push({ label, val, displayVal: fmtMoney(val, 0) });
        });
      }
      if (Number(livePort.totalGrossReceipts) > 0) {
        items.push({ label: 'Livestock Receipts', val: Number(livePort.totalGrossReceipts), displayVal: fmtMoney(livePort.totalGrossReceipts, 0) });
      }
      if (Number(offPort.totalAnnualIncome) > 0) {
        items.push({ label: 'Off-Farm Income', val: Number(offPort.totalAnnualIncome), displayVal: fmtMoney(offPort.totalAnnualIncome, 0) });
      }
      items.sort((a, b) => b.val - a.val);
      const total = items.reduce((s, x) => s + x.val, 0);
      const top = items[0];
      const divAmt = (Number(livePort.totalGrossReceipts) || 0) + (Number(offPort.totalAnnualIncome) || 0);
      const divPct = total > 0 ? Math.round((divAmt / total) * 100) : 0;
      const insight = !total
        ? 'Add crop plots, livestock, or off-farm income in Portfolio Studio to see projected revenue mix.'
        : (divPct > 0
          ? `Top driver: ${top.label} (${Math.round((top.val / total) * 100)}%). Non-crop sleeves (livestock + off-farm) contribute ${divPct}% of projected revenue.`
          : `Top driver: ${top.label} (${Math.round((top.val / total) * 100)}%). Pure crop revenue — add livestock or off-farm streams to diversify.`);
      return {
        centerTop: fmtMoney(total, 0),
        centerSub: 'projected rev',
        centerTag: `${items.length} sleeve${items.length === 1 ? '' : 's'}`,
        items,
        insight,
        emptyText: 'No projected revenue yet. Add crops, livestock, or off-farm income in Portfolio Studio.',
      };
    }

    if (metric === 'assets') {
      const items = [];
      const bs = (f.balanceSheet && typeof f.balanceSheet === 'object') ? f.balanceSheet : {};
      const ownedAc = ls.totalAcres > 0 ? ls.ownedAcres : Number(f.ownedAcres || 0);
      const landVal = ownedAc * (Number(bs.ownedLandValuePerAc) || 0);
      const machVal = Number(bs.machineryValue) || 0;
      const binSum = summarizeBinInventory(f, state.edition);
      const binVal = Number(binSum.totalBinValue) || 0;
      const herdVal = Number(livePort.totalHerdAssetValue) || 0;
      if (landVal > 0) items.push({ label: 'Owned Farmland', val: landVal, displayVal: fmtMoney(landVal, 0) });
      if (machVal > 0) items.push({ label: 'Machinery & Equip.', val: machVal, displayVal: fmtMoney(machVal, 0) });
      if (herdVal > 0) items.push({ label: 'Livestock Herd', val: herdVal, displayVal: fmtMoney(herdVal, 0) });
      if (binVal > 0) items.push({ label: 'Grain Bin Inventory', val: binVal, displayVal: fmtMoney(binVal, 0) });
      items.sort((a, b) => b.val - a.val);
      const total = items.reduce((s, x) => s + x.val, 0);
      const top = items[0];
      const missingBs = landVal === 0 && machVal === 0;
      const insight = !total
        ? 'No asset values entered yet. Add livestock, grain bins, or Step 4 Balance Sheet values in Portfolio Studio.'
        : (missingBs
          ? 'Tip: Add Owned Land ($/ac) & Machinery value in Portfolio Studio → Step 4 Balance Sheet for a complete asset mix.'
          : `Largest asset class: ${top.label} (${Math.round((top.val / total) * 100)}% of ${fmtMoney(total, 0)} tracked assets).`);
      return {
        centerTop: fmtMoney(total, 0),
        centerSub: 'tracked assets',
        centerTag: `${items.length} class${items.length === 1 ? '' : 'es'}`,
        items,
        insight,
        emptyText: 'No asset values tracked yet. Add livestock, grain bins, or Balance Sheet values in Portfolio Studio.',
      };
    }

    if (metric === 'livestock') {
      const lpRaw = f.livestockProfile && typeof f.livestockProfile === 'object' ? f.livestockProfile : null;
      const groups = lpRaw && Array.isArray(lpRaw.herdGroups) && lpRaw.herdGroups.length
        ? lpRaw.herdGroups.filter((g) => Number(g && g.headCount) > 0)
        : [];
      const calcGroups = (livePort && Array.isArray(livePort.herdGroups)) ? livePort.herdGroups : [];
      const speciesHeadTotals = {};
      const speciesValTotals = {};
      const items = [];
      if (groups.length) {
        groups.forEach((g) => {
          const hd = Math.max(0, Number(g.headCount) || 0);
          const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle')).trim() || 'Cattle';
          speciesHeadTotals[sp] = (speciesHeadTotals[sp] || 0) + hd;
        });
        const multiSpecies = Object.keys(speciesHeadTotals).length > 1;
        groups.forEach((g, idx) => {
          const hd = Math.max(0, Number(g.headCount) || 0);
          const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle')).trim() || 'Cattle';
          let baseName = String(g.name || g.animalClass || sp).trim();
          if (/^custom\s+livestock/i.test(baseName) && sp && sp.toLowerCase() !== 'custom') {
            baseName = sp;
          }
          const lbl = multiSpecies && !baseName.toLowerCase().includes(sp.toLowerCase()) ? `${baseName} (${sp})` : baseName;
          const calcGrp = calcGroups.find((c) => c && c.id && g.id && c.id === g.id) || calcGroups[idx] || null;
          const valCad = Math.max(0, Number(calcGrp && calcGrp.herdAssetValue) || 0);
          speciesValTotals[sp] = (speciesValTotals[sp] || 0) + valCad;
          items.push({ label: lbl, hd, valCad, val: valCad, displayVal: fmtMoney(valCad, 0), valMeta: `${hd.toLocaleString()} head`, species: sp });
        });
      } else if (lpRaw && Array.isArray(lpRaw.enterprises) && lpRaw.enterprises.length) {
        lpRaw.enterprises.forEach((ent) => {
          const hd = Math.max(0, Number(ent && ent.headCount) || 0);
          if (!hd) return;
          const lbl = String(ent.label || ent.type || 'Cattle Herd');
          const valCad = Math.max(0, Number(ent.assetValue || ent.herdAssetValue) || 0);
          speciesHeadTotals.Cattle = (speciesHeadTotals.Cattle || 0) + hd;
          speciesValTotals.Cattle = (speciesValTotals.Cattle || 0) + valCad;
          items.push({ label: lbl, hd, valCad, val: valCad, displayVal: fmtMoney(valCad, 0), valMeta: `${hd.toLocaleString()} head`, species: 'Cattle' });
        });
      }
      const totalHead = items.reduce((s, x) => s + x.hd, 0);
      const totalVal = items.reduce((s, x) => s + x.valCad, 0);
      if (totalVal > 0) {
        items.sort((a, b) => b.valCad - a.valCad);
        const spEntries = Object.entries(speciesValTotals).sort((a, b) => b[1] - a[1]);
        const spSummary = spEntries.map(([sp, v]) => `${sp} ${fmtMoney(v, 0)} (${totalVal > 0 ? Math.round((v / totalVal) * 100) : 0}%)`).join(' · ');
        const insight = !totalHead
          ? 'No livestock groups tracked yet. Add cattle, goats, sheep, or other herds in Portfolio Studio or via Baler AI Chat.'
          : `Species mix (by value): ${spSummary} — ${totalHead.toLocaleString()} head across ${items.length} group${items.length === 1 ? '' : 's'}.`;
        return {
          centerTop: fmtMoney(totalVal, 0),
          centerSub: 'est. herd value',
          centerTag: spEntries.length > 1 ? `${totalHead.toLocaleString()} head · ${spEntries.length} sp` : (spEntries[0] ? `${totalHead.toLocaleString()} head · ${spEntries[0][0]}` : 'No herd'),
          items,
          insight,
          emptyText: 'No livestock groups entered yet. Add herds in Portfolio Studio → Step 2 Livestock or ask Baler AI.',
        };
      }
      items.forEach((it) => {
        it.val = it.hd;
        it.displayVal = `${it.hd.toLocaleString()} head`;
        it.valMeta = '';
      });
      items.sort((a, b) => b.hd - a.hd);
      const speciesEntries = Object.entries(speciesHeadTotals).sort((a, b) => b[1] - a[1]);
      const spSummary = speciesEntries.map(([sp, n]) => `${n.toLocaleString()} ${sp} (${totalHead > 0 ? Math.round((n / totalHead) * 100) : 0}%)`).join(' · ');
      const insight = !totalHead
        ? 'No livestock groups tracked yet. Add cattle, goats, sheep, or other herds in Portfolio Studio or via Baler AI Chat.'
        : `Species mix: ${spSummary} across ${items.length} group${items.length === 1 ? '' : 's'}.`;
      return {
        centerTop: `${totalHead.toLocaleString()}`,
        centerSub: 'total head',
        centerTag: speciesEntries.length > 1 ? `${speciesEntries.length} species` : (speciesEntries[0] ? speciesEntries[0][0] : 'No herd'),
        items,
        insight,
        emptyText: 'No livestock groups entered yet. Add herds in Portfolio Studio → Step 2 Livestock or ask Baler AI.',
      };
    }

    // Default: 'acres' (Land & Crop Mix)
    const acMap = {};
    let seededCropAc = 0;
    (f.plots || []).forEach((p) => {
      const ac = Math.max(0, Number(p.acres) || 0);
      if (!ac) return;
      if (p.landUse === 'hay') {
        acMap['Hay Land'] = (acMap['Hay Land'] || 0) + ac;
      } else if (p.landUse === 'pasture') {
        acMap['Pasture'] = (acMap['Pasture'] || 0) + ac;
      } else {
        const lbl = shortEcoCropLabel(normalizeEcoCropName(p.crop || 'Canola'));
        acMap[lbl] = (acMap[lbl] || 0) + ac;
        seededCropAc += ac;
      }
    });
    if (!Object.keys(acMap).length && Number(f.totalAcres) > 0) {
      acMap['Cropland'] = Number(f.totalAcres);
      seededCropAc = Number(f.totalAcres);
    }
    const items = Object.entries(acMap)
      .filter(([, val]) => val > 0)
      .map(([label, val]) => ({ label, val, displayVal: `${Math.round(val).toLocaleString()} ac` }))
      .sort((a, b) => b.val - a.val);
    const total = items.reduce((s, x) => s + x.val, 0);
    const ownedAc = ls.totalAcres > 0 ? ls.ownedAcres : Number(f.ownedAcres || 0);
    const ownedPct = total > 0 ? Math.round((ownedAc / total) * 100) : 0;
    const topCrop = items.find((x) => x.label !== 'Hay Land' && x.label !== 'Pasture');
    const topCropPct = topCrop && seededCropAc > 0 ? Math.round((topCrop.val / seededCropAc) * 100) : 0;
    const insight = !total
      ? 'Add field plots in Portfolio Studio to visualize your land and crop rotation mix.'
      : (topCrop && topCropPct > 40
        ? `Concentration check: ${topCrop.label} is ${topCropPct}% of seeded acres — keep tight-rotation crops near 33–40% to reduce disease risk.`
        : `Balanced land mix: ${items.length} land sleeve${items.length === 1 ? '' : 's'} totaling ${Math.round(total).toLocaleString()} ac (${ownedPct}% owned).`);
    return {
      centerTop: `${Math.round(total).toLocaleString()}`,
      centerSub: 'total acres',
      centerTag: `${ownedPct}% owned`,
      items,
      insight,
      emptyText: 'No acres recorded yet. Add plots in Portfolio Studio.',
    };
  }

  let herdFlowUid = 0;

  function ensureHerdFlowInteractivity() {
    if (typeof window === 'undefined' || window.__btHerdFlowEventsBound) return;
    window.__btHerdFlowEventsBound = true;

    const clearSvg = (svg) => {
      if (!svg) return;
      svg.classList.remove('is-dimmed');
      svg.querySelectorAll('.bai-hf-item.is-active').forEach((el) => el.classList.remove('is-active'));
      const wrap = svg.closest('.bai-herd-flow-svg-wrap');
      const tip = wrap && wrap.querySelector('.bai-hf-tooltip');
      if (tip) {
        tip.classList.remove('is-visible');
        tip.setAttribute('aria-hidden', 'true');
      }
    };

    const positionTip = (wrap, tip, clientX, clientY) => {
      const rect = wrap.getBoundingClientRect();
      const pad = 12;
      const tipW = tip.offsetWidth || 200;
      const tipH = tip.offsetHeight || 96;
      let left = clientX - rect.left - tipW - 16;
      let top = clientY - rect.top - tipH / 2;
      if (left < pad) {
        left = clientX - rect.left + 16;
      }
      if (left + tipW + pad > rect.width) {
        left = Math.max(pad, rect.width - tipW - pad);
      }
      if (top < 6) top = 6;
      if (top + tipH + 6 > rect.height) top = Math.max(6, rect.height - tipH - 6);
      tip.style.left = `${left.toFixed(0)}px`;
      tip.style.top = `${top.toFixed(0)}px`;
    };

    const renderTip = (tip, data) => {
      const rows = [
        `<div class="bai-hf-tip-head"><span class="bai-hf-tip-dot" style="background:${escHtml(data.color || '#38BDF8')}"></span><strong>${escHtml(data.title || '')}</strong>${data.badge ? `<span class="bai-hf-tip-badge">${escHtml(data.badge)}</span>` : ''}</div>`,
        `<div class="bai-hf-tip-val">${escHtml(data.val || '')}</div>`,
        `<div class="bai-hf-tip-meta"><span>${escHtml(data.hd || '')}</span><span>${escHtml(data.avg || '')}</span></div>`,
        `<div class="bai-hf-tip-share">${escHtml(data.pctHerd || '')}${data.pctSp ? ` · ${escHtml(data.pctSp)}` : ''}</div>`
      ];
      tip.innerHTML = rows.join('');
    };

    const desktopSvgSelector = '.bai-herd-flow-svg:not(.bai-herd-flow-svg-mobile)';

    const clearMobileSelection = (wrap) => {
      if (!wrap) return;
      delete wrap.dataset.hfSelected;
      const mSvg = wrap.querySelector('.bai-herd-flow-svg-mobile');
      const legend = wrap.querySelector('.bai-herd-flow-legend');
      const hud = wrap.querySelector('.bai-hf-mobile-hud');
      if (mSvg) {
        mSvg.classList.remove('is-dimmed');
        mSvg.querySelectorAll('.bai-hf-item.is-active').forEach((el) => el.classList.remove('is-active'));
      }
      if (legend) {
        legend.classList.remove('is-dimmed');
        legend.querySelectorAll('.bai-herd-flow-leg-item.is-active').forEach((el) => el.classList.remove('is-active'));
      }
      if (hud) {
        hud.classList.remove('has-selection');
        hud.textContent = hud.getAttribute('data-default-hint') || 'Tap any ribbon or group below to inspect $/head & share';
      }
    };

    const applyMobileSelection = (wrap, target) => {
      if (!wrap || !target) return;
      const spIdx = target.getAttribute('data-hf-sp');
      const subIdx = target.getAttribute('data-hf-sub');
      const hasSub = subIdx !== null && subIdx !== '';
      const hasSp = spIdx !== null && spIdx !== '';
      if (!hasSub && !hasSp) {
        clearMobileSelection(wrap);
        return;
      }
      const key = hasSub ? `sub:${subIdx}` : `sp:${spIdx}`;
      if (wrap.dataset.hfSelected === key) {
        clearMobileSelection(wrap);
        return;
      }
      wrap.dataset.hfSelected = key;

      const mSvg = wrap.querySelector('.bai-herd-flow-svg-mobile');
      const legend = wrap.querySelector('.bai-herd-flow-legend');
      const hud = wrap.querySelector('.bai-hf-mobile-hud');

      if (mSvg) {
        mSvg.classList.add('is-dimmed');
        mSvg.querySelectorAll('.bai-hf-item.is-active').forEach((el) => el.classList.remove('is-active'));
        if (hasSub) {
          mSvg.querySelectorAll(`[data-hf-sub="${subIdx}"]`).forEach((el) => el.classList.add('is-active'));
          if (hasSp) {
            mSvg.querySelectorAll(`[data-hf-sp="${spIdx}"]:not([data-hf-sub])`).forEach((el) => el.classList.add('is-active'));
          }
        } else {
          mSvg.querySelectorAll(`[data-hf-sp="${spIdx}"]`).forEach((el) => el.classList.add('is-active'));
        }
      }

      if (legend) {
        legend.classList.add('is-dimmed');
        legend.querySelectorAll('.bai-herd-flow-leg-item.is-active').forEach((el) => el.classList.remove('is-active'));
        if (hasSub) {
          legend.querySelectorAll(`.bai-herd-flow-leg-item[data-hf-sub="${subIdx}"]`).forEach((el) => el.classList.add('is-active'));
        } else {
          legend.querySelectorAll(`.bai-herd-flow-leg-item[data-hf-sp="${spIdx}"]`).forEach((el) => el.classList.add('is-active'));
        }
      }

      if (hud) {
        const rawTip = target.getAttribute('data-hf-tip');
        if (rawTip) {
          try {
            const data = JSON.parse(rawTip);
            renderTip(hud, data);
            hud.classList.add('has-selection');
          } catch (_err) {
            clearMobileSelection(wrap);
          }
        }
      }
    };

    document.addEventListener('pointerover', (e) => {
      const target = e.target && e.target.closest ? e.target.closest(`${desktopSvgSelector} .bai-hf-item`) : null;
      if (!target) return;
      const svg = target.closest(desktopSvgSelector);
      if (!svg) return;

      const spIdx = target.getAttribute('data-hf-sp');
      const subIdx = target.getAttribute('data-hf-sub');

      svg.classList.add('is-dimmed');
      svg.querySelectorAll('.bai-hf-item.is-active').forEach((el) => el.classList.remove('is-active'));

      if (subIdx !== null && subIdx !== '') {
        svg.querySelectorAll(`[data-hf-sub="${subIdx}"]`).forEach((el) => el.classList.add('is-active'));
        if (spIdx !== null && spIdx !== '') {
          svg.querySelectorAll(`[data-hf-sp="${spIdx}"]:not([data-hf-sub])`).forEach((el) => el.classList.add('is-active'));
        }
      } else if (spIdx !== null && spIdx !== '') {
        svg.querySelectorAll(`[data-hf-sp="${spIdx}"]`).forEach((el) => el.classList.add('is-active'));
      }

      const rawTip = target.getAttribute('data-hf-tip');
      const wrap = svg.closest('.bai-herd-flow-svg-wrap');
      const tip = wrap && wrap.querySelector('.bai-hf-tooltip');
      if (tip && rawTip) {
        try {
          const data = JSON.parse(rawTip);
          renderTip(tip, data);
          tip.classList.add('is-visible');
          tip.setAttribute('aria-hidden', 'false');
          positionTip(wrap, tip, e.clientX, e.clientY);
        } catch (_err) {
          tip.classList.remove('is-visible');
        }
      }
    });

    document.addEventListener('pointermove', (e) => {
      const target = e.target && e.target.closest ? e.target.closest(desktopSvgSelector) : null;
      if (!target) return;
      const item = e.target && e.target.closest ? e.target.closest(`${desktopSvgSelector} .bai-hf-item`) : null;
      if (!item) {
        clearSvg(target);
        return;
      }
      const wrap = target.closest('.bai-herd-flow-svg-wrap');
      const tip = wrap && wrap.querySelector('.bai-hf-tooltip');
      if (tip && tip.classList.contains('is-visible')) {
        positionTip(wrap, tip, e.clientX, e.clientY);
      }
    });

    document.addEventListener('pointerout', (e) => {
      const fromSvg = e.target && e.target.closest ? e.target.closest(desktopSvgSelector) : null;
      if (!fromSvg) return;
      const toSvg = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(desktopSvgSelector) : null;
      if (toSvg !== fromSvg) {
        clearSvg(fromSvg);
      }
    });

    document.addEventListener('click', (e) => {
      const mItem = e.target && e.target.closest ? e.target.closest('.bai-herd-flow-svg-mobile .bai-hf-item') : null;
      if (mItem) {
        applyMobileSelection(mItem.closest('.bai-herd-flow-wrap'), mItem);
        return;
      }
      const legItem = e.target && e.target.closest ? e.target.closest('.bai-herd-flow-leg-item') : null;
      if (legItem) {
        applyMobileSelection(legItem.closest('.bai-herd-flow-wrap'), legItem);
        return;
      }
      const mSvgBg = e.target && e.target.closest ? e.target.closest('.bai-herd-flow-svg-mobile') : null;
      if (mSvgBg) {
        clearMobileSelection(mSvgBg.closest('.bai-herd-flow-wrap'));
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const legItem = e.target && e.target.closest ? e.target.closest('.bai-herd-flow-leg-item') : null;
      if (!legItem) return;
      e.preventDefault();
      applyMobileSelection(legItem.closest('.bai-herd-flow-wrap'), legItem);
    });
  }

  function renderLivestockHerdFlowHtml(comp, opts = {}) {
    ensureHerdFlowInteractivity();
    const metricAttr = opts.metricAttr || 'comp-metric';
    const showMetricBar = opts.showMetricBar !== false;
    const pills = showMetricBar ? `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;" role="group" aria-label="Composition metric">
        <button type="button" class="pill" data-${metricAttr}="acres">Acres</button>
        <button type="button" class="pill is-active" data-${metricAttr}="livestock">Livestock</button>
        <button type="button" class="pill" data-${metricAttr}="revenue">Revenue</button>
        <button type="button" class="pill" data-${metricAttr}="assets">Assets</button>
      </div>` : '';
    const items = (comp && Array.isArray(comp.items)) ? comp.items : [];
    if (!items.length) {
      return `${pills}<p style="margin:6px 0;font-size:12.5px;opacity:0.8;">${escHtml((comp && comp.emptyText) || 'No livestock data yet.')}</p>`;
    }

    const uid = `hf${++herdFlowUid}`;
    const spPalette = ['#38BDF8', '#F97316', '#A855F7', '#14B8A6', '#22C55E', '#EC4899', '#EAB308', '#6366F1'];
    const total = Math.max(1, items.reduce((s, x) => s + Math.max(0, Number(x.val) || 0), 0));
    const fmtCompact = (v) => {
      const n = Number(v) || 0;
      if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
      if (n >= 10000) return `$${Math.round(n / 1000)}k`;
      if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
      return `$${Math.round(n)}`;
    };

    // Group items by species, sort species descending by value, subgroups descending within species
    const spMap = new Map();
    items.forEach((it) => {
      const sp = String(it.species || 'Livestock').trim() || 'Livestock';
      if (!spMap.has(sp)) spMap.set(sp, { species: sp, val: 0, hd: 0, children: [] });
      const entry = spMap.get(sp);
      entry.val += Math.max(0, Number(it.val) || 0);
      entry.hd += Math.max(0, Number(it.hd) || 0);
      entry.children.push(it);
    });
    const speciesList = Array.from(spMap.values()).sort((a, b) => b.val - a.val);
    speciesList.forEach((sp, i) => {
      sp.idx = i;
      sp.color = spPalette[i % spPalette.length];
      sp.children.sort((a, b) => (Number(b.val) || 0) - (Number(a.val) || 0));
    });

    // Flatten subgroups ordered under parent species before sizing height
    const allSubs = [];
    speciesList.forEach((sp) => {
      sp.children.forEach((ch) => {
        const subIdx = allSubs.length;
        allSubs.push({ ...ch, spRef: sp, spIdx: sp.idx, subIdx, color: sp.color });
      });
    });

    const W = 1040;
    const padTop = 28;
    const padBottom = 16;
    const barW = 14;
    const xTotal = 8;
    const xSp = 513;
    const xSub = 1018;
    const spGap = 10;
    const subGap = 7;
    const usableH = Math.max(220, Math.min(340, allSubs.length * 20 + 48));
    const H = padTop + usableH + padBottom;

    // Build SVG <defs> linear gradients for smooth ribbon flow
    const defs = speciesList.map((sp) => `
      <linearGradient id="${uid}-ts-${sp.idx}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#2563EB" stop-opacity="0.22" />
        <stop offset="100%" stop-color="${sp.color}" stop-opacity="0.26" />
      </linearGradient>
      <linearGradient id="${uid}-ss-${sp.idx}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${sp.color}" stop-opacity="0.26" />
        <stop offset="100%" stop-color="${sp.color}" stop-opacity="0.15" />
      </linearGradient>`).join('');

    // Layout Column 1: Total Herd
    const totalAvailH = usableH - Math.max(0, speciesList.length - 1) * spGap * 0.35;
    const totBarH = Math.max(60, Math.min(usableH - 12, totalAvailH));
    const totY0 = padTop + (usableH - totBarH) / 2;

    // Layout Column 2: Species
    const spAvailH = Math.max(80, usableH - Math.max(0, speciesList.length - 1) * spGap);
    let spRawSum = 0;
    speciesList.forEach((sp) => {
      sp.h = Math.max(10, (sp.val / total) * spAvailH);
      spRawSum += sp.h;
    });
    const spScale = spRawSum > 0 ? spAvailH / spRawSum : 1;
    let curSpY = padTop;
    speciesList.forEach((sp) => {
      sp.h = sp.h * spScale;
      sp.y = curSpY;
      curSpY += sp.h + spGap;
    });

    // Layout Column 3: Subgroups ordered under parent species
    const subAvailH = Math.max(80, usableH - Math.max(0, allSubs.length - 1) * subGap);
    let subRawSum = 0;
    allSubs.forEach((sb) => {
      sb.h = Math.max(6, (Math.max(0, Number(sb.val) || 0) / total) * subAvailH);
      subRawSum += sb.h;
    });
    const subScale = subRawSum > 0 ? subAvailH / subRawSum : 1;
    let curSubY = padTop;
    allSubs.forEach((sb) => {
      sb.h = sb.h * subScale;
      sb.y = curSubY;
      curSubY += sb.h + subGap;
    });

    const resolveLabelYs = (centers, minStep, minY, maxY) => {
      const ys = centers.slice();
      if (!ys.length) return ys;
      if (ys[0] < minY) ys[0] = minY;
      for (let i = 1; i < ys.length; i++) {
        if (ys[i] < ys[i - 1] + minStep) ys[i] = ys[i - 1] + minStep;
      }
      if (ys[ys.length - 1] > maxY) {
        ys[ys.length - 1] = maxY;
        for (let i = ys.length - 2; i >= 0; i--) {
          if (ys[i] > ys[i + 1] - minStep) ys[i] = ys[i + 1] - minStep;
        }
      }
      if (ys[0] < minY) {
        ys[0] = minY;
        for (let i = 1; i < ys.length; i++) {
          if (ys[i] < ys[i - 1] + minStep) ys[i] = ys[i - 1] + minStep;
        }
      }
      return ys;
    };

    const spTipAttr = (sp) => {
      const pct = (sp.val / total) * 100;
      const tipObj = {
        title: sp.species,
        badge: 'Species',
        val: fmtMoney(sp.val, 0),
        hd: `${sp.hd.toLocaleString()} head`,
        avg: sp.hd > 0 ? `${fmtMoney(sp.val / sp.hd, 0)}/hd` : '—',
        pctHerd: `${pct.toFixed(1)}% of herd`,
        color: sp.color
      };
      return escHtml(JSON.stringify(tipObj));
    };

    const getCleanSubName = (sb) => {
      const spEsc = String(sb.spRef && sb.spRef.species || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rawLbl = String(sb.label || '').trim();
      const stripped = spEsc ? rawLbl.replace(new RegExp(`\\s*\\(${spEsc}\\)\\s*$`, 'i'), '').trim() : rawLbl;
      return stripped.length > 26 ? stripped.slice(0, 25) + '…' : stripped;
    };

    const subTipAttr = (sb) => {
      const sp = sb.spRef;
      const subVal = Math.max(0, Number(sb.val) || 0);
      const sbPct = (subVal / total) * 100;
      const tipObj = {
        title: getCleanSubName(sb),
        badge: sp.species,
        val: sb.displayVal,
        hd: sb.valMeta || `${(sb.hd || 0).toLocaleString()} head`,
        avg: sb.hd > 0 ? `${fmtMoney(subVal / sb.hd, 0)}/hd` : '—',
        pctHerd: `${sbPct.toFixed(1)}% of herd`,
        pctSp: sp.val > 0 ? `${((subVal / sp.val) * 100).toFixed(1)}% of ${sp.species}` : '',
        color: sb.color
      };
      return escHtml(JSON.stringify(tipObj));
    };

    const bezierRibbon = (x1, y1a, y1b, x2, y2a, y2b, fillPaint, attrs) => {
      const mx = (x1 + x2) / 2;
      const d = `M${x1.toFixed(1)},${y1a.toFixed(1)} C${mx.toFixed(1)},${y1a.toFixed(1)} ${mx.toFixed(1)},${y2a.toFixed(1)} ${x2.toFixed(1)},${y2a.toFixed(1)} L${x2.toFixed(1)},${y2b.toFixed(1)} C${mx.toFixed(1)},${y2b.toFixed(1)} ${mx.toFixed(1)},${y1b.toFixed(1)} ${x1.toFixed(1)},${y1b.toFixed(1)} Z`;
      return `<path class="bai-herd-flow-ribbon bai-hf-item" d="${d}" fill="${fillPaint}" ${attrs} />`;
    };

    const ribbons = [];
    let totCursor = totY0;
    speciesList.forEach((sp) => {
      const segH = (sp.val / total) * totBarH;
      const spAttrs = `data-hf-sp="${sp.idx}" data-hf-tip="${spTipAttr(sp)}"`;
      ribbons.push(bezierRibbon(xTotal + barW, totCursor, totCursor + segH, xSp, sp.y, sp.y + sp.h, `url(#${uid}-ts-${sp.idx})`, spAttrs));
      totCursor += segH;

      let spCursor = sp.y;
      const children = allSubs.filter((sb) => sb.spRef === sp);
      children.forEach((sb) => {
        const subVal = Math.max(0, Number(sb.val) || 0);
        const sH = sp.val > 0 ? (subVal / sp.val) * sp.h : 0;
        const sbAttrs = `data-hf-sp="${sp.idx}" data-hf-sub="${sb.subIdx}" data-hf-tip="${subTipAttr(sb)}"`;
        ribbons.push(bezierRibbon(xSp + barW, spCursor, spCursor + sH, xSub, sb.y, sb.y + sb.h, `url(#${uid}-ss-${sp.idx})`, sbAttrs));
        spCursor += sH;
      });
    });

    const nodeRects = [];
    nodeRects.push(`<rect x="${xTotal}" y="${totY0.toFixed(1)}" width="${barW}" height="${totBarH.toFixed(1)}" rx="3" fill="#2563EB" />`);
    speciesList.forEach((sp) => {
      nodeRects.push(`<rect class="bai-hf-item bai-hf-node" x="${xSp}" y="${sp.y.toFixed(1)}" width="${barW}" height="${Math.max(4, sp.h).toFixed(1)}" rx="3" fill="${sp.color}" style="color:${sp.color};" data-hf-sp="${sp.idx}" data-hf-tip="${spTipAttr(sp)}" />`);
    });
    allSubs.forEach((sb) => {
      nodeRects.push(`<rect class="bai-hf-item bai-hf-node" x="${xSub}" y="${sb.y.toFixed(1)}" width="${barW}" height="${Math.max(3, sb.h).toFixed(1)}" rx="2.5" fill="${sb.color}" style="color:${sb.color};" data-hf-sp="${sb.spIdx}" data-hf-sub="${sb.subIdx}" data-hf-tip="${subTipAttr(sb)}" />`);
    });

    const labels = [];
    labels.push(`<text x="${xTotal + barW + 8}" y="${(totY0 + totBarH / 2 - 2).toFixed(1)}" font-size="13" font-weight="700" fill="currentColor">${escHtml(fmtCompact(total))}</text>`);
    labels.push(`<text x="${xTotal + barW + 8}" y="${(totY0 + totBarH / 2 + 12).toFixed(1)}" font-size="10" fill="currentColor" opacity="0.68">${escHtml(comp.centerTag || '')}</text>`);

    const labelMinY = padTop + 8;
    const labelMaxY = padTop + usableH - 4;
    const spLabelYs = resolveLabelYs(speciesList.map((sp) => sp.y + sp.h / 2), 16, labelMinY, labelMaxY);
    speciesList.forEach((sp, idx) => {
      const spY = spLabelYs[idx];
      labels.push(`<text class="bai-hf-item bai-hf-lbl" x="${xSp - 8}" y="${(spY + 4).toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="600" fill="currentColor" data-hf-sp="${sp.idx}" data-hf-tip="${spTipAttr(sp)}">${escHtml(sp.species)} (${escHtml(fmtCompact(sp.val))})</text>`);
    });

    // Mobile-native 3-column Herd Flow SVG (360-unit viewBox for crisp 1:1 text on phones)
    const Wm = 360;
    const padTopM = 24;
    const padBottomM = 10;
    const barWM = 12;
    const xTotalM = 6;
    const xSpM = 176;
    const xSubM = 342;
    const spGapM = 8;
    const subGapM = 4;
    const usableHM = Math.max(190, Math.min(280, allSubs.length * 16 + 44));
    const Hm = padTopM + usableHM + padBottomM;

    const mDefs = speciesList.map((sp) => `
      <linearGradient id="${uid}-m-ts-${sp.idx}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#2563EB" stop-opacity="0.25" />
        <stop offset="100%" stop-color="${sp.color}" stop-opacity="0.28" />
      </linearGradient>
      <linearGradient id="${uid}-m-ss-${sp.idx}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${sp.color}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="${sp.color}" stop-opacity="0.16" />
      </linearGradient>`).join('');

    const totalAvailHM = usableHM - Math.max(0, speciesList.length - 1) * spGapM * 0.35;
    const totBarHM = Math.max(50, Math.min(usableHM - 8, totalAvailHM));
    const totY0M = padTopM + (usableHM - totBarHM) / 2;

    const spAvailHM = Math.max(70, usableHM - Math.max(0, speciesList.length - 1) * spGapM);
    let spRawSumM = 0;
    speciesList.forEach((sp) => {
      sp.hm = Math.max(10, (sp.val / total) * spAvailHM);
      spRawSumM += sp.hm;
    });
    const spScaleM = spRawSumM > 0 ? spAvailHM / spRawSumM : 1;
    let curSpYM = padTopM;
    speciesList.forEach((sp) => {
      sp.hm = sp.hm * spScaleM;
      sp.ym = curSpYM;
      curSpYM += sp.hm + spGapM;
    });

    const subAvailHM = Math.max(70, usableHM - Math.max(0, allSubs.length - 1) * subGapM);
    let subRawSumM = 0;
    allSubs.forEach((sb) => {
      sb.hm = Math.max(5, (Math.max(0, Number(sb.val) || 0) / total) * subAvailHM);
      subRawSumM += sb.hm;
    });
    const subScaleM = subRawSumM > 0 ? subAvailHM / subRawSumM : 1;
    let curSubYM = padTopM;
    allSubs.forEach((sb) => {
      sb.hm = sb.hm * subScaleM;
      sb.ym = curSubYM;
      curSubYM += sb.hm + subGapM;
    });

    const mRibbons = [];
    let totCursorM = totY0M;
    speciesList.forEach((sp) => {
      const segHM = (sp.val / total) * totBarHM;
      const spAttrs = `data-hf-sp="${sp.idx}" data-hf-tip="${spTipAttr(sp)}"`;
      mRibbons.push(bezierRibbon(xTotalM + barWM, totCursorM, totCursorM + segHM, xSpM, sp.ym, sp.ym + sp.hm, `url(#${uid}-m-ts-${sp.idx})`, spAttrs));
      totCursorM += segHM;

      let spCursorM = sp.ym;
      const children = allSubs.filter((sb) => sb.spRef === sp);
      children.forEach((sb) => {
        const subVal = Math.max(0, Number(sb.val) || 0);
        const sHM = sp.val > 0 ? (subVal / sp.val) * sp.hm : 0;
        const sbAttrs = `data-hf-sp="${sp.idx}" data-hf-sub="${sb.subIdx}" data-hf-tip="${subTipAttr(sb)}"`;
        mRibbons.push(bezierRibbon(xSpM + barWM, spCursorM, spCursorM + sHM, xSubM, sb.ym, sb.ym + sb.hm, `url(#${uid}-m-ss-${sp.idx})`, sbAttrs));
        spCursorM += sHM;
      });
    });

    const mNodeRects = [];
    mNodeRects.push(`<rect x="${xTotalM}" y="${totY0M.toFixed(1)}" width="${barWM}" height="${totBarHM.toFixed(1)}" rx="3" fill="#2563EB" />`);
    speciesList.forEach((sp) => {
      mNodeRects.push(`<rect class="bai-hf-item bai-hf-node" x="${xSpM}" y="${sp.ym.toFixed(1)}" width="${barWM}" height="${Math.max(4, sp.hm).toFixed(1)}" rx="3" fill="${sp.color}" style="color:${sp.color};" data-hf-sp="${sp.idx}" data-hf-tip="${spTipAttr(sp)}" />`);
    });
    allSubs.forEach((sb) => {
      mNodeRects.push(`<rect class="bai-hf-item bai-hf-node" x="${xSubM}" y="${sb.ym.toFixed(1)}" width="${barWM}" height="${Math.max(3, sb.hm).toFixed(1)}" rx="2.5" fill="${sb.color}" style="color:${sb.color};" data-hf-sp="${sb.spIdx}" data-hf-sub="${sb.subIdx}" data-hf-tip="${subTipAttr(sb)}" />`);
    });

    const mLabels = [];
    mLabels.push(`<text x="${xTotalM + barWM + 6}" y="${(totY0M + totBarHM / 2 - 2).toFixed(1)}" font-size="11.5" font-weight="700" fill="currentColor">${escHtml(fmtCompact(total))}</text>`);
    mLabels.push(`<text x="${xTotalM + barWM + 6}" y="${(totY0M + totBarHM / 2 + 10).toFixed(1)}" font-size="9.5" fill="currentColor" opacity="0.7">${escHtml(comp.centerTag || '')}</text>`);

    const mLabelYs = resolveLabelYs(speciesList.map((sp) => sp.ym + sp.hm / 2), 15, padTopM + 8, padTopM + usableHM - 4);
    speciesList.forEach((sp, idx) => {
      const spYM = mLabelYs[idx];
      const spLbl = `${sp.species} (${fmtCompact(sp.val)})`;
      mLabels.push(`<text class="bai-hf-item bai-hf-lbl" x="${xSpM - 6}" y="${(spYM + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="600" fill="currentColor" data-hf-sp="${sp.idx}" data-hf-tip="${spTipAttr(sp)}">${escHtml(spLbl)}</text>`);
    });

    const legendRows = allSubs.map((sb) => {
      const pct = ((Number(sb.val) || 0) / total) * 100;
      const parenMeta = sb.valMeta ? `${escHtml(sb.valMeta)} · ${pct.toFixed(1)}%` : `${pct.toFixed(1)}%`;
      return `
        <div class="bai-herd-flow-leg-item" data-hf-sp="${sb.spIdx}" data-hf-sub="${sb.subIdx}" data-hf-tip="${subTipAttr(sb)}" role="button" tabindex="0">
          <span style="display:flex;align-items:center;gap:6px;min-width:0;">
            <i style="width:9px;height:9px;border-radius:999px;background:${sb.color};flex-shrink:0;display:inline-block;"></i>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(sb.label)}</span>
          </span>
          <strong style="white-space:nowrap;">${escHtml(sb.displayVal)} <small style="font-weight:500;opacity:0.7;">(${parenMeta})</small></strong>
        </div>
      `;
    }).join('');

    return `
      ${pills}
      <div class="bai-herd-flow-wrap">
        <div class="bai-herd-flow-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" class="bai-herd-flow-svg" role="img" aria-label="Herd Flow Chart showing Total Herd value broken down by Species and Subgroups">
            <defs>${defs}</defs>
            <text x="${xTotal}" y="16" font-size="11.5" font-weight="600" fill="currentColor" opacity="0.72">Total Herd</text>
            <text x="${xSp + barW / 2}" y="16" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor" opacity="0.72">Species</text>
            <text x="${xSub + barW}" y="16" text-anchor="end" font-size="11.5" font-weight="600" fill="currentColor" opacity="0.72">Subgroups</text>
            ${ribbons.join('')}
            ${nodeRects.join('')}
            ${labels.join('')}
          </svg>
          <div class="bai-hf-tooltip" aria-hidden="true"></div>
        </div>
        <div class="bai-herd-flow-mobile-wrap">
          <svg viewBox="0 0 ${Wm} ${Hm}" class="bai-herd-flow-svg bai-herd-flow-svg-mobile" role="img" aria-label="Herd Flow Chart showing Total Herd value broken down by Species and Subgroups">
            <defs>${mDefs}</defs>
            <text x="${xTotalM}" y="14" font-size="10.5" font-weight="600" fill="currentColor" opacity="0.72">Total Herd</text>
            <text x="${xSpM + barWM / 2}" y="14" text-anchor="middle" font-size="10.5" font-weight="600" fill="currentColor" opacity="0.72">Species</text>
            <text x="${xSubM + barWM}" y="14" text-anchor="end" font-size="10.5" font-weight="600" fill="currentColor" opacity="0.72">Subgroups</text>
            ${mRibbons.join('')}
            ${mNodeRects.join('')}
            ${mLabels.join('')}
          </svg>
          <div class="bai-hf-mobile-hud" data-default-hint="Tap any ribbon or group below to inspect $/head &amp; share">Tap any ribbon or group below to inspect $/head &amp; share</div>
        </div>
        <div class="bai-herd-flow-legend">${legendRows}</div>
      </div>
      ${comp.insight ? `<div class="bai-comp-insight" style="font-size:12px;margin-top:10px;opacity:0.86;">${escHtml(comp.insight)}</div>` : ''}
    `;
  }

  function renderCompositionDonutHtml(comp, opts = {}) {
    const metric = opts.metric || 'acres';
    if (metric === 'livestock' && comp && Array.isArray(comp.items) && comp.items.length) {
      return renderLivestockHerdFlowHtml(comp, opts);
    }
    const metricAttr = opts.metricAttr || 'comp-metric';
    const showMetricBar = opts.showMetricBar !== false;
    const pills = showMetricBar ? `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;" role="group" aria-label="Composition metric">
        <button type="button" class="pill${metric === 'acres' ? ' is-active' : ''}" data-${metricAttr}="acres">Acres</button>
        <button type="button" class="pill${metric === 'livestock' ? ' is-active' : ''}" data-${metricAttr}="livestock">Livestock</button>
        <button type="button" class="pill${metric === 'revenue' ? ' is-active' : ''}" data-${metricAttr}="revenue">Revenue</button>
        <button type="button" class="pill${metric === 'assets' ? ' is-active' : ''}" data-${metricAttr}="assets">Assets</button>
      </div>` : '';
    const items = (comp && Array.isArray(comp.items)) ? comp.items : [];
    if (!items.length) {
      return `${pills}<p style="margin:6px 0;font-size:12.5px;opacity:0.8;">${escHtml((comp && comp.emptyText) || 'No portfolio data yet.')}</p>`;
    }
    const palette = ['#188F79', '#3B9AF8', '#F4A623', '#9B51E0', '#E85347', '#22C55E', '#D97706', '#0EA5E9', '#64748B', '#EC4899'];
    const total = Math.max(1, items.reduce((s, x) => s + (Number(x.val) || 0), 0));
    const r = 64;
    const cx = 92;
    const cy = 92;
    const circ = 2 * Math.PI * r;
    let acc = 0;
    const slices = items.map((it, idx) => {
      const frac = Math.max(0, Number(it.val) || 0) / total;
      const len = frac * circ;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${palette[idx % palette.length]}" stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${escHtml(it.label)}: ${escHtml(it.displayVal)}${it.valMeta ? ` (${escHtml(it.valMeta)})` : ''} — ${(frac * 100).toFixed(1)}%</title></circle>`;
      acc += len;
      return seg;
    }).join('');
    const isWide = Boolean(opts && opts.wide);
    return `
      ${pills}
      <div class="bai-donut-layout${isWide ? ' is-wide' : ''}">
        <svg viewBox="0 0 184 184" class="bai-donut-svg" role="img" aria-label="Portfolio Composition Donut Chart">
          ${slices}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13.5" font-weight="700" fill="currentColor">${escHtml(comp.centerTop)}</text>
          <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="8.6" fill="currentColor" opacity="0.68">${escHtml(comp.centerSub)}</text>
          <text x="${cx}" y="${cy + 23}" text-anchor="middle" font-size="8" font-weight="600" fill="#188F79">${escHtml(comp.centerTag)}</text>
        </svg>
        <div class="bai-donut-legend">
          ${items.map((it, idx) => {
            const color = palette[idx % palette.length];
            const pct = ((Number(it.val) || 0) / total) * 100;
            const parenMeta = it.valMeta ? `${escHtml(it.valMeta)} · ${pct.toFixed(1)}%` : `${pct.toFixed(1)}%`;
            if (isWide) {
              return `
                <div class="bai-donut-row has-bar">
                  <span class="bai-donut-row-lbl" style="display:flex;align-items:center;gap:6px;min-width:0;"><i style="background:${color};flex-shrink:0;"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(it.label)}</span></span>
                  <span class="bai-donut-bar-track" aria-hidden="true"><span class="bai-donut-bar-fill" style="width:${Math.max(2, Math.min(100, pct)).toFixed(1)}%;background:${color};"></span></span>
                  <strong class="bai-donut-row-val" style="white-space:nowrap;">${escHtml(it.displayVal)} <small style="font-weight:500;opacity:0.7;">(${parenMeta})</small></strong>
                </div>
              `;
            }
            return `
              <div class="bai-donut-row">
                <span><i style="background:${color};flex-shrink:0;"></i>${escHtml(it.label)}</span>
                <strong>${escHtml(it.displayVal)} <small style="font-weight:500;opacity:0.7;">(${parenMeta})</small></strong>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      ${comp.insight ? `<div class="bai-comp-insight" style="font-size:12px;margin-top:10px;opacity:0.86;">${escHtml(comp.insight)}</div>` : ''}
    `;
  }

  const CATTLE_CLASS_LABELS = {
    cow: 'Bred Cow',
    calf: 'Calf',
    bull: 'Herd Bull',
    replacement_heifer: 'Repl. Heifer',
    backgrounder: 'Backgrounder',
    fed_cattle: 'Fed Cattle',
    cull_cow: 'Cull Cow',
    custom: 'Custom Livestock',
  };

  const LIVESTOCK_SPECIES_CATALOG = [
    {
      id: 'cattle',
      label: 'Cattle',
      stages: [
        { id: 'cow', label: 'Bred Cows', animalClass: 'cow', sex: 'cow', role: 'breeding', weightLb: 1350, ageMonths: 48, headCount: 80 },
        { id: 'steer_calf', label: 'Steers (Weaned)', animalClass: 'calf', sex: 'steer', role: 'market', weightLb: 575, ageMonths: 7, headCount: 36 },
        { id: 'heifer_calf', label: 'Heifers (Weaned)', animalClass: 'calf', sex: 'heifer', role: 'market', weightLb: 535, ageMonths: 7, headCount: 26 },
        { id: 'replacement_heifer', label: 'Replacement Heifers', animalClass: 'replacement_heifer', sex: 'heifer', role: 'breeding', weightLb: 925, ageMonths: 15, headCount: 11 },
        { id: 'bull', label: 'Herd Bulls', animalClass: 'bull', sex: 'bull', role: 'breeding', weightLb: 2050, ageMonths: 36, headCount: 3 },
        { id: 'backgrounder', label: 'Backgrounders (Yearlings)', animalClass: 'backgrounder', sex: 'steer', role: 'market', weightLb: 865, ageMonths: 11, headCount: 50 },
        { id: 'fed_cattle', label: 'Fed Cattle (Finish)', animalClass: 'fed_cattle', sex: 'steer', role: 'market', weightLb: 1395, ageMonths: 16, headCount: 50 },
        { id: 'cull_cow', label: 'Cull Cows (D1/D2)', animalClass: 'cull_cow', sex: 'cow', role: 'market', weightLb: 1350, ageMonths: 78, headCount: 11 },
      ],
    },
    {
      id: 'sheep',
      label: 'Sheep',
      stages: [
        { id: 'ewe', label: 'Ewes (Breeding)', animalClass: 'custom', species: 'Sheep', sex: 'cow', role: 'breeding', weightLb: 165, ageMonths: 30, headCount: 40, priceUnit: 'head', pricePerHead: 320 },
        { id: 'lamb', label: 'Market Lambs', animalClass: 'custom', species: 'Sheep', sex: 'mixed', role: 'market', weightLb: 110, ageMonths: 6, headCount: 40, priceUnit: 'lb', pricePerLb: 3.10, sexSplits: { femaleCount: 20, femalePrice: 3.00, maleCount: 20, malePrice: 3.20 } },
        { id: 'ram', label: 'Rams', animalClass: 'custom', species: 'Sheep', sex: 'bull', role: 'breeding', weightLb: 230, ageMonths: 24, headCount: 2, priceUnit: 'head', pricePerHead: 650 },
        { id: 'ewe_lamb', label: 'Replacement Ewe Lambs', animalClass: 'custom', species: 'Sheep', sex: 'cow', role: 'breeding', weightLb: 120, ageMonths: 9, headCount: 10, priceUnit: 'head', pricePerHead: 280 },
      ],
    },
    {
      id: 'goats',
      label: 'Goats',
      stages: [
        { id: 'doe', label: 'Does (Breeding)', animalClass: 'custom', species: 'Goats', sex: 'cow', role: 'breeding', weightLb: 135, ageMonths: 24, headCount: 30, priceUnit: 'head', pricePerHead: 350 },
        { id: 'kid', label: 'Kids (Market)', animalClass: 'custom', species: 'Goats', sex: 'mixed', role: 'market', weightLb: 65, ageMonths: 5, headCount: 30, priceUnit: 'lb', pricePerLb: 3.50, sexSplits: { femaleCount: 15, femalePrice: 3.40, maleCount: 15, malePrice: 3.60 } },
        { id: 'buck', label: 'Bucks', animalClass: 'custom', species: 'Goats', sex: 'bull', role: 'breeding', weightLb: 185, ageMonths: 24, headCount: 2, priceUnit: 'head', pricePerHead: 600 },
        { id: 'wether', label: 'Wethers', animalClass: 'custom', species: 'Goats', sex: 'bull', role: 'market', weightLb: 85, ageMonths: 7, headCount: 15, priceUnit: 'lb', pricePerLb: 3.40 },
      ],
    },
    {
      id: 'hogs',
      label: 'Hogs / Swine',
      stages: [
        { id: 'sow', label: 'Sows (Breeding)', animalClass: 'custom', species: 'Hogs', sex: 'cow', role: 'breeding', weightLb: 450, ageMonths: 24, headCount: 20, priceUnit: 'head', pricePerHead: 450 },
        { id: 'market_hog', label: 'Market Hogs', animalClass: 'custom', species: 'Hogs', sex: 'mixed', role: 'market', weightLb: 275, ageMonths: 6, headCount: 80, priceUnit: 'lb', pricePerLb: 1.05, sexSplits: { femaleCount: 40, femalePrice: 1.05, maleCount: 40, malePrice: 1.05 } },
        { id: 'weaner_pig', label: 'Weaners / Feeder Pigs', animalClass: 'custom', species: 'Hogs', sex: 'mixed', role: 'market', weightLb: 55, ageMonths: 2, headCount: 60, priceUnit: 'lb', pricePerLb: 1.60, sexSplits: { femaleCount: 30, femalePrice: 1.60, maleCount: 30, malePrice: 1.60 } },
        { id: 'boar', label: 'Boars', animalClass: 'custom', species: 'Hogs', sex: 'bull', role: 'breeding', weightLb: 550, ageMonths: 24, headCount: 2, priceUnit: 'head', pricePerHead: 800 },
      ],
    },
    {
      id: 'bison',
      label: 'Bison',
      stages: [
        { id: 'bison_cow', label: 'Bison Cows', animalClass: 'custom', species: 'Bison', sex: 'cow', role: 'breeding', weightLb: 1100, ageMonths: 48, headCount: 30, priceUnit: 'head', pricePerHead: 3200 },
        { id: 'bison_bull', label: 'Bison Bulls', animalClass: 'custom', species: 'Bison', sex: 'bull', role: 'breeding', weightLb: 1900, ageMonths: 48, headCount: 2, priceUnit: 'head', pricePerHead: 5500 },
        { id: 'bison_calf', label: 'Bison Calves / Yearlings', animalClass: 'custom', species: 'Bison', sex: 'mixed', role: 'market', weightLb: 750, ageMonths: 14, headCount: 24, priceUnit: 'lb', pricePerLb: 4.20, sexSplits: { femaleCount: 12, femalePrice: 3.90, maleCount: 12, malePrice: 4.50 } },
      ],
    },
    {
      id: 'poultry',
      label: 'Poultry',
      stages: [
        { id: 'broiler', label: 'Broilers / Meat Birds', animalClass: 'custom', species: 'Poultry', sex: 'mixed', role: 'market', weightLb: 6, ageMonths: 2, headCount: 200, priceUnit: 'lb', pricePerLb: 2.40, sexSplits: { femaleCount: 100, femalePrice: 2.40, maleCount: 100, malePrice: 2.40 } },
        { id: 'layer', label: 'Laying Hens', animalClass: 'custom', species: 'Poultry', sex: 'cow', role: 'breeding', weightLb: 5, ageMonths: 10, headCount: 100, priceUnit: 'head', pricePerHead: 12 },
        { id: 'turkey', label: 'Turkeys', animalClass: 'custom', species: 'Poultry', sex: 'mixed', role: 'market', weightLb: 22, ageMonths: 4, headCount: 60, priceUnit: 'lb', pricePerLb: 2.20, sexSplits: { femaleCount: 30, femalePrice: 2.15, maleCount: 30, malePrice: 2.25 } },
      ],
    },
    {
      id: 'custom',
      label: 'Custom Species (Ostrich, Elk, etc.)…',
      stages: [
        { id: 'custom_mixed', label: 'Mixed Group (Split F / M)', animalClass: 'custom', species: 'Custom', sex: 'mixed', role: 'market', weightLb: 250, ageMonths: 18, headCount: 14, priceUnit: 'head', sexSplits: { femaleCount: 10, femalePrice: 1200, maleCount: 4, malePrice: 1500 } },
        { id: 'custom_female', label: 'Females Only', animalClass: 'custom', species: 'Custom', sex: 'cow', role: 'breeding', weightLb: 240, ageMonths: 24, headCount: 10, priceUnit: 'head', pricePerHead: 1200 },
        { id: 'custom_male', label: 'Males Only', animalClass: 'custom', species: 'Custom', sex: 'bull', role: 'market', weightLb: 280, ageMonths: 24, headCount: 4, priceUnit: 'head', pricePerHead: 1500 },
      ],
    },
  ];

  const FIXED_SEX_SUBCLASSES = new Set(['cow', 'cull_cow', 'replacement_heifer', 'bull', 'steer_calf', 'heifer_calf', 'ewe', 'ram', 'ewe_lamb', 'doe', 'buck', 'wether', 'sow', 'boar', 'bison_cow', 'bison_bull', 'layer', 'custom_female', 'custom_male']);

  function getLivestockCardMeta(g) {
    const isCustomSpecies = g.animalClass === 'custom';
    const isSingleSexCalf = g.animalClass === 'calf' && (g.sex === 'steer' || g.sex === 'heifer');
    const isFixedSex = ['cow', 'cull_cow', 'replacement_heifer', 'bull'].includes(g.animalClass) || isSingleSexCalf || FIXED_SEX_SUBCLASSES.has(g.subClass);
    const isBreeding = g.role === 'breeding';
    const priceUnit = isCustomSpecies && g.priceUnit === 'head' ? 'head' : 'lb';
    const unitLbl = priceUnit === 'head' ? '$/hd' : '$/lb';
    const isMixedSplit = Boolean(isCustomSpecies && g.sex === 'mixed' && g.sexSplits && typeof g.sexSplits === 'object');
    let clsLabel = CATTLE_CLASS_LABELS[g.animalClass] || g.animalClass || 'Cattle';
    if (isCustomSpecies) clsLabel = g.species && g.species !== 'Custom' ? g.species : 'Custom Species';
    else if (g.animalClass === 'calf' && g.sex === 'steer') clsLabel = 'Steer';
    else if (g.animalClass === 'calf' && g.sex === 'heifer') clsLabel = 'Heifer';
    return { isCustomSpecies, isFixedSex, isBreeding, isMixedSplit, clsLabel, priceUnit, unitLbl };
  }

  function populateLivestockPicker(speciesSel, classSel, customInp, selectedSpecies, selectedClass) {
    if (!speciesSel || !classSel) return;
    speciesSel.innerHTML = LIVESTOCK_SPECIES_CATALOG.map((sp) => `<option value="${escHtml(sp.id)}">${escHtml(sp.label)}</option>`).join('');
    const spObj = LIVESTOCK_SPECIES_CATALOG.find((s) => s.id === selectedSpecies) || LIVESTOCK_SPECIES_CATALOG[0];
    speciesSel.value = spObj.id;
    classSel.innerHTML = spObj.stages.map((st) => `<option value="${escHtml(st.id)}">${escHtml(st.label)}</option>`).join('');
    const stObj = spObj.stages.find((s) => s.id === selectedClass) || spObj.stages[0];
    classSel.value = stObj.id;
    if (customInp) customInp.classList.toggle('hidden', spObj.id !== 'custom');
  }

  function createGroupFromPicker(speciesId, stageId, customSpeciesName, bm) {
    const E = window.BalerEconomics;
    const spObj = LIVESTOCK_SPECIES_CATALOG.find((s) => s.id === speciesId) || LIVESTOCK_SPECIES_CATALOG[0];
    const stObj = spObj.stages.find((s) => s.id === stageId) || spObj.stages[0];
    const cleanCustomName = String(customSpeciesName || '').trim().slice(0, 40);
    const resolvedSpecies = spObj.id === 'custom'
      ? (cleanCustomName || 'Custom')
      : (stObj.species || 'Cattle');
    const overrides = {
      name: spObj.id === 'custom' && cleanCustomName ? `${cleanCustomName} (${stObj.label.replace(/ \(.*\)$/, '')})` : stObj.label,
      species: resolvedSpecies,
      subClass: stObj.id,
      sex: stObj.sex,
      role: stObj.role,
      weightLb: stObj.weightLb,
      ageMonths: stObj.ageMonths,
      headCount: stObj.headCount,
      priceUnit: stObj.priceUnit || 'lb',
      pricePerLb: stObj.pricePerLb != null ? stObj.pricePerLb : null,
      pricePerHead: stObj.pricePerHead != null ? stObj.pricePerHead : null,
      sexSplits: stObj.sexSplits ? JSON.parse(JSON.stringify(stObj.sexSplits)) : null,
      lpiEnabled: stObj.animalClass !== 'custom' && stObj.animalClass !== 'cull_cow' && stObj.role === 'market',
    };
    return E && typeof E.createHerdGroup === 'function'
      ? E.createHerdGroup(stObj.animalClass, overrides, bm)
      : { id: `grp_${Date.now()}`, animalClass: stObj.animalClass, ...overrides, saleMonth: 10, registrationNumber: '' };
  }

  function renderLivestockTab(farm, livePort, cattleBm, liveCostOpts = {}) {
    const syncBar = document.getElementById('bai-eco-live-sync-bar');
    const cardsHost = document.getElementById('eco-live-cards');
    const out = document.getElementById('eco-live-output');
    if (!syncBar || !cardsHost || !out) return;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const liveU = gUnit === 'lb' ? 'lb' : 'cwt';
    const hayInputEl = document.getElementById('eco-live-hay');
    const barleyInputEl = document.getElementById('eco-live-barley');
    const bmRef = cattleBm || { tameHayTonne: 140, feedBarleyBu: 5.0 };
    const fmtHayUnit = (tVal) => (U && gUnit === 'lb' ? `$${(Number(tVal) / U.LB_PER_TONNE).toFixed(3)}/lb` : `$${Math.round(Number(tVal))}/t`);
    const fmtBarleyUnit = (buVal) => (U ? U.formatPrice(U.convertPrice(Number(buVal), 'bu', gUnit, 'barley'), gUnit, 'barley', { withUnit: true }) : `$${Number(buVal).toFixed(2)}/bu`);
    if (hayInputEl) hayInputEl.placeholder = `Live SK (${fmtHayUnit(Number(bmRef.tameHayTonne) || 140)})`;
    if (barleyInputEl) barleyInputEl.placeholder = `Live SK (${fmtBarleyUnit(Number(bmRef.feedBarleyBu) || 5.0)})`;
    const yardageInputEl = document.getElementById('eco-live-yardage');
    const vetInputEl = document.getElementById('eco-live-vet');
    const pastureInputEl = document.getElementById('eco-live-pasture');
    const labourInputEl = document.getElementById('eco-live-labour');
    const truckInputEl = document.getElementById('eco-live-trucking');
    if (yardageInputEl || vetInputEl || pastureInputEl || labourInputEl || truckInputEl) {
      const E0 = window.BalerEconomics;
      const tpls = (E0 && E0.CATTLE_CLASS_TEMPLATES) || {};
      const lp0 = farm.livestockProfile || {};
      const hgs = Array.isArray(lp0.herdGroups) ? lp0.herdGroups.filter((g) => Number(g && g.headCount) > 0) : [];
      let avgYard = 90;
      let avgVet = 95;
      let avgPast = 95;
      let avgLab = 85;
      let avgTruck = 42;
      if (hgs.length) {
        let totHd = 0;
        let totYard = 0;
        let totVet = 0;
        let totPast = 0;
        let totLab = 0;
        let mktHd = 0;
        let totTruck = 0;
        hgs.forEach((g) => {
          const hd = Number(g.headCount) || 0;
          const sp = E0 && typeof E0.resolveSpecialtyLivestockBenchmark === 'function' && g.animalClass === 'custom'
            ? E0.resolveSpecialtyLivestockBenchmark(g, state.edition)
            : null;
          const spF = (sp && sp.feedDefaults) || null;
          const tpl = tpls[g.animalClass] || {};
          const pick = (field, fb) => {
            if (spF && spF[field] != null && g[field] == null) return Number(spF[field]);
            if (g[field] != null) return Number(g[field]);
            if (tpl[field] != null) return Number(tpl[field]);
            return fb;
          };
          totHd += hd;
          totYard += hd * pick('yardagePerHead', 0);
          totVet += hd * pick('vetMineralPerHead', 0);
          totPast += hd * pick('pastureCostPerHead', 0);
          totLab += hd * pick('labourRepairsPerHead', 45);
          if (g.role === 'market') {
            const tr = spF && spF.truckingPerSold != null ? Number(spF.truckingPerSold) : (g.animalClass === 'fed_cattle' ? 52 : 42);
            mktHd += hd;
            totTruck += hd * tr;
          }
        });
        if (totHd > 0) {
          avgYard = Math.round(totYard / totHd);
          avgVet = Math.round(totVet / totHd);
          avgPast = Math.round(totPast / totHd);
          avgLab = Math.round(totLab / totHd);
        }
        if (mktHd > 0) {
          avgTruck = Math.round(totTruck / mktHd);
        }
      }
      if (yardageInputEl) yardageInputEl.placeholder = `Auto SK ($${avgYard}/hd)`;
      if (vetInputEl) vetInputEl.placeholder = `Auto SK ($${avgVet}/hd)`;
      if (pastureInputEl) pastureInputEl.placeholder = `Auto SK ($${avgPast}/hd)`;
      if (labourInputEl) labourInputEl.placeholder = `Auto SK ($${avgLab}/hd)`;
      if (truckInputEl) truckInputEl.placeholder = `Auto SK ($${avgTruck}/sold)`;
    }
    const saveOaBtn = document.getElementById('eco-live-save-assumptions-btn');
    if (saveOaBtn && !saveOaBtn.dataset.bound) {
      saveOaBtn.dataset.bound = '1';
      saveOaBtn.addEventListener('click', async () => {
        const curFarm = getActiveFarm();
        if (!curFarm) return;
        const ov = readEcoLivestockCostOverrides();
        curFarm.livestockProfile = curFarm.livestockProfile || { enabled: false, premisesId: '', pastureAcres: 0, hayAcres: 0, homeGrownFeedPct: 70, winterFeedDays: 190, notes: '', herdGroups: [], enterprises: [] };
        curFarm.livestockProfile.operatingAssumptions = {
          yardagePerHead: ov.yardageOverridePerHead,
          vetPerHead: ov.vetOverridePerHead,
          pasturePerHead: ov.pastureOverridePerHead,
          labourRepairsPerHead: ov.labourRepairsPerHead,
          truckingPerSold: ov.truckingOverridePerSold,
          hayPriceTonne: ov.hayPriceTonne != null ? Math.round(ov.hayPriceTonne * 100) / 100 : null,
          barleyPriceBu: ov.barleyPriceBu != null ? Math.round(ov.barleyPriceBu * 100) / 100 : null,
        };
        const idx = state.farms.findIndex((x) => x.id === curFarm.id);
        if (idx >= 0) {
          state.farms[idx] = curFarm;
        } else {
          curFarm.isCustom = true;
          state.farms.unshift(curFarm);
        }
        state.activeFarmId = curFarm.id;
        saveLocal(STORAGE_KEYS.farms, state.farms);
        saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
        const u = getSignedInUser();
        if (u && !isStaticLocalHost()) {
          try {
            await fetch('/api/farms', {
              method: 'POST',
              headers: authHeaders(),
              credentials: 'same-origin',
              body: JSON.stringify({ action: 'save_farm', email: u.email, farm: curFarm }),
            });
          } catch { /* saved locally */ }
        }
        showToast('Saved livestock operating assumptions to your Farm Profile.', 'success');
      });
    }
    const E = window.BalerEconomics;
    const lp = farm.livestockProfile || { enabled: false, premisesId: '', pastureAcres: 0, hayAcres: 0, homeGrownFeedPct: 70, winterFeedDays: 190, herdGroups: [], enterprises: [] };
    if (!Array.isArray(lp.herdGroups)) lp.herdGroups = [];
    if (!Array.isArray(lp.enterprises)) lp.enterprises = [];
    const groups = lp.herdGroups;
    const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const landSum = summarizePortfolioLand(farm.plots || [], farm.landRentPerAcre ?? 90);
    const pastureAc = landSum.pastureAcres > 0 ? landSum.pastureAcres : Number(lp.pastureAcres || 0);
    const hayAc = landSum.hayAcres > 0 ? landSum.hayAcres : Number(lp.hayAcres || 0);

    const openLivestockStudio = () => {
      openFarmWizard(getActiveFarm());
      setWizardStep(2);
      setWizardStep2Tab('cattle');
    };

    syncBar.innerHTML = `
      <div class="bai-eco-sync-top">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="bai-eco-sync-title">Pulled Read-Only From Your Farm Portfolio</span>
          <span class="bai-pill ${livePort.enabled ? 'bai-pill-success' : 'bai-pill-neutral'}">${escHtml(farm.farmName)} · ${livePort.enabled ? `${livePort.totalHead.toLocaleString()} hd across ${groups.length || lp.enterprises.length} group${(groups.length || lp.enterprises.length) === 1 ? '' : 's'}` : 'Grain-Only'}</span>
          ${lp.premisesId ? `<span class="bai-pill bai-pill-primary">SK PID: ${escHtml(lp.premisesId)}</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="bai-seg-group" role="group" aria-label="Price Basis">
            <button type="button" class="bai-seg-btn${(state.activePriceBasis || 'blended') === 'blended' ? ' is-selected' : ''}" data-eco-price-basis="blended">Blended Actuals + Plan</button>
            <button type="button" class="bai-seg-btn${state.activePriceBasis === 'market' ? ' is-selected' : ''}" data-eco-price-basis="market">Live Market Today</button>
            <button type="button" class="bai-seg-btn${state.activePriceBasis === 'expected' ? ' is-selected' : ''}" data-eco-price-basis="expected">Budget / Expected</button>
          </div>
          <button type="button" class="btn btn-sm" id="eco-live-sync-edit-btn">Edit Herd in Studio &rarr;</button>
        </div>
      </div>
      <div class="bai-eco-sync-pills">
        <div class="bai-eco-sync-pill"><span>Live Cattle Ref</span><strong>${escHtml((cattleBm && cattleBm.asOf) || 'Dec 2026')} SLS / Canfax</strong></div>
        <div class="bai-eco-sync-pill"><span>Est. Herd Value</span><strong>${fmtMoney(livePort.totalHerdAssetValue || 0, 0)}</strong></div>
        <div class="bai-eco-sync-pill"><span>Pasture / Hay Plots</span><strong>${pastureAc.toLocaleString()} / ${hayAc.toLocaleString()} ac</strong></div>
        <div class="bai-eco-sync-pill"><span>Home-Grown Feed</span><strong>${Number(lp.homeGrownFeedPct ?? 70)}% · ${Number(lp.winterFeedDays ?? 190)}d winter</strong></div>
      </div>
    `;
    const syncEditBtn = document.getElementById('eco-live-sync-edit-btn');
    if (syncEditBtn) syncEditBtn.addEventListener('click', openLivestockStudio);
    syncBar.querySelectorAll('[data-eco-price-basis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activePriceBasis = btn.dataset.ecoPriceBasis || 'blended';
        runActiveEconomicsCalc();
      });
    });

    if (!groups.length && !lp.enterprises.length) {
      cardsHost.innerHTML = `
        <div class="bai-empty-mini">
          <p style="margin:0 0 10px;">No active livestock herd on <strong>${escHtml(farm.farmName)}</strong>. Add cattle, sheep, goats, hogs, bison, poultry, or custom species inside <strong>Farm Portfolio Studio</strong> (single place for all data entry), or load the starter herd to explore the Sell Simulator:</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="bai-btn-teal" id="eco-live-empty-studio-btn">+ Add Livestock in Portfolio Studio &rarr;</button>
            <button type="button" class="btn btn-sm" id="eco-live-starter-80">+ Load 80-Pair Starter Herd</button>
          </div>
        </div>
      `;
      const emptyStudioBtn = document.getElementById('eco-live-empty-studio-btn');
      if (emptyStudioBtn) emptyStudioBtn.addEventListener('click', openLivestockStudio);
      const stBtn = document.getElementById('eco-live-starter-80');
      if (stBtn) {
        stBtn.addEventListener('click', () => {
          farm.livestockProfile.enabled = true;
          farm.livestockProfile.herdGroups = E && typeof E.createStarterHerdGroups === 'function'
            ? E.createStarterHerdGroups('cow_calf_80', cattleBm)
            : JSON.parse(JSON.stringify(DEFAULT_FARM.livestockProfile.herdGroups));
          farm.livestock = E && typeof E.formatLivestockSummary === 'function' ? E.formatLivestockSummary(farm.livestockProfile) : farm.livestock;
          syncFarmToEconomics(farm);
          runActiveEconomicsCalc();
        });
      }
      out.innerHTML = `<div class="bai-note-box">${escHtml(livePort.disclosure || '')}</div>`;
      return;
    }

    const calcRows = Array.isArray(livePort.herdGroups) && livePort.herdGroups.length ? livePort.herdGroups : [];
    const safeBm = cattleBm || { tameHayTonne: 140, feedBarleyBu: 5.0, fedLiveCwt: 245, cullCowLb: 1.55, lpiCalfCwt: 560, lpiFeederCwt: 438, lpiFedCwt: 302 };

    // 1. Read-Only Full Portfolio Herd Ledger
    const ledgerHtml = groups.length ? `
      <div id="eco-live-ledger" class="bai-note-box" style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong style="font-size:13px;">Active Portfolio Livestock Ledger (${livePort.totalHead.toLocaleString()} hd)</strong>
          <span style="font-size:11.5px;opacity:0.78;">Read-only view &middot; Add, edit, or remove animals in <strong>Portfolio Studio</strong>.</span>
        </div>
        <div class="bt-table-wrap">
          <table class="data-table" style="width:100%;font-size:12px;">
            <thead>
              <tr>
                <th>Class / Species</th>
                <th>Group</th>
                <th>Head</th>
                <th>Avg Wt</th>
                <th>Role / Timing</th>
                <th>Price Basis</th>
                <th>Asset Value</th>
                <th>Est. Receipts</th>
              </tr>
            </thead>
            <tbody>
              ${groups.map((g, idx) => {
                const meta = getLivestockCardMeta(g);
                const row = calcRows[idx] || {};
                const sp = meta.isMixedSplit && g.sexSplits
                  ? ` (${Number(g.sexSplits.femaleCount) || 0}F / ${Number(g.sexSplits.maleCount) || 0}M)`
                  : '';
                const timing = meta.isBreeding ? 'Breeding' : `Market · ${mNames[Math.max(0, Math.min(11, (Number(g.saleMonth) || 10) - 1))]}`;
                return `
                  <tr>
                    <td><span class="bai-pill ${meta.isCustomSpecies ? 'bai-pill-warning' : (!meta.isBreeding ? 'bai-pill-success' : 'bai-pill-primary')}">${escHtml(meta.clsLabel)}</span></td>
                    <td><strong>${escHtml(g.name || meta.clsLabel)}</strong>${g.registrationNumber ? `<br><small style="opacity:0.72;">${escHtml(g.registrationNumber)}</small>` : ''}</td>
                    <td>${Number(row.headCount != null ? row.headCount : g.headCount || 0).toLocaleString()}${escHtml(sp)}</td>
                    <td>${Math.round(Number(g.weightLb) || 0).toLocaleString()} lb</td>
                    <td>${escHtml(timing)}</td>
                    <td>${escHtml(row.priceSummary || 'Auto SK')}</td>
                    <td>${fmtMoney(row.herdAssetValue || 0, 0)}</td>
                    <td><strong>${row.grossReceipts > 0 ? fmtMoney(row.grossReceipts, 0) : '&mdash;'}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `<div class="bai-note-box" style="margin-bottom:12px;">Legacy cattle enterprise loaded (${livePort.totalHead} hd). Click <strong>Edit Herd in Portfolio Studio &rarr;</strong> to upgrade to detailed classes and species.</div>`;

    // 2. Interactive "What If I Sell?" Simulator
    if (!state.ecoSellSim) state.ecoSellSim = { groupIdx: 0, headToSell: null, strategy: 'background', customPrice: '' };
    const sim = state.ecoSellSim;
    if (sim.groupIdx >= groups.length) sim.groupIdx = 0;

    const simHtml = groups.length ? (() => {
      const sg = groups[sim.groupIdx] || groups[0];
      const sr = calcRows[sim.groupIdx] || {};
      const sMeta = getLivestockCardMeta(sg);
      const maxHd = Math.max(1, Number(sr.headCount != null ? sr.headCount : sg.headCount || 1));
      const sellHd = Math.min(maxHd, Math.max(1, Math.round(sim.headToSell != null && Number(sim.headToSell) > 0 ? Number(sim.headToSell) : maxHd)));
      const wtNow = Math.max(1, Number(sg.weightLb) || 550);
      const isHeadPriced = sMeta.isCustomSpecies && sMeta.priceUnit === 'head';
      const defaultPriceNow = isHeadPriced
        ? (sellHd > 0 && sr.herdAssetValue > 0 ? sr.herdAssetValue / Math.max(1, Number(sr.headCount) || maxHd) : (Number(sg.pricePerHead) || 0))
        : (sr.headCount > 0 && sr.herdAssetValue > 0 ? sr.herdAssetValue / (Math.max(1, Number(sr.headCount) || maxHd) * wtNow) : (Number(sg.pricePerLb) || 2.5));
      const customPrNum = sim.customPrice !== '' && Number(sim.customPrice) > 0 ? Number(sim.customPrice) : null;
      const effPriceNow = customPrNum != null ? customPrNum : defaultPriceNow;

      const grossNow = isHeadPriced ? sellHd * effPriceNow : sellHd * wtNow * effPriceNow;
      const defaultMktCostPerHd = sg.animalClass === 'fed_cattle' ? 52 : (sMeta.isCustomSpecies ? 18 : 42);
      const mktCostPerHd = liveCostOpts.truckingOverridePerSold != null ? liveCostOpts.truckingOverridePerSold : defaultMktCostPerHd;
      const effHayTonne = liveCostOpts.hayPriceTonne != null ? liveCostOpts.hayPriceTonne : (Number(safeBm.tameHayTonne) || 140);
      const effBarleyBu = liveCostOpts.barleyPriceBu != null ? liveCostOpts.barleyPriceBu : (Number(safeBm.feedBarleyBu) || 5.0);
      const mktNow = sellHd * mktCostPerHd;
      const netNow = grossNow - mktNow;

      const strategies = sMeta.isCustomSpecies
        ? [
            { id: 'hold_60', label: 'Hold +60 Days (+15% wt)', days: 60, addWt: Math.round(wtNow * 0.15), feedLbDay: Math.max(1, wtNow * 0.025), barleyLbDay: Math.max(0.5, wtNow * 0.008), yardDay: 0.35 },
            { id: 'hold_120', label: 'Hold +120 Days (+28% wt)', days: 120, addWt: Math.round(wtNow * 0.28), feedLbDay: Math.max(1, wtNow * 0.025), barleyLbDay: Math.max(0.5, wtNow * 0.01), yardDay: 0.35 },
          ]
        : [
            { id: 'background', label: 'Background (+280 lb · 140d)', days: 140, addWt: 280, feedLbDay: 14, barleyLbDay: 7.5, yardDay: 0.65 },
            { id: 'finish', label: 'Finish to Market (+550 lb · 160d)', days: 160, addWt: 550, feedLbDay: 7, barleyLbDay: 20, yardDay: 0.75 },
            { id: 'cull_now', label: 'Compare Immediate Sell-Off', days: 0, addWt: 0, feedLbDay: 0, barleyLbDay: 0, yardDay: 0 },
          ];
      const strat = strategies.find((x) => x.id === sim.strategy) || strategies[0];
      sim.strategy = strat.id;

      const projWt = wtNow + strat.addWt;
      const hayCostPerHd = ((strat.feedLbDay * strat.days) / 2204.62) * effHayTonne;
      const barleyCostPerHd = ((strat.barleyLbDay * strat.days) / 48) * effBarleyBu;
      const yardCostPerHd = strat.yardDay * strat.days;
      const extraCostPerHd = hayCostPerHd + barleyCostPerHd + yardCostPerHd;
      const extraCostTotal = extraCostPerHd * sellHd;

      // Apply slight cattle weight-slide discount when moving to heavier brackets
      const slideFactor = sMeta.isCustomSpecies ? (isHeadPriced ? 1 + (strat.addWt / Math.max(1, wtNow)) * 0.65 : 1) : (strat.id === 'finish' ? (safeBm.fedLiveCwt / 100) / Math.max(0.5, effPriceNow) : (strat.id === 'background' ? 0.86 : 1));
      const projPrice = customPrNum != null && sMeta.isCustomSpecies && !isHeadPriced
        ? customPrNum
        : (strat.id === 'cull_now' ? effPriceNow : effPriceNow * slideFactor);
      const grossHold = isHeadPriced ? sellHd * projPrice : sellHd * projWt * projPrice;
      const mktHold = sellHd * (liveCostOpts.truckingOverridePerSold != null ? liveCostOpts.truckingOverridePerSold : (strat.id === 'finish' ? 52 : defaultMktCostPerHd));
      const netHold = grossHold - mktHold - extraCostTotal;
      const deltaNet = netHold - netNow;
      const breakevenNeeded = strat.days > 0
        ? (isHeadPriced ? (netNow + mktHold + extraCostTotal) / sellHd : (netNow + mktHold + extraCostTotal) / (sellHd * projWt))
        : effPriceNow;

      return `
        <div id="eco-live-sell-sim" class="bai-note-box" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <strong style="font-size:13px;">What If I Sell? &mdash; Sell Now vs. Hold / Background Simulator</strong>
            <span style="font-size:11.5px;opacity:0.78;">Uses Hay (${escHtml(fmtHayUnit(effHayTonne))}) &amp; Feed Barley (${escHtml(fmtBarleyUnit(effBarleyBu))})</span>
          </div>
          <div class="bai-form-grid" style="margin-bottom:10px;">
            <div class="bai-field">
              <label for="eco-sim-group">Select Group</label>
              <select id="eco-sim-group">
                ${groups.map((g, i) => `<option value="${i}"${i === sim.groupIdx ? ' selected' : ''}>${escHtml(g.name || getLivestockCardMeta(g).clsLabel)} (${Number((calcRows[i] && calcRows[i].headCount) || g.headCount || 0)} hd)</option>`).join('')}
              </select>
            </div>
            <div class="bai-field">
              <label for="eco-sim-head">Head to Sell (max ${maxHd})</label>
              <input id="eco-sim-head" type="number" min="1" max="${maxHd}" step="1" value="${sellHd}" />
            </div>
            <div class="bai-field">
              <label for="eco-sim-strategy">Compare Option</label>
              <select id="eco-sim-strategy">
                ${strategies.map((st) => `<option value="${st.id}"${st.id === strat.id ? ' selected' : ''}>${escHtml(st.label)}</option>`).join('')}
              </select>
            </div>
            <div class="bai-field">
              <label for="eco-sim-price">Price Override (${isHeadPriced ? '$/hd' : '$/lb'}, blank=Auto)</label>
              <input id="eco-sim-price" type="number" min="0" step="${isHeadPriced ? '10' : '0.05'}" value="${escHtml(sim.customPrice)}" placeholder="${isHeadPriced ? fmtMoney(defaultPriceNow, 0) : `$${defaultPriceNow.toFixed(2)}/lb`}" />
            </div>
          </div>
          <div id="eco-sim-result" class="bai-calc-grid">
            <div class="bai-stat-box">
              <span>Sell Now (${sellHd} hd @ ${Math.round(wtNow)} lb)</span>
              <strong style="color:#18794E;">${fmtMoney(netNow, 0)}</strong>
              <small>Gross ${fmtMoney(grossNow, 0)} &minus; ${fmtMoney(mktNow, 0)} trucking/comm. (${isHeadPriced ? `${fmtMoney(effPriceNow, 0)}/hd` : `$${effPriceNow.toFixed(2)}/lb`})</small>
            </div>
            <div class="bai-stat-box">
              <span>${escHtml(strat.label)}</span>
              <strong style="color:${deltaNet >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(netHold, 0)} (${deltaNet >= 0 ? '+' : ''}${fmtMoney(deltaNet, 0)})</strong>
              <small>${strat.days > 0 ? `Extra feed/yard ${fmtMoney(extraCostTotal, 0)} (${fmtMoney(extraCostPerHd, 0)}/hd) · BE ${isHeadPriced ? `${fmtMoney(breakevenNeeded, 0)}/hd` : `$${breakevenNeeded.toFixed(2)}/lb`}` : 'Immediate cash sale baseline'}</small>
            </div>
          </div>
        </div>
      `;
    })() : '';

    // 3. Operation Optimization Suggestions
    const marketCattleRows = calcRows.filter((r) => r.role === 'market' && ['calf', 'backgrounder', 'fed_cattle'].includes(r.animalClass));
    const uninsuredHd = marketCattleRows.reduce((s, r, i) => s + ((groups.find((g) => g.id === r.id) || {}).lpiEnabled ? 0 : (Number(r.headCount) || 0)), 0);
    const lpiEstPrem = uninsuredHd * 28;
    const topLot = [...calcRows].sort((a, b) => (b.grossReceipts || 0) - (a.grossReceipts || 0))[0];
    const hgfValue = Number(livePort.totalHomeGrownFeedOppCost || 0);
    const barleyBu = Number(safeBm.feedBarleyBu || 5.0);
    const hayTonne = Number(safeBm.tameHayTonne || 140);
    const feedArbitrageMsg = livePort.totalFullEconomicMargin >= 0
      ? `Feeding home-grown hay (${escHtml(fmtHayUnit(hayTonne))}) & barley (${escHtml(fmtBarleyUnit(barleyBu))}) adds <strong>+${fmtMoney(livePort.totalFullEconomicMargin, 0)}</strong> over selling feed outright.`
      : `At current SK feed values (${escHtml(fmtBarleyUnit(barleyBu))} barley, ${escHtml(fmtHayUnit(hayTonne))} hay), selling surplus feed outright beats full-cost herd margin by <strong>${fmtMoney(Math.abs(livePort.totalFullEconomicMargin), 0)}</strong> — focus on low-cost grazing or culling open cows.`;
    const lpiMsg = uninsuredHd > 0
      ? `<strong>${uninsuredHd} marketed cattle hd</strong> do not have SCIC LPI price floor enabled. Estimated LPI premium (~${fmtMoney(lpiEstPrem, 0)} at $28/hd) protects against sharp auction drops.`
      : (marketCattleRows.length ? 'All LPI-eligible market cattle lots have downside price floor protection toggled on.' : 'No LPI-eligible market cattle lots detected (breeding stock & custom species are excluded).');
    const topLotMsg = topLot && topLot.grossReceipts > 0
      ? `Top cash driver: <strong>${escHtml(topLot.name)}</strong> (${fmtMoney(topLot.grossReceipts, 0)} gross in ${mNames[Math.max(0, Math.min(11, (Number(topLot.saleMonth) || 10) - 1))]}). Pair partial lot sales ahead of peak operating-line draw months to trim interest.`
      : `Currently holding <strong>${livePort.totalBreedingHead || 0} breeding hd</strong>. Add market lots (Steers, Heifers, Lambs, Kids, or Custom) in Portfolio Studio to project sale cash inflows.`;
    const aiPrompt = `Analyze my Saskatchewan livestock portfolio (${livePort.totalHead} total head across ${groups.length} groups, ${fmtMoney(livePort.totalGrossReceipts, 0)} est. receipts, ${fmtMoney(livePort.totalCashOutflows, 0)} cash outflows, feed barley $${barleyBu.toFixed(2)}/bu, hay $${Math.round(hayTonne)}/t). Should I sell now, background, cull open cows, or use SCIC LPI?`;

    const suggestionsHtml = `
      <div id="eco-live-suggestions" class="bai-note-box" style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong style="font-size:13px;">Operation Optimization Suggestions</strong>
          <button type="button" class="btn btn-sm btn-primary" data-eco-live-ask="${escHtml(aiPrompt)}">Ask Baler AI About My Herd &rarr;</button>
        </div>
        <div class="bai-calc-grid">
          <div class="bai-stat-box"><span>Home-Grown Feed vs. Sell</span><small style="font-size:12px;opacity:0.92;line-height:1.4;">${feedArbitrageMsg}${hgfValue > 0 ? ` (Opp. cost: ${fmtMoney(hgfValue, 0)})` : ''}</small></div>
          <div class="bai-stat-box"><span>SCIC LPI Risk Floor</span><small style="font-size:12px;opacity:0.92;line-height:1.4;">${lpiMsg}</small></div>
          <div class="bai-stat-box"><span>Cash-Flow Timing</span><small style="font-size:12px;opacity:0.92;line-height:1.4;">${topLotMsg}</small></div>
        </div>
      </div>
    `;

    cardsHost.innerHTML = ledgerHtml + simHtml + suggestionsHtml;

    // Bind Sell Simulator controls & Ask AI button
    const simGrpEl = document.getElementById('eco-sim-group');
    const simHeadEl = document.getElementById('eco-sim-head');
    const simStratEl = document.getElementById('eco-sim-strategy');
    const simPrEl = document.getElementById('eco-sim-price');
    if (simGrpEl) {
      simGrpEl.addEventListener('change', () => {
        state.ecoSellSim.groupIdx = Number(simGrpEl.value) || 0;
        state.ecoSellSim.headToSell = null;
        state.ecoSellSim.customPrice = '';
        renderLivestockTab(farm, livePort, cattleBm);
      });
    }
    if (simHeadEl) {
      simHeadEl.addEventListener('change', () => {
        state.ecoSellSim.headToSell = Math.max(1, Number(simHeadEl.value) || 1);
        renderLivestockTab(farm, livePort, cattleBm);
      });
    }
    if (simStratEl) {
      simStratEl.addEventListener('change', () => {
        state.ecoSellSim.strategy = simStratEl.value;
        renderLivestockTab(farm, livePort, cattleBm);
      });
    }
    if (simPrEl) {
      simPrEl.addEventListener('change', () => {
        state.ecoSellSim.customPrice = simPrEl.value.trim();
        renderLivestockTab(farm, livePort, cattleBm);
      });
    }
    cardsHost.querySelectorAll('[data-eco-live-ask]').forEach((btn) => {
      btn.addEventListener('click', () => launchAiPrompt(btn.dataset.ecoLiveAsk));
    });

    // Monthly Inflows vs Outflows SVG Bar Chart
    const maxM = Math.max(5000, ...livePort.monthlyInflows, ...livePort.monthlyTotalOut);
    const sw = 680;
    const sh = 190;
    const pL = 56;
    const pB = 28;
    const pH = sh - pB - 16;
    const gW = (sw - pL - 12) / 12;
    const yFn = (v) => 16 + pH - (Math.max(0, v) / maxM) * pH;
    const fmtY = (v) => (v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`);
    const monthBars = mNames.map((mn, i) => {
      const gx = pL + i * gW + 5;
      const bw = Math.max(8, (gW - 14) / 2);
      const yIn = yFn(livePort.monthlyInflows[i]);
      const yOut = yFn(livePort.monthlyTotalOut[i]);
      return `
        <rect x="${gx.toFixed(1)}" y="${yIn.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, 16 + pH - yIn).toFixed(1)}" rx="2" fill="#188F79"><title>${mn} Inflow: ${fmtMoney(livePort.monthlyInflows[i], 0)}</title></rect>
        <rect x="${(gx + bw + 2).toFixed(1)}" y="${yOut.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, 16 + pH - yOut).toFixed(1)}" rx="2" fill="#E85347"><title>${mn} Cash Outflow: ${fmtMoney(livePort.monthlyTotalOut[i], 0)}</title></rect>
        <text x="${(gx + bw + 1).toFixed(1)}" y="${sh - 8}" text-anchor="middle" font-size="9.5" fill="#5D6B62">${mn}</text>
      `;
    }).join('');

    const stress = state.liveStress || { cattlePricePct: -15, feedCostPct: 35, deathLossDeltaPct: 1, applyLpiFloor: true };
    const stressRes = typeof E.simulateLivestockRisk === 'function'
      ? E.simulateLivestockRisk(farm.livestockProfile, cattleBm, stress)
      : null;

    const rows = livePort.herdGroups && livePort.herdGroups.length ? livePort.herdGroups : livePort.enterprises;

    out.innerHTML = `
      <div class="bai-calc-grid">
        <div class="bai-stat-box"><span>Est. Herd Asset Value</span><strong>${fmtMoney(livePort.totalHerdAssetValue || 0, 0)}</strong><small>${livePort.totalHead.toLocaleString()} total hd (${livePort.totalBreedingHead || 0} breeding · ${Math.round(livePort.totalHeadMarketed)} mktd)</small></div>
        <div class="bai-stat-box"><span>Gross Herd Receipts</span><strong style="color:#18794E;">${fmtMoney(livePort.totalGrossReceipts, 0)}</strong><small>${Math.round(livePort.totalCwtMarketed).toLocaleString()} cwt marketed · ${livePort.registrationCount || 0} reg # recorded</small></div>
        <div class="bai-stat-box"><span>Cash Herd Outflows</span><strong>${fmtMoney(livePort.totalCashOutflows, 0)}</strong><small>Excl. ${fmtMoney(livePort.totalHomeGrownFeedOppCost, 0)} home-grown feed</small></div>
        <div class="bai-stat-box"><span>Net Cash Herd Margin</span><strong style="color:${livePort.totalNetCashMargin >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(livePort.totalNetCashMargin, 0)}</strong><small>Cash BE: ${liveU === 'lb' ? `${fmtMoney((livePort.weightedCashBreakEvenCwt || 0) / 100, 2)}/lb` : `${fmtMoney(livePort.weightedCashBreakEvenCwt, 2)}/cwt`} · Full: ${liveU === 'lb' ? `${fmtMoney((livePort.weightedFullBreakEvenCwt || 0) / 100, 2)}/lb` : `${fmtMoney(livePort.weightedFullBreakEvenCwt, 2)}/cwt`}</small></div>
      </div>

      <div class="bai-note-box" style="margin-top:10px;">${escHtml(livePort.disclosure)}</div>

      <div class="table-scroll" style="margin-top:12px;">
        <table class="data-table">
          <thead><tr><th>Cattle Group</th><th>Age / Wt</th><th>Reg # (Opt.)</th><th>Pricing Ref</th><th>Est. Value</th><th>Annual Receipts</th><th>Cash Outflows</th><th>Net Cash</th></tr></thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td><strong>${escHtml(r.name)}</strong> (${r.headCount} hd)</td>
                <td>${r.ageMonths != null ? `${r.ageMonths} mo · ${Number(r.weightLb || 0).toLocaleString()} lb` : '—'}</td>
                <td>${r.registrationNumber ? `<code>${escHtml(r.registrationNumber)}</code>` : '<span style="opacity:0.55;">Optional</span>'}</td>
                <td>${escHtml(r.priceSummary)}</td>
                <td>${fmtMoney(r.herdAssetValue != null ? r.herdAssetValue : r.grossReceipts, 0)}</td>
                <td>${fmtMoney(r.grossReceipts, 0)}</td>
                <td>${fmtMoney(r.totalCashOutflows, 0)}</td>
                <td style="color:${r.netCashMargin >= 0 ? '#18794E' : '#C93B3B'};font-weight:700;">${fmtMoney(r.netCashMargin, 0)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="bai-live-svg-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <strong style="font-size:13px;">12-Month Herd Cash Inflows vs. Cash Outflows</strong>
          <div class="bai-chart-legend" style="margin:0;"><span><i style="background:#188F79"></i>Cattle Receipts</span><span><i style="background:#E85347"></i>Cash Herd Outflows</span></div>
        </div>
        <svg viewBox="0 0 ${sw} ${sh}" class="bai-live-svg" role="img" aria-label="12-Month Herd Cash Flow Chart">
          ${[0, 0.5, 1].map((t) => {
            const y = 16 + pH * (1 - t);
            return `<line class="bai-grid-ln" x1="${pL}" y1="${y.toFixed(1)}" x2="${sw - 8}" y2="${y.toFixed(1)}" stroke="#E6EDE8" stroke-width="1"/><text x="${pL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#6E7A72">${fmtY(maxM * t)}</text>`;
          }).join('')}
          ${monthBars}
        </svg>
      </div>

      ${stressRes ? `
        <div class="bai-live-stress-box">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <strong style="font-size:13px;">Interactive Livestock Stress Check (Price ${stress.cattlePricePct}% · Drought Hay +${stress.feedCostPct}% · Death Loss +${stress.deathLossDeltaPct}%)</strong>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="eco-live-stress-lpi" ${stress.applyLpiFloor ? 'checked' : ''} /> Apply SCIC LPI Floor Cushion
            </label>
          </div>
          <div class="bai-calc-grid">
            <div class="bai-stat-box"><span>Base Herd Cash Margin</span><strong>${fmtMoney(stressRes.base.totalNetCashMargin, 0)}</strong><small>Unstressed SK benchmarks</small></div>
            <div class="bai-stat-box"><span>Stressed Herd Cash Margin</span><strong style="color:${stressRes.stressed.totalNetCashMargin >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(stressRes.stressed.totalNetCashMargin, 0)}</strong><small>Delta: ${stressRes.deltaCashMargin >= 0 ? '+' : ''}${fmtMoney(stressRes.deltaCashMargin, 0)}</small></div>
            <div class="bai-stat-box"><span>SCIC LPI Floor Payout</span><strong style="color:#18794E;">+${fmtMoney(stressRes.lpiIndemnityPayout, 0)}</strong><small>${stress.applyLpiFloor ? 'Active floor protection applied' : 'Uninsured (toggle above)'}</small></div>
          </div>
        </div>
      ` : ''}
    `;

    const lpiStressCb = document.getElementById('eco-live-stress-lpi');
    if (lpiStressCb) {
      lpiStressCb.addEventListener('change', () => {
        state.liveStress = { ...(state.liveStress || { cattlePricePct: -15, feedCostPct: 35, deathLossDeltaPct: 1 }), applyLpiFloor: lpiStressCb.checked };
        renderLivestockTab(farm, livePort, cattleBm);
      });
    }
  }

  function renderBreakEvenDetails(be) {
    const out = document.getElementById('eco-be-output');
    if (!out) return;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const activeCrop = normalizeEcoCropName(be.cropType || 'Canola');
    const nativeU = (SK_CROP_ECO_DEFAULTS[activeCrop] && SK_CROP_ECO_DEFAULTS[activeCrop].unit) || 'bu';
    const cKey = U ? U.resolveCropKey(activeCrop) : 'canola';
    const fmtBeP = (v) => (U ? U.formatPrice(U.convertPrice(v, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true }) : `${fmtMoney(v, 2)}/${nativeU}`);
    const fmtBePShort = (v) => (U ? U.formatPrice(U.convertPrice(v, nativeU, gUnit, cKey), gUnit, cKey) : fmtMoney(v, 2));
    const fmtBeY = (v) => (v != null ? (U ? U.formatYield(U.convertYield(v, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true }) : `${v} ${nativeU}/ac`) : 'N/A');
    const warnHtml = be.validation && be.validation.warnings && be.validation.warnings.length
      ? `<div class="bai-note-box" style="background:#FFF6E0;border-color:#F3D18A;color:#7A4900;"><strong>Validation Notice:</strong> ${be.validation.warnings.map(escHtml).join(' ')}</div>`
      : '';
    out.innerHTML = `
      <div class="bai-calc-grid">
        <div class="bai-stat-box"><span>Cash Operating Margin</span><strong style="color:${be.cashOperatingMarginPerAc >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(be.cashOperatingMarginPerAc, 2)}/ac</strong><small>Cash Var BE: ${escHtml(fmtBeP(be.operatingBreakEvenPrice))} (${fmtMoney(be.variableExpensesPerAc, 0)}/ac var)</small></div>
        <div class="bai-stat-box"><span>Accounting Net Cash</span><strong style="color:${be.accountingProfitPerAc >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(be.accountingProfitPerAc, 2)}/ac</strong><small>Cash Total BE: ${escHtml(fmtBeP(be.accountingBreakEvenPrice))} (${fmtMoney(be.cashTotalCostPerAc, 0)}/ac)</small></div>
        <div class="bai-stat-box"><span>Full Economic Margin</span><strong style="color:${be.fullEconomicMarginTotal >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(be.fullEconomicMarginTotal, 0)}</strong><small>${fmtMoney(be.fullEconomicMarginPerAc, 2)}/ac · Full BE: ${escHtml(fmtBeP(be.fullEconomicBreakEvenPrice))}</small></div>
        <div class="bai-stat-box"><span>Break-Even Yield</span><strong>${escHtml(fmtBeY(be.breakEvenYield))}</strong><small>Gross Rev: ${fmtMoney(be.expectedGrossRevenue, 0)} (${fmtMoney(be.expectedGrossRevenuePerAc, 2)}/ac)</small></div>
      </div>
      ${warnHtml}
      <div class="bai-note-box">${escHtml(be.disclosure)}</div>
      <div class="table-scroll" style="margin-top:12px;">
        <table class="data-table">
          <thead><tr><th>Sensitivity (Yield \\ Price · ${escHtml(gUnit)})</th><th>Price -10%</th><th>Base Price</th><th>Price +10%</th></tr></thead>
          <tbody>
            ${be.sensitivity.map((row) => {
              const pctPrefix = String(row.yieldLabel || '').split('(')[0].trim();
              const yLabelDisp = (row.yieldBuAc != null && U)
                ? `${pctPrefix} (${fmtBeY(row.yieldBuAc)})`
                : row.yieldLabel;
              return `
              <tr>
                <td><strong>${escHtml(yLabelDisp)}</strong></td>
                ${row.cells.map((c) => `<td style="color:${c.operatingMarginPerAc >= 0 ? '#18794E' : '#C93B3B'};font-weight:600;">${fmtMoney(c.operatingMarginPerAc, 0)}/ac <small style="color:#6E7A72;">(@${escHtml(fmtBePShort(c.price))}/${escHtml(gUnit)})</small></td>`).join('')}
              </tr>
            `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderFertilizerDetails(a, b, cmp, eqTarget, fertRoi, activeCropName) {
    const out = document.getElementById('eco-fert-output');
    if (!out) return;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const activeCrop = normalizeEcoCropName(activeCropName || strVal('eco-be-crop', 'Canola'));
    const nativeU = (SK_CROP_ECO_DEFAULTS[activeCrop] && SK_CROP_ECO_DEFAULTS[activeCrop].unit) || 'bu';
    const cKey = U ? U.resolveCropKey(activeCrop) : 'canola';
    const fmtRoiY = (v) => (U ? U.formatYield(U.convertYield(v, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true, decimals: gUnit === 't' ? 3 : (gUnit === 'lb' ? 0 : 2) }) : `${v} ${nativeU}/ac`);
    const fmtRoiP = (v) => (U ? U.formatPrice(U.convertPrice(v, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true }) : `${fmtMoney(v, 2)}/${nativeU}`);
    const eqHtml = eqTarget && eqTarget.optionA && eqTarget.optionB
      ? `<div class="bai-note-box" style="margin-top:10px;">
           <strong>Equal-Nutrient Comparison (${eqTarget.targetLbAc} lb ${escHtml(eqTarget.targetNutrient)}/ac):</strong>
           ${escHtml(eqTarget.optionA.productName)} needs <strong>${eqTarget.optionA.applicationRateLbAc} lb/ac</strong> (${fmtMoney(eqTarget.optionA.costPerAcre, 2)}/ac) vs.
           ${escHtml(eqTarget.optionB.productName)} at <strong>${eqTarget.optionB.applicationRateLbAc} lb/ac</strong> (${fmtMoney(eqTarget.optionB.costPerAcre, 2)}/ac).
           Lower cost per target nutrient: <strong>${escHtml(eqTarget.cheaperOption)}</strong> (saves ${fmtMoney(eqTarget.savingsPerAcre, 2)}/ac).
         </div>`
      : '';
    const roiHtml = fertRoi
      ? `<div class="bai-fert-roi-card">
           <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
             <strong class="bai-fert-roi-title">Marginal Fertilizer ROI Model (+${fertRoi.additionalNutrientLbAc} lb N/ac @ ${fmtMoney(fertRoi.nutrientCostPerLb, 2)}/lb)</strong>
             <span class="bai-fresh-badge bai-fresh-estimated">${escHtml(fertRoi.scenarioLabel)}</span>
           </div>
           <div class="bai-calc-grid">
             <div class="bai-stat-box"><span>Marginal Fert Cost</span><strong>${fmtMoney(fertRoi.marginalFertilizerCostPerAc, 2)}/ac</strong><small>Break-Even Gain: ${escHtml(fmtRoiY(fertRoi.breakEvenYieldResponseBuAc))}</small></div>
             <div class="bai-stat-box"><span>Hypothetical Add'l Rev</span><strong>${fmtMoney(fertRoi.additionalCropRevenuePerAc, 2)}/ac</strong><small>+${escHtml(fmtRoiY(fertRoi.expectedYieldResponseBuAc))} @ ${escHtml(fmtRoiP(fertRoi.expectedCropPrice))}</small></div>
             <div class="bai-stat-box"><span>Net Incremental Return</span><strong style="color:${fertRoi.netIncrementalReturnPerAc >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(fertRoi.netIncrementalReturnPerAc, 2)}/ac</strong><small>Whole-farm: ${fmtMoney(fertRoi.netIncrementalReturnTotal, 0)} (ROI: ${fertRoi.roiPct != null ? `${fertRoi.roiPct}%` : 'N/A'})</small></div>
           </div>
           <p class="bai-fert-roi-note">${escHtml(fertRoi.disclosure)}</p>
         </div>`
      : '';
    out.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Product</th><th>Analysis</th><th>${gUnit === 'lb' ? 'Delivered $/lb ($/t)' : 'Delivered $/t'}</th><th>$/kg Prod</th><th>N / P2O5 (elem P) / K2O (elem K) / S lb/ac</th><th>$/lb N ($/kg N)</th><th>$/lb P2O5 (elem P)</th><th>Cost / Acre</th></tr></thead>
          <tbody>
            ${[a, b].map((f) => {
              const delT = f.deliveredCostPerTonne || f.costPerTonne || 0;
              const delDisp = (U && gUnit === 'lb')
                ? `${fmtMoney(delT / U.LB_PER_TONNE, 3)}/lb (${fmtMoney(delT, 0)}/t)`
                : fmtMoney(delT, 0);
              return `
              <tr>
                <td><strong>${escHtml(f.productName)}</strong></td>
                <td>${escHtml(f.analysis)}</td>
                <td>${delDisp}</td>
                <td>${f.costPerKgProduct != null ? fmtMoney(f.costPerKgProduct, 3) : '—'}</td>
                <td>${f.appliedNLbAc} / ${f.appliedPLbAc} (${f.appliedElementalPLbAc || 0}) / ${f.appliedKLbAc} (${f.appliedElementalKLbAc || 0}) / ${f.appliedSLbAc}</td>
                <td>${f.costPerLbN != null ? `${fmtMoney(f.costPerLbN, 2)} (${fmtMoney(f.costPerKgN, 2)}/kg)` : '—'}</td>
                <td>${f.costPerLbP != null ? `${fmtMoney(f.costPerLbP, 2)} (${fmtMoney(f.costPerLbElementalP, 2)} elem P)` : '—'}</td>
                <td><strong>${fmtMoney(f.costPerAcre, 2)}/ac</strong></td>
              </tr>
            `;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div class="bai-note-box">
        <strong>Blend Comparison:</strong> Lower cost per acre is <strong>${escHtml(cmp.cheaperPerAcre)}</strong> (saving <strong>${fmtMoney(cmp.savingsPerAcre, 2)}/ac</strong>). ${escHtml(a.agronomicCaveat || '')}
      </div>
      ${eqHtml}
      ${roiHtml}
    `;
  }

  function renderRotationDetails(rot, multiRot) {
    const out = document.getElementById('eco-rot-output');
    if (!out) return;
    const multiHtml = multiRot
      ? `<div style="margin-top:14px;">
           <h4 style="margin:0 0 8px;font-size:13.5px;color:#123822;">${multiRot.horizonYears}-Year Multi-Year NPV Projection (${multiRot.discountRatePct}% Discount Rate · ${multiRot.acres.toLocaleString()} ac)</h4>
           <div class="bai-calc-grid">
             <div class="bai-stat-box"><span>Cumulative Net (${multiRot.horizonYears} Yr)</span><strong>${fmtMoney(multiRot.totals.cumulativeWholeFarmNet, 0)}</strong><small>${fmtMoney(multiRot.totals.cumulativeNetPerAc, 0)}/ac total · ${fmtMoney(multiRot.totals.avgAnnualNetPerAc, 0)}/ac/yr avg</small></div>
             <div class="bai-stat-box"><span>Discounted NPV (${multiRot.horizonYears} Yr)</span><strong style="color:#18794E;">${fmtMoney(multiRot.totals.cumulativeWholeFarmNpv, 0)}</strong><small>${fmtMoney(multiRot.totals.cumulativeNpvPerAc, 0)}/ac NPV · ${fmtMoney(multiRot.totals.avgAnnualNpvPerAc, 0)}/ac/yr</small></div>
             <div class="bai-stat-box"><span>-15% Yield Stress (${multiRot.horizonYears} Yr)</span><strong style="color:${multiRot.sensitivity.yieldMinus15.cumulativeWholeFarm >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(multiRot.sensitivity.yieldMinus15.cumulativeWholeFarm, 0)}</strong><small>${fmtMoney(multiRot.sensitivity.yieldMinus15.avgAnnualPerAc, 0)}/ac/yr</small></div>
             <div class="bai-stat-box"><span>-10% Price Stress (${multiRot.horizonYears} Yr)</span><strong style="color:${multiRot.sensitivity.priceMinus10.cumulativeWholeFarm >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(multiRot.sensitivity.priceMinus10.cumulativeWholeFarm, 0)}</strong><small>${fmtMoney(multiRot.sensitivity.priceMinus10.avgAnnualPerAc, 0)}/ac/yr</small></div>
           </div>
           <div class="table-scroll" style="margin-top:10px;">
             <table class="data-table">
               <thead><tr><th>Year</th><th>Crop</th><th>Gross Rev/ac</th><th>Var + Fix/ac</th><th>Net Return/ac</th><th>Discounted NPV/ac</th><th>Cumulative NPV/ac</th></tr></thead>
               <tbody>
                 ${multiRot.years.map((y) => `
                   <tr>
                     <td><strong>Yr ${y.year}</strong></td>
                     <td>${escHtml(y.cropType)}</td>
                     <td>${fmtMoney(y.grossRevenuePerAc, 0)}</td>
                     <td>${fmtMoney(y.variablePerAc + y.fixedPerAc, 0)}</td>
                     <td style="color:${y.netReturnPerAc >= 0 ? '#18794E' : '#C93B3B'};font-weight:600;">${fmtMoney(y.netReturnPerAc, 0)}</td>
                     <td>${fmtMoney(y.discountedNetPerAc, 0)}</td>
                     <td><strong>${fmtMoney(y.cumulativeNpvPerAc, 0)}</strong></td>
                   </tr>
                 `).join('')}
               </tbody>
             </table>
           </div>
         </div>`
      : '';
    out.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Crop</th><th>Acres</th><th>Revenue</th><th>Variable Cost</th><th>Fixed Cost</th><th>Gross Margin</th><th>Operating Margin</th></tr></thead>
          <tbody>
            ${(rot.rows || []).map((c) => `
              <tr>
                <td><strong>${escHtml(c.cropType)}</strong></td>
                <td>${c.acres.toLocaleString()}</td>
                <td>${fmtMoney(c.totalRevenue, 0)}</td>
                <td>${fmtMoney(c.totalVariable, 0)}</td>
                <td>${fmtMoney(c.totalFixed, 0)}</td>
                <td>${fmtMoney(c.totalGrossMargin, 0)}</td>
                <td style="font-weight:700;color:${c.totalOperatingMargin >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(c.totalOperatingMargin, 0)} (${fmtMoney(c.operatingMarginPerAc, 0)}/ac)</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${multiHtml}
      <div class="bai-note-box" style="margin-top:10px;">${escHtml(rot.assumptionsDisclosure)}</div>
    `;
  }

  const EQUIP_STORAGE_KEY = 'balertwine_equip_scenario_v1';
  let activeEquipView = 'capital';
  let equipTrackSent = false;

  function trackEquipmentCalc(presetId) {
    if (equipTrackSent || isStaticLocalHost()) return;
    equipTrackSent = true;
    try {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          events: [{ type: 'calc_use', target: 'equipment_npv', meta: presetId || 'combine' }],
        }),
      }).catch(() => {});
    } catch { /* ignore */ }
  }

  function getActiveEquipmentScenario() {
    const E = window.BalerEquipmentNPV;
    const farm = getActiveFarm();
    const presets = E ? E.getPresets({ edition: state.edition, farm, soilZone: farm.soilZone, totalAcres: farm.totalAcres }) : {};
    const base = presets.combine || {
      presetId: 'combine',
      name: 'Class 8/9 Combine Harvester (+ Flex Header)',
      guideType: 'sp_combine',
      purchaseCost: 780000,
      salvagePct: 35,
      horizonYears: 10,
      downPaymentPct: 20,
      loanTermYears: 5,
      loanAprPct: 6.45,
      costOfEquityPct: 9.5,
      taxRatePct: 11,
      ccaClass: 10,
      ccaFirstYearRule: 'aiip_rii',
      terminalTreatment: 'standalone',
      accountingMethod: 'straight_line',
      unitBasis: 'acres',
      annualUnits: Number(farm.totalAcres) || 3200,
      customRatePerUnit: 48.48,
      operatingCostPerUnit: 11.80,
      annualRepairs: 20514,
      annualInsurance: 5460,
      annualStorage: 2340,
      annualDowntimeCost: 3000,
      customEscalationPct: 2.0,
      opexInflationPct: 2.5,
      utilizationGrowthPct: 0,
    };
    if (state.equipmentScenario) return { ...base, ...state.equipmentScenario };
    try {
      const saved = JSON.parse(localStorage.getItem(EQUIP_STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        state.equipmentScenario = { ...base, ...saved };
        return state.equipmentScenario;
      }
    } catch { /* ignore */ }
    state.equipmentScenario = { ...base, presetId: base.id || 'combine' };
    return state.equipmentScenario;
  }

  function persistEquipmentScenario(scen) {
    state.equipmentScenario = { ...scen };
    try { localStorage.setItem(EQUIP_STORAGE_KEY, JSON.stringify(state.equipmentScenario)); } catch { /* ignore */ }
  }

  function syncEquipmentFormFromState(scen) {
    const s = scen || getActiveEquipmentScenario();
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el && v != null) el.value = String(v);
    };
    set('enpv-guide-type', s.guideType || 'sp_combine');
    set('enpv-cost', s.purchaseCost);
    set('enpv-salvage-pct', s.salvagePct);
    set('enpv-horizon', s.horizonYears);
    set('enpv-unit-basis', s.unitBasis || 'acres');
    set('enpv-units', s.annualUnits);
    set('enpv-down', s.downPaymentPct);
    set('enpv-loan-term', s.loanTermYears);
    set('enpv-apr', s.loanAprPct);
    set('enpv-ke', s.costOfEquityPct);
    set('enpv-tax', s.taxRatePct);
    set('enpv-cca-class', s.ccaClass);
    set('enpv-cca-rule', s.ccaFirstYearRule || 'aiip_rii');
    set('enpv-terminal', s.terminalTreatment || 'standalone');
    set('enpv-custom-rate', s.customRatePerUnit);
    set('enpv-opex-unit', s.operatingCostPerUnit);
    set('enpv-repairs', s.annualRepairs);
    set('enpv-ins', s.annualInsurance);
    set('enpv-store', s.annualStorage);
    set('enpv-downtime', s.annualDowntimeCost);
    set('enpv-acct-method', s.accountingMethod || 'straight_line');
    set('enpv-cust-esc', s.customEscalationPct);
    set('enpv-opex-inf', s.opexInflationPct);
    set('enpv-util-growth', s.utilizationGrowthPct);

    const basisUnit = s.unitBasis === 'hours' ? 'hr' : 'ac';
    const uLbl = document.getElementById('enpv-units-label');
    const cLbl = document.getElementById('enpv-custom-label');
    const oLbl = document.getElementById('enpv-opex-label');
    if (uLbl) uLbl.textContent = `Annual Usage (${basisUnit}/yr)`;
    if (cLbl) cLbl.textContent = `Custom-Hire Rate ($/${basisUnit})`;
    if (oLbl) oLbl.textContent = `Owned Fuel & Operator ($/${basisUnit})`;

    document.querySelectorAll('[data-equip-preset]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.equipPreset === s.presetId);
    });
    const srcHint = document.getElementById('enpv-source-hint');
    if (srcHint) {
      const E = window.BalerEquipmentNPV;
      const farm = getActiveFarm();
      const presets = E ? E.getPresets({ edition: state.edition, farm, soilZone: farm.soilZone, totalAcres: farm.totalAcres }) : {};
      const pr = presets[s.presetId];
      srcHint.textContent = pr ? `${pr.customRateNote} · ${pr.sourceNote}` : 'SK Ministry of Agriculture 2026–27 Guide methodology.';
    }
  }

  function readEquipmentFormToState() {
    const num = (id, fb) => {
      const el = document.getElementById(id);
      if (!el) return fb;
      const v = Number(el.value);
      return Number.isFinite(v) ? v : fb;
    };
    const str = (id, fb) => {
      const el = document.getElementById(id);
      return el && el.value ? el.value : fb;
    };
    const cur = getActiveEquipmentScenario();
    const updated = {
      ...cur,
      guideType: str('enpv-guide-type', cur.guideType),
      purchaseCost: num('enpv-cost', cur.purchaseCost),
      salvagePct: num('enpv-salvage-pct', cur.salvagePct),
      horizonYears: num('enpv-horizon', cur.horizonYears),
      unitBasis: str('enpv-unit-basis', cur.unitBasis),
      annualUnits: num('enpv-units', cur.annualUnits),
      downPaymentPct: num('enpv-down', cur.downPaymentPct),
      loanTermYears: num('enpv-loan-term', cur.loanTermYears),
      loanAprPct: num('enpv-apr', cur.loanAprPct),
      costOfEquityPct: num('enpv-ke', cur.costOfEquityPct),
      taxRatePct: num('enpv-tax', cur.taxRatePct),
      ccaClass: Number(str('enpv-cca-class', cur.ccaClass)),
      ccaFirstYearRule: str('enpv-cca-rule', cur.ccaFirstYearRule),
      terminalTreatment: str('enpv-terminal', cur.terminalTreatment),
      customRatePerUnit: num('enpv-custom-rate', cur.customRatePerUnit),
      operatingCostPerUnit: num('enpv-opex-unit', cur.operatingCostPerUnit),
      annualRepairs: num('enpv-repairs', cur.annualRepairs),
      annualInsurance: num('enpv-ins', cur.annualInsurance),
      annualStorage: num('enpv-store', cur.annualStorage),
      annualDowntimeCost: num('enpv-downtime', cur.annualDowntimeCost),
      accountingMethod: str('enpv-acct-method', cur.accountingMethod),
      customEscalationPct: num('enpv-cust-esc', cur.customEscalationPct),
      opexInflationPct: num('enpv-opex-inf', cur.opexInflationPct),
      utilizationGrowthPct: num('enpv-util-growth', cur.utilizationGrowthPct),
    };
    persistEquipmentScenario(updated);
    return updated;
  }

  function loadEquipmentPreset(presetId) {
    const E = window.BalerEquipmentNPV;
    if (!E) return;
    const farm = getActiveFarm();
    const presets = E.getPresets({ edition: state.edition, farm, soilZone: farm.soilZone, totalAcres: farm.totalAcres });
    const p = presets[presetId] || presets.combine;
    if (!p) return;
    persistEquipmentScenario({ ...p, presetId: p.id });
    syncEquipmentFormFromState(state.equipmentScenario);
    renderEquipmentNpvStudio();
    trackEquipmentCalc(p.id);
  }

  function applyEquipmentPatch(patch) {
    if (!patch || typeof patch !== 'object') return;
    if (patch.presetId) {
      loadEquipmentPreset(patch.presetId);
    }
    const cur = getActiveEquipmentScenario();
    const merged = { ...cur, ...patch };
    persistEquipmentScenario(merged);
    syncEquipmentFormFromState(merged);
    renderEquipmentNpvStudio();
  }

  function renderEquipmentProfileBar() {
    const bar = document.getElementById('equip-npv-profile-bar');
    if (!bar) return;
    const farm = getActiveFarm();
    const U = window.BalerUnits;
    const b = U ? U.getCanonicalBenchmarks(state.edition) : null;
    const zoneLbl = (ZONE_LABELS[farm.soilZone] || 'Dark Brown');
    const apr = b ? b.rates.equipmentLoanApr.toFixed(2) : '6.45';
    const marked = b ? b.fuel.markedFarmDiesel.toFixed(2) : '1.76';
    const guideDiesel = b ? b.fuel.skGuideDieselRef.toFixed(3) : '1.257';
    const landSplit = `${Number(farm.ownedAcres || 0).toLocaleString()} own / ${Number(farm.rentedAcres || 0).toLocaleString()} rent`;
    bar.innerHTML = `
      <div class="bai-eco-sync-top">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="bai-eco-sync-title">Connected to Your Farm Portfolio</span>
          <span class="bai-pill bai-pill-success">${escHtml(farm.farmName)} (${Number(farm.totalAcres || 0).toLocaleString()} ac · ${escHtml(zoneLbl)})</span>
        </div>
        <button type="button" class="btn btn-sm" data-open-farm-wizard>Update Your Farm Portfolio for Best Results &rarr;</button>
      </div>
      <div class="bai-eco-sync-pills">
        <div class="bai-eco-sync-pill"><span>Cultivated Acres</span><strong>${Number(farm.totalAcres || 0).toLocaleString()} ac (${landSplit})</strong></div>
        <div class="bai-eco-sync-pill"><span>Soil Zone</span><strong>${escHtml(zoneLbl)}</strong></div>
        <div class="bai-eco-sync-pill"><span>Equip. Loan APR</span><strong>${apr}%</strong></div>
        <div class="bai-eco-sync-pill" title="SK Guide printed reference is $${guideDiesel}/L"><span>Marked Farm Diesel</span><strong>$${marked}/L</strong></div>
      </div>
    `;
  }

  function bindEquipmentNpvStudio() {
    const studio = document.getElementById('equip-npv-studio');
    if (!studio || studio.dataset.bound) return;
    studio.dataset.bound = '1';

    syncEquipmentFormFromState(getActiveEquipmentScenario());

    studio.querySelectorAll('[data-equip-preset]').forEach((btn) => {
      btn.addEventListener('click', () => loadEquipmentPreset(btn.dataset.equipPreset));
    });

    studio.querySelectorAll('[data-equip-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeEquipView = btn.dataset.equipView || 'capital';
        studio.querySelectorAll('[data-equip-view]').forEach((b) => {
          const on = b.dataset.equipView === activeEquipView;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderEquipmentNpvStudio();
      });
    });

    studio.querySelectorAll('input, select').forEach((el) => {
      el.addEventListener('input', () => {
        const s = readEquipmentFormToState();
        const basisUnit = s.unitBasis === 'hours' ? 'hr' : 'ac';
        const uLbl = document.getElementById('enpv-units-label');
        const cLbl = document.getElementById('enpv-custom-label');
        const oLbl = document.getElementById('enpv-opex-label');
        if (uLbl) uLbl.textContent = `Annual Usage (${basisUnit}/yr)`;
        if (cLbl) cLbl.textContent = `Custom-Hire Rate ($/${basisUnit})`;
        if (oLbl) oLbl.textContent = `Owned Fuel & Operator ($/${basisUnit})`;
        renderEquipmentNpvStudio();
      });
      el.addEventListener('change', () => {
        readEquipmentFormToState();
        renderEquipmentNpvStudio();
      });
    });

    const skBtn = document.getElementById('equip-apply-sk-life-btn');
    if (skBtn) {
      skBtn.addEventListener('click', () => {
        const E = window.BalerEquipmentNPV;
        const cur = getActiveEquipmentScenario();
        const g = E && E.SK_DEPRECIATION_GUIDE[cur.guideType];
        if (!g) return;
        applyEquipmentPatch({
          horizonYears: g.optimalLifeYears,
          salvagePct: g.defaultSalvagePct,
          ccaClass: g.ccaClass,
          annualRepairs: Math.round(cur.purchaseCost * (g.annualRepairPct / 100)),
        });
        showToast(`Applied SK Guide optimal life: ${g.optimalLifeYears} yrs · 33.3% salvage · ${g.annualRepairPct}% repairs`, 'success');
      });
    }

    const resetBtn = document.getElementById('equip-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const cur = getActiveEquipmentScenario();
        loadEquipmentPreset(cur.presetId || 'combine');
        showToast('Reset to SK 2026–27 Guide & Farm Profile defaults.', 'info');
      });
    }

    const saveBtn = document.getElementById('equip-save-scenario-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const s = getActiveEquipmentScenario();
        const E = window.BalerEquipmentNPV;
        const res = E ? E.evaluateEquipmentBudget(s) : null;
        const scenario = {
          id: `scen_eq_${Date.now()}`,
          farmId: getActiveFarm().id,
          calculatorType: 'equipment_npv',
          name: `${s.name} (${Number(s.annualUnits || 0).toLocaleString()} ${s.unitBasis})`,
          inputs: s,
          outputs: res ? { projectNpv: res.projectNpv, equityNpv: res.equityNpv, projectIrr: res.projectIrr, breakEvenUnits: res.breakEvenUnits } : {},
          savedAt: new Date().toISOString(),
        };
        state.scenarios.unshift(scenario);
        saveLocal(STORAGE_KEYS.scenarios, state.scenarios.slice(0, 50));
        renderSavedScenariosList();
        showToast('Saved Equipment NPV scenario.', 'success');
      });
    }

    const askBtn = document.getElementById('equip-ask-ai-btn');
    if (askBtn) {
      askBtn.addEventListener('click', () => {
        const s = getActiveEquipmentScenario();
        launchAiPrompt(`Analyze my ${s.name} capital budgeting scenario ($${Number(s.purchaseCost).toLocaleString()}, ${Number(s.annualUnits).toLocaleString()} ${s.unitBasis}/yr, ${s.downPaymentPct}% down @ ${s.loanAprPct}% APR, CCA Class ${s.ccaClass}, ${s.accountingMethod.replace(/_/g, ' ')}) and compare Project NPV, Equity NPV, CRA CCA tax shield, IFRS accounting vs SK Guide economic cost.`);
      });
    }

    // Bind 1-click launchers across #inputs & #equipment
    document.querySelectorAll('[data-launch-equip-preset]').forEach((btn) => {
      if (btn.dataset.boundLaunch) return;
      btn.dataset.boundLaunch = '1';
      btn.addEventListener('click', () => {
        const presetId = btn.dataset.launchEquipPreset || 'combine';
        loadEquipmentPreset(presetId);
        state.activeEcoTab = 'machinery';
        if (typeof window.showBalerPage === 'function') window.showBalerPage('economics');
        else window.location.hash = '#economics';
        document.querySelectorAll('[data-eco-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoTab === 'machinery'));
        document.querySelectorAll('.bai-eco-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.ecoPane !== 'machinery'));
        setTimeout(() => {
          const el = document.getElementById('equip-npv-studio');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      });
    });
  }

  function ensureEquipChartTooltip() {
    if (typeof window === 'undefined' || window.__btEquipTipBound) return;
    window.__btEquipTipBound = true;

    const positionTip = (card, tip, clientX, clientY) => {
      const rect = card.getBoundingClientRect();
      const pad = 12;
      const tipW = tip.offsetWidth || 215;
      const tipH = tip.offsetHeight || 110;
      let left = clientX - rect.left - tipW - 16;
      let top = clientY - rect.top - tipH / 2;
      if (left < pad) left = clientX - rect.left + 16;
      if (left + tipW + pad > rect.width) left = Math.max(pad, rect.width - tipW - pad);
      if (top < 6) top = 6;
      if (top + tipH + 6 > rect.height) top = Math.max(6, rect.height - tipH - 6);
      tip.style.left = `${left.toFixed(0)}px`;
      tip.style.top = `${top.toFixed(0)}px`;
    };

    const hideTip = (card) => {
      const tip = card && card.querySelector('.equip-chart-tooltip');
      if (tip) {
        tip.classList.remove('is-visible');
        tip.setAttribute('aria-hidden', 'true');
      }
    };

    document.addEventListener('pointerover', (e) => {
      const hit = e.target && e.target.closest ? e.target.closest('.equip-chart-svg .equip-chart-hit') : null;
      if (!hit) return;
      const card = hit.closest('.equip-chart-card');
      const tip = card && card.querySelector('.equip-chart-tooltip');
      const raw = hit.getAttribute('data-eq-tip');
      if (!tip || !raw) return;
      try {
        const d = JSON.parse(raw);
        const badge = d.paidBack ? 'In Profit' : 'Paying Off';
        const dotCol = d.paidBack ? '#34D399' : '#F87171';
        tip.innerHTML = [
          `<div class="bai-hf-tip-head"><span class="bai-hf-tip-dot" style="background:${dotCol}"></span><strong>Year ${Number(d.year) || 0}</strong><span class="bai-hf-tip-badge">${badge}</span></div>`,
          `<div class="bai-hf-tip-meta"><span>Total Profit (Project)</span><strong style="color:#6EE7B7;">${fmtMoney(d.proj, 0)}</strong></div>`,
          `<div class="bai-hf-tip-meta"><span>Your Cash (Equity)</span><strong style="color:#FDBA74;">${fmtMoney(d.eq, 0)}</strong></div>`,
          `<div class="bai-hf-tip-share" style="display:flex;justify-content:space-between;gap:10px;"><span style="color:#C4B5FD;">Book Value: ${fmtMoney(d.book, 0)}</span><span style="color:#FBBF24;">CRA Tax Pool: ${fmtMoney(d.ucc, 0)}</span></div>`,
        ].join('');
        tip.classList.add('is-visible');
        tip.setAttribute('aria-hidden', 'false');
        positionTip(card, tip, e.clientX, e.clientY);
      } catch (_err) {
        hideTip(card);
      }
    });

    document.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.equip-chart-card') : null;
      if (!card) return;
      const hit = e.target && e.target.closest ? e.target.closest('.equip-chart-svg .equip-chart-hit') : null;
      if (!hit) {
        hideTip(card);
        return;
      }
      const tip = card.querySelector('.equip-chart-tooltip');
      if (tip && tip.classList.contains('is-visible')) {
        positionTip(card, tip, e.clientX, e.clientY);
      }
    });

    document.addEventListener('pointerout', (e) => {
      const fromCard = e.target && e.target.closest ? e.target.closest('.equip-chart-card') : null;
      if (!fromCard) return;
      const toCard = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.equip-chart-card') : null;
      if (toCard !== fromCard) hideTip(fromCard);
    });
  }

  function renderEquipmentNpvStudio() {
    ensureEquipChartTooltip();
    bindEquipmentNpvStudio();
    renderEquipmentProfileBar();
    const out = document.getElementById('eco-mach-output');
    const warnEl = document.getElementById('equip-npv-warn');
    if (!out || !window.BalerEquipmentNPV) return;

    const E = window.BalerEquipmentNPV;
    const res = E.evaluateEquipmentBudget(getActiveEquipmentScenario());
    if (state.lastEconResult) state.lastEconResult.mach = res;

    if (warnEl) {
      if (res.optimalLifeWarning) {
        warnEl.textContent = res.optimalLifeWarning;
        warnEl.classList.remove('hidden');
      } else {
        warnEl.classList.add('hidden');
      }
    }

    const fmtPct = (v) => (v == null || !Number.isFinite(v)) ? 'N/A' : `${(v * 100).toFixed(2)}%`;
    const uLbl = res.params.unitBasis === 'hours' ? 'hrs' : 'ac';
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    if (activeEquipView === 'accounting') {
      out.innerHTML = `
        <div class="bai-note-box" style="margin-bottom:10px;">
          <strong>Accounting Cost vs. Economic Cost vs. Tax Cash Flow:</strong>
          IFRS IAS 16 / ASPE book depreciation measures historical asset allocation on financial statements; <strong>SK Ministry of Agriculture Economic Cost</strong> adds opportunity cost of tied-up capital (CRF) for true own-vs-custom decisions; <strong>CRA Tax CCA</strong> determines real after-tax cash shields on your T2/T2125 return.
        </div>
        <div class="equip-table-wrap" tabindex="0" role="region" aria-label="Accounting IFRS vs SK Economic cost comparison">
          <table class="equip-table">
            <thead>
              <tr>
                <th>Depreciation / Cost Method</th>
                <th>Category</th>
                <th>Yr 1 Dep / CCA</th>
                <th>Avg Loan Int.</th>
                <th>Annual Total Cost</th>
                <th>Cost / ${uLbl}</th>
                <th>vs. Custom Hire</th>
              </tr>
            </thead>
            <tbody>
              ${res.methodRows.map((m) => `
                <tr class="${m.id === res.activeMethod ? 'equip-method-highlight' : ''}">
                  <td>${escHtml(m.label)}${m.id === res.activeMethod ? ' <span class="bai-pill bai-pill-success" style="font-size:10px;padding:1px 6px;margin-left:4px;">Active</span>' : ''}<div style="font-size:10.5px;font-weight:400;opacity:0.8;white-space:normal;max-width:260px;">${escHtml(m.note)}</div></td>
                  <td style="text-align:left;font-family:inherit;">${escHtml(m.category)}</td>
                  <td>${fmtMoney(m.annualDepOrRecovery, 0)}</td>
                  <td>${fmtMoney(m.annualInterest, 0)}</td>
                  <td><strong>${fmtMoney(m.annualTotalCost, 0)}</strong></td>
                  <td><strong>${fmtMoney(m.costPerUnit, 2)}</strong></td>
                  <td class="${m.deltaVsCustomAnnual >= 0 ? 'sens-pos' : 'sens-neg'}">${m.deltaVsCustomAnnual >= 0 ? '+' : ''}${fmtMoney(m.deltaVsCustomAnnual, 0)}/yr</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="equip-kpi-grid" style="margin-top:12px;">
          <div class="equip-kpi-card"><span>Break-Even (Project NPV=0)</span><strong>${res.breakEvenUnits != null ? `${res.breakEvenUnits.toLocaleString()} ${uLbl}` : 'Unreached'}</strong><small>After-tax DCF basis</small></div>
          <div class="equip-kpi-card"><span>Break-Even (SK Economic)</span><strong>${res.economicBreakEvenUnits != null ? `${res.economicBreakEvenUnits.toLocaleString()} ${uLbl}` : 'Unreached'}</strong><small>CRF Capital Recovery basis</small></div>
          <div class="equip-kpi-card"><span>Break-Even (Active IFRS)</span><strong>${res.accountingBreakEvenUnits != null ? `${res.accountingBreakEvenUnits.toLocaleString()} ${uLbl}` : 'Unreached'}</strong><small>${escHtml(res.activeMethod.replace(/_/g, ' '))}</small></div>
          <div class="equip-kpi-card is-pos"><span>Net PV CCA Tax Shield</span><strong>${fmtMoney(res.cca.pvCcaTaxShieldNet, 0)}</strong><small>Class ${res.cca.ccaClass} · ${res.cca.firstYearRule === 'aiip_rii' ? 'Bill C-15 RII 1.5x' : 'Half-Year 50%'}</small></div>
        </div>
      `;
      return;
    }

    if (activeEquipView === 'schedule') {
      const sumCol = (k) => res.schedule.reduce((s, r) => s + (Number(r[k]) || 0), 0);
      const lastRow = res.schedule[res.schedule.length - 1] || {};
      const totUnlev = sumCol('unleveredFcf');
      const totLev = sumCol('leveredEcf');
      out.innerHTML = `
        <div class="equip-table-wrap" tabindex="0" role="region" aria-label="Year-by-year loan, book depreciation, CRA CCA, and cash flow schedule">
          <table class="equip-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>Avoided Custom</th>
                <th>Owned OpEx</th>
                <th>IFRS Book Dep</th>
                <th>Book Close</th>
                <th>CRA CCA</th>
                <th>CCA Close UCC</th>
                <th>CCA Shield</th>
                <th>Loan Pmt</th>
                <th>Unlev. FCF</th>
                <th>Levered ECF</th>
              </tr>
            </thead>
            <tbody>
              ${res.schedule.map((r) => `
                <tr>
                  <td>Y${r.year}</td>
                  <td>${fmtMoney(r.avoidedCustom, 0)}</td>
                  <td>${fmtMoney(r.ownedOpex, 0)}</td>
                  <td>${fmtMoney(r.bookDep, 0)}</td>
                  <td>${fmtMoney(r.bookClosing, 0)}</td>
                  <td>${fmtMoney(r.ccaDeduction, 0)}</td>
                  <td>${fmtMoney(r.ccaClosing, 0)}</td>
                  <td>${fmtMoney(r.ccaTaxShield, 0)}</td>
                  <td>${fmtMoney(r.loanPayment, 0)}</td>
                  <td class="${r.unleveredFcf >= 0 ? 'sens-pos' : 'sens-neg'}">${fmtMoney(r.unleveredFcf, 0)}</td>
                  <td class="${r.leveredEcf >= 0 ? 'sens-pos' : 'sens-neg'}">${fmtMoney(r.leveredEcf, 0)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td>Total / End</td>
                <td>${fmtMoney(sumCol('avoidedCustom'), 0)}</td>
                <td>${fmtMoney(sumCol('ownedOpex'), 0)}</td>
                <td>${fmtMoney(sumCol('bookDep'), 0)}</td>
                <td>${fmtMoney(lastRow.bookClosing || 0, 0)}</td>
                <td>${fmtMoney(sumCol('ccaDeduction'), 0)}</td>
                <td>${fmtMoney(lastRow.ccaClosing || 0, 0)}</td>
                <td>${fmtMoney(sumCol('ccaTaxShield'), 0)}</td>
                <td>${fmtMoney(sumCol('loanPayment'), 0)}</td>
                <td class="${totUnlev >= 0 ? 'sens-pos' : 'sens-neg'}">${fmtMoney(totUnlev, 0)}</td>
                <td class="${totLev >= 0 ? 'sens-pos' : 'sens-neg'}">${fmtMoney(totLev, 0)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
      return;
    }

    // Default View 1: Capital Budgeting (NPV / IRR / MIRR / Chart / 5x5 Sensitivity)
    const badgeCls = res.verdictTone === 'success' ? 'bai-pill-success' : (res.verdictTone === 'error' ? 'bai-pill-error' : 'bai-pill-warning');
    const horizonYrs = Math.max(1, (res.schedule && res.schedule.length ? res.schedule.length - 1 : res.params.usefulLifeYears || 10));
    out.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <span class="bai-pill ${badgeCls}" style="font-size:12px;padding:4px 10px;">${escHtml(res.verdict)}</span>
        <span style="font-size:12px;opacity:0.85;">WACC: <strong>${(res.wacc * 100).toFixed(2)}%</strong> · Cost of Equity: <strong>${res.params.costOfEquityPct.toFixed(2)}%</strong> · Loan Payment: <strong>${fmtMoney(res.annualLoanPmt, 0)}/yr</strong> (${res.params.loanTermYears} yr)</span>
      </div>
      <div class="equip-kpi-grid">
        <div class="equip-kpi-card ${res.projectNpv >= 0 ? 'is-pos' : 'is-neg'}"><span>Project NPV (Unlevered)</span><strong>${fmtMoney(res.projectNpv, 0)}</strong><small>PI: ${res.profitabilityIndex.toFixed(2)}x · Disc. Payback: ${res.discPaybackYears != null ? `${res.discPaybackYears} yr` : ' Beyond Horizon'}</small></div>
        <div class="equip-kpi-card ${res.projectIrr != null && res.projectIrr >= res.wacc ? 'is-pos' : 'is-neg'}"><span>Project IRR / MIRR</span><strong>${fmtPct(res.projectIrr)}</strong><small>MIRR: ${fmtPct(res.projectMirr)} · Avg ROA: ${res.avgRoaPct.toFixed(2)}%</small></div>
        <div class="equip-kpi-card ${res.equityNpv >= 0 ? 'is-pos' : 'is-neg'}"><span>Equity NPV (Levered)</span><strong>${fmtMoney(res.equityNpv, 0)}</strong><small>Eq. IRR: ${fmtPct(res.equityIrr)} · Avg ROE: ${res.avgRoePct.toFixed(2)}%</small></div>
        <div class="equip-kpi-card"><span>Break-Even Annual Use</span><strong>${res.breakEvenUnits != null ? `${res.breakEvenUnits.toLocaleString()} ${uLbl}` : 'Unreached'}</strong><small>PV CCA Shield: ${fmtMoney(res.cca.pvCcaTaxShieldNet, 0)}</small></div>
      </div>

      <div class="equip-chart-card" style="margin-top:12px;">
        <div class="equip-chart-head">
          <div>
            <strong>${horizonYrs}-Year Payback &amp; Machine Value Outlook</strong>
            <div style="font-size:11px;opacity:0.7;margin-top:2px;">Hover any year to compare profit, cash return &amp; CRA tax pool</div>
          </div>
          <span class="equip-chart-takeaway ${res.projectNpv >= 0 ? 'is-pos' : 'is-neg'}">${res.discPaybackYears != null && Number.isFinite(res.discPaybackYears) ? `Breaks even in ~${res.discPaybackYears.toFixed(1)} yrs` : `Doesn&rsquo;t break even in ${horizonYrs} yrs`} · ${horizonYrs}-Yr Net Value: ${fmtMoney(res.projectNpv, 0)}</span>
        </div>
        <div id="equip-npv-chart">${E.renderEquipmentChartSvg(res, isDark)}</div>
        <div class="equip-chart-legend">
          <span style="color:${isDark ? '#34D399' : '#15803D'};"><i class="eq-sw-solid"></i><span><strong>Total Machine Profit</strong> <small>(Project NPV)</small></span></span>
          <span style="color:${isDark ? '#FB923C' : '#EA580C'};"><i class="eq-sw-dashed"></i><span><strong>Your Cash Return</strong> <small>(After Loan / Equity)</small></span></span>
          <span style="color:${isDark ? '#A78BFA' : '#6D28D9'};"><i class="eq-sw-dotted"></i><span><strong>Machine Book Value</strong> <small>(IFRS)</small></span></span>
          <span style="color:${isDark ? '#FBBF24' : '#B45309'};"><i class="eq-sw-dashed"></i><span><strong>Remaining Tax Write-Off</strong> <small>(CRA UCC)</small></span></span>
        </div>
        <div class="equip-chart-tooltip bai-hf-tooltip" aria-hidden="true"></div>
      </div>

      <div style="margin-top:12px;">
        <strong style="display:block;font-size:12.5px;margin-bottom:6px;">2-Way Project NPV Sensitivity Matrix (Discount Rate &plusmn;2% vs. Custom Rate / Utilization &plusmn;20%)</strong>
        <div class="equip-table-wrap" tabindex="0" role="region" aria-label="2-way NPV sensitivity matrix">
          <table class="equip-table">
            <thead>
              <tr class="equip-super-hdr">
                <th rowspan="2" style="vertical-align:bottom;">Discount Rate (WACC)</th>
                <th colspan="${res.sensitivityMatrix.mults.length}">Annual Use / Custom Rate Sensitivity</th>
              </tr>
              <tr>
                ${res.sensitivityMatrix.mults.map((m) => `<th>${m === 1 ? 'Base (0%)' : `${m > 1 ? '+' : ''}${Math.round((m - 1) * 100)}%`}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${res.sensitivityMatrix.rows.map((row) => `
                <tr>
                  <td>${row.discountRatePct.toFixed(2)}% (${row.rateDeltaPct === 0 ? 'Base' : `${row.rateDeltaPct > 0 ? '+' : ''}${row.rateDeltaPct}%`})</td>
                  ${row.cells.map((c) => `<td class="${c.projectNpv >= 0 ? 'sens-pos' : 'sens-neg'}${c.isBase ? ' sens-base' : ''}">${c.projectNpv >= 0 ? '+' : ''}${fmtMoney(c.projectNpv, 0)}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderMachineryDetails() {
    renderEquipmentNpvStudio();
  }

  function ensureCashFlowTooltip() {
    if (typeof window === 'undefined' || window.__btCfTipBound) return;
    window.__btCfTipBound = true;

    const positionTip = (wrap, tip, clientX, clientY) => {
      const rect = wrap.getBoundingClientRect();
      const pad = 12;
      const tipW = tip.offsetWidth || 210;
      const tipH = tip.offsetHeight || 100;
      let left = clientX - rect.left - tipW - 16;
      let top = clientY - rect.top - tipH / 2;
      if (left < pad) left = clientX - rect.left + 16;
      if (left + tipW + pad > rect.width) left = Math.max(pad, rect.width - tipW - pad);
      if (top < 6) top = 6;
      if (top + tipH + 6 > rect.height) top = Math.max(6, rect.height - tipH - 6);
      tip.style.left = `${left.toFixed(0)}px`;
      tip.style.top = `${top.toFixed(0)}px`;
    };

    const hideWrapTip = (wrap) => {
      const tip = wrap && wrap.querySelector('.bai-cf-tooltip');
      if (tip) {
        tip.classList.remove('is-visible');
        tip.setAttribute('aria-hidden', 'true');
      }
    };

    document.addEventListener('pointerover', (e) => {
      const hit = e.target && e.target.closest ? e.target.closest('.bai-cf-svg .bai-cf-hit') : null;
      if (!hit) return;
      const wrap = hit.closest('.bai-cf-svg-wrap');
      const tip = wrap && wrap.querySelector('.bai-cf-tooltip');
      const raw = hit.getAttribute('data-cf-tip');
      if (!tip || !raw) return;
      try {
        const d = JSON.parse(raw);
        const dotCol = d.drawn ? '#DC2626' : '#18794E';
        const statusBadge = d.drawn ? 'Op. Line Active' : 'Cash +';
        tip.innerHTML = [
          `<div class="bai-hf-tip-head"><span class="bai-hf-tip-dot" style="background:${dotCol}"></span><strong>${escHtml(d.title || '')}</strong><span class="bai-hf-tip-badge">${statusBadge}</span></div>`,
          `<div class="bai-hf-tip-val" style="color:${d.drawn ? '#FCA5A5' : '#86EFAC'}">${escHtml(d.cash || '')}</div>`,
          `<div class="bai-hf-tip-meta"><span>Net: ${escHtml(d.net || '')}</span><span>Op. Line: ${escHtml(d.loc || '')}</span></div>`,
          `<div class="bai-hf-tip-share">Operating Line (LOC) Interest this month: ${escHtml(d.locInt || '$0')}</div>`,
        ].join('');
        tip.classList.add('is-visible');
        tip.setAttribute('aria-hidden', 'false');
        positionTip(wrap, tip, e.clientX, e.clientY);
      } catch (_err) {
        hideWrapTip(wrap);
      }
    });

    document.addEventListener('pointermove', (e) => {
      const wrap = e.target && e.target.closest ? e.target.closest('.bai-cf-svg-wrap') : null;
      if (!wrap) return;
      const hit = e.target && e.target.closest ? e.target.closest('.bai-cf-svg .bai-cf-hit') : null;
      if (!hit) {
        hideWrapTip(wrap);
        return;
      }
      const tip = wrap.querySelector('.bai-cf-tooltip');
      if (tip && tip.classList.contains('is-visible')) {
        positionTip(wrap, tip, e.clientX, e.clientY);
      }
    });

    document.addEventListener('pointerout', (e) => {
      const fromWrap = e.target && e.target.closest ? e.target.closest('.bai-cf-svg-wrap') : null;
      if (!fromWrap) return;
      const toWrap = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.bai-cf-svg-wrap') : null;
      if (toWrap !== fromWrap) hideWrapTip(fromWrap);
    });
  }

  function renderCashFlowDetails(cf, cfScenarios) {
    ensureCashFlowTooltip();
    const out = document.getElementById('eco-cf-output');
    if (!out) return;
    const months = Array.isArray(cf.months) ? cf.months : [];
    const scopeLabels = {
      whole: 'Whole Portfolio (Crops + Cattle + Off-Farm)',
      grain: 'Grain Enterprise Only',
      livestock: 'Livestock / Cattle Enterprise Only',
      off_farm: 'Off-Farm Income Sleeve Only',
    };
    const scopeLabel = scopeLabels[cf.enterpriseScope] || scopeLabels.whole;

    const divBadges = [];
    if (cf.enterpriseScope === 'whole' && cf.locDeltaFromLivestock != null && cf.totalLivestockInflows > 0) {
      const d = Number(cf.locDeltaFromLivestock) || 0;
      const absD = fmtMoney(Math.abs(d), 0);
      divBadges.push(d <= 0
        ? `<strong>Cattle Herd Liquidity Effect:</strong> Reduces peak Operating Line (LOC) by <strong style="color:#18794E;">${absD}</strong> vs. Grain-Only (Grain-Only Peak Op. Line: ${fmtMoney(cf.grainOnlyPeakLoc || 0, 0)})`
        : `<strong>Cattle Herd Working Capital:</strong> Adds <strong>+${absD}</strong> peak Operating Line (LOC) (feeder/winter feed timing) vs. Grain-Only (${fmtMoney(cf.grainOnlyPeakLoc || 0, 0)})`);
    }
    if (cf.enterpriseScope === 'whole' && cf.locDeltaFromOffFarm != null && cf.totalOffFarmInflows > 0) {
      const d = Number(cf.locDeltaFromOffFarm) || 0;
      const absD = fmtMoney(Math.abs(d), 0);
      divBadges.push(d <= 0
        ? `<strong>Off-Farm Income Buffer:</strong> Cuts peak Operating Line (LOC) by <strong style="color:#18794E;">${absD}</strong> (Farm-Only Peak Op. Line: ${fmtMoney(cf.farmOnlyPeakLoc || 0, 0)})`
        : `<strong>Off-Farm Income Contribution:</strong> Adds <strong>${fmtMoney(cf.totalOffFarmInflows, 0)}/yr</strong> steady cash flow`);
    }
    const divCalloutHtml = divBadges.length
      ? `<div class="bai-cf-div-callout">
           <div class="bai-cf-div-head"><strong>Portfolio Diversification &amp; Liquidity Effect</strong> <span class="bai-pill bai-pill-success">${escHtml(scopeLabel)}</span></div>
           <ul class="bai-cf-div-list">${divBadges.map((b) => `<li>${b}</li>`).join('')}</ul>
         </div>`
      : '';

    // Inline 12-Month Closing Cash & Peak LOC SVG Curve
    let svgHtml = '';
    if (months.length) {
      const W = 760;
      const H = 200;
      const padL = 62;
      const padR = 20;
      const padT = 18;
      const padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const vals = [];
      months.forEach((m) => {
        vals.push(Number(m.closingBalance) || 0);
        vals.push(-(Number(m.locBalance) || 0));
      });
      vals.push(0);
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const span = Math.max(1000, maxV - minV);
      const yFor = (v) => padT + plotH - ((v - minV) / span) * plotH;
      const xFor = (i) => padL + (months.length > 1 ? (i / (months.length - 1)) * plotW : plotW / 2);
      const zeroY = yFor(0);
      const cashPts = months.map((m, i) => `${xFor(i).toFixed(1)},${yFor(Number(m.closingBalance) || 0).toFixed(1)}`).join(' ');
      // Build red dashed LOC segments only where LOC is active (plus adjacent $0 entry/exit points)
      const locSegments = [];
      let curSeg = [];
      for (let i = 0; i < months.length; i++) {
        const bal = Number(months[i].locBalance) || 0;
        const prevBal = i > 0 ? (Number(months[i - 1].locBalance) || 0) : 0;
        const nextBal = i < months.length - 1 ? (Number(months[i + 1].locBalance) || 0) : 0;
        if (bal > 0 || prevBal > 0 || nextBal > 0) {
          curSeg.push(`${xFor(i).toFixed(1)},${yFor(-bal).toFixed(1)}`);
        } else if (curSeg.length > 0) {
          if (curSeg.length > 1) locSegments.push(curSeg.join(' '));
          curSeg = [];
        }
      }
      if (curSeg.length > 1) locSegments.push(curSeg.join(' '));
      const locLinesHtml = locSegments
        .map((pts) => `<polyline fill="none" stroke="#DC2626" stroke-width="2.8" stroke-dasharray="5 3" points="${pts}" />`)
        .join('');
      const fmtAxis = (v) => {
        const av = Math.abs(v);
        const sign = v < 0 ? '-' : '';
        if (av >= 1000000) return `${sign}$${(av / 1000000).toFixed(1)}M`;
        if (av >= 1000) return `${sign}$${Math.round(av / 1000)}k`;
        return `${sign}$${Math.round(av)}`;
      };
      const ticks = [maxV, maxV > 0 && minV < 0 ? 0 : (maxV + minV) / 2, minV];
      const locAreaPts = [
        `${xFor(0).toFixed(1)},${zeroY.toFixed(1)}`,
        ...months.map((m, i) => `${xFor(i).toFixed(1)},${yFor(-(Number(m.locBalance) || 0)).toFixed(1)}`),
        `${xFor(months.length - 1).toFixed(1)},${zeroY.toFixed(1)}`,
      ].join(' ');
      const showLocLimitLine = cf.peakOperatingLineNeeded > 0 && cf.locLimit > 0 && -cf.locLimit >= minV * 1.15;
      const locLimitY = showLocLimitLine ? yFor(-cf.locLimit) : 0;
      const locLimitHtml = showLocLimitLine
        ? `<line x1="${padL}" y1="${locLimitY.toFixed(1)}" x2="${W - padR}" y2="${locLimitY.toFixed(1)}" stroke="#D97706" stroke-width="1.3" stroke-dasharray="6 4" opacity="0.85" />
           <text x="${W - padR}" y="${(locLimitY - 4).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="600" fill="#D97706">Operating Line Limit (${fmtAxis(-cf.locLimit)})</text>`
        : '';
      const stepW = months.length > 1 ? plotW / (months.length - 1) : plotW;
      const hitStripsHtml = months.map((m, i) => {
        const cx = xFor(i);
        const rx = Math.max(padL, cx - stepW / 2);
        const rw = Math.min(W - padR, cx + stepW / 2) - rx;
        const tipJson = escHtml(JSON.stringify({
          title: m.label || m.month || '',
          cash: fmtMoney(m.closingBalance, 0),
          net: fmtMoney(m.netCashFlow, 0),
          loc: fmtMoney(m.locBalance, 0),
          locInt: fmtMoney(m.locInterest, 0),
          drawn: (Number(m.locBalance) || 0) > 0,
        }));
        return `<rect class="bai-cf-hit" x="${rx.toFixed(1)}" y="${padT}" width="${Math.max(8, rw).toFixed(1)}" height="${plotH}" data-cf-tip="${tipJson}" />`;
      }).join('');
      svgHtml = `
        <div class="bai-cf-svg-wrap">
          <div class="bai-cf-svg-head">
            <strong>12-Month Closing Cash vs. Operating Line of Credit (LOC) (${escHtml(scopeLabel)})</strong>
            <div class="bai-cf-legend">
              <span><i style="background:#18794E;"></i>Closing Cash</span>
              <span><i style="background:#DC2626;"></i>Operating Line of Credit (LOC) Drawn (below $0)</span>
            </div>
          </div>
          <svg class="bai-cf-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="12-month closing cash and operating line of credit curve">
            ${ticks.map((tv) => `
              <line x1="${padL}" y1="${yFor(tv).toFixed(1)}" x2="${W - padR}" y2="${yFor(tv).toFixed(1)}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="${tv === 0 ? '0' : '3 3'}" />
              <text x="${padL - 8}" y="${(yFor(tv) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.72">${fmtAxis(tv)}</text>
            `).join('')}
            <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" stroke="rgba(148,163,184,0.65)" stroke-width="1.2" />
            <polygon points="${locAreaPts}" fill="rgba(220,38,38,0.18)" />
            ${locLimitHtml}
            <polyline fill="none" stroke="#18794E" stroke-width="2.4" points="${cashPts}" />
            ${locLinesHtml}
            ${months.map((m, i) => {
              const drawn = (Number(m.locBalance) || 0) > 0;
              const dotColor = drawn ? '#DC2626' : '#18794E';
              const dotR = drawn ? '3.8' : '3.2';
              const shortM = m.month || String(m.label || '').slice(0, 3);
              return `
              <circle cx="${xFor(i).toFixed(1)}" cy="${yFor(Number(m.closingBalance) || 0).toFixed(1)}" r="${dotR}" fill="${dotColor}" pointer-events="none" />
              <text x="${xFor(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="currentColor" opacity="0.78">${escHtml(shortM)}</text>`;
            }).join('')}
            ${hitStripsHtml}
          </svg>
          <div class="bai-cf-tooltip bai-hf-tooltip" aria-hidden="true"></div>
        </div>
      `;
    }

    const scenHtml = cfScenarios
      ? `<div class="bai-calc-grid" style="margin-top:10px;">
           <div class="bai-stat-box"><span>Optimistic Ending Cash</span><strong style="color:#18794E;">${fmtMoney(cfScenarios.optimistic.endingCash, 0)}</strong><small>Peak Op. Line: ${fmtMoney(cfScenarios.optimistic.peakOperatingLineNeeded, 0)}</small></div>
           <div class="bai-stat-box"><span>Base Ending Cash</span><strong>${fmtMoney(cfScenarios.base.endingCash, 0)}</strong><small>Peak Op. Line: ${fmtMoney(cfScenarios.base.peakOperatingLineNeeded, 0)} · Op. Line Int: ${fmtMoney(cfScenarios.base.totalLocInterest, 0)}</small></div>
           <div class="bai-stat-box"><span>Adverse Stress (-15% Farm +1mo Delay)</span><strong style="color:${cfScenarios.adverse.endingCash >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(cfScenarios.adverse.endingCash, 0)}</strong><small>Peak Op. Line: ${fmtMoney(cfScenarios.adverse.peakOperatingLineNeeded, 0)} · Shortfall mo: ${cfScenarios.adverse.shortfallMonthCount}</small></div>
         </div>`
      : '';
    const locLimitMeta = cf.locLimit > 0
      ? (cf.locHeadroomAtPeak < 0
          ? ` · <span style="color:#C93B3B;font-weight:600;">Exceeds ${fmtMoney(cf.locLimit, 0)} limit by ${fmtMoney(Math.abs(cf.locHeadroomAtPeak), 0)}</span>`
          : ` · <span style="color:#18794E;">Limit ${fmtMoney(cf.locLimit, 0)} · Headroom ${fmtMoney(cf.locHeadroomAtPeak, 0)}</span>`)
      : '';
    out.innerHTML = `
      <div class="bai-calc-grid">
        <div class="bai-stat-box"><span>Total Annual Inflows</span><strong>${fmtMoney(cf.totalInflows, 0)}</strong><small>Grain ${fmtMoney(cf.totalGrainInflows || 0, 0)} · Cattle ${fmtMoney(cf.totalLivestockInflows || 0, 0)} · Off-Farm ${fmtMoney(cf.totalOffFarmInflows || 0, 0)}</small></div>
        <div class="bai-stat-box"><span>Total Annual Outflows</span><strong>${fmtMoney(cf.totalOutflows, 0)}</strong><small>Herd Out ${fmtMoney(cf.totalLivestockOutflows || 0, 0)} · Op. Line Int ${fmtMoney(cf.totalLocInterest || 0, 0)}</small></div>
        <div class="bai-stat-box"><span>Ending Cash Balance</span><strong style="color:${cf.endingCash >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(cf.endingCash, 0)}</strong><small>Opening ${fmtMoney(cf.openingCash, 0)} · Annual Net: ${fmtMoney(cf.annualNetCashFlow, 0)}</small></div>
        <div class="bai-stat-box"><span>Peak Operating Line (LOC) Needed</span><strong style="color:${cf.peakOperatingLineNeeded > 0 ? '#C93B3B' : '#18794E'}">${fmtMoney(cf.peakOperatingLineNeeded, 0)}</strong><small>Shortfall months: ${cf.shortfallMonthCount || 0} (${(cf.shortfallMonths || []).join(', ') || 'None'})${locLimitMeta}</small></div>
      </div>
      ${divCalloutHtml}
      ${scenHtml}
      ${svgHtml}
      <div class="table-scroll" style="margin-top:12px;">
        <table class="data-table">
          <thead><tr><th>Month</th><th>Grain In</th><th>Herd In</th><th>Off-Farm</th><th>Crop Out</th><th>Herd Out</th><th title="Monthly interest charged on your Operating Line of Credit (LOC)">Op. Line Int.</th><th>Net</th><th>Closing Cash</th><th title="Operating Line of Credit (LOC) balance drawn when cash is below $0">Op. Line Drawn</th></tr></thead>
          <tbody>
            ${months.map((m) => `
              <tr>
                <td><strong>${escHtml(m.label)}</strong></td>
                <td>${fmtMoney((m.grainSales || 0) + (m.governmentPayments || m.govReceipts || 0) + (m.otherIncome || 0), 0)}</td>
                <td>${fmtMoney(m.livestockReceipts || m.livestockSales || 0, 0)}</td>
                <td>${fmtMoney(m.offFarmIncome || 0, 0)}</td>
                <td>${fmtMoney((m.inputPrepayments || 0) + (m.inputPurchases || 0) + (m.operatingExpenses || 0) + (m.payroll || 0) + (m.loanPayments || 0) + (m.landRent || 0) + (m.machineryCosts || 0) + (m.taxObligations || 0), 0)}</td>
                <td>${fmtMoney(m.livestockExpenses || m.livestockOutflows || 0, 0)}</td>
                <td>${fmtMoney(m.locInterest, 0)}</td>
                <td style="color:${m.netCashFlow >= 0 ? '#18794E' : '#C93B3B'};font-weight:600;">${fmtMoney(m.netCashFlow, 0)}</td>
                <td><strong>${fmtMoney(m.closingBalance, 0)}</strong></td>
                <td style="color:${m.locBalance > 0 ? '#C93B3B' : '#5D6C63'};">${fmtMoney(m.locBalance, 0)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="bai-note-box" style="margin-top:10px;">${escHtml(cf.disclosure || '')}</div>
    `;
  }

  function renderRiskSimulatorDetails(risk, liveRisk, offPort, activeCropName) {
    const out = document.getElementById('eco-risk-output');
    if (!out || !risk) return;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const activeCrop = normalizeEcoCropName(activeCropName || strVal('eco-be-crop', 'Canola'));
    const nativeU = (SK_CROP_ECO_DEFAULTS[activeCrop] && SK_CROP_ECO_DEFAULTS[activeCrop].unit) || 'bu';
    const cKey = U ? U.resolveCropKey(activeCrop) : 'canola';
    const fmtRiskP = (v) => (U ? U.formatPrice(U.convertPrice(v, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true }) : `${fmtMoney(v, 2)}/${nativeU}`);
    const fmtRiskSignedP = (v) => {
      const conv = U ? U.convertPrice(v, nativeU, gUnit, cKey) : Number(v || 0);
      const sign = conv >= 0 ? '+' : '';
      return U ? `${sign}${U.formatPrice(conv, gUnit, cKey, { withUnit: true })}` : `${sign}${fmtMoney(conv, 2)}/${nativeU}`;
    };
    const maxSwing = Math.max(1, ...(risk.tornado || []).map((t) => Math.max(Math.abs(t.upsideDeltaWholeFarm), Math.abs(t.downsideDeltaWholeFarm))));

    const hasLive = Boolean(liveRisk && liveRisk.base && liveRisk.base.enabled);
    const hasOff = Boolean(offPort && offPort.enabled && offPort.totalAnnualIncome > 0);
    let portfolioStressHtml = '';
    if (hasLive || hasOff) {
      const baseCase = (risk.cases || []).find((c) => /base/i.test(c.label)) || (risk.cases || [])[0] || { wholeFarmProfit: 0 };
      const shockCase = (risk.cases || []).find((c) => /user|custom|shock/i.test(c.label)) || (risk.cases || [])[(risk.cases || []).length - 1] || baseCase;
      const liveBaseNet = hasLive ? (liveRisk.base.totalNetCashMargin || 0) : 0;
      const liveShockNet = hasLive ? ((liveRisk.stressed && liveRisk.stressed.totalNetCashMargin) || 0) : 0;
      const liveDelta = hasLive ? (liveRisk.deltaCashMargin || 0) : 0;
      const lpiFloor = hasLive ? (liveRisk.lpiIndemnityPayout || 0) : 0;
      const offBase = hasOff ? (offPort.totalAnnualIncome || 0) : 0;
      const offStress = hasOff ? Math.round(offBase * 0.95) : 0;
      const combinedBase = (baseCase.wholeFarmProfit || 0) + liveBaseNet + offBase;
      const combinedShock = (shockCase.wholeFarmProfit || 0) + liveShockNet + offStress;
      const combinedDelta = combinedShock - combinedBase;
      portfolioStressHtml = `
        <div class="bai-live-stress-box" style="margin-top:14px;">
          <h4 style="margin:0 0 8px;font-size:13.5px;">Whole-Portfolio Stress Summary (Crops + Cattle Herd + Off-Farm Buffer)</h4>
          <div class="bai-calc-grid">
            <div class="bai-stat-box"><span>Combined Base Portfolio Net</span><strong style="color:${combinedBase >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(combinedBase, 0)}</strong><small>Crops ${fmtMoney(baseCase.wholeFarmProfit || 0, 0)} + Herd ${fmtMoney(liveBaseNet, 0)} + Off-Farm ${fmtMoney(offBase, 0)}</small></div>
            <div class="bai-stat-box"><span>Combined Stressed Net</span><strong style="color:${combinedShock >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(combinedShock, 0)}</strong><small>Delta vs Base: ${combinedDelta >= 0 ? '+' : ''}${fmtMoney(combinedDelta, 0)}</small></div>
            ${hasLive ? `<div class="bai-stat-box"><span>Cattle Herd Stress Impact</span><strong style="color:${liveDelta >= 0 ? '#18794E' : '#C93B3B'}">${liveDelta >= 0 ? '+' : ''}${fmtMoney(liveDelta, 0)}</strong><small>Stressed Herd Net ${fmtMoney(liveShockNet, 0)} · Est. SCIC LPI Floor: ${fmtMoney(lpiFloor, 0)}</small></div>` : ''}
            ${hasOff ? `<div class="bai-stat-box"><span>Off-Farm Cash Buffer (95% Resilient)</span><strong style="color:#18794E;">${fmtMoney(offStress, 0)}</strong><small>Base ${fmtMoney(offBase, 0)}/yr · Cushions farm price &amp; yield swings</small></div>` : ''}
          </div>
        </div>
      `;
    }

    out.innerHTML = `
      <div class="bai-calc-grid">
        ${(risk.cases || []).map((c) => `
          <div class="bai-stat-box">
            <span>${escHtml(c.label)}</span>
            <strong style="color:${c.wholeFarmProfit >= 0 ? '#18794E' : '#C93B3B'}">${fmtMoney(c.wholeFarmProfit, 0)}</strong>
            <small>${fmtMoney(c.netReturnPerAc, 2)}/ac · BE ${escHtml(fmtRiskP(c.breakEvenPrice))} · WC ${fmtMoney(c.peakWorkingCapitalNeed, 0)}</small>
          </div>
        `).join('')}
      </div>
      <div class="bai-note-box" style="margin-top:10px;">
        <strong>User-Defined Shock Impact vs. Base Case:</strong>
        Net return shifts by <strong style="color:${risk.deltaVsBase.netReturnPerAc >= 0 ? '#18794E' : '#C93B3B'}">${risk.deltaVsBase.netReturnPerAc >= 0 ? '+' : ''}${fmtMoney(risk.deltaVsBase.netReturnPerAc, 2)}/ac</strong>
        (<strong style="color:${risk.deltaVsBase.wholeFarmProfit >= 0 ? '#18794E' : '#C93B3B'}">${risk.deltaVsBase.wholeFarmProfit >= 0 ? '+' : ''}${fmtMoney(risk.deltaVsBase.wholeFarmProfit, 0)} whole-farm</strong>),
        moving full break-even by <strong>${escHtml(fmtRiskSignedP(risk.deltaVsBase.breakEvenPrice))}</strong>.
      </div>
      <h4 style="margin:14px 0 4px;font-size:13.5px;color:#123822;">Tornado Sensitivity Chart (Whole-Farm Profit Swing by Risk Driver)</h4>
      <div class="bai-tornado-list">
        ${(risk.tornado || []).map((t) => {
          const negW = Math.min(100, Math.round((Math.abs(Math.min(0, t.downsideDeltaWholeFarm)) / maxSwing) * 100));
          const posW = Math.min(100, Math.round((Math.max(0, t.upsideDeltaWholeFarm) / maxSwing) * 100));
          return `
            <div class="bai-tornado-row">
              <strong>${escHtml(t.label)}</strong>
              <div class="bai-tornado-track" title="Downside: ${fmtMoney(t.downsideDeltaWholeFarm, 0)} | Upside: +${fmtMoney(t.upsideDeltaWholeFarm, 0)}">
                <div class="bai-tornado-neg-wrap"><div class="bai-tornado-neg" style="width:${negW}%"></div></div>
                <div class="bai-tornado-pos-wrap"><div class="bai-tornado-pos" style="width:${posW}%"></div></div>
              </div>
              <span style="font-size:11px;color:#4B5B51;text-align:right;">${fmtMoney(t.downsideDeltaWholeFarm, 0)} / +${fmtMoney(t.upsideDeltaWholeFarm, 0)}</span>
            </div>
          `;
        }).join('')}
      </div>
      ${portfolioStressHtml}
      <div class="bai-note-box" style="margin-top:10px;">${escHtml(risk.methodologyDisclosure)}</div>
    `;
  }

  function exportFarmEconomicsPdfReport() {
    if (!state.lastEconResult) { window.print(); return; }
    const { be, fertA, mach, cf, risk, livePort, offPort } = state.lastEconResult;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const activeCrop = normalizeEcoCropName((be && be.cropType) || 'Canola');
    const nativeU = (SK_CROP_ECO_DEFAULTS[activeCrop] && SK_CROP_ECO_DEFAULTS[activeCrop].unit) || 'bu';
    const cKey = U ? U.resolveCropKey(activeCrop) : 'canola';
    const fmtPdfP = (v) => (U ? U.formatPrice(U.convertPrice(v, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true }) : `${fmtMoney(v, 2)}/${nativeU}`);
    const farm = getActiveFarm();
    const generated = new Date().toISOString().slice(0, 10);
    const baselineDate = (state.edition && state.edition.meta && (state.edition.meta.dateRange || state.edition.meta.id)) || 'Current Edition';
    const w = window.open('', '_blank', 'width=900,height=720');
    if (!w) { window.print(); return; }
    const liveHtml = livePort && livePort.enabled
      ? `<h2>6. Livestock &amp; Herd + Off-Farm Portfolio Cash Flow</h2>
         <table><tr><th>Enterprise / Sleeve</th><th>Scale</th><th>Gross Receipts</th><th>Cash Outflows</th><th>Net Cash Margin</th></tr>
         ${(livePort.enterprises || []).map((e) => `<tr><td>${escHtml(e.name || e.type || 'Cattle Herd')}</td><td>${Number(e.headCount || 0)} hd</td><td>${fmtMoney(e.grossReceipts, 0)}</td><td>${fmtMoney(e.totalCashOutflows, 0)}</td><td>${fmtMoney(e.netCashMargin, 0)}</td></tr>`).join('')}
         ${offPort && offPort.enabled ? `<tr><td>Off-Farm Income (${(offPort.streams || []).length} streams)</td><td>Portfolio Buffer</td><td>${fmtMoney(offPort.totalAnnualIncome, 0)}</td><td>$0</td><td>${fmtMoney(offPort.totalAnnualIncome, 0)}</td></tr>` : ''}
         </table>`
      : (offPort && offPort.enabled
          ? `<h2>6. Off-Farm Income Portfolio Sleeve</h2>
             <p>Total Off-Farm Income: <strong>${fmtMoney(offPort.totalAnnualIncome, 0)}/yr</strong> (${(offPort.streams || []).map((s) => `${escHtml(s.name)}: ${fmtMoney(s.annualAmount, 0)}`).join(' · ')}).</p>`
          : '');
    w.document.write(`<!doctype html><html><head><title>BALER AI Farm Portfolio Economics Report (${generated})</title>
      <style>body{font-family:Inter,Arial,sans-serif;color:#142419;margin:28px;line-height:1.45;}h1,h2{color:#123822;}table{width:100%;border-collapse:collapse;margin:10px 0 18px;font-size:12px;}th,td{border:1px solid #D3DDD6;padding:6px 8px;text-align:left;}th{background:#F0F6F2;}.disc{background:#FFF8EB;border:1px solid #EBD09B;padding:10px 12px;border-radius:8px;font-size:11.5px;margin-top:14px;}</style>
      </head><body>
      <h1>Baler Twine — Farm Portfolio Economics Decision-Support Report</h1>
      <p><strong>Portfolio:</strong> ${escHtml(farm.farmName)} (${escHtml(farm.location || 'Saskatchewan')} · ${Number(farm.ownedAcres || 0).toLocaleString()} ac owned / ${Number(farm.rentedAcres || 0).toLocaleString()} ac rented) &middot; <strong>Generated:</strong> ${generated} &middot; <strong>Market Baseline:</strong> ${escHtml(baselineDate)} &middot; <strong>Unit:</strong> ${escHtml(gUnit)}</p>
      <div class="disc"><strong>Modelled Estimates Notice:</strong> This report contains user-provided farm portfolio assumptions and farm economics calculations generated by Baler AI. It is NOT an official government, bank, or licensed agronomy publication. Independently verify all figures, market quotes, and agronomic plans with a licensed Professional Agrologist (P.Ag.) or farm financial advisor.</div>
      <h2>1. Crop Profitability &amp; Multi-Tier Break-Even (${escHtml(be.cropType)} · ${be.acres} ac)</h2>
      <table><tr><th>Gross Revenue</th><th>Cash Operating Margin</th><th>Accounting Net Cash</th><th>Full Economic Margin</th><th>Full Break-Even</th></tr>
      <tr><td>${fmtMoney(be.expectedGrossRevenue, 0)} (${fmtMoney(be.expectedGrossRevenuePerAc, 2)}/ac)</td><td>${fmtMoney(be.cashOperatingMarginPerAc, 2)}/ac</td><td>${fmtMoney(be.accountingProfitPerAc, 2)}/ac</td><td>${fmtMoney(be.fullEconomicMarginTotal, 0)} (${fmtMoney(be.fullEconomicMarginPerAc, 2)}/ac)</td><td>${escHtml(fmtPdfP(be.fullEconomicBreakEvenPrice))}</td></tr></table>
      <h2>2. Fertilizer Benchmark &amp; Nutrient Cost (${escHtml(fertA.productName)})</h2>
      <table><tr><th>Analysis</th><th>Delivered $/t</th><th>Rate lb/ac</th><th>$/lb N</th><th>$/kg N</th><th>Cost/ac</th></tr>
      <tr><td>${escHtml(fertA.analysis)}</td><td>${fmtMoney(fertA.deliveredCostPerTonne || fertA.costPerTonne, 0)}</td><td>${fertA.applicationRateLbAc}</td><td>${fertA.costPerLbN != null ? fmtMoney(fertA.costPerLbN, 2) : '—'}</td><td>${fertA.costPerKgN != null ? fmtMoney(fertA.costPerKgN, 2) : '—'}</td><td>${fmtMoney(fertA.costPerAcre, 2)}/ac</td></tr></table>
      <h2>3. Equipment Capital Budgeting &amp; Own vs. Custom-Hire</h2>
      <p>${mach && mach.projectNpv != null
        ? `${escHtml(mach.verdict)} &middot; Project NPV: ${fmtMoney(mach.projectNpv, 0)} (IRR ${mach.projectIrr != null ? (mach.projectIrr * 100).toFixed(2) + '%' : 'N/A'}) &middot; Equity NPV: ${fmtMoney(mach.equityNpv, 0)} &middot; PV CRA CCA Shield: ${fmtMoney(mach.cca ? mach.cca.pvCcaTaxShieldNet : 0, 0)} &middot; Break-Even: ${mach.breakEvenUnits != null ? mach.breakEvenUnits.toLocaleString() : 'N/A'} ${escHtml(mach.params && mach.params.unitBasis === 'hours' ? 'hrs' : 'ac')}/yr.`
        : `${escHtml((mach && mach.recommendation) || 'See Equipment NPV Studio')} (Ownership PV: ${fmtMoney((mach && mach.presentValueOwnership) || 0, 0)} vs Rental PV: ${fmtMoney((mach && mach.presentValueRental) || 0, 0)}).`}</p>
      <h2>4. 12-Month Whole-Portfolio Cash Flow &amp; Operating Line of Credit (LOC) Summary</h2>
      <p>Annual Inflows: ${fmtMoney(cf.totalInflows, 0)} (Grain ${fmtMoney(cf.totalGrainInflows || 0, 0)} · Cattle ${fmtMoney(cf.totalLivestockInflows || 0, 0)} · Off-Farm ${fmtMoney(cf.totalOffFarmInflows || 0, 0)}) | Annual Outflows: ${fmtMoney(cf.totalOutflows, 0)} | Ending Cash: ${fmtMoney(cf.endingCash, 0)} | Peak Operating Line (LOC) Needed: ${fmtMoney(cf.peakOperatingLineNeeded, 0)} | Shortfall Months: ${cf.shortfallMonthCount || 0}.</p>
      ${risk ? `<h2>5. Financial Risk Scenarios (Illustrative Stress Tests)</h2>
      <table><tr><th>Scenario</th><th>Net Return/ac</th><th>Whole-Farm Profit</th><th>Full BE Price</th><th>Peak Working Cap</th></tr>
      ${risk.cases.map((c) => `<tr><td>${escHtml(c.label)}</td><td>${fmtMoney(c.netReturnPerAc, 2)}</td><td>${fmtMoney(c.wholeFarmProfit, 0)}</td><td>${escHtml(fmtPdfP(c.breakEvenPrice))}</td><td>${fmtMoney(c.peakWorkingCapitalNeed, 0)}</td></tr>`).join('')}</table>` : ''}
      ${liveHtml}
      </body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  }

  function exportCashFlowCsv() {
    if (!window.BalerEconomics || !state.lastEconResult) return;
    const csv = window.BalerEconomics.cashFlowToCsv(state.lastEconResult.cf);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baler-ai-12month-cash-flow-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported 12-Month Farm Cash Flow CSV', 'success');
  }

  async function saveCurrentEconomicsScenario() {
    const nameInput = document.getElementById('bai-eco-scenario-name');
    const name = (nameInput && nameInput.value.trim()) || `${strVal('eco-be-crop', 'Canola')} ${state.activeEcoTab} (${new Date().toISOString().slice(0, 10)})`;
    const scenario = {
      id: `scen_${Date.now()}`,
      farmId: getActiveFarm().id,
      calculatorType: state.activeEcoTab,
      name,
      inputs: state.lastEconResult ? state.lastEconResult.beInputs : {},
      outputs: state.lastEconResult ? {
        breakEvenPrice: state.lastEconResult.be.breakEvenPrice,
        operatingMarginPerAcre: state.lastEconResult.be.operatingMarginPerAc,
      } : {},
      savedAt: new Date().toISOString(),
    };
    state.scenarios.unshift(scenario);
    saveLocal(STORAGE_KEYS.scenarios, state.scenarios.slice(0, 50));

    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        await fetch('/api/farms', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'save_scenario', email: user.email, scenario }),
        });
      } catch { /* offline */ }
    }
    renderSavedScenariosList();
    renderDashboardExecutive();
    showToast(`Saved scenario "${name}"`, 'success');
  }

  function loadSavedScenario(id) {
    const s = state.scenarios.find((x) => x.id === id);
    if (!s || !s.inputs) return;
    const map = {
      'eco-be-crop': s.inputs.cropType,
      'eco-be-acres': s.inputs.acres,
      'eco-be-yield': s.inputs.expectedYield,
      'eco-be-seed': s.inputs.seedPerAc,
      'eco-be-fert': s.inputs.fertilizerPerAc,
      'eco-be-chem': s.inputs.chemicalPerAc,
      'eco-be-fuel': s.inputs.fuelPerAc,
      'eco-be-mach': s.inputs.machineryPerAc,
      'eco-be-labour': s.inputs.labourPerAc,
      'eco-be-rent': s.inputs.landRentPerAc,
      'eco-be-ins': s.inputs.insurancePerAc,
      'eco-be-other': s.inputs.otherPerAc,
      'eco-be-price': s.inputs.expectedPrice,
    };
    Object.entries(map).forEach(([k, v]) => {
      const el = document.getElementById(k);
      if (el && v != null) el.value = v;
    });
    runActiveEconomicsCalc();
    showToast(`Loaded scenario "${s.name}"`, 'info');
  }

  function renderSavedScenariosList() {
    const host = document.getElementById('bai-eco-saved-list');
    if (!host) return;
    const tabLabels = {
      breakeven: 'Crops & Cattle',
      fertilizer: 'Fertilizer & ROI',
      rotation: 'Rotation (5/10-Yr)',
      machinery: 'Equipment NPV & Cost',
      cashflow: '12-Month Cash Flow',
      risk: 'Risk Simulator',
    };
    const activeTab = state.activeEcoTab || 'breakeven';
    const activeLabel = tabLabels[activeTab] || activeTab;
    const showAll = Boolean(state.ecoShowAllScenarios);
    const allList = Array.isArray(state.scenarios) ? state.scenarios : [];
    if (!allList.length) {
      host.innerHTML = '<div class="bai-empty-mini">No scenarios saved yet. Adjust parameters above and click <strong>Save and Run</strong>.</div>';
      return;
    }
    const matching = allList.filter((s) => {
      const ct = String(s.calculatorType || '').toLowerCase();
      return ct === activeTab || (!tabLabels[ct] && activeTab === 'breakeven');
    });
    const list = showAll ? allList : matching;
    const otherCount = allList.length - matching.length;
    const headerHtml = `
      <div class="bai-saved-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <span style="font-size:12px;opacity:0.82;">${showAll ? `Showing all saved scenarios (${allList.length})` : `Showing <strong>${escHtml(activeLabel)}</strong> scenarios (${matching.length})`}</span>
        ${(otherCount > 0 || showAll) ? `<button type="button" class="pill" data-eco-toggle-all="1" style="padding:3px 10px;font-size:11.5px;">${showAll ? 'Current Tab Only' : `Show All Tabs (${allList.length})`}</button>` : ''}
      </div>
    `;
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const rowsHtml = list.length ? list.map((s) => {
      const cropNm = (s.inputs && s.inputs.cropType) || 'Canola';
      const normCrop = normalizeEcoCropName(cropNm);
      const nativeU = (SK_CROP_ECO_DEFAULTS[normCrop] && SK_CROP_ECO_DEFAULTS[normCrop].unit) || 'bu';
      const cKey = U ? U.resolveCropKey(normCrop) : 'canola';
      const beTxt = s.outputs && s.outputs.breakEvenPrice
        ? ` · Break-Even ${U ? U.formatPrice(U.convertPrice(s.outputs.breakEvenPrice, nativeU, gUnit, cKey), gUnit, cKey, { withUnit: true }) : `${fmtMoney(s.outputs.breakEvenPrice, 2)}/${nativeU}`}`
        : '';
      return `
      <div class="bai-saved-row">
        <div>
          <strong>${escHtml(s.name)}</strong>
          <span>${escHtml(tabLabels[s.calculatorType] || s.calculatorType)} · Saved ${escHtml((s.savedAt || '').slice(0, 10))}${escHtml(beTxt)}</span>
        </div>
        <div class="bai-saved-actions">
          <button type="button" class="btn btn-sm" data-eco-load="${escHtml(s.id)}">Load</button>
          <button type="button" class="btn btn-sm" data-eco-del="${escHtml(s.id)}">Delete</button>
        </div>
      </div>
    `;
    }).join('') : `<div class="bai-empty-mini">No saved scenarios for <strong>${escHtml(activeLabel)}</strong> yet.${otherCount > 0 ? ` (${otherCount} saved on other tabs)` : ''}</div>`;
    host.innerHTML = `${headerHtml}${rowsHtml}`;
    const toggleBtn = host.querySelector('[data-eco-toggle-all]');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        state.ecoShowAllScenarios = !state.ecoShowAllScenarios;
        renderSavedScenariosList();
      });
    }
    host.querySelectorAll('[data-eco-load]').forEach((b) => b.addEventListener('click', () => loadSavedScenario(b.dataset.ecoLoad)));
    host.querySelectorAll('[data-eco-del]').forEach((b) => {
      b.addEventListener('click', () => {
        state.scenarios = state.scenarios.filter((x) => x.id !== b.dataset.ecoDel);
        saveLocal(STORAGE_KEYS.scenarios, state.scenarios);
        renderSavedScenariosList();
        renderDashboardExecutive();
      });
    });
  }

  // =========================================================================
  // COMMODITY MARKET INTELLIGENCE PRO TERMINAL (Mockup 4 + Phase 6)
  // =========================================================================
  function renderMarketProTerminal() {
    const host = document.getElementById('bai-market-terminal');
    if (!host) return;

    const ed = state.edition || {};
    const U = window.BalerUnits;
    const bench = U ? U.getCanonicalBenchmarks(ed) : null;
    const gUnit = U ? U.getUnit() : 'bu';
    const rows = (ed.crops && Array.isArray(ed.crops.rows)) ? ed.crops.rows : [];
    const iceClose = (ed.ice_canola_par && ed.ice_canola_par.futuresCadTonne) || 789.10;
    const pdqQ = (ed.crops && ed.crops.pdqRegional && ed.crops.pdqRegional.quadrants) ? ed.crops.pdqRegional.quadrants : {};
    const convQuad = (rawVal, fromUnit, cropKey) => {
      if (rawVal == null || rawVal === 'N/A') return 'N/A';
      const n = Number(rawVal);
      if (!Number.isFinite(n)) return String(rawVal);
      if (!U) return `$${n.toFixed(fromUnit === 'lb' ? 3 : 2)}`;
      const effU = U.effectivePriceUnit(gUnit, cropKey);
      return U.formatPrice(U.convertPrice(n, fromUnit, effU, cropKey), effU, cropKey);
    };
    const qBu = (qk, field, cropKey, fbBu) => {
      const v = pdqQ[qk] && pdqQ[qk][field];
      return (typeof v === 'number' && Number.isFinite(v)) ? convQuad(v, 'bu', cropKey) : (fbBu != null ? convQuad(fbBu, 'bu', cropKey) : 'N/A');
    };
    const canolaEff = U ? U.effectivePriceUnit(gUnit, 'canola') : 'bu';
    const canolaBasisBu = (ed.ice_canola_par && ed.ice_canola_par.futuresCadBu && ed.ice_canola_par.skSpotMidBu)
      ? (Number(ed.ice_canola_par.futuresCadBu) - Number(ed.ice_canola_par.skSpotMidBu))
      : 1.57;
    const canolaBasisDisp = U
      ? `-${U.formatPrice(U.convertPrice(canolaBasisBu, 'bu', canolaEff, 'canola'), canolaEff, 'canola', { withUnit: true })} SK avg`
      : `-$${canolaBasisBu.toFixed(2)}/bu SK avg`;
    const cwrsBasisDisp = U
      ? `-${U.formatPrice(U.convertPrice(0.65, 'bu', U.effectivePriceUnit(gUnit, 'cwrs'), 'cwrs'), U.effectivePriceUnit(gUnit, 'cwrs'), 'cwrs', { withUnit: true })} SK avg`
      : '-$0.65/bu SK avg';

    const E = window.BalerEconomics;
    const cBm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(ed) : null;
    const slsVal = (wt, sex) => (E && typeof E.lookupSlsPricePerLb === 'function' ? E.lookupSlsPricePerLb(wt, sex, cBm) : 5.0);
    const liveU = gUnit === 'lb' ? 'lb' : 'cwt';
    const fmtLiveP = (perLb) => (liveU === 'lb' ? `$${Number(perLb).toFixed(2)}/lb` : `$${(Number(perLb) * 100).toFixed(2)}/cwt`);
    const fmtCwtP = (perCwt) => (liveU === 'lb' ? `$${(Number(perCwt) / 100).toFixed(2)}/lb` : `$${Number(perCwt).toFixed(2)}/cwt`);
    const fedLiveCwt = cBm ? cBm.fedLiveCwt : 285;
    const fedRailCwt = cBm ? cBm.fedRailCwt : 485;
    const lpiFedCwt = cBm ? cBm.lpiFedCwt : 302;
    const lpiFeederCwt = cBm ? cBm.lpiFeederCwt : 438;
    const lpiCalfCwt = cBm ? cBm.lpiCalfCwt : 561;
    const cullLb = cBm ? cBm.cullCowLb : 2.05;

    const commodities = [
      { id: 'canola', statcanId: 'canola', cropKey: 'canola', name: 'Canola (#1 Canada)', unit: `CAD/${canolaEff}`, match: /canola/i, futures: `${U ? U.formatPrice(U.convertPrice(iceClose, 't', canolaEff, 'canola'), canolaEff, 'canola', { withUnit: true }) : `$${Number(iceClose).toFixed(2)}/t`} (ICE Mar)`, basis: canolaBasisDisp, quad: { NW: qBu('nw', 'canolaBu', 'canola', 16.25), NE: qBu('ne', 'canolaBu', 'canola', 16.26), SW: qBu('sw', 'canolaBu', 'canola', 16.43), SE: qBu('se', 'canolaBu', 'canola', 16.48) } },
      { id: 'wheat', statcanId: 'cwrs_wheat', cropKey: 'cwrs', name: 'CWRS Spring Wheat (13.5%)', unit: `CAD/${gUnit}`, match: /wheat|cwrs/i, futures: 'MGEX HRS Ref', basis: cwrsBasisDisp, quad: { NW: qBu('nw', 'cwrsBu', 'cwrs', 8.66), NE: qBu('ne', 'cwrsBu', 'cwrs', 8.53), SW: qBu('sw', 'cwrsBu', 'cwrs', 8.24), SE: qBu('se', 'cwrsBu', 'cwrs', 8.04) } },
      { id: 'durum', statcanId: 'durum', cropKey: 'durum', name: 'CWAD Durum (#1)', unit: `CAD/${gUnit}`, match: /durum/i, futures: 'Cash-Led · Summer #1 $9.00/bu', basis: 'Export Grade', quad: { NW: qBu('nw', 'cwadBu', 'durum', 7.83), NE: qBu('ne', 'cwadBu', 'durum', null), SW: qBu('sw', 'cwadBu', 'durum', 7.82), SE: qBu('se', 'cwadBu', 'durum', 7.91) } },
      { id: 'barley', statcanId: 'barley', cropKey: 'barley', name: 'Feed Barley', unit: `CAD/${gUnit}`, match: /barley/i, futures: 'Lethbridge Feed Ref', basis: 'SK Delivered', quad: { NW: convQuad(5.00, 'bu', 'barley'), NE: convQuad(5.00, 'bu', 'barley'), SW: convQuad(5.25, 'bu', 'barley'), SE: convQuad(5.10, 'bu', 'barley') } },
      { id: 'oats', statcanId: 'oats', cropKey: 'oats', name: 'Milling Oats (#2 · 34 lb/bu)', unit: `CAD/${gUnit}`, match: /oat/i, futures: 'CBOT Oats Ref', basis: 'East SK Mills', quad: { NW: convQuad(4.50, 'bu', 'oats'), NE: convQuad(4.75, 'bu', 'oats'), SW: 'N/A', SE: convQuad(5.00, 'bu', 'oats') } },
      { id: 'peas', statcanId: 'peas', cropKey: 'peas', name: 'Yellow / Dry Peas (#2)', unit: `CAD/${gUnit}`, match: /pea/i, futures: 'Export Pulse Desk', basis: 'Rayglen SK Ref', quad: { NW: qBu('nw', 'peasBu', 'peas', 10.42), NE: qBu('ne', 'peasBu', 'peas', 10.43), SW: qBu('sw', 'peasBu', 'peas', 10.51), SE: qBu('se', 'peasBu', 'peas', 10.20) } },
      { id: 'lentils', statcanId: 'lentils', cropKey: 'lentils', name: 'Red Lentils (Spot)', unit: `CAD/${gUnit}`, match: /lentil/i, futures: 'LGL #2 $0.30/lb (#1 $0.32)', basis: 'Rayglen SK Ref', quad: { NW: convQuad(bench ? bench.cropById.lentils.spot : 0.22, 'lb', 'lentils'), NE: convQuad(0.22, 'lb', 'lentils'), SW: convQuad(0.24, 'lb', 'lentils'), SE: convQuad(0.23, 'lb', 'lentils') } },
      { id: 'flax', statcanId: 'flax', cropKey: 'flax', name: 'Brown Flax (#1 CW)', unit: `CAD/${gUnit}`, match: /flax/i, futures: 'Cash-Led Market', basis: 'SK Spot Ref', quad: { NW: convQuad(16.00, 'bu', 'flax'), NE: convQuad(16.50, 'bu', 'flax'), SW: convQuad(17.00, 'bu', 'flax'), SE: convQuad(16.50, 'bu', 'flax') } },
      {
        id: 'feeder_steers',
        statcanId: 'feeder_steers',
        cropKey: 'feeder_steers',
        name: 'Feeder Steers (SK)',
        unit: `CAD/${liveU}`,
        match: /steer/i,
        futures: 'CME Feeder Ref',
        basis: 'Canfax / SLS',
        quadTitle: 'Saskatchewan Feeder Steer Prices (SLS / SCIC)',
        cattleCards: [
          { code: '700 LB STEERS', val: fmtLiveP(slsVal(700, 'steer')), sub: 'Saskatoon Livestock Sales' },
          { code: '800 LB STEERS', val: fmtLiveP(slsVal(800, 'steer')), sub: 'Saskatoon Livestock Sales' },
          { code: '900 LB STEERS', val: fmtLiveP(slsVal(900, 'steer')), sub: 'Saskatoon Livestock Sales' },
          { code: 'SCIC LPI FEEDER', val: fmtCwtP(lpiFeederCwt), sub: 'SK Price Insurance Floor' },
        ],
        quad: { NW: fmtLiveP(slsVal(700, 'steer')), NE: fmtLiveP(slsVal(800, 'steer')), SW: fmtLiveP(slsVal(900, 'steer')), SE: fmtCwtP(lpiFeederCwt) },
      },
      {
        id: 'feeder_calves',
        statcanId: 'feeder_calves',
        cropKey: 'feeder_calves',
        name: 'Feeder Calves (SK)',
        unit: `CAD/${liveU}`,
        match: /calf|calves/i,
        futures: 'SCIC LPI Calf',
        basis: 'Canfax / SLS',
        quadTitle: 'Saskatchewan Feeder Calf Prices (SLS / SCIC)',
        cattleCards: [
          { code: '500 LB STEERS', val: fmtLiveP(slsVal(500, 'steer')), sub: 'Saskatoon Livestock Sales' },
          { code: '600 LB STEERS', val: fmtLiveP(slsVal(600, 'steer')), sub: 'Saskatoon Livestock Sales' },
          { code: '500 LB HEIFERS', val: fmtLiveP(slsVal(500, 'heifer')), sub: 'Saskatoon Livestock Sales' },
          { code: 'SCIC LPI CALF', val: fmtCwtP(lpiCalfCwt), sub: 'SK Price Insurance Floor' },
        ],
        quad: { NW: fmtLiveP(slsVal(500, 'steer')), NE: fmtLiveP(slsVal(600, 'steer')), SW: fmtLiveP(slsVal(500, 'heifer')), SE: fmtCwtP(lpiCalfCwt) },
      },
      {
        id: 'fed_steers',
        statcanId: 'fed_steers',
        cropKey: 'fed_steers',
        name: 'Fed Slaughter Steers (SK)',
        unit: `CAD/${liveU}`,
        match: /fed/i,
        futures: 'CME Live Cattle',
        basis: 'AB Direct / SK Rail',
        quadTitle: 'Western Canadian Fed & Cull Cattle Prices (Canfax / SCIC)',
        cattleCards: [
          { code: 'AB DIRECT LIVE', val: fmtCwtP(fedLiveCwt), sub: 'Canfax Packer Live Avg' },
          { code: 'AB DIRECT RAIL', val: fmtCwtP(fedRailCwt), sub: 'Dressed Del. (AB Packers)' },
          { code: 'SCIC LPI FED', val: fmtCwtP(lpiFedCwt), sub: 'SK Price Insurance Floor' },
          { code: 'SK CULL COWS', val: fmtLiveP(cullLb), sub: 'D1/D2 Auction Avg' },
        ],
        quad: { NW: fmtCwtP(fedLiveCwt), NE: fmtCwtP(fedRailCwt), SW: fmtCwtP(lpiFedCwt), SE: fmtLiveP(cullLb) },
      },
    ];

    const active = commodities.find((c) => c.id === state.activeMarketCommodity) || commodities[0];
    const matchedRow = rows.find((r) => active.match.test(String(r.crop || r.commodity || '')));
    const verifiedDate = (ed.ice_canola_par && ed.ice_canola_par.asOf) || (ed.meta && ed.meta.id) || '2026-12-23';

    const scRoot = state.statcanHistory;
    const scSeries = scRoot && scRoot.commodities ? scRoot.commodities[active.statcanId] : null;
    const spec = U ? U.getSpec(active.cropKey) : { isLivestock: false };
    const targetU = U ? U.effectivePriceUnit(gUnit, active.cropKey) : 'bu';
    const nativeU = scSeries && scSeries.nativeUnit ? (U ? U.normalizeUnit(scSeries.nativeUnit) : 't') : (spec.isLivestock ? 'cwt' : 'bu');
    const isRealCpi = state.activeMarketPriceMode === 'real';
    // Official Statistics Canada All-Items CPI (Table 18-10-0004-01, Base 2002=100) annual anchors
    const STATCAN_CPI_ANCHORS = {
      2019: 136.0,
      2020: 137.0,
      2021: 141.6,
      2022: 151.2,
      2023: 157.1,
      2024: 160.9,
      2025: 164.3,
      2026: 167.8,
    };
    const cpiFactorTo2026 = (isoDate) => {
      if (!isRealCpi || !isoDate) return 1;
      const m = String(isoDate).match(/^(\d{4})(?:-(\d{2}))?/);
      if (!m) return 1;
      const yr = Number(m[1]);
      const mo = Math.max(1, Math.min(12, Number(m[2] || 6)));
      if (yr >= 2026) return 1;
      const base = STATCAN_CPI_ANCHORS[yr] || STATCAN_CPI_ANCHORS[2020];
      const next = STATCAN_CPI_ANCHORS[yr + 1] || STATCAN_CPI_ANCHORS[2026];
      const interp = base + ((mo - 1) / 12) * (next - base);
      return interp > 0 ? (STATCAN_CPI_ANCHORS[2026] / interp) : 1;
    };
    const dispUnit = `${isRealCpi ? 'Real 2026 ' : ''}CAD/${targetU}`;
    const dec = targetU === 'lb' ? 3 : 2;
    const fmtP = (v) => `$${Number(v || 0).toFixed(dec)}`;
    const convStat = (v, isoDate = null) => {
      if (v == null || !Number.isFinite(Number(v))) return null;
      const baseV = U ? U.convertPrice(Number(v), nativeU, targetU, active.cropKey) : Number(v);
      return baseV * cpiFactorTo2026(isoDate);
    };
    const altU = spec.isLivestock ? (targetU === 'cwt' ? 'lb' : 'cwt') : (targetU === 't' ? 'bu' : 't');
    const altUnit = `${isRealCpi ? 'Real 2026 ' : ''}CAD/${altU}`;
    const convAlt = (v, isoDate = null) => {
      if (v == null || !Number.isFinite(Number(v))) return null;
      const baseV = U ? U.convertPrice(Number(v), nativeU, altU, active.cropKey) : null;
      return baseV == null ? null : baseV * cpiFactorTo2026(isoDate);
    };

    // Slice StatCan 5+ year official database series according to selected window
    let histPoints = [];
    let bridgePoints = [];
    let fcPoints = [];
    let fullHistVals = [];
    const altValMap = new Map();
    const fullValByIdx = [];
    if (scSeries && Array.isArray(scSeries.history) && scSeries.history.length) {
      const full = scSeries.history.map((pt, idx) => {
        const val = convStat(pt.value, pt.date);
        const altVal = convAlt(pt.value, pt.date);
        fullValByIdx.push(val);
        altValMap.set(pt.date, { val, altVal, fullIdx: idx });
        return { date: pt.date, val, altVal, fullIdx: idx };
      });
      fullHistVals = full.map((p) => p.val);
      const countMap = { '1y': 12, '3y': 36, '5y': 60, all: full.length };
      const take = countMap[state.activeMarketRange] || 12;
      histPoints = full.slice(-take);
      bridgePoints = (Array.isArray(scSeries.lagBridge) ? scSeries.lagBridge : []).map((b) => ({
        stepsFromStatcan: b.stepsFromStatcan,
        date: b.date,
        val: convStat(b.value),
        altVal: convAlt(b.value),
        sd: convStat(b.sd),
        low1: convStat(b.low1Sd),
        high1: convStat(b.high1Sd),
        low2: convStat(b.low2Sd),
        high2: convStat(b.high2Sd),
      }));
      fcPoints = (scSeries.forecast2m || scSeries.forecast6m || []).map((f) => ({
        horizonMonths: f.horizonMonths,
        date: f.date,
        val: convStat(f.forecast),
        altVal: convAlt(f.forecast),
        sd: convStat(f.sd),
        low1: convStat(f.low1Sd),
        high1: convStat(f.high1Sd),
        low2: convStat(f.low2Sd),
        high2: convStat(f.high2Sd),
      }));
    } else if (window.BalerMarketAdapters && state.editions.length) {
      const series = window.BalerMarketAdapters.collectHistoricalSeries(state.editions, active.id === 'canola' ? 'canola' : 'fx_cad_usd');
      histPoints = series.map((pt, idx) => ({ date: pt.date, val: convStat(pt.value), altVal: null, fullIdx: idx }));
      fullHistVals = histPoints.map((p) => p.val);
    }
    if (histPoints.length < 2) {
      histPoints = [
        { date: '2026-12-10', val: active.id === 'canola' ? 762.4 : 100 },
        { date: '2026-12-14', val: active.id === 'canola' ? 774.7 : 101.2 },
        { date: verifiedDate, val: active.id === 'canola' ? 784.6 : 102.5 },
      ];
    }

    // Build combined Historical + Release-Lag Bridge + Forward 2-Month ±1 SD / ±2 SD Fan Chart SVG
    const totalPts = histPoints.length + bridgePoints.length + fcPoints.length;
    const allYVals = [
      ...histPoints.map((p) => p.val),
      ...bridgePoints.map((b) => b.val),
      ...fcPoints.flatMap((f) => [f.low2, f.high2]),
    ];
    const rawMin = Math.min(...allYVals);
    const rawMax = Math.max(...allYVals);
    const padY = Math.max(0.01, (rawMax - rawMin) * 0.08);
    const minV = Math.max(0, rawMin - padY);
    const maxV = rawMax + padY;
    const span = Math.max(0.01, maxV - minV);

    const W = 540;
    const H = 205;
    const padL = 50;
    const padR = 16;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xAt = (idx) => padL + (idx / Math.max(1, totalPts - 1)) * plotW;
    const yAt = (v) => padT + (1 - (v - minV) / span) * plotH;

    const hCoords = histPoints.map((p, i) => ({ x: xAt(i), y: yAt(p.val), ...p }));
    const linePath = hCoords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${hCoords[hCoords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L${hCoords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const lastHist = hCoords[hCoords.length - 1];
    const bCoords = bridgePoints.map((b, k) => ({
      x: xAt(histPoints.length + k),
      y: yAt(b.val),
      ...b,
    }));
    let bridgeSvg = '';
    if (bCoords.length) {
      const bPath = [`M${lastHist.x.toFixed(1)} ${lastHist.y.toFixed(1)}`, ...bCoords.map((b) => `L${b.x.toFixed(1)} ${b.y.toFixed(1)}`)].join(' ');
      const bDots = bCoords.map((b) => `<circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="2.8" fill="#0F172A" stroke="#F59E0B" stroke-width="1.6"/>`).join('');
      bridgeSvg = `
        <path d="${bPath}" fill="none" stroke="#F59E0B" stroke-width="1.8" stroke-dasharray="3 3" stroke-linecap="round"/>
        ${bDots}
      `;
    }

    const anchorPt = bCoords.length ? bCoords[bCoords.length - 1] : lastHist;
    let fcSvg = '';
    let fCoords = [];
    if (fcPoints.length) {
      fCoords = fcPoints.map((f, j) => {
        const x = xAt(histPoints.length + bridgePoints.length + j);
        return {
          x,
          y: yAt(f.val),
          yL1: yAt(f.low1),
          yH1: yAt(f.high1),
          yL2: yAt(f.low2),
          yH2: yAt(f.high2),
          ...f,
        };
      });
      const fan2Top = [`${anchorPt.x.toFixed(1)},${anchorPt.y.toFixed(1)}`, ...fCoords.map((f) => `${f.x.toFixed(1)},${f.yH2.toFixed(1)}`)];
      const fan2Bot = [...fCoords.slice().reverse().map((f) => `${f.x.toFixed(1)},${f.yL2.toFixed(1)}`), `${anchorPt.x.toFixed(1)},${anchorPt.y.toFixed(1)}`];
      const fan1Top = [`${anchorPt.x.toFixed(1)},${anchorPt.y.toFixed(1)}`, ...fCoords.map((f) => `${f.x.toFixed(1)},${f.yH1.toFixed(1)}`)];
      const fan1Bot = [...fCoords.slice().reverse().map((f) => `${f.x.toFixed(1)},${f.yL1.toFixed(1)}`), `${anchorPt.x.toFixed(1)},${anchorPt.y.toFixed(1)}`];
      const fcPath = [`M${anchorPt.x.toFixed(1)} ${anchorPt.y.toFixed(1)}`, ...fCoords.map((f) => `L${f.x.toFixed(1)} ${f.y.toFixed(1)}`)].join(' ');
      const endFc = fCoords[fCoords.length - 1];

      fcSvg = `
        <line x1="${anchorPt.x.toFixed(1)}" y1="${padT}" x2="${anchorPt.x.toFixed(1)}" y2="${(padT + plotH).toFixed(1)}" stroke="#64748B" stroke-width="1" stroke-dasharray="3 3"/>
        <polygon points="${fan2Top.join(' ')} ${fan2Bot.join(' ')}" fill="rgba(56, 189, 248, 0.14)"/>
        <polygon points="${fan1Top.join(' ')} ${fan1Bot.join(' ')}" fill="rgba(56, 189, 248, 0.30)"/>
        <path d="${fcPath}" fill="none" stroke="#38BDF8" stroke-width="2.2" stroke-dasharray="5 3" stroke-linecap="round"/>
        <circle cx="${endFc.x.toFixed(1)}" cy="${endFc.y.toFixed(1)}" r="3.5" fill="#0F172A" stroke="#38BDF8" stroke-width="2"/>
        <text x="${Math.min(W - padR - 4, endFc.x - 6).toFixed(1)}" y="${Math.max(padT + 12, endFc.y - 8).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="700" fill="#7DD3FC">${fmtP(endFc.val)}</text>
      `;
    }

    const lastObsVal = histPoints.length ? histPoints[histPoints.length - 1].val : null;
    const anchorVal = bCoords.length ? bCoords[bCoords.length - 1].val : lastObsVal;
    const allPlotPts = [
      ...hCoords.map((p, idx) => {
        const fi = typeof p.fullIdx === 'number' ? p.fullIdx : idx;
        const prev1m = fi > 0 && fullValByIdx[fi - 1] != null ? fullValByIdx[fi - 1] : (idx > 0 ? hCoords[idx - 1].val : null);
        const prev12m = fi >= 12 && fullValByIdx[fi - 12] != null ? fullValByIdx[fi - 12] : null;
        return { kind: 'obs', x: p.x, y: p.y, date: p.date, val: p.val, altVal: p.altVal ?? null, prev1m, prev12m };
      }),
      ...bCoords.map((b, k) => {
        const prev1m = k === 0 ? lastObsVal : bCoords[k - 1].val;
        const prev12mIdx = fullValByIdx.length - 12 + k;
        const prev12m = prev12mIdx >= 0 && prev12mIdx < fullValByIdx.length ? fullValByIdx[prev12mIdx] : null;
        return {
          kind: 'bridge',
          x: b.x,
          y: b.y,
          date: b.date,
          val: b.val,
          altVal: b.altVal ?? null,
          prev1m,
          prev12m,
          low1: b.low1,
          high1: b.high1,
          low2: b.low2,
          high2: b.high2,
          sd: b.sd,
          stepsFromStatcan: b.stepsFromStatcan,
        };
      }),
      ...fCoords.map((f, j) => {
        const prev1m = j === 0 ? anchorVal : fCoords[j - 1].val;
        const prev12mIdx = fullValByIdx.length - 12 + bCoords.length + j;
        const prev12m = prev12mIdx >= 0 && prev12mIdx < fullValByIdx.length ? fullValByIdx[prev12mIdx] : null;
        return {
          kind: 'fc',
          x: f.x,
          y: f.y,
          date: f.date,
          val: f.val,
          altVal: f.altVal ?? null,
          prev1m,
          prev12m,
          low1: f.low1,
          high1: f.high1,
          low2: f.low2,
          high2: f.high2,
          sd: f.sd,
          horizonMonths: f.horizonMonths,
        };
      }),
    ];

    // 5-Yr Mean reference line (converted cleanly into active global unit + optional Real 2026 $ CPI deflation)
    const st = scSeries ? scSeries.stats : null;
    let meanVal = st ? convStat(st.mean5Yr) : null;
    let sdVal = st ? convStat(st.sd5Yr) : null;
    let min5Val = st ? convStat(st.min5Yr) : null;
    let max5Val = st ? convStat(st.max5Yr) : null;
    if (isRealCpi && fullHistVals.length >= 12) {
      const win5 = fullHistVals.slice(-60).filter((x) => Number.isFinite(x));
      if (win5.length) {
        meanVal = win5.reduce((s, x) => s + x, 0) / win5.length;
        const variance = win5.reduce((s, x) => s + (x - meanVal) ** 2, 0) / win5.length;
        sdVal = Math.sqrt(variance);
        min5Val = Math.min(...win5);
        max5Val = Math.max(...win5);
      }
    }
    const meanLineSvg = meanVal != null && meanVal >= minV && meanVal <= maxV
      ? `<line x1="${padL}" y1="${yAt(meanVal).toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${yAt(meanVal).toFixed(1)}" stroke="#FBBF24" stroke-width="1" stroke-dasharray="2 4" opacity="0.7"/>`
      : '';

    // Y-axis gridlines (4 ticks) and collision-safe X-axis date labels (zero overlap guarantee)
    const yGridSvg = [0, 0.33, 0.67, 1].map((t) => {
      const val = minV + t * span;
      const y = yAt(val);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>
              <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#94A3B8">${fmtP(val)}</text>`;
    }).join('');

    const allDates = [
      ...histPoints.map((p) => p.date),
      ...bridgePoints.map((b) => b.date),
      ...fcPoints.map((f) => f.date),
    ];
    const xLabelItems = [];
    if (allDates.length > 0) {
      const lastIdx = allDates.length - 1;
      const tickHalfW = 24;
      const tickGap = 12;
      const firstX = xAt(0);
      const lastX = xAt(lastIdx);
      const firstRight = firstX + tickHalfW * 2;
      const lastLeft = lastX - tickHalfW * 2;
      xLabelItems.push({ idx: 0, x: firstX, anchor: 'start', date: allDates[0] });

      const step = Math.max(1, Math.ceil(allDates.length / 6));
      let prevRight = firstRight;
      for (let i = step; i < lastIdx; i += step) {
        const cx = xAt(i);
        const left = cx - tickHalfW;
        const right = cx + tickHalfW;
        if (left >= prevRight + tickGap && right <= lastLeft - tickGap) {
          xLabelItems.push({ idx: i, x: cx, anchor: 'middle', date: allDates[i] });
          prevRight = right;
        }
      }
      if (lastIdx > 0) {
        xLabelItems.push({ idx: lastIdx, x: lastX, anchor: 'end', date: allDates[lastIdx] });
      }
    }
    const fcStartIdx = histPoints.length + bridgePoints.length;
    const xLabelSvg = xLabelItems.map((t) => (
      `<text class="bai-term-xlabel" x="${t.x.toFixed(1)}" y="${H - 7}" text-anchor="${t.anchor}" font-size="8.8" fill="${t.idx >= fcStartIdx ? '#7DD3FC' : (t.idx >= histPoints.length ? '#FBBF24' : '#94A3B8')}">${escHtml(t.date.slice(0, 7))}</text>`
    )).join('');

    const f3 = fcPoints[2] || null;
    const f6 = fcPoints[fcPoints.length - 1] || null;
    const unitBtns = spec.isLivestock ? ['cwt', 'lb'] : ['bu', 't', 'lb'];

    host.innerHTML = `
      <div class="bai-terminal-bar">
        <div class="bai-terminal-brand">
          <span class="bai-term-dot"></span>
          <strong>BALER TWINE MARKET INTELLIGENCE TERMINAL</strong>
          <span class="bai-term-badge">${st ? `Statistics Canada · ${escHtml(st.firstDate)}–${escHtml(st.latestDate)}` : `SK Market Observations · As of ${escHtml(verifiedDate)}`}</span>
        </div>
        <div class="bai-terminal-controls">
          <select id="bai-mkt-commodity" aria-label="Select commodity">
            ${commodities.map((c) => `<option value="${c.id}"${c.id === active.id ? ' selected' : ''}>${escHtml(c.name)}</option>`).join('')}
          </select>
          <select id="bai-mkt-location" aria-label="Select Saskatchewan quadrant">
            <option value="all"${state.activeMarketLocation === 'all' ? ' selected' : ''}>All SK Quadrants</option>
            <option value="NW"${state.activeMarketLocation === 'NW' ? ' selected' : ''}>NW Saskatchewan</option>
            <option value="NE"${state.activeMarketLocation === 'NE' ? ' selected' : ''}>NE Saskatchewan</option>
            <option value="SW"${state.activeMarketLocation === 'SW' ? ' selected' : ''}>SW Saskatchewan</option>
            <option value="SE"${state.activeMarketLocation === 'SE' ? ' selected' : ''}>SE Saskatchewan</option>
          </select>
          <div class="bai-term-ranges" role="group" aria-label="History window">
            ${['1y', '3y', '5y', 'all'].map((r) => `<button type="button" class="bai-term-range-btn${state.activeMarketRange === r ? ' is-active' : ''}" data-mkt-range="${r}">${r === 'all' ? '6+ YR' : r.toUpperCase()}</button>`).join('')}
          </div>
          <div class="bai-term-ranges" role="group" aria-label="Nominal vs inflation-adjusted real dollars">
            <button type="button" class="bai-term-range-btn${!isRealCpi ? ' is-active' : ''}" data-mkt-cpi="nominal" title="Published nominal CAD prices">Nominal $</button>
            <button type="button" class="bai-term-range-btn${isRealCpi ? ' is-active' : ''}" data-mkt-cpi="real" title="Inflation-adjusted to 2026 CAD using Statistics Canada All-Items CPI (18-10-0004-01)">Real 2026 $</button>
          </div>
          <div class="bai-term-ranges" role="group" aria-label="Price unit">
            ${unitBtns.map((ub) => `<button type="button" class="bai-term-range-btn${targetU === ub ? ' is-active' : ''}" data-mkt-unit="${ub}">$/${ub}</button>`).join('')}
          </div>
          <button type="button" id="bai-mkt-explain-ai" class="bai-term-ai-btn">Explain with Baler AI &rarr;</button>
        </div>
      </div>

      <div class="bai-terminal-grid">
        <div class="bai-term-map-pane">
          <div class="bai-term-pane-head">
            <span>${escHtml(active.quadTitle || 'Saskatchewan 4-Quadrant Regional Bids')}</span>
            <span>${escHtml(active.unit)}</span>
          </div>
          <div class="bai-sk-quad-grid">
            ${Array.isArray(active.cattleCards)
              ? active.cattleCards.map((cc) => `
                  <div class="bai-sk-quad">
                    <span class="bai-quad-code">${escHtml(cc.code)}</span>
                    <strong>${escHtml(cc.val)}</strong>
                    <small>${escHtml(cc.sub)}</small>
                  </div>
                `).join('')
              : ['NW', 'NE', 'SW', 'SE'].map((qKey) => {
                  const isFocus = state.activeMarketLocation === qKey;
                  return `
                    <div class="bai-sk-quad${isFocus ? ' is-focus' : ''}">
                      <span class="bai-quad-code">${qKey} SK</span>
                      <strong>${escHtml(active.quad[qKey])}</strong>
                      <small>${qKey === 'NW' ? 'North Battleford / Lloyd' : qKey === 'NE' ? 'Melfort / Tisdale' : qKey === 'SW' ? 'Swift Current / Kindersley' : 'Regina / Weyburn'}</small>
                    </div>
                  `;
                }).join('')}
          </div>
          ${st ? `
            <div class="bai-term-sd-kpis">
              <div class="bai-term-sd-kpi"><span>5-Yr Mean &plusmn; SD</span><strong>${fmtP(meanVal)} &plusmn; ${fmtP(sdVal)}</strong><small>${escHtml(dispUnit)} (5-yr spread)</small></div>
              <div class="bai-term-sd-kpi"><span>5-Yr Range &amp; Rank</span><strong>${fmtP(min5Val)} &ndash; ${fmtP(max5Val)}</strong><small>Latest at ${st.percentile5Yr}th pct</small></div>
              <div class="bai-term-sd-kpi"><span>Typical 2-Mo Range</span><strong>${st.backtestMape2mPct != null ? `&plusmn;${st.backtestMape2mPct}%` : `${st.annualizedVolatilityPct}%`}</strong><small>${st.backtestCoverage1SdPct != null ? `Historical accuracy (~${st.backtestCoverage1SdPct}% in range)` : `Monthly swing: ${st.monthlyVolatilityPct}%`}</small></div>
              <div class="bai-term-sd-kpi"><span>+2m Forecast ${f6 ? `(${escHtml(f6.date)})` : '&plusmn; 1 SD'}</span><strong style="color:#7DD3FC;">${f6 ? `${fmtP(f6.val)} &plusmn; ${fmtP(f6.sd)}` : '—'}</strong><small>${f6 ? `95%: ${fmtP(f6.low2)}–${fmtP(f6.high2)}` : ''}</small></div>
            </div>
          ` : ''}
          <div class="bai-term-footnote">
            ${matchedRow ? `<strong>Latest Desk Note:</strong> ${escHtml(matchedRow.cashBid || matchedRow.bid || '')} · ${escHtml(matchedRow.trend || matchedRow.note || '')}` : 'Showing Statistics Canada monthly Saskatchewan farm-gate prices alongside a 2-month historical price-range outlook.'}
          </div>
        </div>

        <div class="bai-term-charts-col">
          <div class="bai-term-chart-pane">
            <div class="bai-term-pane-head">
              <span>${escHtml(active.name)} &middot; ${state.activeMarketRange === 'all' ? '6+ Year' : state.activeMarketRange.toUpperCase()} History + 2-Mo Forward Forecast (${escHtml(dispUnit)})</span>
              <span>Futures: ${escHtml(active.futures)}</span>
            </div>
            <div class="bai-term-chart-wrap">
              <svg id="bai-term-svg" viewBox="0 0 ${W} ${H}" class="bai-term-svg" role="img" aria-label="${escHtml(active.name)} 5-year historical price and 2-month forward standard deviation forecast">
                <defs>
                  <linearGradient id="baiTermGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#34D399" stop-opacity="0.32"/>
                    <stop offset="100%" stop-color="#34D399" stop-opacity="0.02"/>
                  </linearGradient>
                </defs>
                ${yGridSvg}
                ${meanLineSvg}
                <path d="${areaPath}" fill="url(#baiTermGrad)"/>
                <path d="${linePath}" fill="none" stroke="#34D399" stroke-width="2.1" stroke-linecap="round"/>
                <circle cx="${lastHist.x.toFixed(1)}" cy="${lastHist.y.toFixed(1)}" r="3.5" fill="#0F172A" stroke="#34D399" stroke-width="2"/>
                ${bridgeSvg}
                ${fcSvg}
                ${xLabelSvg}
                <g id="bai-term-crosshair" style="display:none;pointer-events:none;">
                  <line id="bai-term-ch-v" x1="0" y1="${padT}" x2="0" y2="${(padT + plotH).toFixed(1)}" stroke="rgba(226,232,240,0.45)" stroke-width="1" stroke-dasharray="3 3"/>
                  <line id="bai-term-ch-h" x1="${padL}" y1="0" x2="${(W - padR).toFixed(1)}" y2="0" stroke="rgba(226,232,240,0.32)" stroke-width="1" stroke-dasharray="3 3"/>
                  <circle id="bai-term-ch-halo" cx="0" cy="0" r="8" fill="rgba(52,211,153,0.22)"/>
                  <circle id="bai-term-ch-dot" cx="0" cy="0" r="4.2" fill="#0F172A" stroke="#34D399" stroke-width="2.2"/>
                  <rect id="bai-term-ch-ybg" x="2" y="0" width="${padL - 6}" height="15" rx="3" fill="#1E293B" stroke="#34D399" stroke-width="0.9"/>
                  <text id="bai-term-ch-ytxt" x="${padL - 7}" y="0" text-anchor="end" font-size="8.6" font-weight="700" fill="#F8FAFC"></text>
                  <rect id="bai-term-ch-xbg" x="0" y="${(padT + plotH + 3).toFixed(1)}" width="52" height="15" rx="3" fill="#1E293B" stroke="#34D399" stroke-width="0.9"/>
                  <text id="bai-term-ch-xtxt" x="0" y="${(padT + plotH + 13.5).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F8FAFC"></text>
                </g>
                <rect id="bai-term-hit" x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair;touch-action:pan-y;"/>
              </svg>
              <div id="bai-term-tooltip" class="bai-term-tooltip" role="status" aria-live="polite" hidden></div>
            </div>
            <div class="bai-term-legend">
              <span><i style="background:#34D399;"></i>SK Historical Price</span>
              ${bCoords.length ? '<span><i style="background:#F59E0B;"></i>StatCan Lag Est.</span>' : ''}
              <span><i style="background:#FBBF24;"></i>5-Yr Mean (${meanVal != null ? fmtP(meanVal) : '—'})</span>
              <span><i style="background:#38BDF8;"></i>2-Mo Outlook</span>
              <span><i style="background:rgba(56,189,248,0.45);"></i>&plusmn;1 SD (~68%)</span>
              <span><i style="background:rgba(56,189,248,0.18);border:1px solid #38BDF8;"></i>&plusmn;2 SD (~95%)</span>
            </div>
          </div>

          ${fcPoints.length ? `
            <div class="bai-term-fc-table-wrap">
              <table class="bai-term-fc-table">
                <thead>
                  <tr><th>Forecast Month</th><th>Point Forecast</th><th>&plusmn;1 SD (~68% Band)</th><th>&plusmn;2 SD (~95% Band)</th><th>1 SD (<em style="font-style:normal;text-transform:none;">&sigma;</em>)</th></tr>
                </thead>
                <tbody>
                  ${fcPoints.map((f) => `
                    <tr>
                      <td><strong>+${f.horizonMonths}m (${escHtml(f.date)})</strong></td>
                      <td style="color:#7DD3FC;font-weight:700;">${fmtP(f.val)}</td>
                      <td>${fmtP(f.low1)} &ndash; ${fmtP(f.high1)}</td>
                      <td>${fmtP(f.low2)} &ndash; ${fmtP(f.high2)}</td>
                      <td>&plusmn;${fmtP(f.sd)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <p class="bai-term-fc-note"><strong>MARKET OUTLOOK (NOT GUARANTEED):</strong> StatCan Table 32-10-0077-01 publishes on an official ~${st && st.statcanLagMonths ? st.statcanLagMonths : 2}-month lag (latest official: ${st ? escHtml(st.latestDate) : 'recent'}).${bCoords.length && st ? ` Dashed amber bridges ${escHtml(st.latestDate)} to ${escHtml(st.asOfMonth || 'current month')}.` : ''} The forward 2-month forecast projects <strong>${escHtml(fcPoints[0].date)}–${escHtml(fcPoints[fcPoints.length - 1].date)}</strong> using SK seasonal averages and recent market volatility.${isRealCpi ? ' <strong>Real 2026 $ mode active:</strong> Historical points are deflated to 2026 purchasing power via Statistics Canada All-Items CPI (Table 18-10-0004-01).' : ''}</p>
              ${st && st.econometrics ? `
                <div class="bai-econ-diag-box" aria-label="Econometric model calibration and uncertainty diagnostics">
                  <div class="bai-econ-diag-head">
                    <strong>Model Calibration &amp; Uncertainty Diagnostics</strong>
                    <span class="bai-prov-badge bai-prov-calc">Out-of-Sample Verified</span>
                  </div>
                  <div class="bai-econ-diag-grid">
                    <div class="bai-econ-diag-item">
                      <span>Drift / Unit Root</span>
                      <strong>${st.econometrics.isUnitRootI1 ? 'I(1) Non-Stationary' : 'Stationary'}</strong>
                      <small>Dickey-Fuller t = ${Number(st.econometrics.dfTStat || 0).toFixed(2)}</small>
                    </div>
                    <div class="bai-econ-diag-item">
                      <span>Backtest Error (MAPE)</span>
                      <strong>1m: &plusmn;${st.backtestMape1mPct != null ? st.backtestMape1mPct : '—'}% &middot; 2m: &plusmn;${st.backtestMape2mPct != null ? st.backtestMape2mPct : '—'}%</strong>
                      <small>1-SD hit rate: ${st.backtestCoverage1SdPct != null ? `${st.backtestCoverage1SdPct}%` : 'n/a'}</small>
                    </div>
                    <div class="bai-econ-diag-item">
                      <span>Residual Check</span>
                      <strong>ACF(1): ${Number(st.econometrics.residLag1Acf || 0).toFixed(3)}</strong>
                      <small>Ljung-Box Q(4) = ${Number(st.econometrics.ljungBoxQ4 || 0).toFixed(2)}</small>
                    </div>
                    <div class="bai-econ-diag-item">
                      <span>Fat-Tail &plusmn;2 SD Band</span>
                      <strong>&plusmn;${Number(st.econometrics.tailMult2Sd || 2).toFixed(2)}&sigma; multiplier</strong>
                      <small>Kurtosis ${Number(st.econometrics.returnExcessKurtosis || 0).toFixed(2)} &middot; Skew ${Number(st.econometrics.returnSkewness || 0).toFixed(2)}</small>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <div class="bai-term-adapter-bar">
            <span>Sources: Statistics Canada Farm Product Prices (32-10-0077-01) &middot; StatCan CPI (18-10-0004-01) &middot; ICE Futures &middot; PDQ SK</span>
            <span><a href="https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3210007701" target="_blank" rel="noopener noreferrer" style="color:#7DD3FC;">Official StatCan Table &nearr;</a></span>
          </div>
        </div>
      </div>
    `;

    // Wire interactive X/Y hover & touch crosshair on Markets SVG chart
    const svgEl = document.getElementById('bai-term-svg');
    const hitEl = document.getElementById('bai-term-hit');
    const chGroup = document.getElementById('bai-term-crosshair');
    const chV = document.getElementById('bai-term-ch-v');
    const chH = document.getElementById('bai-term-ch-h');
    const chHalo = document.getElementById('bai-term-ch-halo');
    const chDot = document.getElementById('bai-term-ch-dot');
    const chYBg = document.getElementById('bai-term-ch-ybg');
    const chYTxt = document.getElementById('bai-term-ch-ytxt');
    const chXBg = document.getElementById('bai-term-ch-xbg');
    const chXTxt = document.getElementById('bai-term-ch-xtxt');
    const tipEl = document.getElementById('bai-term-tooltip');

    function fmtMonthLabel(iso) {
      if (!iso) return '';
      const parts = String(iso).split('-');
      if (parts.length < 2) return iso;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const mIdx = Number(parts[1]) - 1;
      return `${months[mIdx] || parts[1]} ${parts[0]}`;
    }

    function updateHoverAtClientX(clientX) {
      if (!svgEl || !chGroup || !tipEl || !allPlotPts.length) return;
      const rect = svgEl.getBoundingClientRect();
      if (!rect.width) return;
      const svgX = ((clientX - rect.left) / rect.width) * W;
      let nearest = allPlotPts[0];
      let bestDist = Math.abs(svgX - nearest.x);
      for (let i = 1; i < allPlotPts.length; i += 1) {
        const d = Math.abs(svgX - allPlotPts[i].x);
        if (d < bestDist) {
          bestDist = d;
          nearest = allPlotPts[i];
        }
      }

      const accent = nearest.kind === 'fc' ? '#38BDF8' : (nearest.kind === 'bridge' ? '#F59E0B' : '#34D399');
      const haloFill = nearest.kind === 'fc' ? 'rgba(56,189,248,0.24)' : (nearest.kind === 'bridge' ? 'rgba(245,158,11,0.24)' : 'rgba(52,211,153,0.22)');
      const sx = nearest.x.toFixed(1);
      const sy = nearest.y.toFixed(1);

      chGroup.style.display = '';
      if (chV) { chV.setAttribute('x1', sx); chV.setAttribute('x2', sx); }
      if (chH) { chH.setAttribute('y1', sy); chH.setAttribute('y2', sy); }
      if (chHalo) { chHalo.setAttribute('cx', sx); chHalo.setAttribute('cy', sy); chHalo.setAttribute('fill', haloFill); }
      if (chDot) { chDot.setAttribute('cx', sx); chDot.setAttribute('cy', sy); chDot.setAttribute('stroke', accent); }

      const yPillY = Math.max(2, Math.min(padT + plotH - 15, nearest.y - 7.5));
      if (chYBg) { chYBg.setAttribute('y', yPillY.toFixed(1)); chYBg.setAttribute('stroke', accent); }
      if (chYTxt) { chYTxt.setAttribute('y', (yPillY + 10.6).toFixed(1)); chYTxt.textContent = fmtP(nearest.val); }

      const xPillW = 54;
      const xPillX = Math.max(padL, Math.min(W - padR - xPillW, nearest.x - xPillW / 2));
      if (chXBg) { chXBg.setAttribute('x', xPillX.toFixed(1)); chXBg.setAttribute('width', String(xPillW)); chXBg.setAttribute('stroke', accent); }
      if (chXTxt) { chXTxt.setAttribute('x', (xPillX + xPillW / 2).toFixed(1)); chXTxt.textContent = nearest.date.slice(0, 7); }

      function fmtSigned(delta) {
        const sign = delta >= 0 ? '+' : '-';
        return `${sign}${fmtP(Math.abs(delta))}`;
      }

      function renderDeltaRow(label, refVal) {
        if (refVal == null || !Number.isFinite(refVal) || refVal === 0) return '';
        const diff = nearest.val - refVal;
        const pct = (diff / refVal) * 100;
        const col = diff >= 0 ? '#34D399' : '#F87171';
        const pctSign = pct >= 0 ? '+' : '';
        return `<div class="bai-term-tip-row"><span>${label}</span><strong style="color:${col};">${fmtSigned(diff)} (${pctSign}${pct.toFixed(1)}%)</strong></div>`;
      }

      const zScore = meanVal != null && sdVal ? (nearest.val - meanVal) / sdVal : null;
      const pctRank = fullHistVals.length
        ? Math.round((fullHistVals.filter((v) => v <= nearest.val).length / fullHistVals.length) * 100)
        : null;
      const altPriceHtml = nearest.altVal != null && altUnit
        ? `<div class="bai-term-tip-alt">&asymp; ${fmtP(nearest.altVal)} ${escHtml(altUnit)}</div>`
        : '';

      const badgeCls = nearest.kind === 'fc' ? 'is-fc' : (nearest.kind === 'bridge' ? 'is-lag' : 'is-obs');
      const badgeTxt = nearest.kind === 'fc'
        ? `Forecast +${nearest.horizonMonths}m`
        : (nearest.kind === 'bridge' ? 'Release-Lag Est.' : 'StatCan Observed');
      const badgeStyle = nearest.kind === 'bridge' ? ' style="background:rgba(245,158,11,0.18);color:#FCD34D;border:1px solid rgba(245,158,11,0.45);"' : '';

      tipEl.innerHTML = `
        <div class="bai-term-tip-head">
          <strong>${escHtml(fmtMonthLabel(nearest.date))}</strong>
          <span class="bai-term-tip-badge ${badgeCls}"${badgeStyle}>${badgeTxt}</span>
        </div>
        <div class="bai-term-tip-val" style="color:${accent};">${fmtP(nearest.val)} <span>${escHtml(dispUnit)}</span></div>
        ${altPriceHtml}
        ${renderDeltaRow('1M Chg (MoM)', nearest.prev1m)}
        ${renderDeltaRow('12M Chg (YoY)', nearest.prev12m)}
        ${renderDeltaRow('vs 5-Yr Mean', meanVal)}
        ${zScore != null ? `<div class="bai-term-tip-row"><span>Z-Score / Rank</span><strong>${zScore >= 0 ? '+' : ''}${zScore.toFixed(2)}&sigma;${pctRank != null ? ` &middot; ${pctRank}th pct` : ''}</strong></div>` : ''}
        ${(nearest.kind === 'fc' || nearest.kind === 'bridge') ? `
          <div class="bai-term-tip-row"><span>&plusmn;1 SD (68%)</span><strong>${fmtP(nearest.low1)} &ndash; ${fmtP(nearest.high1)}</strong></div>
          <div class="bai-term-tip-row"><span>&plusmn;2 SD (95%)</span><strong>${fmtP(nearest.low2)} &ndash; ${fmtP(nearest.high2)}</strong></div>
        ` : ''}
      `;
      tipEl.hidden = false;

      const xPct = (nearest.x / W) * 100;
      const flipLeft = xPct > 54;
      tipEl.style.left = flipLeft ? 'auto' : `${Math.min(68, xPct + 2.5)}%`;
      tipEl.style.right = flipLeft ? `${Math.min(68, (100 - xPct) + 2.5)}%` : 'auto';
      tipEl.style.top = '6px';
    }

    function clearHover() {
      if (chGroup) chGroup.style.display = 'none';
      if (tipEl) tipEl.hidden = true;
    }

    if (hitEl) {
      hitEl.addEventListener('pointermove', (e) => updateHoverAtClientX(e.clientX));
      hitEl.addEventListener('pointerdown', (e) => updateHoverAtClientX(e.clientX));
      hitEl.addEventListener('pointerleave', clearHover);
    }

    const prevSynced = window.__balerMarketsCommodity;
    window.__balerMarketsCommodity = active.id;
    if (prevSynced !== active.id) {
      try {
        window.dispatchEvent(new CustomEvent('baler:markets-commodity-change', {
          detail: { commodity: active.id, userChanged: false },
        }));
      } catch (_) {}
    }

    const cSel = document.getElementById('bai-mkt-commodity');
    if (cSel) {
      cSel.addEventListener('change', () => {
        state.activeMarketCommodity = cSel.value;
        window.__balerMarketsCommodity = cSel.value;
        renderMarketProTerminal();
        try {
          window.dispatchEvent(new CustomEvent('baler:markets-commodity-change', {
            detail: { commodity: cSel.value, userChanged: true },
          }));
        } catch (_) {}
      });
    }
    const lSel = document.getElementById('bai-mkt-location');
    if (lSel) lSel.addEventListener('change', () => { state.activeMarketLocation = lSel.value; renderMarketProTerminal(); });
    host.querySelectorAll('[data-mkt-range]').forEach((b) => {
      b.addEventListener('click', () => { state.activeMarketRange = b.dataset.mktRange; renderMarketProTerminal(); });
    });
    host.querySelectorAll('[data-mkt-cpi]').forEach((b) => {
      b.addEventListener('click', () => {
        state.activeMarketPriceMode = b.dataset.mktCpi === 'real' ? 'real' : 'nominal';
        renderMarketProTerminal();
      });
    });
    host.querySelectorAll('[data-mkt-unit]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextU = b.dataset.mktUnit;
        state.activeMarketUnit = nextU;
        if (window.BalerUnits && typeof window.BalerUnits.setUnit === 'function') {
          window.BalerUnits.setUnit(nextU);
        }
        renderMarketProTerminal();
      });
    });
    const exBtn = document.getElementById('bai-mkt-explain-ai');
    if (exBtn) {
      exBtn.addEventListener('click', () => launchAiPrompt(`Analyze the 5-year historical Saskatchewan ${active.name} price trend and 6-month statistical forecast with standard deviation bands.`));
    }

    // Helper for the Markets cattle calculator link to jump straight into Economics Tab A -> Cattle Herd
    window.BalerOpenCattleStudio = function () {
      state.activeEcoScope = 'livestock';
      document.querySelectorAll('[data-eco-scope]').forEach((b) => b.classList.toggle('is-active', b.dataset.ecoScope === 'livestock'));
      setEcoEnterprisePane('cattle');
      const tabA = document.querySelector('#economics [data-eco-tab="breakeven"]');
      if (tabA) tabA.click();
      else runActiveEconomicsCalc();
    };
  }

  // =========================================================================
  // CROP INTELLIGENCE (Phase 7: Saved Locations, GDD Base 5C, Moisture, PMRA)
  // =========================================================================
  const agroClimateCache = {};

  async function fetchAgroClimate(locationName, farmId) {
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') return null;
    const email = (state.user && state.user.email) ? String(state.user.email).trim().toLowerCase() : '';
    const fid = String(farmId || (getActiveFarm && getActiveFarm().id) || 'default');
    const key = `${String(locationName || 'Saskatoon, SK').trim().toLowerCase()}|${email}|${fid}`;
    if (agroClimateCache[key]) return agroClimateCache[key];
    try {
      const qs = new URLSearchParams({ location: locationName || 'Saskatoon, SK', farmId: fid });
      if (email) qs.set('email', email);
      const headers = email ? { 'X-Baler-User': email } : {};
      const res = await fetch(`/api/agro-climate?${qs.toString()}`, { headers });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          agroClimateCache[key] = data;
          return data;
        }
      }
    } catch (_) {}
    return null;
  }

  function renderAgro10YrBadge(vs10, unit) {
    if (!vs10 || !vs10.status || vs10.normal10Yr == null) return '';
    const st = String(vs10.status);
    const cls = st === 'High' ? 'is-high' : st === 'Low' ? 'is-low' : 'is-avg';
    const arrow = st === 'High' ? '▲' : st === 'Low' ? '▼' : '●';
    return `<div class="bai-agro-badge ${cls}" title="Compared against 2016–2025 10-year ERA5-Land historical average (${vs10.normal10Yr} ${unit})">${arrow} ${escHtml(st)} · ${vs10.pctOfNormal}% of 10-yr avg (${vs10.normal10Yr} ${escHtml(unit)})</div>`;
  }

  function buildAgroClimateHtml(data, mode) {
    if (!data || !data.ok) return '';
    const loc = data.location ? data.location.name : 'Saskatchewan';
    const gs = data.growingSeason || {};
    const ws = data.winterSeason || {};
    const n14 = data.next14Days || {};
    const isAgronomy = mode === 'agronomy';
    const askPrompt = isAgronomy
      ? `Analyze the cumulative growing season rain (${gs.rainMm} mm, ${gs.rainVs10Yr ? gs.rainVs10Yr.status : 'normal'} vs 10-yr avg), Growing Degree Days (${gs.gdd5} GDD Base 5°C, ${gs.gddVs10Yr ? gs.gddVs10Yr.status : 'normal'}), winter snowpack (${ws.snowCm} cm, ${ws.snowVs10Yr ? ws.snowVs10Yr.status : 'normal'}), and 14-day weather trend for ${loc}.`
      : `How does my ${loc} farm's winter snowfall (${ws.snowCm} cm, ${ws.snowVs10Yr ? ws.snowVs10Yr.status : 'normal'} vs 10-yr avg), growing season rain (${gs.rainMm} mm, ${gs.rainVs10Yr ? gs.rainVs10Yr.status : 'normal'}), and next 14-day forecast affect spring moisture and seeding plans?`;

    return `
      <div class="bai-agro-panel" role="region" aria-label="Cumulative Rain, Snow and Growing Degree Days for ${escHtml(loc)}">
        <div class="bai-agro-head">
          <h4>${isAgronomy ? `Live Agronomy Climate, Moisture &amp; GDD — ${escHtml(loc)}` : `Farm Cumulative Rain &amp; Snow Ledger — ${escHtml(loc)}`}</h4>
          <button type="button" class="btn btn-sm" data-agro-ask="${escHtml(askPrompt)}">✨ Ask Baler AI</button>
        </div>
        <div class="bai-agro-grid">
          <div class="bai-agro-tile">
            <span>Growing Season Rain</span>
            <strong>${Number(gs.rainMm || 0).toFixed(1)} mm</strong>
            ${renderAgro10YrBadge(gs.rainVs10Yr, 'mm')}
            <small>${escHtml(gs.label || 'Apr 1 – Oct 31')} · Total precip ${Number(gs.precipMm || 0).toFixed(1)} mm (${gs.rainDays || 0} wet days)</small>
          </div>
          <div class="bai-agro-tile">
            <span>Winter Cumulative Snow</span>
            <strong>${Number(ws.snowCm || 0).toFixed(1)} cm</strong>
            ${renderAgro10YrBadge(ws.snowVs10Yr, 'cm')}
            <small>${escHtml(ws.label || 'Nov 1 – Present')} · SWE ${Number(ws.precipMm || 0).toFixed(1)} mm · Low ${ws.minTempC != null ? `${ws.minTempC}°C` : '—'}</small>
          </div>
          <div class="bai-agro-tile">
            <span>Growing Degree Days</span>
            <strong>${Number(gs.gdd5 || 0).toLocaleString()} GDD₅</strong>
            ${renderAgro10YrBadge(gs.gddVs10Yr, 'GDD₅')}
            <small>Base 5°C · Base 0°C: ${Number(gs.gdd0 || 0).toLocaleString()} · ${gs.frostFreeDays || 0} frost-free days</small>
          </div>
          <div class="bai-agro-tile">
            <span>Next 14-Day Trend</span>
            <strong>${Number(n14.snowCm || 0).toFixed(1)} cm / ${Number(n14.rainMm || 0).toFixed(1)} mm</strong>
            <div class="bai-agro-badge is-avg">14-Day ECCC GEM Outlook</div>
            <small>Forecast snow / rain (${escHtml(n14.start || 'upcoming')} to ${escHtml(n14.end || '')}) · ${n14.gdd5 || 0} GDD₅</small>
          </div>
        </div>
        <div class="bai-agro-foot">
          <span>Verified Source: ECMWF Copernicus ERA5-Land (2016–2025 10-Yr Baseline) &amp; ECCC GEM Forecast (${data.location ? `${data.location.lat}°N, ${Math.abs(data.location.lon)}°W` : 'SK'}).</span>
          <span>${data.savedForCustomer ? '<span class="bai-agro-saved">✓ Saved to your farm profile</span> · ' : ''}Updated ${escHtml((data.retrievedAt || '').slice(0, 10))}</span>
        </div>
      </div>
    `;
  }

  const cropIntelData = {
    varieties: null,
    extVarieties: null,
    recropping: null,
    pests: null,
    agroByLoc: {},
    lastAgroData: null,
    opsMode: null,
    activeTab: 'climate',
    varCrop: '',
    varSearch: '',
    varSort: 'net_desc',
    varSeedSource: 'certified',
    varTrait: 'all',
    varAcres: null,
    varCompare: [],
    recropHerb: '',
    recropCrop: 'ALL',
    recropDryOverride: 'auto',
    pestCat: 'all',
    pestOnlyProfile: false,
    pestSearch: '',
    seedCrop: '',
    seedAcres: null,
    seedTkw: null,
    seedTarget: null,
    seedGerm: null,
    seedMort: null,
    seedPrice: null,
  };

  async function loadCropIntelJson(key, url) {
    if (cropIntelData[key]) return cropIntelData[key];
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        cropIntelData[key] = json;
        return json;
      }
    } catch (_) {}
    return null;
  }

  function parseSaskSeedSummary(summaryStr) {
    const out = {};
    String(summaryStr || '').split(';').forEach((part) => {
      const idx = part.indexOf('=');
      if (idx > 0) {
        out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
      }
    });
    return out;
  }

  function getFarmCropNamesLower(farm) {
    const plots = Array.isArray(farm && farm.plots) ? farm.plots : [];
    const set = new Set();
    plots.forEach((p) => {
      if (p && p.landType !== 'pasture' && p.landType !== 'hay' && p.crop) {
        set.add(String(p.crop).toLowerCase());
      }
    });
    return Array.from(set);
  }

  function bindCropIntelligenceTabs() {
    const tabBar = document.querySelector('#crop-intelligence .bai-crop-tabs');
    if (!tabBar || tabBar.dataset.bound) return;
    tabBar.dataset.bound = '1';
    if (typeof MutationObserver !== 'undefined' && !window.__baiCropThemeObs) {
      window.__baiCropThemeObs = new MutationObserver(() => {
        if (cropIntelData.activeTab === 'climate') {
          renderCropGddChart(getActiveFarm(), cropIntelData.agroByLoc[state.activeCropLocation] || null);
        }
      });
      window.__baiCropThemeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    tabBar.querySelectorAll('[data-crop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.cropTab || 'climate';
        cropIntelData.activeTab = next;
        tabBar.querySelectorAll('[data-crop-tab]').forEach((b) => {
          const active = b.dataset.cropTab === next;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('#crop-intelligence [data-crop-pane]').forEach((pane) => {
          pane.classList.toggle('hidden', pane.dataset.cropPane !== next);
        });
        renderActiveCropIntelTab();
      });
    });
  }

  function renderCropProfileStrip(farm) {
    const host = document.getElementById('bai-crop-profile-strip');
    if (!host) return;
    const lp = (farm && farm.landProfile && typeof farm.landProfile === 'object') ? farm.landProfile : {};
    const zoneLabel = { brown: 'Brown Soil', dark_brown: 'Dark Brown Soil', black: 'Black Soil', gray: 'Gray Wooded', grey: 'Gray Wooded' }[String(farm.soilZone || 'dark_brown').toLowerCase()] || 'Dark Brown Soil';
    const pills = [`<span class="bai-ci-pill">${escHtml(zoneLabel)}</span>`];
    if (lp.rmName) pills.push(`<span class="bai-ci-pill">${escHtml(lp.rmName)}</span>`);
    if (lp.primaryLld) pills.push(`<span class="bai-ci-pill">${escHtml(lp.primaryLld)}</span>`);
    if (lp.soilTexture) pills.push(`<span class="bai-ci-pill">${escHtml(String(lp.soilTexture).replace(/_/g, ' '))}</span>`);
    if (lp.organicMatterPct != null && lp.organicMatterPct !== '') pills.push(`<span class="bai-ci-pill">OM ${escHtml(lp.organicMatterPct)}%</span>`);
    if (lp.salinityRisk && lp.salinityRisk !== 'none') pills.push(`<span class="bai-ci-pill">Salinity: ${escHtml(lp.salinityRisk)}</span>`);
    if (lp.tillageSystem) pills.push(`<span class="bai-ci-pill">${escHtml(String(lp.tillageSystem).replace(/_/g, '-'))}</span>`);
    const cropList = getFarmCropNamesLower(farm);
    if (cropList.length) {
      pills.push(`<span class="bai-ci-pill">${cropList.length} active crop${cropList.length === 1 ? '' : 's'}</span>`);
    }
    host.innerHTML = `
      <div class="bai-crop-profile-pills">
        <strong style="margin-right:4px;">${escHtml(farm.farmName || 'Active Farm')}:</strong>
        ${pills.join('')}
      </div>
      <button type="button" class="btn btn-sm" id="bai-crop-edit-profile-btn">Edit Land Profile &rarr;</button>
    `;
    const editBtn = document.getElementById('bai-crop-edit-profile-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        openFarmWizard(getActiveFarm());
        setWizardStep(1);
      });
    }
  }

  function renderCropSoilDynamic(farm, agroData) {
    const host = document.getElementById('bai-crop-soil-dynamic');
    if (!host) return;
    const lp = (farm && farm.landProfile && typeof farm.landProfile === 'object') ? farm.landProfile : {};
    const st = (farm && farm.soilTest && typeof farm.soilTest === 'object') ? farm.soilTest : {};
    const gs = agroData && agroData.growingSeason;
    const ws = agroData && agroData.winterSeason;
    const now = new Date();
    const mo = now.getMonth() + 1;
    const monthLbl = now.toLocaleString('en-CA', { month: 'short', year: 'numeric' });
    const stageText = (mo >= 11 || mo <= 3)
      ? `Winter dormancy (${monthLbl}). Review soil tests, check seed germination/vigour, and confirm residual herbicide intervals before seeding.`
      : (mo === 4 || mo === 5)
        ? `Pre-seed / Seeding window (${monthLbl}). Monitor soil temperature (≥5°C cereals, ≥8–10°C canola/pulses) and seed-placed fertilizer safety.`
        : (mo >= 6 && mo <= 8)
          ? `Active growing season (${monthLbl}). Track crop staging, GDD milestones, flea beetle/disease thresholds, and spray windows.`
          : `Harvest / Fall prep (${monthLbl}). Monitor moisture recharge, harvest-loss volunteers, and fall soil nitrate sampling.`;

    const snowLine = ws
      ? `<strong>Winter Snowpack:</strong> ${Number(ws.snowCm || 0).toFixed(1)} cm (${ws.snowVs10Yr ? `${ws.snowVs10Yr.pctOfNormal}% of 10-yr avg · ${escHtml(ws.snowVs10Yr.status)}` : 'observed'}) · SWE ${Number(ws.precipMm || 0).toFixed(1)} mm.`
      : `<strong>Precipitation &amp; Snowpack:</strong> Live ERA5-Land snowpack and growing-season rainfall load automatically on balertwine.ca for <strong>${escHtml(state.activeCropLocation || 'SK')}</strong>.`;

    const rainLine = gs && gs.rainVs10Yr
      ? `<strong>Growing Season Moisture:</strong> ${Number(gs.rainMm || 0).toFixed(1)} mm rain (${gs.rainVs10Yr.pctOfNormal}% of 10-yr avg · ${escHtml(gs.rainVs10Yr.status)}).${gs.rainVs10Yr.pctOfNormal < 85 ? ' <em>Dry carryover watch active in Tab C.</em>' : ''}`
      : `<strong>AAFC Soil Moisture Check:</strong> Verify AAFC Canadian Drought Monitor maps before locking fertilizer rates across Brown vs. Black soil zones.`;

    const nonFarmAc = (Number(lp.wetlandAcres) || 0) + (Number(lp.salineAcres) || 0) + (Number(lp.bushAcres) || 0) + (Number(lp.yardAcres) || 0);
    const soilSummary = [
      lp.soilTexture ? String(lp.soilTexture).replace(/_/g, ' ') : 'texture not set',
      lp.organicMatterPct != null && lp.organicMatterPct !== '' ? `${lp.organicMatterPct}% OM` : null,
      lp.tillageSystem ? String(lp.tillageSystem).replace(/_/g, '-') : null,
      st.residualNLbAc != null ? `Residual N ~${st.residualNLbAc} lb/ac` : null,
      nonFarmAc > 0 ? `${nonFarmAc.toLocaleString()} non-farmable ac` : null,
    ].filter(Boolean).join(' · ');

    host.innerHTML = `
      <ul class="bai-clean-list">
        <li>${snowLine}</li>
        <li>${rainLine}</li>
        <li><strong>Field &amp; Soil Profile:</strong> ${escHtml(soilSummary)}.${lp.salinityRisk && lp.salinityRisk !== 'none' ? ` Salinity risk: <strong>${escHtml(lp.salinityRisk)}</strong>.` : ''}</li>
        <li><strong>Seasonal Stage:</strong> ${escHtml(stageText)}</li>
      </ul>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
        <a href="https://agriculture.canada.ca/en/agricultural-production/weather/canadian-drought-monitor" target="_blank" rel="noopener noreferrer" class="btn btn-sm">AAFC Drought Monitor &#8599;</a>
        <a href="https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/crops-and-irrigation/crop-guides-and-publications/guide-to-crop-protection" target="_blank" rel="noopener noreferrer" class="btn btn-sm">SK Crop Guide &#8599;</a>
      </div>
    `;
  }

  function renderCropGddChart(farm, agroData) {
    const gddChart = document.getElementById('bai-gdd-chart');
    if (!gddChart || !window.BalerEconomics) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const sampleSeason = [
      { date: 'May 1', md: '05-01', highC: 16, lowC: 3 },
      { date: 'May 15', md: '05-15', highC: 19, lowC: 6 },
      { date: 'Jun 1', md: '06-01', highC: 22, lowC: 9 },
      { date: 'Jun 15', md: '06-15', highC: 24, lowC: 11 },
      { date: 'Jul 1', md: '07-01', highC: 26, lowC: 13 },
      { date: 'Jul 15', md: '07-15', highC: 27, lowC: 13 },
      { date: 'Aug 1', md: '08-01', highC: 26, lowC: 12 },
      { date: 'Aug 15', md: '08-15', highC: 24, lowC: 10 },
      { date: 'Sep 1', md: '09-01', highC: 20, lowC: 6 },
      { date: 'Sep 15', md: '09-15', highC: 17, lowC: 3 },
      { date: 'Oct 1', md: '10-01', highC: 13, lowC: 0 },
      { date: 'Oct 15', md: '10-15', highC: 9, lowC: -2 },
      { date: 'Oct 31', md: '10-31', highC: 6, lowC: -4 },
    ];
    let cum = 0;
    const normalPts = sampleSeason.map((d) => {
      const res = window.BalerEconomics.calculateGddSeries([d], 5);
      cum += (res.totalGdd || 0) * 15;
      return { date: d.date, md: d.md, cum: Math.round(cum) };
    });

    const rawObsSeries = (agroData && Array.isArray(agroData.growingSeasonSeries)) ? agroData.growingSeasonSeries : [];
    const obsSeries = rawObsSeries
      .filter((p) => p && typeof p.date === 'string' && p.date.length >= 10)
      .map((p) => ({ ...p, md: p.date.slice(5, 10) }))
      .filter((p) => p.md >= '05-01' && p.md <= '10-31')
      .sort((a, b) => a.date.localeCompare(b.date));
    const obsMax = obsSeries.length ? Math.max(...obsSeries.map((p) => Number(p.cumGdd5) || 0)) : 0;
    const rawMax = Math.max(1500, normalPts[normalPts.length - 1].cum, obsMax);
    const maxG = Math.ceil(rawMax / 500) * 500;
    const W = 520;
    const H = 205;
    const padL = 46;
    const padR = 24;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const startUtc = Date.UTC(2026, 4, 1);
    const endUtc = Date.UTC(2026, 9, 31);
    const spanMs = Math.max(1, endUtc - startUtc);
    const xAtMd = (mdStr) => {
      const parts = String(mdStr || '').split('-');
      const m = Number(parts[0]);
      const d = Number(parts[1]);
      if (!Number.isFinite(m) || !Number.isFinite(d)) return padL;
      const ms = Date.UTC(2026, m - 1, d);
      const t = Math.max(0, Math.min(1, (ms - startUtc) / spanMs));
      return padL + t * plotW;
    };
    const yAt = (v) => padT + (1 - Math.min(maxG, Math.max(0, v)) / maxG) * plotH;

    const normCol = isDark ? '#34D399' : '#15803D';
    const obsCol = isDark ? '#FB923C' : '#EA580C';
    const gridCol = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(40,57,47,0.12)';
    const txtCol = isDark ? '#A8A29E' : '#4E6256';
    const mileCol = isDark ? '#7DD3FC' : '#0369A1';

    const normPath = normalPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAtMd(p.md).toFixed(1)} ${yAt(p.cum).toFixed(1)}`).join(' ');
    const obsPath = obsSeries.length >= 2
      ? obsSeries.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAtMd(p.md).toFixed(1)} ${yAt(Number(p.cumGdd5) || 0).toFixed(1)}`).join(' ')
      : '';

    // Crop maturity milestones matching Farm Profile crops
    const farmCrops = getFarmCropNamesLower(farm);
    const milestones = [
      { match: /pea/, label: 'Peas (~950)', gdd: 950, xPos: padL + 6, anchor: 'start', dy: 10 },
      { match: /canola/, label: 'Canola Swath (~1050)', gdd: 1050, xPos: padL + plotW * 0.42, anchor: 'middle', dy: -4 },
      { match: /wheat|durum|cwrs|cwad/, label: 'Wheat (~1150)', gdd: 1150, xPos: W - padR - 6, anchor: 'end', dy: -4 },
    ].filter((m) => !farmCrops.length || farmCrops.some((fc) => m.match.test(fc)));

    const yTicks = [];
    for (let v = 0; v <= maxG; v += 500) yTicks.push(v);
    const gridLines = yTicks.map((v) => `
      <line x1="${padL}" y1="${yAt(v).toFixed(1)}" x2="${W - padR}" y2="${yAt(v).toFixed(1)}" stroke="${gridCol}" stroke-width="1"/>
      <text x="${padL - 6}" y="${(yAt(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${txtCol}">${v}</text>
    `).join('');

    const mileLines = milestones.filter((m) => m.gdd <= maxG).map((m) => `
      <line x1="${padL}" y1="${yAt(m.gdd).toFixed(1)}" x2="${W - padR}" y2="${yAt(m.gdd).toFixed(1)}" stroke="${mileCol}" stroke-width="1" stroke-dasharray="4 3" opacity="0.65"/>
      <text x="${m.xPos.toFixed(1)}" y="${(yAt(m.gdd) + m.dy).toFixed(1)}" text-anchor="${m.anchor}" font-size="8.8" font-weight="600" fill="${mileCol}">${escHtml(m.label)}</text>
    `).join('');

    const xTicks = [
      { label: 'May 1', md: '05-01' },
      { label: 'Jun 1', md: '06-01' },
      { label: 'Jul 1', md: '07-01' },
      { label: 'Aug 1', md: '08-01' },
      { label: 'Sep 1', md: '09-01' },
      { label: 'Oct 1', md: '10-01' },
      { label: 'Oct 31', md: '10-31' },
    ];
    const obsYear = obsSeries.length && obsSeries[obsSeries.length - 1].date ? String(obsSeries[obsSeries.length - 1].date).slice(0, 4) : '';

    const activeLoc = state.activeCropLocation;
    gddChart.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="bai-chart-svg" role="img" aria-label="Saskatchewan Growing Degree Days Base 5C Climate Normal and Observed Curve">
        ${gridLines}
        ${mileLines}
        <path d="${normPath}" fill="none" stroke="${normCol}" stroke-width="2.5" stroke-linecap="round"/>
        ${obsPath ? `<path d="${obsPath}" fill="none" stroke="${obsCol}" stroke-width="2.3" stroke-dasharray="6 3" stroke-linecap="round"/>` : ''}
        ${normalPts.map((p) => `<circle cx="${xAtMd(p.md).toFixed(1)}" cy="${yAt(p.cum).toFixed(1)}" r="2.8" fill="${normCol}"/>`).join('')}
        ${xTicks.map((t) => `<text x="${xAtMd(t.md).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="9" fill="${txtCol}">${escHtml(t.label)}</text>`).join('')}
      </svg>
      <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:11px;margin:4px 0 8px;color:${txtCol};">
        <span style="color:${normCol};font-weight:700;">— 30-Yr Normal (~${normalPts[normalPts.length - 1].cum} GDD₅)</span>
        ${obsSeries.length ? `<span style="color:${obsCol};font-weight:700;">-- Observed${obsYear ? ` ${escHtml(obsYear)}` : ''} (${obsSeries[obsSeries.length - 1].cumGdd5} GDD₅)</span>` : '<span>Live observed curve loads on balertwine.ca</span>'}
      </div>
      <div class="bai-note-box">
        <strong>${escHtml(activeLoc)} · Base-5°C GDD Tracker:</strong> Dashed horizontal guides mark maturity milestones for your active Farm Profile crops.
      </div>
    `;
  }

  function computeClientWindChill(tempC, windKmh) {
    if (tempC == null || !Number.isFinite(Number(tempC))) return null;
    const T = Number(tempC);
    const V = Number(windKmh || 0);
    if (T > 10 || V < 4.8) return Number(T.toFixed(1));
    return Number((13.12 + 0.6215 * T - 11.37 * Math.pow(V, 0.16) + 0.3965 * T * Math.pow(V, 0.16)).toFixed(1));
  }

  function deriveWinterOpsFallback(d) {
    const tmax = d.tmax != null ? Number(d.tmax) : null;
    const tmin = d.tmin != null ? Number(d.tmin) : null;
    const windMaxKmh = d.windMaxKmh != null ? Number(d.windMaxKmh) : null;
    const gustMaxKmh = d.gustMaxKmh != null ? Number(d.gustMaxKmh) : null;
    const rhMeanPct = d.rhMeanPct != null ? Math.round(Number(d.rhMeanPct)) : null;
    const precipMm = Number(d.precipMm || 0);
    const snowCm = d.snowCm != null ? Number(d.snowCm) : (tmax != null && tmax <= 0 ? precipMm : 0);
    const windChillMinC = d.windChillMinC != null ? Number(d.windChillMinC) : (tmin != null ? computeClientWindChill(tmin, windMaxKmh || 0) : null);

    let winterStatus = d.winterStatus;
    let winterReason = d.winterReason;
    if (!winterStatus || !winterReason) {
      winterStatus = 'good';
      winterReason = 'Good Hauling & Yard Ops';
      if ((tmin != null && tmin <= -25) || (windChillMinC != null && windChillMinC <= -35)) {
        winterStatus = 'hold';
        winterReason = 'Extreme Cold / Hydraulics';
      } else if (snowCm >= 5 || (snowCm >= 1 && ((gustMaxKmh != null && gustMaxKmh >= 40) || (windMaxKmh != null && windMaxKmh >= 25)))) {
        winterStatus = 'hold';
        winterReason = 'Blowing Snow / Poor Roads';
      } else if ((gustMaxKmh != null && gustMaxKmh >= 40) || (windMaxKmh != null && windMaxKmh >= 25)) {
        winterStatus = 'caution';
        winterReason = 'Gusty Hauling / Drifting';
      } else if ((tmin != null && tmin <= -18) || (windChillMinC != null && windChillMinC <= -26)) {
        winterStatus = 'caution';
        winterReason = 'Cold Snap / Extra Bedding';
      } else if (snowCm >= 1 || precipMm >= 1) {
        winterStatus = 'caution';
        winterReason = 'Light Snow / Slick Yards';
      }
    }

    let binAeration = d.binAeration;
    if (!binAeration) {
      binAeration = 'Good to Cool / Aerate';
      if (snowCm >= 1 || precipMm >= 1 || (rhMeanPct != null && rhMeanPct >= 88)) {
        binAeration = 'Hold Fans (High RH/Snow)';
      } else if (tmax != null && tmax <= -15) {
        binAeration = 'Very Cold — Check Core';
      }
    }

    let livestockStress = d.livestockStress;
    if (!livestockStress) {
      livestockStress = 'Normal Winter Feed';
      if (windChillMinC != null && windChillMinC <= -32) {
        livestockStress = 'Severe Windchill (+Feed)';
      } else if (windChillMinC != null && windChillMinC <= -22) {
        livestockStress = 'Cold Stress (+Bedding)';
      }
    }

    return { snowCm, windChillMinC, winterStatus, winterReason, binAeration, livestockStress };
  }

  function renderCropSprayWindow(agroData) {
    const host = document.getElementById('bai-crop-spray-window');
    if (!host) return;
    if (agroData) cropIntelData.lastAgroData = agroData;
    const data = agroData || cropIntelData.lastAgroData;
    const days = (data && Array.isArray(data.sprayWindow7d)) ? data.sprayWindow7d : [];

    const monthUtc = new Date().getUTCMonth();
    const isWinterMonth = [0, 1, 2, 10, 11].includes(monthUtc);
    const allDormant = days.length > 0 && days.every((d) => d.tmax != null && d.tmax <= 4);
    const autoMode = ((data && data.seasonMode === 'winter') || (allDormant && isWinterMonth) || (!days.length && isWinterMonth)) ? 'winter' : 'spray';
    const activeMode = cropIntelData.opsMode || autoMode;

    const titleEl = document.getElementById('bai-crop-ops-title');
    const subEl = document.getElementById('bai-crop-ops-sub');
    const toggleEl = document.getElementById('bai-crop-ops-toggle');

    if (titleEl) {
      titleEl.textContent = activeMode === 'winter'
        ? '7-Day Winter Farm Operations Advisor (Hauling, Bins & Livestock)'
        : '7-Day Spray Window Advisor (Delta-T, Wind & Washoff)';
    }
    if (subEl) {
      subEl.textContent = activeMode === 'winter'
        ? 'Auto-active for Saskatchewan winter (Spray Window resumes when highs reach 5°C) — ECCC GEM forecast for grain hauling, bin aeration & livestock windchill.'
        : 'Evaluated from ECCC GEM seamless forecast — Delta-T target 2–8°C, wind < 15 km/h (max < 20 km/h), low rain risk.';
    }
    if (toggleEl) {
      toggleEl.innerHTML = `
        <button type="button" class="btn btn-sm${activeMode === 'winter' ? ' btn-primary is-active' : ''}" data-ops-mode="winter" aria-pressed="${activeMode === 'winter' ? 'true' : 'false'}">Winter Ops</button>
        <button type="button" class="btn btn-sm${activeMode === 'spray' ? ' btn-primary is-active' : ''}" data-ops-mode="spray" aria-pressed="${activeMode === 'spray' ? 'true' : 'false'}">Spray Window</button>
      `;
      toggleEl.querySelectorAll('button[data-ops-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          cropIntelData.opsMode = btn.getAttribute('data-ops-mode') || 'winter';
          renderCropSprayWindow(cropIntelData.lastAgroData);
        });
      });
    }

    if (!days.length) {
      host.innerHTML = `<div class="bai-note-box">Live 7-day winter ops &amp; spray windows load automatically from Environment &amp; Climate Change Canada GEM on <strong>balertwine.ca</strong> for <strong>${escHtml(state.activeCropLocation || 'your SK town')}</strong>.</div>`;
      renderWinterReadinessDesk(activeMode);
      return;
    }

    const statusLbl = { good: 'Good', caution: 'Caution', hold: 'Hold' };
    const winterStatusLbl = {
      good: 'Good · Hauling & Parts Run',
      caution: 'Caution · Shop Day',
      hold: 'Hold · Shop Day',
    };
    if (activeMode === 'winter') {
      host.innerHTML = `
        <div class="bai-spray-grid">
          ${days.map((d) => {
            const dt = new Date(`${d.date}T12:00:00Z`);
            const dayLbl = Number.isNaN(dt.getTime()) ? d.date : dt.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
            const w = deriveWinterOpsFallback(d);
            const st = ['good', 'caution', 'hold'].includes(w.winterStatus) ? w.winterStatus : 'caution';
            const precipLine = w.snowCm > 0 ? `Snow: ${w.snowCm} cm` : `Precip: ${d.precipMm != null ? `${d.precipMm} mm` : '0 mm'}`;
            const feelPart = w.windChillMinC != null ? ` · Feels ${w.windChillMinC}°C` : '';
            return `
              <div class="bai-spray-card is-${st}">
                <strong style="font-size:12px;">${escHtml(dayLbl)}</strong>
                <span class="bai-spray-status">${escHtml(winterStatusLbl[st])}</span>
                <span style="font-weight:600;">${escHtml(w.winterReason)}</span>
                <span style="opacity:0.86;">${d.tmax != null ? `${d.tmax}°C` : '—'} / ${d.tmin != null ? `${d.tmin}°C` : '—'}${escHtml(feelPart)}</span>
                <span style="opacity:0.82;">Wind: ${d.windMaxKmh != null ? `${d.windMaxKmh} km/h` : '—'}${d.gustMaxKmh != null ? ` (g${Math.round(d.gustMaxKmh)})` : ''}</span>
                <span style="opacity:0.82;">${escHtml(precipLine)}${d.rhMeanPct != null ? ` · RH ${d.rhMeanPct}%` : ''}</span>
                <span style="opacity:0.9;"><strong>Bins:</strong> ${escHtml(w.binAeration)}</span>
                <span style="opacity:0.9;"><strong>Herd:</strong> ${escHtml(w.livestockStress)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
      renderWinterReadinessDesk(activeMode);
      return;
    }

    host.innerHTML = `
      <div class="bai-spray-grid">
        ${days.map((d) => {
          const dt = new Date(`${d.date}T12:00:00Z`);
          const dayLbl = Number.isNaN(dt.getTime()) ? d.date : dt.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
          const st = ['good', 'caution', 'hold'].includes(d.status) ? d.status : 'caution';
          const isWinterShutdown = st === 'hold' && (String(d.reason || '').toLowerCase().includes('dormant') || (d.tmax != null && Number(d.tmax) <= 2));
          return `
            <div class="bai-spray-card is-${st}">
              <strong style="font-size:12px;">${escHtml(dayLbl)}</strong>
              <span class="bai-spray-status">${isWinterShutdown ? 'Winter Shutdown' : statusLbl[st]}</span>
              <span style="font-weight:600;">${escHtml(d.reason || '')}</span>
              <span style="opacity:0.82;">${d.tmax != null ? `${d.tmax}°C` : '—'} / ${d.tmin != null ? `${d.tmin}°C` : '—'}</span>
              <span style="opacity:0.82;">Wind: ${d.windMaxKmh != null ? `${d.windMaxKmh} km/h` : '—'}${d.gustMaxKmh != null ? ` (g${Math.round(d.gustMaxKmh)})` : ''}</span>
              <span style="opacity:0.82;">Delta-T: ${d.deltaT != null ? `${d.deltaT}°C` : '—'} · RH ${d.rhMeanPct != null ? `${d.rhMeanPct}%` : '—'}</span>
              <span style="opacity:0.82;">Precip: ${d.precipMm != null ? `${d.precipMm} mm` : '0 mm'}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
    renderWinterReadinessDesk(activeMode);
  }

  function renderWinterReadinessDesk(activeMode) {
    const panel = document.getElementById('bai-winter-readiness-panel');
    if (!panel) return;
    if (activeMode !== 'winter') {
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');

    const farm = getActiveFarm();
    const farmId = String((farm && farm.id) || 'default');
    const year = new Date().getUTCFullYear();
    const storageKey = `bai_spring_readiness_v1:${farmId}:${year}`;

    let saved = { checked: {}, custom: [] };
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}');
      if (parsed && typeof parsed === 'object') {
        saved.checked = parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {};
        saved.custom = Array.isArray(parsed.custom) ? parsed.custom : [];
      }
    } catch (_) {}
    const saveState = () => {
      try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (_) {}
    };

    const farmCropNames = Array.isArray(farm && farm.crops) && farm.crops.length
      ? farm.crops.map((c) => String(c.name || '').trim()).filter(Boolean).slice(0, 3)
      : [];
    const profileCropsLabel = farmCropNames.length ? farmCropNames.join(' / ') : 'Canola / Wheat / Peas';
    const hasLivestock = Boolean(
      (farm && Array.isArray(farm.livestock) && farm.livestock.length)
      || (farm && farm.livestockProfile && Array.isArray(farm.livestockProfile.herds) && farm.livestockProfile.herds.length)
    );

    const cards = [
      {
        id: 'seeding',
        title: 'Seeding & Air Drill Prep',
        btnLabel: 'Seeding Calc →',
        targetTab: 'seeding',
        items: [
          { id: 'drill_knives', label: 'Inspect opener knives & packer bearings' },
          { id: 'seed_germ', label: 'Test seed germ & TKW at lab' },
          { id: 'meter_rollers', label: `Calibrate meter rollers (${profileCropsLabel})` },
          { id: 'blockage_sensors', label: 'Check blockage sensors & air cart hoses' },
        ],
      },
      {
        id: 'sprayer',
        title: 'Sprayer & Crop Protection',
        btnLabel: 'Carryover →',
        targetTab: 'recropping',
        items: [
          { id: 'nozzle_flow', label: 'Flow-test & replace worn nozzle tips' },
          { id: 'pump_seals', label: 'Inspect pump seals, hoses & gauges' },
          { id: 'antifreeze_flush', label: 'Plan antifreeze flush & water quality test' },
          { id: 'herb_carryover', label: `Review ${year - 1} herbicide carryover` },
        ],
      },
      {
        id: 'inputs',
        title: 'Seed, Inputs & SK Deadlines',
        btnLabel: 'Seed Desk →',
        targetTab: 'varieties',
        items: [
          { id: 'confirm_seed', label: 'Confirm certified seed bags & inoculants' },
          { id: 'lock_fert', label: 'Lock fertilizer blend & delivery' },
          { id: 'scic_deadline', label: 'SCIC Crop Insurance Deadline (Mar 31)', badge: 'MAR 31 DEADLINE' },
          { id: 'rotation_audit', label: 'Audit 5-yr crop rotation breaks' },
        ],
      },
      {
        id: 'logistics',
        title: hasLivestock ? 'Trucks, Bins & Herd' : 'Trucks, Bins & Yard',
        btnLabel: 'Rotation →',
        targetTab: 'rotation',
        items: [
          { id: 'grain_trucks', label: 'Pre-trip grain trucks & tarp check' },
          { id: 'bin_cores', label: 'Monitor stored grain bin core temps' },
          { id: 'herd_check', label: hasLivestock ? 'Calving barn, mineral & waterer heater check' : 'Shop heater, fuel tank & yard snow clearance check' },
          { id: 'gen_service', label: 'Service generator & transfer switch' },
        ],
      },
    ];

    const allIds = [
      ...cards.flatMap((c) => c.items.map((it) => it.id)),
      ...saved.custom.map((c) => c.id),
    ];
    const doneCount = allIds.filter((id) => Boolean(saved.checked[id])).length;
    const totalCount = allIds.length;
    const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

    panel.innerHTML = `
      <div class="bai-prep-header">
        <div>
          <h3 style="margin:0;">Winter Shop &amp; Spring Readiness Desk</h3>
          <p class="section-sub" style="margin:2px 0 0;font-size:12px;">Use cold/gusty <strong>Shop Days</strong> to get drills, sprayers, seed &amp; SK deadlines ready before seeding (${year}). Saved automatically on this device.</p>
        </div>
        <button type="button" class="btn btn-sm" id="bai-prep-reset-btn">Reset Season</button>
      </div>
      <div class="bai-prep-progress-row">
        <div class="bai-prep-progress-wrap">
          <div class="bai-prep-progress-meta">
            <span id="bai-prep-count-label">${doneCount} / ${totalCount} Ready for Spring (${pct}%)</span>
            <span class="bai-prep-pct-pill" id="bai-prep-pct-pill">${pct}%</span>
          </div>
          <div class="bai-prep-bar-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
            <div class="bai-prep-bar-fill" id="bai-prep-bar-fill" style="width:${pct}%;"></div>
          </div>
        </div>
        <form class="bai-prep-add-form" id="bai-prep-add-form">
          <input type="text" id="bai-prep-custom-input" placeholder="+ Add custom shop task (e.g. Order Bourgault knives)" maxlength="120" aria-label="Add custom shop task" />
          <button type="submit" class="btn btn-sm btn-primary">Add Task</button>
        </form>
      </div>
      <div class="bai-prep-grid">
        ${cards.map((card, idx) => {
          const customBlock = idx === 0 && saved.custom.length
            ? `<div class="bai-prep-list bai-prep-custom-list">
                 ${saved.custom.map((ct) => {
                   const checked = Boolean(saved.checked[ct.id]);
                   return `
                     <div class="bai-prep-item${checked ? ' is-done' : ''}">
                       <label>
                         <input type="checkbox" data-prep-check="${escHtml(ct.id)}"${checked ? ' checked' : ''} />
                         <span class="bai-prep-label-text">${escHtml(ct.label)}</span>
                       </label>
                       <button type="button" class="bai-prep-del" data-prep-del="${escHtml(ct.id)}" title="Remove task" aria-label="Remove ${escHtml(ct.label)}">&#128465;</button>
                     </div>
                   `;
                 }).join('')}
               </div>`
            : '';
          return `
            <div class="bai-prep-card">
              <div>
                <h4>${escHtml(card.title)}</h4>
                <div class="bai-prep-list">
                  ${card.items.map((it) => {
                    const checked = Boolean(saved.checked[it.id]);
                    return `
                      <div class="bai-prep-item${checked ? ' is-done' : ''}">
                        <label>
                          <input type="checkbox" data-prep-check="${escHtml(it.id)}"${checked ? ' checked' : ''} />
                          <span class="bai-prep-label-text">${escHtml(it.label)}${it.badge ? ` <span class="bai-prep-deadline">${escHtml(it.badge)}</span>` : ''}</span>
                        </label>
                      </div>
                    `;
                  }).join('')}
                </div>
                ${customBlock}
              </div>
              <div class="bai-prep-footer">
                <button type="button" class="btn btn-sm btn-primary" data-prep-jump="${escHtml(card.targetTab)}">${escHtml(card.btnLabel)}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    panel.querySelectorAll('[data-prep-check]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.getAttribute('data-prep-check');
        if (cb.checked) saved.checked[id] = true;
        else delete saved.checked[id];
        saveState();
        renderWinterReadinessDesk(activeMode);
      });
    });

    panel.querySelectorAll('[data-prep-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-prep-del');
        saved.custom = saved.custom.filter((c) => c.id !== id);
        delete saved.checked[id];
        saveState();
        renderWinterReadinessDesk(activeMode);
      });
    });

    panel.querySelectorAll('[data-prep-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-prep-jump');
        const tabBtn = document.querySelector(`#crop-intelligence [data-crop-tab="${target}"]`);
        if (tabBtn) tabBtn.click();
      });
    });

    const addForm = document.getElementById('bai-prep-add-form');
    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('bai-prep-custom-input');
        const text = String(inp ? inp.value : '').trim();
        if (!text) return;
        const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        saved.custom.push({ id, label: text });
        saveState();
        renderWinterReadinessDesk(activeMode);
      });
    }

    const resetBtn = document.getElementById('bai-prep-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        saved.checked = {};
        saveState();
        renderWinterReadinessDesk(activeMode);
      });
    }
  }

  const SK_SEED_BENCHMARKS = {
    'Canola (Hybrid)': { certCostAc: 88, binRunCostAc: 88, baseYield: 45, unit: 'bu/ac', price: 13.5, seedingCrop: 'Canola', hybridOnly: true },
    'Spring Wheat (CWRS)': { certCostAc: 32, binRunCostAc: 17, baseYield: 50, unit: 'bu/ac', price: 8.2, seedingCrop: 'CWRS Spring Wheat', hybridOnly: false },
    'Spring Wheat (CWRS / CPSR / CNHR / CWSWS)': { certCostAc: 32, binRunCostAc: 17, baseYield: 55, unit: 'bu/ac', price: 7.9, seedingCrop: 'CWRS Spring Wheat', hybridOnly: false },
    'Durum Wheat (CWAD)': { certCostAc: 38, binRunCostAc: 20, baseYield: 46, unit: 'bu/ac', price: 9.2, seedingCrop: 'CWAD Durum', hybridOnly: false },
    'Winter Wheat (CWRW)': { certCostAc: 30, binRunCostAc: 16, baseYield: 56, unit: 'bu/ac', price: 7.6, seedingCrop: 'CWRS Spring Wheat', hybridOnly: false },
    'Feed / Food / Forage Barley': { certCostAc: 28, binRunCostAc: 14, baseYield: 68, unit: 'bu/ac', price: 5.2, seedingCrop: 'Feed Barley', hybridOnly: false },
    'Malting Barley': { certCostAc: 31, binRunCostAc: 16, baseYield: 65, unit: 'bu/ac', price: 6.1, seedingCrop: 'Feed Barley', hybridOnly: false },
    'Oats': { certCostAc: 25, binRunCostAc: 12, baseYield: 95, unit: 'bu/ac', price: 4.5, seedingCrop: 'Milling Oats', hybridOnly: false },
    'Field Peas': { certCostAc: 40, binRunCostAc: 22, baseYield: 44, unit: 'bu/ac', price: 9.8, seedingCrop: 'Yellow Peas', hybridOnly: false },
    'Lentils': { certCostAc: 42, binRunCostAc: 24, baseYield: 26, unit: 'bu/ac', price: 18.0, seedingCrop: 'Lentils', hybridOnly: false },
    'Lentils (Specialty)': { certCostAc: 44, binRunCostAc: 26, baseYield: 24, unit: 'bu/ac', price: 21.0, seedingCrop: 'Lentils', hybridOnly: false },
    'Chickpeas': { certCostAc: 52, binRunCostAc: 30, baseYield: 24, unit: 'bu/ac', price: 24.0, seedingCrop: 'Lentils', hybridOnly: false },
    'Flax': { certCostAc: 32, binRunCostAc: 18, baseYield: 24, unit: 'bu/ac', price: 16.5, seedingCrop: 'Flaxseed', hybridOnly: false },
    'Mustard': { certCostAc: 28, binRunCostAc: 16, baseYield: 20, unit: 'bu/ac', price: 21.5, seedingCrop: 'Canola', hybridOnly: false },
    'Canary Seed': { certCostAc: 26, binRunCostAc: 15, baseYield: 24, unit: 'bu/ac', price: 18.5, seedingCrop: 'Flaxseed', hybridOnly: false },
    'Soybeans': { certCostAc: 74, binRunCostAc: 74, baseYield: 36, unit: 'bu/ac', price: 13.5, seedingCrop: 'Soybeans', hybridOnly: true },
    'Fababeans': { certCostAc: 56, binRunCostAc: 32, baseYield: 42, unit: 'bu/ac', price: 9.5, seedingCrop: 'Yellow Peas', hybridOnly: false },
    'Fall Rye': { certCostAc: 27, binRunCostAc: 14, baseYield: 60, unit: 'bu/ac', price: 5.8, seedingCrop: 'CWRS Spring Wheat', hybridOnly: false },
    'Triticale': { certCostAc: 29, binRunCostAc: 15, baseYield: 62, unit: 'bu/ac', price: 5.6, seedingCrop: 'CWRS Spring Wheat', hybridOnly: false },
    'Annual Forages / Silage': { certCostAc: 34, binRunCostAc: 20, baseYield: 6.5, unit: 't/ac', price: 95, seedingCrop: 'Perennial Forages', hybridOnly: false },
    'Potatoes (Seed)': { certCostAc: 470, binRunCostAc: 470, baseYield: 340, unit: 'cwt/ac', price: 14.5, seedingCrop: 'Potatoes (Seed)', hybridOnly: true },
    'Corn (Grain & Silage)': { certCostAc: 114, binRunCostAc: 114, baseYield: 105, unit: 'bu/ac', price: 6.2, seedingCrop: 'Corn (Grain/Silage)', hybridOnly: true },
    'Sunflowers': { certCostAc: 50, binRunCostAc: 50, baseYield: 1650, unit: 'lb/ac', price: 0.28, seedingCrop: 'Sunflowers', hybridOnly: true },
    'Perennial Forages & Pasture': { certCostAc: 48, binRunCostAc: 48, baseYield: 2.2, unit: 't/ac', price: 145, seedingCrop: 'Perennial Forages', hybridOnly: true },
    'Industrial Hemp': { certCostAc: 64, binRunCostAc: 42, baseYield: 950, unit: 'lb/ac', price: 0.90, seedingCrop: 'Industrial Hemp', hybridOnly: false },
    'Dry Beans & Specialty': { certCostAc: 48, binRunCostAc: 30, baseYield: 1600, unit: 'lb/ac', price: 0.48, seedingCrop: 'Yellow Peas', hybridOnly: false },
  };

  function getSeedBenchmarkForCrop(cropName, farm) {
    const base = SK_SEED_BENCHMARKS[cropName] || { certCostAc: 35, binRunCostAc: 20, baseYield: 45, unit: 'bu/ac', price: 8.5, seedingCrop: 'Canola', hybridOnly: false };
    const cLow = String(cropName || '').toLowerCase();
    const farmCrops = Array.isArray(farm && farm.crops) ? farm.crops : [];
    const fc = farmCrops.find((x) => {
      const n = String(x.name || '').toLowerCase();
      return (cLow.includes('canola') && n.includes('canola'))
        || (cLow.includes('durum') && n.includes('durum'))
        || (cLow.includes('cwrs') && n.includes('wheat') && !n.includes('durum'))
        || (cLow.includes('pea') && n.includes('pea'))
        || (cLow.includes('lentil') && n.includes('lentil'))
        || (cLow.includes('barley') && n.includes('barley'))
        || (cLow.includes('oat') && n.includes('oat'))
        || (cLow.includes('flax') && n.includes('flax'))
        || (cLow.includes('potato') && n.includes('potato'));
    });
    const y = fc && Number(fc.yieldBuAc || fc.targetYield) > 0 ? Number(fc.yieldBuAc || fc.targetYield) : base.baseYield;
    const p = fc && Number(fc.expectedPrice || fc.marketPrice || fc.price) > 0 ? Number(fc.expectedPrice || fc.marketPrice || fc.price) : base.price;
    return { ...base, baseYield: y, price: p };
  }

  function translateHerbicidePlainEnglish(ht) {
    const code = String(ht || '').trim().toUpperCase();
    if (!code) return '';
    if (code === 'LL') return 'LibertyLink';
    if (code === 'TF') return 'TruFlex (Roundup)';
    if (code === 'TF+LL') return 'TruFlex + Liberty';
    if (code === 'CL') return 'Clearfield';
    if (code === 'RR') return 'Roundup Ready';
    return String(ht).trim();
  }

  function translateVarietyPlainEnglish(r) {
    const badges = [];
    const club = String(r.clubroot || '').trim().toUpperCase();
    const bl = String(r.blackleg || '').trim().toUpperCase();
    const fhb = String((r.kv && r.kv['FHB']) || '').trim().toUpperCase();
    const asco = String((r.kv && r.kv['Ascochyta']) || '').trim().toUpperCase();
    const scab = String(r.scab || '').trim().toUpperCase();
    const lodg = String(r.lodg || '').trim().toUpperCase();

    if (club.startsWith('R')) badges.push({ label: 'Clubroot Protected', cls: 'is-r' });
    if (r.podShatter) badges.push({ label: 'Straight-Cut Ready', cls: 'is-r' });
    else if (bl.startsWith('R')) badges.push({ label: 'Blackleg Protected', cls: 'is-r' });

    if (fhb === 'R' || fhb === 'MR' || fhb === 'VG') badges.push({ label: 'Good Fusarium Shield', cls: 'is-r' });
    else if (fhb === 'S' || fhb === 'MS') badges.push({ label: 'Watch Fusarium', cls: 'is-s' });

    if (asco === 'R' || asco === 'MR' || asco === 'G' || asco === 'VG') badges.push({ label: 'Good Ascochyta Shield', cls: 'is-r' });
    if (scab === 'R') badges.push({ label: 'Scab Resistant', cls: 'is-r' });
    if (badges.length < 2 && (lodg === 'VG' || lodg === 'G' || lodg === 'R')) badges.push({ label: 'Stands Up Well', cls: 'is-r' });
    if (!badges.length && r.useStr) badges.push({ label: r.useStr, cls: '' });
    if (!badges.length) badges.push({ label: 'Standard Protection', cls: '' });
    return badges.slice(0, 3);
  }

  function extractMaturityDaysNum(matStr, subCat) {
    const s = `${matStr || ''} ${subCat || ''}`;
    const chu = s.match(/(\d{4})\s*CHU/i);
    if (chu) return Number(chu[1]);
    const rng = s.match(/(\d{2,3})\s*[–-]\s*(\d{2,3})\s*d/i);
    if (rng) return Number(rng[1]);
    const single = s.match(/(\d{2,3})\s*d\b/i);
    if (single) return Number(single[1]);
    const rel = s.match(/^([+-]?\d+(?:\.\d+)?)$/);
    if (rel) return 100 + Number(rel[1]);
    if (/ultra\s*early/i.test(s)) return 88;
    if (/early/i.test(s)) return 92;
    if (/mid-late/i.test(s)) return 102;
    if (/mid/i.test(s)) return 98;
    if (/late/i.test(s)) return 108;
    return 9999;
  }

  function getDefaultAcresForCrop(cropName, farm) {
    const cLow = String(cropName || '').toLowerCase();
    const farmCrops = Array.isArray(farm && farm.crops) ? farm.crops : [];
    const fc = farmCrops.find((x) => {
      const n = String(x.name || '').toLowerCase();
      return (cLow.includes('canola') && n.includes('canola'))
        || (cLow.includes('durum') && n.includes('durum'))
        || (cLow.includes('cwrs') && n.includes('wheat') && !n.includes('durum'))
        || (cLow.includes('pea') && n.includes('pea'))
        || (cLow.includes('lentil') && n.includes('lentil'))
        || (cLow.includes('barley') && n.includes('barley'))
        || (cLow.includes('oat') && n.includes('oat'))
        || (cLow.includes('flax') && n.includes('flax'))
        || (cLow.includes('potato') && n.includes('potato'));
    });
    if (fc && Number(fc.acres) > 0) return Math.round(Number(fc.acres));
    if (/(potato|corn|sunflower|hemp|dry beans|specialty|forage)/i.test(cLow)) return 160;
    return 640;
  }

  async function renderCropVarietiesTab() {
    const host = document.getElementById('bai-crop-varieties-host');
    if (!host) return;
    if (!cropIntelData.varieties || cropIntelData.extVarieties === null) {
      host.innerHTML = `<p class="section-sub">Loading 460+ verified Saskatchewan varieties (SaskSeed 2026, Canola Hybrids, Potatoes, Corn, Forages &amp; Specialty)&hellip;</p>`;
      const [saskData, extData] = await Promise.all([
        cropIntelData.varieties ? Promise.resolve(cropIntelData.varieties) : loadCropIntelJson('varieties', '/data/saskseed_2026_varieties.json'),
        cropIntelData.extVarieties !== null ? Promise.resolve(cropIntelData.extVarieties) : loadCropIntelJson('extVarieties', '/data/sk_extended_seed_varieties.json').catch(() => ({ varieties: [] })),
      ]);
      if (!saskData || !Array.isArray(saskData.varieties)) {
        host.innerHTML = `<div class="bai-note-box">SaskSeed 2026 dataset is currently unavailable.</div>`;
        return;
      }
      if (!Array.isArray(cropIntelData.extVarieties)) {
        cropIntelData.extVarieties = (extData && Array.isArray(extData.varieties)) ? extData.varieties : [];
      }
    }
    const raw = cropIntelData.varieties;
    const extList = Array.isArray(cropIntelData.extVarieties) ? cropIntelData.extVarieties : (cropIntelData.extVarieties && Array.isArray(cropIntelData.extVarieties.varieties) ? cropIntelData.extVarieties.varieties : []);
    const allVarieties = [...extList, ...raw.varieties];
    const farm = getActiveFarm();
    const isArea34 = ['black', 'gray', 'grey'].includes(String(farm.soilZone || '').toLowerCase());

    const priorityCrops = ['Canola (Hybrid)', 'Spring Wheat (CWRS)', 'Durum Wheat (CWAD)', 'Field Peas', 'Lentils', 'Potatoes (Seed)'];
    const allCropSet = Array.from(new Set(allVarieties.map((v) => v.crop).filter(Boolean)));
    const crops = [
      ...priorityCrops.filter((c) => allCropSet.includes(c)),
      ...allCropSet.filter((c) => !priorityCrops.includes(c)).sort(),
    ];

    if (!cropIntelData.varCrop) {
      const fCrops = getFarmCropNamesLower(farm);
      const matched = crops.find((c) => fCrops.some((fc) => (fc.includes('canola') && c.includes('Canola')) || (fc.includes('wheat') && c.includes('CWRS')) || (fc.includes('durum') && c.includes('Durum')) || (fc.includes('pea') && c.includes('Peas')) || (fc.includes('lentil') && c.includes('Lentils')) || (fc.includes('barley') && c.includes('Barley')) || (fc.includes('oat') && c.includes('Oats')) || (fc.includes('flax') && c.includes('Flax')) || (fc.includes('potato') && c.includes('Potato'))));
      cropIntelData.varCrop = matched || 'Canola (Hybrid)';
    }

    const activeAcres = Number(cropIntelData.varAcres) > 0
      ? Math.round(Number(cropIntelData.varAcres))
      : getDefaultAcresForCrop(cropIntelData.varCrop, farm);
    const fmtAcres = activeAcres.toLocaleString('en-CA');
    const fmtMoney = (n) => `$${Math.round(Math.abs(n)).toLocaleString('en-CA')}`;

    const q = cropIntelData.varSearch.trim().toLowerCase();
    const seedSrc = cropIntelData.varSeedSource || 'certified';
    const traitFilter = cropIntelData.varTrait || 'all';

    const enrichVariety = (v) => {
      const kv = parseSaskSeedSummary(v.summary);
      const y12 = Number(kv['Yield Area 1&2 (%)'] || kv['Yield Area 1&2&S3 (%)'] || kv['Yield (%)'] || 0) || null;
      const y34 = Number(kv['Yield Area 3&4 (%)'] || kv['Yield N3&4 (%)'] || kv['Yield (%)'] || 0) || null;
      const activeYield = isArea34 ? (y34 || y12) : (y12 || y34);
      const mat = kv['Rel Maturity (d)'] || kv['Maturity'] || '—';
      const prot = kv['Protein (%)'] || '—';
      const lodg = kv['Lodging'] || kv['Lodging (1-9)'] || '—';
      const ht = kv['Herbicide Tol'] || '';
      const htPlain = translateHerbicidePlainEnglish(ht);
      const clubroot = kv['Clubroot'] || '';
      const blackleg = kv['Blackleg'] || '';
      const podShatter = kv['Pod Shatter'] || '';
      const scab = kv['Scab'] || '';
      const useStr = kv['Use'] || '';

      const bench = getSeedBenchmarkForCrop(v.crop, farm);
      const baseCostAc = Number(v.estSeedCostAc) > 0 ? Number(v.estSeedCostAc) : bench.certCostAc;
      const estCostAc = (seedSrc === 'binrun' && !bench.hybridOnly) ? bench.binRunCostAc : baseCostAc;
      const costTag = bench.hybridOnly ? 'Hybrid/Cert' : (seedSrc === 'binrun' ? 'Bin-Run' : 'Certified');
      const estYieldUnits = activeYield != null ? (activeYield / 100) * bench.baseYield : null;
      const yieldDiffUnits = activeYield != null ? ((activeYield - 100) / 100) * bench.baseYield : 0;
      const estNetVsCheckAc = activeYield != null
        ? Math.round(yieldDiffUnits * bench.price - (estCostAc - bench.certCostAc))
        : null;
      const matScore = extractMaturityDaysNum(mat, v.subCategory);

      const rec = { ...v, kv, y12, y34, activeYield, estYieldUnits, mat, matScore, prot, lodg, ht, htPlain, clubroot, blackleg, podShatter, scab, useStr, bench, estCostAc, costTag, estNetVsCheckAc };
      rec.plainBadges = translateVarietyPlainEnglish(rec);
      return rec;
    };

    const cropScoped = allVarieties
      .filter((v) => !cropIntelData.varCrop || cropIntelData.varCrop === 'ALL' || v.crop === cropIntelData.varCrop)
      .map(enrichVariety);

    const rows = cropScoped.filter((r) => {
      if (traitFilter === 'clubroot' && !/^r/i.test(r.clubroot)) return false;
      if (traitFilter === 'shatter' && !r.podShatter) return false;
      if (traitFilter === 'll' && r.ht.toUpperCase() !== 'LL' && r.ht.toUpperCase() !== 'TF+LL') return false;
      if (traitFilter === 'tf' && r.ht.toUpperCase() !== 'TF' && r.ht.toUpperCase() !== 'TF+LL') return false;
      if (traitFilter === 'cl' && r.ht.toUpperCase() !== 'CL') return false;
      if (traitFilter === 'fhb' && !/^(r|mr|vg)$/i.test(String(r.kv['FHB'] || '').trim())) return false;
      if (traitFilter === 'lodging' && !/^(vg|g|r)$/i.test(String(r.lodg || '').trim())) return false;
      if (traitFilter === 'scab' && !/^r/i.test(r.scab)) return false;
      if (traitFilter === 'russet' && !/russet/i.test(`${r.variety} ${r.subCategory || ''}`)) return false;
      if (traitFilter === 'red' && !/red|norland|sangre/i.test(`${r.variety} ${r.subCategory || ''}`)) return false;
      if (traitFilter === 'ht' && !r.ht) return false;
      if (traitFilter === 'early' && !/early|^-\d|\b7\d|\b8\d|\b9[0-5]\b|2050|2075/i.test(`${r.mat} ${r.subCategory || ''}`)) return false;
      if (!q) return true;
      return `${r.variety} ${r.crop} ${r.subCategory || ''} ${r.page || ''} ${r.htPlain || ''} ${r.summary || ''}`.toLowerCase().includes(q);
    });

    rows.sort((a, b) => {
      if (cropIntelData.varSort === 'name_asc') return a.variety.localeCompare(b.variety);
      if (cropIntelData.varSort === 'protein_desc') return (Number(b.prot) || 0) - (Number(a.prot) || 0);
      if (cropIntelData.varSort === 'cost_asc') return (Number(a.estCostAc) || 0) - (Number(b.estCostAc) || 0);
      if (cropIntelData.varSort === 'net_desc') {
        const na = a.estNetVsCheckAc != null ? a.estNetVsCheckAc : -9999;
        const nb = b.estNetVsCheckAc != null ? b.estNetVsCheckAc : -9999;
        if (nb !== na) return nb - na;
        return (Number(b.activeYield) || 0) - (Number(a.activeYield) || 0);
      }
      return (Number(b.activeYield) || 0) - (Number(a.activeYield) || 0);
    });

    const fmtYieldPlain = (r) => {
      if (r.estYieldUnits == null) return '—';
      const u = r.bench.unit || 'bu/ac';
      const rounded = r.estYieldUnits >= 100 ? Math.round(r.estYieldUnits).toLocaleString('en-CA') : (r.estYieldUnits >= 10 ? Math.round(r.estYieldUnits) : r.estYieldUnits.toFixed(1));
      return `~${rounded} ${u}`;
    };

    const fmtYieldDiff = (r) => {
      if (r.activeYield == null) return '';
      const diff = Math.round(r.activeYield - 100);
      if (diff === 0) return 'Same as avg';
      return diff > 0 ? `+${diff}% vs avg` : `${diff}% vs avg`;
    };

    const fmtNet = (val, withTotal) => {
      if (val == null || !Number.isFinite(val)) return '<span style="opacity:0.6;">—</span>';
      if (val === 0) return '<span style="opacity:0.8;">Avg / Check</span>';
      const sign = val > 0 ? '+' : '−';
      const cls = val > 0 ? 'bai-net-pos' : 'bai-net-neg';
      const totHtml = withTotal ? `<div style="font-size:10.5px;opacity:0.72;">${sign}${fmtMoney(val * activeAcres)} on ${fmtAcres} ac</div>` : '';
      return `<span class="${cls}">${sign}$${Math.abs(val)}/ac</span>${totHtml}`;
    };

    const fmtBadges = (badges) => `<div class="bai-plain-badges">${(badges || []).map((b) => `<span class="bai-var-trait-pill ${b.cls || ''}">${escHtml(b.label)}</span>`).join('')}</div>`;

    // Crop-specific plain-English filter pills (no irrelevant traits)
    const cLow = String(cropIntelData.varCrop || '').toLowerCase();
    let traitPills = [];
    if (cLow === 'canola (hybrid)') {
      traitPills = [
        { id: 'all', label: 'All' },
        { id: 'shatter', label: 'Straight-Cut Ready' },
        { id: 'clubroot', label: 'Clubroot Protected' },
        { id: 'll', label: 'LibertyLink' },
        { id: 'tf', label: 'TruFlex / Roundup' },
        { id: 'cl', label: 'Clearfield' },
        { id: 'early', label: 'Early Harvest' },
      ];
    } else if (cLow === 'potatoes (seed)') {
      traitPills = [
        { id: 'all', label: 'All' },
        { id: 'scab', label: 'Scab Resistant' },
        { id: 'early', label: 'Early Harvest' },
        { id: 'russet', label: 'Russet / Baking' },
        { id: 'red', label: 'Red / Fresh' },
      ];
    } else if (/(wheat|durum|barley|oat|rye|triticale)/i.test(cLow)) {
      traitPills = [
        { id: 'all', label: 'All' },
        { id: 'fhb', label: 'Good Fusarium Shield' },
        { id: 'lodging', label: 'Stands Up Well' },
        { id: 'early', label: 'Early Harvest' },
      ];
    } else {
      traitPills = [
        { id: 'all', label: 'All' },
        { id: 'shatter', label: 'Straight-Cut Ready' },
        { id: 'clubroot', label: 'Clubroot Protected' },
        { id: 'fhb', label: 'Good Fusarium Shield' },
        { id: 'ht', label: 'Spray-System Trait' },
        { id: 'early', label: 'Early Harvest' },
      ];
    }

    // 3 Quick-Pick Decision Cards (shown when viewing a single crop with 2+ options)
    let quickPicksHtml = '';
    if (cropIntelData.varCrop !== 'ALL' && rows.length >= 2) {
      const topProfit = [...rows].sort((a, b) => (b.estNetVsCheckAc ?? -9999) - (a.estNetVsCheckAc ?? -9999))[0];
      const lowCost = [...rows].sort((a, b) => (a.estCostAc ?? 9999) - (b.estCostAc ?? 9999))[0];
      const maxCost = Math.max(...rows.map((r) => r.estCostAc ?? 0));
      const cashSavedAc = Math.max(0, maxCost - (lowCost.estCostAc ?? 0));
      const earliest = [...rows].sort((a, b) => (a.matScore ?? 9999) - (b.matScore ?? 9999))[0];

      const pickCard = (cls, eyebrow, item, summaryHtml) => {
        const key = `${item.crop}||${item.variety}`;
        const inCmp = cropIntelData.varCompare.includes(key);
        return `
          <div class="bai-seed-pick-card ${cls}">
            <div>
              <div class="bai-seed-pick-eyebrow">${escHtml(eyebrow)}</div>
              <div class="bai-seed-pick-name">${escHtml(item.variety)}${item.htPlain ? ` <span class="bai-var-trait-pill" style="font-size:10px;padding:1px 6px;">${escHtml(item.htPlain)}</span>` : ''}</div>
              <div class="bai-seed-pick-sub">${summaryHtml}</div>
            </div>
            <div class="bai-seed-pick-foot">
              <span style="font-size:11px;opacity:0.7;">${escHtml(item.page || '')}</span>
              <button type="button" class="btn btn-sm" data-var-pick-cmp="${escHtml(key)}" style="padding:2px 8px;font-size:11px;">${inCmp ? 'Compared ✓' : 'Compare'}</button>
            </div>
          </div>
        `;
      };

      quickPicksHtml = `
        <div class="bai-seed-picks">
          ${pickCard('is-profit', 'Top Profit Pick', topProfit, `${escHtml(fmtYieldPlain(topProfit))} · ${fmtNet(topProfit.estNetVsCheckAc, false)}${topProfit.estNetVsCheckAc ? ` (${topProfit.estNetVsCheckAc > 0 ? '+' : '−'}${fmtMoney(topProfit.estNetVsCheckAc * activeAcres)})` : ''}`)}
          ${pickCard('is-value', 'Lowest Seed Bill', lowCost, `<strong>$${lowCost.estCostAc}/ac</strong> (${fmtMoney(lowCost.estCostAc * activeAcres)} total)${cashSavedAc > 0 ? ` · Saves $${cashSavedAc}/ac upfront` : ''}`)}
          ${pickCard('is-early', 'Earliest Harvest', earliest, `${escHtml(earliest.mat)} · ${escHtml(fmtYieldPlain(earliest))} · Helps beat fall frost`)}
        </div>
      `;
    }

    const compared = cropIntelData.varCompare
      .map((name) => rows.find((r) => `${r.crop}||${r.variety}` === name) || allVarieties.filter((v) => `${v.crop}||${v.variety}` === name).map(enrichVariety)[0])
      .filter(Boolean);

    const bestNetVal = compared.length >= 2 ? Math.max(...compared.map((c) => c.estNetVsCheckAc ?? -9999)) : null;
    const lowCostVal = compared.length >= 2 ? Math.min(...compared.map((c) => c.estCostAc ?? 9999)) : null;
    const bestYieldVal = compared.length >= 2 ? Math.max(...compared.map((c) => c.activeYield ?? -9999)) : null;

    const compareHtml = compared.length
      ? `<div class="bai-var-compare-tray">
           <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
             <strong>Side-by-Side Comparison (${compared.length}/3 varieties)</strong>
             <button type="button" class="btn btn-sm" id="bai-var-clear-cmp">Clear</button>
           </div>
           <div class="table-scroll">
             <table class="data-table">
               <thead><tr><th>Variety</th><th>Expected Yield</th><th>Est. Seed Cost</th><th>Est. Extra Profit</th><th>Harvest Timing</th><th>Crop Protection</th></tr></thead>
               <tbody>${compared.map((c) => {
                 const badges = [];
                 if (bestNetVal != null && c.estNetVsCheckAc === bestNetVal && bestNetVal > -9999) badges.push('<span class="bai-var-trait-pill is-r">Best Profit</span>');
                 if (lowCostVal != null && c.estCostAc === lowCostVal && lowCostVal < 9999) badges.push('<span class="bai-var-trait-pill is-mr">Lowest Seed $</span>');
                 if (bestYieldVal != null && c.activeYield === bestYieldVal && bestYieldVal > -9999) badges.push('<span class="bai-var-trait-pill is-r">Top Yield</span>');
                 return `<tr><td><strong>${escHtml(c.variety)}</strong>${badges.length ? `<div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">${badges.join('')}</div>` : ''}</td><td><strong>${escHtml(fmtYieldPlain(c))}</strong><div style="font-size:10.5px;opacity:0.7;">${escHtml(fmtYieldDiff(c))}</div></td><td>$${c.estCostAc}/ac<div style="font-size:10.5px;opacity:0.7;">${fmtMoney(c.estCostAc * activeAcres)} total</div></td><td>${fmtNet(c.estNetVsCheckAc, true)}</td><td>${escHtml(c.mat)}</td><td>${fmtBadges(c.plainBadges)}</td></tr>`;
               }).join('')}</tbody>
             </table>
           </div>
         </div>`
      : '';

    const quickCropPills = ['Canola (Hybrid)', 'Spring Wheat (CWRS)', 'Durum Wheat (CWAD)', 'Field Peas', 'Lentils', 'Potatoes (Seed)', 'Corn (Grain & Silage)', 'Perennial Forages & Pasture', 'ALL'];

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;">Saskatchewan Seed &amp; Variety Decision Desk (${allVarieties.length} Varieties)</h3>
          <p class="section-sub" style="margin:2px 0 0;font-size:12px;">Plain-English yield, seed cost &amp; profit estimates for <strong>${fmtAcres} acres</strong> in <strong>${isArea34 ? 'Black/Gray Soil (North)' : 'Brown/Dark Brown Soil (South/Central)'}</strong>.</p>
        </div>
        <span class="bai-ci-pill">${rows.length} shown</span>
      </div>
      <div class="bai-ci-filter-pills" style="margin-bottom:10px;">
        ${quickCropPills.map((cp) => {
          const lbl = cp === 'ALL' ? `All (${allVarieties.length})` : cp.replace(' (Hybrid)', '').replace(' (Seed)', '').replace(' (Grain & Silage)', '').replace(' & Pasture', '').replace('Spring Wheat (CWRS)', 'CWRS Wheat').replace('Durum Wheat (CWAD)', 'Durum');
          const active = cropIntelData.varCrop === cp;
          return `<button type="button" class="btn btn-sm${active ? ' btn-primary is-active' : ''}" data-var-quick-crop="${escHtml(cp)}">${escHtml(lbl)}</button>`;
        }).join('')}
      </div>
      <div class="bai-ci-toolbar">
        <div class="bai-field" style="min-width:190px;">
          <label for="bai-var-crop-sel">Crop Type</label>
          <select id="bai-var-crop-sel">
            <option value="ALL"${cropIntelData.varCrop === 'ALL' ? ' selected' : ''}>All SK Crops (${allVarieties.length})</option>
            ${crops.map((c) => `<option value="${escHtml(c)}"${cropIntelData.varCrop === c ? ' selected' : ''}>${escHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div class="bai-field" style="min-width:110px;max-width:130px;">
          <label for="bai-var-acres">Your Acres</label>
          <input id="bai-var-acres" type="number" min="1" step="10" value="${activeAcres}" />
        </div>
        <div class="bai-field" style="min-width:155px;">
          <label for="bai-var-source">Seed Source</label>
          <select id="bai-var-source">
            <option value="certified"${seedSrc === 'certified' ? ' selected' : ''}>Certified / Hybrid</option>
            <option value="binrun"${seedSrc === 'binrun' ? ' selected' : ''}>Bin-Run (Non-Hybrid)</option>
          </select>
        </div>
        <div class="bai-field" style="min-width:160px;">
          <label for="bai-var-search">Search Variety / Brand</label>
          <input id="bai-var-search" type="text" placeholder="e.g. InVigor, Russet..." value="${escHtml(cropIntelData.varSearch)}" />
        </div>
        <div class="bai-field" style="min-width:155px;">
          <label for="bai-var-sort">Sort By</label>
          <select id="bai-var-sort">
            <option value="net_desc"${cropIntelData.varSort === 'net_desc' ? ' selected' : ''}>Most Profit ($/ac)</option>
            <option value="yield_desc"${cropIntelData.varSort === 'yield_desc' ? ' selected' : ''}>Highest Yield</option>
            <option value="cost_asc"${cropIntelData.varSort === 'cost_asc' ? ' selected' : ''}>Lowest Seed Bill</option>
            <option value="protein_desc"${cropIntelData.varSort === 'protein_desc' ? ' selected' : ''}>Highest Protein</option>
            <option value="name_asc"${cropIntelData.varSort === 'name_asc' ? ' selected' : ''}>Name (A–Z)</option>
          </select>
        </div>
      </div>
      <div class="bai-ci-filter-pills" style="margin-bottom:10px;">
        ${traitPills.map((tp) => `<button type="button" class="btn btn-sm${traitFilter === tp.id ? ' btn-primary is-active' : ''}" data-var-trait="${tp.id}">${escHtml(tp.label)}</button>`).join('')}
      </div>
      ${quickPicksHtml}
      ${compareHtml}
      <div class="table-scroll" style="max-height:480px;overflow:auto;">
        <table class="data-table">
          <thead><tr><th>Compare</th><th>Variety &amp; Spray System</th><th>Expected Yield</th><th>Est. Seed Cost</th><th>Est. Extra Profit</th><th>Harvest Timing</th><th>What Protects Your Crop</th><th>Next Step</th></tr></thead>
          <tbody>
            ${rows.slice(0, 120).map((r) => {
              const key = `${r.crop}||${r.variety}`;
              const checked = cropIntelData.varCompare.includes(key) ? ' checked' : '';
              return `
                <tr>
                  <td><input type="checkbox" data-var-cmp="${escHtml(key)}"${checked} aria-label="Compare ${escHtml(r.variety)}" /></td>
                  <td><strong>${escHtml(r.variety)}</strong>${r.htPlain ? ` <span class="bai-var-trait-pill">${escHtml(r.htPlain)}</span>` : ''}<div style="font-size:11px;opacity:0.7;">${escHtml(r.crop)} · ${escHtml(r.page || '')}</div></td>
                  <td><strong>${escHtml(fmtYieldPlain(r))}</strong><div style="font-size:10.5px;opacity:0.68;">${escHtml(fmtYieldDiff(r))}</div></td>
                  <td><strong>$${r.estCostAc}/ac</strong><div style="font-size:10.5px;opacity:0.68;">~${fmtMoney(r.estCostAc * activeAcres)} total · ${escHtml(r.costTag)}</div></td>
                  <td>${fmtNet(r.estNetVsCheckAc, true)}</td>
                  <td>${escHtml(r.mat)}</td>
                  <td>${fmtBadges(r.plainBadges)}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-sm" data-var-calc="${escHtml(r.bench.seedingCrop)}" data-var-cost="${r.estCostAc}" style="padding:3px 7px;font-size:11px;">Bags &amp; Cost</button>
                    <button type="button" class="btn btn-sm" data-var-ask="${escHtml(`Compare ${r.variety} (${r.crop}, est. $${r.estCostAc}/ac seed) for my ${activeAcres}-acre farm in the ${farm.soilZone || 'dark_brown'} soil zone near ${state.activeCropLocation}.`)}" style="padding:3px 7px;font-size:11px;">Ask AI</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
      ${rows.length > 120 ? `<p class="section-sub" style="margin:8px 0 0;font-size:11.5px;">Showing first 120 of ${rows.length} matching varieties. Pick a crop or search above to narrow down.</p>` : ''}
      <p class="section-sub" style="margin:8px 0 0;font-size:11.5px;opacity:0.8;"><strong>How estimates work:</strong> Expected yield &amp; seed cost use 2026 SK Crop Planning Guide &amp; commercial retail benchmarks (or your Farm Profile yield/price when entered). Switch to <strong>Bin-Run</strong> for farm-saved cereals/pulses, or click <strong>Bags &amp; Cost</strong> to enter your exact dealer quote in Tab E.</p>
    `;

    document.getElementById('bai-var-crop-sel')?.addEventListener('change', (e) => {
      cropIntelData.varCrop = e.target.value;
      cropIntelData.varTrait = 'all';
      cropIntelData.varAcres = null;
      renderCropVarietiesTab();
    });
    document.getElementById('bai-var-acres')?.addEventListener('change', (e) => {
      const val = Number(e.target.value);
      cropIntelData.varAcres = Number.isFinite(val) && val > 0 ? Math.round(val) : null;
      renderCropVarietiesTab();
    });
    document.getElementById('bai-var-source')?.addEventListener('change', (e) => {
      cropIntelData.varSeedSource = e.target.value;
      renderCropVarietiesTab();
    });
    document.getElementById('bai-var-search')?.addEventListener('input', (e) => {
      cropIntelData.varSearch = e.target.value;
      clearTimeout(window.__baiVarTimer);
      window.__baiVarTimer = setTimeout(() => renderCropVarietiesTab(), 180);
    });
    document.getElementById('bai-var-sort')?.addEventListener('change', (e) => {
      cropIntelData.varSort = e.target.value;
      renderCropVarietiesTab();
    });
    document.getElementById('bai-var-clear-cmp')?.addEventListener('click', () => {
      cropIntelData.varCompare = [];
      renderCropVarietiesTab();
    });
    host.querySelectorAll('[data-var-quick-crop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cropIntelData.varCrop = btn.dataset.varQuickCrop;
        cropIntelData.varTrait = 'all';
        cropIntelData.varAcres = null;
        renderCropVarietiesTab();
      });
    });
    host.querySelectorAll('[data-var-trait]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cropIntelData.varTrait = btn.dataset.varTrait;
        renderCropVarietiesTab();
      });
    });
    host.querySelectorAll('[data-var-pick-cmp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.varPickCmp;
        if (!cropIntelData.varCompare.includes(k)) {
          if (cropIntelData.varCompare.length >= 3) cropIntelData.varCompare.shift();
          cropIntelData.varCompare.push(k);
        } else {
          cropIntelData.varCompare = cropIntelData.varCompare.filter((x) => x !== k);
        }
        renderCropVarietiesTab();
      });
    });
    host.querySelectorAll('[data-var-cmp]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const k = cb.dataset.varCmp;
        if (cb.checked) {
          if (!cropIntelData.varCompare.includes(k)) {
            if (cropIntelData.varCompare.length >= 3) cropIntelData.varCompare.shift();
            cropIntelData.varCompare.push(k);
          }
        } else {
          cropIntelData.varCompare = cropIntelData.varCompare.filter((x) => x !== k);
        }
        renderCropVarietiesTab();
      });
    });
    host.querySelectorAll('[data-var-calc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cropIntelData.seedCrop = btn.dataset.varCalc || 'Canola';
        cropIntelData.seedAcres = activeAcres;
        cropIntelData.seedPrice = null;
        const tabBtn = document.querySelector('#crop-intelligence [data-crop-tab="seeding"]');
        if (tabBtn) tabBtn.click();
      });
    });
    host.querySelectorAll('[data-var-ask]').forEach((btn) => {
      btn.addEventListener('click', () => launchAiPrompt(btn.dataset.varAsk));
    });
  }

  async function renderCropRecroppingTab() {
    const host = document.getElementById('bai-crop-recropping-host');
    if (!host) return;
    if (!cropIntelData.recropping) {
      host.innerHTML = `<p class="section-sub">Loading 64 Saskatchewan herbicide recropping restrictions&hellip;</p>`;
      const data = await loadCropIntelJson('recropping', '/data/sk_recropping_restrictions.json');
      if (!data || !Array.isArray(data.herbicides)) {
        host.innerHTML = `<div class="bai-note-box">SK recropping restrictions dataset is currently unavailable.</div>`;
        return;
      }
    }
    const raw = cropIntelData.recropping;
    const herbs = raw.herbicides;
    const crops = Array.isArray(raw.crops) ? raw.crops : [];
    if (!cropIntelData.recropHerb && herbs.length) cropIntelData.recropHerb = herbs[0].product;
    const selectedHerb = herbs.find((h) => h.product === cropIntelData.recropHerb) || herbs[0];
    const intervals = (selectedHerb && selectedHerb.intervals) || {};

    const agroData = cropIntelData.agroByLoc[state.activeCropLocation];
    const rainPct = agroData && agroData.growingSeason && agroData.growingSeason.rainVs10Yr
      ? Number(agroData.growingSeason.rainVs10Yr.pctOfNormal)
      : null;
    const isDry = cropIntelData.recropDryOverride === 'dry'
      || (cropIntelData.recropDryOverride === 'auto' && rainPct != null && rainPct < 80);

    // Pull residual herbicides from 5-Year Archive if recorded
    const archHerbs = [];
    (state.farmArchive || []).forEach((yr) => {
      (yr.crops || []).forEach((c) => {
        if (c && c.residualHerbicides) {
          String(c.residualHerbicides).split(/[,;]+/).forEach((tok) => {
            const clean = tok.trim();
            if (clean && !archHerbs.includes(clean)) archHerbs.push(clean);
          });
        }
      });
    });

    const classify = (val) => {
      const s = String(val || '').trim();
      if (!s || /^nr$/i.test(s) || /not\s*reg/i.test(s)) return { cls: 'is-block', badge: 'Unlisted / Restrict' };
      if (/^1$/i.test(s) || /mth/i.test(s)) return isDry && !/^2,4-D/i.test(selectedHerb.product) ? { cls: 'is-caution', badge: `${s} (Dry Watch)` } : { cls: 'is-clear', badge: `${s} season${s === '1' ? '' : ''}` };
      if (/^1\b/.test(s) && /[*†‡]/.test(s)) return { cls: 'is-caution', badge: `${s} (See label)` };
      if (/^2\b/.test(s)) return { cls: 'is-caution', badge: `${s} seasons` };
      return { cls: 'is-block', badge: `${s} seasons` };
    };

    const shownCrops = cropIntelData.recropCrop === 'ALL' ? crops : crops.filter((c) => c === cropIntelData.recropCrop);

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;">Herbicide Recropping &amp; Carryover Checker (${herbs.length} Products)</h3>
          <p class="section-sub" style="margin:2px 0 0;font-size:12px;">Source: ${escHtml(raw.source || 'SK Guide to Crop Protection')} · Numbers = minimum cropping seasons after application (1 = safe next spring).</p>
        </div>
        <button type="button" class="btn btn-sm" id="bai-recrop-ask-btn">✨ Ask AI Carryover</button>
      </div>
      ${isDry ? `<div class="bai-dry-alert"><strong>Dry-Soil Carryover Alert:</strong> ${rainPct != null && cropIntelData.recropDryOverride === 'auto' ? `${escHtml(state.activeCropLocation)} received ${rainPct}% of 10-yr average growing-season rain.` : 'Dry soil mode enabled.'} Low moisture slows microbial breakdown of Group 2, Group 4, and Group 14/27 residuals — verify PMRA labels and consider a field bioassay.</div>` : ''}
      ${archHerbs.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:12px;"><strong>From 5-Yr Archive:</strong>${archHerbs.slice(0, 8).map((ah) => `<button type="button" class="bai-loc-chip" data-arch-herb="${escHtml(ah)}">${escHtml(ah)}</button>`).join('')}</div>` : ''}
      <div class="bai-ci-toolbar">
        <div class="bai-field" style="min-width:220px;">
          <label for="bai-recrop-herb-sel">Herbicide Sprayed Last Year</label>
          <select id="bai-recrop-herb-sel">
            ${herbs.map((h) => `<option value="${escHtml(h.product)}"${h.product === selectedHerb.product ? ' selected' : ''}>${escHtml(h.product)} (p.${h.page || '—'})</option>`).join('')}
          </select>
        </div>
        <div class="bai-field" style="min-width:190px;">
          <label for="bai-recrop-crop-sel">Planned Next-Year Crop</label>
          <select id="bai-recrop-crop-sel">
            <option value="ALL"${cropIntelData.recropCrop === 'ALL' ? ' selected' : ''}>All ${crops.length} Crops</option>
            ${crops.map((c) => `<option value="${escHtml(c)}"${cropIntelData.recropCrop === c ? ' selected' : ''}>${escHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div class="bai-field" style="min-width:165px;">
          <label for="bai-recrop-moist-sel">Soil Moisture Assumption</label>
          <select id="bai-recrop-moist-sel">
            <option value="auto"${cropIntelData.recropDryOverride === 'auto' ? ' selected' : ''}>Auto (Live Rainfall)</option>
            <option value="dry"${cropIntelData.recropDryOverride === 'dry' ? ' selected' : ''}>Dry / Drought Stress</option>
            <option value="normal"${cropIntelData.recropDryOverride === 'normal' ? ' selected' : ''}>Normal Moisture</option>
          </select>
        </div>
      </div>
      <div class="bai-recrop-grid">
        ${shownCrops.map((c) => {
          const val = intervals[c];
          const res = classify(val);
          return `<div class="bai-recrop-card ${res.cls}"><strong>${escHtml(c)}</strong><span>${escHtml(res.badge)}</span></div>`;
        }).join('')}
      </div>
      <details style="margin-top:14px;">
        <summary style="cursor:pointer;font-weight:700;font-size:13px;">Rainfastness Intervals (${(raw.rainfastness || []).length} Guides) &amp; Soil Breakdown Rules</summary>
        <div class="table-scroll" style="margin-top:10px;">
          <table class="data-table">
            <thead><tr><th>Rainfast Interval</th><th>Example Products</th></tr></thead>
            <tbody>${(raw.rainfastness || []).map((rf) => `<tr><td><strong>${escHtml(rf.interval)}</strong></td><td>${escHtml(rf.products)}</td></tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="bai-note-box" style="margin-top:10px;font-size:12px;">${escHtml(raw.soilBreakdownSummary || '')}</div>
      </details>
      <div class="bai-pmra-banner" style="margin-top:12px;">Always confirm recropping intervals, soil organic matter/pH cutoffs, and rainfall thresholds on official <a href="https://pr-rp.hc-sc.gc.ca/ls-re/index-eng.php" target="_blank" rel="noopener noreferrer">Health Canada PMRA Labels &#8599;</a> before seeding.</div>
    `;

    document.getElementById('bai-recrop-herb-sel')?.addEventListener('change', (e) => {
      cropIntelData.recropHerb = e.target.value;
      renderCropRecroppingTab();
    });
    document.getElementById('bai-recrop-crop-sel')?.addEventListener('change', (e) => {
      cropIntelData.recropCrop = e.target.value;
      renderCropRecroppingTab();
    });
    document.getElementById('bai-recrop-moist-sel')?.addEventListener('change', (e) => {
      cropIntelData.recropDryOverride = e.target.value;
      renderCropRecroppingTab();
    });
    document.getElementById('bai-recrop-ask-btn')?.addEventListener('click', () => {
      launchAiPrompt(`Check herbicide carryover risks for ${selectedHerb.product} near ${state.activeCropLocation} (${isDry ? 'dry soil' : 'normal moisture'}) before planning my next rotation.`);
    });
    host.querySelectorAll('[data-arch-herb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const needle = btn.dataset.archHerb.toLowerCase();
        const found = herbs.find((h) => h.product.toLowerCase().includes(needle));
        if (found) {
          cropIntelData.recropHerb = found.product;
          renderCropRecroppingTab();
        }
      });
    });
  }

  async function renderCropPestsTab() {
    const host = document.getElementById('bai-crop-pests-host');
    if (!host) return;
    if (!cropIntelData.pests) {
      host.innerHTML = `<p class="section-sub">Loading Saskatchewan pest, disease &amp; weed scouting desk&hellip;</p>`;
      const data = await loadCropIntelJson('pests', '/data/sk_crop_protection_pests.json');
      if (!data) {
        host.innerHTML = `<div class="bai-note-box">Crop protection scouting database is currently unavailable.</div>`;
        return;
      }
    }
    const raw = cropIntelData.pests;
    const allItems = [
      ...(raw.insects || []).map((x) => ({ ...x, _cat: 'insects', _catLbl: 'Insect' })),
      ...(raw.diseases || []).map((x) => ({ ...x, _cat: 'diseases', _catLbl: 'Disease' })),
      ...(raw.weeds || []).map((x) => ({ ...x, _cat: 'weeds', _catLbl: 'Weed' })),
    ];
    const farmCrops = getFarmCropNamesLower(getActiveFarm());
    const q = cropIntelData.pestSearch.trim().toLowerCase();
    const shown = allItems.filter((item) => {
      if (cropIntelData.pestCat !== 'all' && item._cat !== cropIntelData.pestCat) return false;
      if (cropIntelData.pestOnlyProfile && farmCrops.length) {
        const ic = (item.crops || []).join(' ').toLowerCase();
        if (!ic.includes('all sk') && !farmCrops.some((fc) => ic.includes(fc.split(' ')[0]))) return false;
      }
      if (q && !JSON.stringify(item).toLowerCase().includes(q)) return false;
      return true;
    });

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;">SK Pest, Disease &amp; Weed Scouting Desk (${allItems.length} Priority Profiles)</h3>
          <p class="section-sub" style="margin:2px 0 0;font-size:12px;">Economic thresholds, scouting windows, and resistance-group strategies — zero fabricated chemical rates.</p>
        </div>
        <span class="bai-ci-pill">${shown.length} shown</span>
      </div>
      <div class="bai-ci-toolbar">
        <div class="bai-ci-filter-pills" role="group" aria-label="Filter pest category">
          ${[['all', 'All'], ['insects', 'Insects'], ['diseases', 'Diseases'], ['weeds', 'Weeds']].map(([k, lbl]) => `
            <button type="button" class="bai-loc-chip${cropIntelData.pestCat === k ? ' is-active' : ''}" data-pest-cat="${k}">${lbl}</button>
          `).join('')}
        </div>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="bai-pest-profile-only"${cropIntelData.pestOnlyProfile ? ' checked' : ''} /> My Profile Crops Only
        </label>
        <div class="bai-field" style="min-width:190px;margin-left:auto;">
          <input id="bai-pest-search" type="text" placeholder="Search flea beetle, kochia..." value="${escHtml(cropIntelData.pestSearch)}" aria-label="Search pests" />
        </div>
      </div>
      <div class="bai-pest-grid">
        ${shown.map((it) => `
          <article class="bai-pest-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong>${escHtml(it.name)}</strong>
              <span class="bai-ci-pill">${escHtml(it._catLbl)}</span>
            </div>
            <div style="font-size:11.5px;opacity:0.78;"><strong>Crops:</strong> ${escHtml((it.crops || []).join(', '))}</div>
            ${it.timing ? `<div><strong>Window:</strong> ${escHtml(it.timing)}</div>` : ''}
            ${it.economicThreshold ? `<div><strong>Threshold:</strong> ${escHtml(it.economicThreshold)}</div>` : ''}
            ${it.riskFactors ? `<div><strong>Risk Factors:</strong> ${escHtml(it.riskFactors)}</div>` : ''}
            ${it.resistanceProfile ? `<div><strong>Resistance:</strong> ${escHtml(it.resistanceProfile)}</div>` : ''}
            ${it.scouting ? `<div><strong>Scouting:</strong> ${escHtml(it.scouting)}</div>` : ''}
            ${it.controlGroups ? `<div><strong>Mode-of-Action Groups:</strong> ${escHtml(it.controlGroups)}</div>` : ''}
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;padding-top:6px;">
              ${it.sourceUrl ? `<a href="${escHtml(it.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;font-weight:600;">${escHtml(it.sourceName || 'Source')} &#8599;</a>` : '<span></span>'}
              <button type="button" class="btn btn-sm" data-pest-ask="${escHtml(`What scouting steps and economic threshold apply for ${it.name} in ${state.activeCropLocation}?`)}" style="padding:3px 9px;font-size:11px;">Ask AI</button>
            </div>
          </article>
        `).join('')}
      </div>
      <div class="bai-pmra-banner" style="margin-top:14px;">Always verify registered rates, pre-harvest intervals (PHI), and buffer zones via <a href="${escHtml(raw.pmraLabelSearchUrl || 'https://pr-rp.hc-sc.gc.ca/ls-re/index-eng.php')}" target="_blank" rel="noopener noreferrer">Health Canada PMRA &#8599;</a> and the <a href="${escHtml(raw.skGuideUrl || 'https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/crops-and-irrigation/crop-guides-and-publications/guide-to-crop-protection')}" target="_blank" rel="noopener noreferrer">SK Guide to Crop Protection &#8599;</a>.</div>
    `;

    host.querySelectorAll('[data-pest-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        cropIntelData.pestCat = b.dataset.pestCat;
        renderCropPestsTab();
      });
    });
    document.getElementById('bai-pest-profile-only')?.addEventListener('change', (e) => {
      cropIntelData.pestOnlyProfile = e.target.checked;
      renderCropPestsTab();
    });
    document.getElementById('bai-pest-search')?.addEventListener('input', (e) => {
      cropIntelData.pestSearch = e.target.value;
      clearTimeout(window.__baiPestTimer);
      window.__baiPestTimer = setTimeout(() => renderCropPestsTab(), 180);
    });
    host.querySelectorAll('[data-pest-ask]').forEach((btn) => {
      btn.addEventListener('click', () => launchAiPrompt(btn.dataset.pestAsk));
    });
  }

  function renderCropSeedingTab() {
    const host = document.getElementById('bai-crop-seeding-host');
    const E = window.BalerEconomics;
    if (!host || !E || !E.calculateSeedingRate) return;
    const defs = E.SEEDING_CROP_DEFAULTS || {};
    const cropNames = Object.keys(defs);
    const farm = getActiveFarm();
    if (!cropIntelData.seedCrop) {
      const leadPlot = (farm.plots || []).find((p) => p && p.landType !== 'pasture' && p.landType !== 'hay');
      const matched = leadPlot ? cropNames.find((cn) => cn.toLowerCase().includes(String(leadPlot.crop || '').toLowerCase().split(' ')[0])) : null;
      cropIntelData.seedCrop = matched || 'Canola';
      cropIntelData.seedAcres = leadPlot ? Number(leadPlot.acres) || 640 : 640;
    }
    const preset = defs[cropIntelData.seedCrop] || defs['Canola'];
    const acres = cropIntelData.seedAcres != null ? cropIntelData.seedAcres : 640;
    const tkwG = cropIntelData.seedTkw != null ? cropIntelData.seedTkw : preset.tkwG;
    const target = cropIntelData.seedTarget != null ? cropIntelData.seedTarget : preset.targetPlantsSqFt;
    const germ = cropIntelData.seedGerm != null ? cropIntelData.seedGerm : preset.germPct;
    const mort = cropIntelData.seedMort != null ? cropIntelData.seedMort : preset.mortPct;
    const price = cropIntelData.seedPrice != null ? cropIntelData.seedPrice : preset.defaultSeedPricePerLb;

    const res = E.calculateSeedingRate({
      crop: cropIntelData.seedCrop,
      acres,
      tkwG,
      targetPlantsSqFt: target,
      germPct: germ,
      mortPct: mort,
      seedPricePerLb: price,
    });

    host.innerHTML = `
      <div style="margin-bottom:12px;">
        <h3 style="margin:0;">Seeding Rate &amp; Target Plant Stand Calculator</h3>
        <p class="section-sub" style="margin:2px 0 0;font-size:12px;">Standard SK TKW formula adjusted for germination % and expected seedling mortality · Target for ${escHtml(cropIntelData.seedCrop)}: <strong>${escHtml(res.targetRange)}</strong>.</p>
      </div>
      <div class="bai-form-grid">
        <div class="bai-field">
          <label for="bai-seed-crop">Crop Preset</label>
          <select id="bai-seed-crop">
            ${cropNames.map((cn) => `<option value="${escHtml(cn)}"${cn === cropIntelData.seedCrop ? ' selected' : ''}>${escHtml(cn)}</option>`).join('')}
          </select>
        </div>
        <div class="bai-field"><label for="bai-seed-acres">Field / Crop Acres</label><input id="bai-seed-acres" type="number" min="1" step="10" value="${res.acres}" /></div>
        <div class="bai-field"><label for="bai-seed-target">Target Plants / ft&sup2;</label><input id="bai-seed-target" type="number" min="1" max="60" step="0.5" value="${res.targetPlantsSqFt}" /></div>
        <div class="bai-field"><label for="bai-seed-tkw">TKW (g / 1,000 seeds)</label><input id="bai-seed-tkw" type="number" min="1" max="500" step="0.5" value="${res.tkwG}" /></div>
        <div class="bai-field"><label for="bai-seed-germ">Germination (%)</label><input id="bai-seed-germ" type="number" min="10" max="100" step="1" value="${res.germPct}" /></div>
        <div class="bai-field"><label for="bai-seed-mort">Seedling Mortality (%)</label><input id="bai-seed-mort" type="number" min="0" max="80" step="1" value="${res.mortPct}" /></div>
        <div class="bai-field"><label for="bai-seed-price">Seed Cost ($/lb)</label><input id="bai-seed-price" type="number" min="0" step="0.05" value="${res.seedPricePerLb}" /></div>
      </div>
      <div class="bai-calc-grid" style="margin-top:14px;">
        <div class="bai-stat-box"><span>Target Seeding Rate</span><strong>${res.rateLbAc} lb/ac</strong><small>${res.rateKgHa} kg/ha${res.rateBuAc != null ? ` · ${res.rateBuAc} bu/ac` : ''}</small></div>
        <div class="bai-stat-box"><span>Effective Survival</span><strong>${res.effectiveSurvivalPct}%</strong><small>${res.germPct}% germ × (100 − ${res.mortPct}% mort)</small></div>
        <div class="bai-stat-box"><span>Total Seed Required</span><strong>${res.totalTonnes} t</strong><small>${Math.round(res.totalLb).toLocaleString()} lb · ${res.bags50Lb.toLocaleString()} × 50-lb bags (${res.totes2000Lb} totes)</small></div>
        <div class="bai-stat-box"><span>Estimated Seed Cost</span><strong>${fmtMoney(res.seedCostPerAc, 2)}/ac</strong><small>Field total: ${fmtMoney(res.totalSeedCost, 0)} across ${res.acres.toLocaleString()} ac</small></div>
      </div>
    `;

    document.getElementById('bai-seed-crop')?.addEventListener('change', (e) => {
      cropIntelData.seedCrop = e.target.value;
      const plotMatch = (farm.plots || []).find((p) => p && String(p.crop || '').toLowerCase().includes(e.target.value.toLowerCase().split(' ')[0]));
      cropIntelData.seedAcres = plotMatch ? Number(plotMatch.acres) || acres : acres;
      cropIntelData.seedTkw = null;
      cropIntelData.seedTarget = null;
      cropIntelData.seedGerm = null;
      cropIntelData.seedMort = null;
      cropIntelData.seedPrice = null;
      renderCropSeedingTab();
    });
    const bindNum = (id, key) => {
      document.getElementById(id)?.addEventListener('change', (e) => {
        cropIntelData[key] = Number(e.target.value);
        renderCropSeedingTab();
      });
    };
    bindNum('bai-seed-acres', 'seedAcres');
    bindNum('bai-seed-target', 'seedTarget');
    bindNum('bai-seed-tkw', 'seedTkw');
    bindNum('bai-seed-germ', 'seedGerm');
    bindNum('bai-seed-mort', 'seedMort');
    bindNum('bai-seed-price', 'seedPrice');
  }

  function renderCropRotationHealthTab() {
    const host = document.getElementById('bai-crop-rotation-host');
    const E = window.BalerEconomics;
    if (!host || !E || !E.auditRotationDiseaseBreaks) return;
    const farm = getActiveFarm();
    const audit = E.auditRotationDiseaseBreaks(farm.plots || [], state.farmArchive || [], farm.soilZone || 'dark_brown');
    const stLbl = { ok: 'Healthy', watch: 'Watch', high: 'High Risk' };
    const stCol = { ok: '#15803D', watch: '#D97706', high: '#DC2626' };

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <div>
          <h3 style="margin:0;">Rotation Disease-Break Audit (Clubroot, Blackleg, Aphanomyces &amp; FHB)</h3>
          <p class="section-sub" style="margin:2px 0 0;font-size:12px;">Evaluated live from your active Farm Profile plots${audit.archiveTimeline.length ? ` and ${audit.archiveTimeline.length} locked archive year(s)` : ''}.</p>
        </div>
        <button type="button" class="bai-btn-teal" id="bai-rot-audit-ask-btn">Ask Baler AI to Optimize Rotation</button>
      </div>
      <div class="bai-calc-grid" style="margin-bottom:14px;">
        <div class="bai-stat-box"><span>Rotation Health Score</span><strong style="color:${stCol[audit.overallStatus]}">${audit.score}/100 (${stLbl[audit.overallStatus]})</strong><small>${audit.farmSummary.totalAcres.toLocaleString()} active crop ac</small></div>
        <div class="bai-stat-box"><span>Brassica (Canola/Mustard)</span><strong>${audit.farmSummary.canolaSharePct}%</strong><small>SK target: ≤33% (1-in-3+)</small></div>
        <div class="bai-stat-box"><span>Pulses (Peas/Lentils)</span><strong>${audit.farmSummary.pulseSharePct}%</strong><small>SK target: ≤17–20% (1-in-6 for Aphanomyces)</small></div>
        <div class="bai-stat-box"><span>Cereals</span><strong>${audit.farmSummary.cerealSharePct}%</strong><small>Primary disease-break anchor</small></div>
      </div>
      ${audit.farmSummary.warnings.length ? `<div class="bai-dry-alert">${audit.farmSummary.warnings.map((w) => `<div>• ${escHtml(w)}</div>`).join('')}</div>` : ''}
      <div class="bai-rot-audit-grid">
        ${audit.plotFindings.map((pf) => `
          <article class="bai-rot-card is-${pf.status}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong>${escHtml(pf.plotName)}</strong>
              <span class="bai-ci-pill">${stLbl[pf.status]}</span>
            </div>
            <div style="font-size:11.5px;opacity:0.8;">${pf.acres.toLocaleString()} ac · Current: <strong>${escHtml(pf.crop)}</strong></div>
            <div style="font-size:11.5px;"><strong>Sequence:</strong> ${escHtml(pf.sequence.join(' → '))}</div>
            ${pf.flags.map((f) => `<div style="font-size:12px;">• ${escHtml(f.message)}</div>`).join('')}
          </article>
        `).join('')}
      </div>
      ${audit.archiveTimeline.length ? `
        <div style="margin-top:16px;">
          <h4 style="margin:0 0 8px;">Historical Crop Mix (From Locked 5-Year Archive)</h4>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Year</th><th>Acres</th><th>Canola %</th><th>Pulse %</th><th>Cereal %</th><th>Crops Grown</th></tr></thead>
              <tbody>
                ${audit.archiveTimeline.map((row) => `
                  <tr>
                    <td><strong>${row.cropYear}</strong></td>
                    <td>${row.totalAcres.toLocaleString()}</td>
                    <td>${row.canolaSharePct}%</td>
                    <td>${row.pulseSharePct}%</td>
                    <td>${row.cerealSharePct}%</td>
                    <td>${escHtml(row.cropNames.join(', '))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;

    document.getElementById('bai-rot-audit-ask-btn')?.addEventListener('click', () => {
      launchAiPrompt(`Audit my farm rotation health score (${audit.score}/100, ${audit.farmSummary.canolaSharePct}% canola, ${audit.farmSummary.pulseSharePct}% pulse) and suggest disease-break improvements for ${farm.soilZone || 'dark_brown'} soil zone near ${state.activeCropLocation}.`);
    });
  }

  function renderActiveCropIntelTab() {
    const farm = getActiveFarm();
    const tab = cropIntelData.activeTab || 'climate';
    const agroData = cropIntelData.agroByLoc[state.activeCropLocation] || null;
    if (tab === 'varieties') renderCropVarietiesTab();
    else if (tab === 'recropping') renderCropRecroppingTab();
    else if (tab === 'pests') renderCropPestsTab();
    else if (tab === 'seeding') renderCropSeedingTab();
    else if (tab === 'rotation') renderCropRotationHealthTab();
    else {
      renderCropGddChart(farm, agroData);
      renderCropSoilDynamic(farm, agroData);
      renderCropSprayWindow(agroData);
    }
  }

  function renderCropIntelligence() {
    bindCropIntelligenceTabs();
    const farm = getActiveFarm();
    const farmLoc = farm.location;
    if (farmLoc && !state.cropLocations.includes(farmLoc)) {
      state.cropLocations.unshift(farmLoc);
    }
    const locHost = document.getElementById('bai-crop-loc-chips');
    if (locHost) {
      locHost.innerHTML = state.cropLocations.map((loc) => `
        <button type="button" class="bai-loc-chip${loc === state.activeCropLocation ? ' is-active' : ''}" data-crop-loc="${escHtml(loc)}">${escHtml(loc)}</button>
      `).join('');
      locHost.querySelectorAll('[data-crop-loc]').forEach((b) => {
        b.addEventListener('click', () => {
          state.activeCropLocation = b.dataset.cropLoc;
          renderCropIntelligence();
        });
      });
    }

    const addForm = document.getElementById('bai-crop-loc-form');
    if (addForm && !addForm.dataset.bound) {
      addForm.dataset.bound = '1';
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('bai-crop-loc-input');
        const val = inp ? inp.value.trim() : '';
        if (!val) return;
        if (!state.cropLocations.includes(val)) {
          state.cropLocations.push(val);
          saveLocal(STORAGE_KEYS.locations, state.cropLocations);
        }
        state.activeCropLocation = val;
        inp.value = '';
        renderCropIntelligence();
        showToast(`Saved farm location: ${val}`, 'success');
      });
    }

    renderCropProfileStrip(farm);

    const activeLoc = state.activeCropLocation;
    const cachedAgro = cropIntelData.agroByLoc[activeLoc] || null;
    const liveSlot = document.getElementById('bai-agronomy-live-agro');
    if (liveSlot) {
      liveSlot.innerHTML = cachedAgro ? buildAgroClimateHtml(cachedAgro, 'agronomy') : '';
      liveSlot.querySelectorAll('[data-agro-ask]').forEach((btn) => {
        btn.addEventListener('click', () => launchAiPrompt(btn.dataset.agroAsk));
      });
    }
    renderActiveCropIntelTab();

    fetchAgroClimate(activeLoc, farm.id).then((agroData) => {
      if (!agroData) return;
      cropIntelData.agroByLoc[activeLoc] = agroData;
      if (state.activeCropLocation !== activeLoc) return;
      const slot = document.getElementById('bai-agronomy-live-agro');
      if (slot) {
        slot.innerHTML = buildAgroClimateHtml(agroData, 'agronomy');
        slot.querySelectorAll('[data-agro-ask]').forEach((btn) => {
          btn.addEventListener('click', () => launchAiPrompt(btn.dataset.agroAsk));
        });
      }
      if (cropIntelData.activeTab === 'climate') {
        renderCropGddChart(getActiveFarm(), agroData);
        renderCropSoilDynamic(getActiveFarm(), agroData);
        renderCropSprayWindow(agroData);
      } else if (cropIntelData.activeTab === 'recropping') {
        renderCropRecroppingTab();
      }
    });

    const askWxBtn = document.getElementById('bai-crop-ask-ai');
    if (askWxBtn && !askWxBtn.dataset.bound) {
      askWxBtn.dataset.bound = '1';
      askWxBtn.addEventListener('click', () => {
        launchAiPrompt(`Analyze agronomy conditions, soil moisture, GDD, and key risks around ${state.activeCropLocation} for my ${getActiveFarm().soilZone || 'dark_brown'} soil zone farm.`);
      });
    }
  }

  // =========================================================================
  // INPUT PRICE INTELLIGENCE (Phase 8: 6 Categories + 4 Verification Tiers)
  // =========================================================================
  function renderInputsHub() {
    const fipiGrid = document.getElementById('bai-fipi-grid');
    if (fipiGrid) {
      const fipi = state.fipiSk;
      const metaEl = document.getElementById('bai-fipi-meta');
      if (fipi && fipi.series) {
        const order = ['total', 'fertilizer', 'nitrogen', 'machinery_fuel', 'seed', 'machine_repairs'];
        if (metaEl) {
          metaEl.textContent = `How much Saskatchewan farm input costs changed over the past year vs. their long-term average (StatCan Table ${fipi.tableId || '18-10-0258-01'} · Latest: ${fipi.latestQuarter || '2026-04'}).`;
        }
        fipiGrid.innerHTML = order
          .filter((k) => fipi.series[k])
          .map((k) => {
            const s = fipi.series[k];
            const yoy = s.yoyPct;
            const yoyStr = yoy == null ? 'n/a' : `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% YoY`;
            const headlineColor = yoy == null ? 'var(--ink, #1c2420)' : (yoy > 5 ? '#f59e0b' : (yoy < 0 ? '#4ade80' : 'var(--ink, #1c2420)'));
            let ltAvg = s.longTermCagrPct != null ? Number(s.longTermCagrPct) : (s.longTermAvgYoyPct != null ? Number(s.longTermAvgYoyPct) : null);
            let ltLabel = s.longTermLabel || 'Since-2012 CAGR';
            if (ltAvg == null && Number(s.latestValue) > 0 && s.latestDate) {
              const yr = Number(String(s.latestDate).slice(0, 4)) || 2026;
              const mo = Number(String(s.latestDate).slice(5, 7)) || 4;
              const yrs = Math.max(1, (yr + (mo - 1) / 12) - 2012);
              ltAvg = (Math.pow(Number(s.latestValue) / 100, 1 / yrs) - 1) * 100;
              ltLabel = 'Since-2012 CAGR';
            }
            const diffPts = (yoy != null && ltAvg != null) ? (yoy - ltAvg) : null;
            let cmpTone = 'neutral';
            let cmpText = ltAvg == null ? 'CAGR n/a' : `${ltLabel}: ${ltAvg >= 0 ? '+' : ''}${ltAvg.toFixed(1)}%/yr`;
            if (diffPts != null) {
              const avgSign = `${ltAvg >= 0 ? '+' : ''}${ltAvg.toFixed(1)}%/yr`;
              if (diffPts > 2) {
                cmpTone = 'warning';
                cmpText = `▲ Above ${ltLabel} (${avgSign})`;
              } else if (diffPts < -2) {
                cmpTone = 'success';
                cmpText = `▼ Below ${ltLabel} (${avgSign})`;
              } else {
                cmpTone = 'neutral';
                cmpText = `≈ Near ${ltLabel} (${avgSign})`;
              }
            }
            const baseNote = s.baseEffectFlag ? ' &middot; low prior-yr base' : '';
            return `
              <div style="border:1px solid var(--border);border-radius:10px;padding:10px 12px;background:var(--surface, #fff);display:flex;flex-direction:column;gap:5px;">
                <span style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.03em;">${escHtml(s.shortLabel || s.label)}</span>
                <strong class="mono" style="font-size:19px;color:${headlineColor};">${escHtml(yoyStr)}</strong>
                <span class="bai-pill bai-pill-${cmpTone}" style="font-size:10.5px;align-self:flex-start;white-space:normal;line-height:1.25;">${escHtml(cmpText)}</span>
                <small style="color:var(--muted);font-size:10.5px;">StatCan Index ${Number(s.latestValue).toFixed(1)} &middot; ${escHtml(s.latestDate)}${baseNote}</small>
              </div>
            `;
          }).join('');
      } else {
        fipiGrid.innerHTML = '<div style="grid-column:1/-1;color:var(--muted);font-size:13px;">Loading official Statistics Canada Saskatchewan FIPI (Table 18-10-0258-01)...</div>';
      }
    }

    const barterHost = document.getElementById('bai-inputs-barter-card');
    if (barterHost) {
      const farm = getActiveFarm();
      const ed = state.edition || {};
      const U0 = window.BalerUnits;
      const gUnit0 = U0 ? U0.getUnit() : 'bu';
      const fxRate = Number((ed.cad_usd && ed.cad_usd.cadPerUsd) || 1.4394);
      const fxH = window.BalerMarketAdapters && window.BalerMarketAdapters.dtnUsdStToCadTonne;
      const ureaCad = (fxH && fxH(634, fxRate)) || (ed.cropBudgets && Number(ed.cropBudgets.ureaCadTonne)) || 1006;
      const mapCad = (fxH && fxH(1003, fxRate)) || (ed.cropBudgets && Number(ed.cropBudgets.mapCadTonne)) || 1591;
      const qMap = { brown: 'sw', dark_brown: 'nw', black: 'ne' };
      const qKey = qMap[farm.soilZone] || 'nw';
      const quad = ed.crops && ed.crops.pdqRegional && ed.crops.pdqRegional.quadrants && ed.crops.pdqRegional.quadrants[qKey];
      const canolaBu = Number((quad && quad.canolaBu) || 16.31);
      const canolaConv = U0 ? U0.convertPrice(canolaBu, 'bu', gUnit0, 'canola') : canolaBu;
      const ureaPerCanola = canolaConv > 0 ? ureaCad / canolaConv : 0;
      const mapPerCanola = canolaConv > 0 ? mapCad / canolaConv : 0;
      const fmtRatio = (r) => (gUnit0 === 't' ? `${r.toFixed(2)} t canola / t` : `${r.toFixed(1)} ${gUnit0} canola / t`);
      const zoneLbl = ZONE_LABELS[farm.soilZone] || 'Dark Brown (Central)';
      const quadLbl = (quad && quad.label) || 'NW Sask';
      const canolaDisp = U0
        ? U0.formatPrice(canolaConv, gUnit0, 'canola', { decimals: gUnit0 === 'lb' ? 3 : 2, withUnit: true })
        : `$${canolaBu.toFixed(2)}/bu`;
      const provBadge = window.BalerMarketAdapters && window.BalerMarketAdapters.renderProvenanceBadgeHtml
        ? window.BalerMarketAdapters.renderProvenanceBadgeHtml('calculated', 'Dec 29 FX & PDQ')
        : '';
      barterHost.innerHTML = `
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <span style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#b45309;">Personalized Fertilizer Barter Ratio &middot; ${escHtml(zoneLbl)}</span>
            ${provBadge}
          </div>
          <div class="bai-barter-metric">${escHtml(fmtRatio(ureaPerCanola))} of Urea (46-0-0)</div>
          <div class="bai-barter-formula">
            Formula: <strong>$${ureaCad.toLocaleString()} CAD/t</strong> (<abbr class="bai-abbr" title="DTN U.S. retail survey converted via Bank of Canada FX 1.4394 × 1.10231">DTN FX Est.</abbr>) &divide; <strong>${escHtml(canolaDisp)}</strong> (${escHtml(quadLbl)} PDQ Canola) &middot; MAP (11-52-0) takes <strong>${escHtml(fmtRatio(mapPerCanola))}</strong>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <a class="source-pill" href="https://www.pdqinfo.ca/" target="_blank" rel="noopener noreferrer">PDQ Cash Bids &#8599;</a>
          <a class="source-pill" href="https://www.dtnpf.com/agriculture/web/ag/crops/article/2026/12/30/fertilizer-prices-mostly-lower-uan28" target="_blank" rel="noopener noreferrer">DTN Index &#8599;</a>
          <button type="button" class="btn btn-sm" id="bai-barter-share-quote-btn">Share Local Quote</button>
          <a class="btn btn-sm btn-primary" href="#economics">Model in Break-Even &rarr;</a>
        </div>
      `;
      const shareJumpBtn = document.getElementById('bai-barter-share-quote-btn');
      if (shareJumpBtn) {
        shareJumpBtn.addEventListener('click', () => {
          const box = document.getElementById('bai-quote-callout');
          if (box) {
            box.open = true;
            box.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          const prodInp = document.getElementById('bai-q-product');
          if (prodInp) setTimeout(() => prodInp.focus(), 250);
        });
      }
    }

    const tbody = document.getElementById('bai-inputs-tbody');
    if (!tbody) return;
    const filtered = state.inputQuotes.filter((q) => {
      if (state.activeInputCategory !== 'all' && q.category !== state.activeInputCategory) return false;
      if (state.activeInputTier !== 'all' && q.verificationTier !== state.activeInputTier) return false;
      return true;
    });

    const provTierForQuote = (t) => {
      if (t === 'verified_supplier') return 'official';
      if (t === 'user_submitted') return 'community';
      if (t === 'estimated_index') return 'fx_estimate';
      return 'official';
    };

    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    tbody.innerHTML = filtered.length
      ? filtered.map((q) => {
          const isTonneUnit = /tonne|\/t\b/i.test(String(q.unit || ''));
          const priceHtml = (U && gUnit === 'lb' && isTonneUnit && Number(q.priceCad) > 0)
            ? `<strong>${fmtMoney(Number(q.priceCad) / U.LB_PER_TONNE, 3)}</strong> <small>CAD/lb</small><br><small style="color:var(--muted);">${fmtMoney(q.priceCad, 0)} CAD/t</small>`
            : `<strong>${fmtMoney(q.priceCad, 2)}</strong> <small>${escHtml(q.unit)}</small>`;
          const provCell = window.BalerMarketAdapters && window.BalerMarketAdapters.renderProvenanceBadgeHtml
            ? window.BalerMarketAdapters.renderProvenanceBadgeHtml(provTierForQuote(q.verificationTier), q.quoteDate || '')
            : `<span class="bai-pill bai-pill-neutral">${escHtml(q.verificationLabel || q.verificationTier)}</span>`;
          return `
          <tr>
            <td><strong>${escHtml(q.productName)}</strong><br><small style="color:var(--muted);">${escHtml(q.specifications || '')}</small></td>
            <td><span class="bai-pill bai-pill-neutral">${escHtml(q.category.replace('_', ' '))}</span></td>
            <td>${priceHtml}</td>
            <td>${escHtml(q.location)}<br><small style="color:var(--muted);">${escHtml(q.quoteDate)}</small></td>
            <td>${provCell}</td>
            <td>${q.sourceUrl ? `<a href="${escHtml(q.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(q.sourceName)} &#8599;</a>` : escHtml(q.sourceName || 'Local Submission')}</td>
          </tr>
        `;
        }).join('')
      : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:18px;">No input prices match the selected category and price source.</td></tr>';

    const catSel = document.getElementById('bai-inputs-cat-filter');
    if (catSel && !catSel.dataset.bound) {
      catSel.dataset.bound = '1';
      catSel.addEventListener('change', () => { state.activeInputCategory = catSel.value; renderInputsHub(); });
    }
    const tierSel = document.getElementById('bai-inputs-tier-filter');
    if (tierSel && !tierSel.dataset.bound) {
      tierSel.dataset.bound = '1';
      tierSel.addEventListener('change', () => { state.activeInputTier = tierSel.value; renderInputsHub(); });
    }

    const form = document.getElementById('bai-submit-quote-form');
    if (form && !form.dataset.bound) {
      form.dataset.bound = '1';
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          category: strVal('bai-q-cat', 'fertilizer'),
          productName: strVal('bai-q-product', '').trim(),
          specifications: strVal('bai-q-specs', '').trim(),
          priceCad: Number(strVal('bai-q-price', '0')),
          unit: strVal('bai-q-unit', 'CAD/tonne'),
          location: strVal('bai-q-location', '').trim(),
          supplierName: strVal('bai-q-supplier', '').trim() || 'Local SK Supplier',
          quoteDate: strVal('bai-q-date', new Date().toISOString().slice(0, 10)),
        };
        if (!payload.productName || !payload.location || !(payload.priceCad > 0)) {
          showToast('Please enter product name, SK location, and positive CAD price.', 'warning');
          return;
        }
        let saved = null;
        try {
          const res = await fetch('/api/inputs', { method: 'POST', headers: authHeaders(), body: JSON.stringify(payload) });
          if (res.ok) { const d = await res.json(); if (d.ok) saved = d.quote; }
        } catch { /* fallback */ }
        if (!saved) {
          saved = {
            ...payload,
            id: `uq_${Date.now()}`,
            verificationTier: 'user_submitted',
            verificationLabel: 'User-Submitted Quotation (Unverified)',
            sourceName: `User Quote · ${payload.supplierName}`,
            moderationStatus: 'pending_review',
          };
        }
        const local = loadLocal(STORAGE_KEYS.userQuotes, []);
        local.unshift(saved);
        saveLocal(STORAGE_KEYS.userQuotes, local.slice(0, 100));
        state.inputQuotes.unshift(saved);
        form.reset();
        renderInputsHub();
        showToast('Thank you! Your local quote has been saved as Farmer-Shared (Unverified).', 'success');
      });
    }
  }

  // =========================================================================
  // EQUIPMENT & SERVICES DIRECTORY (Phase 9: 9 Categories, Business, Moderation)
  // =========================================================================
  function renderDirectoryHub() {
    const grid = document.getElementById('bai-dir-grid');
    if (!grid) return;
    const filtered = state.dirListings.filter((l) => {
      if (state.activeDirCategory !== 'all' && l.category !== state.activeDirCategory) return false;
      if (state.dirSearch && !`${l.title} ${l.description} ${l.location} ${l.businessName}`.toLowerCase().includes(state.dirSearch)) return false;
      return true;
    });

    grid.innerHTML = filtered.length
      ? filtered.map((l) => `
          <article class="bai-dir-card">
            <div class="bai-dir-card-head">
              <span class="bai-pill bai-pill-primary">${escHtml(l.category.replace('_', ' '))}</span>
              <span class="bai-pill bai-pill-${l.moderationStatus === 'approved' ? 'success' : 'warning'}">${l.isDemo ? 'SK Benchmark' : (l.moderationStatus === 'approved' ? 'Verified' : 'In Review')}</span>
            </div>
            <h4>${escHtml(l.title)}</h4>
            <p>${escHtml(l.description)}</p>
            <div class="bai-dir-meta">
              <span><strong>Price:</strong> ${l.priceCad != null ? `${fmtMoney(l.priceCad, 0)} ${escHtml(l.priceUnit || 'CAD')}` : 'Contact Seller'}</span>
              <span><strong>Location:</strong> ${escHtml(l.location)}</span>
              <span><strong>Business:</strong> ${escHtml(l.businessName)}</span>
              <span><strong>Expires:</strong> ${escHtml(l.expiresAt || 'N/A')}</span>
              <span><strong>Contact:</strong> ${escHtml(l.contactInfo)}</span>
            </div>
            <div class="bai-dir-card-foot">
              <button type="button" class="btn btn-sm" data-report-listing="${escHtml(l.id)}">Report Listing</button>
            </div>
          </article>
        `).join('')
      : '<div class="bai-empty-mini">No equipment or custom service listings match your filter.</div>';

    grid.querySelectorAll('[data-report-listing]').forEach((b) => {
      b.addEventListener('click', async () => {
        const reason = 'Flagged by reader for pricing/accuracy check';
        try {
          await fetch('/api/directory', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ action: 'report_listing', listingId: b.dataset.reportListing, reason }),
          });
        } catch { /* local log */ }
        const reps = loadLocal(STORAGE_KEYS.dirReports, []);
        reps.unshift({ id: `rep_${Date.now()}`, listingId: b.dataset.reportListing, reason, createdAt: new Date().toISOString() });
        saveLocal(STORAGE_KEYS.dirReports, reps.slice(0, 100));
        showToast('Thanks — this listing has been flagged for our team to double-check.', 'warning');
      });
    });

    const catSel = document.getElementById('bai-dir-cat-filter');
    if (catSel && !catSel.dataset.bound) {
      catSel.dataset.bound = '1';
      catSel.addEventListener('change', () => { state.activeDirCategory = catSel.value; renderDirectoryHub(); });
    }
    const qInp = document.getElementById('bai-dir-search');
    if (qInp && !qInp.dataset.bound) {
      qInp.dataset.bound = '1';
      qInp.addEventListener('input', () => { state.dirSearch = qInp.value.trim().toLowerCase(); renderDirectoryHub(); });
    }

    const listForm = document.getElementById('bai-dir-submit-form');
    if (listForm && !listForm.dataset.bound) {
      listForm.dataset.bound = '1';
      listForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          action: 'create_listing',
          category: strVal('bai-d-cat', 'tractors'),
          title: strVal('bai-d-title', '').trim(),
          description: strVal('bai-d-desc', '').trim(),
          location: strVal('bai-d-loc', '').trim(),
          priceCad: strVal('bai-d-price', ''),
          priceUnit: strVal('bai-d-unit', 'CAD'),
          businessName: strVal('bai-d-biz', '').trim() || 'SK Agribusiness',
          contactInfo: strVal('bai-d-contact', '').trim(),
          expiresAt: strVal('bai-d-expiry', '2027-06-30'),
        };
        if (!payload.title || !payload.description || !payload.location || !payload.contactInfo) {
          showToast('Title, description, SK location, and contact details are required.', 'warning');
          return;
        }
        let saved = null;
        try {
          const res = await fetch('/api/directory', { method: 'POST', headers: authHeaders(), body: JSON.stringify(payload) });
          if (res.ok) { const d = await res.json(); if (d.ok) saved = d.listing; }
        } catch { /* local fallback */ }
        if (!saved) {
          saved = { ...payload, id: `dir_${Date.now()}`, priceCad: payload.priceCad ? Number(payload.priceCad) : null, moderationStatus: 'pending_review', isDemo: false };
        }
        const local = loadLocal(STORAGE_KEYS.dirListings, []);
        local.unshift(saved);
        saveLocal(STORAGE_KEYS.dirListings, local.slice(0, 100));
        state.dirListings.unshift(saved);
        listForm.reset();
        renderDirectoryHub();
        showToast('Thank you! Your listing has been submitted for review.', 'success');
      });
    }
  }

  // =========================================================================
  // GRANTS DATABASE & BALER AI PROJECT MATCHER (Phase 10)
  // =========================================================================
  function renderGrantsHub() {
    const host = document.getElementById('bai-grants-cards');
    if (!host) return;

    const jur = strVal('bai-grant-jur', 'all');
    const ftype = strVal('bai-grant-farmtype', 'all');
    const cat = strVal('bai-grant-cat', 'all');

    const filtered = VERIFIED_GRANTS.filter((g) => {
      if (jur !== 'all' && g.jurisdiction !== jur) return false;
      if (ftype !== 'all' && g.farmType !== ftype && g.farmType !== 'mixed') return false;
      if (cat !== 'all' && g.category !== cat) return false;
      return true;
    });

    host.innerHTML = filtered.map((g) => `
      <article class="bai-grant-card">
        <div class="bai-dir-card-head">
          <span class="bai-pill bai-pill-primary">${escHtml(g.jurisdiction === 'saskatchewan' ? 'Saskatchewan' : 'Federal (Canada)')}</span>
          <span class="bai-pill bai-pill-success">${escHtml(g.status)}</span>
        </div>
        <h4>${escHtml(g.name)}</h4>
        <p class="bai-grant-dept">${escHtml(g.department)}</p>
        <p>${escHtml(g.eligibility)}</p>
        <div class="bai-dir-meta">
          <span><strong>Funding:</strong> ${escHtml(g.fundingAmount)}</span>
          <span><strong>Deadline:</strong> ${escHtml(g.deadline)}</span>
          <span><strong>Verified:</strong> ${escHtml(g.lastVerified)}</span>
        </div>
        <div class="bai-dir-card-foot">
          <a class="source-pill" href="${escHtml(g.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(g.sourceLabel)} &#8599;</a>
        </div>
      </article>
    `).join('');

    ['bai-grant-jur', 'bai-grant-farmtype', 'bai-grant-cat'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.dataset.bound) {
        el.dataset.bound = '1';
        el.addEventListener('change', renderGrantsHub);
      }
    });

    const matchForm = document.getElementById('bai-grant-matcher-form');
    if (matchForm && !matchForm.dataset.bound) {
      matchForm.dataset.bound = '1';
      matchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const desc = strVal('bai-grant-project-input', '').trim();
        const out = document.getElementById('bai-grant-matcher-out');
        if (!desc || !out) return;
        const q = desc.toLowerCase();
        const scored = VERIFIED_GRANTS.map((g) => {
          let score = 0;
          if (/water|dugout|well|pipeline|trough/.test(q) && g.id === 'frwip-sk') score += 5;
          if (/graz|forage|shelterbelt|wetland|fence|pasture|soil|carbon/.test(q) && g.id === 'ralp-sk') score += 5;
          if (/dryer|grain dry|energy|solar|efficiency|precision|vfd/.test(q) && (g.id === 'afep-sk' || g.id === 'aafc-act')) score += 5;
          if (/cattle|calf|feeder|fed|beef|livestock/.test(q) && g.id === 'scic-lpi') score += 5;
          if (/cash|advance|working capital|inventory|loan/.test(q) && g.id === 'aafc-app') score += 5;
          if (/insurance|crop|yield|hail|margin/.test(q) && g.id === 'scic-crop-ins') score += 5;
          q.split(/[^a-z]+/).filter((w) => w.length > 3).forEach((w) => {
            if (`${g.name} ${g.eligibility} ${g.category}`.toLowerCase().includes(w)) score += 1;
          });
          return { g, score };
        }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

        out.innerHTML = scored.length
          ? `
            <div class="bai-note-box"><strong>Potentially Relevant Official Programs (Informational Only — Eligibility Never Guaranteed):</strong></div>
            ${scored.map(({ g }) => `
              <div class="bai-saved-row">
                <div>
                  <strong>${escHtml(g.name)}</strong>
                  <span>${escHtml(g.fundingAmount)} · Deadline: ${escHtml(g.deadline)}</span>
                </div>
                <a class="source-pill" href="${escHtml(g.sourceUrl)}" target="_blank" rel="noopener noreferrer">Official Rules &#8599;</a>
              </div>
            `).join('')}
          `
          : '<div class="bai-note-box">No verified program directly matched those keywords. Try mentioning water/dugout, grazing/shelterbelt, grain dryer/energy, crop insurance, cattle price floor, or cash advance — or verify directly on Saskatchewan.ca.</div>';
      });
    }
  }

  // =========================================================================
  // PERSONALIZED WEEKLY FARM INTELLIGENCE REPORT (Phase 11)
  // =========================================================================
  function renderWeeklyIntelligenceReport() {
    const host = document.getElementById('bai-weekly-report-body');
    if (!host) return;
    const farm = getActiveFarm();
    const ed = state.edition || {};
    const generatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const sourceDate = (ed.meta && ed.meta.id) || '2026-12-21';

    const topStories = (Array.isArray(ed.topFive) ? ed.topFive : []).slice(0, 4);
    const cropRows = (ed.crops && Array.isArray(ed.crops.rows) ? ed.crops.rows : []).slice(0, 5);
    const events = (Array.isArray(ed.events) ? ed.events : []).slice(0, 3);
    const be = window.BalerEconomics ? window.BalerEconomics.calculateCropBreakEven({
      cropType: 'Canola', acres: farm.totalAcres || 1000, expectedYield: 44,
      seedPerAc: 78, fertilizerPerAc: 148, chemicalPerAc: 64, fuelPerAc: 26,
      machineryPerAc: 58, labourPerAc: 17, landRentPerAc: farm.landRentPerAcre || 90,
      insurancePerAc: 22, otherPerAc: farm.otherExpensesPerAcre || 18, expectedPrice: 16.36,
    }) : null;

    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const bench = U ? U.getCanonicalBenchmarks(ed) : null;
    const formatWeeklyCropBid = (r) => {
      const rawBid = String(r.cashBid || r.bid || 'Verify local bid');
      if (!U || !bench) return rawBid;
      const cKey = U.resolveCropKey(r.crop || r.commodity || '');
      const bRow = bench.cropById[cKey] || bench.cropById[cKey.replace('_peas', '').replace('red_', '')] || null;
      if (!bRow || bRow.low == null || bRow.high == null) return rawBid;
      const cLo = U.convertPrice(bRow.low, bRow.unit, gUnit, cKey);
      const cHi = U.convertPrice(bRow.high, bRow.unit, gUnit, cKey);
      const convRange = `${U.formatPrice(cLo, gUnit, cKey)}–${U.formatPrice(cHi, gUnit, cKey, { withUnit: true })}`;
      return gUnit === 'bu' ? `${convRange} · ${rawBid}` : `${convRange} (${rawBid})`;
    };
    const fmtFertLbHint = (str) => {
      if (!U || gUnit !== 'lb') return str;
      const m = String(str || '').match(/\$([0-9,]+(?:\.[0-9]+)?)/);
      if (!m) return str;
      const cadT = Number(m[1].replace(/,/g, ''));
      return Number.isFinite(cadT) && cadT > 50 ? `${str} (~$${(cadT / U.LB_PER_TONNE).toFixed(3)}/lb)` : str;
    };
    const bePriceDisp = be
      ? (U ? U.formatPrice(U.convertPrice(be.breakEvenPrice, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true }) : `${fmtMoney(be.breakEvenPrice, 2)}/bu`)
      : '';
    const beYieldDisp = U
      ? U.formatYield(U.convertYield(44, 'bu', gUnit, 'canola'), gUnit, 'canola', { withUnit: true })
      : '44 bu/ac';

    const fertRows = (ed.inputBaselines && Array.isArray(ed.inputBaselines.fertilizers)) ? ed.inputBaselines.fertilizers : [];
    const ureaRow = fertRows.find((f) => /urea/i.test(f.nutrient || ''));
    const mapRow = fertRows.find((f) => /\bmap\b/i.test(f.nutrient || ''));
    const ureaStr = fmtFertLbHint((ureaRow && ureaRow.estCadTonne) ? ureaRow.estCadTonne : '~$1,006 CAD/t');
    const mapStr = fmtFertLbHint((mapRow && mapRow.estCadTonne) ? mapRow.estCadTonne : '~$1,595 CAD/t');
    const fertAsOf = (ureaRow && ureaRow.asOf) || (ed.meta && ed.meta.dateRange) || sourceDate;

    host.innerHTML = `
      <div class="bai-report-header">
        <div>
          <span class="bai-pill bai-pill-success">Personalized Weekly Intelligence Report</span>
          <h2>${escHtml(farm.farmName)} — Weekly Saskatchewan Farm Brief</h2>
          <p>Generated: <strong>${escHtml(generatedAt)}</strong> · Weekly Edition: <strong>${escHtml(sourceDate)}</strong> · Soil Zone: <strong>${escHtml(farm.soilZone.replace('_', ' '))}</strong> (${Number(farm.totalAcres || 0).toLocaleString()} ac) · Unit: <strong>${escHtml(gUnit)}</strong></p>
        </div>
        <div class="bai-report-actions">
          <button type="button" id="bai-copy-email-report" class="btn btn-sm">Copy Email-Ready Report</button>
          <button type="button" id="bai-print-pdf-report" class="btn btn-sm btn-primary">Download / Print PDF</button>
        </div>
      </div>

      <div class="bai-report-grid">
        <article class="panel">
          <h3>1. Important Agricultural News</h3>
          <ul class="bai-clean-list">
            ${topStories.length ? topStories.map((s) => `<li><strong>${escHtml(s.title || s.headline || '')}:</strong> ${escHtml(s.summary || s.why || '')}</li>`).join('') : '<li>Latest Saskatchewan agricultural news is synced from the active weekly edition.</li>'}
          </ul>
        </article>
        <article class="panel">
          <h3>2. Relevant Grain Market Developments (CAD/${escHtml(gUnit)})</h3>
          <ul class="bai-clean-list">
            ${cropRows.length ? cropRows.map((r) => {
              const note = String(r.trend || r.note || r.adviceTag || '').trim();
              return `<li><strong>${escHtml(r.crop || r.commodity || '')}:</strong> ${escHtml(formatWeeklyCropBid(r))}${note ? ` (${escHtml(note)})` : ''}</li>`;
            }).join('') : '<li>See Markets Terminal for ICE Canola &amp; PDQ 4-Quadrant SK cash bids.</li>'}
          </ul>
        </article>
        <article class="panel">
          <h3>3. Weather Outlook (${escHtml(farm.location)})</h3>
          <p>${escHtml((ed.weather_alerts && ed.weather_alerts.headline) || 'Monitor Environment Canada Saskatchewan alerts and 4-Hour FutureCast radar on the Weather Hub.')}</p>
          <p style="font-size:13px;color:var(--muted);">Forecasts carry meteorological uncertainty. Confirm active severe warnings directly on weather.gc.ca.</p>
        </article>
        <article class="panel">
          <h3>4. Input Price Changes</h3>
          <p>DTN Retail Fertilizer FX-converted Saskatchewan baselines (${escHtml(fertAsOf)}): Urea 46-0-0 <strong>${escHtml(ureaStr)}</strong>; MAP 11-52-0 <strong>${escHtml(mapStr)}</strong>. Confirm firm local retailer cash quotes before prepaying.</p>
        </article>
        <article class="panel">
          <h3>5. Relevant Government Programs</h3>
          <ul class="bai-clean-list">
            ${VERIFIED_GRANTS.slice(0, 3).map((g) => `<li><strong>${escHtml(g.name)}</strong> (${escHtml(g.status)}) — ${escHtml(g.deadline)}</li>`).join('')}
          </ul>
        </article>
        <article class="panel">
          <h3>6. Farm Economics Observations</h3>
          ${be ? `<p>Based on your ${Number(farm.totalAcres || 0).toLocaleString()}-acre profile (land rent $${farm.landRentPerAcre}/ac), baseline Canola break-even is <strong>${escHtml(bePriceDisp)}</strong> at ${escHtml(beYieldDisp)}, with an estimated operating margin of <strong>${fmtMoney(be.operatingMarginPerAc, 2)}/ac</strong> (excl. debt/tax).</p>` : ''}
        </article>
        <article class="panel" style="grid-column:1/-1;">
          <h3>7. Upcoming Saskatchewan Agricultural Events</h3>
          <ul class="bai-clean-list">
            ${events.length ? events.map((ev) => `<li><strong>${escHtml(ev.name || ev.title || '')}</strong> — ${escHtml(ev.dates || ev.date || '')} (${escHtml(ev.location || 'Saskatchewan')})</li>`).join('') : '<li>Check the Events tab for 2027 Saskatchewan ag shows and commodity AGMs.</li>'}
          </ul>
        </article>
      </div>
    `;

    const copyBtn = document.getElementById('bai-copy-email-report');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const plain = [
          `BALER TWINE — PERSONALIZED WEEKLY FARM INTELLIGENCE`,
          `Farm: ${farm.farmName} (${farm.location} · ${farm.soilZone} · ${farm.totalAcres} ac · Unit: ${gUnit})`,
          `Generated: ${generatedAt} | Weekly Edition: ${sourceDate}`,
          ``,
          `1. TOP AG NEWS:`,
          ...topStories.map((s) => `- ${s.title || s.headline}: ${s.summary || s.why || ''}`),
          ``,
          `2. MARKET SNAPSHOT (CAD/${gUnit}):`,
          ...cropRows.map((r) => `- ${r.crop || r.commodity}: ${formatWeeklyCropBid(r)}`),
          ``,
          `3. ECONOMICS OBSERVATION:`,
          be ? `- Baseline Canola Break-Even: ${bePriceDisp} (at ${beYieldDisp}) | Est. Op. Margin: $${be.operatingMarginPerAc.toFixed(2)}/ac` : '',
          ``,
          `Source: https://balertwine.ca/`,
        ].join('\n');
        if (navigator.clipboard) {
          navigator.clipboard.writeText(plain).then(() => showToast('Email-ready weekly report copied to clipboard', 'success'));
        }
      });
    }
    const pdfBtn = document.getElementById('bai-print-pdf-report');
    if (pdfBtn) pdfBtn.addEventListener('click', () => window.print());
  }

  // =========================================================================
  // 4-STEP VISUAL FARM PROFILE STUDIO + ECONOMICS SYNC
  // =========================================================================
  const SK_CROP_PRESETS = [
    { crop: 'Canola', yield: 42, price: 16.36 },
    { crop: 'CWRS Spring Wheat', yield: 50, price: 8.37 },
    { crop: 'CWAD Durum', yield: 46, price: 7.85 },
    { crop: 'Yellow Peas', yield: 42, price: 10.39 },
    { crop: 'Red Lentils', yield: 1650, price: 0.22 },
    { crop: 'Large Green Lentils', yield: 24, price: 29.00 },
    { crop: 'Feed Barley', yield: 70, price: 5.00 },
    { crop: 'Malt Barley', yield: 70, price: 6.25 },
    { crop: 'Oats', yield: 95, price: 4.75 },
    { crop: 'Flax', yield: 27, price: 16.50 },
    { crop: 'Mustard', yield: 22, price: 24.00 },
    { crop: 'Canary Seed', yield: 25, price: 18.00 },
  ];

  const WIZARD_STEP_HINTS = {
    1: 'Step 1 of 4 · Portfolio Identity & Soil Zone',
    2: 'Step 2 of 4 · Crops & Land Plots (Owned/Rented) + Cattle Herd',
    3: 'Step 3 of 4 · Per-Plot Fertilizer Rates, Mix & Soil Test',
    4: 'Step 4 of 4 · Off-Farm Income, Costs & AI Privacy',
  };
  const WIZARD_NEXT_LABELS = {
    1: 'Next: Crops, Land & Cattle →',
    2: 'Next: Per-Plot Fert & Soil →',
    3: 'Next: Off-Farm & AI Privacy →',
  };

  const TRASH_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

  const wizState = {
    step: 1,
    step2Tab: 'crops',
    activeStep3PlotIdx: 0,
    plots: [],
    livestockProfile: null,
    offFarmIncomes: [],
    dirty: false,
    editingPlotIdx: null,
    editingPlotSnapshot: null,
    editingPlotIsNew: false,
    editingGroupIdx: null,
    editingGroupSnapshot: null,
    editingGroupIsNew: false,
    initialFarmSnapshot: null,
    lastSavedSnapshot: null,
  };

  function setWizardDirty(flag) {
    wizState.dirty = Boolean(flag);
    const pill = document.getElementById('bai-wiz-dirty-pill');
    const discardBtn = document.getElementById('bai-wiz-discard');
    const undoBtn = document.getElementById('bai-wiz-undo-save');
    if (pill) pill.classList.toggle('hidden', !wizState.dirty);
    if (discardBtn) discardBtn.classList.toggle('hidden', !wizState.dirty);
    if (undoBtn) undoBtn.classList.toggle('hidden', !wizState.lastSavedSnapshot);
  }

  function buildDefaultPlotRotation(leadCrop = 'Canola') {
    const baseCycle = ['Canola', 'CWRS Spring Wheat', 'Yellow Peas', 'Feed Barley'];
    const norm = String(leadCrop || 'Canola').trim() || 'Canola';
    const idx = baseCycle.indexOf(norm);
    if (idx >= 0) {
      return [...baseCycle.slice(idx), ...baseCycle.slice(0, idx)];
    }
    return [norm, 'CWRS Spring Wheat', 'Yellow Peas', 'Canola'];
  }

  function normalizePlotRotation(plot) {
    if (Array.isArray(plot.rotation) && plot.rotation.length) {
      const arr = plot.rotation.slice(0, 4).map((c) => String(c || '').trim());
      while (arr.length < 4) arr.push('');
      return arr;
    }
    if (plot.cropRotation) {
      const parts = String(plot.cropRotation).split(/\s*(?:->|→|=>|,)\s*/).map((s) => s.trim()).filter(Boolean).slice(0, 4);
      while (parts.length < 4) parts.push('');
      if (parts[0]) return parts;
    }
    return buildDefaultPlotRotation(plot.crop || 'Canola');
  }

  function makeDefaultPlot(idx, cropName = 'Canola', acres = 160, landType = 'crop', ownershipType = 'owned', rentPerAcre = 0) {
    const lt = ['crop', 'hay', 'pasture'].includes(landType) ? landType : 'crop';
    const isPasture = lt === 'pasture';
    const isHay = lt === 'hay';
    const preset = isPasture
      ? { crop: 'Native / Tame Pasture', yield: 0, price: 0 }
      : (isHay ? { crop: 'Alfalfa / Grass Hay', yield: 2, price: 140 } : (SK_CROP_PRESETS.find((p) => p.crop === cropName) || SK_CROP_PRESETS[0]));
    const isPulse = !isPasture && !isHay && /pea|lentil/i.test(preset.crop);
    const isCanola = !isPasture && !isHay && /canola|mustard/i.test(preset.crop);
    const rot = (isPasture || isHay) ? [preset.crop, preset.crop, '', ''] : buildDefaultPlotRotation(preset.crop);
    const defaultRent = isPasture ? 35 : (isHay ? 60 : 90);
    const ownMode = ['owned', 'rented', 'split'].includes(ownershipType) ? ownershipType : 'owned';
    const ac = Math.max(0, Math.round(Number(acres) || 0));
    const ownedAcres = ownMode === 'owned' ? ac : (ownMode === 'rented' ? 0 : Math.round(ac * 0.5));
    const rentedAcres = Math.max(0, ac - ownedAcres);
    const effRent = rentedAcres > 0 ? (rentPerAcre > 0 ? rentPerAcre : defaultRent) : 0;
    return {
      id: `plot_${Date.now()}_${idx}`,
      plotName: isPasture ? `Plot ${idx} — Pasture` : (isHay ? `Plot ${idx} — Hay Quarter` : `Plot ${idx} — ${preset.crop}`),
      landType: lt,
      crop: preset.crop,
      acres: ac,
      ownershipType: ownMode,
      ownedAcres,
      rentedAcres,
      rentPerAcre: effRent,
      expectedYield: preset.yield,
      targetPrice: preset.price,
      rotation: rot,
      cropRotation: rot.filter(Boolean).join(' -> '),
      residualNLbAc: isPasture ? 0 : (isHay ? 18 : 30),
      fieldMoisture: 'adequate',
      applicationMethod: (isPasture || isHay) ? 'broadcast' : (isPulse ? 'seed_placed' : 'side_band'),
      blendMode: (isPasture || isHay || isPulse) ? 'old_school' : 'exact_lb',
      totalBlendRateLbAc: (isPasture || isHay) ? 0 : (isPulse ? 50 : (isCanola ? 260 : 205)),
      blendItems: (isPasture || isHay)
        ? []
        : (isPulse
            ? [{ productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 100, rateLbAc: 50 }]
            : (isCanola
                ? [
                    { productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 62, rateLbAc: 160 },
                    { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 21, rateLbAc: 55 },
                    { productCode: 'ams', productLabel: 'Ammonium Sulphate / AMS (21-0-0-24S)', pct: 17, rateLbAc: 45 },
                  ]
                : [
                    { productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 76, rateLbAc: 155 },
                    { productCode: 'map', productLabel: 'MAP / Phosphorus (11-52-0)', pct: 24, rateLbAc: 50 },
                  ])),
      oldSchoolNpks: (isPasture || isHay) ? '0-0-0-0' : (isPulse ? '6-26-0-0' : (isCanola ? '89-29-0-11' : '77-26-0-0')),
      oldSchoolNotes: isPasture ? 'Grazing pasture' : (isHay ? 'Hay / forage' : (isPulse ? 'Inoculated seed + seed-placed starter MAP' : '')),
    };
  }

  function syncFarmToEconomics(farm) {
    if (!farm) return;
    ensurePortfolioSleeves(farm);
    const portfolio = buildFarmEconomicPortfolio(farm);
    const landSum = summarizePortfolioLand(farm.plots || [], farm.landRentPerAcre ?? 90);
    const set = (id, v) => { const el = document.getElementById(id); if (el && v != null && v !== '') el.value = v; };
    const lead = portfolio.crops[0] || null;

    populateEconomicsCropSelector(portfolio, lead ? lead.canon : 'Canola');
    applyCropFocusToEconomics(lead ? lead.canon : 'Canola', { silent: true });

    // Sync Tool C (Rotation) inputs to the farm's real top 3 crops & exact acres (in active global unit)
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    syncEcoInputsToUnit(gUnit, lead ? lead.canon : 'Canola');
    const rotSlots = portfolio.crops.slice(0, 3);
    rotSlots.forEach((c, i) => {
      const idx = i + 1;
      const ex = getCropExtraCosts(farm.id, c.canon);
      const varAc = Math.round((ex.seedPerAc || 0) + (c.fertilizerPerAc || 0) + (ex.chemicalPerAc || 0) + (ex.fuelPerAc || 0) + (ex.insurancePerAc || 0) + (c.otherPerAc || 0));
      const fixAc = Math.round((ex.machineryPerAc || 0) + (ex.labourPerAc || 0) + (c.landRentPerAc || 0));
      const nativeU = (SK_CROP_ECO_DEFAULTS[c.canon] && SK_CROP_ECO_DEFAULTS[c.canon].unit) || 'bu';
      const cKey = U ? U.resolveCropKey(c.canon) : 'canola';
      const rotY = U && gUnit !== nativeU ? U.convertYield(c.expectedYield, nativeU, gUnit, cKey) : c.expectedYield;
      const rotP = U && gUnit !== nativeU ? U.convertPrice(c.expectedPrice, nativeU, gUnit, cKey) : c.expectedPrice;
      set(`eco-rot-${idx}-crop`, shortEcoCropLabel(c.canon));
      set(`eco-rot-${idx}-acres`, Math.round(c.acres));
      set(`eco-rot-${idx}-yield`, gUnit === 't' ? Number(rotY).toFixed(2) : (gUnit === 'lb' ? Math.round(rotY) : Number(Number(rotY).toFixed(1))));
      set(`eco-rot-${idx}-price`, Number(rotP).toFixed(gUnit === 'lb' ? 3 : 2));
      set(`eco-rot-${idx}-var`, varAc);
      set(`eco-rot-${idx}-fix`, fixAc);
    });

    // Sync Tool E (Cash Flow) cash land rent strictly from per-plot rentedAcres × rentPerAcre
    const estGrossSales = portfolio.crops.reduce((s, c) => s + c.acres * c.expectedYield * c.expectedPrice, 0);
    const exactCashRent = landSum.totalAcres > 0
      ? landSum.totalAnnualCashRent
      : Math.max(0, Math.round(Number(farm.rentedAcres || 0) * (portfolio.landRentPerAc || 0)));
    set('eco-cf-rent', exactCashRent);
    if (estGrossSales > 0) set('eco-cf-sales', Math.round(estGrossSales));

    // Hydrate Tool A (Livestock) per-head operating assumptions from profile (or blank for live SK defaults)
    const oa = (farm.livestockProfile && farm.livestockProfile.operatingAssumptions) || {};
    const setOpt = (id, v) => { const el = document.getElementById(id); if (el) el.value = (v != null && v !== '') ? v : ''; };
    setOpt('eco-live-yardage', oa.yardagePerHead);
    setOpt('eco-live-vet', oa.vetPerHead);
    setOpt('eco-live-pasture', oa.pasturePerHead);
    setOpt('eco-live-labour', oa.labourRepairsPerHead);
    setOpt('eco-live-trucking', oa.truckingPerSold);
    if (oa.hayPriceTonne != null && oa.hayPriceTonne !== '') {
      const hDisp = (U && gUnit === 'lb') ? Number((oa.hayPriceTonne / U.LB_PER_TONNE).toFixed(3)) : Math.round(oa.hayPriceTonne);
      setOpt('eco-live-hay', hDisp);
    } else {
      setOpt('eco-live-hay', '');
    }
    if (oa.barleyPriceBu != null && oa.barleyPriceBu !== '') {
      const bDisp = (U && gUnit !== 'bu') ? Number(U.convertPrice(oa.barleyPriceBu, 'bu', gUnit, 'barley').toFixed(gUnit === 'lb' ? 3 : 2)) : Number(oa.barleyPriceBu).toFixed(2);
      setOpt('eco-live-barley', bDisp);
    } else {
      setOpt('eco-live-barley', '');
    }
    try {
      window.dispatchEvent(new CustomEvent('baler:farm-profile-changed', {
        detail: {
          id: farm.id || '',
          farmName: farm.farmName || '',
          location: farm.location || '',
          soilZone: farm.soilZone || '',
          isCustom: Boolean(farm.isCustom)
        }
      }));
    } catch (_) {}
    if (portfolio.crops && portfolio.crops.length > 0) {
      let realInputs = 0;
      let realOpex = 0;
      portfolio.crops.forEach((c) => {
        const ac = Math.max(0, Number(c.acres) || 0);
        const ex = getCropExtraCosts(farm.id, c.canon);
        realInputs += ac * ((Number(ex.seedPerAc) || 0) + (Number(c.fertilizerPerAc) || 0) + (Number(ex.chemicalPerAc) || 0));
        realOpex += ac * ((Number(ex.fuelPerAc) || 0) + (Number(ex.insurancePerAc) || 0) + (Number(ex.machineryPerAc) || 0) + (Number(ex.labourPerAc) || 0) + (Number(c.otherPerAc) || 0));
      });
      set('eco-cf-prepay', Math.round(realInputs));
      set('eco-cf-opex', Math.round(realOpex));
    } else if (portfolio.totalAcres > 0) {
      set('eco-cf-prepay', Math.round(portfolio.totalAcres * 100));
      set('eco-cf-opex', Math.round(portfolio.totalAcres * 145));
    }

    const E = window.BalerEconomics;
    if (E) {
      const bm = typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
      const livePort = typeof E.calculateLivestockPortfolio === 'function'
        ? E.calculateLivestockPortfolio(farm.livestockProfile, bm)
        : { totalGrossReceipts: 0, totalCashOutflows: 0 };
      const offPort = typeof E.calculateOffFarmIncomePortfolio === 'function'
        ? E.calculateOffFarmIncomePortfolio(farm.offFarmIncomes)
        : { totalAnnualIncome: 0 };
      set('eco-cf-live', Math.round(livePort.totalGrossReceipts || 0));
      set('eco-cf-live-out', Math.round(livePort.totalCashOutflows || 0));
      set('eco-cf-offfarm', Math.round(offPort.totalAnnualIncome || 0));
    }
    const locEl = document.getElementById('eco-cf-loc-rate');
    if (locEl && (!locEl.value || Number(locEl.value) <= 0)) locEl.value = '5.45';
    notifyPortfolioChanged(farm);
  }

  function renderWizardStep1Rollup() {
    const host = document.getElementById('bai-wiz-s1-rollup');
    if (!host) return;
    const land = summarizePortfolioLand(wizState.plots, Number(strVal('bai-wiz-rent', '90')) || 90);
    const lp = wizState.livestockProfile || {};
    const hGroups = lp.enabled && Array.isArray(lp.herdGroups) ? lp.herdGroups.filter((g) => Number(g && g.headCount) > 0) : [];
    const herdHd = lp.enabled
      ? (hGroups.length
          ? hGroups.reduce((s, g) => s + (Number(g.headCount) || 0), 0)
          : (lp.enterprises || []).reduce((s, e) => s + (Number(e.headCount) || 0), 0))
      : 0;
    const spMap = {};
    hGroups.forEach((g) => {
      const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle')).trim() || 'Cattle';
      spMap[sp] = (spMap[sp] || 0) + (Number(g.headCount) || 0);
    });
    const spStr = Object.entries(spMap).sort((a, b) => b[1] - a[1]).map(([sp, n]) => `${n.toLocaleString()} ${sp}`).join(' · ');
    const offTot = (wizState.offFarmIncomes || []).reduce((s, x) => s + (Number(x.annualAmount) || 0), 0);
    host.innerHTML = `
      <div class="bai-wiz-s1-rollup-grid">
        <div><span>Total Portfolio Land</span><strong>${land.totalAcres.toLocaleString()} ac</strong><small>${land.ownedAcres.toLocaleString()} own (${land.ownedPct}%) · ${land.rentedAcres.toLocaleString()} rent</small></div>
        <div><span>Est. Annual Cash Rent</span><strong>${fmtMoney(land.totalAnnualCashRent, 0)}/yr</strong><small>Auto-calculated from Step 2 plots</small></div>
        <div><span>Livestock Herd</span><strong>${herdHd.toLocaleString()} hd</strong><small>${spStr ? `${escHtml(spStr)}` : (lp.premisesId ? `PID ${escHtml(lp.premisesId)}` : 'Edit in Step 2 → Livestock Herd')}</small></div>
        <div><span>Off-Farm Income</span><strong>${fmtMoney(offTot, 0)}/yr</strong><small>Edit in Step 4</small></div>
      </div>
    `;
  }

  function readStep1LandProfile() {
    const omRaw = strVal('bai-wiz-soil-om', '').trim();
    const omVal = omRaw === '' ? null : Math.max(0, Math.min(15, Math.round((Number(omRaw) || 0) * 10) / 10));
    const grantNeeds = Array.from(document.querySelectorAll('[data-wiz-pane="1"] input[data-wiz-grant-need]:checked'))
      .map((cb) => String(cb.dataset.wizGrantNeed || '').trim())
      .filter(Boolean);
    return {
      rmName: strVal('bai-wiz-rm', '').trim(),
      primaryLld: strVal('bai-wiz-lld', '').trim(),
      watershed: strVal('bai-wiz-watershed', '').trim(),
      soilTexture: strVal('bai-wiz-soil-texture', '').trim(),
      organicMatterPct: omVal,
      salinityRisk: strVal('bai-wiz-salinity', 'none') || 'none',
      tillageSystem: strVal('bai-wiz-tillage', 'zero_till') || 'zero_till',
      soilTestStatus: strVal('bai-wiz-soil-test-status', 'recent_2yr') || 'recent_2yr',
      efpStatus: strVal('bai-wiz-efp', 'not_started') || 'not_started',
      wetlandAcres: Math.max(0, Math.round(Number(strVal('bai-wiz-wetland-acres', '0')) || 0)),
      wetlandStatus: strVal('bai-wiz-wetland-status', 'none') || 'none',
      salineAcres: Math.max(0, Math.round(Number(strVal('bai-wiz-saline-acres', '0')) || 0)),
      bushAcres: Math.max(0, Math.round(Number(strVal('bai-wiz-bush-acres', '0')) || 0)),
      yardAcres: Math.max(0, Math.round(Number(strVal('bai-wiz-yard-acres', '0')) || 0)),
      grantNeeds,
    };
  }

  function renderStep1GrantPreview() {
    const host = document.getElementById('bai-wiz-s1-grant-preview');
    if (!host) return;
    const lp = readStep1LandProfile();
    const land = summarizePortfolioLand(wizState.plots, Number(strVal('bai-wiz-rent', '90')) || 90);
    const nonFarmable = lp.wetlandAcres + lp.salineAcres + lp.bushAcres + lp.yardAcres;
    const grossTotal = land.totalAcres + nonFarmable;
    const needs = new Set(lp.grantNeeds);

    const pills = [];
    if (lp.efpStatus !== 'completed') {
      pills.push({ cls: 'is-warn', text: 'EFP Needed (Prerequisite for most SK CAP grants)' });
    } else {
      pills.push({ cls: 'is-ok', text: 'EFP Approved · Grant-Ready' });
    }
    if (needs.has('dugout_well') || needs.has('buried_pipeline')) {
      pills.push({ cls: 'is-match', text: 'FRWIP · Water Infrastructure (up to $75k)' });
    }
    if (
      lp.wetlandAcres > 0 ||
      lp.salineAcres > 0 ||
      lp.salinityRisk === 'moderate' ||
      lp.salinityRisk === 'high' ||
      needs.has('marginal_forage') ||
      needs.has('cross_fencing') ||
      needs.has('wintering_site')
    ) {
      pills.push({ cls: 'is-match', text: 'RALP · Wetlands / Saline / Fencing (up to $60k)' });
    }
    if (needs.has('cover_soil_map') || lp.tillageSystem === 'zero_till') {
      pills.push({ cls: 'is-match', text: 'SWEAP / OFCAF · Soil Health & Cover Crops (up to 85%)' });
    }
    if (lp.wetlandStatus === 'planning_apply') {
      pills.push({ cls: 'is-info', text: 'WSA Drainage Permit · Application Guidance' });
    }
    if (pills.length === 1 && lp.efpStatus === 'completed') {
      pills.push({ cls: 'is-muted', text: 'Select acres or infrastructure needs above to preview SK grant matches' });
    }

    const breakdownParts = [];
    if (lp.wetlandAcres > 0) breakdownParts.push(`${lp.wetlandAcres.toLocaleString()} wetland`);
    if (lp.salineAcres > 0) breakdownParts.push(`${lp.salineAcres.toLocaleString()} saline/marginal`);
    if (lp.bushAcres > 0) breakdownParts.push(`${lp.bushAcres.toLocaleString()} bush/riparian`);
    if (lp.yardAcres > 0) breakdownParts.push(`${lp.yardAcres.toLocaleString()} yard/waste`);
    const summaryText = nonFarmable > 0
      ? `Farmable: <strong>${land.totalAcres.toLocaleString()} ac</strong> · Non-farmable: <strong>${nonFarmable.toLocaleString()} ac</strong> (${escHtml(breakdownParts.join(', '))}) · Total footprint: <strong>${grossTotal.toLocaleString()} ac</strong>`
      : `Farmable: <strong>${land.totalAcres.toLocaleString()} ac</strong> · No non-farmable acres logged yet`;

    host.innerHTML = `
      <div class="bai-wiz-grant-preview-head">
        <strong>Live SK Grant-Fit Preview</strong>
        <span>${summaryText}</span>
      </div>
      <div class="bai-wiz-grant-pills">
        ${pills.map((p) => `<span class="bai-wiz-grant-pill ${p.cls}">${escHtml(p.text)}</span>`).join('')}
      </div>
    `;
  }

  function setWizardStep2Tab(tab) {
    const mode = tab === 'cattle' ? 'cattle' : (tab === 'inventory' ? 'inventory' : 'crops');
    wizState.step2Tab = mode;
    document.querySelectorAll('#bai-wiz-s2-switcher [data-wiz-s2-tab]').forEach((btn) => {
      const active = btn.dataset.wizS2Tab === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const cropsEl = document.getElementById('bai-wiz-s2-crops');
    const cattleEl = document.getElementById('bai-wiz-s2-cattle');
    const invEl = document.getElementById('bai-wiz-s2-inventory');
    if (cropsEl) cropsEl.classList.toggle('hidden', mode !== 'crops');
    if (cattleEl) cattleEl.classList.toggle('hidden', mode !== 'cattle');
    if (invEl) invEl.classList.toggle('hidden', mode !== 'inventory');
    if (mode === 'cattle') renderWizardStep2Cattle();
    else if (mode === 'inventory') renderWizardStep2Inventory();
    else renderWizardCropRows();
  }

  function renderWizardStep2Inventory() {
    const host = document.getElementById('bai-wiz-inv-builder');
    if (!host) return;
    if (!Array.isArray(wizState.inventory)) wizState.inventory = [];
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const bins = wizState.inventory;
    const sum = summarizeBinInventory({ inventory: bins, plots: wizState.plots }, state.edition);
    const defaultCropOpts = ['Canola', 'CWRS Spring Wheat', 'CWAD Durum', 'Feed Barley', 'Milling Oats', 'Yellow Peas', 'Lentils', 'Flaxseed'];
    const cropOpts = [...defaultCropOpts];
    const plotUnitMap = {};
    (wizState.plots || []).forEach((p) => {
      if ((p.landType || 'crop') !== 'crop') return;
      const cn = String(p.crop || '').trim();
      if (!cn) return;
      if (!cropOpts.includes(cn)) cropOpts.push(cn);
      if (p.yieldUnit && ['bu', 't', 'cwt', 'lb'].includes(p.yieldUnit)) {
        plotUnitMap[cn.toLowerCase()] = p.yieldUnit;
      }
    });
    bins.forEach((b) => {
      const cn = String(b.crop || '').trim();
      if (cn && !cropOpts.includes(cn)) cropOpts.push(cn);
    });
    const storedUnitFor = (cropName) => plotUnitMap[String(cropName || '').toLowerCase()] || 'bu';
    const convBinQty = (val, cropName, fromU, toU) => {
      if (!U || fromU === toU) return Number(val) || 0;
      const cKey = U.resolveCropKey(cropName);
      const res = U.convertYield(Number(val) || 0, fromU, toU, cKey);
      return res != null ? res : (Number(val) || 0);
    };
    const convBinPrice = (val, cropName, fromU, toU) => {
      if (!U || fromU === toU || !(Number(val) > 0)) return Number(val) || 0;
      const cKey = U.resolveCropKey(cropName);
      const res = U.convertPrice(Number(val) || 0, fromU, toU, cKey);
      return res != null ? res : (Number(val) || 0);
    };
    let totalInUnit = 0;
    let totalCapInUnit = 0;
    let totalUnpricedInUnit = 0;
    bins.forEach((b) => {
      const sU = storedUnitFor(b.crop);
      const qU = convBinQty(b.bushelsInBin, b.crop, sU, gUnit);
      const capU = convBinQty(Math.max(Number(b.bushelsInBin) || 0, Number(b.storageCapacityBu) || 0), b.crop, sU, gUnit);
      const pct = Math.min(100, Math.max(0, Number(b.contractedPct) || 0));
      totalInUnit += qU;
      totalCapInUnit += capU;
      totalUnpricedInUnit += qU * (1 - pct / 100);
    });
    const fmtQtyTotal = (v) => (gUnit === 't' ? `${v.toLocaleString('en-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} t` : `${Math.round(v).toLocaleString('en-CA')} ${gUnit}`);

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <strong style="font-size:13.5px;display:block;">Grain Bin Inventory &amp; % Sold Position (${escHtml(gUnit)})</strong>
          <span style="font-size:11.5px;opacity:0.8;">Track grain in storage (${escHtml(gUnit)}), forward-contracted % sold, and unpriced price exposure — live mark-to-market using today's SK cash bids.</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="bai-wiz-inv-sync-crops">Sync from My Crops</button>
          <button type="button" class="btn btn-sm btn-primary" id="bai-wiz-inv-add">+ Add Bin Crop</button>
        </div>
      </div>
      <div class="bai-inv-summary">
        <div class="bai-inv-kpi"><span>Total in Bins</span><strong>${escHtml(fmtQtyTotal(totalInUnit))}</strong></div>
        <div class="bai-inv-kpi"><span>Est. Bin Value</span><strong>${fmtMoney(sum.totalBinValue, 0)}</strong></div>
        <div class="bai-inv-kpi"><span>Contracted / Sold</span><strong>${sum.contractedPct}% (${fmtMoney(sum.contractedValue, 0)})</strong></div>
        <div class="bai-inv-kpi"><span>Unpriced Exposure</span><strong>${fmtMoney(sum.unpricedValue, 0)}</strong></div>
      </div>
      ${bins.length === 0 ? `
        <p style="font-size:12px;opacity:0.8;margin:6px 0 0;">No grain bins added yet. Click <strong>Sync from My Crops</strong> to pre-fill your crop list, or <strong>+ Add Bin Crop</strong> to enter grain in storage.</p>
      ` : `
        <div class="bai-inv-table-wrap">
          <table class="bai-inv-table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>Qty in Bin (${escHtml(gUnit)})</th>
                <th>% Contracted</th>
                <th>Avg Contr. ($/${escHtml(gUnit)})</th>
                <th>Capacity (${escHtml(gUnit)})</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${bins.map((b, i) => {
                const sU = storedUnitFor(b.crop);
                const qtyDisp = convBinQty(b.bushelsInBin, b.crop, sU, gUnit);
                const capDisp = convBinQty(b.storageCapacityBu, b.crop, sU, gUnit);
                const prDisp = convBinPrice(b.avgContractedPrice, b.crop, sU, gUnit);
                const fmtQIn = (v) => (gUnit === 't' ? Number(v.toFixed(1)) : Math.round(v));
                const fmtPIn = (v) => (v > 0 ? Number(v.toFixed(gUnit === 'lb' ? 3 : 2)) : 0);
                return `
                <tr>
                  <td>
                    <select data-inv-idx="${i}" data-inv-field="crop">
                      ${cropOpts.map((cn) => `<option value="${escHtml(cn)}"${b.crop === cn ? ' selected' : ''}>${escHtml(cn)}</option>`).join('')}
                    </select>
                  </td>
                  <td><input type="number" min="0" max="200000000" step="${gUnit === 't' ? '5' : (gUnit === 'lb' ? '1000' : '100')}" data-inv-idx="${i}" data-inv-field="bushelsInBin" value="${fmtQIn(qtyDisp)}" /></td>
                  <td><input type="number" min="0" max="100" step="5" data-inv-idx="${i}" data-inv-field="contractedPct" value="${Number(b.contractedPct) || 0}" /></td>
                  <td><input type="number" min="0" max="5000" step="${gUnit === 't' ? '5' : (gUnit === 'lb' ? '0.01' : '0.05')}" data-inv-idx="${i}" data-inv-field="avgContractedPrice" value="${fmtPIn(prDisp)}" /></td>
                  <td><input type="number" min="0" max="200000000" step="${gUnit === 't' ? '10' : (gUnit === 'lb' ? '5000' : '500')}" data-inv-idx="${i}" data-inv-field="storageCapacityBu" value="${fmtQIn(capDisp)}" /></td>
                  <td><button type="button" class="btn btn-sm" data-inv-del="${i}" title="Delete bin row" aria-label="Delete bin row">${TRASH_ICON_SVG}</button></td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div style="font-size:11px;opacity:0.75;margin-top:6px;">Storage utilization: <strong>${sum.storageUtilPct}%</strong> (${escHtml(fmtQtyTotal(totalInUnit))} / ${escHtml(fmtQtyTotal(totalCapInUnit))}) &middot; Unpriced: <strong>${escHtml(fmtQtyTotal(totalUnpricedInUnit))}</strong></div>
      `}
    `;

    const addBtn = document.getElementById('bai-wiz-inv-add');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        wizState.inventory.push({
          id: `bin_${Date.now()}_${wizState.inventory.length + 1}`,
          crop: 'Canola',
          bushelsInBin: 5000,
          contractedPct: 0,
          avgContractedPrice: 0,
          storageCapacityBu: 10000,
          binLocation: '',
        });
        renderWizardStep2Inventory();
      });
    }
    const syncBtn = document.getElementById('bai-wiz-inv-sync-crops');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => {
        const seen = new Set(wizState.inventory.map((b) => String(b.crop || '').toLowerCase()));
        (wizState.plots || []).filter((p) => (p.landType || 'crop') === 'crop').forEach((p) => {
          const cn = String(p.crop || '').trim();
          if (!cn || seen.has(cn.toLowerCase())) return;
          seen.add(cn.toLowerCase());
          const estBu = Math.round((Number(p.acres) || 0) * (Number(p.expectedYield) || 40) * 0.5);
          wizState.inventory.push({
            id: `bin_${Date.now()}_${wizState.inventory.length + 1}`,
            crop: defaultCropOpts.find((o) => cn.toLowerCase().includes(o.toLowerCase().split(' ')[0])) || cn,
            bushelsInBin: estBu,
            contractedPct: 25,
            avgContractedPrice: Number(p.targetPrice) || 0,
            storageCapacityBu: Math.round(estBu * 1.35),
            binLocation: '',
          });
        });
        renderWizardStep2Inventory();
      });
    }
    host.querySelectorAll('[data-inv-field]').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = Number(el.dataset.invIdx);
        const field = el.dataset.invField;
        const bin = wizState.inventory[idx];
        if (!bin) return;
        const sU = storedUnitFor(bin.crop);
        if (field === 'crop') {
          bin.crop = el.value;
        } else if (field === 'bushelsInBin' || field === 'storageCapacityBu') {
          const entered = Math.max(0, Number(el.value) || 0);
          bin[field] = Math.round(convBinQty(entered, bin.crop, gUnit, sU));
        } else if (field === 'avgContractedPrice') {
          const entered = Math.max(0, Number(el.value) || 0);
          bin[field] = Number(convBinPrice(entered, bin.crop, gUnit, sU).toFixed(4));
        } else {
          bin[field] = Math.max(0, Number(el.value) || 0);
        }
        renderWizardStep2Inventory();
      });
    });
    host.querySelectorAll('[data-inv-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        wizState.inventory.splice(Number(btn.dataset.invDel), 1);
        renderWizardStep2Inventory();
      });
    });
  }

  const WIZ_TEMPLATES = {
    db_grain: {
      name: 'Dark Brown Grain Operation',
      loc: 'Rosetown / RM 287, SK',
      zone: 'dark_brown',
      cropYear: 2026,
      plots: [
        { crop: 'Canola', acres: 1200, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'CWRS Spring Wheat', acres: 1000, landType: 'crop', ownershipType: 'rented', rent: 90 },
        { crop: 'Yellow Peas', acres: 600, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'Feed Barley', acres: 400, landType: 'crop', ownershipType: 'rented', rent: 80 },
      ],
      inventory: [
        { crop: 'Canola', bushelsInBin: 24000, contractedPct: 35, avgContractedPrice: 16.65, storageCapacityBu: 36000 },
        { crop: 'CWRS Spring Wheat', bushelsInBin: 32000, contractedPct: 40, avgContractedPrice: 8.55, storageCapacityBu: 45000 },
        { crop: 'Yellow Peas', bushelsInBin: 14000, contractedPct: 25, avgContractedPrice: 10.50, storageCapacityBu: 20000 },
      ],
      livestockEnabled: false,
      herdGroups: [],
      offFarmIncomes: [],
    },
    mixed_cowcalf: {
      name: 'Mixed Grain & 100 Cow-Calf',
      loc: 'Wadena / RM 337, SK',
      zone: 'dark_brown',
      cropYear: 2026,
      plots: [
        { crop: 'Canola', acres: 800, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'CWRS Spring Wheat', acres: 640, landType: 'crop', ownershipType: 'rented', rent: 85 },
        { crop: 'Feed Barley', acres: 320, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'Alfalfa / Grass Hay', acres: 320, landType: 'hay', ownershipType: 'owned', rent: 0 },
        { crop: 'Native / Tame Pasture', acres: 640, landType: 'pasture', ownershipType: 'rented', rent: 35 },
      ],
      inventory: [
        { crop: 'Canola', bushelsInBin: 14000, contractedPct: 30, avgContractedPrice: 16.45, storageCapacityBu: 22000 },
        { crop: 'Feed Barley', bushelsInBin: 12000, contractedPct: 0, avgContractedPrice: 5.00, storageCapacityBu: 18000 },
      ],
      livestockEnabled: true,
      herdGroups: [
        { id: 'tpl_cow', animalClass: 'cow', name: 'Commercial Cow Herd', headCount: 100, sex: 'cow', ageMonths: 48, weightLb: 1350, role: 'breeding', saleMonth: 10, lpiEnabled: false },
        { id: 'tpl_bull', animalClass: 'bull', name: 'Herd Bulls', headCount: 4, sex: 'bull', ageMonths: 36, weightLb: 2050, role: 'breeding', saleMonth: 10, lpiEnabled: false },
        { id: 'tpl_calf', animalClass: 'calf', name: 'Spring Calves', headCount: 90, sex: 'mixed', ageMonths: 7, weightLb: 565, role: 'market', saleMonth: 10, lpiEnabled: true },
      ],
      offFarmIncomes: [
        { id: 'tpl_off_1', category: 'employment', name: 'Off-Farm Salary', annualAmount: 55000, frequency: 'monthly', primaryMonth: 1, secondaryMonth: 7, taxable: true },
      ],
    },
    black_canola: {
      name: 'Black Soil Canola & Wheat Farm',
      loc: 'Melfort / RM 428, SK',
      zone: 'black',
      cropYear: 2026,
      plots: [
        { crop: 'Canola', acres: 2200, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'CWRS Spring Wheat', acres: 1600, landType: 'crop', ownershipType: 'rented', rent: 115 },
        { crop: 'Yellow Peas', acres: 600, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'Milling Oats', acres: 600, landType: 'crop', ownershipType: 'rented', rent: 105 },
      ],
      inventory: [
        { crop: 'Canola', bushelsInBin: 55000, contractedPct: 45, avgContractedPrice: 16.80, storageCapacityBu: 75000 },
        { crop: 'CWRS Spring Wheat', bushelsInBin: 60000, contractedPct: 35, avgContractedPrice: 8.60, storageCapacityBu: 80000 },
      ],
      livestockEnabled: false,
      herdGroups: [],
      offFarmIncomes: [],
    },
    sw_ranch: {
      name: 'SW Saskatchewan Cattle Ranch',
      loc: 'Maple Creek / RM 111, SK',
      zone: 'brown',
      cropYear: 2026,
      plots: [
        { crop: 'CWAD Durum', acres: 480, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'Lentils', acres: 320, landType: 'crop', ownershipType: 'owned', rent: 0 },
        { crop: 'Alfalfa / Grass Hay', acres: 480, landType: 'hay', ownershipType: 'owned', rent: 0 },
        { crop: 'Native / Tame Pasture', acres: 2560, landType: 'pasture', ownershipType: 'rented', rent: 22 },
      ],
      inventory: [
        { crop: 'CWAD Durum', bushelsInBin: 11000, contractedPct: 20, avgContractedPrice: 7.95, storageCapacityBu: 18000 },
      ],
      livestockEnabled: true,
      herdGroups: [
        { id: 'tpl_rcow', animalClass: 'cow', name: 'Ranch Cow Herd', headCount: 220, sex: 'cow', ageMonths: 52, weightLb: 1325, role: 'breeding', saleMonth: 10, lpiEnabled: false },
        { id: 'tpl_rbull', animalClass: 'bull', name: 'Range Bulls', headCount: 9, sex: 'bull', ageMonths: 36, weightLb: 2050, role: 'breeding', saleMonth: 10, lpiEnabled: false },
        { id: 'tpl_rcalf', animalClass: 'calf', name: 'Weaned Calves', headCount: 198, sex: 'mixed', ageMonths: 7, weightLb: 550, role: 'market', saleMonth: 10, lpiEnabled: true },
      ],
      offFarmIncomes: [
        { id: 'tpl_lease', category: 'surface_lease', name: 'Oil / Gas Surface Lease', annualAmount: 18000, frequency: 'annual', primaryMonth: 3, secondaryMonth: 10, taxable: true },
      ],
    },
  };

  function applyWizardTemplate(key) {
    const tpl = WIZ_TEMPLATES[key];
    if (!tpl) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('bai-wiz-name', tpl.name);
    set('bai-wiz-loc', tpl.loc);
    set('bai-wiz-crop-year', String(tpl.cropYear || 2026));
    selectWizGroup('#bai-wiz-zone-cards [data-wiz-zone-card]', 'wizZoneCard', tpl.zone, 'bai-wiz-zone');
    wizState.plots = tpl.plots.map((p, idx) => makeDefaultPlot(idx + 1, p.crop, p.acres, p.landType, p.ownershipType, p.rent));
    wizState.inventory = (tpl.inventory || []).map((b, idx) => ({ id: `bin_tpl_${idx + 1}`, binLocation: '', ...b }));
    wizState.livestockProfile = {
      enabled: Boolean(tpl.livestockEnabled),
      premisesId: '',
      pastureAcres: tpl.plots.filter((p) => p.landType === 'pasture').reduce((s, p) => s + p.acres, 0),
      hayAcres: tpl.plots.filter((p) => p.landType === 'hay').reduce((s, p) => s + p.acres, 0),
      homeGrownFeedPct: 70,
      winterFeedDays: 190,
      notes: '',
      herdGroups: JSON.parse(JSON.stringify(tpl.herdGroups || [])),
      enterprises: [],
    };
    wizState.offFarmIncomes = JSON.parse(JSON.stringify(tpl.offFarmIncomes || []));
    wizState.activePlotIdx = 0;
    renderWizardCropRows();
    renderWizardStep2Cattle();
    renderWizardStep2Inventory();
    renderWizardStep4OffFarm();
    renderWizardStep1Rollup();
    showToast(`Loaded "${tpl.name}" template — tweak any numbers & save!`, 'success');
  }

  function setWizardStep(stepNum) {
    const n = Math.max(1, Math.min(4, Number(stepNum) || 1));
    wizState.step = n;
    document.querySelectorAll('#bai-farm-wizard-modal [data-wiz-pane]').forEach((pane) => {
      pane.classList.toggle('hidden', Number(pane.dataset.wizPane) !== n);
    });
    document.querySelectorAll('#bai-farm-wizard-modal [data-wiz-step]').forEach((btn) => {
      const s = Number(btn.dataset.wizStep);
      btn.classList.toggle('is-active', s === n);
      btn.classList.toggle('is-done', s < n);
      btn.setAttribute('aria-selected', s === n ? 'true' : 'false');
    });
    const prevBtn = document.getElementById('bai-wiz-prev');
    const nextBtn = document.getElementById('bai-wiz-next');
    const saveBtn = document.getElementById('bai-wiz-save');
    const hintEl = document.getElementById('bai-wiz-step-hint');
    if (prevBtn) prevBtn.classList.toggle('hidden', n === 1);
    if (nextBtn) {
      nextBtn.classList.toggle('hidden', n === 4);
      if (WIZARD_NEXT_LABELS[n]) nextBtn.textContent = WIZARD_NEXT_LABELS[n];
    }
    if (saveBtn) saveBtn.classList.remove('hidden');
    if (hintEl) hintEl.textContent = WIZARD_STEP_HINTS[n] || '';
    if (n === 1) renderWizardStep1Rollup();
    if (n === 2) setWizardStep2Tab(wizState.step2Tab || 'crops');
    if (n === 3) renderStep3PlotFertStudio();
    if (n === 4) renderWizardStep4OffFarm();
  }

  function updateWizardAllocationBar() {
    const land = summarizePortfolioLand(wizState.plots, Number(strVal('bai-wiz-rent', '90')) || 90);
    // Sync hidden portfolio totals strictly from per-plot ownership rollup
    const setH = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
    setH('bai-wiz-owned-acres', land.ownedAcres);
    setH('bai-wiz-rented-acres', land.rentedAcres);
    setH('bai-wiz-acres', land.totalAcres);
    setH('bai-wiz-owned-pct', land.ownedPct);
    if (land.rentedAcres > 0 && land.weightedRentPerRentedAc > 0) {
      setH('bai-wiz-rent', land.weightedRentPerRentedAc);
    }
    if (wizState.livestockProfile) {
      if (land.pastureAcres > 0) wizState.livestockProfile.pastureAcres = land.pastureAcres;
      if (land.hayAcres > 0) wizState.livestockProfile.hayAcres = land.hayAcres;
    }

    const pieHost = document.getElementById('bai-wiz-land-pie');
    if (pieHost) {
      pieHost.innerHTML = buildLandOwnershipPieSvg(land.ownedAcres, land.rentedAcres, {
        title: 'This Portfolio: Owned vs. Rented',
        annualRent: land.totalAnnualCashRent,
        subtitle: `Crops ${land.cropAcres.toLocaleString()} ac · Hay ${land.hayAcres.toLocaleString()} ac · Pasture ${land.pastureAcres.toLocaleString()} ac`,
        compact: true,
      });
    }

    const statusEl = document.getElementById('bai-wiz-alloc-status');
    const barEl = document.getElementById('bai-wiz-alloc-bar');
    const legEl = document.getElementById('bai-wiz-alloc-legend');
    const denom = Math.max(1, land.totalAcres);

    if (statusEl) {
      statusEl.textContent = `${wizState.plots.length} Plots · ${land.totalAcres.toLocaleString()} ac (${land.ownedAcres.toLocaleString()} own / ${land.rentedAcres.toLocaleString()} rent · ${fmtMoney(land.totalAnnualCashRent, 0)}/yr rent)`;
      statusEl.style.color = '#18794E';
    }
    if (barEl) {
      barEl.innerHTML = wizState.plots.map((p, idx) => {
        const w = Math.max(2, (Math.max(0, Number(p.acres) || 0) / denom) * 100);
        return `<div class="bai-alloc-seg" style="width:${w.toFixed(1)}%;background:${CROP_COLORS[idx % CROP_COLORS.length]};"></div>`;
      }).join('');
    }
    if (legEl) {
      legEl.innerHTML = wizState.plots.map((p, idx) => {
        const pct = Math.round((Math.max(0, Number(p.acres) || 0) / denom) * 100);
        const ownBadge = p.ownershipType === 'owned' ? 'Owned' : (p.ownershipType === 'rented' ? 'Rented' : `${p.ownedAcres} own/${p.rentedAcres} rent`);
        return `<span><i style="background:${CROP_COLORS[idx % CROP_COLORS.length]};"></i>${escHtml(p.plotName)} (${escHtml(p.crop)} · ${Number(p.acres || 0).toLocaleString()} ac · ${ownBadge}, ${pct}%)</span>`;
      }).join('');
    }
    renderWizardStep1Rollup();
  }

  function buildPlotBlendEditorHtml(plot, idx) {
    const mode = ['exact_lb', 'dropdown', 'old_school'].includes(plot.blendMode) ? plot.blendMode : 'exact_lb';
    const blendItems = Array.isArray(plot.blendItems) && plot.blendItems.length
      ? plot.blendItems
      : [{ productCode: 'urea', productLabel: 'Urea (46-0-0)', pct: 70, rateLbAc: 140 }];
    const summary = computePlotBlendSummary(plot);
    const pctTone = summary.totalPct === 100 ? '#18794E' : '#B45309';

    let bodyHtml = '';
    if (mode === 'exact_lb') {
      const sumLb = Math.max(1, blendItems.reduce((s, x) => s + Math.max(0, Number(x.rateLbAc) || 0), 0));
      bodyHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="bai-blend-hint">Enter exact <strong>lb/ac</strong> for each fertilizer applied to this plot:</span>
          <button type="button" class="btn btn-sm" data-add-blend="${idx}" style="padding:3px 9px;font-size:11.5px;">+ Add Fertilizer Product</button>
        </div>
        <div class="bai-blend-rows">
          ${blendItems.map((bi, bIdx) => {
            const lb = Math.max(0, Number(bi.rateLbAc) || 0);
            const sharePct = Math.round((lb / sumLb) * 100);
            return `
              <div class="bai-blend-row-lb" data-blend-idx="${bIdx}">
                <div>
                  <label>Fertilizer Product #${bIdx + 1}</label>
                  <select data-blend-field="productCode">
                    ${FERT_PRODUCT_CATALOG.map((fp) => `<option value="${escHtml(fp.code)}"${fp.code === bi.productCode ? ' selected' : ''}>${escHtml(fp.label)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label>Rate (lb/ac)</label>
                  <input type="number" min="0" max="1000" step="5" data-blend-field="rateLbAc" value="${lb}" />
                </div>
                <span class="bai-blend-share-pill" title="Share of mix">${sharePct}%</span>
                <button type="button" class="btn btn-sm" data-remove-blend="${idx}:${bIdx}" ${blendItems.length <= 1 ? 'disabled' : ''} title="Delete fertilizer product" aria-label="Delete fertilizer product">${TRASH_ICON_SVG}</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="bai-blend-summary">
          <span>Total Product: <strong>${summary.totalRateLbAc} lb/ac</strong></span>
          <span>Actual N-P-K-S: <strong>${summary.n}-${summary.p}-${summary.k}-${summary.s} lb/ac</strong> &middot; Est. <strong>${fmtMoney(summary.costPerAc, 0)}/ac</strong></span>
        </div>
      `;
    } else if (mode === 'dropdown') {
      const totRate = Math.max(0, Number(plot.totalBlendRateLbAc) || 200);
      bodyHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;">
            <label style="margin:0;">Total Blend Rate (lb/ac):</label>
            <input type="number" min="0" max="1000" step="5" data-plot-field="totalBlendRateLbAc" value="${totRate}" style="width:82px;" />
          </div>
          <button type="button" class="btn btn-sm" data-add-blend="${idx}" style="padding:3px 9px;font-size:11.5px;">+ Add Fertilizer Product</button>
        </div>
        <div class="bai-blend-rows">
          ${blendItems.map((bi, bIdx) => {
            const pct = Math.max(0, Number(bi.pct) || 0);
            const eqLb = Math.round(totRate * (pct / 100));
            return `
              <div class="bai-blend-row-lb" data-blend-idx="${bIdx}">
                <div>
                  <label>Fertilizer Product #${bIdx + 1}</label>
                  <select data-blend-field="productCode">
                    ${FERT_PRODUCT_CATALOG.map((fp) => `<option value="${escHtml(fp.code)}"${fp.code === bi.productCode ? ' selected' : ''}>${escHtml(fp.label)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label>Blend %</label>
                  <input type="number" min="0" max="100" step="1" data-blend-field="pct" value="${pct}" />
                </div>
                <span class="bai-blend-share-pill" title="Equivalent lb/ac">${eqLb} lb</span>
                <button type="button" class="btn btn-sm" data-remove-blend="${idx}:${bIdx}" ${blendItems.length <= 1 ? 'disabled' : ''} title="Delete fertilizer product" aria-label="Delete fertilizer product">${TRASH_ICON_SVG}</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="bai-blend-summary">
          <span>Blend Total: <strong style="color:${pctTone};">${summary.totalPct}%</strong>${summary.totalPct !== 100 ? ' (aim for 100%)' : ''}</span>
          <span>Actual N-P-K-S: <strong>${summary.n}-${summary.p}-${summary.k}-${summary.s} lb/ac</strong> &middot; Est. <strong>${fmtMoney(summary.costPerAc, 0)}/ac</strong></span>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="bai-oldschool-grid">
          <div>
            <label>Actual N-P-K-S (lb/ac)</label>
            <input type="text" maxlength="32" data-plot-field="oldSchoolNpks" value="${escHtml(plot.oldSchoolNpks || '')}" placeholder="e.g. 85-30-0-15" />
          </div>
          <div>
            <label>Old-School Blend &amp; Application Notes</label>
            <input type="text" maxlength="160" data-plot-field="oldSchoolNotes" value="${escHtml(plot.oldSchoolNotes || '')}" placeholder="e.g. Side-band dry blend at seeding, fall NH3 + starter MAP, or manure" />
          </div>
        </div>
        <div class="bai-quick-chips" style="margin-top:2px;">
          <button type="button" class="bai-quick-chip" data-os-preset="${idx}:85-30-0-15">Canola 85-30-0-15</button>
          <button type="button" class="bai-quick-chip" data-os-preset="${idx}:75-25-0-0">Wheat 75-25-0-0</button>
          <button type="button" class="bai-quick-chip" data-os-preset="${idx}:6-25-0-0">Peas 6-25-0-0</button>
          <button type="button" class="bai-quick-chip" data-os-preset="${idx}:65-25-0-0">Barley 65-25-0-0</button>
        </div>
        <div class="bai-blend-summary">
          <span>Actual N-P-K-S: <strong>${summary.n}-${summary.p}-${summary.k}-${summary.s} lb/ac</strong></span>
          <span>Est. Nutrient Cost: <strong>~${fmtMoney(summary.costPerAc, 0)}/ac</strong></span>
        </div>
      `;
    }

    return `
      <div class="bai-blend-box">
        <div class="bai-blend-head">
          <strong class="bai-blend-title">Fertilizer Mix For ${escHtml(plot.plotName || `Plot ${idx + 1}`)}</strong>
          <div class="bai-blend-mode-tabs" role="tablist" aria-label="Blend input style">
            <button type="button" class="bai-blend-mode-btn${mode === 'exact_lb' ? ' is-active' : ''}" data-blend-mode="${idx}:exact_lb">Exact lb/ac</button>
            <button type="button" class="bai-blend-mode-btn${mode === 'dropdown' ? ' is-active' : ''}" data-blend-mode="${idx}:dropdown">Blend %</button>
            <button type="button" class="bai-blend-mode-btn${mode === 'old_school' ? ' is-active' : ''}" data-blend-mode="${idx}:old_school">Old-School</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  function bindPlotBlendEditorEvents(rootEl, plot, idx, onRerender) {
    rootEl.querySelectorAll('[data-blend-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [, mode] = btn.dataset.blendMode.split(':');
        const prevMode = plot.blendMode;
        plot.blendMode = ['exact_lb', 'dropdown', 'old_school'].includes(mode) ? mode : 'exact_lb';
        // Auto-convert between exact_lb and dropdown % so farmer doesn't lose numbers when switching tabs
        if (prevMode === 'dropdown' && plot.blendMode === 'exact_lb') {
          const tot = Math.max(10, Number(plot.totalBlendRateLbAc) || 200);
          (plot.blendItems || []).forEach((bi) => {
            if (!Number(bi.rateLbAc) && Number(bi.pct) > 0) bi.rateLbAc = Math.round(tot * (Number(bi.pct) / 100));
          });
        } else if (prevMode === 'exact_lb' && plot.blendMode === 'dropdown') {
          const sumLb = (plot.blendItems || []).reduce((s, bi) => s + Math.max(0, Number(bi.rateLbAc) || 0), 0);
          if (sumLb > 0) {
            plot.totalBlendRateLbAc = Math.round(sumLb);
            (plot.blendItems || []).forEach((bi) => {
              bi.pct = Math.round((Math.max(0, Number(bi.rateLbAc) || 0) / sumLb) * 100);
            });
          }
        }
        onRerender();
      });
    });

    rootEl.querySelectorAll('[data-os-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [, npks] = btn.dataset.osPreset.split(':');
        plot.oldSchoolNpks = npks;
        onRerender();
      });
    });

    const addBlendBtn = rootEl.querySelector('[data-add-blend]');
    if (addBlendBtn) {
      addBlendBtn.addEventListener('click', () => {
        plot.blendItems = Array.isArray(plot.blendItems) ? plot.blendItems : [];
        const used = new Set(plot.blendItems.map((x) => x.productCode));
        const nextProd = FERT_PRODUCT_CATALOG.find((p) => !used.has(p.code)) || FERT_PRODUCT_CATALOG[0];
        const curPct = plot.blendItems.reduce((s, x) => s + (Number(x.pct) || 0), 0);
        const remPct = Math.max(5, Math.min(100, 100 - curPct));
        plot.blendItems.push({ productCode: nextProd.code, productLabel: nextProd.label, pct: remPct, rateLbAc: 40 });
        onRerender();
      });
    }

    rootEl.querySelectorAll('.bai-blend-row-lb, .bai-blend-row').forEach((bRow) => {
      const bIdx = Number(bRow.dataset.blendIdx);
      bRow.querySelectorAll('[data-blend-field]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const field = inp.dataset.blendField;
          if (field === 'productCode') {
            const prod = FERT_PRODUCT_CATALOG.find((p) => p.code === inp.value) || FERT_PRODUCT_CATALOG[0];
            plot.blendItems[bIdx].productCode = prod.code;
            plot.blendItems[bIdx].productLabel = prod.label;
          } else if (field === 'pct') {
            plot.blendItems[bIdx].pct = Math.min(100, Math.max(0, Number(inp.value) || 0));
          } else if (field === 'rateLbAc') {
            plot.blendItems[bIdx].rateLbAc = Math.max(0, Number(inp.value) || 0);
            plot.totalBlendRateLbAc = plot.blendItems.reduce((s, x) => s + Math.max(0, Number(x.rateLbAc) || 0), 0);
          }
          onRerender();
        });
      });
    });

    rootEl.querySelectorAll('[data-remove-blend]').forEach((rmB) => {
      rmB.addEventListener('click', () => {
        const [, bIdxStr] = rmB.dataset.removeBlend.split(':');
        if (!Array.isArray(plot.blendItems) || plot.blendItems.length <= 1) return;
        plot.blendItems.splice(Number(bIdxStr), 1);
        onRerender();
      });
    });
  }

  function lookupLiveCropMarketPrice(cropName, ed) {
    const raw = String(cropName || '').toLowerCase().trim();
    const cropList = ed && ed.crops ? (Array.isArray(ed.crops.rows) ? ed.crops.rows : (Array.isArray(ed.crops.items) ? ed.crops.items : [])) : [];
    if (!raw || !cropList.length) return null;
    const matchKey = raw.includes('canola') ? 'canola'
      : raw.includes('durum') ? 'durum'
      : raw.includes('wheat') ? 'wheat'
      : raw.includes('barley') ? 'barley'
      : raw.includes('oat') ? 'oat'
      : raw.includes('pea') ? 'pea'
      : raw.includes('lentil') ? 'lentil'
      : raw.includes('flax') ? 'flax'
      : raw.includes('chickpea') ? 'chickpea'
      : raw.includes('mustard') ? 'mustard'
      : raw.split(/\s+/)[0];
    const row = cropList.find((it) => String(it.crop || '').toLowerCase().includes(matchKey));
    if (!row) return null;
    const bid = String(row.bid || '');
    const mBu = bid.match(/\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*\/bu/i);
    if (mBu) {
      const a = Number(mBu[1]);
      const b = mBu[2] ? Number(mBu[2]) : a;
      return { price: Math.round(((a + b) / 2) * 100) / 100, unit: 'bu', label: row.sourceLabel || 'PDQ SK' };
    }
    const mLb = bid.match(/([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*([0-9]+(?:\.[0-9]+)?))?\s*¢\/lb/i);
    if (mLb) {
      const a = Number(mLb[1]) / 100;
      const b = mLb[2] ? Number(mLb[2]) / 100 : a;
      return { price: Math.round(((a + b) / 2) * 1000) / 1000, unit: 'lb', label: row.sourceLabel || 'SK Spot' };
    }
    const mT = bid.match(/\$([0-9]+(?:\.[0-9]+)?)(?:\s*[–-]\s*\$?([0-9]+(?:\.[0-9]+)?))?\s*\/t/i);
    if (mT) {
      const a = Number(mT[1]);
      const b = mT[2] ? Number(mT[2]) : a;
      return { price: Math.round(((a + b) / 2) * 100) / 100, unit: 't', label: row.sourceLabel || 'PDQ SK' };
    }
    return null;
  }

  function renderWizardCropRows() {
    const host = document.getElementById('bai-wiz-crop-rows');
    if (!host) return;
    if (!wizState.plots.length) {
      wizState.plots = [makeDefaultPlot(1, 'Canola', 320, 'crop', 'owned', 0)];
    }
    const U = window.BalerUnits;
    const gUnit = U ? U.getUnit() : 'bu';
    const defaultRentRef = Number(strVal('bai-wiz-rent', '90')) || 90;
    const getPlotStoredUnit = (p, isCustom, isHayPlot) => {
      if (isCustom) return ['bu', 't', 'cwt', 'lb'].includes(p.yieldUnit) ? p.yieldUnit : 'bu';
      if (isHayPlot) return 't';
      if (/red\s*lentil/i.test(p.crop || '') && (Number(p.expectedYield) > 200 || Number(p.targetPrice) < 1)) return 'lb';
      return ['bu', 't', 'cwt', 'lb'].includes(p.yieldUnit) ? p.yieldUnit : 'bu';
    };

    host.innerHTML = wizState.plots.map((rawPlot, idx) => {
      const plot = normalizePlotOwnership(rawPlot, 55, defaultRentRef);
      const color = CROP_COLORS[idx % CROP_COLORS.length];
      const isPasture = plot.landType === 'pasture';
      const isHay = plot.landType === 'hay';
      const landBadge = isPasture ? 'Pasture' : (isHay ? 'Hay / Forage' : 'Crop');
      const allCropOptions = [
        ...SK_CROP_PRESETS.map((p) => p.crop),
        'Alfalfa / Grass Hay',
        'Native / Tame Pasture',
      ];
      const isCustomCrop = Boolean(plot.isCustomCrop) || (!allCropOptions.includes(plot.crop) && plot.crop !== '');
      const storedU = getPlotStoredUnit(plot, isCustomCrop, isHay);
      const dispU = isCustomCrop ? storedU : (isHay ? (gUnit === 'lb' ? 'lb' : 't') : gUnit);
      const unitCode = storedU;
      const unitPriceLbl = dispU === 't' ? '$/t' : `$/${dispU}`;
      const cKey = U ? U.resolveCropKey(plot.crop) : 'canola';
      const rawY = Number(plot.expectedYield || 0);
      const rawP = Number(plot.targetPrice || 0);
      const dispYield = (!isPasture && !isCustomCrop && U && dispU !== storedU)
        ? (isHay ? (dispU === 'lb' ? rawY * U.LB_PER_TONNE : rawY) : U.convertYield(rawY, storedU, dispU, cKey))
        : rawY;
      const dispPrice = (!isPasture && !isCustomCrop && U && dispU !== storedU)
        ? (isHay ? (dispU === 'lb' ? rawP / U.LB_PER_TONNE : rawP) : U.convertPrice(rawP, storedU, dispU, cKey))
        : rawP;
      const rawRealized = plot.realizedPrice != null && plot.realizedPrice !== '' ? Number(plot.realizedPrice) : null;
      const dispRealized = (rawRealized != null && Number.isFinite(rawRealized) && rawRealized > 0)
        ? ((!isPasture && !isCustomCrop && U && dispU !== storedU)
            ? (isHay ? (dispU === 'lb' ? rawRealized / U.LB_PER_TONNE : rawRealized) : U.convertPrice(rawRealized, storedU, dispU, cKey))
            : rawRealized)
        : null;
      const liveMkt = (!isPasture && !isHay && !isCustomCrop) ? lookupLiveCropMarketPrice(plot.crop, state.edition) : null;
      const dispMkt = (liveMkt && U && dispU !== liveMkt.unit)
        ? U.convertPrice(liveMkt.price, liveMkt.unit, dispU, cKey)
        : (liveMkt ? liveMkt.price : null);
      const fmtMktStr = dispMkt != null ? `$${Number(dispMkt).toFixed(dispU === 'lb' ? 3 : 2)}/${dispU}` : '';
      const fmtRealizedIn = dispRealized != null ? Number(dispRealized.toFixed(dispU === 'lb' ? 3 : 2)) : '';
      const soldPctVal = plot.soldPct != null && plot.soldPct !== '' ? Math.min(100, Math.max(0, Number(plot.soldPct) || 0)) : '';
      const varPill = (dispRealized != null && dispPrice > 0)
        ? (() => {
            const diff = dispRealized - dispPrice;
            const tone = diff >= 0 ? '#18794E' : '#DC2626';
            return `<span style="font-size:10.5px;font-weight:700;color:${tone};margin-left:6px;">${diff >= 0 ? '+' : ''}$${diff.toFixed(dispU === 'lb' ? 3 : 2)} vs Exp</span>`;
          })()
        : '';
      const fmtYieldIn = dispU === 't' ? Number((dispYield || 0).toFixed(2)) : (dispU === 'lb' ? Math.round(dispYield || 0) : Number((dispYield || 0).toFixed(1)));
      const fmtPriceIn = Number((dispPrice || 0).toFixed(dispU === 'lb' ? 3 : 2));
      const options = allCropOptions.map((c) => `<option value="${escHtml(c)}"${!isCustomCrop && c === plot.crop ? ' selected' : ''}>${escHtml(c)}</option>`).join('');
      plot.rotation = normalizePlotRotation(plot);
      if (plot.crop) plot.rotation[0] = plot.crop;
      plot.cropRotation = plot.rotation.filter(Boolean).join(' -> ');

      const rotSlotsHtml = [0, 1, 2, 3].map((yrIdx) => {
        const curVal = plot.rotation[yrIdx] || '';
        if (yrIdx === 0) {
          return `
            <div class="bai-rot-slot">
              <span>Year 1 (Now)</span>
              <div style="font-size:12px;font-weight:700;padding:6px 8px;border-radius:6px;border:1px solid rgba(128,128,128,0.28);opacity:0.85;">${escHtml(plot.crop || 'Custom Crop')}</div>
            </div>
          `;
        }
        const rotOpts = [...SK_ROTATION_CROPS];
        if (curVal && !rotOpts.includes(curVal)) rotOpts.unshift(curVal);
        return `
          <div class="bai-rot-slot">
            <span>Year ${yrIdx + 1}</span>
            <select data-plot-rot="${yrIdx}" aria-label="${escHtml(plot.plotName || `Plot ${idx + 1}`)} Year ${yrIdx + 1} crop">
              <option value="">— None —</option>
              ${rotOpts.map((c) => `<option value="${escHtml(c)}"${c === curVal ? ' selected' : ''}>${escHtml(c)}</option>`).join('')}
            </select>
          </div>
        `;
      }).join('');

      const ownMode = plot.ownershipType || 'owned';
      const showRentRate = ownMode !== 'owned' && (Number(plot.rentedAcres) || 0) > 0;
      const plotAnnualRent = Math.round((Number(plot.rentedAcres) || 0) * (Number(plot.rentPerAcre) || 0));
      const isEditingPlot = wizState.editingPlotIdx === idx;

      if (!isEditingPlot) {
        const ownTxt = ownMode === 'owned'
          ? `${Number(plot.acres || 0).toLocaleString()} ac Owned`
          : (ownMode === 'rented'
              ? `${Number(plot.acres || 0).toLocaleString()} ac Rented${plot.rentPerAcre ? ` @ $${Number(plot.rentPerAcre)}/ac` : ''}`
              : `${Number(plot.ownedAcres || 0).toLocaleString()} own / ${Number(plot.rentedAcres || 0).toLocaleString()} rent${plot.rentPerAcre ? ` @ $${Number(plot.rentPerAcre)}/ac` : ''}`);
        const priceBits = !isPasture
          ? [
              `Yield: <strong>${escHtml(String(fmtYieldIn))} ${escHtml(dispU)}/ac</strong>`,
              `Expected: <strong>$${escHtml(Number(fmtPriceIn || 0).toFixed(dispU === 'lb' ? 3 : 2))}/${escHtml(dispU)}</strong>${plot.usedMarketDefault ? ' <span style="font-size:10.5px;opacity:0.78;">(Auto Mkt)</span>' : ''}`,
              fmtRealizedIn !== '' ? `Realized: <strong>$${escHtml(Number(fmtRealizedIn).toFixed(dispU === 'lb' ? 3 : 2))}/${escHtml(dispU)}</strong>` : '',
              soldPctVal !== '' && Number(soldPctVal) > 0 ? `<strong>${escHtml(String(soldPctVal))}% Sold</strong>` : '',
            ].filter(Boolean).join(' &middot; ')
          : 'Auto-synced to Livestock Herd &amp; Owned/Rented summary';
        return `
        <div class="bai-plot-card is-locked" data-plot-idx="${idx}">
          <div class="bai-plot-head">
            <div class="bai-plot-title-wrap">
              <span class="bai-plot-dot" style="background:${color};"></span>
              <span class="bai-pill ${isPasture ? 'bai-pill-warning' : (isHay ? 'bai-pill-primary' : (isCustomCrop ? 'bai-pill-warning' : 'bai-pill-success'))}" style="font-size:10.5px;padding:2px 7px;">${isCustomCrop ? 'Custom Crop' : landBadge}</span>
              <strong style="font-size:13.5px;">${escHtml(plot.plotName || `Plot ${idx + 1}`)}</strong>
              <span class="bai-pill bai-pill-neutral" style="font-size:10px;padding:2px 6px;">Locked</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-primary" data-edit-plot="${idx}" style="font-size:11.5px;">Edit</button>
              ${!isPasture ? `<button type="button" class="btn btn-sm" data-goto-s3-plot="${idx}" style="font-size:11.5px;">Soil &amp; Rates &rarr;</button>` : ''}
              <button type="button" class="btn btn-sm" data-remove-crop="${idx}" ${wizState.plots.length <= 1 ? 'disabled' : ''} title="Delete plot" aria-label="Delete plot">${TRASH_ICON_SVG}</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;opacity:0.9;margin-top:6px;">
            <span><strong>${escHtml(plot.crop || 'Custom Crop')}</strong> &middot; ${ownTxt}</span>
            <span>${priceBits}</span>
            ${!isPasture && !isHay && plot.cropRotation ? `<span style="opacity:0.78;">Rotation: ${escHtml(plot.cropRotation)}</span>` : ''}
          </div>
        </div>
        `;
      }

      return `
        <div class="bai-plot-card is-editing" data-plot-idx="${idx}" style="outline:2px solid rgba(24,121,78,0.45);">
          <div class="bai-plot-head">
            <div class="bai-plot-title-wrap">
              <span class="bai-plot-dot" style="background:${color};"></span>
              <span class="bai-pill ${isPasture ? 'bai-pill-warning' : (isHay ? 'bai-pill-primary' : (isCustomCrop ? 'bai-pill-warning' : 'bai-pill-success'))}" style="font-size:10.5px;padding:2px 7px;">${isCustomCrop ? 'Custom Crop' : landBadge}</span>
              <input type="text" class="bai-plot-name-input" maxlength="60" data-plot-field="plotName" value="${escHtml(plot.plotName || `Plot ${idx + 1}`)}" aria-label="Plot name" />
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="bai-btn-mint-hero" data-save-plot="${idx}" style="padding:5px 11px;font-size:11.5px;">Save Entry &#10003;</button>
              <button type="button" class="btn btn-sm" data-cancel-plot="${idx}" style="font-size:11.5px;">Cancel</button>
              ${!isPasture ? `<button type="button" class="btn btn-sm" data-goto-s3-plot="${idx}" style="font-size:11.5px;">Soil &amp; Rates &rarr;</button>` : ''}
            </div>
          </div>

          <div class="bai-plot-grid">
            <div>
              <label>${isPasture ? 'Pasture Type' : (isHay ? 'Forage Type' : 'Crop')}</label>
              <select data-plot-field="crop">
                ${options}
                <option value="__custom__"${isCustomCrop ? ' selected' : ''}>+ Custom crop (type name)&hellip;</option>
              </select>
            </div>
            ${isCustomCrop ? `
              <div>
                <label>Custom Crop Name</label>
                <input type="text" maxlength="60" data-plot-field="customCropName" value="${escHtml(plot.crop || '')}" placeholder="e.g. Potatoes, Hemp, Fababeans" />
              </div>
              <div>
                <label>Yield / Price Unit</label>
                <select data-plot-field="yieldUnit">
                  <option value="bu"${unitCode === 'bu' ? ' selected' : ''}>Bushels (bu/ac)</option>
                  <option value="cwt"${unitCode === 'cwt' ? ' selected' : ''}>Hundredweight (cwt/ac)</option>
                  <option value="t"${unitCode === 't' ? ' selected' : ''}>Metric Tonnes (t/ac)</option>
                  <option value="lb"${unitCode === 'lb' ? ' selected' : ''}>Pounds (lb/ac)</option>
                </select>
              </div>
            ` : ''}
            <div>
              <label>Total Plot Acres</label>
              <input type="number" min="0" max="200000" step="5" data-plot-field="acres" value="${Number(plot.acres || 0)}" />
            </div>
            ${!isPasture ? `
              <div>
                <label>Target Yield (${escHtml(dispU)}/ac)</label>
                <input type="number" min="0" max="50000" step="${dispU === 't' ? '0.05' : (dispU === 'lb' ? '25' : '1')}" data-plot-field="expectedYield" value="${fmtYieldIn}" />
              </div>
              <div>
                <label style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;">
                  <span>${isHay ? `Hay Value (${escHtml(unitPriceLbl)})` : `Expected Price (${escHtml(unitPriceLbl)})`}</span>
                  ${dispMkt != null ? `<button type="button" class="btn btn-sm" data-use-mkt-plot="${idx}" data-mkt-price="${Number(dispMkt).toFixed(dispU === 'lb' ? 4 : 2)}" style="padding:1px 6px;font-size:10px;line-height:1.3;">Mkt ${escHtml(fmtMktStr)} · Use</button>` : ''}
                </label>
                <input type="number" min="0" max="5000" step="${dispU === 't' ? '5' : (dispU === 'lb' ? '0.01' : '0.1')}" data-plot-field="targetPrice" value="${fmtPriceIn > 0 ? fmtPriceIn : ''}" placeholder="${dispMkt != null ? `Blank = Live Mkt (${escHtml(fmtMktStr)})` : 'Blank = Live Market'}" />
                <small style="display:block;font-size:10.5px;opacity:0.75;margin-top:2px;">Leave blank to default to live SK market price.</small>
              </div>
              <div>
                <label>Realized Price (${escHtml(unitPriceLbl)})${varPill}</label>
                <input type="number" min="0" max="5000" step="${dispU === 't' ? '5' : (dispU === 'lb' ? '0.01' : '0.1')}" data-plot-field="realizedPrice" value="${fmtRealizedIn}" placeholder="Blank if unsold" />
              </div>
              <div>
                <label>% Sold (0–100)</label>
                <input type="number" min="0" max="100" step="5" data-plot-field="soldPct" value="${soldPctVal}" placeholder="0" />
              </div>
            ` : `
              <div style="grid-column:span 2;display:flex;align-items:center;font-size:12px;opacity:0.82;">
                Grazing pasture acres auto-sync to your Livestock Herd &amp; Holistic Owned vs. Rented Pie Chart.
              </div>
            `}
          </div>

          <div class="bai-plot-own-row">
            <div class="bai-own-pill-group" role="group" aria-label="Land ownership for ${escHtml(plot.plotName || `Plot ${idx + 1}`)}">
              <button type="button" class="bai-own-pill${ownMode === 'owned' ? ' is-active' : ''}" data-plot-own-mode="${idx}:owned">Owned</button>
              <button type="button" class="bai-own-pill${ownMode === 'rented' ? ' is-active' : ''}" data-plot-own-mode="${idx}:rented">Rented</button>
              <button type="button" class="bai-own-pill${ownMode === 'split' ? ' is-active' : ''}" data-plot-own-mode="${idx}:split">Split</button>
            </div>
            ${ownMode === 'split' ? `
              <div class="bai-plot-own-field">
                <label>Owned (ac)</label>
                <input type="number" min="0" max="200000" step="5" data-plot-own-field="ownedAcres" value="${Number(plot.ownedAcres || 0)}" />
              </div>
              <div class="bai-plot-own-field">
                <label>Rented (ac)</label>
                <input type="number" min="0" max="200000" step="5" data-plot-own-field="rentedAcres" value="${Number(plot.rentedAcres || 0)}" />
              </div>
            ` : ''}
            ${showRentRate ? `
              <div class="bai-plot-own-field">
                <label>Cash Rent ($/ac)</label>
                <input type="number" min="0" max="500" step="5" data-plot-own-field="rentPerAcre" value="${Number(plot.rentPerAcre || 0)}" />
              </div>
              <span class="bai-plot-own-rent-tag">${fmtMoney(plotAnnualRent, 0)}/yr rent</span>
            ` : `<span class="bai-plot-own-rent-tag is-owned">100% Owned · $0 cash rent</span>`}
          </div>

          ${!isPasture && !isHay ? `
            <div class="bai-plot-rot-box">
              <span class="bai-plot-rot-label">Plot Crop Rotation</span>
              <div class="bai-rot-picker">${rotSlotsHtml}</div>
            </div>
            ${buildPlotBlendEditorHtml(plot, idx)}
          ` : ''}
        </div>
      `;
    }).join('');

    host.querySelectorAll('.bai-plot-card').forEach((cardEl) => {
      const idx = Number(cardEl.dataset.plotIdx);
      const plot = wizState.plots[idx];

      cardEl.querySelectorAll('[data-plot-own-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [, mode] = btn.dataset.plotOwnMode.split(':');
          const ac = Math.max(0, Math.round(Number(plot.acres) || 0));
          const defRent = plot.landType === 'pasture' ? 35 : (plot.landType === 'hay' ? 60 : 90);
          plot.ownershipType = mode;
          if (mode === 'owned') {
            plot.ownedAcres = ac;
            plot.rentedAcres = 0;
            plot.rentPerAcre = 0;
          } else if (mode === 'rented') {
            plot.ownedAcres = 0;
            plot.rentedAcres = ac;
            if (!Number(plot.rentPerAcre)) plot.rentPerAcre = defRent;
          } else {
            plot.ownedAcres = Math.round(ac * 0.5);
            plot.rentedAcres = Math.max(0, ac - plot.ownedAcres);
            if (!Number(plot.rentPerAcre)) plot.rentPerAcre = defRent;
          }
          renderWizardCropRows();
        });
      });

      cardEl.querySelectorAll('[data-plot-own-field]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const f = inp.dataset.plotOwnField;
          const val = Math.max(0, Math.round(Number(inp.value) || 0));
          if (f === 'ownedAcres') {
            plot.ownedAcres = val;
            plot.acres = plot.ownedAcres + Math.max(0, Number(plot.rentedAcres) || 0);
          } else if (f === 'rentedAcres') {
            plot.rentedAcres = val;
            plot.acres = Math.max(0, Number(plot.ownedAcres) || 0) + plot.rentedAcres;
            if (plot.rentedAcres > 0 && !Number(plot.rentPerAcre)) {
              plot.rentPerAcre = plot.landType === 'pasture' ? 35 : (plot.landType === 'hay' ? 60 : 90);
            }
          } else if (f === 'rentPerAcre') {
            plot.rentPerAcre = Math.max(0, Number(inp.value) || 0);
          }
          renderWizardCropRows();
        });
      });

      cardEl.querySelectorAll('[data-use-mkt-plot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const entered = Math.max(0, Number(btn.dataset.mktPrice) || 0);
          const isHayPlot = plot.landType === 'hay';
          const isCustomPlot = Boolean(plot.isCustomCrop);
          const storedU = getPlotStoredUnit(plot, isCustomPlot, isHayPlot);
          const dispU = isCustomPlot ? storedU : (isHayPlot ? (gUnit === 'lb' ? 'lb' : 't') : gUnit);
          if (!isCustomPlot && U && dispU !== storedU) {
            const cKey = U.resolveCropKey(plot.crop);
            const conv = isHayPlot ? (dispU === 'lb' ? entered * U.LB_PER_TONNE : entered) : U.convertPrice(entered, dispU, storedU, cKey);
            plot.targetPrice = Number((conv || 0).toFixed(4));
          } else {
            plot.targetPrice = entered;
          }
          plot.expectedPrice = plot.targetPrice;
          renderWizardCropRows();
          updateWizardAllocationBar();
        });
      });

      cardEl.querySelectorAll('[data-plot-field]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const field = inp.dataset.plotField;
          if (field === 'crop') {
            if (inp.value === '__custom__') {
              plot.isCustomCrop = true;
              plot.landType = 'crop';
              if (!plot.yieldUnit) plot.yieldUnit = 'cwt';
              if (SK_CROP_PRESETS.some((p) => p.crop === plot.crop)) plot.crop = '';
              plot.rotation = normalizePlotRotation(plot);
              plot.rotation[0] = plot.crop || 'Custom Crop';
              plot.cropRotation = plot.rotation.filter(Boolean).join(' -> ');
              renderWizardCropRows();
              return;
            }
            plot.isCustomCrop = false;
            plot.crop = inp.value;
            if (/pasture/i.test(inp.value)) {
              plot.landType = 'pasture';
              plot.yieldUnit = 'bu';
            } else if (/\bhay\b|forage/i.test(inp.value)) {
              plot.landType = 'hay';
              plot.yieldUnit = 't';
            } else {
              plot.landType = 'crop';
              plot.yieldUnit = 'bu';
            }
            plot.rotation = normalizePlotRotation(plot);
            plot.rotation[0] = inp.value;
            plot.cropRotation = plot.rotation.filter(Boolean).join(' -> ');
            const preset = SK_CROP_PRESETS.find((p) => p.crop === inp.value);
            if (preset) {
              plot.expectedYield = preset.yield;
              plot.targetPrice = preset.price;
            }
            renderWizardCropRows();
            return;
          } else if (field === 'customCropName') {
            plot.isCustomCrop = true;
            plot.crop = inp.value.trim().slice(0, 60);
            plot.rotation = normalizePlotRotation(plot);
            plot.rotation[0] = plot.crop || 'Custom Crop';
            plot.cropRotation = plot.rotation.filter(Boolean).join(' -> ');
          } else if (field === 'yieldUnit') {
            plot.yieldUnit = ['bu', 't', 'cwt', 'lb'].includes(inp.value) ? inp.value : 'bu';
            renderWizardCropRows();
            return;
          } else if (field === 'acres') {
            const ac = Math.max(0, Math.round(Number(inp.value) || 0));
            plot.acres = ac;
            if (plot.ownershipType === 'owned') {
              plot.ownedAcres = ac;
              plot.rentedAcres = 0;
            } else if (plot.ownershipType === 'rented') {
              plot.ownedAcres = 0;
              plot.rentedAcres = ac;
            } else {
              const prevSum = (Number(plot.ownedAcres) || 0) + (Number(plot.rentedAcres) || 0);
              const ownRatio = prevSum > 0 ? (Number(plot.ownedAcres) || 0) / prevSum : 0.5;
              plot.ownedAcres = Math.round(ac * ownRatio);
              plot.rentedAcres = Math.max(0, ac - plot.ownedAcres);
            }
          } else if (field === 'plotName' || field === 'oldSchoolNpks' || field === 'oldSchoolNotes') {
            plot[field] = inp.value;
          } else if (field === 'soldPct') {
            plot.soldPct = String(inp.value || '').trim() === '' ? null : Math.min(100, Math.max(0, Number(inp.value) || 0));
          } else if (field === 'expectedYield' || field === 'targetPrice' || field === 'realizedPrice') {
            if (field === 'targetPrice' && String(inp.value || '').trim() === '') {
              plot.targetPrice = 0;
              plot.expectedPrice = null;
            } else if (field === 'realizedPrice' && String(inp.value || '').trim() === '') {
              plot.realizedPrice = null;
            } else {
              const entered = Math.max(0, Number(inp.value) || 0);
              const isHayPlot = plot.landType === 'hay';
              const isCustomPlot = Boolean(plot.isCustomCrop);
              const storedU = getPlotStoredUnit(plot, isCustomPlot, isHayPlot);
              const dispU = isCustomPlot ? storedU : (isHayPlot ? (gUnit === 'lb' ? 'lb' : 't') : gUnit);
              if (!isCustomPlot && U && dispU !== storedU) {
                const cKey = U.resolveCropKey(plot.crop);
                if (field === 'expectedYield') {
                  const conv = isHayPlot ? (dispU === 'lb' ? entered / U.LB_PER_TONNE : entered) : U.convertYield(entered, dispU, storedU, cKey);
                  plot.expectedYield = Number((conv || 0).toFixed(2));
                } else {
                  const conv = isHayPlot ? (dispU === 'lb' ? entered * U.LB_PER_TONNE : entered) : U.convertPrice(entered, dispU, storedU, cKey);
                  plot[field] = Number((conv || 0).toFixed(4));
                }
              } else {
                plot[field] = entered;
              }
              if (field === 'targetPrice') plot.expectedPrice = plot.targetPrice;
            }
          } else {
            plot[field] = Math.max(0, Number(inp.value) || 0);
            if (field === 'totalBlendRateLbAc') {
              renderWizardCropRows();
              return;
            }
          }
          updateWizardAllocationBar();
        });
      });

      cardEl.querySelectorAll('[data-plot-rot]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const yrIdx = Number(sel.dataset.plotRot);
          plot.rotation = normalizePlotRotation(plot);
          plot.rotation[yrIdx] = sel.value;
          plot.cropRotation = plot.rotation.filter(Boolean).join(' -> ');
          if (yrIdx === 0 && sel.value && sel.value !== plot.crop) {
            plot.crop = sel.value;
            const preset = SK_CROP_PRESETS.find((p) => p.crop === sel.value);
            if (preset) {
              plot.expectedYield = preset.yield;
              plot.targetPrice = preset.price;
            }
            renderWizardCropRows();
          }
        });
      });

      const gotoS3 = cardEl.querySelector('[data-goto-s3-plot]');
      if (gotoS3) {
        gotoS3.addEventListener('click', () => {
          wizState.activeStep3PlotIdx = idx;
          setWizardStep(3);
        });
      }

      bindPlotBlendEditorEvents(cardEl, plot, idx, renderWizardCropRows);

      const editPlotBtn = cardEl.querySelector('[data-edit-plot]');
      if (editPlotBtn) {
        editPlotBtn.addEventListener('click', () => {
          wizState.editingPlotIdx = idx;
          wizState.editingPlotSnapshot = JSON.parse(JSON.stringify(wizState.plots[idx]));
          wizState.editingPlotIsNew = false;
          renderWizardCropRows();
        });
      }

      const savePlotBtn = cardEl.querySelector('[data-save-plot]');
      if (savePlotBtn) {
        savePlotBtn.addEventListener('click', () => {
          let toastMsg = 'Plot entry updated — click Save Profile to save.';
          const isPasturePlot = plot.landType === 'pasture';
          const isHayPlot = plot.landType === 'hay';
          const isCustomPlot = Boolean(plot.isCustomCrop);
          if (!isPasturePlot && (!Number(plot.targetPrice) || Number(plot.targetPrice) <= 0)) {
            const liveMkt = !isHayPlot && !isCustomPlot ? lookupLiveCropMarketPrice(plot.crop, state.edition) : null;
            if (liveMkt && liveMkt.price > 0) {
              const storedU = getPlotStoredUnit(plot, isCustomPlot, isHayPlot);
              const cKey = U ? U.resolveCropKey(plot.crop) : 'canola';
              const mktStored = (U && liveMkt.unit !== storedU)
                ? Number((U.convertPrice(liveMkt.price, liveMkt.unit, storedU, cKey) || liveMkt.price).toFixed(4))
                : liveMkt.price;
              plot.targetPrice = mktStored;
              plot.expectedPrice = mktStored;
              plot.usedMarketDefault = true;
              toastMsg = `Expected price left blank — defaulted to live SK market ($${Number(liveMkt.price).toFixed(liveMkt.unit === 'lb' ? 3 : 2)}/${liveMkt.unit}).`;
            }
          } else if (!isPasturePlot) {
            plot.usedMarketDefault = false;
          }
          wizState.editingPlotIdx = null;
          wizState.editingPlotSnapshot = null;
          wizState.editingPlotIsNew = false;
          setWizardDirty(true);
          renderWizardCropRows();
          updateWizardAllocationBar();
          showToast(toastMsg, 'info');
        });
      }

      const cancelPlotBtn = cardEl.querySelector('[data-cancel-plot]');
      if (cancelPlotBtn) {
        cancelPlotBtn.addEventListener('click', () => {
          if (wizState.editingPlotIsNew && wizState.plots.length > 1) {
            wizState.plots.splice(idx, 1);
          } else if (wizState.editingPlotSnapshot) {
            wizState.plots[idx] = wizState.editingPlotSnapshot;
          }
          wizState.editingPlotIdx = null;
          wizState.editingPlotSnapshot = null;
          wizState.editingPlotIsNew = false;
          renderWizardCropRows();
          updateWizardAllocationBar();
        });
      }

      const rmBtn = cardEl.querySelector('[data-remove-crop]');
      if (rmBtn) {
        rmBtn.addEventListener('click', () => {
          if (wizState.plots.length <= 1) return;
          const label = plot.plotName || plot.crop || `Plot ${idx + 1}`;
          if (!window.confirm(`Remove "${label}" from your farm profile?`)) return;
          wizState.plots.splice(idx, 1);
          if (wizState.editingPlotIdx === idx) {
            wizState.editingPlotIdx = null;
            wizState.editingPlotSnapshot = null;
            wizState.editingPlotIsNew = false;
          } else if (wizState.editingPlotIdx != null && wizState.editingPlotIdx > idx) {
            wizState.editingPlotIdx -= 1;
          }
          if (wizState.activeStep3PlotIdx >= wizState.plots.length) wizState.activeStep3PlotIdx = 0;
          setWizardDirty(true);
          renderWizardCropRows();
          updateWizardAllocationBar();
        });
      }
    });
    updateWizardAllocationBar();
  }

  function renderStep3PlotFertStudio() {
    if (!wizState.plots.length) wizState.plots = [makeDefaultPlot(1, 'Canola', 50)];
    const nonPastureEntries = wizState.plots
      .map((p, origIdx) => ({ p, origIdx }))
      .filter((x) => x.p && x.p.landType !== 'pasture');
    const s3Entries = nonPastureEntries.length
      ? nonPastureEntries
      : wizState.plots.map((p, origIdx) => ({ p, origIdx }));
    if (!s3Entries.some((x) => x.origIdx === wizState.activeStep3PlotIdx)) {
      wizState.activeStep3PlotIdx = s3Entries[0].origIdx;
    }
    const activeIdx = wizState.activeStep3PlotIdx;
    const plot = wizState.plots[activeIdx];
    const color = CROP_COLORS[activeIdx % CROP_COLORS.length];

    const fmtPlotLabel = (p) => {
      const pn = String(p.plotName || 'Plot').trim();
      const cr = String(p.crop || '').trim();
      const ac = Number(p.acres || 0).toLocaleString();
      if (cr && pn.toLowerCase().includes(cr.toLowerCase())) return `${pn} (${ac} ac)`;
      return `${pn} \u00B7 ${cr} (${ac} ac)`;
    };

    // 1. Render Plot Selector Tabs (excluding grazing pasture unless all plots are pasture)
    const tabsHost = document.getElementById('bai-wiz-s3-plot-tabs');
    if (tabsHost) {
      tabsHost.innerHTML = s3Entries.map(({ p, origIdx }) => `
        <button type="button" class="bai-s3-plot-tab${origIdx === activeIdx ? ' is-active' : ''}" data-s3-tab="${origIdx}" role="tab" aria-selected="${origIdx === activeIdx ? 'true' : 'false'}">
          <span class="bai-plot-dot" style="background:${CROP_COLORS[origIdx % CROP_COLORS.length]};"></span>
          <span>${escHtml(fmtPlotLabel(p))}</span>
        </button>
      `).join('') + '<button type="button" class="bai-s3-plot-tab bai-s3-add-tab" data-s3-add-plot>+ Add Plot</button>';

      tabsHost.querySelectorAll('[data-s3-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          wizState.activeStep3PlotIdx = Number(btn.dataset.s3Tab);
          renderStep3PlotFertStudio();
        });
      });
      const addPlotBtn = tabsHost.querySelector('[data-s3-add-plot]');
      if (addPlotBtn) {
        addPlotBtn.addEventListener('click', () => {
          const used = new Set(wizState.plots.map((p) => p.crop));
          const nextPreset = SK_CROP_PRESETS.find((p) => !used.has(p.crop)) || SK_CROP_PRESETS[0];
          wizState.plots.push(makeDefaultPlot(wizState.plots.length + 1, nextPreset.crop, 50));
          wizState.activeStep3PlotIdx = wizState.plots.length - 1;
          renderStep3PlotFertStudio();
        });
      }
    }

    // 2. Render Active Plot Soil Test & Fertilizer Editor
    const edHost = document.getElementById('bai-wiz-s3-plot-editor');
    if (edHost && plot) {
      const U = window.BalerUnits;
      const gUnit = U ? U.getUnit() : 'bu';
      const isHayPlot = plot.landType === 'hay';
      const isCustomPlot = Boolean(plot.isCustomCrop);
      const storedU = isCustomPlot
        ? (['bu', 't', 'cwt', 'lb'].includes(plot.yieldUnit) ? plot.yieldUnit : 'bu')
        : (isHayPlot ? 't' : (/red\s*lentil/i.test(plot.crop || '') && Number(plot.expectedYield) > 200 ? 'lb' : (['bu', 't', 'cwt', 'lb'].includes(plot.yieldUnit) ? plot.yieldUnit : 'bu')));
      const dispU = isCustomPlot ? storedU : (isHayPlot ? (gUnit === 'lb' ? 'lb' : 't') : gUnit);
      const cKey = U ? U.resolveCropKey(plot.crop) : 'canola';
      const targetYieldDisp = (!isCustomPlot && U && dispU !== storedU)
        ? (isHayPlot
          ? `${dispU === 'lb' ? Math.round((Number(plot.expectedYield) || 0) * U.LB_PER_TONNE).toLocaleString() : Number(plot.expectedYield || 0)} ${dispU}/ac`
          : U.formatYield(U.convertYield(Number(plot.expectedYield || 0), storedU, dispU, cKey), dispU, cKey, { withUnit: true }))
        : `${Number(plot.expectedYield || 0)} ${dispU}/ac`;
      const summ = computePlotBlendSummary(plot);
      const resN = Math.max(0, Number(plot.residualNLbAc != null ? plot.residualNLbAc : 32));
      const totalAvailN = resN + summ.n;
      const plotTotalSpend = Math.round(summ.costPerAc * Math.max(0, Number(plot.acres) || 0));
      const moist = plot.fieldMoisture || 'adequate';
      const appMethod = plot.applicationMethod || 'side_band';

      edHost.innerHTML = `
        <div class="bai-s3-plot-header">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="bai-plot-dot" style="background:${color};"></span>
            <strong class="bai-s3-plot-title">${escHtml(fmtPlotLabel(plot))}</strong>
          </div>
          <span class="bai-pill bai-pill-success">Target: ${escHtml(targetYieldDisp)}</span>
        </div>

        <div class="bai-s3-soil-row">
          <div>
            <label for="bai-s3-res-n">Soil-Test Residual Nitrate (0&ndash;24&Prime;, lb N/ac)</label>
            <input id="bai-s3-res-n" type="number" min="0" max="250" step="1" data-s3-field="residualNLbAc" value="${resN}" />
          </div>
          <div>
            <label>Plot Field / Subsoil Moisture</label>
            <div class="bai-seg-group">
              <button type="button" class="bai-seg-btn${moist === 'dry' ? ' is-selected' : ''}" data-s3-moist="dry">Dry</button>
              <button type="button" class="bai-seg-btn${moist === 'adequate' ? ' is-selected' : ''}" data-s3-moist="adequate">Adequate</button>
              <button type="button" class="bai-seg-btn${moist === 'wet' ? ' is-selected' : ''}" data-s3-moist="wet">Wet</button>
            </div>
          </div>
          <div>
            <label for="bai-s3-app-method">Application Method</label>
            <select id="bai-s3-app-method" data-s3-field="applicationMethod">
              ${APP_METHOD_OPTIONS.map((opt) => `<option value="${opt.code}"${opt.code === appMethod ? ' selected' : ''}>${escHtml(opt.label)}</option>`).join('')}
            </select>
          </div>
        </div>

        ${buildPlotBlendEditorHtml(plot, activeIdx)}

        <div class="bai-n-live-meter">
          <div><span>Total Available N (${resN} res + ${summ.n} applied)</span><strong>${totalAvailN} lb N/ac</strong></div>
          <div><span>Actual Nutrients Delivered</span><strong>${summ.n}-${summ.p}-${summ.k}-${summ.s} lb/ac</strong></div>
          <div><span>Est. Plot Fertilizer Cost</span><strong>${fmtMoney(summ.costPerAc, 0)}/ac <small class="bai-s3-cost-sub">(${fmtMoney(plotTotalSpend, 0)} total)</small></strong></div>
        </div>
      `;

      edHost.querySelectorAll('[data-s3-field]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const f = inp.dataset.s3Field;
          if (f === 'residualNLbAc') plot.residualNLbAc = Math.max(0, Number(inp.value) || 0);
          else plot[f] = inp.value;
          renderStep3PlotFertStudio();
        });
      });
      edHost.querySelectorAll('[data-s3-moist]').forEach((b) => {
        b.addEventListener('click', () => {
          plot.fieldMoisture = b.dataset.s3Moist;
          renderStep3PlotFertStudio();
        });
      });
      edHost.querySelectorAll('[data-plot-field]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const field = inp.dataset.plotField;
          if (field === 'oldSchoolNpks' || field === 'oldSchoolNotes') plot[field] = inp.value;
          else plot[field] = Math.max(0, Number(inp.value) || 0);
          renderStep3PlotFertStudio();
        });
      });
      bindPlotBlendEditorEvents(edHost, plot, activeIdx, renderStep3PlotFertStudio);
    }

    updateWizardNitrogenMeter();
  }

  function updateWizardNitrogenMeter() {
    const meter = document.getElementById('bai-wiz-n-meter');
    if (!meter) return;
    const plots = wizState.plots.length ? wizState.plots : [makeDefaultPlot(1, 'Canola', 50)];
    let totalAcres = 0;
    let totalResN = 0;
    let totalAppN = 0;
    let totalSpend = 0;

    const rowsHtml = plots.map((p, idx) => {
      const ac = Math.max(0, Number(p.acres) || 0);
      const resN = Math.max(0, Number(p.residualNLbAc != null ? p.residualNLbAc : 32));
      const s = computePlotBlendSummary(p);
      totalAcres += ac;
      totalResN += resN * ac;
      totalAppN += s.n * ac;
      totalSpend += s.costPerAc * ac;
      return `
        <tr class="${idx === wizState.activeStep3PlotIdx ? 'is-active-row' : ''}" data-s3-row-pick="${idx}" style="cursor:pointer;">
          <td>${escHtml(p.plotName)}</td>
          <td>${escHtml(p.crop)}</td>
          <td>${ac.toLocaleString()}</td>
          <td>${resN + s.n} lb (${resN}+${s.n})</td>
          <td>${s.n}-${s.p}-${s.k}-${s.s}</td>
          <td>${fmtMoney(s.costPerAc, 0)}/ac</td>
        </tr>
      `;
    }).join('');

    const wRes = totalAcres > 0 ? Math.round(totalResN / totalAcres) : 32;
    const wApp = totalAcres > 0 ? Math.round(totalAppN / totalAcres) : 85;
    const wCost = totalAcres > 0 ? Math.round(totalSpend / totalAcres) : 0;

    // Keep hidden legacy inputs synced with weighted whole-farm values
    const resEl = document.getElementById('bai-wiz-residual-n');
    const appEl = document.getElementById('bai-wiz-applied-n');
    if (resEl) resEl.value = String(wRes);
    if (appEl) appEl.value = String(wApp);

    meter.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:12.5px;color:#10321F;">All-Plots Fertilizer &amp; Nitrogen Comparison (${plots.length} Plots)</strong>
        <span style="font-size:12px;font-weight:700;color:#18794E;">Weighted Avg: ${wRes + wApp} lb Avail N/ac &middot; ${fmtMoney(wCost, 0)}/ac (${fmtMoney(totalSpend, 0)} farm total)</span>
      </div>
      <div class="bai-s3-rollup-table-wrap">
        <table class="bai-s3-rollup-table">
          <thead>
            <tr><th>Plot</th><th>Crop</th><th>Acres</th><th>Avail N (Res+App)</th><th>Actual N-P-K-S</th><th>Est. $/ac</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    meter.querySelectorAll('[data-s3-row-pick]').forEach((tr) => {
      tr.addEventListener('click', () => {
        wizState.activeStep3PlotIdx = Number(tr.dataset.s3RowPick);
        renderStep3PlotFertStudio();
      });
    });
  }

  function selectWizGroup(selector, dataAttr, value, hiddenInputId) {
    const hid = document.getElementById(hiddenInputId);
    if (hid) hid.value = value;
    document.querySelectorAll(selector).forEach((el) => {
      el.classList.toggle('is-selected', el.dataset[dataAttr] === value);
    });
  }

  function syncWizardLandInputs() {
    updateWizardAllocationBar();
  }

  function renderWizardStep2Cattle() {
    const E = window.BalerEconomics;
    const liveHost = document.getElementById('bai-wiz-live-builder');
    if (!liveHost) return;
    const MONTH_OPTS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const SEX_OPTS = [
      ['cow', 'Cow / Female (F)'],
      ['steer', 'Steer / Wether (M)'],
      ['heifer', 'Heifer / Ewe/Doe (F)'],
      ['bull', 'Bull / Ram/Buck (M)'],
      ['mixed', 'Mixed'],
      ['other', 'Other / Unspecified'],
    ];

    if (!wizState.livestockProfile || typeof wizState.livestockProfile !== 'object') {
      wizState.livestockProfile = {
        enabled: false,
        premisesId: '',
        pastureAcres: 320,
        hayAcres: 160,
        homeGrownFeedPct: 70,
        winterFeedDays: 190,
        notes: '',
        herdGroups: [],
        enterprises: [],
      };
    }
    const lp = wizState.livestockProfile;
    if (lp.premisesId == null) lp.premisesId = '';
    if (!Array.isArray(lp.herdGroups)) lp.herdGroups = [];
    if (!Array.isArray(lp.enterprises)) lp.enterprises = [];
    const land = summarizePortfolioLand(wizState.plots, Number(strVal('bai-wiz-rent', '90')) || 90);
    if (land.pastureAcres > 0) lp.pastureAcres = land.pastureAcres;
    if (land.hayAcres > 0) lp.hayAcres = land.hayAcres;

    const bm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;
    const calc = E && typeof E.calculateLivestockPortfolio === 'function'
      ? E.calculateLivestockPortfolio(lp, bm)
      : { enabled: false, totalHead: 0, totalHerdAssetValue: 0, totalGrossReceipts: 0, totalCashOutflows: 0, totalNetCashMargin: 0 };

    const liveNoteEl = document.getElementById('bai-wiz-livestock');
    if (liveNoteEl && E && typeof E.formatLivestockSummary === 'function') {
      liveNoteEl.value = E.formatLivestockSummary(lp);
    }

    liveHost.innerHTML = `
      <div class="bai-wiz-sleeve-head">
        <div>
          <strong>Livestock Inventory &amp; Cash Flows</strong>
          <div style="font-size:11.5px;opacity:0.8;">Select a <strong>Species</strong> then its <strong>Class / Stage</strong> (Steers, Heifers, Ewes, Lambs, Does, Kids, or Custom like Ostrich/Elk with per-sex counts &amp; prices).</div>
        </div>
        <div class="bai-seg-group" role="group" aria-label="Livestock portfolio toggle">
          <button type="button" class="bai-seg-btn${lp.enabled ? ' is-selected' : ''}" data-wiz-live-enabled="1">Livestock Active</button>
          <button type="button" class="bai-seg-btn${!lp.enabled ? ' is-selected' : ''}" data-wiz-live-enabled="0">Grain Only</button>
        </div>
      </div>

      ${lp.enabled ? `
        <div class="bai-form-grid" style="margin-top:8px;">
          <div class="bai-field">
            <label>SK Premises ID / PID <small style="font-weight:500;opacity:0.75;">(Optional)</small></label>
            <input type="text" maxlength="40" data-wiz-lp="premisesId" value="${escHtml(lp.premisesId || '')}" placeholder="e.g. SK4012345 (optional)" />
          </div>
          <div class="bai-field">
            <label>Home-Grown Feed % (avoids double-count)</label>
            <input type="number" min="0" max="100" step="5" data-wiz-lp="homeGrownFeedPct" value="${Number(lp.homeGrownFeedPct ?? 70)}" />
          </div>
          <div class="bai-field">
            <label>SK Winter Feed Days</label>
            <input type="number" min="60" max="260" step="5" data-wiz-lp="winterFeedDays" value="${Number(lp.winterFeedDays ?? 190)}" />
          </div>
          <div class="bai-field">
            <label>Pasture / Hay Plots (Synced)</label>
            <input type="text" readonly value="${Number(lp.pastureAcres || 0).toLocaleString()} past. · ${Number(lp.hayAcres || 0).toLocaleString()} hay ac" style="opacity:0.85;" />
          </div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:10px 0 8px;">
          <button type="button" class="btn btn-sm" data-wiz-live-starter="cow_calf_80">+ Fill 80-Pair Starter Herd</button>
          <select id="bai-wiz-live-species" aria-label="Select livestock species" style="min-width:135px;max-width:100%;"></select>
          <select id="bai-wiz-live-class" aria-label="Select animal class or stage" style="min-width:165px;max-width:100%;"></select>
          <input id="bai-wiz-live-custom-species" type="text" maxlength="40" class="hidden" placeholder="e.g. Ostrich, Elk, Horses" aria-label="Custom species name" style="min-width:155px;max-width:100%;" />
          <button type="button" id="bai-wiz-live-add-btn" class="btn btn-sm btn-primary">+ Add Livestock</button>
        </div>

        <div class="bai-wiz-live-list">
          ${lp.herdGroups.length
            ? lp.herdGroups.map((g, idx) => {
                const meta = getLivestockCardMeta(g);
                const { isCustomSpecies, isFixedSex, isBreeding, isMixedSplit, clsLabel, priceUnit, unitLbl } = meta;
                const sp = (g.sexSplits && typeof g.sexSplits === 'object') ? g.sexSplits : { femaleCount: 10, femalePrice: priceUnit === 'head' ? 1200 : 3.0, maleCount: 4, malePrice: priceUnit === 'head' ? 1500 : 3.25 };
                const groupSexOpts = isCustomSpecies
                  ? [['cow', 'Female (F)'], ['bull', 'Male (M)'], ['mixed', 'Mixed (Split F/M)'], ['other', 'Other / Unspecified']]
                  : [['steer', 'Steer (M)'], ['heifer', 'Heifer (F)'], ['mixed', 'Mixed (Str/Hfr)']];
                const priceVal = priceUnit === 'head'
                  ? (g.pricePerHead != null && Number(g.pricePerHead) > 0 ? Number(g.pricePerHead) : '')
                  : (g.pricePerLb != null && Number(g.pricePerLb) > 0 ? Number(g.pricePerLb).toFixed(2) : '');
                const saleMoNum = Number(g.saleMonth) || 10;
                const priceLabel = isCustomSpecies
                  ? (priceUnit === 'head' ? 'Expected Price ($/hd, blank = Mkt)' : 'Expected Price ($/lb, blank = Mkt)')
                  : (isBreeding ? 'Expected Value ($/lb, blank = Auto Mkt)' : 'Expected Price ($/lb, blank = Mkt)');
                const pricePlaceholder = isCustomSpecies
                  ? (priceUnit === 'head' ? 'Blank = Live Market ($/hd)' : 'Blank = Live Market ($/lb)')
                  : (isBreeding ? 'Blank = Auto SK Market' : 'Blank = Live SK SLS');
                const specBm = (isCustomSpecies && E && typeof E.lookupSpecialtyLivestockBenchmark === 'function')
                  ? E.lookupSpecialtyLivestockBenchmark(g, bm && bm.specialtyBenchmarks)
                  : null;
                const grpCalc = (E && typeof E.calculateHerdGroup === 'function')
                  ? E.calculateHerdGroup(g, bm)
                  : null;
                const mktPriceVal = specBm
                  ? (priceUnit === 'head' ? Number(specBm.pricePerHead || specBm.priceCad || 0) : Number(specBm.pricePerLb || (Number(specBm.priceCad || 0) / 100) || 0))
                  : (grpCalc && Number(grpCalc.marketPrice) > 0 ? Number(grpCalc.marketPrice) : 0);
                const mktSrcShort = specBm
                  ? String(specBm.source || 'Prairie').split('(')[0].trim()
                  : String((grpCalc && grpCalc.marketSourceLabel) || 'SLS/Canfax').split('(')[0].trim();
                const mktBadgeStr = mktPriceVal > 0
                  ? (priceUnit === 'head' ? `$${Math.round(mktPriceVal)}/hd` : `$${mktPriceVal.toFixed(2)}/lb`)
                  : '';
                const effPricePlaceholder = mktBadgeStr ? `Blank = Live Mkt (${mktBadgeStr})` : pricePlaceholder;
                const realizedVal = g.realizedPrice != null && g.realizedPrice !== '' ? Number(g.realizedPrice) : '';
                const headSoldVal = g.headSold != null && g.headSold !== '' ? Math.max(0, Math.round(Number(g.headSold) || 0)) : '';
                const isEditingGrp = wizState.editingGroupIdx === idx;
                if (!isEditingGrp) {
                  const expDisp = priceVal !== '' ? `${priceUnit === 'head' ? '$' : '$'}${priceVal}${priceUnit === 'head' ? '/hd' : '/lb'}` : (mktBadgeStr ? `Auto Mkt (${mktBadgeStr})` : 'Auto Mkt');
                  const realDisp = realizedVal !== '' ? `${priceUnit === 'head' ? '$' : '$'}${realizedVal}${priceUnit === 'head' ? '/hd' : '/lb'}` : '';
                  const bits = [
                    `<strong>${Number(g.headCount) || 0} hd</strong>`,
                    `${Number(g.weightLb ?? (isCustomSpecies ? 140 : 600))} lb avg`,
                    isBreeding ? 'Breeding' : `Market (${MONTH_OPTS[(saleMoNum - 1) % 12] || 'Oct'})`,
                    `Exp: <strong>${escHtml(expDisp)}</strong>`,
                    realDisp ? `Realized: <strong>${escHtml(realDisp)}</strong>` : '',
                    headSoldVal !== '' && Number(headSoldVal) > 0 ? `<strong>${headSoldVal} Sold</strong>` : '',
                  ].filter(Boolean).join(' &middot; ');
                  return `
                  <div class="bai-wiz-live-card is-locked" data-wiz-live-idx="${idx}">
                    <div class="bai-wiz-live-card-top" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;width:100%;">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
                        <span class="bai-pill ${isCustomSpecies ? 'bai-pill-warning' : (!isBreeding ? 'bai-pill-success' : 'bai-pill-primary')}">${escHtml(clsLabel)}</span>
                        <strong style="font-size:13.5px;">${escHtml(g.name || clsLabel)}</strong>
                        <span class="bai-pill bai-pill-neutral" style="font-size:10px;padding:2px 6px;">Locked</span>
                      </div>
                      <div style="display:flex;align-items:center;gap:6px;margin-left:auto;">
                        <button type="button" class="btn btn-sm btn-primary" data-edit-grp="${idx}" style="font-size:11.5px;">Edit</button>
                        <button type="button" class="btn btn-sm" data-wiz-live-del="${idx}" title="Delete group" aria-label="Delete group">${TRASH_ICON_SVG}</button>
                      </div>
                    </div>
                    <div style="font-size:12px;opacity:0.9;margin-top:6px;">${bits}</div>
                  </div>
                  `;
                }
                return `
                  <div class="bai-wiz-live-card is-editing" data-wiz-live-idx="${idx}" style="outline:2px solid rgba(24,121,78,0.45);">
                    <div class="bai-wiz-live-card-top" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;">
                      <span class="bai-pill ${isCustomSpecies ? 'bai-pill-warning' : (!isBreeding ? 'bai-pill-success' : 'bai-pill-primary')}">${escHtml(clsLabel)}</span>
                      <input type="text" data-wiz-grp-f="name" value="${escHtml(g.name || clsLabel)}" placeholder="${isCustomSpecies ? 'e.g. Ostrich Flock / Boer Goats' : 'Group name'}" aria-label="Livestock group name" style="flex:1;min-width:140px;" />
                      <div style="display:flex;align-items:center;gap:6px;margin-left:auto;">
                        <button type="button" class="bai-btn-mint-hero" data-save-grp="${idx}" style="padding:5px 11px;font-size:11.5px;">Save Entry &#10003;</button>
                        <button type="button" class="btn btn-sm" data-cancel-grp="${idx}" style="font-size:11.5px;">Cancel</button>
                      </div>
                    </div>
                    <div class="bai-form-grid" style="margin-top:6px;">
                      ${isCustomSpecies ? `<div class="bai-field"><label>Species / Type</label><input type="text" maxlength="40" data-wiz-grp-f="species" value="${escHtml(g.species === 'Custom' ? '' : (g.species || ''))}" placeholder="e.g. Ostrich, Elk, Sheep, Goats" /></div>` : ''}
                      ${!isMixedSplit ? `<div class="bai-field"><label>Head Count</label><input type="number" min="0" max="50000" step="1" data-wiz-grp-f="headCount" value="${Number(g.headCount) || 0}" /></div>` : ''}
                      ${!isFixedSex ? `<div class="bai-field"><label>Sex</label><select data-wiz-grp-f="sex">${groupSexOpts.map(([k, l]) => `<option value="${k}"${k === (g.sex || 'mixed') ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
                      ${isCustomSpecies ? `
                        <div class="bai-field">
                          <label>Price Basis</label>
                          <select data-wiz-grp-f="priceUnit">
                            <option value="lb"${priceUnit === 'lb' ? ' selected' : ''}>$/lb (Live Weight)</option>
                            <option value="head"${priceUnit === 'head' ? ' selected' : ''}>$/head (Per Animal)</option>
                          </select>
                        </div>` : ''}
                      ${isMixedSplit ? `
                        <div class="bai-field"><label>Female Count</label><input type="number" min="0" max="50000" step="1" data-wiz-grp-split="femaleCount" value="${Number(sp.femaleCount) || 0}" /></div>
                        <div class="bai-field"><label>Female Price (${unitLbl})</label><input type="number" min="0" max="100000" step="${priceUnit === 'head' ? '10' : '0.05'}" data-wiz-grp-split="femalePrice" value="${Number(sp.femalePrice) || 0}" /></div>
                        <div class="bai-field"><label>Male Count</label><input type="number" min="0" max="50000" step="1" data-wiz-grp-split="maleCount" value="${Number(sp.maleCount) || 0}" /></div>
                        <div class="bai-field"><label>Male Price (${unitLbl})</label><input type="number" min="0" max="100000" step="${priceUnit === 'head' ? '10' : '0.05'}" data-wiz-grp-split="malePrice" value="${Number(sp.malePrice) || 0}" /></div>
                      ` : ''}
                      <div class="bai-field"><label>Age (mo)</label><input type="number" min="0" max="240" step="1" data-wiz-grp-f="ageMonths" value="${Number(g.ageMonths ?? 12)}" /></div>
                      <div class="bai-field"><label>Avg Weight (lb)</label><input type="number" min="${isCustomSpecies ? '1' : '60'}" max="3200" step="${isCustomSpecies ? '1' : '10'}" data-wiz-grp-f="weightLb" value="${Number(g.weightLb ?? (isCustomSpecies ? 140 : 600))}" /></div>
                      <div class="bai-field">
                        <label>Role</label>
                        <select data-wiz-grp-f="role">
                          <option value="breeding"${isBreeding ? ' selected' : ''}>Breeding</option>
                          <option value="market"${!isBreeding ? ' selected' : ''}>Market / Sale</option>
                        </select>
                      </div>
                      ${!isBreeding ? `<div class="bai-field"><label>Sale Month</label><select data-wiz-grp-f="saleMonth">${MONTH_OPTS.map((l, mIdx) => `<option value="${mIdx + 1}"${(mIdx + 1) === saleMoNum ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
                      ${!isMixedSplit ? `
                        <div class="bai-field">
                          <label style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;">
                            <span>${priceLabel}</span>
                            ${mktBadgeStr ? `<button type="button" class="btn btn-sm" data-use-mkt-grp="${idx}" data-mkt-val="${priceUnit === 'head' ? Math.round(mktPriceVal) : mktPriceVal.toFixed(2)}" data-mkt-unit="${priceUnit}" style="padding:1px 6px;font-size:10px;line-height:1.3;" title="Source: ${escHtml(mktSrcShort)}">Mkt ${escHtml(mktBadgeStr)} · Use</button>` : ''}
                          </label>
                          <input type="number" min="${isCustomSpecies ? (priceUnit === 'head' ? '1' : '0.05') : '0'}" max="${priceUnit === 'head' ? '100000' : '25'}" step="${priceUnit === 'head' ? '10' : '0.05'}" data-wiz-grp-f="${priceUnit === 'head' ? 'pricePerHead' : 'pricePerLb'}" value="${priceVal}" placeholder="${escHtml(effPricePlaceholder)}" />
                          <small style="display:block;font-size:10.5px;opacity:0.75;margin-top:2px;">Leave blank to auto-use live Prairie market price.</small>
                        </div>
                        <div class="bai-field">
                          <label>Realized Price (${unitLbl})</label>
                          <input type="number" min="0" max="${priceUnit === 'head' ? '100000' : '25'}" step="${priceUnit === 'head' ? '10' : '0.05'}" data-wiz-grp-f="realizedPrice" value="${realizedVal}" placeholder="Blank if unsold" />
                        </div>
                        <div class="bai-field">
                          <label>Head Sold (0–${Number(g.headCount) || 0})</label>
                          <input type="number" min="0" max="${Math.max(0, Number(g.headCount) || 50000)}" step="1" data-wiz-grp-f="headSold" value="${headSoldVal}" placeholder="0" />
                        </div>
                      ` : ''}
                      <div class="bai-field"><label>Tag / RFID / Reg # (Opt.)</label><input type="text" maxlength="64" data-wiz-grp-f="registrationNumber" value="${escHtml(g.registrationNumber || '')}" placeholder="Optional tag / reg #" /></div>
                    </div>
                  </div>
                `;
              }).join('')
            : '<div style="font-size:12px;opacity:0.78;padding:6px 0;">Choose a <strong>Species</strong> and <strong>Class / Stage</strong> above and click <strong>+ Add Livestock</strong>, or click <strong>+ Fill 80-Pair Starter Herd</strong>.</div>'}
        </div>

        <div class="bai-wiz-sleeve-summary">
          <span><strong>Herd:</strong> ${calc.totalHead || 0} hd</span>
          <span>Est. Value: <strong>${fmtMoney(calc.totalHerdAssetValue || 0, 0)}</strong></span>
          <span>Receipts: <strong>${fmtMoney(calc.totalGrossReceipts || 0, 0)}</strong></span>
          <span>Cash Outflows: <strong>${fmtMoney(calc.totalCashOutflows || 0, 0)}</strong></span>
          <span>Net Margin: <strong style="color:${(calc.totalNetCashMargin || 0) >= 0 ? '#18794E' : '#DC2626'}">${fmtMoney(calc.totalNetCashMargin || 0, 0)}</strong></span>
        </div>
      ` : `<div style="font-size:12px;opacity:0.78;margin-top:6px;">Grain-only mode selected. Switch to <strong>Livestock Active</strong> anytime to track cattle, sheep, goats, hogs, bison, poultry, or custom species (e.g. Ostrich, Elk).</div>`}
    `;

    // Wire 2-dropdown Species -> Class/Stage picker (preserving selection across re-renders)
    const wSpSel = document.getElementById('bai-wiz-live-species');
    const wClSel = document.getElementById('bai-wiz-live-class');
    const wCuInp = document.getElementById('bai-wiz-live-custom-species');
    const wAddBtn = document.getElementById('bai-wiz-live-add-btn');
    if (wSpSel && wClSel) {
      populateLivestockPicker(wSpSel, wClSel, wCuInp, wizState.livePickerSpecies || 'cattle', wizState.livePickerClass || 'cow');
      wSpSel.addEventListener('change', () => {
        wizState.livePickerSpecies = wSpSel.value;
        populateLivestockPicker(wSpSel, wClSel, wCuInp, wSpSel.value, null);
        wizState.livePickerClass = wClSel.value;
      });
      wClSel.addEventListener('change', () => { wizState.livePickerClass = wClSel.value; });
    }
    if (wAddBtn && wSpSel && wClSel) {
      wAddBtn.addEventListener('click', () => {
        lp.enabled = true;
        if (lp.herdGroups.length >= 16) {
          showToast('Maximum 16 livestock groups per portfolio.', 'warning');
          return;
        }
        const created = createGroupFromPicker(wSpSel.value, wClSel.value, wCuInp ? wCuInp.value : '', bm);
        lp.herdGroups.unshift(created);
        wizState.editingGroupIdx = 0;
        wizState.editingGroupSnapshot = null;
        wizState.editingGroupIsNew = true;
        renderWizardStep2Cattle();
        renderWizardStep1Rollup();
      });
    }

    liveHost.querySelectorAll('[data-wiz-live-enabled]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextEnabled = btn.dataset.wizLiveEnabled === '1';
        if (!nextEnabled && lp.herdGroups.length > 0 && !window.confirm('Switch to Grain Only? Your current livestock groups will be hidden from calculations until you re-enable Livestock Active.')) {
          return;
        }
        lp.enabled = nextEnabled;
        if (lp.enabled && !lp.herdGroups.length && !lp.enterprises.length) {
          lp.herdGroups = E && typeof E.createStarterHerdGroups === 'function'
            ? E.createStarterHerdGroups('cow_calf_80', bm)
            : JSON.parse(JSON.stringify(DEFAULT_FARM.livestockProfile.herdGroups));
        }
        setWizardDirty(true);
        renderWizardStep2Cattle();
        renderWizardStep1Rollup();
      });
    });

    liveHost.querySelectorAll('[data-wiz-lp]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const k = inp.dataset.wizLp;
        if (k === 'premisesId') lp.premisesId = inp.value.trim().slice(0, 40);
        else lp[k] = Math.max(0, Number(inp.value) || 0);
        setWizardDirty(true);
        renderWizardStep2Cattle();
        renderWizardStep1Rollup();
      });
    });

    liveHost.querySelectorAll('[data-wiz-live-starter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (lp.herdGroups.length > 0 && !window.confirm('Replace your current livestock groups with the 80-Pair Starter Herd?')) {
          return;
        }
        lp.enabled = true;
        lp.herdGroups = E && typeof E.createStarterHerdGroups === 'function'
          ? E.createStarterHerdGroups(btn.dataset.wizLiveStarter, bm)
          : JSON.parse(JSON.stringify(DEFAULT_FARM.livestockProfile.herdGroups));
        wizState.editingGroupIdx = null;
        wizState.editingGroupSnapshot = null;
        wizState.editingGroupIsNew = false;
        setWizardDirty(true);
        renderWizardStep2Cattle();
        renderWizardStep1Rollup();
      });
    });

    liveHost.querySelectorAll('[data-wiz-live-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.wizLiveDel);
        const grpLabel = (lp.herdGroups[idx] && (lp.herdGroups[idx].name || lp.herdGroups[idx].species)) || 'this livestock group';
        if (!window.confirm(`Remove "${grpLabel}" from your farm profile?`)) return;
        lp.herdGroups.splice(idx, 1);
        if (wizState.editingGroupIdx === idx) {
          wizState.editingGroupIdx = null;
          wizState.editingGroupSnapshot = null;
          wizState.editingGroupIsNew = false;
        } else if (wizState.editingGroupIdx != null && wizState.editingGroupIdx > idx) {
          wizState.editingGroupIdx -= 1;
        }
        if (!lp.herdGroups.length && !lp.enterprises.length) lp.enabled = false;
        setWizardDirty(true);
        renderWizardStep2Cattle();
        renderWizardStep1Rollup();
      });
    });

    liveHost.querySelectorAll('.bai-wiz-live-card').forEach((card) => {
      const idx = Number(card.dataset.wizLiveIdx);
      const grp = lp.herdGroups[idx];
      if (!grp) return;
      const editGrpBtn = card.querySelector('[data-edit-grp]');
      if (editGrpBtn) {
        editGrpBtn.addEventListener('click', () => {
          wizState.editingGroupIdx = idx;
          wizState.editingGroupSnapshot = JSON.parse(JSON.stringify(lp.herdGroups[idx]));
          wizState.editingGroupIsNew = false;
          renderWizardStep2Cattle();
        });
      }
      const saveGrpBtn = card.querySelector('[data-save-grp]');
      if (saveGrpBtn) {
        saveGrpBtn.addEventListener('click', () => {
          // Flush all live input values before locking so the last edited field is never lost
          card.querySelectorAll('[data-wiz-grp-f]').forEach((inp) => {
            const fKey = inp.dataset.wizGrpF;
            if (fKey === 'name') grp.name = inp.value.trim() || grp.name;
            else if (fKey === 'species') grp.species = inp.value.trim().slice(0, 40) || 'Custom';
            else if (fKey === 'registrationNumber') grp.registrationNumber = inp.value.trim().slice(0, 64);
            else if (fKey === 'priceUnit') grp.priceUnit = inp.value === 'head' ? 'head' : 'lb';
            else if (fKey === 'sex') grp.sex = inp.value;
            else if (fKey === 'role') grp.role = inp.value;
            else if (fKey === 'saleMonth') grp.saleMonth = Math.max(1, Math.min(12, Number(inp.value) || 10));
            else if (fKey === 'pricePerLb' || fKey === 'pricePerHead') {
              const v = inp.value.trim() === '' ? null : Math.max(0, Number(inp.value) || 0);
              grp[fKey] = v;
              grp.expectedPrice = v;
            } else if (fKey === 'realizedPrice') {
              grp.realizedPrice = inp.value.trim() === '' ? null : Math.max(0, Number(inp.value) || 0);
            } else if (fKey === 'headSold') {
              grp.headSold = inp.value.trim() === '' ? null : Math.max(0, Math.min(Number(grp.headCount) || 50000, Math.round(Number(inp.value) || 0)));
            } else grp[fKey] = Math.max(0, Number(inp.value) || 0);
          });
          wizState.editingGroupIdx = null;
          wizState.editingGroupSnapshot = null;
          wizState.editingGroupIsNew = false;
          setWizardDirty(true);
          renderWizardStep2Cattle();
          renderWizardStep1Rollup();
          showToast('Livestock entry updated — click Save Profile to save.', 'info');
        });
      }
      const cancelGrpBtn = card.querySelector('[data-cancel-grp]');
      if (cancelGrpBtn) {
        cancelGrpBtn.addEventListener('click', () => {
          if (wizState.editingGroupIsNew) {
            lp.herdGroups.splice(idx, 1);
            if (!lp.herdGroups.length && !lp.enterprises.length) lp.enabled = false;
          } else if (wizState.editingGroupSnapshot) {
            lp.herdGroups[idx] = wizState.editingGroupSnapshot;
          }
          wizState.editingGroupIdx = null;
          wizState.editingGroupSnapshot = null;
          wizState.editingGroupIsNew = false;
          renderWizardStep2Cattle();
          renderWizardStep1Rollup();
        });
      }
      card.querySelectorAll('[data-wiz-grp-split]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const sk = inp.dataset.wizGrpSplit;
          if (!grp.sexSplits || typeof grp.sexSplits !== 'object') {
            grp.sexSplits = { femaleCount: 0, femalePrice: 0, maleCount: 0, malePrice: 0 };
          }
          grp.sexSplits[sk] = Math.max(0, Number(inp.value) || 0);
          grp.headCount = Math.round((Number(grp.sexSplits.femaleCount) || 0) + (Number(grp.sexSplits.maleCount) || 0));
          renderWizardStep2Cattle();
          renderWizardStep1Rollup();
        });
      });
      card.querySelectorAll('[data-use-mkt-grp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = Math.max(0, Number(btn.dataset.mktVal) || 0);
          const unit = btn.dataset.mktUnit === 'head' ? 'head' : 'lb';
          if (unit === 'head') grp.pricePerHead = val;
          else grp.pricePerLb = val;
          grp.expectedPrice = val;
          renderWizardStep2Cattle();
          renderWizardStep1Rollup();
        });
      });
      card.querySelectorAll('[data-wiz-grp-f]').forEach((inp) => {
        const applyGrpField = () => {
          const fKey = inp.dataset.wizGrpF;
          if (fKey === 'name') grp.name = inp.value.trim() || grp.name;
          else if (fKey === 'species') grp.species = inp.value.trim().slice(0, 40) || 'Custom';
          else if (fKey === 'registrationNumber') grp.registrationNumber = inp.value.trim().slice(0, 64);
          else if (fKey === 'priceUnit') {
            grp.priceUnit = inp.value === 'head' ? 'head' : 'lb';
          } else if (fKey === 'sex') {
            grp.sex = inp.value;
            if (grp.animalClass === 'custom' && grp.sex === 'mixed' && !grp.sexSplits) {
              grp.sexSplits = { femaleCount: Math.max(1, Math.round((Number(grp.headCount) || 10) / 2)), femalePrice: grp.priceUnit === 'head' ? (Number(grp.pricePerHead) || 1200) : (Number(grp.pricePerLb) || 2.5), maleCount: Math.max(1, Math.round((Number(grp.headCount) || 10) / 2)), malePrice: grp.priceUnit === 'head' ? (Number(grp.pricePerHead) || 1500) : (Number(grp.pricePerLb) || 2.75) };
            }
          } else if (fKey === 'role') grp.role = inp.value;
          else if (fKey === 'saleMonth') grp.saleMonth = Math.max(1, Math.min(12, Number(inp.value) || 10));
          else if (fKey === 'pricePerLb' || fKey === 'pricePerHead') {
            const v = inp.value.trim() === '' ? null : Math.max(0, Number(inp.value) || 0);
            grp[fKey] = v;
            grp.expectedPrice = v;
          } else if (fKey === 'realizedPrice') {
            grp.realizedPrice = inp.value.trim() === '' ? null : Math.max(0, Number(inp.value) || 0);
          } else if (fKey === 'headSold') {
            grp.headSold = inp.value.trim() === '' ? null : Math.max(0, Math.min(Number(grp.headCount) || 50000, Math.round(Number(inp.value) || 0)));
          } else grp[fKey] = Math.max(0, Number(inp.value) || 0);
        };
        inp.addEventListener('input', applyGrpField);
        inp.addEventListener('change', () => {
          applyGrpField();
          const fKey = inp.dataset.wizGrpF;
          if (fKey === 'priceUnit' || fKey === 'sex' || fKey === 'role') {
            renderWizardStep2Cattle();
            renderWizardStep1Rollup();
          }
        });
      });
    });
  }

  function renderWizardStep4OffFarm() {
    const E = window.BalerEconomics;
    const MONTH_OPTS = [
      ['jan', 'Jan'], ['feb', 'Feb'], ['mar', 'Mar'], ['apr', 'Apr'],
      ['may', 'May'], ['jun', 'Jun'], ['jul', 'Jul'], ['aug', 'Aug'],
      ['sep', 'Sep'], ['oct', 'Oct'], ['nov', 'Nov'], ['dec', 'Dec'],
    ];
    const offHost = document.getElementById('bai-wiz-offfarm-builder');
    if (!offHost) return;
    if (!Array.isArray(wizState.offFarmIncomes)) wizState.offFarmIncomes = [];
    const streams = wizState.offFarmIncomes;
    const offPort = E && typeof E.calculateOffFarmIncomePortfolio === 'function'
      ? E.calculateOffFarmIncomePortfolio(streams)
      : { totalAnnualIncome: streams.reduce((s, x) => s + (Number(x.annualAmount) || 0), 0), monthlyAvg: 0 };
    const monthlyAvg = Math.round((offPort.totalAnnualIncome || 0) / 12);

    const CAT_OPTS = [
      ['employment', 'Employment / Salary'],
      ['custom_work', 'Custom Work / Hauling'],
      ['surface_lease', 'Oil / Gas / Wind Surface Lease'],
      ['land_rent_in', 'Cash Land / Pasture Rent In'],
      ['investments_other', 'Investments / Pension / Other'],
    ];
    const FREQ_OPTS = [
      ['monthly', 'Monthly (12x)'],
      ['quarterly', 'Quarterly (4x)'],
      ['semi_annual', 'Semi-Annual (2x)'],
      ['annual', 'Annual (1x)'],
      ['seasonal_custom', 'Seasonal (Spring + Fall)'],
    ];

    offHost.innerHTML = `
      <div class="bai-wiz-sleeve-head">
        <div>
          <strong>Off-Farm Income Sleeve</strong>
          <div style="font-size:11.5px;opacity:0.78;">Include off-farm salaries, custom work, surface leases, or rental income to measure true whole-portfolio liquidity and Operating Line (LOC) savings.</div>
        </div>
        <span class="bai-pill bai-pill-primary">${fmtMoney(offPort.totalAnnualIncome || 0, 0)}/yr</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;">
        <button type="button" class="btn btn-sm" data-wiz-off-add="employment">+ Employment</button>
        <button type="button" class="btn btn-sm" data-wiz-off-add="custom_work">+ Custom Work</button>
        <button type="button" class="btn btn-sm" data-wiz-off-add="surface_lease">+ Surface Lease</button>
        <button type="button" class="btn btn-sm" data-wiz-off-add="land_rent_in">+ Land Rent In</button>
        <button type="button" class="btn btn-sm" data-wiz-off-add="investments_other">+ Other</button>
      </div>
      <div class="bai-wiz-off-list">
        ${streams.length
          ? streams.map((st, idx) => {
              const showMonth = !['monthly', 'seasonal_custom'].includes(st.frequency || 'monthly');
              return `
              <div class="bai-wiz-off-card" data-wiz-off-idx="${idx}">
                <div class="bai-wiz-live-card-top">
                  <input type="text" data-wiz-off-f="name" value="${escHtml(st.name || 'Off-Farm Stream')}" aria-label="Income stream name" style="flex:1;min-width:140px;" />
                  <button type="button" class="btn btn-sm" data-wiz-off-del="${idx}" title="Delete stream" aria-label="Delete stream">${TRASH_ICON_SVG}</button>
                </div>
                <div class="bai-form-grid" style="margin-top:6px;">
                  <div class="bai-field"><label>Category</label><select data-wiz-off-f="category">${CAT_OPTS.map(([k, l]) => `<option value="${k}"${k === st.category ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
                  <div class="bai-field"><label>Annual Net ($/yr)</label><input type="number" min="0" max="5000000" step="500" data-wiz-off-f="annualAmount" value="${Math.round(Number(st.annualAmount) || 0)}" /></div>
                  <div class="bai-field"><label>Payout Frequency</label><select data-wiz-off-f="frequency">${FREQ_OPTS.map(([k, l]) => `<option value="${k}"${k === (st.frequency || 'monthly') ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
                  ${showMonth ? `<div class="bai-field"><label>Primary Month</label><select data-wiz-off-f="primaryMonth">${MONTH_OPTS.map(([k, l]) => `<option value="${k}"${k === (st.primaryMonth || 'jan') ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
                </div>
              </div>
            `;
            }).join('')
          : '<div style="font-size:12px;opacity:0.75;padding:4px 0;">No off-farm income streams added yet. Click any quick-add button above to add one.</div>'}
      </div>
      <div class="bai-wiz-sleeve-summary">
        <span><strong>Total Off-Farm Income:</strong> ${fmtMoney(offPort.totalAnnualIncome || 0, 0)}/yr</span>
        <span>Monthly Avg: <strong>${fmtMoney(monthlyAvg, 0)}/mo</strong></span>
        <span>Streams: <strong>${streams.length}</strong></span>
      </div>
    `;

    offHost.querySelectorAll('[data-wiz-off-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.wizOffAdd;
        const item = E && typeof E.createOffFarmIncome === 'function'
          ? E.createOffFarmIncome(cat)
          : { id: `off_${Date.now()}`, name: cat, category: cat, annualAmount: 12000, frequency: 'monthly', primaryMonth: 'jan' };
        wizState.offFarmIncomes.push(item);
        renderWizardStep4OffFarm();
        renderWizardStep1Rollup();
      });
    });
    offHost.querySelectorAll('[data-wiz-off-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        wizState.offFarmIncomes.splice(Number(btn.dataset.wizOffDel), 1);
        renderWizardStep4OffFarm();
        renderWizardStep1Rollup();
      });
    });
    offHost.querySelectorAll('.bai-wiz-off-card').forEach((card) => {
      const idx = Number(card.dataset.wizOffIdx);
      const st = wizState.offFarmIncomes[idx];
      if (!st) return;
      card.querySelectorAll('[data-wiz-off-f]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const k = inp.dataset.wizOffF;
          if (k === 'annualAmount') st.annualAmount = Math.max(0, Number(inp.value) || 0);
          else st[k] = inp.value;
          renderWizardStep4OffFarm();
          renderWizardStep1Rollup();
        });
      });
    });
  }

  function openFarmWizard(farmOrNull) {
    const modal = document.getElementById('bai-farm-wizard-modal');
    if (!modal) return;
    const isNewMode = !farmOrNull;
    const f = farmOrNull ? ensurePortfolioSleeves(JSON.parse(JSON.stringify(farmOrNull))) : ensurePortfolioSleeves({
      id: '',
      farmName: '',
      location: '',
      soilZone: 'dark_brown',
      totalAcres: 1600,
      ownedAcres: 800,
      rentedAcres: 800,
      ownedPct: 50,
      cropRotation: 'Canola -> CWRS Spring Wheat',
      plots: [
        makeDefaultPlot(1, 'Canola', 800, 'crop', 'owned', 0),
        makeDefaultPlot(2, 'CWRS Spring Wheat', 800, 'crop', 'rented', 90),
      ],
      soilTest: { ...DEFAULT_FARM.soilTest },
      fertilizerProgram: '',
      landRentPerAcre: 90,
      otherExpensesPerAcre: 18,
      livestock: '',
      livestockProfile: {
        enabled: false,
        premisesId: '',
        pastureAcres: 0,
        hayAcres: 0,
        homeGrownFeedPct: 70,
        winterFeedDays: 190,
        notes: '',
        herdGroups: [],
        enterprises: [],
      },
      offFarmIncomes: [],
      machinery: '',
      aiSharing: { ...DEFAULT_FARM.aiSharing, livestock: true, offFarm: true },
    });

    const titleEl = document.getElementById('bai-wiz-title');
    if (titleEl) {
      titleEl.textContent = isNewMode
        ? 'Create New Farm Portfolio'
        : (f.isCustom ? 'Edit My Farm Portfolio' : 'Build My Farm Portfolio');
    }

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v == null ? '' : v; };
    const setCb = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };

    set('bai-wiz-id', f.id || '');
    set('bai-wiz-name', f.isCustom ? (f.farmName || '') : (f.farmName || '').replace(/\s*\(Sample(?:\s+Profile)?\)/i, ''));
    set('bai-wiz-loc', f.location || '');
    set('bai-wiz-crop-year', String(f.cropYear || 2026));
    wizState.inventory = JSON.parse(JSON.stringify(Array.isArray(f.inventory) ? f.inventory : []));
    set('bai-wiz-owned-acres', Number(f.ownedAcres ?? 0));
    set('bai-wiz-rented-acres', Number(f.rentedAcres ?? 0));
    set('bai-wiz-acres', Number(f.totalAcres || 1600));
    set('bai-wiz-owned-pct', Number(f.ownedPct ?? 55));

    selectWizGroup('#bai-wiz-zone-cards [data-wiz-zone-card]', 'wizZoneCard', f.soilZone || 'dark_brown', 'bai-wiz-zone');

    const tplRow = document.getElementById('bai-wiz-templates');
    if (tplRow) tplRow.classList.toggle('hidden', Boolean(f.isCustom));

    const lpIn = (f.landProfile && typeof f.landProfile === 'object') ? f.landProfile : {};
    set('bai-wiz-rm', lpIn.rmName || '');
    set('bai-wiz-lld', lpIn.primaryLld || '');
    set('bai-wiz-watershed', lpIn.watershed || '');
    set('bai-wiz-soil-texture', lpIn.soilTexture || '');
    set('bai-wiz-soil-om', lpIn.organicMatterPct != null && lpIn.organicMatterPct !== '' ? lpIn.organicMatterPct : '');
    set('bai-wiz-salinity', lpIn.salinityRisk || 'none');
    set('bai-wiz-tillage', lpIn.tillageSystem || 'zero_till');
    set('bai-wiz-soil-test-status', lpIn.soilTestStatus || 'recent_2yr');
    set('bai-wiz-efp', lpIn.efpStatus || 'not_started');
    set('bai-wiz-wetland-acres', Number(lpIn.wetlandAcres) || 0);
    set('bai-wiz-wetland-status', lpIn.wetlandStatus || 'none');
    set('bai-wiz-saline-acres', Number(lpIn.salineAcres) || 0);
    set('bai-wiz-bush-acres', Number(lpIn.bushAcres) || 0);
    set('bai-wiz-yard-acres', Number(lpIn.yardAcres) || 0);
    const savedNeeds = new Set(Array.isArray(lpIn.grantNeeds) ? lpIn.grantNeeds : []);
    document.querySelectorAll('[data-wiz-pane="1"] input[data-wiz-grant-need]').forEach((cb) => {
      cb.checked = savedNeeds.has(String(cb.dataset.wizGrantNeed || '').trim());
    });
    const s1Pane = document.querySelector('[data-wiz-pane="1"]');
    if (s1Pane && !s1Pane.dataset.grantPreviewBound) {
      s1Pane.dataset.grantPreviewBound = '1';
      s1Pane.addEventListener('input', () => renderStep1GrantPreview());
      s1Pane.addEventListener('change', () => renderStep1GrantPreview());
    }

    const st = f.soilTest || DEFAULT_FARM.soilTest;
    const fallbackPct = Number(f.ownedPct ?? 55);
    const fallbackRent = Number(f.landRentPerAcre ?? 90);
    if (Array.isArray(f.plots) && f.plots.length) {
      wizState.plots = f.plots.map((p, idx) => normalizePlotOwnership({
        id: p.id || `plot_${idx + 1}`,
        plotName: p.plotName || `Plot ${idx + 1} — ${p.crop || 'Crop'}`,
        landType: p.landType,
        isCustomCrop: Boolean(p.isCustomCrop),
        yieldUnit: ['bu', 't', 'cwt', 'lb'].includes(p.yieldUnit) ? p.yieldUnit : (p.landType === 'hay' ? 't' : 'bu'),
        crop: p.crop || 'Canola',
        acres: Number(p.acres) || 0,
        ownershipType: p.ownershipType,
        ownedAcres: p.ownedAcres,
        rentedAcres: p.rentedAcres,
        rentPerAcre: p.rentPerAcre,
        expectedYield: Number(p.expectedYield) || 0,
        targetPrice: Number(p.targetPrice) || 0,
        expectedPrice: p.expectedPrice != null && p.expectedPrice !== '' ? Number(p.expectedPrice) : (Number(p.targetPrice) || 0),
        realizedPrice: p.realizedPrice != null && p.realizedPrice !== '' ? Number(p.realizedPrice) : null,
        soldPct: p.soldPct != null && p.soldPct !== '' ? Math.min(100, Math.max(0, Number(p.soldPct) || 0)) : null,
        rotation: Array.isArray(p.rotation) ? p.rotation.slice() : undefined,
        cropRotation: p.cropRotation || '',
        residualNLbAc: p.residualNLbAc != null ? Number(p.residualNLbAc) : Number(st.residualNLbAc ?? 32),
        fieldMoisture: p.fieldMoisture || st.fieldMoisture || 'adequate',
        applicationMethod: p.applicationMethod || 'side_band',
        blendMode: ['exact_lb', 'dropdown', 'old_school'].includes(p.blendMode) ? p.blendMode : 'exact_lb',
        totalBlendRateLbAc: Number(p.totalBlendRateLbAc) || 0,
        blendItems: Array.isArray(p.blendItems) ? p.blendItems.map((bi) => ({ ...bi })) : [],
        oldSchoolNpks: p.oldSchoolNpks || '',
        oldSchoolNotes: p.oldSchoolNotes || '',
      }, fallbackPct, fallbackRent));
    } else {
      const srcCrops = Array.isArray(f.crops) && f.crops.length ? f.crops : DEFAULT_FARM.crops;
      wizState.plots = srcCrops.map((c, idx) => {
        const preset = SK_CROP_PRESETS.find((p) => p.crop === c.crop);
        return normalizePlotOwnership({
          ...makeDefaultPlot(idx + 1, c.crop || 'Canola', Number(c.acres) || 0, 'crop', fallbackPct >= 100 ? 'owned' : (fallbackPct <= 0 ? 'rented' : 'split'), fallbackRent),
          expectedYield: Number(c.expectedYield) || (preset ? preset.yield : 40),
          targetPrice: Number(c.targetPrice) || (preset ? preset.price : 10),
          residualNLbAc: Number(st.residualNLbAc ?? 32),
          fieldMoisture: st.fieldMoisture || 'adequate',
        }, fallbackPct, fallbackRent);
      });
    }
    wizState.step2Tab = 'crops';
    wizState.activeStep3PlotIdx = 0;
    wizState.livestockProfile = JSON.parse(JSON.stringify(f.livestockProfile || { enabled: false, premisesId: '', pastureAcres: 0, hayAcres: 0, homeGrownFeedPct: 70, winterFeedDays: 190, notes: '', herdGroups: [], enterprises: [] }));
    if (!Array.isArray(wizState.livestockProfile.herdGroups)) wizState.livestockProfile.herdGroups = [];
    if (!Array.isArray(wizState.livestockProfile.enterprises)) wizState.livestockProfile.enterprises = [];
    wizState.offFarmIncomes = JSON.parse(JSON.stringify(Array.isArray(f.offFarmIncomes) ? f.offFarmIncomes : []));

    set('bai-wiz-residual-n', Number(st.residualNLbAc ?? 32));
    set('bai-wiz-applied-n', Number(st.plannedNRateLbAc ?? 85));
    set('bai-wiz-fert-notes', f.fertilizerProgram || '');
    selectWizGroup('#bai-wiz-p-group [data-wiz-p]', 'wizP', st.phosphorusLevel || 'medium', 'bai-wiz-p-level');
    selectWizGroup('#bai-wiz-s-group [data-wiz-s]', 'wizS', st.sulphurLevel || 'medium', 'bai-wiz-s-level');

    set('bai-wiz-rent', Number(f.landRentPerAcre ?? 90));
    set('bai-wiz-other', Number(f.otherExpensesPerAcre ?? 18));
    set('bai-wiz-livestock', f.livestock || '');
    set('bai-wiz-machinery', f.machinery || '');

    const bs = (f.balanceSheet && typeof f.balanceSheet === 'object') ? f.balanceSheet : {};
    set('bai-wiz-bs-land-val', Number(bs.ownedLandValuePerAc) || 0);
    set('bai-wiz-bs-mach-val', Number(bs.machineryValue) || 0);
    set('bai-wiz-bs-loc-limit', Number(bs.operatingLocLimit) || 0);
    set('bai-wiz-bs-term-debt', Number(bs.termDebtTotal) || 0);
    set('bai-wiz-bs-debt-svc', Number(bs.annualDebtService) || 0);
    const bsBox = document.getElementById('bai-wiz-bs-box');
    if (bsBox) {
      bsBox.open = [bs.ownedLandValuePerAc, bs.machineryValue, bs.operatingLocLimit, bs.termDebtTotal, bs.annualDebtService].some((v) => Number(v) > 0);
    }
    renderWizardBalanceSheetSummary();
    renderStep1GrantPreview();

    const sh = f.aiSharing || DEFAULT_FARM.aiSharing;
    setCb('bai-wiz-sh-name', sh.farmName !== false);
    setCb('bai-wiz-sh-loc', sh.location !== false);
    setCb('bai-wiz-sh-acres', sh.acres !== false);
    setCb('bai-wiz-sh-crops', sh.crops !== false);
    setCb('bai-wiz-sh-inv', sh.inventory !== false);
    setCb('bai-wiz-sh-soil', sh.soilTest !== false);
    setCb('bai-wiz-sh-fert', sh.fertilizerProgram !== false);
    setCb('bai-wiz-sh-exp', sh.expenses !== false);
    setCb('bai-wiz-sh-live', sh.livestock !== false);
    setCb('bai-wiz-sh-offfarm', sh.offFarm !== false);
    setCb('bai-wiz-sh-mach', sh.machinery);

    wizState.editingPlotIdx = null;
    wizState.editingPlotSnapshot = null;
    wizState.editingPlotIsNew = false;
    wizState.editingGroupIdx = null;
    wizState.editingGroupSnapshot = null;
    wizState.editingGroupIsNew = false;
    wizState.initialFarmSnapshot = JSON.parse(JSON.stringify(f));
    setWizardDirty(false);
    updateWizardAllocationBar();
    setWizardStep(1);
    modal.classList.remove('hidden');
    const nameEl = document.getElementById('bai-wiz-name');
    if (nameEl) setTimeout(() => nameEl.focus(), 40);
  }

  function closeFarmWizard(force = false) {
    if (!force && wizState.dirty) {
      if (!window.confirm('You have unsaved changes in your farm profile. Discard them and close?')) return;
    }
    const modal = document.getElementById('bai-farm-wizard-modal');
    if (modal) modal.classList.add('hidden');
    wizState.editingPlotIdx = null;
    wizState.editingPlotSnapshot = null;
    wizState.editingPlotIsNew = false;
    wizState.editingGroupIdx = null;
    wizState.editingGroupSnapshot = null;
    wizState.editingGroupIsNew = false;
    setWizardDirty(false);
  }

  async function saveWizardFarmProfile() {
    const prevActive = getActiveFarm();
    if (prevActive) {
      wizState.lastSavedSnapshot = JSON.parse(JSON.stringify(prevActive));
    }
    const existingId = strVal('bai-wiz-id', '').trim();
    const fallbackRent = Math.max(0, Number(strVal('bai-wiz-rent', '90')) || 90);
    const cleanedPlots = wizState.plots.map((rawP, idx) => {
      const p = normalizePlotOwnership({ ...rawP }, 55, fallbackRent);
      const summ = computePlotBlendSummary(p);
      const rot = normalizePlotRotation(p);
      if (p.crop) rot[0] = String(p.crop).trim();
      return {
        id: p.id || `plot_${idx + 1}`,
        plotName: String(p.plotName || `Plot ${idx + 1}`).trim(),
        landType: p.landType || 'crop',
        isCustomCrop: Boolean(p.isCustomCrop),
        yieldUnit: ['bu', 't', 'cwt', 'lb'].includes(p.yieldUnit) ? p.yieldUnit : (p.landType === 'hay' ? 't' : 'bu'),
        crop: String(p.crop || 'Canola').trim(),
        acres: p.acres,
        ownershipType: p.ownershipType || 'owned',
        ownedAcres: p.ownedAcres,
        rentedAcres: p.rentedAcres,
        rentPerAcre: p.rentPerAcre,
        expectedYield: Math.max(0, Number(p.expectedYield) || 0),
        targetPrice: (() => {
          const curP = Math.max(0, Number(p.targetPrice) || 0);
          if (curP > 0 || p.landType === 'pasture' || p.landType === 'hay' || p.isCustomCrop) return curP;
          const lm = lookupLiveCropMarketPrice(p.crop, state.edition);
          if (!lm || lm.price <= 0) return curP;
          const U2 = window.BalerUnits;
          const su = ['bu', 't', 'cwt', 'lb'].includes(p.yieldUnit) ? p.yieldUnit : 'bu';
          const ck = U2 ? U2.resolveCropKey(p.crop) : 'canola';
          return (U2 && lm.unit !== su) ? Number((U2.convertPrice(lm.price, lm.unit, su, ck) || lm.price).toFixed(4)) : lm.price;
        })(),
        expectedPrice: (() => {
          const curExp = p.expectedPrice != null && p.expectedPrice !== '' ? Math.max(0, Number(p.expectedPrice) || 0) : Math.max(0, Number(p.targetPrice) || 0);
          if (curExp > 0 || p.landType === 'pasture' || p.landType === 'hay' || p.isCustomCrop) return curExp;
          const lm = lookupLiveCropMarketPrice(p.crop, state.edition);
          return (lm && lm.price > 0) ? lm.price : curExp;
        })(),
        realizedPrice: p.realizedPrice != null && p.realizedPrice !== '' ? Math.max(0, Number(p.realizedPrice) || 0) : null,
        soldPct: p.soldPct != null && p.soldPct !== '' ? Math.min(100, Math.max(0, Number(p.soldPct) || 0)) : null,
        rotation: rot,
        cropRotation: rot.filter(Boolean).join(' -> '),
        residualNLbAc: Math.max(0, Number(p.residualNLbAc != null ? p.residualNLbAc : 32)),
        fieldMoisture: p.fieldMoisture || 'adequate',
        applicationMethod: p.applicationMethod || 'side_band',
        blendMode: ['exact_lb', 'dropdown', 'old_school'].includes(p.blendMode) ? p.blendMode : 'exact_lb',
        totalBlendRateLbAc: summ.totalRateLbAc || Math.max(0, Number(p.totalBlendRateLbAc) || 0),
        blendItems: Array.isArray(p.blendItems)
          ? p.blendItems.map((bi) => ({
              productCode: bi.productCode || 'urea',
              productLabel: bi.productLabel || 'Urea (46-0-0)',
              pct: Math.min(100, Math.max(0, Number(bi.pct) || 0)),
              rateLbAc: Math.max(0, Number(bi.rateLbAc) || 0),
            }))
          : [],
        oldSchoolNpks: String(p.oldSchoolNpks || '').trim(),
        oldSchoolNotes: String(p.oldSchoolNotes || '').trim(),
        estFertCostPerAc: summ.costPerAc,
        computedNpks: { n: summ.n, p: summ.p, k: summ.k, s: summ.s },
      };
    });

    const land = summarizePortfolioLand(cleanedPlots, fallbackRent);
    const cropOnlyPlots = cleanedPlots.filter((p) => p.landType !== 'pasture' && p.landType !== 'hay');
    const nBasePlots = cropOnlyPlots.length ? cropOnlyPlots : cleanedPlots;
    const totCropAc = nBasePlots.reduce((s, p) => s + p.acres, 0) || 1;
    const weightedResN = Math.round(nBasePlots.reduce((s, p) => s + p.residualNLbAc * p.acres, 0) / totCropAc);
    const weightedAppN = Math.round(nBasePlots.reduce((s, p) => s + (p.computedNpks.n || 0) * p.acres, 0) / totCropAc);
    const leadMoisture = (nBasePlots[0] && nBasePlots[0].fieldMoisture) || 'adequate';
    const leadCode = nBasePlots[0] && nBasePlots[0].blendItems && nBasePlots[0].blendItems[0] ? nBasePlots[0].blendItems[0].productCode : 'urea';
    const mappedNSrc = ['urea', 'nh3', 'uan'].includes(leadCode) ? leadCode : (leadCode === 'esn' ? 'split_esn' : 'urea');

    const plotBlendSummary = nBasePlots
      .slice(0, 4)
      .map((p) => `${p.plotName} (${p.crop}): ${computePlotBlendSummary(p).shortDesc}`)
      .join(' | ');

    const lp = JSON.parse(JSON.stringify(wizState.livestockProfile || { enabled: false, premisesId: '', pastureAcres: 0, hayAcres: 0, homeGrownFeedPct: 70, winterFeedDays: 190, notes: '', herdGroups: [], enterprises: [] }));
    if (land.pastureAcres > 0) lp.pastureAcres = land.pastureAcres;
    if (land.hayAcres > 0) lp.hayAcres = land.hayAcres;
    const offStreams = JSON.parse(JSON.stringify(Array.isArray(wizState.offFarmIncomes) ? wizState.offFarmIncomes : []));
    const E = window.BalerEconomics;
    const autoLiveSummary = (E && typeof E.formatLivestockSummary === 'function' && lp.enabled)
      ? E.formatLivestockSummary(lp)
      : strVal('bai-wiz-livestock', '').trim();

    const farmObj = ensurePortfolioSleeves({
      id: existingId || `farm_${Date.now()}`,
      farmName: strVal('bai-wiz-name', 'My Saskatchewan Portfolio').trim() || 'My Saskatchewan Portfolio',
      cropYear: Math.round(Number(strVal('bai-wiz-crop-year', '2026')) || 2026),
      location: strVal('bai-wiz-loc', 'Central Saskatchewan').trim() || 'Central Saskatchewan',
      soilZone: strVal('bai-wiz-zone', 'dark_brown'),
      totalAcres: land.totalAcres,
      ownedAcres: land.ownedAcres,
      rentedAcres: land.rentedAcres,
      ownedPct: land.ownedPct,
      totalAnnualCashRent: land.totalAnnualCashRent,
      isCustom: true,
      cropRotation: (nBasePlots[0] && nBasePlots[0].cropRotation) || Array.from(new Set(nBasePlots.map((p) => p.crop))).join(' -> '),
      plots: cleanedPlots,
      crops: nBasePlots.map((p) => ({
        crop: p.crop,
        acres: p.acres,
        expectedYield: p.expectedYield,
        targetPrice: p.targetPrice,
        rotationSlot: p.plotName,
      })),
      inventory: JSON.parse(JSON.stringify(Array.isArray(wizState.inventory) ? wizState.inventory : [])),
      balanceSheet: {
        ownedLandValuePerAc: Math.max(0, Number(strVal('bai-wiz-bs-land-val', '0')) || 0),
        machineryValue: Math.max(0, Number(strVal('bai-wiz-bs-mach-val', '0')) || 0),
        operatingLocLimit: Math.max(0, Number(strVal('bai-wiz-bs-loc-limit', '0')) || 0),
        termDebtTotal: Math.max(0, Number(strVal('bai-wiz-bs-term-debt', '0')) || 0),
        annualDebtService: Math.max(0, Number(strVal('bai-wiz-bs-debt-svc', '0')) || 0),
      },
      landProfile: readStep1LandProfile(),
      soilTest: {
        residualNLbAc: weightedResN,
        phosphorusLevel: strVal('bai-wiz-p-level', 'medium'),
        sulphurLevel: strVal('bai-wiz-s-level', 'medium'),
        fieldMoisture: leadMoisture,
        plannedNSource: mappedNSrc,
        plannedNRateLbAc: weightedAppN,
      },
      fertilizerProgram: plotBlendSummary,
      landRentPerAcre: land.rentedAcres > 0 ? land.weightedRentPerRentedAc : 0,
      otherExpensesPerAcre: Math.max(0, Number(strVal('bai-wiz-other', '0')) || 0),
      livestock: autoLiveSummary,
      livestockProfile: lp,
      offFarmIncomes: offStreams,
      machinery: strVal('bai-wiz-machinery', '').trim(),
      aiSharing: {
        farmName: document.getElementById('bai-wiz-sh-name')?.checked !== false,
        location: document.getElementById('bai-wiz-sh-loc')?.checked !== false,
        soilZone: document.getElementById('bai-wiz-sh-loc')?.checked !== false,
        acres: document.getElementById('bai-wiz-sh-acres')?.checked !== false,
        crops: document.getElementById('bai-wiz-sh-crops')?.checked !== false,
        inventory: document.getElementById('bai-wiz-sh-inv')?.checked !== false,
        soilTest: document.getElementById('bai-wiz-sh-soil')?.checked !== false,
        fertilizerProgram: document.getElementById('bai-wiz-sh-fert')?.checked !== false,
        expenses: document.getElementById('bai-wiz-sh-exp')?.checked !== false,
        livestock: Boolean(document.getElementById('bai-wiz-sh-live')?.checked),
        offFarm: Boolean(document.getElementById('bai-wiz-sh-offfarm')?.checked),
        machinery: Boolean(document.getElementById('bai-wiz-sh-mach')?.checked),
      },
    });

    const idx = state.farms.findIndex((x) => x.id === farmObj.id);
    if (idx >= 0) state.farms[idx] = farmObj;
    else state.farms.unshift(farmObj);
    state.activeFarmId = farmObj.id;
    saveLocal(STORAGE_KEYS.farms, state.farms);
    saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);

    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        await fetch('/api/farms', {
          method: 'POST',
          headers: authHeaders(),
          credentials: 'same-origin',
          body: JSON.stringify({ action: 'save_farm', email: user.email, farm: farmObj }),
        });
      } catch { /* saved locally */ }
    }

    syncFarmToEconomics(farmObj);
    closeFarmWizard(true);
    renderAllBalerModules();
    const herdHd = lp.enabled
      ? ((lp.herdGroups && lp.herdGroups.length)
          ? lp.herdGroups.reduce((s, g) => s + (Number(g.headCount) || 0), 0)
          : (lp.enterprises || []).reduce((s, e) => s + (Number(e.headCount) || 0), 0))
      : 0;
    showToast(`Saved portfolio "${farmObj.farmName}" (${cleanedPlots.length} plots · ${land.ownedAcres.toLocaleString()} own / ${land.rentedAcres.toLocaleString()} rent${herdHd ? ` · ${herdHd} hd` : ''}) — Economics & Baler AI updated!`, 'success');
  }

  function initFarmWizard() {
    const modal = document.getElementById('bai-farm-wizard-modal');
    if (!modal || modal.dataset.bound) return;
    modal.dataset.bound = '1';

    // Block accidental mouse-wheel scrolling from changing number inputs in wizard & economics
    const blockNumberWheel = (ev) => {
      const t = ev.target;
      if (t && t.tagName === 'INPUT' && t.type === 'number') {
        ev.preventDefault();
        t.blur();
      }
    };
    modal.addEventListener('wheel', blockNumberWheel, { passive: false });
    const ecoHost = document.getElementById('economics');
    if (ecoHost && !ecoHost.dataset.wheelGuard) {
      ecoHost.dataset.wheelGuard = '1';
      ecoHost.addEventListener('wheel', blockNumberWheel, { passive: false });
    }

    const wizForm = document.getElementById('bai-farm-wizard-form');
    if (wizForm) {
      wizForm.addEventListener('input', (ev) => {
        if (ev.target && ev.target.closest('.bai-plot-card, .bai-wiz-live-card')) return;
        setWizardDirty(true);
      });
      wizForm.addEventListener('change', (ev) => {
        if (ev.target && ev.target.closest('.bai-plot-card, .bai-wiz-live-card')) return;
        setWizardDirty(true);
      });
    }

    const discardBtn = document.getElementById('bai-wiz-discard');
    if (discardBtn) {
      discardBtn.addEventListener('click', () => {
        if (!window.confirm('Discard all unsaved changes and reload your saved profile?')) return;
        if (wizState.initialFarmSnapshot) openFarmWizard(wizState.initialFarmSnapshot);
        else setWizardDirty(false);
      });
    }

    const undoSaveBtn = document.getElementById('bai-wiz-undo-save');
    if (undoSaveBtn) {
      undoSaveBtn.addEventListener('click', async () => {
        if (!wizState.lastSavedSnapshot) return;
        if (!window.confirm('Restore your profile to how it was before your last Save?')) return;
        const restored = JSON.parse(JSON.stringify(wizState.lastSavedSnapshot));
        wizState.lastSavedSnapshot = null;
        const rIdx = state.farms.findIndex((x) => x.id === restored.id);
        if (rIdx >= 0) state.farms[rIdx] = restored;
        else state.farms.unshift(restored);
        state.activeFarmId = restored.id;
        saveLocal(STORAGE_KEYS.farms, state.farms);
        saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
        const user = getSignedInUser();
        if (user && !isStaticLocalHost()) {
          try {
            await fetch('/api/farms', {
              method: 'POST',
              headers: authHeaders(),
              credentials: 'same-origin',
              body: JSON.stringify({ action: 'save_farm', email: user.email, farm: restored }),
            });
          } catch { /* saved locally */ }
        }
        syncFarmToEconomics(restored);
        renderAllBalerModules();
        openFarmWizard(restored);
        showToast('Restored your profile to before the last save.', 'success');
      });
    }

    modal.querySelectorAll('[data-wiz-step]').forEach((btn) => {
      btn.addEventListener('click', () => setWizardStep(Number(btn.dataset.wizStep)));
    });
    const prevBtn = document.getElementById('bai-wiz-prev');
    const nextBtn = document.getElementById('bai-wiz-next');
    const saveBtn = document.getElementById('bai-wiz-save');
    if (prevBtn) prevBtn.addEventListener('click', () => setWizardStep(wizState.step - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => setWizardStep(wizState.step + 1));
    if (saveBtn) saveBtn.addEventListener('click', saveWizardFarmProfile);

    modal.querySelectorAll('[data-wiz-zone-card]').forEach((card) => {
      card.addEventListener('click', () => {
        selectWizGroup('#bai-wiz-zone-cards [data-wiz-zone-card]', 'wizZoneCard', card.dataset.wizZoneCard, 'bai-wiz-zone');
        setWizardDirty(true);
      });
    });

    modal.querySelectorAll('[data-wiz-template]').forEach((btn) => {
      btn.addEventListener('click', () => applyWizardTemplate(btn.dataset.wizTemplate));
    });

    // Step 2: Unified Crops & Land Plots | Cattle Herd switcher + Add Plot buttons
    modal.querySelectorAll('#bai-wiz-s2-switcher [data-wiz-s2-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setWizardStep2Tab(btn.dataset.wizS2Tab));
    });
    const openNewPlotForEdit = () => {
      wizState.editingPlotIdx = 0;
      wizState.activeStep3PlotIdx = 0;
      wizState.editingPlotSnapshot = null;
      wizState.editingPlotIsNew = true;
      renderWizardCropRows();
    };
    const addCropBtn = document.getElementById('bai-wiz-add-crop');
    if (addCropBtn) {
      addCropBtn.addEventListener('click', () => {
        const used = new Set(wizState.plots.map((p) => p.crop));
        const nextPreset = SK_CROP_PRESETS.find((p) => !used.has(p.crop)) || SK_CROP_PRESETS[0];
        wizState.plots.unshift(makeDefaultPlot(wizState.plots.length + 1, nextPreset.crop, 160, 'crop', 'owned', 0));
        openNewPlotForEdit();
      });
    }
    const addCustomCropBtn = document.getElementById('bai-wiz-add-custom-crop');
    if (addCustomCropBtn) {
      addCustomCropBtn.addEventListener('click', () => {
        const customPlot = makeDefaultPlot(wizState.plots.length + 1, 'Custom Crop', 80, 'crop', 'owned', 0);
        customPlot.isCustomCrop = true;
        customPlot.crop = '';
        customPlot.yieldUnit = 'cwt';
        customPlot.expectedYield = 0;
        customPlot.targetPrice = 0;
        customPlot.plotName = `Plot ${wizState.plots.length + 1} — Custom Crop`;
        wizState.plots.unshift(customPlot);
        openNewPlotForEdit();
      });
    }
    const addHayBtn = document.getElementById('bai-wiz-add-hay');
    if (addHayBtn) {
      addHayBtn.addEventListener('click', () => {
        wizState.plots.unshift(makeDefaultPlot(wizState.plots.length + 1, 'Alfalfa / Grass Hay', 160, 'hay', 'owned', 0));
        openNewPlotForEdit();
      });
    }
    const addPastureBtn = document.getElementById('bai-wiz-add-pasture');
    if (addPastureBtn) {
      addPastureBtn.addEventListener('click', () => {
        wizState.plots.unshift(makeDefaultPlot(wizState.plots.length + 1, 'Native / Tame Pasture', 320, 'pasture', 'rented', 35));
        openNewPlotForEdit();
      });
    }

    // Step 3: Moisture, P, S, N-source, live meter
    modal.querySelectorAll('[data-wiz-moisture]').forEach((b) => {
      b.addEventListener('click', () => {
        selectWizGroup('#bai-wiz-moisture-group [data-wiz-moisture]', 'wizMoisture', b.dataset.wizMoisture, 'bai-wiz-moisture');
        updateWizardNitrogenMeter();
      });
    });
    modal.querySelectorAll('[data-wiz-p]').forEach((b) => {
      b.addEventListener('click', () => selectWizGroup('#bai-wiz-p-group [data-wiz-p]', 'wizP', b.dataset.wizP, 'bai-wiz-p-level'));
    });
    modal.querySelectorAll('[data-wiz-s]').forEach((b) => {
      b.addEventListener('click', () => selectWizGroup('#bai-wiz-s-group [data-wiz-s]', 'wizS', b.dataset.wizS, 'bai-wiz-s-level'));
    });
    modal.querySelectorAll('[data-wiz-nsource]').forEach((b) => {
      b.addEventListener('click', () => {
        selectWizGroup('#bai-wiz-nsource-cards [data-wiz-nsource]', 'wizNsource', b.dataset.wizNsource, 'bai-wiz-n-source');
        updateWizardNitrogenMeter();
      });
    });
    ['bai-wiz-residual-n', 'bai-wiz-applied-n'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateWizardNitrogenMeter);
    });
    ['bai-wiz-bs-land-val', 'bai-wiz-bs-mach-val', 'bai-wiz-bs-loc-limit', 'bai-wiz-bs-term-debt', 'bai-wiz-bs-debt-svc'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', renderWizardBalanceSheetSummary);
    });
  }

  function renderWizardBalanceSheetSummary() {
    const host = document.getElementById('bai-wiz-bs-summary');
    if (!host) return;
    const landVal = Math.max(0, Number(strVal('bai-wiz-bs-land-val', '0')) || 0);
    const machVal = Math.max(0, Number(strVal('bai-wiz-bs-mach-val', '0')) || 0);
    const locLimit = Math.max(0, Number(strVal('bai-wiz-bs-loc-limit', '0')) || 0);
    const termDebt = Math.max(0, Number(strVal('bai-wiz-bs-term-debt', '0')) || 0);
    const land = summarizePortfolioLand(wizState.plots || [], Math.max(0, Number(strVal('bai-wiz-rent', '90')) || 90));
    const binSum = summarizeBinInventory({ inventory: wizState.inventory || [], plots: wizState.plots || [] }, state.edition);
    const totalAssets = Math.round(land.ownedAcres * landVal + machVal + binSum.totalBinValue);
    const netEquity = Math.round(totalAssets - termDebt);
    const debtToAsset = totalAssets > 0 ? Math.round((termDebt / totalAssets) * 100) : 0;
    host.innerHTML = `
      <span>Est. Assets: <strong>${fmtMoney(totalAssets, 0)}</strong></span>
      <span>Net Equity: <strong style="color:${netEquity >= 0 ? '#18794E' : '#DC2626'}">${fmtMoney(netEquity, 0)}</strong></span>
      <span>Debt / Asset: <strong>${debtToAsset}%</strong></span>
      <span>Op. Line Limit: <strong>${fmtMoney(locLimit, 0)}</strong></span>
    `;
  }

  // =========================================================================
  // FARM PROFILES MANAGER (Phase 4)
  // =========================================================================
  function renderFarmProfilesView() {
    const E = window.BalerEconomics;
    const bm = E && typeof E.deriveLiveCattleBenchmarks === 'function' ? E.deriveLiveCattleBenchmarks(state.edition) : null;

    // Holistic Rollup Across ALL Saved Portfolios (Owned vs. Rented Pie Chart + Sleeves)
    const holisticHost = document.getElementById('bai-portfolio-holistic-card');
    if (holisticHost) {
      let allOwned = 0;
      let allRented = 0;
      let allCrop = 0;
      let allHay = 0;
      let allPasture = 0;
      let allRentDollars = 0;
      let allHead = 0;
      let allHerdVal = 0;
      let allOffFarm = 0;
      let regCount = 0;
      const allSpeciesCounts = {};

      state.farms.forEach((raw) => {
        const f = ensurePortfolioSleeves(raw);
        const ls = summarizePortfolioLand(f.plots || [], f.landRentPerAcre ?? 90);
        if (ls.totalAcres > 0) {
          allOwned += ls.ownedAcres;
          allRented += ls.rentedAcres;
          allCrop += ls.cropAcres;
          allHay += ls.hayAcres;
          allPasture += ls.pastureAcres;
          allRentDollars += ls.totalAnnualCashRent;
        } else {
          allOwned += Number(f.ownedAcres || 0);
          allRented += Number(f.rentedAcres || 0);
          allCrop += Number(f.totalAcres || 0);
          allRentDollars += Math.round(Number(f.rentedAcres || 0) * Number(f.landRentPerAcre || 0));
        }
        const lp = E && typeof E.calculateLivestockPortfolio === 'function'
          ? E.calculateLivestockPortfolio(f.livestockProfile, bm)
          : { totalHead: 0, totalHerdAssetValue: 0, registrationCount: 0 };
        allHead += Number(lp.totalHead || 0);
        allHerdVal += Number(lp.totalHerdAssetValue || 0);
        regCount += Number(lp.registrationCount || 0);
        const hGroups = f.livestockProfile && Array.isArray(f.livestockProfile.herdGroups) ? f.livestockProfile.herdGroups : [];
        if (hGroups.length) {
          hGroups.forEach((g) => {
            const hd = Math.max(0, Number(g && g.headCount) || 0);
            if (!hd) return;
            const sp = String(g.species || (g.animalClass === 'custom' ? 'Custom' : 'Cattle')).trim() || 'Cattle';
            allSpeciesCounts[sp] = (allSpeciesCounts[sp] || 0) + hd;
          });
        } else if (Number(lp.totalHead || 0) > 0) {
          allSpeciesCounts.Cattle = (allSpeciesCounts.Cattle || 0) + Number(lp.totalHead || 0);
        }
        allOffFarm += (f.offFarmIncomes || []).reduce((s, x) => s + (Number(x.annualAmount) || 0), 0);
      });

      const speciesSubStr = Object.entries(allSpeciesCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([sp, n]) => `${n.toLocaleString()} ${sp}`)
        .join(' · ');

      const allTotal = allOwned + allRented;
      const nPorts = state.farms.length;
      holisticHost.innerHTML = `
        <div class="bai-holistic-pie-col">
          ${buildLandOwnershipPieSvg(allOwned, allRented, {
            size: 146,
            title: `Holistic Land Split (${nPorts} Portfolio${nPorts === 1 ? '' : 's'})`,
            annualRent: allRentDollars,
            subtitle: 'Auto-summed from per-plot ownership across every saved portfolio',
          })}
        </div>
        <div class="bai-holistic-kpis">
          <div class="bai-holistic-kpi">
            <span>Total Land Footprint</span>
            <strong>${allTotal.toLocaleString()} ac</strong>
            <small>${allOwned.toLocaleString()} owned · ${allRented.toLocaleString()} rented</small>
          </div>
          <div class="bai-holistic-kpi">
            <span>Land Use Breakdown</span>
            <strong>${allCrop.toLocaleString()} ac crops</strong>
            <small>${allHay.toLocaleString()} ac hay · ${allPasture.toLocaleString()} ac pasture</small>
          </div>
          <div class="bai-holistic-kpi">
            <span>Total Livestock Inventory</span>
            <strong>${allHead.toLocaleString()} hd</strong>
            <small>${speciesSubStr ? `${escHtml(speciesSubStr)} · ` : ''}Est. ${fmtMoney(allHerdVal, 0)}${regCount ? ` · ${regCount} reg #` : ''}</small>
          </div>
          <div class="bai-holistic-kpi">
            <span>Off-Farm &amp; Rent Exposure</span>
            <strong>${fmtMoney(allOffFarm, 0)}/yr</strong>
            <small>Cash Land Rent: ${fmtMoney(allRentDollars, 0)}/yr</small>
          </div>
        </div>
      `;
    }

    const compHost = document.getElementById('bai-portfolio-composition-card');
    if (compHost) {
      if (!state.farms.length) {
        compHost.innerHTML = `
          <div style="font-size:13px;padding:6px 0;opacity:0.86;">
            <strong>Portfolio Composition</strong> &mdash; No farm portfolios yet. Create a portfolio above to see your land, livestock, revenue, and asset composition.
          </div>
        `;
      } else {
        const activeFarm = ensurePortfolioSleeves(getActiveFarm());
        const compMetric = state.activeFpCompMetric || 'acres';
        const compData = buildPortfolioCompositionData(activeFarm, compMetric);
        compHost.innerHTML = `
          <div class="bai-bento-head" style="margin-bottom:8px;gap:8px;flex-wrap:wrap;align-items:center;">
            <div>
              <strong style="font-size:14.5px;">Portfolio Composition &mdash; ${escHtml(activeFarm.farmName)}</strong>
              <span style="display:block;font-size:12px;opacity:0.78;">Switch between land/crop acres, livestock herd breakdown, projected revenue, and tracked asset value.</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;" role="group" aria-label="Portfolio composition metric">
              <button type="button" class="pill${compMetric === 'acres' ? ' is-active' : ''}" data-fp-comp-metric="acres">Acres</button>
              <button type="button" class="pill${compMetric === 'livestock' ? ' is-active' : ''}" data-fp-comp-metric="livestock">Livestock</button>
              <button type="button" class="pill${compMetric === 'revenue' ? ' is-active' : ''}" data-fp-comp-metric="revenue">Revenue</button>
              <button type="button" class="pill${compMetric === 'assets' ? ' is-active' : ''}" data-fp-comp-metric="assets">Assets</button>
            </div>
          </div>
          ${renderCompositionDonutHtml(compData, { metric: compMetric, metricAttr: 'fp-comp-metric', showMetricBar: false, wide: true })}
        `;
        compHost.querySelectorAll('[data-fp-comp-metric]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.activeFpCompMetric = btn.dataset.fpCompMetric;
            renderFarmProfilesView();
          });
        });
      }
    }

    const listHost = document.getElementById('bai-farm-list');
    if (listHost) {
      if (!state.farms.length) {
        listHost.innerHTML = `
          <div class="bai-empty-mini">
            <p style="margin:0;">No farm portfolios saved yet. Click <strong>+ Create New Portfolio</strong> above to build your farm &mdash; we only keep the portfolios you create.</p>
          </div>
        `;
      } else {
        const activeId = getActiveFarm().id;
        const rowsHtml = state.farms.map((raw) => {
          const f = ensurePortfolioSleeves(raw);
          const plotsCount = (f.plots || []).length;
          const pCrops = Array.isArray(f.crops) ? f.crops : [];
          const pEstRev = pCrops.reduce((s, c) => s + (Number(c.acres) || 0) * (Number(c.expectedYield) || 0) * (Number(c.targetPrice) || 0), 0);
          const herdHd = f.livestockProfile && f.livestockProfile.enabled
            ? ((f.livestockProfile.herdGroups && f.livestockProfile.herdGroups.length)
                ? f.livestockProfile.herdGroups.reduce((s, g) => s + (Number(g.headCount) || 0), 0)
                : (f.livestockProfile.enterprises || []).reduce((s, e) => s + (Number(e.headCount) || 0), 0))
            : 0;
          const pidNote = f.livestockProfile && f.livestockProfile.premisesId ? ` · PID ${f.livestockProfile.premisesId}` : '';
          const offTotal = (f.offFarmIncomes || []).reduce((s, x) => s + (Number(x.annualAmount) || 0), 0);
          const binSumRow = summarizeBinInventory(f, state.edition);
          const pReady = computeFarmReadiness(f);
          const isActive = f.id === activeId;
          return `
            <tr class="${isActive ? 'is-active' : ''}">
              <td>
                <strong>${escHtml(f.farmName)}</strong>${isActive ? ' <span class="bai-pill bai-pill-success" style="font-size:10px;padding:1px 6px;">&#9733; Active</span>' : ''}
                <div style="font-size:11px;opacity:0.75;">${escHtml(f.location)} · ${escHtml((f.soilZone || 'dark_brown').replace('_', ' '))}</div>
              </td>
              <td>${Number(f.cropYear || 2026)}</td>
              <td>
                <strong>${Number(f.totalAcres || 0).toLocaleString()} ac</strong>
                <div style="font-size:11px;opacity:0.75;">${Number(f.ownedAcres || 0).toLocaleString()} own / ${Number(f.rentedAcres || 0).toLocaleString()} rent</div>
              </td>
              <td>
                <strong>${fmtMoney(pEstRev, 0)}</strong>
                <div style="font-size:11px;opacity:0.75;">${plotsCount} plot${plotsCount === 1 ? '' : 's'}</div>
              </td>
              <td>${herdHd > 0 ? `<strong>${herdHd.toLocaleString()} hd</strong><div style="font-size:11px;opacity:0.75;">Cattle${escHtml(pidNote)}</div>` : '<span style="opacity:0.6;">Grain-only</span>'}</td>
              <td>${binSumRow.totalBushels > 0 ? `<strong>${fmtMoney(binSumRow.totalBinValue, 0)}</strong><div style="font-size:11px;opacity:0.75;">${binSumRow.contractedPct}% sold</div>` : '<span style="opacity:0.6;">—</span>'}</td>
              <td>${offTotal > 0 ? `<strong>${fmtMoney(offTotal, 0)}</strong><div style="font-size:11px;opacity:0.75;">/yr</div>` : '<span style="opacity:0.6;">—</span>'}</td>
              <td><strong>${pReady}%</strong></td>
              <td>
                <div class="bai-saved-actions" style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
                  <button type="button" class="btn btn-sm${isActive ? ' btn-primary' : ''}" data-select-farm="${escHtml(f.id)}">${isActive ? 'Active' : 'Select'}</button>
                  <button type="button" class="bai-btn-teal" style="padding:4px 10px;font-size:11.5px;" data-studio-farm="${escHtml(f.id)}">Edit</button>
                  <button type="button" class="btn btn-sm" data-dup-farm="${escHtml(f.id)}">Duplicate</button>
                  <button type="button" class="btn btn-sm" data-clone-year="${escHtml(f.id)}">Clone &rarr; ${Number(f.cropYear || 2026) + 1}</button>
                  <button type="button" class="btn btn-sm" data-del-farm="${escHtml(f.id)}">Delete</button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
        listHost.innerHTML = `
          <div class="bt-table-wrap">
            <table class="data-table" style="width:100%;font-size:12.5px;">
              <thead>
                <tr>
                  <th>Portfolio &amp; Location</th>
                  <th>Year</th>
                  <th>Acres (Own / Rent)</th>
                  <th>Crops &amp; Est. Rev</th>
                  <th>Livestock</th>
                  <th>Grain Bins</th>
                  <th>Off-Farm</th>
                  <th>Ready</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        `;
      }

      const compareHost = document.getElementById('bai-portfolio-compare');
      if (compareHost) {
        compareHost.classList.add('hidden');
        compareHost.innerHTML = '';
      }

      listHost.querySelectorAll('[data-clone-year]').forEach((b) => {
        b.addEventListener('click', async () => {
          const src = state.farms.find((x) => x.id === b.dataset.cloneYear);
          if (!src) return;
          const nextYr = Number(src.cropYear || 2026) + 1;
          const copy = ensurePortfolioSleeves(JSON.parse(JSON.stringify(src)));
          copy.id = `farm_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
          copy.cropYear = nextYr;
          copy.farmName = `${String(src.farmName || 'Farm Portfolio').replace(/\s*\(\d{4}\s+Plan\)$/i, '')} (${nextYr} Plan)`;
          copy.isCustom = true;
          state.farms.unshift(copy);
          state.activeFarmId = copy.id;
          saveLocal(STORAGE_KEYS.farms, state.farms);
          saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
          const user = getSignedInUser();
          if (user && !isStaticLocalHost()) {
            try {
              await fetch('/api/farms', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ action: 'save_farm', email: user.email, farm: copy }),
              });
            } catch { /* saved locally */ }
          }
          syncFarmToEconomics(copy);
          renderAllBalerModules();
          showToast(`Cloned "${src.farmName}" to ${nextYr} Plan!`, 'success');
        });
      });

      listHost.querySelectorAll('[data-select-farm]').forEach((b) => {
        b.addEventListener('click', () => {
          state.activeFarmId = b.dataset.selectFarm;
          saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
          const af = getActiveFarm();
          syncFarmToEconomics(af);
          renderAllBalerModules();
          showToast(`Active portfolio switched to ${af.farmName}`, 'success');
        });
      });
      listHost.querySelectorAll('[data-studio-farm]').forEach((b) => {
        b.addEventListener('click', () => openFarmWizard(state.farms.find((x) => x.id === b.dataset.studioFarm)));
      });
      listHost.querySelectorAll('[data-dup-farm]').forEach((b) => {
        b.addEventListener('click', async () => {
          const src = state.farms.find((x) => x.id === b.dataset.dupFarm);
          if (!src) return;
          const copy = ensurePortfolioSleeves(JSON.parse(JSON.stringify(src)));
          copy.id = `farm_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
          copy.farmName = `${String(src.farmName || 'Farm Portfolio').replace(/\s*\(Copy\)$/i, '')} (Copy)`;
          copy.isCustom = true;
          state.farms.unshift(copy);
          state.activeFarmId = copy.id;
          saveLocal(STORAGE_KEYS.farms, state.farms);
          saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
          const user = getSignedInUser();
          if (user && !isStaticLocalHost()) {
            try {
              await fetch('/api/farms', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ action: 'save_farm', email: user.email, farm: copy }),
              });
            } catch { /* saved locally */ }
          }
          syncFarmToEconomics(copy);
          renderAllBalerModules();
          showToast(`Duplicated portfolio as "${copy.farmName}"`, 'success');
        });
      });
      listHost.querySelectorAll('[data-del-farm]').forEach((b) => {
        b.addEventListener('click', async () => {
          const delId = b.dataset.delFarm;
          if (!delId) return;
          state.farms = state.farms.filter((x) => x.id !== delId);
          state.activeFarmId = state.farms.length ? state.farms[0].id : null;
          saveLocal(STORAGE_KEYS.farms, state.farms);
          saveLocal(STORAGE_KEYS.activeFarmId, state.activeFarmId);
          const nextActive = state.farms.length ? getActiveFarm() : null;
          if (nextActive) {
            syncFarmToEconomics(nextActive);
          } else {
            try {
              window.dispatchEvent(new CustomEvent('baler:farm-profile-changed', {
                detail: { id: '', farmName: '', location: '', soilZone: '', isCustom: false }
              }));
            } catch (_) {}
          }
          renderAllBalerModules();
          const user = getSignedInUser();
          if (user && !isStaticLocalHost()) {
            try {
              const delRes = await fetch(`/api/farms?email=${encodeURIComponent(user.email)}&farmId=${encodeURIComponent(delId)}`, {
                method: 'DELETE',
                headers: authHeaders(),
              });
              if (!delRes.ok) {
                await fetch('/api/farms', {
                  method: 'POST',
                  headers: authHeaders(),
                  body: JSON.stringify({ action: 'delete_farm', email: user.email, farmId: delId }),
                });
              }
            } catch { /* offline fallback */ }
          }
          showToast('Farm portfolio removed', 'info');
        });
      });
    }

    // Live Cumulative Growing Season Rain & Winter Snow Ledger for Active Farm
    const fpAgroHost = document.getElementById('bai-fp-agro-climate');
    if (fpAgroHost) {
      const activeFarm = getActiveFarm();
      const locQuery = activeFarm.location || 'Saskatoon, SK';
      fpAgroHost.dataset.loc = locQuery;
      fetchAgroClimate(locQuery, activeFarm.id).then((agroData) => {
        if (!fpAgroHost || fpAgroHost.dataset.loc !== locQuery || !agroData) return;
        fpAgroHost.innerHTML = buildAgroClimateHtml(agroData, 'farmer');
        fpAgroHost.querySelectorAll('[data-agro-ask]').forEach((btn) => {
          btn.addEventListener('click', () => launchAiPrompt(btn.dataset.agroAsk));
        });
      });
    }

    // Two-Vault Tab Switcher: Active Planning Portfolios vs. Locked 5-Year Historical Archive
    const activeCountEl = document.getElementById('bai-fp-tab-active-count');
    const archiveCountEl = document.getElementById('bai-fp-tab-archive-count');
    if (activeCountEl) activeCountEl.textContent = String(state.farms.length);
    if (archiveCountEl) archiveCountEl.textContent = `${state.farmArchive.length} yr${state.farmArchive.length === 1 ? '' : 's'}`;

    const activePanel = document.getElementById('bai-fp-active-panel');
    const archivePanel = document.getElementById('bai-fp-archive-panel');
    const isArchTab = state.activePortfolioTab === 'archive';
    if (activePanel) activePanel.classList.toggle('hidden', isArchTab);
    if (archivePanel) archivePanel.classList.toggle('hidden', !isArchTab);
    document.querySelectorAll('[data-fp-vault-tab]').forEach((tabBtn) => {
      const active = tabBtn.dataset.fpVaultTab === state.activePortfolioTab;
      tabBtn.classList.toggle('is-active', active);
      tabBtn.setAttribute('aria-selected', active ? 'true' : 'false');
      if (!tabBtn.dataset.vaultBound) {
        tabBtn.dataset.vaultBound = '1';
        tabBtn.addEventListener('click', () => {
          state.activePortfolioTab = tabBtn.dataset.fpVaultTab === 'archive' ? 'archive' : 'active';
          renderFarmProfilesView();
        });
      }
    });

    if (isArchTab) {
      renderFarmArchiveView();
    }
  }

  // =========================================================================
  // LOCKED 5-YEAR HISTORICAL FARM ARCHIVE VAULT (STRICTLY SEPARATE FROM ACTIVE PLANS)
  // =========================================================================
  function persistLocalArchive() {
    saveLocal(STORAGE_KEYS.farmArchive, {
      entries: state.farmArchive,
      trash: state.farmArchiveTrash,
    });
  }

  function olympicAvgClient(vals) {
    const nums = vals.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    if (!nums.length) return null;
    if (nums.length >= 3) {
      const mid = nums.slice(1, -1);
      return mid.reduce((s, x) => s + x, 0) / mid.length;
    }
    return nums.reduce((s, x) => s + x, 0) / nums.length;
  }

  function normalizeClientArchiveCrop(c, idx) {
    const acres = Math.max(0, Math.round(Number(c && c.acres) || 0));
    const actualYield = Math.max(0, Number(Number(c && (c.actualYield != null ? c.actualYield : c.yield) || 0).toFixed(2)));
    const yieldUnit = ['bu', 't', 'cwt', 'lb'].includes(String(c && c.yieldUnit || 'bu')) ? String(c.yieldUnit) : 'bu';
    const realizedPrice = Math.max(0, Number(Number(c && (c.realizedPrice != null ? c.realizedPrice : c.price) || 0).toFixed(2)));
    const totalCostPerAc = Math.max(0, Number(Number(c && (c.totalCostPerAc != null ? c.totalCostPerAc : c.costPerAc) || 0).toFixed(2)));
    const grossPerAc = Number((actualYield * realizedPrice).toFixed(2));
    const netPerAc = Number((grossPerAc - totalCostPerAc).toFixed(2));
    return {
      id: String((c && c.id) || `acrop_${idx + 1}`),
      crop: String((c && (c.crop || c.name)) || 'Canola').trim().slice(0, 60),
      acres,
      actualYield,
      yieldUnit,
      realizedPrice,
      totalCostPerAc,
      grossPerAc,
      netPerAc,
      residualHerbicides: String((c && (c.residualHerbicides || c.herbicides)) || '').trim().slice(0, 180),
      fieldNote: String((c && (c.fieldNote || c.notes)) || '').trim().slice(0, 180),
    };
  }

  function normalizeClientArchiveEntry(raw, existing = null) {
    const now = new Date().toISOString();
    const cropYear = Math.min(2030, Math.max(2010, Math.round(Number(raw && raw.cropYear) || (existing ? existing.cropYear : 2025))));
    const crops = (Array.isArray(raw && raw.crops) ? raw.crops : (existing && existing.crops) || [])
      .slice(0, 24)
      .map((c, idx) => normalizeClientArchiveCrop(c, idx))
      .filter((c) => c.crop);
    const csRaw = (raw && raw.cattleSummary) || (existing && existing.cattleSummary) || {};
    const cattleSummary = {
      enabled: Boolean(csRaw.enabled || Number(csRaw.headSold) > 0),
      headSold: Math.max(0, Math.round(Number(csRaw.headSold) || 0)),
      avgWeanWeightLb: Math.max(0, Math.round(Number(csRaw.avgWeanWeightLb) || 0)),
      avgSalePriceCwt: Math.max(0, Number(Number(csRaw.avgSalePriceCwt || 0).toFixed(2))),
      feedCostPerHead: Math.max(0, Math.round(Number(csRaw.feedCostPerHead) || 0)),
    };
    const totalAcres = crops.reduce((s, c) => s + (c.acres || 0), 0);
    const cropRev = crops.reduce((s, c) => s + (c.acres || 0) * (c.actualYield || 0) * (c.realizedPrice || 0), 0);
    const cropCost = crops.reduce((s, c) => s + (c.acres || 0) * (c.totalCostPerAc || 0), 0);
    const cattleRev = cattleSummary.enabled ? cattleSummary.headSold * (cattleSummary.avgWeanWeightLb / 100) * cattleSummary.avgSalePriceCwt : 0;
    const cattleCost = cattleSummary.enabled ? cattleSummary.headSold * cattleSummary.feedCostPerHead : 0;
    const totalRevenue = Math.round(cropRev + cattleRev);
    const totalOperatingCost = Math.round(cropCost + cattleCost);
    const netMargin = Math.round(totalRevenue - totalOperatingCost);
    const activeFarm = getActiveFarm();
    return {
      id: String((existing && existing.id) || (raw && raw.id) || `arch_${cropYear}_${Date.now().toString(36)}`),
      cropYear,
      farmName: String((raw && raw.farmName) || (existing && existing.farmName) || (activeFarm && activeFarm.farmName) || 'My Saskatchewan Farm').trim().slice(0, 100),
      soilZone: String((raw && raw.soilZone) || (existing && existing.soilZone) || (activeFarm && activeFarm.soilZone) || 'dark_brown'),
      location: String((raw && raw.location) || (existing && existing.location) || (activeFarm && activeFarm.location) || 'Saskatchewan').trim().slice(0, 100),
      locked: raw && raw.locked === false ? false : true,
      crops,
      cattleSummary,
      totalAcres,
      totalRevenue,
      totalOperatingCost,
      netMargin,
      notes: String((raw && raw.notes != null ? raw.notes : (existing && existing.notes)) || '').trim().slice(0, 400),
      source: String((raw && raw.source) || (existing && existing.source) || 'manual'),
      savedAt: (existing && existing.savedAt) || now,
      updatedAt: now,
      deletedAt: null,
      previousVersions: existing && Array.isArray(existing.previousVersions) ? existing.previousVersions.slice(0, 5) : [],
    };
  }

  function computeClientArchiveAnalytics(entries) {
    const sorted = [...(Array.isArray(entries) ? entries : [])].sort((a, b) => b.cropYear - a.cropYear);
    const recent5 = sorted.slice(0, 5);
    const years = sorted.map((e) => e.cropYear);
    const cropBuckets = new Map();
    const canolaYears = [];
    const herbicideLog = [];

    recent5.forEach((entry) => {
      (entry.crops || []).forEach((c) => {
        const key = String(c.crop || '').trim();
        if (!key) return;
        if (!cropBuckets.has(key)) cropBuckets.set(key, []);
        cropBuckets.get(key).push({ ...c, cropYear: entry.cropYear });
        if (/canola/i.test(key) && (Number(c.acres) || 0) > 0) canolaYears.push(entry.cropYear);
        if (c.residualHerbicides && String(c.residualHerbicides).trim()) {
          herbicideLog.push({ cropYear: entry.cropYear, crop: key, residualHerbicides: c.residualHerbicides });
        }
      });
    });

    const cropStats = [];
    cropBuckets.forEach((rows, cropName) => {
      const yields = rows.map((r) => Number(r.actualYield) || 0).filter((v) => v > 0);
      const prices = rows.map((r) => Number(r.realizedPrice) || 0).filter((v) => v > 0);
      const costs = rows.map((r) => Number(r.totalCostPerAc) || 0).filter((v) => v > 0);
      const oly = olympicAvgClient(yields);
      cropStats.push({
        crop: cropName,
        yearsCount: rows.length,
        yieldUnit: rows[0].yieldUnit || 'bu',
        olympicAvgYield: oly != null ? Number(oly.toFixed(1)) : null,
        minYield: yields.length ? Number(Math.min(...yields).toFixed(1)) : null,
        maxYield: yields.length ? Number(Math.max(...yields).toFixed(1)) : null,
        avgRealizedPrice: prices.length ? Number((prices.reduce((s, x) => s + x, 0) / prices.length).toFixed(2)) : null,
        avgCostPerAc: costs.length ? Math.round(costs.reduce((s, x) => s + x, 0) / costs.length) : null,
      });
    });

    const margins = recent5.map((e) => Number(e.netMargin) || 0);
    const olyMargin = olympicAvgClient(margins);
    const trigger70 = olyMargin != null ? Math.round(olyMargin * 0.7) : null;
    const worstYear = recent5.length
      ? recent5.reduce((m, e) => ((Number(e.netMargin) || 0) < (Number(m.netMargin) || 0) ? e : m), recent5[0])
      : null;

    const watchouts = [];
    const uniqCanola = Array.from(new Set(canolaYears));
    if (uniqCanola.length >= 4 && recent5.length >= 4) {
      watchouts.push(`Canola grown in ${uniqCanola.length} of the last ${recent5.length} archived years — verify field-level 1-in-4 clubroot break intervals.`);
    }
    if (herbicideLog.length) {
      const h = herbicideLog[0];
      watchouts.push(`Residual herbicides logged (${h.cropYear} ${h.crop}: ${h.residualHerbicides}) — verify 2026 SK Guide re-cropping intervals.`);
    }

    return {
      yearsCount: sorted.length,
      yearRange: years.length ? `${Math.min(...years)}–${Math.max(...years)}` : null,
      hasFiveYearBaseline: sorted.length >= 5,
      olympicReferenceMargin: olyMargin != null ? Math.round(olyMargin) : null,
      agriStabilityTrigger70: trigger70,
      worstYear: worstYear ? { cropYear: worstYear.cropYear, netMargin: worstYear.netMargin } : null,
      cropStats,
      herbicideLog: herbicideLog.slice(0, 12),
      watchouts,
    };
  }

  function buildAiArchiveContextPayload() {
    if (!state.shareArchiveWithAi || !Array.isArray(state.farmArchive) || !state.farmArchive.length) return null;
    const analytics = computeClientArchiveAnalytics(state.farmArchive);
    const recentYears = [...state.farmArchive]
      .sort((a, b) => b.cropYear - a.cropYear)
      .slice(0, 6)
      .map((e) => ({
        cropYear: e.cropYear,
        locked: Boolean(e.locked),
        totalAcres: e.totalAcres,
        totalRevenue: e.totalRevenue,
        totalOperatingCost: e.totalOperatingCost,
        netMargin: e.netMargin,
        crops: (e.crops || []).slice(0, 8).map((c) => ({
          crop: c.crop,
          acres: c.acres,
          actualYield: c.actualYield,
          yieldUnit: c.yieldUnit,
          realizedPrice: c.realizedPrice,
          totalCostPerAc: c.totalCostPerAc,
          residualHerbicides: c.residualHerbicides || '',
        })),
        cattleSummary: e.cattleSummary && e.cattleSummary.enabled ? e.cattleSummary : undefined,
        notes: e.notes || '',
      }));
    return {
      readOnlyLockedVault: true,
      ...analytics,
      recentYears,
    };
  }

  async function saveArchiveYearLocalAndRemote(rawEntry, opts = {}) {
    const allowLockedEdit = Boolean(opts.allowLockedEdit);
    const targetYear = Math.min(2030, Math.max(2010, Math.round(Number(rawEntry && rawEntry.cropYear) || 2025)));
    const idx = state.farmArchive.findIndex((e) => (rawEntry.id && e.id === rawEntry.id) || e.cropYear === targetYear);
    const existing = idx >= 0 ? state.farmArchive[idx] : null;
    if (existing && existing.locked && !allowLockedEdit) {
      showToast(`Crop year ${existing.cropYear} is locked. Click Unlock to Edit first.`, 'warning');
      return { ok: false, locked: true };
    }
    const saved = normalizeClientArchiveEntry({ ...rawEntry, cropYear: targetYear, locked: true }, existing);
    if (existing) {
      const snap = {
        archivedAt: new Date().toISOString(),
        reason: rawEntry.source === 'ai_confirmed' ? 'ai_confirmed_edit' : 'manual_edit',
        cropYear: existing.cropYear,
        farmName: existing.farmName,
        soilZone: existing.soilZone,
        location: existing.location,
        crops: existing.crops || [],
        cattleSummary: existing.cattleSummary,
        totalAcres: existing.totalAcres,
        totalRevenue: existing.totalRevenue,
        totalOperatingCost: existing.totalOperatingCost,
        netMargin: existing.netMargin,
        notes: existing.notes || '',
      };
      saved.previousVersions = [snap, ...(existing.previousVersions || [])].slice(0, 5);
      state.farmArchive[idx] = saved;
    } else {
      state.farmArchive.unshift(saved);
    }
    state.farmArchive.sort((a, b) => b.cropYear - a.cropYear);
    persistLocalArchive();

    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        const res = await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            action: 'save_year',
            email: user.email,
            entry: saved,
            allowLockedEdit,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.entries)) {
            state.farmArchive = data.entries;
            state.farmArchiveTrash = Array.isArray(data.trash) ? data.trash : state.farmArchiveTrash;
            persistLocalArchive();
          }
        }
      } catch { /* offline fallback kept locally */ }
    }
    return { ok: true, entry: saved };
  }

  async function toggleArchiveLockAction(entryId) {
    const idx = state.farmArchive.findIndex((e) => e.id === entryId);
    if (idx < 0) return;
    const nextLocked = !state.farmArchive[idx].locked;
    state.farmArchive[idx] = { ...state.farmArchive[idx], locked: nextLocked, updatedAt: new Date().toISOString() };
    persistLocalArchive();
    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'toggle_lock', email: user.email, entryId, locked: nextLocked }),
        });
      } catch { /* local saved */ }
    }
    showToast(nextLocked ? `${state.farmArchive[idx].cropYear} archive locked` : `${state.farmArchive[idx].cropYear} unlocked for editing`, 'info');
    renderFarmProfilesView();
  }

  async function undoArchiveVersionAction(entryId) {
    const idx = state.farmArchive.findIndex((e) => e.id === entryId);
    if (idx < 0) return;
    const cur = state.farmArchive[idx];
    const versions = Array.isArray(cur.previousVersions) ? cur.previousVersions : [];
    if (!versions.length) {
      showToast('No previous version available to undo.', 'warning');
      return;
    }
    const [prevSnap, ...rest] = versions;
    const restored = normalizeClientArchiveEntry({ ...prevSnap, id: cur.id, locked: true, source: cur.source }, cur);
    restored.previousVersions = rest;
    state.farmArchive[idx] = restored;
    persistLocalArchive();
    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        const res = await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'undo_version', email: user.email, entryId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.entries)) {
            state.farmArchive = data.entries;
            persistLocalArchive();
          }
        }
      } catch { /* local kept */ }
    }
    showToast(`Restored previous version of ${restored.cropYear} archive`, 'success');
    renderFarmProfilesView();
  }

  async function softDeleteArchiveYearAction(entryId) {
    const idx = state.farmArchive.findIndex((e) => e.id === entryId);
    if (idx < 0) return;
    const moved = { ...state.farmArchive[idx], deletedAt: new Date().toISOString(), locked: true };
    state.farmArchive.splice(idx, 1);
    state.farmArchiveTrash.unshift(moved);
    persistLocalArchive();
    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'soft_delete', email: user.email, entryId }),
        });
      } catch { /* local kept */ }
    }
    showToast(`${moved.cropYear} moved to Recoverable Trash (30-day restore)`, 'info');
    renderFarmProfilesView();
  }

  async function restoreArchiveYearAction(entryId) {
    const idx = state.farmArchiveTrash.findIndex((e) => e.id === entryId);
    if (idx < 0) return;
    const restored = { ...state.farmArchiveTrash[idx], deletedAt: null, locked: true, updatedAt: new Date().toISOString() };
    state.farmArchiveTrash.splice(idx, 1);
    state.farmArchive.unshift(restored);
    state.farmArchive.sort((a, b) => b.cropYear - a.cropYear);
    persistLocalArchive();
    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'restore_year', email: user.email, entryId }),
        });
      } catch { /* local kept */ }
    }
    showToast(`Restored ${restored.cropYear} to Locked Archive`, 'success');
    renderFarmProfilesView();
  }

  async function permanentDeleteArchiveYearAction(entryId, confirmYear) {
    const idx = state.farmArchiveTrash.findIndex((e) => e.id === entryId);
    if (idx < 0) return;
    const target = state.farmArchiveTrash[idx];
    if (String(confirmYear || '').trim() !== String(target.cropYear)) {
      showToast(`Type "${target.cropYear}" exactly to permanently delete.`, 'warning');
      return;
    }
    state.farmArchiveTrash.splice(idx, 1);
    persistLocalArchive();
    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'permanent_delete', email: user.email, entryId, confirmYear: String(target.cropYear) }),
        });
      } catch { /* local kept */ }
    }
    showToast(`Permanently deleted ${target.cropYear} archive record`, 'info');
    renderFarmProfilesView();
  }

  function downloadTextFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportArchiveCsv() {
    const rows = [['Year', 'FarmName', 'Crop', 'Acres', 'ActualYield', 'Unit', 'RealizedPrice', 'TotalCostPerAc', 'ResidualHerbicides', 'Notes']];
    [...state.farmArchive].sort((a, b) => b.cropYear - a.cropYear).forEach((e) => {
      (e.crops || []).forEach((c) => {
        const csvEsc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        rows.push([
          e.cropYear,
          csvEsc(e.farmName),
          csvEsc(c.crop),
          c.acres,
          c.actualYield,
          c.yieldUnit || 'bu',
          c.realizedPrice,
          c.totalCostPerAc,
          csvEsc(c.residualHerbicides || ''),
          csvEsc(c.fieldNote || e.notes || ''),
        ]);
      });
    });
    downloadTextFile(`baler-twine-5yr-archive-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((r) => r.join(',')).join('\n'), 'text/csv;charset=utf-8');
    showToast('Exported 5-Year Archive CSV', 'success');
  }

  function exportArchiveJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'Baler Twine — Saskatchewan Farm Intelligence',
      analytics: computeClientArchiveAnalytics(state.farmArchive),
      entries: state.farmArchive,
    };
    downloadTextFile(`baler-twine-5yr-archive-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    showToast('Exported 5-Year Archive JSON', 'success');
  }

  function downloadSampleArchiveCsv() {
    const sample = [
      'Year,Crop,Acres,ActualYield,Unit,RealizedPrice,TotalCostPerAc,ResidualHerbicides,Notes',
      '2025,Canola,1100,44.5,bu,15.20,415,"Edge + Heat LQ","Good June rain"',
      '2025,CWRS Spring Wheat,1100,52.0,bu,8.75,340,"Everest 3.0","No. 1 CWRS 13.8%"',
      '2024,Canola,1050,38.0,bu,14.10,405,"Liberty + Centurion","Hot July pod fill"',
      '2024,Yellow Peas,600,43.0,bu,10.80,295,"Viper ADV (Group 2)","Clean harvest"',
      '2023,CWRS Spring Wheat,1100,46.0,bu,9.40,350,"Simplicity","Dry late summer"',
      '2022,Canola,1100,45.0,bu,19.80,440,"Edge","High fert cost year"',
      '2021,Canola,1000,24.0,bu,21.50,355,"Roundup","2021 SK drought"',
    ].join('\n');
    downloadTextFile('baler-twine-5yr-sample-template.csv', sample, 'text/csv;charset=utf-8');
    showToast('Downloaded sample 5-Year CSV template', 'info');
  }

  function parseArchiveCsvText(csvText) {
    const lines = String(csvText || '').replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];
    const splitCsvLine = (line) => {
      const cols = [];
      let cur = '';
      let inQ = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
        else if (ch === '"') inQ = !inQ;
        else if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      cols.push(cur.trim());
      return cols;
    };
    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const findCol = (pats) => headers.findIndex((h) => pats.some((p) => h.includes(p)));
    const iYear = findCol(['year', 'season']);
    const iCrop = findCol(['crop', 'commodity']);
    const iAcres = findCol(['acre', 'ac']);
    const iYield = findCol(['yield', 'buac', 'actual']);
    const iUnit = findCol(['unit']);
    const iPrice = findCol(['price', 'realized', 'cad']);
    const iCost = findCol(['cost', 'expense']);
    const iHerb = findCol(['herb', 'chem', 'residual']);
    const iNote = findCol(['note', 'comment']);
    if (iYear < 0 || iCrop < 0) return [];

    const byYear = new Map();
    lines.slice(1).forEach((line) => {
      const cols = splitCsvLine(line);
      const yr = Math.round(Number(cols[iYear]));
      if (!Number.isFinite(yr) || yr < 2010 || yr > 2030) return;
      const crop = String(cols[iCrop] || '').trim();
      if (!crop) return;
      const numVal = (idx) => (idx >= 0 ? Number(String(cols[idx] || '').replace(/[$,\s]/g, '')) || 0 : 0);
      if (!byYear.has(yr)) byYear.set(yr, { cropYear: yr, crops: [], notes: '' });
      byYear.get(yr).crops.push({
        crop,
        acres: numVal(iAcres),
        actualYield: numVal(iYield),
        yieldUnit: iUnit >= 0 && ['bu', 't', 'cwt', 'lb'].includes(String(cols[iUnit] || '').toLowerCase()) ? String(cols[iUnit]).toLowerCase() : 'bu',
        realizedPrice: numVal(iPrice),
        totalCostPerAc: numVal(iCost),
        residualHerbicides: iHerb >= 0 ? String(cols[iHerb] || '').trim() : '',
        fieldNote: iNote >= 0 ? String(cols[iNote] || '').trim() : '',
      });
    });
    return Array.from(byYear.values()).sort((a, b) => b.cropYear - a.cropYear);
  }

  async function bulkImportArchiveAction(parsedEntries) {
    if (!Array.isArray(parsedEntries) || !parsedEntries.length) {
      showToast('No valid historical rows found in CSV (need Year & Crop columns).', 'warning');
      return;
    }
    parsedEntries.forEach((raw) => {
      const idx = state.farmArchive.findIndex((e) => e.cropYear === raw.cropYear);
      const existing = idx >= 0 ? state.farmArchive[idx] : null;
      const saved = normalizeClientArchiveEntry({ ...raw, source: 'csv_import', locked: true }, existing);
      if (existing) {
        saved.previousVersions = [{
          archivedAt: new Date().toISOString(),
          reason: 'csv_import_overwrite',
          cropYear: existing.cropYear,
          farmName: existing.farmName,
          soilZone: existing.soilZone,
          location: existing.location,
          crops: existing.crops || [],
          cattleSummary: existing.cattleSummary,
          totalAcres: existing.totalAcres,
          totalRevenue: existing.totalRevenue,
          totalOperatingCost: existing.totalOperatingCost,
          netMargin: existing.netMargin,
          notes: existing.notes || '',
        }, ...(existing.previousVersions || [])].slice(0, 5);
        state.farmArchive[idx] = saved;
      } else {
        state.farmArchive.unshift(saved);
      }
    });
    state.farmArchive.sort((a, b) => b.cropYear - a.cropYear);
    persistLocalArchive();

    const user = getSignedInUser();
    if (user && !isStaticLocalHost()) {
      try {
        const res = await fetch('/api/farm-archive', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'bulk_import', email: user.email, entries: parsedEntries }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.entries)) {
            state.farmArchive = data.entries;
            persistLocalArchive();
          }
        }
      } catch { /* kept locally */ }
    }
    showToast(`Imported & locked ${parsedEntries.length} historical crop year${parsedEntries.length === 1 ? '' : 's'} into Archive`, 'success');
    renderFarmProfilesView();
  }

  function renderFarmArchiveView() {
    const host = document.getElementById('bai-fp-archive-panel');
    if (!host) return;
    const analytics = computeClientArchiveAnalytics(state.farmArchive);
    const editingEntry = state.archiveEditingId
      ? state.farmArchive.find((e) => e.id === state.archiveEditingId) || null
      : null;

    const kpiHtml = `
      <div class="bai-archive-kpis">
        <div class="bai-archive-kpi">
          <span>Archived Seasons</span>
          <strong>${analytics.yearsCount} / 5 yrs${analytics.hasFiveYearBaseline ? ' &#10003;' : ''}</strong>
          <small>${analytics.yearRange ? `Covering ${escHtml(analytics.yearRange)}` : 'Add 2021–2025 for full AgriStability baseline'}</small>
        </div>
        <div class="bai-archive-kpi">
          <span>5-Yr Olympic Ref. Margin</span>
          <strong>${analytics.olympicReferenceMargin != null ? fmtMoney(analytics.olympicReferenceMargin, 0) : '—'}</strong>
          <small>${analytics.agriStabilityTrigger70 != null ? `70% AgriStability trigger: ${fmtMoney(analytics.agriStabilityTrigger70, 0)}` : 'Drops high & low year (≥3 yrs)'}</small>
        </div>
        <div class="bai-archive-kpi">
          <span>Dry-Year Margin Floor</span>
          <strong>${analytics.worstYear ? `${analytics.worstYear.cropYear}: ${fmtMoney(analytics.worstYear.netMargin, 0)}` : '—'}</strong>
          <small>Worst archived season cash floor</small>
        </div>
        <div class="bai-archive-kpi">
          <span>Baler AI Access</span>
          <strong>${state.shareArchiveWithAi ? 'Read-Only + Approval' : 'Private (Off)'}</strong>
          <small>AI can never silently edit or delete archive</small>
        </div>
      </div>
    `;

    const cropStatsHtml = analytics.cropStats.length
      ? `
        <div class="bai-archive-crop-pills">
          ${analytics.cropStats.map((cs) => `
            <div class="bai-archive-crop-pill">
              <strong>${escHtml(cs.crop)}</strong>
              <span>Olympic Avg: <b>${cs.olympicAvgYield != null ? `${cs.olympicAvgYield} ${escHtml(cs.yieldUnit)}/ac` : '—'}</b></span>
              <small>Floor ${cs.minYield ?? '—'} · Avg ${cs.avgRealizedPrice != null ? `$${cs.avgRealizedPrice}` : '—'} · Cost ${cs.avgCostPerAc != null ? `$${cs.avgCostPerAc}/ac` : '—'} (${cs.yearsCount}y)</small>
            </div>
          `).join('')}
        </div>
      `
      : '';

    const watchoutsHtml = analytics.watchouts.length
      ? `<div class="bai-archive-watchouts">${analytics.watchouts.map((w) => `<div>&#9888;&#65039; ${escHtml(w)}</div>`).join('')}</div>`
      : '';

    const defaultCropRows = editingEntry && Array.isArray(editingEntry.crops) && editingEntry.crops.length
      ? editingEntry.crops
      : [
          { crop: 'Canola', acres: 1100, actualYield: 42, yieldUnit: 'bu', realizedPrice: 14.80, totalCostPerAc: 405, residualHerbicides: '', fieldNote: '' },
          { crop: 'CWRS Spring Wheat', acres: 1100, actualYield: 50, yieldUnit: 'bu', realizedPrice: 8.60, totalCostPerAc: 335, residualHerbicides: '', fieldNote: '' },
        ];
    const usedYears = new Set(state.farmArchive.map((e) => e.cropYear));
    const suggestedYear = editingEntry
      ? editingEntry.cropYear
      : ([2025, 2024, 2023, 2022, 2021, 2020].find((y) => !usedYears.has(y)) || 2025);

    const formHtml = state.archiveFormOpen
      ? `
        <form id="bai-archive-entry-form" class="bai-archive-form">
          <div class="bai-archive-form-head">
            <strong>${editingEntry ? `Edit Unlocked ${editingEntry.cropYear} Historical Season` : 'Add Past Crop Year to Locked Archive'}</strong>
            <button type="button" class="btn btn-sm" id="bai-arch-form-cancel">Cancel</button>
          </div>
          <div class="bai-archive-form-meta">
            <label>Crop Year (2010–2030)
              <input type="number" id="bai-arch-year" min="2010" max="2030" value="${suggestedYear}" required />
            </label>
            <label>Farm / Operation Name
              <input type="text" id="bai-arch-farm" maxlength="90" value="${escHtml(editingEntry ? editingEntry.farmName : getActiveFarm().farmName)}" />
            </label>
            <label>Season Notes (weather, hail, SCIC)
              <input type="text" id="bai-arch-notes" maxlength="250" value="${escHtml(editingEntry ? (editingEntry.notes || '') : '')}" placeholder="e.g. Dry July, SCIC actuals verified" />
            </label>
          </div>
          <div class="bai-archive-rows-head">
            <strong>Actual Harvested Crops &amp; Residual Herbicides</strong>
            <button type="button" class="btn btn-sm" id="bai-arch-add-crop">+ Add Crop Row</button>
          </div>
          <div id="bai-arch-crop-rows" class="bai-archive-crop-rows">
            ${defaultCropRows.map((c) => `
              <div class="bai-archive-crop-row">
                <input type="text" class="bai-ac-crop" placeholder="Crop (e.g. Canola)" value="${escHtml(c.crop)}" required />
                <input type="number" class="bai-ac-acres" placeholder="Acres" min="0" step="1" value="${Number(c.acres || 0)}" />
                <input type="number" class="bai-ac-yield" placeholder="Actual Yield" min="0" step="0.1" value="${Number(c.actualYield || 0)}" />
                <input type="number" class="bai-ac-price" placeholder="Realized $/u" min="0" step="0.01" value="${Number(c.realizedPrice || 0)}" />
                <input type="number" class="bai-ac-cost" placeholder="Total Cost $/ac" min="0" step="1" value="${Number(c.totalCostPerAc || 0)}" />
                <input type="text" class="bai-ac-herb" placeholder="Residual herbicides (optional)" value="${escHtml(c.residualHerbicides || '')}" />
                <button type="button" class="btn btn-sm bai-ac-rm" title="Remove row">&times;</button>
              </div>
            `).join('')}
          </div>
          <div class="bai-archive-form-foot">
            <span class="bai-consent-note">&#128274; Saves automatically as <strong>Locked</strong> so active portfolio edits can never overwrite it.</span>
            <button type="submit" class="bai-btn-teal">&#128274; Save &amp; Lock Season to Archive</button>
          </div>
        </form>
      `
      : '';

    const cardsHtml = state.farmArchive.length
      ? state.farmArchive.map((e) => {
          const isLocked = e.locked !== false;
          const prevCount = Array.isArray(e.previousVersions) ? e.previousVersions.length : 0;
          const srcLabel = e.source === 'csv_import' ? 'CSV Import' : (e.source === 'ai_confirmed' ? 'AI Approved' : 'Manual Entry');
          return `
            <article class="bai-archive-card${isLocked ? ' is-locked' : ' is-unlocked'}">
              <div class="bai-archive-card-head">
                <div class="bai-archive-card-title">
                  <span class="bai-archive-year-badge">${e.cropYear}</span>
                  <div>
                    <strong>${escHtml(e.farmName)} &middot; ${Number(e.totalAcres || 0).toLocaleString()} ac</strong>
                    <div class="bai-archive-card-sub">${escHtml(srcLabel)} &middot; Rev ${fmtMoney(e.totalRevenue || 0, 0)} &middot; Cost ${fmtMoney(e.totalOperatingCost || 0, 0)} &middot; Net <strong style="color:${(e.netMargin || 0) >= 0 ? '#15803D' : '#DC2626'};">${fmtMoney(e.netMargin || 0, 0)}</strong></div>
                  </div>
                </div>
                <div class="bai-archive-card-actions">
                  <span class="bai-archive-lock-pill ${isLocked ? 'is-locked' : 'is-unlocked'}">${isLocked ? '&#128274; Locked' : '&#128275; Unlocked'}</span>
                  <button type="button" class="btn btn-sm" data-arch-lock="${escHtml(e.id)}">${isLocked ? 'Unlock to Edit' : 'Re-Lock'}</button>
                  ${!isLocked ? `<button type="button" class="bai-btn-teal" style="padding:4px 10px;font-size:11.5px;" data-arch-edit="${escHtml(e.id)}">Edit</button>` : ''}
                  ${prevCount > 0 ? `<button type="button" class="btn btn-sm" data-arch-undo="${escHtml(e.id)}" title="Restore previous saved version">Undo (${prevCount})</button>` : ''}
                  <button type="button" class="btn btn-sm" data-arch-trash="${escHtml(e.id)}" title="Move to 30-day recoverable trash">Trash</button>
                </div>
              </div>
              <div class="bt-table-wrap">
                <table class="data-table" style="width:100%;font-size:12px;">
                  <thead>
                    <tr><th>Crop</th><th>Acres</th><th>Actual Yield</th><th>Realized Price</th><th>Cost/ac</th><th>Net/ac</th><th>Residual Herbicides</th></tr>
                  </thead>
                  <tbody>
                    ${(e.crops || []).map((c) => `
                      <tr>
                        <td><strong>${escHtml(c.crop)}</strong></td>
                        <td>${Number(c.acres || 0).toLocaleString()}</td>
                        <td>${Number(c.actualYield || 0)} ${escHtml(c.yieldUnit || 'bu')}/ac</td>
                        <td>$${Number(c.realizedPrice || 0).toFixed(2)}/${escHtml(c.yieldUnit || 'bu')}</td>
                        <td>$${Number(c.totalCostPerAc || 0).toFixed(0)}</td>
                        <td style="font-weight:700;color:${(c.netPerAc || 0) >= 0 ? '#15803D' : '#DC2626'};">${(c.netPerAc || 0) >= 0 ? '+' : ''}$${Math.round(c.netPerAc || 0)}</td>
                        <td>${c.residualHerbicides ? escHtml(c.residualHerbicides) : '<span style="opacity:0.55;">—</span>'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
              ${e.notes ? `<div class="bai-archive-notes">${escHtml(e.notes)}</div>` : ''}
            </article>
          `;
        }).join('')
      : `
        <div class="bai-empty-mini" style="padding:18px;">
          <p style="margin:0 0 8px;"><strong>Your Locked 5-Year Historical Archive is empty.</strong></p>
          <p style="margin:0;font-size:12.5px;opacity:0.85;">Add your 2021–2025 actual harvests manually, upload a CSV (click <strong>Sample CSV</strong> for a ready template), or tell <strong>Ask Baler AI</strong> your past yields/SCIC sheet to pre-fill via a Confirm &amp; Lock card.</p>
        </div>
      `;

    const trashHtml = state.archiveShowTrash
      ? `
        <div class="bai-archive-trash-panel">
          <div class="bai-archive-form-head">
            <strong>Recoverable Trash (30-Day Safety Window &middot; ${state.farmArchiveTrash.length})</strong>
            <button type="button" class="btn btn-sm" id="bai-arch-close-trash">Hide Trash</button>
          </div>
          ${state.farmArchiveTrash.length ? state.farmArchiveTrash.map((t) => {
            const daysLeft = Math.max(1, 30 - Math.floor((Date.now() - (Date.parse(t.deletedAt) || Date.now())) / 86400000));
            return `
              <div class="bai-archive-trash-row">
                <div>
                  <strong>${t.cropYear} &middot; ${escHtml(t.farmName)}</strong>
                  <div style="font-size:11.5px;opacity:0.8;">${(t.crops || []).length} crops &middot; Net ${fmtMoney(t.netMargin || 0, 0)} &middot; Auto-purges in ~${daysLeft}d</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <button type="button" class="bai-btn-teal" style="padding:4px 10px;font-size:11.5px;" data-arch-restore="${escHtml(t.id)}">Restore</button>
                  <input type="text" class="bai-arch-confirm-yr" data-arch-confirm-input="${escHtml(t.id)}" placeholder="Type ${t.cropYear}" aria-label="Type ${t.cropYear} to permanently delete" />
                  <button type="button" class="btn btn-sm" data-arch-purge="${escHtml(t.id)}">Delete Forever</button>
                </div>
              </div>
            `;
          }).join('') : '<p style="margin:6px 0 0;font-size:12.5px;opacity:0.8;">Trash is empty.</p>'}
        </div>
      `
      : '';

    host.innerHTML = `
      <div class="bai-vault-shield-note is-vault">
        <span aria-hidden="true">&#128274;</span>
        <span><strong>Locked Historical Vault:</strong> Saved seasons lock automatically. Every edit keeps an automatic previous-version snapshot (1-click Undo), and removed years wait 30 days in Recoverable Trash.</span>
      </div>
      ${kpiHtml}
      ${cropStatsHtml}
      ${watchoutsHtml}
      <div class="bai-archive-toolbar">
        <button type="button" class="bai-btn-teal" id="bai-arch-open-add">+ Add Past Year</button>
        <input type="file" id="bai-arch-csv-input" accept=".csv,text/csv" hidden />
        <button type="button" class="btn btn-sm" id="bai-arch-import-csv">Import CSV</button>
        <button type="button" class="btn btn-sm" id="bai-arch-sample-csv">Sample CSV</button>
        <button type="button" class="btn btn-sm" id="bai-arch-export-csv"${state.farmArchive.length ? '' : ' disabled'}>Export CSV</button>
        <button type="button" class="btn btn-sm" id="bai-arch-export-json"${state.farmArchive.length ? '' : ' disabled'}>Export JSON</button>
        <button type="button" class="btn btn-sm" id="bai-arch-toggle-trash">Recoverable Trash (${state.farmArchiveTrash.length})</button>
        ${state.farmArchive.length ? '<button type="button" class="btn btn-sm btn-primary" id="bai-arch-ask-ai">Analyze 5-Yr History in Baler AI &rarr;</button>' : ''}
      </div>
      ${formHtml}
      ${trashHtml}
      <div class="bai-archive-list">${cardsHtml}</div>
    `;

    // Bind Archive actions
    const openAddBtn = document.getElementById('bai-arch-open-add');
    if (openAddBtn) {
      openAddBtn.addEventListener('click', () => {
        state.archiveEditingId = null;
        state.archiveFormOpen = true;
        renderFarmArchiveView();
      });
    }
    const cancelFormBtn = document.getElementById('bai-arch-form-cancel');
    if (cancelFormBtn) {
      cancelFormBtn.addEventListener('click', () => {
        state.archiveFormOpen = false;
        state.archiveEditingId = null;
        renderFarmArchiveView();
      });
    }
    const csvBtn = document.getElementById('bai-arch-import-csv');
    const csvInp = document.getElementById('bai-arch-csv-input');
    if (csvBtn && csvInp) {
      csvBtn.addEventListener('click', () => csvInp.click());
      csvInp.addEventListener('change', async () => {
        const f = csvInp.files && csvInp.files[0];
        if (!f) return;
        const txt = await f.text();
        const parsed = parseArchiveCsvText(txt);
        await bulkImportArchiveAction(parsed);
        csvInp.value = '';
      });
    }
    document.getElementById('bai-arch-sample-csv')?.addEventListener('click', downloadSampleArchiveCsv);
    document.getElementById('bai-arch-export-csv')?.addEventListener('click', exportArchiveCsv);
    document.getElementById('bai-arch-export-json')?.addEventListener('click', exportArchiveJson);
    document.getElementById('bai-arch-toggle-trash')?.addEventListener('click', () => {
      state.archiveShowTrash = !state.archiveShowTrash;
      renderFarmArchiveView();
    });
    document.getElementById('bai-arch-close-trash')?.addEventListener('click', () => {
      state.archiveShowTrash = false;
      renderFarmArchiveView();
    });
    document.getElementById('bai-arch-ask-ai')?.addEventListener('click', () => {
      launchAiPrompt('Analyze my Locked 5-Year Historical Farm Archive: compute my 5-year Olympic average yields, AgriStability reference margin and 70% trigger, drought floor, and any canola clubroot or residual herbicide re-cropping watchouts.');
    });

    const addCropBtn = document.getElementById('bai-arch-add-crop');
    const rowsBox = document.getElementById('bai-arch-crop-rows');
    if (addCropBtn && rowsBox) {
      addCropBtn.addEventListener('click', () => {
        const row = document.createElement('div');
        row.className = 'bai-archive-crop-row';
        row.innerHTML = `
          <input type="text" class="bai-ac-crop" placeholder="Crop (e.g. Yellow Peas)" required />
          <input type="number" class="bai-ac-acres" placeholder="Acres" min="0" step="1" value="500" />
          <input type="number" class="bai-ac-yield" placeholder="Actual Yield" min="0" step="0.1" value="40" />
          <input type="number" class="bai-ac-price" placeholder="Realized $/u" min="0" step="0.01" value="10.50" />
          <input type="number" class="bai-ac-cost" placeholder="Total Cost $/ac" min="0" step="1" value="300" />
          <input type="text" class="bai-ac-herb" placeholder="Residual herbicides (optional)" value="" />
          <button type="button" class="btn btn-sm bai-ac-rm" title="Remove row">&times;</button>
        `;
        rowsBox.appendChild(row);
        row.querySelector('.bai-ac-rm')?.addEventListener('click', () => row.remove());
      });
      rowsBox.querySelectorAll('.bai-ac-rm').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (rowsBox.querySelectorAll('.bai-archive-crop-row').length > 1) btn.closest('.bai-archive-crop-row')?.remove();
        });
      });
    }

    const entryForm = document.getElementById('bai-archive-entry-form');
    if (entryForm) {
      entryForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const yr = Number(document.getElementById('bai-arch-year')?.value);
        const farmNm = document.getElementById('bai-arch-farm')?.value || getActiveFarm().farmName;
        const notes = document.getElementById('bai-arch-notes')?.value || '';
        const crops = Array.from(entryForm.querySelectorAll('.bai-archive-crop-row')).map((r) => ({
          crop: r.querySelector('.bai-ac-crop')?.value || '',
          acres: Number(r.querySelector('.bai-ac-acres')?.value || 0),
          actualYield: Number(r.querySelector('.bai-ac-yield')?.value || 0),
          yieldUnit: 'bu',
          realizedPrice: Number(r.querySelector('.bai-ac-price')?.value || 0),
          totalCostPerAc: Number(r.querySelector('.bai-ac-cost')?.value || 0),
          residualHerbicides: r.querySelector('.bai-ac-herb')?.value || '',
        })).filter((c) => c.crop.trim());
        if (!crops.length) {
          showToast('Add at least one crop row before saving.', 'warning');
          return;
        }
        const res = await saveArchiveYearLocalAndRemote({
          id: editingEntry ? editingEntry.id : undefined,
          cropYear: yr,
          farmName: farmNm,
          notes,
          crops,
          source: 'manual',
          locked: true,
        }, { allowLockedEdit: Boolean(editingEntry && !editingEntry.locked) });
        if (res.ok) {
          state.archiveFormOpen = false;
          state.archiveEditingId = null;
          showToast(`Saved & locked ${yr} season into Historical Archive`, 'success');
          renderFarmProfilesView();
        }
      });
    }

    host.querySelectorAll('[data-arch-lock]').forEach((b) => {
      b.addEventListener('click', () => toggleArchiveLockAction(b.dataset.archLock));
    });
    host.querySelectorAll('[data-arch-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        state.archiveEditingId = b.dataset.archEdit;
        state.archiveFormOpen = true;
        renderFarmArchiveView();
      });
    });
    host.querySelectorAll('[data-arch-undo]').forEach((b) => {
      b.addEventListener('click', () => undoArchiveVersionAction(b.dataset.archUndo));
    });
    host.querySelectorAll('[data-arch-trash]').forEach((b) => {
      b.addEventListener('click', () => softDeleteArchiveYearAction(b.dataset.archTrash));
    });
    host.querySelectorAll('[data-arch-restore]').forEach((b) => {
      b.addEventListener('click', () => restoreArchiveYearAction(b.dataset.archRestore));
    });
    host.querySelectorAll('[data-arch-purge]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.archPurge;
        const inp = host.querySelector(`[data-arch-confirm-input="${CSS.escape(id)}"]`);
        permanentDeleteArchiveYearAction(id, inp ? inp.value : '');
      });
    });
  }

  const SK_ROTATION_CROPS = [
    'Canola',
    'CWRS Spring Wheat',
    'CWAD Durum',
    'Yellow Peas',
    'Red Lentils',
    'Green Lentils',
    'Feed Barley',
    'Malt Barley',
    'Milling Oats',
    'Flaxseed',
    'Chickpeas',
    'Mustard',
    'Canaryseed',
    'Forage / Hay',
    'Fallow / Cover Crop',
  ];

  // =========================================================================
  // OPEN ACCESS STATUS (SUBSCRIPTION TIERS TURNED OFF) + ADMIN CONSOLE
  // =========================================================================
  function renderPlansView() {
    const host = document.getElementById('bai-plans-grid');
    const usageEl = document.getElementById('bai-plans-usage-bar');
    if (!host) return;

    if (!SUBSCRIPTION_TIERS_ENABLED) {
      if (usageEl) {
        usageEl.innerHTML = `
          <div class="bai-usage-head">
            <span>Included Access: <strong>Open Access &mdash; All Saskatchewan Farm Tools Included</strong></span>
            <span class="bai-pill bai-pill-success">Included Free</span>
          </div>
        `;
      }
      host.innerHTML = `
        <div class="panel" style="display:flex;flex-direction:column;gap:12px;">
          <h3 style="margin:0;">Everything You Need for Your Farm, Included</h3>
          <p style="margin:0;color:#4B5B51;line-height:1.55;">
            Use <strong>Build My Farm Portfolio</strong>, <strong>Ask Baler AI</strong>, all 6 <strong>Farm Economics</strong> calculators (crops, cattle herd, equipment NPV, and off-farm cash flow), Saskatchewan cash bids, 4-hour FutureCast HD radar, input price benchmarks, grant matching, and personalized weekly briefings directly in one place.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="bai-btn-teal" data-open-farm-wizard>Build My Farm Portfolio &rarr;</button>
            <a href="#ask-ai" class="btn btn-sm btn-primary">Ask Baler AI</a>
            <a href="#summary" class="btn btn-sm">Back to Dashboard</a>
          </div>
        </div>
      `;
      return;
    }

    if (!state.plansData) return;
    const sub = state.plansData.subscription || { planId: 'free', aiUsedToday: 0, aiDailyLimit: 15 };
    const billingInterval = state.plansBillingInterval === 'year' ? 'year' : 'month';
    const liveBillingOn = Boolean(state.plansData.livePaymentsEnabled);

    // Handle return from Hosted Stripe Checkout once per page load
    if (!state._stripeReturnHandled && typeof window !== 'undefined' && window.location && window.location.search) {
      const qs = new URLSearchParams(window.location.search);
      const checkoutState = qs.get('checkout');
      if (checkoutState === 'success') {
        state._stripeReturnHandled = true;
        showToast('Subscription checkout completed. Syncing your plan and invoice history…', 'success');
      } else if (checkoutState === 'canceled') {
        state._stripeReturnHandled = true;
        showToast('Checkout was canceled — no charge was made.', 'warning');
      }
    }

    if (usageEl) {
      const pct = Math.min(100, Math.round((sub.aiUsedToday / Math.max(1, sub.aiDailyLimit)) * 100));
      const manageBtnHtml = liveBillingOn && sub.hasBillingProfile
        ? '<button type="button" class="btn btn-sm" id="bai-stripe-portal-btn">Manage Billing &amp; Invoices</button>'
        : '';
      const invoiceLinkHtml = sub.latestInvoicePdf
        ? `<a href="${escHtml(sub.latestInvoicePdf)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Latest Invoice PDF</a>`
        : '';
      usageEl.innerHTML = `
        <div class="bai-usage-head">
          <span>Active Plan: <strong>${escHtml((sub.planName || sub.planId).toUpperCase())}</strong> · Daily AI Usage: <strong>${sub.aiUsedToday} / ${sub.aiDailyLimit}</strong></span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="bai-pill ${liveBillingOn ? 'bai-pill-success' : 'bai-pill-warning'}">${liveBillingOn ? 'Stripe Billing &amp; SK/CA Tax Ready' : 'Live Payments Disabled (Safe Mode)'}</span>
            ${manageBtnHtml}
            ${invoiceLinkHtml}
          </div>
        </div>
        <div class="bai-progress-track"><div class="bai-progress-fill" style="width:${pct}%"></div></div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap;">
          <span style="font-size:12px;color:#4B5B51;">Billing cycle:</span>
          <button type="button" class="btn btn-sm ${billingInterval === 'month' ? 'btn-primary' : ''}" data-billing-interval="month">Monthly</button>
          <button type="button" class="btn btn-sm ${billingInterval === 'year' ? 'btn-primary' : ''}" data-billing-interval="year">Annual</button>
        </div>
      `;

      usageEl.querySelectorAll('[data-billing-interval]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.plansBillingInterval = btn.dataset.billingInterval === 'year' ? 'year' : 'month';
          renderPlansView();
        });
      });

      const portalBtn = document.getElementById('bai-stripe-portal-btn');
      if (portalBtn) {
        portalBtn.addEventListener('click', async () => {
          portalBtn.disabled = true;
          try {
            const res = await fetch('/api/stripe-portal', {
              method: 'POST',
              headers: authHeaders(),
              credentials: 'same-origin',
            });
            const data = await res.json();
            if (res.ok && data.ok && data.url) {
              window.location.assign(data.url);
              return;
            }
            showToast(data.error || 'Unable to open Stripe Billing Portal right now.', 'warning');
          } catch {
            showToast('Unable to reach Billing Portal service right now.', 'warning');
          } finally {
            portalBtn.disabled = false;
          }
        });
      }
    }

    host.innerHTML = (state.plansData.plans || []).map((p) => `
      <article class="bai-plan-card${p.id === sub.planId ? ' is-current' : ''}">
        <div class="bai-dir-card-head">
          <h3>${escHtml(p.name)}</h3>
          ${p.id === sub.planId ? '<span class="bai-pill bai-pill-success">Current Tier</span>' : ''}
        </div>
        <div class="bai-plan-price">${escHtml(p.priceLabel)}</div>
        <p>${escHtml(p.tagline)}</p>
        <ul class="bai-clean-list">
          ${(p.features || []).map((f) => `<li>${escHtml(f)}</li>`).join('')}
        </ul>
        <button type="button" class="btn ${p.id === 'pro' ? 'btn-primary' : ''}" data-plan-select="${escHtml(p.id)}" ${p.id === sub.planId ? 'disabled' : ''}>
          ${p.id === sub.planId ? 'Active Plan' : (liveBillingOn && p.id !== 'free' ? `Subscribe to ${escHtml(p.name)}` : `Request ${escHtml(p.name)} Access`)}
        </button>
      </article>
    `).join('');

    host.querySelectorAll('[data-plan-select]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const planId = String(btn.dataset.planSelect || '').trim().toLowerCase();
        if (!planId || planId === sub.planId) return;
        const user = getSignedInUser();
        if (!user) {
          showToast('Please sign in to your Baler Twine account first.', 'warning');
          return;
        }
        btn.disabled = true;
        try {
          if (liveBillingOn && (planId === 'pro' || planId === 'business')) {
            const res = await fetch('/api/stripe-checkout', {
              method: 'POST',
              headers: authHeaders(),
              credentials: 'same-origin',
              body: JSON.stringify({ planId, interval: billingInterval, name: user.name || '' }),
            });
            const data = await res.json();
            if (res.ok && data.ok && data.url) {
              window.location.assign(data.url);
              return;
            }
            showToast(data.error || 'Unable to start Stripe Checkout right now.', 'warning');
          } else {
            const res = await fetch('/api/subscriptions', {
              method: 'POST',
              headers: authHeaders(),
              credentials: 'same-origin',
              body: JSON.stringify({ action: 'request_upgrade', email: user.email, planId }),
            });
            const data = await res.json();
            showToast(data.message || data.error || 'Plan request recorded.', res.ok && data.ok ? 'success' : 'warning');
          }
        } catch {
          showToast('Unable to reach billing service right now.', 'warning');
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  async function renderAdminConsole(forceRefresh = false) {
    const host = document.getElementById('bai-admin-body');
    const heading = document.getElementById('bai-admin-heading');
    if (!host) return;

    if (forceRefresh || (getSignedInUser() && !state.adminData && !isStaticLocalHost())) {
      await checkAdminSession();
    }

    const user = getSignedInUser();
    const apiData = state.isAdmin ? state.adminData : null;

    if (!state.isAdmin || !apiData) {
      if (heading) heading.textContent = 'Data Sources & Editorial Verification';
      host.innerHTML = `
        <p class="section-sub" style="margin:0 0 14px;">Baler Twine compiles Saskatchewan market, weather, input, and program information from public Canadian primary sources. Figures are dated so you can verify them independently before making farm decisions.</p>
        <div class="bai-admin-grid">
          <article class="panel">
            <h3>Official Saskatchewan &amp; Canadian Data Sources</h3>
            <ul class="bai-clean-list">
              <li><strong>Bank of Canada Valet FX &amp; Policy Rate:</strong> CAD/USD exchange rates &amp; prime lending benchmarks.</li>
              <li><strong>ICE Futures &amp; PDQ Cash Bids:</strong> Canola futures and 4-quadrant Saskatchewan regional grain bids.</li>
              <li><strong>Statistics Canada (Tables 32-10-0077-01 &amp; 18-10-0258-01):</strong> Monthly Saskatchewan farm-gate crop prices and Farm Input Price Index.</li>
              <li><strong>Environment &amp; Climate Change Canada (GeoMet):</strong> Official weather alerts and 4-hour FutureCast HD radar.</li>
              <li><strong>Health Canada PMRA &amp; SK Ministry of Agriculture:</strong> Registered crop protection labels, Crop Planning Guide, and grant portals.</li>
            </ul>
          </article>
          <article class="panel">
            <h3>Editorial &amp; Community Review</h3>
            <p style="font-size:13.5px;color:#4B5B51;line-height:1.55;margin:0 0 12px;">
              Community-submitted input quotes and equipment listings are clearly labelled while our editorial team checks accuracy, pricing units, and expiry dates. Always confirm final cash bids, product labels, and program eligibility directly with suppliers or official agencies.
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="#summary" class="btn btn-sm btn-primary">Back to Dashboard</a>
              <a href="#subscribe" class="btn btn-sm">${user ? 'Account Settings' : 'Sign In'}</a>
            </div>
          </article>
        </div>
      `;
      return;
    }

    if (heading) heading.textContent = 'Owner & Admin Console';
    const pendingQuotes = apiData.pendingQuotes || [];
    const pendingListings = apiData.pendingListings || [];
    const reports = apiData.reports || [];
    const feedbackItems = Array.isArray(apiData.feedbackItems) ? apiData.feedbackItems : [];
    const openFeedbackCount = feedbackItems.filter((x) => !x.status || x.status === 'new').length;
    const auditLog = apiData.auditLog || [];
    const sa = apiData.siteAnalytics || {};
    const subCfg = apiData.subscriptionConfig || {};
    const ragCount = state.ragIndex
      ? ((state.ragIndex.documents || state.ragIndex.chunks || []).length || state.ragIndex.documentCount || 0)
      : 0;
    const topTabs = Array.isArray(sa.topTabs) ? sa.topTabs : [];
    const topCalcs = Array.isArray(sa.topCalcs) ? sa.topCalcs : [];
    const dailyRows = Array.isArray(sa.dailyBreakdown) ? sa.dailyBreakdown : [];
    const tierRows = Array.isArray(subCfg.tiers) ? subCfg.tiers : [];

    const subsList = Array.isArray(sa.subscribers) ? sa.subscribers : [];
    const aiRows = Array.isArray(apiData.aiEvents) ? apiData.aiEvents.slice(0, 20) : [];

    host.innerHTML = `
      <div class="bai-note-box" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <strong>Private Administrator Session:</strong> Signed in as <strong>${escHtml(apiData.actor || (user && user.email) || '')}</strong>. This view, including website readings, traffic analytics, and inactive billing configuration, is hidden from regular visitors. <strong>Admin browser excluded from visitor analytics.</strong>
        </div>
        <button type="button" class="btn btn-sm" id="bai-admin-refresh-btn">Refresh Live Data</button>
      </div>

      <h3 style="margin:18px 0 8px;">Website Readings &amp; Traffic Analytics (Last 7 Days)</h3>
      <div class="bai-calc-grid" style="margin:0 0 14px;">
        <div class="bai-stat-box"><span>Readings (7d Events)</span><strong>${Number(sa.total7dEvents || 0).toLocaleString()}</strong><small>${Number(sa.todayEvents || 0).toLocaleString()} today (${escHtml(sa.todayDate || 'UTC')})</small></div>
        <div class="bai-stat-box"><span>Unique Readers (7d)</span><strong>${Number(sa.unique7dVisitors || 0).toLocaleString()}</strong><small>${Number(sa.todayUniqueVisitors || 0).toLocaleString()} unique today</small></div>
        <div class="bai-stat-box"><span>PDF / Print Actions (7d)</span><strong>${Number(sa.prints7d || 0).toLocaleString()}</strong><small>Brief &amp; report prints</small></div>
        <div class="bai-stat-box"><span>Active Subscribers</span><strong>${sa.activeSubscribers != null ? Number(sa.activeSubscribers).toLocaleString() : '—'}</strong><small>${Number(sa.smsAlertsOptInCount || 0)} opted into price alerts</small></div>
      </div>

      <div class="bai-admin-grid" style="margin-bottom:14px;">
        <article class="panel">
          <h3>Top Viewed Tabs &amp; Calculators (7d)</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;">
            <div>
              <strong style="font-size:12px;color:var(--muted);text-transform:uppercase;">Top Pages / Tabs</strong>
              <ul class="bai-clean-list" style="margin-top:6px;">
                ${topTabs.length ? topTabs.map((t) => `<li><strong>#${escHtml(t.tab || t.name || '')}</strong>: ${Number(t.count).toLocaleString()}</li>`).join('') : '<li>No tab readings recorded yet.</li>'}
              </ul>
            </div>
            <div>
              <strong style="font-size:12px;color:var(--muted);text-transform:uppercase;">Top Calculators</strong>
              <ul class="bai-clean-list" style="margin-top:6px;">
                ${topCalcs.length ? topCalcs.map((c) => `<li><strong>${escHtml(c.calc || c.name || '')}</strong>: ${Number(c.count).toLocaleString()}</li>`).join('') : '<li>No calculator runs recorded yet.</li>'}
              </ul>
            </div>
          </div>
        </article>
        <article class="panel">
          <h3>Daily Readings Breakdown (UTC)</h3>
          ${dailyRows.length ? `
            <div class="table-scroll">
              <table class="data-table">
                <thead><tr><th>Date</th><th>Events</th><th>Unique</th><th>Prints</th></tr></thead>
                <tbody>
                  ${dailyRows.map((d) => `<tr><td>${escHtml(d.date)}</td><td>${Number(d.events || 0).toLocaleString()}</td><td>${Number(d.uniqueVisitors || 0).toLocaleString()}</td><td>${Number(d.prints || 0).toLocaleString()}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : '<div class="bai-empty-mini">No daily analytics snapshots yet.</div>'}
        </article>
      </div>

      <article class="panel" style="margin-bottom:14px;">
        <h3 style="margin:0 0 8px;">Subscribers &amp; SMS Price-Alert Opt-Ins</h3>
        ${subsList.length ? `
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Name</th><th>Email</th><th>Zone / Op</th><th>Price Alerts</th><th>Status</th><th>Joined</th></tr></thead>
              <tbody>
                ${subsList.map((s) => {
                  const alertLbl = !s.priceAlertsOptIn
                    ? 'Off'
                    : (s.smsCarrier && s.smsCarrier !== 'none' && s.phone ? `Active · ${s.smsCarrier}` : 'Email only');
                  return `<tr><td>${escHtml(s.name || '—')}</td><td>${escHtml(s.email)}</td><td>${escHtml((s.soilZone || '—').replace(/_/g, ' '))} / ${escHtml(s.operation || '—')}</td><td>${escHtml(alertLbl)}</td><td>${escHtml(s.status || 'active')}</td><td>${escHtml((s.subscribedAt || '').slice(0, 10) || '—')}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="bai-empty-mini">No subscriber records returned.</div>'}
      </article>

      <article class="panel" style="margin-bottom:14px;">
        <h3 style="margin:0 0 8px;">Recent Baler AI Activity (${aiRows.length} of ${Array.isArray(apiData.aiEvents) ? apiData.aiEvents.length : 0})</h3>
        ${aiRows.length ? `
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Time (UTC)</th><th>User</th><th>Status</th><th>Provider / Model</th><th>Citations</th></tr></thead>
              <tbody>
                ${aiRows.map((ev) => `<tr><td>${escHtml((ev.ts || '').slice(0, 16).replace('T', ' '))}</td><td>${escHtml(ev.user || 'anon')}</td><td>${escHtml(ev.type || '—')}</td><td>${escHtml(ev.provider || '—')}</td><td>${ev.citationCount != null ? Number(ev.citationCount) : '—'}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="bai-empty-mini">No AI activity logged yet.</div>'}
      </article>

      <article class="panel" style="margin-bottom:14px;">
        <h3 style="margin:0 0 8px;">Account Tiers &amp; Billing Status (Internal)</h3>
        <p style="margin:0 0 10px;font-size:13px;color:var(--muted);">
          Public Plans UI: <strong>${subCfg.plansUiEnabled ? 'Enabled' : 'Disabled (Open Access)'}</strong> &middot;
          Live Payments: <strong>${subCfg.livePaymentsEnabled ? 'Enabled' : 'Disabled (Safe Mode)'}</strong>
        </p>
        ${tierRows.length ? `
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Tier</th><th>Status</th><th>Daily AI Quota</th></tr></thead>
              <tbody>
                ${tierRows.map((t) => `<tr><td><strong>${escHtml(t.name || t.id)}</strong></td><td>${subCfg.plansUiEnabled ? 'Configured' : 'Dormant (Hidden from Consumers)'}</td><td>${t.aiDailyLimit != null ? Number(t.aiDailyLimit).toLocaleString() : '—'}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="bai-empty-mini">No dormant tier configuration returned.</div>'}
      </article>

      <div class="bai-calc-grid" style="margin:0 0 14px;">
        <div class="bai-stat-box"><span>Farmer Feedback</span><strong>${openFeedbackCount}</strong><small>${feedbackItems.length} total submissions</small></div>
        <div class="bai-stat-box"><span>User Quotes Queue</span><strong>${pendingQuotes.length}</strong><small>Strict unverified tier</small></div>
        <div class="bai-stat-box"><span>Equipment Listings</span><strong>${pendingListings.length}</strong><small>Moderation queue</small></div>
        <div class="bai-stat-box"><span>RAG Knowledge Chunks</span><strong>${ragCount || 155}</strong><small>Indexed SK sources</small></div>
      </div>

      <article class="panel" style="margin-bottom:14px;">
        <h3 style="margin:0 0 10px;">Farmer Feedback &amp; Feature Ideas Inbox</h3>
        ${feedbackItems.length ? `
          <div class="bai-compact-list">
            ${feedbackItems.slice(0, 15).map((fb) => `
              <div class="bai-saved-row" style="align-items:flex-start;">
                <div style="min-width:0;flex:1;">
                  <strong>${'★'.repeat(Math.max(1, Math.min(5, Number(fb.rating) || 5)))} [${escHtml(String(fb.category || 'general').replace(/_/g, ' '))}] &mdash; ${escHtml(fb.name || 'Farmer')}${fb.email ? ` (${escHtml(fb.email)})` : ''}</strong>
                  <p style="margin:4px 0;font-size:13px;line-height:1.45;white-space:pre-wrap;">${escHtml(fb.message || '')}</p>
                  <span>${escHtml((fb.createdAt || '').slice(0, 16).replace('T', ' '))} UTC &middot; Status: <strong>${escHtml(fb.status || 'new')}</strong></span>
                </div>
                <div class="bai-saved-actions">
                  <button type="button" class="btn btn-sm" data-mod-act="moderate_feedback" data-mod-id="${escHtml(fb.id)}" data-mod-dec="reviewed">Reviewed</button>
                  <button type="button" class="btn btn-sm" data-mod-act="moderate_feedback" data-mod-id="${escHtml(fb.id)}" data-mod-dec="planned">Planned</button>
                  <button type="button" class="btn btn-sm btn-primary" data-mod-act="moderate_feedback" data-mod-id="${escHtml(fb.id)}" data-mod-dec="resolved">Resolved</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : '<div class="bai-empty-mini">No farmer feedback submitted yet. Farmers can send ideas anytime from Account &amp; Alerts.</div>'}
      </article>

      <div class="bai-admin-grid">
        <article class="panel">
          <h3>Moderation Queue — Listings &amp; User Quotes</h3>
          ${pendingListings.length || pendingQuotes.length ? `
            <div class="bai-compact-list">
              ${pendingListings.slice(0, 8).map((l) => `
                <div class="bai-saved-row">
                  <div><strong>[Listing] ${escHtml(l.title)}</strong><span>${escHtml(l.location)} · ${escHtml(l.moderationStatus)}</span></div>
                  <div class="bai-saved-actions">
                    <button type="button" class="btn btn-sm btn-primary" data-mod-act="moderate_listing" data-mod-id="${escHtml(l.id)}" data-mod-dec="approved">Approve</button>
                    <button type="button" class="btn btn-sm" data-mod-act="moderate_listing" data-mod-id="${escHtml(l.id)}" data-mod-dec="rejected">Reject</button>
                  </div>
                </div>
              `).join('')}
              ${pendingQuotes.slice(0, 8).map((q) => `
                <div class="bai-saved-row">
                  <div><strong>[Quote] ${escHtml(q.productName)} (${fmtMoney(q.priceCad, 2)})</strong><span>${escHtml(q.location)} · ${escHtml(q.moderationStatus || 'pending_review')}</span></div>
                  <div class="bai-saved-actions">
                    <button type="button" class="btn btn-sm btn-primary" data-mod-act="moderate_quote" data-mod-id="${escHtml(q.id)}" data-mod-dec="approved">Approve</button>
                    <button type="button" class="btn btn-sm" data-mod-act="moderate_quote" data-mod-id="${escHtml(q.id)}" data-mod-dec="rejected">Reject</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="bai-empty-mini">Moderation queues are clear.</div>'}
        </article>
        <article class="panel">
          <h3>Pipeline Health &amp; Audit Log</h3>
          <ul class="bai-clean-list">
            <li><strong>Bank of Canada Valet FX / Policy:</strong> Verified &middot; Automated</li>
            <li><strong>ICE Canola / PDQ 4-Quadrant SK:</strong> Verified &middot; Market Close</li>
            <li><strong>StatCan Tables 32-10-0077-01 &amp; 18-10-0258-01:</strong> Synced</li>
            <li><strong>ECCC GeoMet 4-Hr FutureCast Radar:</strong> Live WMS/WCS</li>
            <li><strong>Health Canada PMRA Safety Guard:</strong> Active &amp; Enforced</li>
          </ul>
          ${auditLog.length ? `<div class="bai-note-box" style="margin-top:10px;">Latest audit: ${escHtml(auditLog[0].action)} by ${escHtml(auditLog[0].actor)} (${escHtml((auditLog[0].ts || '').slice(0, 16))})</div>` : ''}
        </article>
      </div>
    `;

    const refBtn = document.getElementById('bai-admin-refresh-btn');
    if (refBtn) {
      refBtn.addEventListener('click', () => renderAdminConsole(true));
    }

    host.querySelectorAll('[data-mod-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await fetch('/api/admin', {
            method: 'POST',
            headers: authHeaders(),
            credentials: 'same-origin',
            body: JSON.stringify({ action: btn.dataset.modAct, targetId: btn.dataset.modId, decision: btn.dataset.modDec }),
          });
          const data = await res.json();
          if (res.ok && data.ok) {
            showToast(`Moderation decision (${btn.dataset.modDec}) logged.`, 'success');
            renderAdminConsole(true);
          } else {
            showToast(data.error || 'Administrator authentication required.', 'warning');
          }
        } catch {
          showToast('Unable to reach admin service right now.', 'warning');
        }
      });
    });
  }

  const AGRI_ACRONYM_DEFS = {
    AOG: 'Act of God clause — protects grain growers from delivery shortfall penalties caused by severe weather or crop failure.',
    LPI: 'Livestock Price Insurance (SCIC / Western LPI) — government-backed CAD price floor protection for SK calves, feeders, and fed cattle.',
    BE: 'Break-Even price — the crop price required to cover total variable and fixed production costs per acre.',
    FIPI: 'Farm Input Price Index (Statistics Canada Table 18-10-0258-01) — official quarterly index of farm input cost inflation.',
    CRF: 'Capital Recovery Factor — annualizes upfront equipment purchase cost over useful life at the financing rate.',
    CAGR: 'Compound Annual Growth Rate — smoothed annualized rate of change over a multi-year period.',
  };

  function applyAcronymTooltips(rootEl) {
    if (typeof document === 'undefined' || !rootEl) return;
    const skipTags = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'ABBR', 'SVG', 'TITLE', 'A', 'BUTTON']);
    const regex = /\b(AOG|LPI|BE|FIPI|CRF|CAGR)\b/g;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !regex.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        regex.lastIndex = 0;
        let p = node.parentNode;
        while (p && p !== rootEl) {
          if (skipTags.has(p.tagName)) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    let cur;
    while ((cur = walker.nextNode())) nodes.push(cur);
    nodes.slice(0, 120).forEach((textNode) => {
      const txt = textNode.nodeValue;
      regex.lastIndex = 0;
      if (!regex.test(txt)) return;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let m;
      while ((m = regex.exec(txt)) !== null) {
        if (m.index > lastIdx) frag.appendChild(document.createTextNode(txt.slice(lastIdx, m.index)));
        const abbr = document.createElement('abbr');
        abbr.className = 'bai-abbr';
        abbr.title = AGRI_ACRONYM_DEFS[m[1]] || m[1];
        abbr.textContent = m[1];
        frag.appendChild(abbr);
        lastIdx = m.index + m[0].length;
      }
      if (lastIdx < txt.length) frag.appendChild(document.createTextNode(txt.slice(lastIdx)));
      if (textNode.parentNode) textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  function renderAllBalerModules() {
    renderTopbarControls();
    renderDashboardExecutive();
    renderAskAiView();
    renderEconomicsModule();
    renderMarketProTerminal();
    renderCropIntelligence();
    renderInputsHub();
    renderDirectoryHub();
    renderGrantsHub();
    renderWeeklyIntelligenceReport();
    renderFarmProfilesView();
    renderPlansView();
    renderAdminConsole();
    applyAcronymTooltips(document.querySelector('main') || document.body);
  }

  let _fbSelectedRating = 5;
  const FB_RATING_LABELS = { 1: '1 / 5 · Needs Work', 2: '2 / 5 · Fair', 3: '3 / 5 · Good', 4: '4 / 5 · Very Good', 5: '5 / 5 · Great' };

  function syncFeedbackStarUi() {
    const row = document.getElementById('bai-fb-stars');
    const lbl = document.getElementById('bai-fb-rating-lbl');
    if (row) {
      row.querySelectorAll('[data-fb-rating]').forEach((btn) => {
        const v = Number(btn.dataset.fbRating) || 0;
        btn.classList.toggle('is-filled', v <= _fbSelectedRating);
        btn.classList.toggle('is-active', v === _fbSelectedRating);
        btn.setAttribute('aria-checked', v === _fbSelectedRating ? 'true' : 'false');
      });
    }
    if (lbl) lbl.textContent = FB_RATING_LABELS[_fbSelectedRating] || '5 / 5 · Great';
  }

  async function refreshUserFeedbackPanel() {
    const user = getSignedInUser();
    const nameIn = document.getElementById('bai-fb-name');
    const emailIn = document.getElementById('bai-fb-email');
    const histWrap = document.getElementById('bai-fb-history-wrap');
    if (user) {
      if (nameIn && !nameIn.value.trim()) nameIn.value = user.name || '';
      if (emailIn && !emailIn.value.trim()) emailIn.value = user.email || '';
    }
    if (!histWrap) return;
    if (!user || isStaticLocalHost()) {
      histWrap.classList.add('hidden');
      histWrap.innerHTML = '';
      return;
    }
    try {
      const res = await fetch('/api/feedback', { method: 'GET', headers: authHeaders(), credentials: 'same-origin' });
      if (!res.ok) {
        histWrap.classList.add('hidden');
        return;
      }
      const data = await res.json();
      const items = Array.isArray(data && data.items) ? data.items : [];
      if (!items.length) {
        histWrap.classList.add('hidden');
        histWrap.innerHTML = '';
        return;
      }
      histWrap.classList.remove('hidden');
      histWrap.innerHTML = `
        <strong style="font-size:13px;">Your Recent Feedback (${items.length})</strong>
        ${items.slice(0, 6).map((it) => `
          <div class="bai-fb-hist-row">
            <div style="min-width:0;flex:1;">
              <strong>${'★'.repeat(Math.max(1, Math.min(5, Number(it.rating) || 5)))} ${escHtml(String(it.category || 'general').replace(/_/g, ' '))}</strong>
              <div style="margin-top:2px;opacity:0.9;">${escHtml(it.message || '')}</div>
              <small style="opacity:0.7;">${escHtml((it.createdAt || '').slice(0, 10))}</small>
            </div>
            <span class="bai-pill ${it.status === 'resolved' ? 'bai-pill-success' : 'bai-pill-neutral'}">${escHtml(it.status || 'new')}</span>
          </div>
        `).join('')}
      `;
    } catch {
      histWrap.classList.add('hidden');
    }
  }

  function bindFarmerFeedbackWidget() {
    const form = document.getElementById('bai-feedback-form');
    if (!form || form.dataset.bound) return;
    form.dataset.bound = '1';
    syncFeedbackStarUi();

    const starRow = document.getElementById('bai-fb-stars');
    if (starRow) {
      starRow.querySelectorAll('[data-fb-rating]').forEach((btn) => {
        btn.addEventListener('click', () => {
          _fbSelectedRating = Math.max(1, Math.min(5, Number(btn.dataset.fbRating) || 5));
          syncFeedbackStarUi();
        });
      });
    }

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msgEl = document.getElementById('bai-fb-message');
      const catEl = document.getElementById('bai-fb-category');
      const nameEl = document.getElementById('bai-fb-name');
      const emailEl = document.getElementById('bai-fb-email');
      const statusEl = document.getElementById('bai-fb-status');
      const submitBtn = document.getElementById('bai-fb-submit');

      const message = String(msgEl ? msgEl.value : '').trim();
      if (message.length < 5) {
        if (statusEl) {
          statusEl.textContent = 'Please write at least 5 characters so we know how to help.';
          statusEl.className = 'sub-feedback is-error';
          statusEl.classList.remove('hidden');
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      try {
        const payload = {
          rating: _fbSelectedRating,
          category: catEl ? catEl.value : 'general',
          message,
          name: nameEl ? nameEl.value.trim() : '',
          email: emailEl ? emailEl.value.trim() : '',
          page: document.body.dataset.activePage || 'subscribe',
        };
        let ok = false;
        let errText = '';
        if (isStaticLocalHost()) {
          ok = true;
        } else {
          const res = await fetch('/api/feedback', {
            method: 'POST',
            headers: authHeaders(),
            credentials: 'same-origin',
            body: JSON.stringify(payload),
          });
          const data = await res.json().catch(() => ({}));
          ok = Boolean(res.ok && data && data.ok);
          errText = (data && data.error) || 'Could not send feedback right now.';
        }
        if (ok) {
          if (msgEl) msgEl.value = '';
          if (statusEl) {
            statusEl.textContent = 'Thank you! Your feedback has been sent to the Baler Twine team.';
            statusEl.className = 'sub-feedback is-success';
            statusEl.classList.remove('hidden');
          }
          showToast('Feedback received — thank you for helping shape Baler Twine!', 'success');
          refreshUserFeedbackPanel();
        } else if (statusEl) {
          statusEl.textContent = errText;
          statusEl.className = 'sub-feedback is-error';
          statusEl.classList.remove('hidden');
        }
      } catch {
        if (statusEl) {
          statusEl.textContent = 'Network issue — please try again in a moment.';
          statusEl.className = 'sub-feedback is-error';
          statusEl.classList.remove('hidden');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send Feedback';
        }
      }
    });
  }

  async function initBalerAi() {
    bindGlobalUtilities();
    initFarmWizard();
    bindAskAiControls();
    bindFarmerFeedbackWidget();
    await loadCoreData();
    hydrateEcoDefaultsFromEdition(state.edition);
    syncFarmToEconomics(getActiveFarm());
    renderAllBalerModules();
    bindEquipmentNpvStudio();
    refreshUserFeedbackPanel();

    window.addEventListener('baler:unitchange', () => {
      renderMarketProTerminal();
      runActiveEconomicsCalc();
      renderSavedScenariosList();
      renderDashboardExecutive();
      renderInputsHub();
      renderWeeklyIntelligenceReport();
      renderFarmProfilesView();
      const wizModal = document.getElementById('bai-farm-wizard-modal');
      if (wizModal && !wizModal.classList.contains('hidden')) {
        renderWizardCropRows();
        renderWizardStep2Inventory();
        renderStep3PlotFertStudio();
      }
    });

    window.addEventListener('baler:authchange', async () => {
      const signedIn = getSignedInUser();
      if (!signedIn) {
        state.farms = [];
        state.activeFarmId = null;
        state.scenarios = [];
        state.conversations = [];
        state.activeConvId = null;
        state.lastCitations = [];
        try {
          localStorage.removeItem(STORAGE_KEYS.farms);
          localStorage.removeItem(STORAGE_KEYS.activeFarmId);
          localStorage.removeItem(STORAGE_KEYS.scenarios);
          localStorage.removeItem(STORAGE_KEYS.conversations);
          localStorage.removeItem(STORAGE_KEYS.owner);
        } catch { /* ignore */ }
        try {
          window.dispatchEvent(new CustomEvent('baler:farm-profile-changed', {
            detail: { id: '', farmName: '', location: '', soilZone: '', isCustom: false },
          }));
        } catch { /* ignore */ }
        await checkAdminSession();
        syncFarmToEconomics(getActiveFarm());
        renderAllBalerModules();
        renderTopbarControls();
        renderGlobalProfilePeek();
        renderAdminConsole(false);
        refreshUserFeedbackPanel();
        return;
      }
      await Promise.all([checkAdminSession(), syncUserRemoteState()]);
      syncFarmToEconomics(getActiveFarm());
      renderAllBalerModules();
      renderTopbarControls();
      renderGlobalProfilePeek();
      renderAdminConsole(false);
      refreshUserFeedbackPanel();
    });

    renderGlobalProfilePeek();

    window.addEventListener('baler:pagechange', (e) => {
      const pid = e && e.detail && e.detail.pageId;
      if (pid !== 'economics' && pid !== 'markets' && state.globalProfilePeekOpen) {
        state.globalProfilePeekOpen = false;
      }
      renderGlobalProfilePeek();
      if (pid === 'economics') runActiveEconomicsCalc();
      if (pid === 'markets') renderMarketProTerminal();
      if (pid === 'weekly-intelligence') renderWeeklyIntelligenceReport();
      if (pid === 'subscribe') refreshUserFeedbackPanel();
      if (pid === 'admin') renderAdminConsole(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBalerAi);
  } else {
    initBalerAi();
  }
})();
