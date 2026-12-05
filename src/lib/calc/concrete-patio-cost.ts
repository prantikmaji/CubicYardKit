import {
  toFeet,
  CUBIC_FEET_PER_CUBIC_YARD,
  CUBIC_METERS_PER_CUBIC_YARD,
  LBS_PER_US_TON,
} from './units';
import type { LengthUnit } from './units';

export type PatioUnit = LengthUnit;
export type PatioAreaUnit = 'sq_ft' | 'sq_yd' | 'sq_m';
export type PatioScope = 'new' | 'replacement' | 'extension' | 'resurfacing';
export type PatioShape = 'rectangle' | 'circle' | 'known_area';
export type PatioFinishId =
  | 'broom'
  | 'smooth'
  | 'exposed_aggregate'
  | 'integral_color'
  | 'stamped'
  | 'custom';
export type PatioBagSize = '80lb' | '60lb' | '50lb';
export type GravelBaseRateUnit = 'per_sq_ft' | 'per_ton' | 'per_cu_yd';

export const PATIO_BAG_YIELDS_CU_FT: Record<PatioBagSize, { weightLbs: number; yieldCuFt: number; label: string }> = {
  '80lb': { weightLbs: 80, yieldCuFt: 0.6, label: '80-lb Bag (0.60 cu ft yield)' },
  '60lb': { weightLbs: 60, yieldCuFt: 0.45, label: '60-lb Bag (0.45 cu ft yield)' },
  '50lb': { weightLbs: 50, yieldCuFt: 0.375, label: '50-lb Bag (0.375 cu ft yield)' },
};

export const DEFAULT_PATIO_BASE_DENSITY_LBS_PER_CY = 2700; // Crushed stone #57/#21A dry-rodded reference

export const PATIO_SCOPE_LABELS: Record<PatioScope, { label: string; badge: string; note: string }> = {
  new: {
    label: 'New Patio',
    badge: 'Full-Depth Slab',
    note: 'Virgin excavation, base prep, formwork, reinforcement, placement, and finish.',
  },
  replacement: {
    label: 'Replacement',
    badge: 'Tear-Out + New Pour',
    note: 'Includes breaking up and hauling away the existing concrete slab before base and new pour.',
  },
  extension: {
    label: 'Extension / Add-On',
    badge: 'New Section + Tie-In',
    note: 'Prices added concrete area plus optional edge dowel tie-in length.',
  },
  resurfacing: {
    label: 'Resurfacing / Overlay',
    badge: 'Surface Overlay Only',
    note: 'Uses an overlay coverage and surface-prep model on sound slabs — not ready-mix volume.',
  },
};

export interface PatioFinishProfile {
  id: PatioFinishId;
  label: string;
  shortNote: string;
  includesStampingFields: boolean;
  includesColorFields: boolean;
}

export const PATIO_FINISH_PROFILES: Record<PatioFinishId, PatioFinishProfile> = {
  broom: {
    id: 'broom',
    label: 'Broom Finish (Slip-Resistant)',
    shortNote: 'Bull-floated and brushed for traction on walkways, pool decks, and dining slabs.',
    includesStampingFields: false,
    includesColorFields: false,
  },
  smooth: {
    id: 'smooth',
    label: 'Smooth Steel Trowel',
    shortNote: 'Machine or hand-troweled dense finish; best suited to covered or dry outdoor zones.',
    includesStampingFields: false,
    includesColorFields: false,
  },
  exposed_aggregate: {
    id: 'exposed_aggregate',
    label: 'Exposed Aggregate',
    shortNote: 'Surface retarder washed off to reveal river pebble or decorative stone seeding.',
    includesStampingFields: false,
    includesColorFields: false,
  },
  integral_color: {
    id: 'integral_color',
    label: 'Integral Colored Concrete',
    shortNote: 'Mineral pigment added per cubic yard at the batch plant before pour placement.',
    includesStampingFields: false,
    includesColorFields: true,
  },
  stamped: {
    id: 'stamped',
    label: 'Stamped & Textured Concrete',
    shortNote: 'Color hardener, release agent, polyurethane stamp mats, and UV-resistant acrylic sealer.',
    includesStampingFields: true,
    includesColorFields: true,
  },
  custom: {
    id: 'custom',
    label: 'Custom / Specialty Finish',
    shortNote: 'Custom contractor specification such as salt finish, stenciling, or saw-cut tile grids.',
    includesStampingFields: true,
    includesColorFields: true,
  },
};

export interface BenchmarkRateProvenance {
  classification: 'modelled_planning_benchmark';
  source: string;
  geography: string;
  reviewDate: string;
  unitSummary: string;
  inclusions: string;
  exclusions: string;
}

export const PATIO_BENCHMARK_PROVENANCE: BenchmarkRateProvenance = {
  classification: 'modelled_planning_benchmark',
  source:
    'Published US residential flatwork estimating guides (HomeMath / PriceDesk / BuildRefs planning averages)',
  geography: 'United States (National Planning Baseline)',
  reviewDate: '2026-12-05',
  unitSummary: 'Per yd³ ready-mix, flat per-load fees, per lin ft formwork/joints, and per sq ft labor',
  inclusions:
    'Ready-mix delivery, base prep, perimeter lumber formwork, broom/finish placement, and optional color/stamp/removal rates when enabled.',
  exclusions:
    'Local municipal permits, rocky/slope excavation, helical piers, utilities relocation, drainage french drains, and seasonal plant winter surcharges unless entered manually.',
};

export interface PatioBenchmarkSampleRates {
  pricePerCubicYard: number;
  deliveryFee: number;
  shortLoadFee: number;
  excavationCostPerSqFt: number | null;
  demolitionCostPerSqFt: number | null;
  disposalCostPerSqFt: number | null;
  tieInCostPerLinFt: number | null;
  gravelBaseRate: number | null;
  gravelBaseRateUnit: GravelBaseRateUnit;
  formworkCostPerLinFt: number | null;
  rebarCostPerSqFt: number | null;
  laborCostPerSqFt: number;
  finishCostPerSqFt: number;
  integralColorCostPerCuYd: number | null;
  stampReleaseCostPerSqFt: number | null;
  stampMatRentalFee: number | null;
  controlJointCostPerLinFt: number | null;
  sealingCostPerSqFt: number | null;
  surfacePrepCostPerSqFt: number | null;
  overlayMaterialCostPerSqFt: number | null;
  pricePerOverlayBag: number | null;
}

/**
 * Explicit, non-multiplied US planning sample rates keyed strictly by scope & finish.
 * Users must opt in to load these editable values; never applied invisibly.
 */
export function getPatioBenchmarkRates(
  scope: PatioScope,
  finish: PatioFinishId
): PatioBenchmarkSampleRates {
  if (scope === 'resurfacing') {
    const finishAdd = finish === 'stamped' ? 5.5 : finish === 'integral_color' ? 2.5 : finish === 'exposed_aggregate' ? 3.5 : 1.5;
    return {
      pricePerCubicYard: 0,
      deliveryFee: 0,
      shortLoadFee: 0,
      excavationCostPerSqFt: null,
      demolitionCostPerSqFt: null,
      disposalCostPerSqFt: null,
      tieInCostPerLinFt: null,
      gravelBaseRate: null,
      gravelBaseRateUnit: 'per_sq_ft',
      formworkCostPerLinFt: null,
      rebarCostPerSqFt: null,
      laborCostPerSqFt: 4.0,
      finishCostPerSqFt: finishAdd,
      integralColorCostPerCuYd: null,
      stampReleaseCostPerSqFt: finish === 'stamped' ? 0.65 : null,
      stampMatRentalFee: finish === 'stamped' ? 150 : null,
      controlJointCostPerLinFt: null,
      sealingCostPerSqFt: 0.9,
      surfacePrepCostPerSqFt: 1.75,
      overlayMaterialCostPerSqFt: 2.25,
      pricePerOverlayBag: null,
    };
  }

  const finishLaborRate: Record<PatioFinishId, number> = {
    broom: 0.75,
    smooth: 1.0,
    exposed_aggregate: 2.75,
    integral_color: 1.5,
    stamped: 5.5,
    custom: 3.0,
  };

  return {
    pricePerCubicYard: 160,
    deliveryFee: 110,
    shortLoadFee: 175,
    excavationCostPerSqFt: 1.75,
    demolitionCostPerSqFt: scope === 'replacement' ? 2.5 : null,
    disposalCostPerSqFt: scope === 'replacement' ? 1.5 : null,
    tieInCostPerLinFt: scope === 'extension' ? 8.5 : null,
    gravelBaseRate: 1.35,
    gravelBaseRateUnit: 'per_sq_ft',
    formworkCostPerLinFt: 2.25,
    rebarCostPerSqFt: 1.15,
    laborCostPerSqFt: 3.75,
    finishCostPerSqFt: finishLaborRate[finish],
    integralColorCostPerCuYd:
      finish === 'integral_color' || finish === 'stamped' ? 45 : null,
    stampReleaseCostPerSqFt: finish === 'stamped' ? 0.55 : null,
    stampMatRentalFee: finish === 'stamped' ? 175 : null,
    controlJointCostPerLinFt: 1.5,
    sealingCostPerSqFt: finish === 'stamped' || finish === 'exposed_aggregate' || finish === 'integral_color' ? 0.85 : 0.45,
    surfacePrepCostPerSqFt: null,
    overlayMaterialCostPerSqFt: null,
    pricePerOverlayBag: null,
  };
}

export function areaToSquareFeet(value: number, unit: PatioAreaUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  const sqFtPerSqMeter = Math.pow(toFeet(1, 'meters'), 2);
  switch (unit) {
    case 'sq_ft':
      return value;
    case 'sq_yd':
      return value * 9;
    case 'sq_m':
      return value * sqFtPerSqMeter;
  }
}

export interface PatioSectionInput {
  id: string;
  label: string;
  shape: PatioShape;
  length?: number;
  lengthUnit?: PatioUnit;
  width?: number;
  widthUnit?: PatioUnit;
  diameter?: number;
  diameterUnit?: PatioUnit;
  knownArea?: number;
  knownAreaUnit?: PatioAreaUnit;
  knownPerimeter?: number;
  knownPerimeterUnit?: PatioUnit;
  /** Length of edge abutting existing house/slab where perimeter form lumber isn't needed */
  unformedEdgeLength?: number;
  unformedEdgeUnit?: PatioUnit;
}

export interface PatioCutoutInput {
  id: string;
  label: string;
  shape: PatioShape;
  length?: number;
  lengthUnit?: PatioUnit;
  width?: number;
  widthUnit?: PatioUnit;
  diameter?: number;
  diameterUnit?: PatioUnit;
  knownArea?: number;
  knownAreaUnit?: PatioAreaUnit;
  addsInternalFormwork?: boolean;
}

export interface PatioSectionResult {
  id: string;
  label: string;
  shape: PatioShape;
  areaSqFt: number;
  grossPerimeterFt: number;
  unformedEdgeFt: number;
  exposedPerimeterFt: number;
  netCubicFeet: number;
  netCubicYards: number;
}

export interface PatioCostLine {
  key: string;
  label: string;
  category:
    | 'Concrete & Ordering'
    | 'Site Prep & Demolition'
    | 'Sub-Base & Reinforcement'
    | 'Placement & Finish'
    | 'Overlay & Resurfacing'
    | 'Joints, Sealer & Extras';
  quantity: number;
  unit: string;
  rate: number | null;
  subtotal: number;
  included: boolean;
  rateSource: 'user_entered' | 'benchmark' | 'missing';
  note?: string;
}

export interface ConcretePatioCostInput {
  scope: PatioScope;
  finish: PatioFinishId;
  pricingMode?: 'itemized' | 'turnkey';
  turnkeyRatePerSqFt?: number | null;
  rateOrigin?: 'user_entered' | 'benchmark';
  sections: PatioSectionInput[];
  cutouts?: PatioCutoutInput[];
  /** Edge flush against existing house wall / adjacent slab; omitted from form lumber */
  houseWallEdgeFt?: number | null;
  /** Edge shared internally between multiple poured sections; deducted once per joint */
  sharedInternalEdgeFt?: number;
  overrideExposedPerimeterFt?: number | null;

  // Full-depth pour dimensions
  thicknessInches: number;
  wastePercent: number;
  minOrderYards: number;
  orderIncrementYards: number;
  shortLoadThresholdYards: number;
  truckCapacityYards?: number;

  // Sub-base & excavation (separate from concrete waste)
  baseDepthInches?: number | null;
  baseCompactionPercent?: number | null;
  baseDensityLbsPerCuYd?: number | null;

  // Resurfacing / overlay inputs (used ONLY when scope === 'resurfacing')
  overlayThicknessInches?: number;
  overlayCoverageSqFtPerBag?: number | null;
  overlayWastePercent?: number;

  // Extension tie-in length (used when scope === 'extension')
  tieInLengthFt?: number | null;

  // Bagged comparison
  bagSize?: PatioBagSize;
  pricePerBag?: number | null;
  bagDeliveryFee?: number | null;

  // User-entered cost rates (null = not supplied; never silently zeroed as priced)
  pricePerCubicYard?: number | null;
  deliveryFee?: number | null;
  shortLoadFee?: number | null;
  excavationCostPerSqFt?: number | null;
  demolitionCostPerSqFt?: number | null;
  disposalCostPerSqFt?: number | null;
  tieInCostPerLinFt?: number | null;
  gravelBaseRate?: number | null;
  gravelBaseRateUnit?: GravelBaseRateUnit;
  formworkCostPerLinFt?: number | null;
  rebarCostPerSqFt?: number | null;
  vaporBarrierCostPerSqFt?: number | null;
  laborCostPerSqFt?: number | null;
  finishCostPerSqFt?: number | null;
  integralColorCostPerCuYd?: number | null;
  stampReleaseCostPerSqFt?: number | null;
  stampMatRentalFee?: number | null;
  controlJointLinFt?: number | null;
  controlJointCostPerLinFt?: number | null;
  sealingCostPerSqFt?: number | null;
  pumpFee?: number | null;
  accessSurchargeFee?: number | null;
  permitFee?: number | null;
  otherCost?: number | null;

  // Resurfacing rates
  surfacePrepCostPerSqFt?: number | null;
  overlayMaterialCostPerSqFt?: number | null;
  pricePerOverlayBag?: number | null;

  // Taxes & contingency
  taxPercent?: number | null;
  contingencyPercent?: number | null;

  // Optional turnkey contractor rate/quote for DIY vs Pro comparison
  contractorTurnkeyPrice?: number | null;
}

export interface ConcretePatioCostResult {
  isValid: boolean;
  validationErrors: string[];
  validationWarnings: string[];

  scope: PatioScope;
  finish: PatioFinishId;

  // Geometry
  sections: PatioSectionResult[];
  grossAreaSqFt: number;
  cutoutAreaSqFt: number;
  netAreaSqFt: number;
  netAreaSqMeters: number;
  grossPerimeterFt: number;
  exposedPerimeterFt: number;
  estimatedJointLinFt: number;

  // Full-depth concrete volume & ordering (0 in resurfacing scope)
  netCubicFeet: number;
  netCubicYards: number;
  netCubicMeters: number;
  wasteAdjustedCubicFeet: number;
  wasteAdjustedCubicYards: number;
  wasteAdjustedCubicMeters: number;
  billedCubicYards: number;
  shortLoadApplied: boolean;
  truckloadsNeeded: number;

  // Bagged quantities
  bagSize: PatioBagSize;
  bags80lb: number;
  bags60lb: number;
  bags50lb: number;
  selectedBagCount: number;
  recommendedMethod: 'bags' | 'ready-mix' | 'overlay';

  // Separate base aggregate & excavation quantities
  baseCompactedCubicYards: number;
  baseOrderCubicYards: number;
  baseEstimatedTons: number;
  excavationCubicYards: number;

  // Resurfacing / overlay quantities (0 in full-depth scopes)
  overlayAdjustedAreaSqFt: number;
  overlayCubicFeet: number;
  overlayGallonsApprox: number;
  overlayBagsNeeded: number;

  // Cost lines & totals
  costLines: PatioCostLine[];
  concreteSubtotal: number;
  deliveryAndShortLoadSubtotal: number;
  sitePrepAndDemoSubtotal: number;
  baseAndReinforcementSubtotal: number;
  placementAndFinishSubtotal: number;
  overlaySubtotal: number;
  extrasSubtotal: number;
  subtotalBeforeTax: number;
  taxSubtotal: number;
  contingencySubtotal: number;
  grandTotal: number;
  costPerSqFt: number | null;
  hasCostData: boolean;
  missingPriceKeys: string[];

  // Procurement comparison (Ready-mix material+delivery vs Bagged material+delivery)
  procurementComparison: {
    readyMixMaterialTotal: number | null;
    baggedMaterialTotal: number | null;
    difference: number | null;
    cheaperOption: 'ready-mix' | 'bags' | 'tie' | null;
    canCompare: boolean;
  };

  // Optional DIY vs Contractor comparison when turnkey contractor price provided
  diyVsContractor: {
    diyEstimate: number | null;
    contractorQuote: number | null;
    savings: number | null;
    canCompare: boolean;
  };
}

function pos(val: number | undefined | null): number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
}

function roundUpEpsilon(value: number): number {
  if (value <= 0) return 0;
  return Math.ceil(value - 1e-9);
}

export function calculateConcretePatio(input: ConcretePatioCostInput): ConcretePatioCostResult {
  const validationErrors: string[] = [];
  const validationWarnings: string[] = [];

  if (!input.sections || input.sections.length === 0) {
    validationErrors.push('Add at least one patio section.');
  }

  const isResurfacing = input.scope === 'resurfacing';
  const thicknessInches = isResurfacing ? 0 : pos(input.thicknessInches);
  const wastePercent = Math.max(0, Number.isFinite(input.wastePercent) ? input.wastePercent : 0);

  if (!isResurfacing && thicknessInches <= 0) {
    validationErrors.push('Enter a slab thickness greater than 0 inches.');
  }
  if (!isResurfacing && thicknessInches > 0 && thicknessInches < 3.5) {
    validationWarnings.push(
      'Slab thickness below 3.5" is thinner than typical 4" residential concrete patios; confirm your project specification.'
    );
  }

  const overlayThicknessInches = isResurfacing ? pos(input.overlayThicknessInches) : 0;
  const overlayCoverageSqFtPerBag = isResurfacing ? pos(input.overlayCoverageSqFtPerBag) : 0;
  const overlayWastePercent = isResurfacing
    ? Math.max(0, Number.isFinite(input.overlayWastePercent ?? 5) ? input.overlayWastePercent ?? 5 : 0)
    : 0;

  if (isResurfacing && overlayThicknessInches <= 0 && overlayCoverageSqFtPerBag <= 0) {
    validationErrors.push(
      'For resurfacing, enter an overlay thickness or product coverage (sq ft per bag).'
    );
  }

  const sectionResults: PatioSectionResult[] = [];
  let grossAreaSqFt = 0;
  let grossPerimeterFt = 0;
  let sectionUnformedFt = 0;

  for (const s of input.sections || []) {
    let areaSqFt = 0;
    let perimeterFt = 0;

    if (s.shape === 'rectangle') {
      const l = toFeet(pos(s.length), s.lengthUnit ?? 'feet');
      const w = toFeet(pos(s.width), s.widthUnit ?? 'feet');
      if (l <= 0 || w <= 0) {
        validationErrors.push(`${s.label || 'Patio section'} requires length and width greater than 0.`);
      }
      areaSqFt = l * w;
      perimeterFt = 2 * (l + w);
    } else if (s.shape === 'circle') {
      const d = toFeet(pos(s.diameter), s.diameterUnit ?? 'feet');
      if (d <= 0) {
        validationErrors.push(`${s.label || 'Circular patio section'} requires diameter greater than 0.`);
      }
      const r = d / 2;
      areaSqFt = Math.PI * r * r;
      perimeterFt = Math.PI * d;
    } else {
      const a = areaToSquareFeet(pos(s.knownArea), s.knownAreaUnit ?? 'sq_ft');
      if (a <= 0) {
        validationErrors.push(`${s.label || 'Patio section'} requires known area greater than 0.`);
      }
      areaSqFt = a;
      perimeterFt = s.knownPerimeter && s.knownPerimeter > 0
        ? toFeet(s.knownPerimeter, s.knownPerimeterUnit ?? 'feet')
        : 0;
    }

    const unformed = Math.min(
      perimeterFt > 0 ? perimeterFt : Infinity,
      toFeet(pos(s.unformedEdgeLength), s.unformedEdgeUnit ?? 'feet')
    );
    const exposed = Math.max(0, perimeterFt - (Number.isFinite(unformed) ? unformed : 0));
    const secCuFt = isResurfacing ? 0 : areaSqFt * (thicknessInches / 12);
    const secCuYd = secCuFt / CUBIC_FEET_PER_CUBIC_YARD;

    sectionResults.push({
      id: s.id,
      label: s.label,
      shape: s.shape,
      areaSqFt,
      grossPerimeterFt: perimeterFt,
      unformedEdgeFt: Number.isFinite(unformed) ? unformed : 0,
      exposedPerimeterFt: exposed,
      netCubicFeet: secCuFt,
      netCubicYards: secCuYd,
    });

    grossAreaSqFt += areaSqFt;
    grossPerimeterFt += perimeterFt;
    sectionUnformedFt += Number.isFinite(unformed) ? unformed : 0;
  }

  let cutoutAreaSqFt = 0;
  let internalCutoutFormFt = 0;
  for (const c of input.cutouts || []) {
    let cArea = 0;
    let cPerim = 0;
    if (c.shape === 'rectangle') {
      const l = toFeet(pos(c.length), c.lengthUnit ?? 'feet');
      const w = toFeet(pos(c.width), c.widthUnit ?? 'feet');
      cArea = l * w;
      cPerim = l > 0 && w > 0 ? 2 * (l + w) : 0;
    } else if (c.shape === 'circle') {
      const d = toFeet(pos(c.diameter), c.diameterUnit ?? 'feet');
      const r = d / 2;
      cArea = Math.PI * r * r;
      cPerim = d > 0 ? Math.PI * d : 0;
    } else {
      cArea = areaToSquareFeet(pos(c.knownArea), c.knownAreaUnit ?? 'sq_ft');
      cPerim = 0;
    }
    cutoutAreaSqFt += cArea;
    if (c.addsInternalFormwork !== false) {
      internalCutoutFormFt += cPerim;
    }
  }

  if (cutoutAreaSqFt > grossAreaSqFt && grossAreaSqFt > 0) {
    validationErrors.push(
      'Total cutout area exceeds the gross patio area. Reduce cutout dimensions.'
    );
  }

  const netAreaSqFt = Math.max(0, grossAreaSqFt - cutoutAreaSqFt);
  if (grossAreaSqFt > 0 && netAreaSqFt <= 0 && cutoutAreaSqFt <= grossAreaSqFt) {
    validationErrors.push('Net patio area after cutouts must be greater than 0 sq ft.');
  }

  const houseWallEdgeFt = pos(input.houseWallEdgeFt);
  const sharedInternalEdgeFt = pos(input.sharedInternalEdgeFt);
  const rawExposedPerimeterFt = Math.max(
    0,
    grossPerimeterFt +
      internalCutoutFormFt -
      sectionUnformedFt -
      houseWallEdgeFt -
      2 * sharedInternalEdgeFt
  );
  const exposedPerimeterFt =
    typeof input.overrideExposedPerimeterFt === 'number' &&
    Number.isFinite(input.overrideExposedPerimeterFt) &&
    input.overrideExposedPerimeterFt >= 0
      ? input.overrideExposedPerimeterFt
      : rawExposedPerimeterFt;

  const isValid = validationErrors.length === 0;
  const sqFtPerSqMeter = Math.pow(toFeet(1, 'meters'), 2);
  const effectiveNetArea = isValid ? netAreaSqFt : 0;
  const netAreaSqMeters = effectiveNetArea / sqFtPerSqMeter;
  const estimatedJointLinFt =
    isResurfacing || !isValid ? 0 : Math.round(effectiveNetArea / 10);

  // Full-depth concrete volumes
  const netCubicFeet = isResurfacing ? 0 : effectiveNetArea * (thicknessInches / 12);
  const netCubicYards = netCubicFeet / CUBIC_FEET_PER_CUBIC_YARD;
  const netCubicMeters = netCubicYards * CUBIC_METERS_PER_CUBIC_YARD;

  const wasteMultiplier = 1 + wastePercent / 100;
  const wasteAdjustedCubicFeet = netCubicFeet * wasteMultiplier;
  const wasteAdjustedCubicYards = netCubicYards * wasteMultiplier;
  const wasteAdjustedCubicMeters = wasteAdjustedCubicYards * CUBIC_METERS_PER_CUBIC_YARD;

  const increment = pos(input.orderIncrementYards) || 0.25;
  const minOrder = pos(input.minOrderYards);
  const billedCubicYards =
    !isResurfacing && effectiveNetArea > 0
      ? Math.max(
          minOrder,
          roundUpEpsilon(wasteAdjustedCubicYards / increment) * increment
        )
      : 0;

  const shortLoadThreshold =
    typeof input.shortLoadThresholdYards === 'number' &&
    Number.isFinite(input.shortLoadThresholdYards) &&
    input.shortLoadThresholdYards >= 0
      ? input.shortLoadThresholdYards
      : 4;
  const shortLoadApplied =
    !isResurfacing &&
    billedCubicYards > 0 &&
    billedCubicYards < shortLoadThreshold &&
    pos(input.shortLoadFee) > 0;

  const truckCap = pos(input.truckCapacityYards) || 10;
  const truckloadsNeeded =
    !isResurfacing && billedCubicYards > 0
      ? Math.max(1, roundUpEpsilon(billedCubicYards / truckCap))
      : 0;

  // Bags
  const bagSize: PatioBagSize = input.bagSize ?? '80lb';
  const bags80lb = isResurfacing ? 0 : roundUpEpsilon(wasteAdjustedCubicFeet / PATIO_BAG_YIELDS_CU_FT['80lb'].yieldCuFt);
  const bags60lb = isResurfacing ? 0 : roundUpEpsilon(wasteAdjustedCubicFeet / PATIO_BAG_YIELDS_CU_FT['60lb'].yieldCuFt);
  const bags50lb = isResurfacing ? 0 : roundUpEpsilon(wasteAdjustedCubicFeet / PATIO_BAG_YIELDS_CU_FT['50lb'].yieldCuFt);
  const selectedBagCount =
    bagSize === '80lb' ? bags80lb : bagSize === '60lb' ? bags60lb : bags50lb;

  // Base Aggregate & Excavation (strictly separate from concrete waste/volume)
  const baseDepthIn = isResurfacing ? 0 : pos(input.baseDepthInches);
  const baseCompPct =
    typeof input.baseCompactionPercent === 'number' &&
    Number.isFinite(input.baseCompactionPercent) &&
    input.baseCompactionPercent >= 0
      ? input.baseCompactionPercent
      : 0;
  const baseDensity = pos(input.baseDensityLbsPerCuYd) || DEFAULT_PATIO_BASE_DENSITY_LBS_PER_CY;

  const baseCompactedCubicYards =
    !isResurfacing && baseDepthIn > 0 && effectiveNetArea > 0
      ? (effectiveNetArea * (baseDepthIn / 12)) / CUBIC_FEET_PER_CUBIC_YARD
      : 0;
  const baseOrderCubicYards = baseCompactedCubicYards * (1 + baseCompPct / 100);
  const baseEstimatedTons = (baseOrderCubicYards * baseDensity) / LBS_PER_US_TON;
  const excavationCubicYards =
    !isResurfacing && effectiveNetArea > 0
      ? (effectiveNetArea * ((thicknessInches + baseDepthIn) / 12)) / CUBIC_FEET_PER_CUBIC_YARD
      : 0;

  // Resurfacing / overlay quantities
  const overlayAdjustedAreaSqFt = isResurfacing
    ? effectiveNetArea * (1 + overlayWastePercent / 100)
    : 0;
  const overlayCubicFeet =
    isResurfacing && overlayThicknessInches > 0
      ? overlayAdjustedAreaSqFt * (overlayThicknessInches / 12)
      : 0;
  const overlayGallonsApprox = overlayCubicFeet * 7.48052;
  const overlayBagsNeeded =
    isResurfacing && overlayCoverageSqFtPerBag > 0 && overlayAdjustedAreaSqFt > 0
      ? roundUpEpsilon(overlayAdjustedAreaSqFt / overlayCoverageSqFtPerBag)
      : 0;

  // Build Cost Lines (never treat null rate as 0 cost included silently)
  const costLines: PatioCostLine[] = [];
  const activeRateSource: 'user_entered' | 'benchmark' =
    input.rateOrigin === 'benchmark' ? 'benchmark' : 'user_entered';
  const pushLine = (
    key: string,
    label: string,
    category: PatioCostLine['category'],
    qty: number,
    unit: string,
    rateInput: number | null | undefined,
    note?: string
  ) => {
    const validRate = pos(rateInput);
    const hasRate = validRate > 0;
    const subtotal = hasRate && qty > 0 ? qty * validRate : 0;
    costLines.push({
      key,
      label,
      category,
      quantity: qty,
      unit,
      rate: hasRate ? validRate : null,
      subtotal,
      included: hasRate && qty > 0,
      rateSource: hasRate ? activeRateSource : 'missing',
      note,
    });
    return subtotal;
  };

  let concreteSubtotal = 0;
  let deliveryAndShortLoadSubtotal = 0;
  let sitePrepAndDemoSubtotal = 0;
  let baseAndReinforcementSubtotal = 0;
  let placementAndFinishSubtotal = 0;
  let overlaySubtotal = 0;
  let extrasSubtotal = 0;

  const isTurnkeyMode = input.pricingMode === 'turnkey';

  if (isTurnkeyMode) {
    // Turnkey contract rate covers pour, finish, base, forms, and labor once (prevent double counting)
    placementAndFinishSubtotal += pushLine(
      'turnkeyContract',
      `All-In Contractor Package (${PATIO_FINISH_PROFILES[input.finish].label})`,
      'Placement & Finish',
      effectiveNetArea,
      'sq ft',
      input.turnkeyRatePerSqFt,
      'Covers standard concrete, forms, base prep, placement, and finish labor; itemized sub-rates disabled to prevent duplicate charges.'
    );
    if (input.scope === 'replacement') {
      sitePrepAndDemoSubtotal += pushLine(
        'demolition',
        'Existing Concrete Demolition (If Excluded From Bid)',
        'Site Prep & Demolition',
        effectiveNetArea,
        'sq ft',
        input.demolitionCostPerSqFt
      );
      sitePrepAndDemoSubtotal += pushLine(
        'disposal',
        'Debris Haul-Away & Disposal (If Excluded)',
        'Site Prep & Demolition',
        effectiveNetArea,
        'sq ft',
        input.disposalCostPerSqFt
      );
    }
  } else if (!isResurfacing) {
    concreteSubtotal += pushLine(
      'concrete',
      'Ready-Mix Concrete (Supplier Billed)',
      'Concrete & Ordering',
      billedCubicYards,
      'yd³',
      input.pricePerCubicYard
    );
    deliveryAndShortLoadSubtotal += pushLine(
      'delivery',
      'Transit Mixer Delivery Fee',
      'Concrete & Ordering',
      effectiveNetArea > 0 ? truckloadsNeeded || 1 : 0,
      'load',
      input.deliveryFee
    );
    if (shortLoadApplied) {
      deliveryAndShortLoadSubtotal += pushLine(
        'shortLoad',
        `Short-Load Surcharge (< ${shortLoadThreshold} yd³)`,
        'Concrete & Ordering',
        1,
        'order',
        input.shortLoadFee
      );
    }

    sitePrepAndDemoSubtotal += pushLine(
      'excavation',
      'Excavation & Subgrade Grading',
      'Site Prep & Demolition',
      effectiveNetArea,
      'sq ft',
      input.excavationCostPerSqFt
    );

    if (input.scope === 'replacement') {
      sitePrepAndDemoSubtotal += pushLine(
        'demolition',
        'Existing Concrete Demolition / Break-Out',
        'Site Prep & Demolition',
        effectiveNetArea,
        'sq ft',
        input.demolitionCostPerSqFt
      );
      sitePrepAndDemoSubtotal += pushLine(
        'disposal',
        'Debris Haul-Away & Disposal',
        'Site Prep & Demolition',
        effectiveNetArea,
        'sq ft',
        input.disposalCostPerSqFt
      );
    }

    if (input.scope === 'extension') {
      const tieInLin = pos(input.tieInLengthFt);
      sitePrepAndDemoSubtotal += pushLine(
        'extensionTieIn',
        'Existing Slab Dowel / Edge Tie-In',
        'Site Prep & Demolition',
        tieInLin,
        'lin ft',
        input.tieInCostPerLinFt,
        'Does not replace project structural dowel specification.'
      );
    }

    const baseRateUnit: GravelBaseRateUnit = input.gravelBaseRateUnit ?? 'per_sq_ft';
    const baseQty =
      baseRateUnit === 'per_ton'
        ? baseEstimatedTons
        : baseRateUnit === 'per_cu_yd'
        ? baseOrderCubicYards
        : effectiveNetArea;
    const baseUnitLabel =
      baseRateUnit === 'per_ton' ? 'tons' : baseRateUnit === 'per_cu_yd' ? 'yd³' : 'sq ft';

    baseAndReinforcementSubtotal += pushLine(
      'gravelBase',
      'Compacted Aggregate Sub-Base',
      'Sub-Base & Reinforcement',
      baseQty,
      baseUnitLabel,
      input.gravelBaseRate
    );
    baseAndReinforcementSubtotal += pushLine(
      'formwork',
      'Perimeter Lumber Formwork (Exposed Edge)',
      'Sub-Base & Reinforcement',
      exposedPerimeterFt,
      'lin ft',
      input.formworkCostPerLinFt
    );
    baseAndReinforcementSubtotal += pushLine(
      'rebar',
      'Reinforcement (Rebar / Wire Mesh Allowance)',
      'Sub-Base & Reinforcement',
      effectiveNetArea,
      'sq ft',
      input.rebarCostPerSqFt
    );
    baseAndReinforcementSubtotal += pushLine(
      'vaporBarrier',
      'Poly Vapor Barrier Membrane',
      'Sub-Base & Reinforcement',
      effectiveNetArea,
      'sq ft',
      input.vaporBarrierCostPerSqFt
    );

    placementAndFinishSubtotal += pushLine(
      'labor',
      'Concrete Placement & Base Pour Labor',
      'Placement & Finish',
      effectiveNetArea,
      'sq ft',
      input.laborCostPerSqFt
    );
    placementAndFinishSubtotal += pushLine(
      'finish',
      `${PATIO_FINISH_PROFILES[input.finish].label} Labor / Tooling`,
      'Placement & Finish',
      effectiveNetArea,
      'sq ft',
      input.finishCostPerSqFt
    );

    const profile = PATIO_FINISH_PROFILES[input.finish];
    if (profile.includesColorFields) {
      placementAndFinishSubtotal += pushLine(
        'integralColor',
        'Integral Color Pigment (Batch Plant)',
        'Placement & Finish',
        billedCubicYards,
        'yd³',
        input.integralColorCostPerCuYd
      );
    }
    if (profile.includesStampingFields) {
      placementAndFinishSubtotal += pushLine(
        'stampRelease',
        'Color Hardener & Stamp Release Agent',
        'Placement & Finish',
        effectiveNetArea,
        'sq ft',
        input.stampReleaseCostPerSqFt
      );
      placementAndFinishSubtotal += pushLine(
        'stampRental',
        'Stamp Mat Rental / Pattern Set',
        'Placement & Finish',
        effectiveNetArea > 0 ? 1 : 0,
        'set',
        input.stampMatRentalFee
      );
    }

    const jointLinFt =
      typeof input.controlJointLinFt === 'number' &&
      Number.isFinite(input.controlJointLinFt) &&
      input.controlJointLinFt >= 0
        ? input.controlJointLinFt
        : estimatedJointLinFt;

    extrasSubtotal += pushLine(
      'controlJoints',
      'Control / Contraction Joints (Tooled or Saw-Cut)',
      'Joints, Sealer & Extras',
      jointLinFt,
      'lin ft',
      input.controlJointCostPerLinFt
    );
    extrasSubtotal += pushLine(
      'sealing',
      'Concrete Curing & Surface Sealer',
      'Joints, Sealer & Extras',
      effectiveNetArea,
      'sq ft',
      input.sealingCostPerSqFt
    );
    extrasSubtotal += pushLine(
      'pump',
      'Concrete Line Pump Equipment',
      'Joints, Sealer & Extras',
      effectiveNetArea > 0 ? 1 : 0,
      'pour',
      input.pumpFee
    );
    extrasSubtotal += pushLine(
      'access',
      'Tight-Access / Wheelbarrow Surcharge',
      'Joints, Sealer & Extras',
      effectiveNetArea > 0 ? 1 : 0,
      'job',
      input.accessSurchargeFee
    );
  } else {
    // Resurfacing / Overlay Budget Model
    overlaySubtotal += pushLine(
      'surfacePrep',
      'Surface Grinding, Crack Routing & Degreasing',
      'Overlay & Resurfacing',
      effectiveNetArea,
      'sq ft',
      input.surfacePrepCostPerSqFt
    );
    if (overlayBagsNeeded > 0 && pos(input.pricePerOverlayBag) > 0) {
      overlaySubtotal += pushLine(
        'overlayMaterialBags',
        'Resurfacer / Micro-Topping Polymer Bags',
        'Overlay & Resurfacing',
        overlayBagsNeeded,
        'bags',
        input.pricePerOverlayBag
      );
    } else {
      overlaySubtotal += pushLine(
        'overlayMaterialSqFt',
        'Resurfacer / Overlay Polymer Material',
        'Overlay & Resurfacing',
        effectiveNetArea,
        'sq ft',
        input.overlayMaterialCostPerSqFt
      );
    }
    placementAndFinishSubtotal += pushLine(
      'labor',
      'Overlay Trowel / Squeegee Application Labor',
      'Placement & Finish',
      effectiveNetArea,
      'sq ft',
      input.laborCostPerSqFt
    );
    placementAndFinishSubtotal += pushLine(
      'finish',
      `${PATIO_FINISH_PROFILES[input.finish].label} Texture / Stamp Labor`,
      'Placement & Finish',
      effectiveNetArea,
      'sq ft',
      input.finishCostPerSqFt
    );
    if (PATIO_FINISH_PROFILES[input.finish].includesStampingFields) {
      placementAndFinishSubtotal += pushLine(
        'stampRelease',
        'Overlay Tint / Release Agent',
        'Placement & Finish',
        effectiveNetArea,
        'sq ft',
        input.stampReleaseCostPerSqFt
      );
      placementAndFinishSubtotal += pushLine(
        'stampRental',
        'Overlay Stamp Mat Rental',
        'Placement & Finish',
        effectiveNetArea > 0 ? 1 : 0,
        'set',
        input.stampMatRentalFee
      );
    }
    extrasSubtotal += pushLine(
      'sealing',
      'Protective Acrylic / Polyurethane Topcoat Sealer',
      'Joints, Sealer & Extras',
      effectiveNetArea,
      'sq ft',
      input.sealingCostPerSqFt
    );
  }

  extrasSubtotal += pushLine(
    'permits',
    'Local Permits & Inspection Fees',
    'Joints, Sealer & Extras',
    effectiveNetArea > 0 ? 1 : 0,
    'permit',
    input.permitFee
  );
  extrasSubtotal += pushLine(
    'other',
    'Miscellaneous / Site Allowance',
    'Joints, Sealer & Extras',
    effectiveNetArea > 0 ? 1 : 0,
    'job',
    input.otherCost
  );

  const subtotalBeforeTax =
    concreteSubtotal +
    deliveryAndShortLoadSubtotal +
    sitePrepAndDemoSubtotal +
    baseAndReinforcementSubtotal +
    placementAndFinishSubtotal +
    overlaySubtotal +
    extrasSubtotal;

  const taxPct = pos(input.taxPercent);
  const contPct = pos(input.contingencyPercent);
  const taxSubtotal = taxPct > 0 ? subtotalBeforeTax * (taxPct / 100) : 0;
  const contingencySubtotal = contPct > 0 ? subtotalBeforeTax * (contPct / 100) : 0;
  const grandTotal = subtotalBeforeTax + taxSubtotal + contingencySubtotal;

  const hasCostData = grandTotal > 0;
  const costPerSqFt =
    hasCostData && effectiveNetArea > 0 ? grandTotal / effectiveNetArea : null;

  // Missing price transparency keys (only core scope items flagged cleanly)
  const missingPriceKeys: string[] = [];
  if (isTurnkeyMode) {
    if (pos(input.turnkeyRatePerSqFt) <= 0) missingPriceKeys.push('turnkeyContract');
  } else if (!isResurfacing) {
    if (pos(input.pricePerCubicYard) <= 0) missingPriceKeys.push('concrete');
    if (pos(input.deliveryFee) <= 0) missingPriceKeys.push('delivery');
    if (pos(input.laborCostPerSqFt) <= 0) missingPriceKeys.push('labor');
    if (pos(input.finishCostPerSqFt) <= 0) missingPriceKeys.push('finish');
    if (input.scope === 'replacement' && pos(input.demolitionCostPerSqFt) <= 0) {
      missingPriceKeys.push('demolition');
    }
    if (input.scope === 'replacement' && pos(input.disposalCostPerSqFt) <= 0) {
      missingPriceKeys.push('disposal');
    }
    if (baseDepthIn > 0 && pos(input.gravelBaseRate) <= 0) {
      missingPriceKeys.push('gravelBase');
    }
  } else {
    if (pos(input.surfacePrepCostPerSqFt) <= 0) missingPriceKeys.push('surfacePrep');
    if (pos(input.pricePerOverlayBag) <= 0 && pos(input.overlayMaterialCostPerSqFt) <= 0) {
      missingPriceKeys.push('overlayMaterial');
    }
    if (pos(input.laborCostPerSqFt) <= 0) missingPriceKeys.push('labor');
  }

  // Procurement comparison: ready-mix material+delivery vs bagged material+delivery
  const readyMixMaterialTotal =
    !isResurfacing && billedCubicYards > 0 && pos(input.pricePerCubicYard) > 0
      ? billedCubicYards * pos(input.pricePerCubicYard) +
        pos(input.deliveryFee) +
        (shortLoadApplied ? pos(input.shortLoadFee) : 0)
      : null;

  const baggedMaterialTotal =
    !isResurfacing && selectedBagCount > 0 && pos(input.pricePerBag) > 0
      ? selectedBagCount * pos(input.pricePerBag) + pos(input.bagDeliveryFee)
      : null;

  const canCompare = readyMixMaterialTotal !== null && baggedMaterialTotal !== null;
  let cheaperOption: 'ready-mix' | 'bags' | 'tie' | null = null;
  let difference: number | null = null;
  if (canCompare && readyMixMaterialTotal !== null && baggedMaterialTotal !== null) {
    difference = Math.abs(readyMixMaterialTotal - baggedMaterialTotal);
    if (Math.abs(readyMixMaterialTotal - baggedMaterialTotal) < 0.01) {
      cheaperOption = 'tie';
    } else if (readyMixMaterialTotal < baggedMaterialTotal) {
      cheaperOption = 'ready-mix';
    } else {
      cheaperOption = 'bags';
    }
  }

  // Optional DIY vs Contractor Turnkey comparison
  const contractorTurnkey = pos(input.contractorTurnkeyPrice);
  // Sum only non-labor / DIY material + equipment + demo disposal items unless labor entered separately
  const diyMaterialAndEquipmentOnly =
    grandTotal > 0 ? Math.max(0, subtotalBeforeTax - (
      costLines.find((l) => l.key === 'labor')?.subtotal ?? 0
    ) - (costLines.find((l) => l.key === 'finish')?.subtotal ?? 0)) * (1 + taxPct / 100) : null;

  const canCompareDiy =
    hasCostData &&
    diyMaterialAndEquipmentOnly !== null &&
    diyMaterialAndEquipmentOnly > 0 &&
    contractorTurnkey > 0;

  const recommendedMethod: ConcretePatioCostResult['recommendedMethod'] = isResurfacing
    ? 'overlay'
    : wasteAdjustedCubicYards >= 1.5
    ? 'ready-mix'
    : 'bags';

  return {
    isValid,
    validationErrors,
    validationWarnings,
    scope: input.scope,
    finish: input.finish,
    sections: sectionResults,
    grossAreaSqFt: isValid ? grossAreaSqFt : 0,
    cutoutAreaSqFt: isValid ? cutoutAreaSqFt : 0,
    netAreaSqFt: effectiveNetArea,
    netAreaSqMeters,
    grossPerimeterFt: isValid ? grossPerimeterFt : 0,
    exposedPerimeterFt: isValid ? exposedPerimeterFt : 0,
    estimatedJointLinFt,
    netCubicFeet,
    netCubicYards,
    netCubicMeters,
    wasteAdjustedCubicFeet,
    wasteAdjustedCubicYards,
    wasteAdjustedCubicMeters,
    billedCubicYards,
    shortLoadApplied,
    truckloadsNeeded,
    bagSize,
    bags80lb,
    bags60lb,
    bags50lb,
    selectedBagCount,
    recommendedMethod,
    baseCompactedCubicYards,
    baseOrderCubicYards,
    baseEstimatedTons,
    excavationCubicYards,
    overlayAdjustedAreaSqFt,
    overlayCubicFeet,
    overlayGallonsApprox,
    overlayBagsNeeded,
    costLines,
    concreteSubtotal,
    deliveryAndShortLoadSubtotal,
    sitePrepAndDemoSubtotal,
    baseAndReinforcementSubtotal,
    placementAndFinishSubtotal,
    overlaySubtotal,
    extrasSubtotal,
    subtotalBeforeTax,
    taxSubtotal,
    contingencySubtotal,
    grandTotal,
    costPerSqFt,
    hasCostData,
    missingPriceKeys,
    procurementComparison: {
      readyMixMaterialTotal,
      baggedMaterialTotal,
      difference,
      cheaperOption,
      canCompare,
    },
    diyVsContractor: {
      diyEstimate: canCompareDiy ? diyMaterialAndEquipmentOnly : null,
      contractorQuote: canCompareDiy ? contractorTurnkey : null,
      savings:
        canCompareDiy && diyMaterialAndEquipmentOnly !== null
          ? contractorTurnkey - diyMaterialAndEquipmentOnly
          : null,
      canCompare: canCompareDiy,
    },
  };
}

export interface PatioQuoteInclusions {
  demolition: boolean;
  excavationAndBase: boolean;
  rebar: boolean;
  finishAndColor: boolean;
  sealer: boolean;
  cleanupAndPermits: boolean;
  salesTax: boolean;
}

export interface PatioContractorQuoteInput {
  id: string;
  contractorName: string;
  quotedTotal: number;
  inclusions: PatioQuoteInclusions;
  missingScopeAllowance: number; // user-entered normalization adjustment
  notes?: string;
}

export interface PatioContractorQuoteEvaluated {
  id: string;
  contractorName: string;
  quotedTotal: number;
  missingScopeAllowance: number;
  normalizedTotal: number;
  normalizedPerSqFt: number | null;
  includedScopes: string[];
  missingScopes: string[];
  isLowestNormalized: boolean;
  isIncomplete: boolean;
}

const SCOPE_LABELS: Record<keyof PatioQuoteInclusions, string> = {
  demolition: 'Old Patio Demolition & Haul-Off',
  excavationAndBase: 'Excavation & Gravel Base',
  rebar: 'Steel Reinforcement (Rebar/Mesh)',
  finishAndColor: 'Finish & Color/Stamp Scope',
  sealer: 'Curing & Sealer Coat',
  cleanupAndPermits: 'Permits & Site Cleanup',
  salesTax: 'Tax Included',
};

/**
 * Normalizes contractor patio bids by tracking explicit inclusions and optional user allowances
 * for missing scope items so bidders are compared on equal scope.
 */
export function evaluatePatioContractorQuotes(
  quotes: PatioContractorQuoteInput[],
  areaSqFt: number,
  requireDemolition: boolean
): PatioContractorQuoteEvaluated[] {
  const validArea = areaSqFt > 0 ? areaSqFt : 0;

  const evaluated = quotes.map((q) => {
    const quoted = Math.max(0, Number.isFinite(q.quotedTotal) ? q.quotedTotal : 0);
    const allowance = Math.max(
      0,
      Number.isFinite(q.missingScopeAllowance) ? q.missingScopeAllowance : 0
    );
    const normalizedTotal = quoted + allowance;

    const includedScopes: string[] = [];
    const missingScopes: string[] = [];

    (Object.keys(SCOPE_LABELS) as Array<keyof PatioQuoteInclusions>).forEach((key) => {
      if (key === 'demolition' && !requireDemolition) return;
      if (q.inclusions[key]) {
        includedScopes.push(SCOPE_LABELS[key]);
      } else {
        missingScopes.push(SCOPE_LABELS[key]);
      }
    });

    return {
      id: q.id,
      contractorName: q.contractorName.trim() || 'Unnamed Contractor',
      quotedTotal: quoted,
      missingScopeAllowance: allowance,
      normalizedTotal,
      normalizedPerSqFt: validArea > 0 && normalizedTotal > 0 ? normalizedTotal / validArea : null,
      includedScopes,
      missingScopes,
      isLowestNormalized: false,
      isIncomplete: missingScopes.length > 0,
    };
  });

  const priced = evaluated.filter((e) => e.normalizedTotal > 0);
  if (priced.length > 0) {
    const minVal = Math.min(...priced.map((e) => e.normalizedTotal));
    for (const item of evaluated) {
      if (item.normalizedTotal > 0 && Math.abs(item.normalizedTotal - minVal) < 0.01) {
        item.isLowestNormalized = true;
      }
    }
  }

  return evaluated;
}
