export interface KeywordData {
  keyword: string;
  volume: number;
  kd: number;
  cpc: number;
}

export interface PageSEOConfig {
  path: string;
  canonicalUrl: string;
  title: string;
  metaDescription: string;
  h1: string;
  primaryKeyword: KeywordData;
  secondaryKeywords: KeywordData[];
  searchIntent: string;
  launchPriority: number;
  status: 'active' | 'planned';
}

export const SITE_ORIGIN = 'https://cubicyardkit.com';

export const KEYWORD_MAP: Record<string, PageSEOConfig> = {
  home: {
    path: '/',
    canonicalUrl: `${SITE_ORIGIN}/`,
    title: 'Cubic Yard Calculator | Calculate Cubic Yards | CubicYardKit',
    metaDescription:
      'Calculate cubic yards from length, width, and depth. Estimate material quantities for gravel, concrete, dirt, topsoil, and landscaping projects.',
    h1: 'Cubic Yard Calculator',
    primaryKeyword: {
      keyword: 'cubic yard calculator',
      volume: 27100,
      kd: 10,
      cpc: 0.18,
    },
    secondaryKeywords: [
      { keyword: 'calculate cubic yards', volume: 2900, kd: 24, cpc: 0.18 },
      { keyword: 'how to calculate cubic yards', volume: 2900, kd: 47, cpc: 0.52 },
      { keyword: 'cubic yards calculator', volume: 2400, kd: 26, cpc: 0.19 },
      { keyword: 'cubic yards to yards calculator', volume: 1900, kd: 29, cpc: 0.18 },
      { keyword: 'cubic yards to tons calculator', volume: 880, kd: 16, cpc: 0.0 },
      { keyword: 'how to calculate a cubic yard', volume: 720, kd: 26, cpc: 0.26 },
    ],
    searchIntent: 'Broad calculation of cubic yard volume from dimensions across all project types.',
    launchPriority: 1,
    status: 'active',
  },
  gravel: {
    path: '/gravel-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/gravel-calculator/`,
    title: 'Gravel Calculator | Yards, Tons & Pea Gravel | CubicYardKit',
    metaDescription:
      'Calculate gravel in cubic yards and tons for driveways, patios, and walkways. Includes pea gravel, crushed stone, and bag estimates with waste allowance.',
    h1: 'Gravel Calculator',
    primaryKeyword: {
      keyword: 'gravel calculator',
      volume: 40500,
      kd: 22,
      cpc: 0.69,
    },
    secondaryKeywords: [
      { keyword: 'pea gravel calculator', volume: 4400, kd: 9, cpc: 0.38 },
      { keyword: 'gravel driveway calculator', volume: 1300, kd: 20, cpc: 0.44 },
      { keyword: 'gravel calculator yards', volume: 1000, kd: 13, cpc: 0.17 },
      { keyword: 'gravel calculator tons', volume: 880, kd: 25, cpc: 0.1 },
      { keyword: 'driveway gravel calculator', volume: 720, kd: 26, cpc: 0.55 },
    ],
    searchIntent: 'Material-specific volume, tonnage, and bag calculations for landscaping and driveway gravel.',
    launchPriority: 2,
    status: 'active',
  },
  dirt: {
    path: '/dirt-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/dirt-calculator/`,
    title: 'Dirt Calculator | Fill Dirt & Yards of Dirt | CubicYardKit',
    metaDescription:
      'Calculate cubic yards and tons of fill dirt and garden soil. Estimate dirt volume for leveling lawns, garden beds, and site excavation.',
    h1: 'Dirt Calculator',
    primaryKeyword: {
      keyword: 'dirt calculator',
      volume: 9900,
      kd: 11,
      cpc: 0.04,
    },
    secondaryKeywords: [
      { keyword: 'fill dirt calculator', volume: 2900, kd: 13, cpc: 0.34 },
      { keyword: 'garden bed dirt calculator', volume: 2900, kd: 25, cpc: 0.08 },
      { keyword: 'calculate dirt fill', volume: 1300, kd: 15, cpc: 0.25 },
      { keyword: 'calculate yards of dirt', volume: 880, kd: 3, cpc: 0.04 },
      { keyword: 'calculate cubic yards of dirt', volume: 720, kd: 7, cpc: 0.1 },
      { keyword: 'dirt volume calculator', volume: 720, kd: 7, cpc: 0.05 },
      { keyword: 'dirt calculator yards', volume: 590, kd: 13, cpc: 0.04 },
    ],
    searchIntent: 'Volume, settlement adjustment, and ordering calculations for general fill and landscape dirt.',
    launchPriority: 3,
    status: 'active',
  },
  topsoil: {
    path: '/topsoil-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/topsoil-calculator/`,
    title: 'Topsoil Calculator | Yards & Square Feet Coverage | CubicYardKit',
    metaDescription:
      'Calculate how much topsoil you need in cubic yards and square feet coverage. Perfect for lawns, new sod prep, garden beds, and raised planters.',
    h1: 'Topsoil Calculator',
    primaryKeyword: {
      keyword: 'topsoil calculator',
      volume: 8100,
      kd: 13,
      cpc: 0.75,
    },
    secondaryKeywords: [
      { keyword: 'topsoil calculator yards', volume: 210, kd: 4, cpc: 0.58 },
      { keyword: 'topsoil coverage calculator', volume: 170, kd: 23, cpc: 0.56 },
      { keyword: 'how to calculate how much topsoil I need', volume: 140, kd: 34, cpc: 0.58 },
      { keyword: 'topsoil calculator in cubic yards', volume: 110, kd: 13, cpc: 0.07 },
      { keyword: 'topsoil calculator square feet', volume: 90, kd: 6, cpc: 0.44 },
    ],
    searchIntent: 'Topsoil depth and coverage volume calculation for lawns, turf renovation, and planting beds.',
    launchPriority: 4,
    status: 'active',
  },
  concreteBlock: {
    path: '/concrete-block-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/concrete-block-calculator/`,
    title: 'Concrete Block Calculator | Cinder Blocks & Core Fill | CubicYardKit',
    metaDescription:
      'Calculate concrete blocks (CMU) needed for walls, mortar bags, and core grout fill volume. Includes openings and waste factor.',
    h1: 'Concrete Block Calculator',
    primaryKeyword: {
      keyword: 'concrete block calculator',
      volume: 5400,
      kd: 11,
      cpc: 1.38,
    },
    secondaryKeywords: [
      { keyword: 'concrete block estimator calculator', volume: 880, kd: 11, cpc: 1.38 },
      { keyword: 'concrete block wall calculator', volume: 590, kd: 11, cpc: 1.5 },
      { keyword: 'concrete block fill calculator', volume: 320, kd: 8, cpc: 1.2 },
      { keyword: 'concrete block wall cost calculator', volume: 320, kd: 20, cpc: 2.04 },
      { keyword: 'cinder block concrete fill calculator', volume: 260, kd: 7, cpc: 1.2 },
      { keyword: 'how to calculate concrete blocks needed', volume: 170, kd: 29, cpc: 1.22 },
    ],
    searchIntent: 'CMU block count, wall area, mortar joints, core fill grout, and masonry wall material estimation.',
    launchPriority: 5,
    status: 'active',
  },
  concrete: {
    path: '/concrete-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/concrete-calculator/`,
    title: 'Concrete Calculator | Yards & Bags for Slabs, Footings & Columns | CubicYardKit',
    metaDescription:
      'Calculate concrete in cubic yards and 80lb/60lb bags for slabs, footings, post holes, and pads. Accurate ready-mix yardage with waste allowance.',
    h1: 'Concrete Calculator',
    primaryKeyword: {
      keyword: 'concrete yard calculator',
      volume: 5400,
      kd: 36,
      cpc: 0.51,
    },
    secondaryKeywords: [
      { keyword: 'calculator concrete yards', volume: 5400, kd: 24, cpc: 0.51 },
      { keyword: 'concrete calculator yards', volume: 4400, kd: 26, cpc: 0.51 },
      { keyword: 'how to calculate concrete yards', volume: 1300, kd: 22, cpc: 0.16 },
      { keyword: 'how to calculate yards of concrete', volume: 1300, kd: 25, cpc: 0.4 },
      { keyword: 'yards of concrete calculator', volume: 880, kd: 24, cpc: 0.51 },
      { keyword: 'concrete cubic yard calculator', volume: 590, kd: 23, cpc: 0.5 },
    ],
    searchIntent: 'Ready-mix truck ordering and pre-mixed bag estimation for slabs, foundations, and round post holes.',
    launchPriority: 6,
    status: 'active',
  },
  planner: {
    path: '/planner/',
    canonicalUrl: `${SITE_ORIGIN}/planner/`,
    title: 'Project Material Planner | Multi-Material Estimator | CubicYardKit',
    metaDescription:
      'Plan multi-material construction and landscaping projects. Estimate pavers, crushed base, bedding sand, and print a complete bill of materials.',
    h1: 'Project Material Planner',
    primaryKeyword: {
      keyword: 'project material planner',
      volume: 0,
      kd: 0,
      cpc: 0,
    },
    secondaryKeywords: [
      { keyword: 'paver patio material calculator', volume: 0, kd: 0, cpc: 0 },
      { keyword: 'landscape project estimator', volume: 0, kd: 0, cpc: 0 },
    ],
    searchIntent: 'Interactive planning and bill-of-materials generation for multi-phase projects like paver patios.',
    launchPriority: 7,
    status: 'active',
  },
  concreteSlabCost: {
    path: '/concrete-slab-cost-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/concrete-slab-cost-calculator/`,
    title: 'Concrete Slab Cost Calculator | Volume, Bags & Full Project Budget | CubicYardKit',
    metaDescription:
      'Calculate concrete slab cost per square foot, cubic yards, bag counts, and full project budget including labor, delivery, and finishing for any slab size.',
    h1: 'Concrete Slab Cost Calculator',
    primaryKeyword: { keyword: 'concrete slab cost calculator', volume: 8100, kd: 12, cpc: 2.36 },
    secondaryKeywords: [
      { keyword: 'calculating concrete slab cost', volume: 880, kd: 22, cpc: 2.36 },
      { keyword: 'concrete slab calculator cost', volume: 260, kd: 23, cpc: 2.04 },
      { keyword: 'concrete slab installation cost calculator', volume: 260, kd: 33, cpc: 4.00 },
      { keyword: '12x20 concrete slab cost calculator', volume: 40, kd: 4, cpc: 2.82 },
    ],
    searchIntent: 'Full project cost estimation for concrete slabs including materials, labor, and delivery.',
    launchPriority: 9,
    status: 'active' as const,
  },
  concreteDriveway: {
    path: '/concrete-driveway-cost-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/concrete-driveway-cost-calculator/`,
    title: 'Concrete Driveway Cost Calculator | Installed Cost, Volume & Full Budget | CubicYardKit',
    metaDescription:
      'Estimate concrete driveway cost per square foot, cubic yards, and full project budget for new installs, replacements, and extensions.',
    h1: 'Concrete Driveway Cost Calculator',
    primaryKeyword: {
      keyword: 'concrete driveway cost calculator',
      volume: 1300,
      kd: 30,
      cpc: 2.69,
    },
    secondaryKeywords: [
      { keyword: 'concrete driveway cost', volume: 4400, kd: 24, cpc: 3.92 },
      { keyword: 'cost of concrete driveway', volume: 1900, kd: 18, cpc: 3.92 },
      { keyword: 'cost to pour concrete driveway', volume: 1600, kd: 26, cpc: 2.46 },
      { keyword: 'cost to replace concrete driveway', volume: 1300, kd: 27, cpc: 3.41 },
      { keyword: 'concrete driveway cost estimator', volume: 1000, kd: 23, cpc: 2.69 },
      { keyword: 'how much does a concrete driveway cost', volume: 1000, kd: 29, cpc: 2.55 },
    ],
    searchIntent:
      'Full project cost estimation for concrete driveways including new installation, replacement, and extension scopes.',
    launchPriority: 10,
    status: 'active' as const,
  },
  concretePatioCost: {
    path: '/concrete-patio-cost-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/concrete-patio-cost-calculator/`,
    title: 'Concrete Patio Cost Calculator | Finish, Volume & Installed Budget | CubicYardKit',
    metaDescription:
      'Calculate concrete patio cubic yards, ready-mix order, bags, finish costs, and replacement or resurfacing budgets across broom and stamped patios.',
    h1: 'Concrete Patio Cost Calculator',
    primaryKeyword: {
      keyword: 'concrete patio cost calculator',
      volume: 2400,
      kd: 14,
      cpc: 3.25,
    },
    secondaryKeywords: [
      { keyword: 'cost of concrete patio', volume: 1600, kd: 6, cpc: 3.24 },
      { keyword: 'stamped concrete patio cost', volume: 1600, kd: 28, cpc: 2.99 },
      { keyword: 'cost to install concrete patio', volume: 1000, kd: 31, cpc: 3.03 },
      { keyword: 'concrete patio', volume: 590, kd: 21, cpc: 3.03 },
    ],
    searchIntent:
      'Patio-specific concrete yardage, supplier order rounding, finish scope costing, replacement demolition, resurfacing overlay, and contractor bid normalization.',
    launchPriority: 16,
    status: 'active' as const,
  },
  brick: {
    path: '/brick-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/brick-calculator/`,
    title: 'Brick Calculator | Brick Quantity, Mortar & Cost Estimator | CubicYardKit',
    metaDescription:
      'Calculate bricks, mortar bags, cement, and sand for walls, facades, and pillars across US, UK, AU, and Indian sizes with opening deductions.',
    h1: 'Brick Calculator',
    primaryKeyword: {
      keyword: 'brick calculator',
      volume: 5400,
      kd: 25,
      cpc: 1.65,
    },
    secondaryKeywords: [
      { keyword: 'brick quantity calculator', volume: 1600, kd: 22, cpc: 1.45 },
      { keyword: 'brick wall calculator', volume: 1300, kd: 20, cpc: 1.3 },
      { keyword: 'how many bricks do I need', volume: 1000, kd: 18, cpc: 1.2 },
      { keyword: 'brick mortar calculator', volume: 880, kd: 15, cpc: 1.5 },
      { keyword: 'brick cost calculator', volume: 720, kd: 24, cpc: 1.8 },
    ],
    searchIntent:
      'Material quantity takeoff for brick masonry, including theoretical unit counts, mortar voids, cement/sand ratios, and project cost.',
    launchPriority: 11,
    status: 'active' as const,
  },
  sand: {
    path: '/sand-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/sand-calculator/`,
    title: 'Sand Calculator | Volume, Weight, Bags & Cost Estimator | CubicYardKit',
    metaDescription:
      'Calculate sand volume, tons, metric tonnes, and 50-lb bags for paver bedding, play sand, masonry mortar, and leveling using verified ASTM densities.',
    h1: 'Sand Calculator',
    primaryKeyword: {
      keyword: 'sand calculator',
      volume: 14800,
      kd: 22,
      cpc: 0.65,
    },
    secondaryKeywords: [
      { keyword: 'sand volume calculator', volume: 2900, kd: 18, cpc: 0.45 },
      { keyword: 'sand weight calculator', volume: 2400, kd: 19, cpc: 0.35 },
      { keyword: 'sand cost calculator', volume: 1600, kd: 20, cpc: 0.75 },
      { keyword: 'how much does a yard of sand weigh', volume: 1300, kd: 14, cpc: 0.2 },
      { keyword: 'paver sand calculator', volume: 1000, kd: 15, cpc: 0.55 },
      { keyword: 'sandbox sand calculator', volume: 880, kd: 12, cpc: 0.4 },
    ],
    searchIntent:
      'Material quantity takeoff for sand applications including paver bedding, sandboxes, pool cushions, mortar, bulk-vs-bag analysis, and tonnage.',
    launchPriority: 12,
    status: 'active' as const,
  },
  asphalt: {
    path: '/asphalt-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/asphalt-calculator/`,
    title: 'Asphalt Calculator | Tonnage, Millings & Driveway Cost Estimator | CubicYardKit',
    metaDescription:
      'Calculate asphalt tonnage, cubic yards, and truckloads for driveways and lots. Includes hot mix asphalt (HMA), recycled millings (RAP), and cost quotes.',
    h1: 'Asphalt Calculator',
    primaryKeyword: {
      keyword: 'asphalt calculator',
      volume: 22200,
      kd: 25,
      cpc: 1.14,
    },
    secondaryKeywords: [
      { keyword: 'asphalt driveway cost calculator', volume: 1900, kd: 28, cpc: 2.62 },
      { keyword: 'asphalt tonnage calculator', volume: 1000, kd: 11, cpc: 1.24 },
      { keyword: 'asphalt calculator online', volume: 720, kd: 18, cpc: 0.0 },
      { keyword: 'asphalt millings calculator', volume: 720, kd: 1, cpc: 0.02 },
      { keyword: 'asphalt driveway calculator', volume: 590, kd: 21, cpc: 2.62 },
      { keyword: 'how to calculate asphalt tonnage', volume: 390, kd: 5, cpc: 0.68 },
      { keyword: 'asphalt cost calculator', volume: 320, kd: 15, cpc: 2.41 },
    ],
    searchIntent:
      'Tonnage and volume takeoff for asphalt paving, driveway installation, recycled millings, dump truck hauling, and project budgeting.',
    launchPriority: 13,
    status: 'active' as const,
  },
  paver: {
    path: '/paver-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/paver-calculator/`,
    title: 'Paver Calculator | Paver Count, Base, Sand & Cost Estimator | CubicYardKit',
    metaDescription:
      'Calculate pavers, pallets, crushed stone base tons, ASTM C33 bedding sand, polymeric joint sand, edging, and project costs for patios and driveways.',
    h1: 'Paver Calculator',
    primaryKeyword: {
      keyword: 'paver calculator',
      volume: 8100,
      kd: 36,
      cpc: 0.60,
    },
    secondaryKeywords: [
      { keyword: 'paver base calculator', volume: 1900, kd: 15, cpc: 0.54 },
      { keyword: 'paver sand calculator', volume: 1900, kd: 13, cpc: 0.38 },
      { keyword: 'calculate paver sand', volume: 590, kd: 18, cpc: 0.55 },
      { keyword: 'cost calculator for paver patio', volume: 390, kd: 30, cpc: 1.68 },
      { keyword: 'paver patio cost calculator', volume: 320, kd: 31, cpc: 2.05 },
      { keyword: 'paver patio installation cost calculator', volume: 320, kd: 29, cpc: 2.29 },
      { keyword: 'calculate paver base', volume: 260, kd: 12, cpc: 0.35 },
      { keyword: 'paver patio calculator', volume: 260, kd: 36, cpc: 0.74 },
      { keyword: 'brick paver calculator', volume: 210, kd: 32, cpc: 0.43 },
    ],
    searchIntent:
      'Turn paved project dimensions into a comprehensive bill of materials: paver count, pallet rounding, base aggregate tons, bedding sand, polymeric joint sand, and installation costs.',
    launchPriority: 14,
    status: 'active' as const,
  },
  rebar: {
    path: '/rebar-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/rebar-calculator/`,
    title: 'Rebar Calculator | Weight, Spacing, Quantity & BBS | CubicYardKit',
    metaDescription:
      'Calculate rebar weight, bar counts, spacing, stock bars, and preliminary Bar Bending Schedules (BBS) for concrete slabs, footings, beams, and walls.',
    h1: 'Rebar Calculator',
    primaryKeyword: {
      keyword: 'rebar calculator',
      volume: 0,
      kd: 0,
      cpc: 0,
    },
    secondaryKeywords: [
      { keyword: 'rebar weight calculator', volume: 0, kd: 0, cpc: 0 },
      { keyword: 'rebar spacing calculator', volume: 0, kd: 0, cpc: 0 },
      { keyword: 'rebar quantity calculator', volume: 0, kd: 0, cpc: 0 },
      { keyword: 'bar bending schedule calculator', volume: 0, kd: 0, cpc: 0 },
    ],
    searchIntent:
      'Convert structural drawing specifications into preliminary rebar quantity take-offs: linear footage, nominal steel weights, equalized slab grid spacing, stock bars, and BBS exports.',
    launchPriority: 15,
    status: 'active' as const,
  },
  concretePad: {
    path: '/concrete-pad-calculator/',
    canonicalUrl: `${SITE_ORIGIN}/concrete-pad-calculator/`,
    title: 'Concrete Pad Calculator | Yards, Bags & Cost | CubicYardKit',
    metaDescription:
      'Calculate concrete pad cubic yards, bag counts, thickness, and optional cost for AC units, generators, sheds, hot tubs, and round utility pads.',
    h1: 'Concrete Pad Calculator',
    primaryKeyword: {
      keyword: 'concrete pad calculator',
      volume: 5400,
      kd: 34,
      cpc: 0,
    },
    secondaryKeywords: [
      { keyword: 'concrete pad cost calculator', volume: 2400, kd: 24, cpc: 2.36 },
      { keyword: 'concrete pad thickness calculator', volume: 480, kd: 22, cpc: 2.26 },
      { keyword: 'concrete pad installation cost calculator', volume: 50, kd: 15, cpc: 0 },
      { keyword: 'concrete calculator for circle pad', volume: 20, kd: 0, cpc: 0 },
      { keyword: 'concrete pad calculator in yards', volume: 20, kd: 0, cpc: 0 },
      { keyword: 'concrete pad estimate calculator', volume: 20, kd: 0, cpc: 2.62 },
    ],
    searchIntent:
      'Non-engineered equipment, shed, hot tub, and utility pad take-offs: rectangular and circular volume, waste, supplier minimums, product-specific bag counts, and optional bagged vs ready-mix costs.',
    launchPriority: 16,
    status: 'active' as const,
  },
  quoteComparison: {
    path: '/quote-comparison/',
    canonicalUrl: `${SITE_ORIGIN}/quote-comparison/`,
    title: 'Supplier Quote Comparison Tool | CubicYardKit',
    metaDescription:
      'Compare local landscaping and building supplier quotes across bulk cubic yards, tons, and bags. Accounts for delivery fees and unit conversions.',
    h1: 'Supplier Quote Comparison',
    primaryKeyword: {
      keyword: 'material quote comparison',
      volume: 0,
      kd: 0,
      cpc: 0,
    },
    secondaryKeywords: [],
    searchIntent: 'Comparing prices from multiple local suppliers normalized to equivalent cubic yard and ton metrics.',
    launchPriority: 8,
    status: 'active',
  },
};
