import {
  toFeet,
  CUBIC_FEET_PER_CUBIC_YARD,
  CUBIC_METERS_PER_CUBIC_YARD,
  LBS_PER_US_TON,
  KG_PER_LB,
} from './units';
import type { LengthUnit } from './units';

export type PadLengthUnit = LengthUnit;
export type PadThicknessUnit = 'inches' | 'centimeters';
export type PadShape = 'rectangle' | 'circle';
export type PadUseCase =
  | 'ac_heat_pump'
  | 'generator'
  | 'shed'
  | 'hot_tub'
  | 'utility'
  | 'circle'
  | 'custom';
export type PadBagSize = '40lb' | '50lb' | '60lb' | '80lb' | 'custom';
export type PadReadyMixRateUnit = 'per_cu_yd' | 'per_cu_m';
export type PadBaseRateUnit = 'per_cu_yd' | 'per_ton' | 'per_tonne';
export type PadFormworkRateUnit = 'per_lin_ft' | 'per_lin_m';
export type PadPricingMode = 'itemized' | 'turnkey';
export type PadProcurementChoice = 'ready_mix' | 'bagged';

const EPSILON = 1e-9;
const FEET_PER_METER = 3.280839895;
const INCHES_PER_CM = 1 / 2.54;
const LBS_PER_METRIC_TONNE = 1000 / KG_PER_LB; // ~2204.62262 lb

export const DEFAULT_CONCRETE_DENSITY_LBS_PER_CU_FT = 150; // Typical normal-weight concrete reference (145–150 lb/ft³)
export const DEFAULT_BASE_DENSITY_LBS_PER_CU_YD = 2700; // Crushed stone reference (user-editable)
export const DEFAULT_TRUCK_CAPACITY_CU_YD = 10;

export interface PadPresetSpec {
  id: PadUseCase;
  label: string;
  shortLabel: string;
  defaultShape: PadShape;
  defaultUnit: PadLengthUnit;
  defaultLength: number | null;
  defaultWidth: number | null;
  defaultDiameter: number | null;
  defaultThicknessInches: number;
  exampleEquipmentEnabled: boolean;
  exampleEquipmentLength: number | null;
  exampleEquipmentWidth: number | null;
  exampleEquipmentDiameter: number | null;
  illustrativeNote: string;
}

/**
 * Editable, illustrative-only starting dimensions.
 * Never treated as structural, code-compliance, or manufacturer-required sizes.
 */
export const PAD_PRESETS: Record<PadUseCase, PadPresetSpec> = {
  ac_heat_pump: {
    id: 'ac_heat_pump',
    label: 'AC / Heat Pump',
    shortLabel: 'AC / Heat Pump',
    defaultShape: 'rectangle',
    defaultUnit: 'feet',
    defaultLength: 3,
    defaultWidth: 3,
    defaultDiameter: null,
    defaultThicknessInches: 4,
    exampleEquipmentEnabled: true,
    exampleEquipmentLength: 2.5,
    exampleEquipmentWidth: 2.5,
    exampleEquipmentDiameter: null,
    illustrativeNote:
      'Illustrative example only — check your HVAC unit manual for equipment footprint, weight, and required service clearances.',
  },
  generator: {
    id: 'generator',
    label: 'Standby Generator',
    shortLabel: 'Generator',
    defaultShape: 'rectangle',
    defaultUnit: 'feet',
    defaultLength: 6,
    defaultWidth: 3,
    defaultDiameter: null,
    defaultThicknessInches: 4,
    exampleEquipmentEnabled: true,
    exampleEquipmentLength: 4,
    exampleEquipmentWidth: 2.2,
    exampleEquipmentDiameter: null,
    illustrativeNote:
      'Illustrative example only — verify generator manufacturer base specs, vibration isolation, exhaust setbacks, and local codes.',
  },
  shed: {
    id: 'shed',
    label: 'Shed Pad',
    shortLabel: 'Shed',
    defaultShape: 'rectangle',
    defaultUnit: 'feet',
    defaultLength: 10,
    defaultWidth: 8,
    defaultDiameter: null,
    defaultThicknessInches: 4,
    exampleEquipmentEnabled: false,
    exampleEquipmentLength: null,
    exampleEquipmentWidth: null,
    exampleEquipmentDiameter: null,
    illustrativeNote:
      'Illustrative example only — verify shed framing plan, tie-downs, frost depth, and local permit requirements.',
  },
  hot_tub: {
    id: 'hot_tub',
    label: 'Hot Tub Pad',
    shortLabel: 'Hot Tub',
    defaultShape: 'rectangle',
    defaultUnit: 'feet',
    defaultLength: 9,
    defaultWidth: 9,
    defaultDiameter: null,
    defaultThicknessInches: 5,
    exampleEquipmentEnabled: true,
    exampleEquipmentLength: 7.5,
    exampleEquipmentWidth: 7.5,
    exampleEquipmentDiameter: null,
    illustrativeNote:
      'Illustrative example only — filled hot tubs carry heavy water loads; verify manufacturer pad specifications and local code.',
  },
  utility: {
    id: 'utility',
    label: 'Utility / Equipment',
    shortLabel: 'Utility',
    defaultShape: 'rectangle',
    defaultUnit: 'feet',
    defaultLength: 4,
    defaultWidth: 4,
    defaultDiameter: null,
    defaultThicknessInches: 4,
    exampleEquipmentEnabled: false,
    exampleEquipmentLength: null,
    exampleEquipmentWidth: null,
    exampleEquipmentDiameter: null,
    illustrativeNote:
      'Illustrative example only — edit all dimensions to match your equipment spec sheet or project drawings.',
  },
  circle: {
    id: 'circle',
    label: 'Circular Pad',
    shortLabel: 'Circle Pad',
    defaultShape: 'circle',
    defaultUnit: 'feet',
    defaultLength: null,
    defaultWidth: null,
    defaultDiameter: 4,
    defaultThicknessInches: 4,
    exampleEquipmentEnabled: true,
    exampleEquipmentLength: null,
    exampleEquipmentWidth: null,
    exampleEquipmentDiameter: 2.5,
    illustrativeNote:
      'Illustrative example only — circular pads suit pedestals, round tanks, or cylinders when specified in project plans.',
  },
  custom: {
    id: 'custom',
    label: 'Custom Pad',
    shortLabel: 'Custom',
    defaultShape: 'rectangle',
    defaultUnit: 'feet',
    defaultLength: 4,
    defaultWidth: 4,
    defaultDiameter: null,
    defaultThicknessInches: 4,
    exampleEquipmentEnabled: false,
    exampleEquipmentLength: null,
    exampleEquipmentWidth: null,
    exampleEquipmentDiameter: null,
    illustrativeNote:
      'Custom user-entered dimensions. Verify thickness, sub-base, and reinforcement against your drawings or equipment manual.',
  },
};

export interface PadBagProductSpec {
  id: PadBagSize;
  label: string;
  weightLbs: number | null;
  defaultYieldCuFt: number | null;
  sourceNote: string;
}

/**
 * Standard published US dry-mix concrete bag reference yields.
 * Yields vary by mix design (standard vs high-strength vs fast-setting) and water addition;
 * users can override yield directly or use Custom mode with the printed bag label value.
 */
export const PAD_BAG_PRODUCTS: Record<PadBagSize, PadBagProductSpec> = {
  '40lb': {
    id: '40lb',
    label: '40-lb Bag',
    weightLbs: 40,
    defaultYieldCuFt: 0.3,
    sourceNote: 'Typical US 40-lb pre-mixed concrete bag reference (~0.30 ft³); verify printed bag yield.',
  },
  '50lb': {
    id: '50lb',
    label: '50-lb Bag',
    weightLbs: 50,
    defaultYieldCuFt: 0.375,
    sourceNote: 'Typical US 50-lb pre-mixed concrete bag reference (~0.375 ft³); verify printed bag yield.',
  },
  '60lb': {
    id: '60lb',
    label: '60-lb Bag',
    weightLbs: 60,
    defaultYieldCuFt: 0.45,
    sourceNote: 'Typical US 60-lb pre-mixed concrete bag reference (~0.45 ft³); verify printed bag yield.',
  },
  '80lb': {
    id: '80lb',
    label: '80-lb Bag',
    weightLbs: 80,
    defaultYieldCuFt: 0.6,
    sourceNote: 'Typical US 80-lb pre-mixed concrete bag reference (~0.60 ft³); verify printed bag yield.',
  },
  custom: {
    id: 'custom',
    label: 'Custom Bag',
    weightLbs: null,
    defaultYieldCuFt: null,
    sourceNote: 'Enter the exact weight and yield (cu ft/bag) printed on your bag datasheet.',
  },
};

export interface PadEntryInput {
  id: string;
  name: string;
  useCase: PadUseCase;
  shape: PadShape;
  unit: PadLengthUnit;
  length: number | null;
  width: number | null;
  diameter: number | null;
  thicknessUnit: PadThicknessUnit;
  thickness: number | null;
  quantity: number | null;
  /** Length of perimeter NOT requiring formwork (e.g., against existing wall), in `unit`, per pad */
  unformedEdgeLength: number | null;
  /** Optional thickened edge modeled strictly BELOW the uniform slab bottom (zero overlap) */
  thickenedEdgeEnabled: boolean;
  /** Added depth below uniform slab bottom, in `thicknessUnit` */
  thickenedEdgeDepthBelowSlab: number | null;
  /** Width of edge beam inward from perimeter, in `thicknessUnit` */
  thickenedEdgeWidth: number | null;
  thickenedEdgePerimeterMode: 'full' | 'custom';
  /** Custom run length of thickened edge per pad, in `unit` */
  thickenedEdgeCustomLength: number | null;
  /** Optional equipment footprint for border clearance readout only (never auto-sizes pad) */
  equipmentEnabled: boolean;
  equipmentShape?: PadShape;
  equipmentLength: number | null;
  equipmentWidth: number | null;
  equipmentDiameter: number | null;
}

export interface ConcretePadSupplierRules {
  minOrderYards: number | null;
  orderIncrementYards: number | null;
  shortLoadThresholdYards: number | null;
  truckCapacityYards: number | null;
}

export interface ConcretePadSitePrepInput {
  prepDepthUnit: PadThicknessUnit;
  baseEnabled: boolean;
  baseDepth: number | null;
  baseOverhangPerSide: number | null; // in `prepDepthUnit`
  baseCompactionPercent: number; // loose-to-compacted extra order % (separate from concrete waste)
  baseDensityLbsPerCuYd: number; // editable density
  excavationEnabled: boolean;
  excavationDepth: number | null; // separate from slab+base
  soilSwellPercent: number; // optional disposal swell %
  formworkOverrideLinFt: number | null; // overrides geometry-derived exposed perimeter
  vaporBarrierEnabled: boolean;
  vaporBarrierWastePercent: number;
  rebarEnabled: boolean;
  rebarUserQuantitySqFt: number | null; // user-specified area/mesh or bars count — never design advice
  anchorBoltsEnabled: boolean;
  anchorBoltCount: number | null; // user-specified count from equipment manual
}

export interface ConcretePadCostInput {
  pricingMode: PadPricingMode;
  preferredProcurement: PadProcurementChoice;
  // Ready-mix
  readyMixRate: number | null;
  readyMixRateUnit: PadReadyMixRateUnit;
  deliveryFee: number | null;
  shortLoadFee: number | null;
  // Bagged
  bagPricePerBag: number | null;
  bagDeliveryFee: number | null;
  // Site prep materials
  baseRate: number | null;
  baseRateUnit: PadBaseRateUnit;
  baseDeliveryFee: number | null;
  formworkMaterialRate: number | null;
  formworkRateUnit: PadFormworkRateUnit;
  vaporBarrierRatePerSqFt: number | null;
  rebarMaterialCost: number | null; // total flat user-entered material cost
  anchorBoltUnitPrice: number | null;
  // Handling / rentals / labor / disposal
  handlingFee: number | null;
  excavationAndGradingCost: number | null; // flat or total
  disposalRatePerCuYd: number | null;
  baseCompactionLaborCost: number | null;
  formworkLaborRate: number | null;
  formworkLaborRateUnit: PadFormworkRateUnit;
  rebarLaborCost: number | null;
  pumpOrEquipmentRental: number | null;
  placementAndFinishLaborPerSqFt: number | null;
  // Turnkey all-in quote mode (prevents double counting)
  turnkeyQuoteType: 'per_sq_ft' | 'flat';
  turnkeyRatePerSqFt: number | null;
  turnkeyFlatTotal: number | null;
  // Markups
  salesTaxPercent: number | null;
  contingencyPercent: number | null;
}

export interface ConcretePadInput {
  pads: PadEntryInput[];
  wastePercent: number;
  bagSize: PadBagSize;
  /** Overrides product default yield for any bag size, or supplies yield for 'custom' */
  bagYieldOverrideCuFt: number | null;
  /** Supplies bag mass for 'custom' bag size */
  customBagWeightLbs: number | null;
  /** Reference wet concrete density for poured weight estimate (lb/ft³) */
  concreteDensityLbsPerCuFt: number;
  supplier: ConcretePadSupplierRules;
  sitePrep: ConcretePadSitePrepInput;
  costs: ConcretePadCostInput;
}

export interface PadClearanceResult {
  applicable: boolean;
  exceedsPad: boolean;
  /** Side clearances in inches (for rectangle pads or rectangular clearance display) */
  lengthSideInches: number | null;
  widthSideInches: number | null;
  /** Radial clearance in inches (for circular pad + circular/rect equipment) */
  radialInches: number | null;
  summary: string;
}

export interface PadEntryResult {
  id: string;
  name: string;
  useCase: PadUseCase;
  shape: PadShape;
  quantity: number;
  lengthFt: number | null;
  widthFt: number | null;
  diameterFt: number | null;
  thicknessInches: number;
  thicknessFt: number;
  areaSqFtPerPad: number;
  totalAreaSqFt: number;
  grossPerimeterFtPerPad: number;
  exposedPerimeterFtPerPad: number;
  totalExposedPerimeterFt: number;
  slabNetCuFtPerPad: number;
  thickenedEdgeAreaSqFtPerPad: number;
  thickenedEdgeCuFtPerPad: number;
  netCuFtPerPad: number;
  totalNetCuFt: number;
  totalNetCuYd: number;
  totalNetCuM: number;
  clearance: PadClearanceResult | null;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface BagEstimateResult {
  available: boolean;
  bagSize: PadBagSize;
  bagLabel: string;
  weightLbsPerBag: number | null;
  yieldCuFtPerBag: number | null;
  isCustomYield: boolean;
  sourceNote: string;
  exactBags: number | null;
  bagCount: number | null;
  totalBagVolumeCuFt: number | null;
  leftoverCuFt: number | null;
  dryBagWeightLbs: number | null;
  dryBagWeightKg: number | null;
  unavailableReason: string | null;
}

export interface ProcurementComparisonResult {
  baggedComplete: boolean;
  baggedMaterialCost: number | null;
  baggedDeliveryCost: number | null;
  baggedTotalCost: number | null;
  baggedMissing: string[];
  readyMixComplete: boolean;
  readyMixMaterialCost: number | null;
  readyMixDeliveryCost: number | null;
  readyMixShortLoadCost: number | null;
  readyMixTotalCost: number | null;
  readyMixMissing: string[];
  readyMixFeeNote: string | null;
  comparable: boolean;
  lowerOption: 'bagged' | 'ready_mix' | 'tie' | null;
  savingsAmount: number | null;
}

export interface CostLineItem {
  key: string;
  label: string;
  category: 'material' | 'delivery' | 'labor_and_site' | 'turnkey' | 'markup';
  quantityLabel: string;
  unitRateLabel: string;
  amount: number;
  includedInTurnkey?: boolean;
}

export interface ConcretePadResult {
  valid: boolean;
  validationErrors: string[];
  validationWarnings: string[];
  padResults: PadEntryResult[];
  // Totals
  totalPadCount: number;
  totalAreaSqFt: number;
  totalAreaSqM: number;
  totalGrossPerimeterFt: number;
  totalExposedPerimeterFt: number;
  totalSlabNetCuFt: number;
  totalThickenedEdgeCuFt: number;
  netCuFt: number;
  netCuYd: number;
  netCuM: number;
  wastePercent: number;
  wasteCuFt: number;
  wasteCuYd: number;
  orderTargetCuFt: number;
  orderTargetCuYd: number;
  orderTargetCuM: number;
  // Supplier billing
  supplierRoundingApplied: boolean;
  minimumOrderApplied: boolean;
  billedCuYd: number;
  billedCuM: number;
  minimumPaddingCuYd: number;
  shortLoadApplied: boolean;
  truckloadsNeeded: number | null;
  // Wet poured concrete weight (distinct from dry bag weight)
  concreteDensityLbsPerCuFt: number;
  wetNetWeightLbs: number;
  wetOrderWeightLbs: number;
  wetOrderWeightTons: number;
  wetOrderWeightKg: number;
  // Bagged concrete
  bags: BagEstimateResult;
  // Independent site-prep quantities
  sitePrep: {
    baseEnabled: boolean;
    baseFootprintSqFt: number;
    baseDepthInches: number;
    baseCompactedCuFt: number;
    baseCompactedCuYd: number;
    baseCompactionPercent: number;
    baseLooseOrderCuYd: number;
    baseEstimatedTons: number;
    baseEstimatedTonnes: number;
    excavationEnabled: boolean;
    excavationDepthInches: number;
    excavationBankCuYd: number;
    soilSwellPercent: number;
    disposalLooseCuYd: number;
    formworkLinFt: number;
    formworkLinM: number;
    formworkIsOverridden: boolean;
    vaporBarrierEnabled: boolean;
    vaporBarrierSqFt: number;
    rebarEnabled: boolean;
    rebarUserQuantitySqFt: number;
    anchorBoltsEnabled: boolean;
    anchorBoltCount: number;
  };
  // Procurement comparison
  procurement: ProcurementComparisonResult;
  // Costs
  costs: {
    hasAnyPrice: boolean;
    pricingMode: PadPricingMode;
    preferredProcurement: PadProcurementChoice;
    lineItems: CostLineItem[];
    materialOnlyTotal: number | null;
    deliveredMaterialTotal: number | null;
    subtotalBeforeMarkups: number | null;
    taxAmount: number | null;
    contingencyAmount: number | null;
    installedTotal: number | null;
    materialCostPerSqFt: number | null;
    deliveredCostPerSqFt: number | null;
    installedCostPerSqFt: number | null;
    missingPriceKeys: string[];
    scopeLabel: string;
  };
}

function thicknessToInches(val: number, unit: PadThicknessUnit): number {
  return unit === 'centimeters' ? val * INCHES_PER_CM : val;
}

function thicknessToFeet(val: number, unit: PadThicknessUnit): number {
  return thicknessToInches(val, unit) / 12;
}

function isPositiveFinite(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function isNonNegativeFinite(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function normalizeReadyMixRatePerCuYd(rate: number, unit: PadReadyMixRateUnit): number {
  return unit === 'per_cu_m' ? rate * CUBIC_METERS_PER_CUBIC_YARD : rate;
}

function normalizeBaseTotal(
  rate: number,
  unit: PadBaseRateUnit,
  looseCuYd: number,
  tons: number,
  tonnes: number
): number {
  switch (unit) {
    case 'per_cu_yd':
      return rate * looseCuYd;
    case 'per_ton':
      return rate * tons;
    case 'per_tonne':
      return rate * tonnes;
  }
}

function normalizeFormworkTotal(rate: number, unit: PadFormworkRateUnit, linFt: number): number {
  return unit === 'per_lin_m' ? rate * (linFt / FEET_PER_METER) : rate * linFt;
}

function fmtIn(inches: number): string {
  const abs = Math.abs(inches);
  return `${inches < 0 ? '-' : ''}${abs.toFixed(1)} in`;
}

export function createDefaultPadEntry(
  id: string,
  useCase: PadUseCase = 'ac_heat_pump',
  name?: string
): PadEntryInput {
  const preset = PAD_PRESETS[useCase];
  return {
    id,
    name: name ?? preset.label,
    useCase,
    shape: preset.defaultShape,
    unit: preset.defaultUnit,
    length: preset.defaultLength,
    width: preset.defaultWidth,
    diameter: preset.defaultDiameter,
    thicknessUnit: 'inches',
    thickness: preset.defaultThicknessInches,
    quantity: 1,
    unformedEdgeLength: null,
    thickenedEdgeEnabled: false,
    thickenedEdgeDepthBelowSlab: null,
    thickenedEdgeWidth: null,
    thickenedEdgePerimeterMode: 'full',
    thickenedEdgeCustomLength: null,
    equipmentEnabled: preset.exampleEquipmentEnabled,
    equipmentShape: preset.defaultShape,
    equipmentLength: preset.exampleEquipmentLength,
    equipmentWidth: preset.exampleEquipmentWidth,
    equipmentDiameter: preset.exampleEquipmentDiameter,
  };
}

export function createDefaultConcretePadInput(): ConcretePadInput {
  return {
    pads: [createDefaultPadEntry('pad-1', 'ac_heat_pump', 'AC / Heat Pump Pad')],
    wastePercent: 10,
    bagSize: '80lb',
    bagYieldOverrideCuFt: null,
    customBagWeightLbs: null,
    concreteDensityLbsPerCuFt: DEFAULT_CONCRETE_DENSITY_LBS_PER_CU_FT,
    supplier: {
      minOrderYards: null,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: null,
      truckCapacityYards: DEFAULT_TRUCK_CAPACITY_CU_YD,
    },
    sitePrep: {
      prepDepthUnit: 'inches',
      baseEnabled: false,
      baseDepth: 4,
      baseOverhangPerSide: 0,
      baseCompactionPercent: 15,
      baseDensityLbsPerCuYd: DEFAULT_BASE_DENSITY_LBS_PER_CU_YD,
      excavationEnabled: false,
      excavationDepth: 8,
      soilSwellPercent: 0,
      formworkOverrideLinFt: null,
      vaporBarrierEnabled: false,
      vaporBarrierWastePercent: 10,
      rebarEnabled: false,
      rebarUserQuantitySqFt: null,
      anchorBoltsEnabled: false,
      anchorBoltCount: null,
    },
    costs: {
      pricingMode: 'itemized',
      preferredProcurement: 'ready_mix',
      readyMixRate: null,
      readyMixRateUnit: 'per_cu_yd',
      deliveryFee: null,
      shortLoadFee: null,
      bagPricePerBag: null,
      bagDeliveryFee: null,
      baseRate: null,
      baseRateUnit: 'per_ton',
      baseDeliveryFee: null,
      formworkMaterialRate: null,
      formworkRateUnit: 'per_lin_ft',
      vaporBarrierRatePerSqFt: null,
      rebarMaterialCost: null,
      anchorBoltUnitPrice: null,
      handlingFee: null,
      excavationAndGradingCost: null,
      disposalRatePerCuYd: null,
      baseCompactionLaborCost: null,
      formworkLaborRate: null,
      formworkLaborRateUnit: 'per_lin_ft',
      rebarLaborCost: null,
      pumpOrEquipmentRental: null,
      placementAndFinishLaborPerSqFt: null,
      turnkeyQuoteType: 'per_sq_ft',
      turnkeyRatePerSqFt: null,
      turnkeyFlatTotal: null,
      salesTaxPercent: null,
      contingencyPercent: null,
    },
  };
}

function computeClearance(
  pad: PadEntryInput,
  lengthFt: number | null,
  widthFt: number | null,
  diameterFt: number | null
): PadClearanceResult | null {
  if (!pad.equipmentEnabled) return null;
  const eqShape = pad.equipmentShape ?? pad.shape;

  if (pad.shape === 'rectangle' && lengthFt !== null && widthFt !== null) {
    if (eqShape === 'rectangle') {
      if (!isPositiveFinite(pad.equipmentLength) || !isPositiveFinite(pad.equipmentWidth)) {
        return null;
      }
      const eqLFt = toFeet(pad.equipmentLength, pad.unit);
      const eqWFt = toFeet(pad.equipmentWidth, pad.unit);
      const lenSideIn = ((lengthFt - eqLFt) / 2) * 12;
      const widSideIn = ((widthFt - eqWFt) / 2) * 12;
      const exceeds = lenSideIn < -EPSILON || widSideIn < -EPSILON;
      return {
        applicable: true,
        exceedsPad: exceeds,
        lengthSideInches: lenSideIn,
        widthSideInches: widSideIn,
        radialInches: null,
        summary: exceeds
          ? `Equipment exceeds pad edge (${fmtIn(lenSideIn)} length side, ${fmtIn(widSideIn)} width side).`
          : `${fmtIn(lenSideIn)} border each end · ${fmtIn(widSideIn)} border each side`,
      };
    }
    if (!isPositiveFinite(pad.equipmentDiameter)) return null;
    const eqDFt = toFeet(pad.equipmentDiameter, pad.unit);
    const lenSideIn = ((lengthFt - eqDFt) / 2) * 12;
    const widSideIn = ((widthFt - eqDFt) / 2) * 12;
    const exceeds = lenSideIn < -EPSILON || widSideIn < -EPSILON;
    return {
      applicable: true,
      exceedsPad: exceeds,
      lengthSideInches: lenSideIn,
      widthSideInches: widSideIn,
      radialInches: null,
      summary: exceeds
        ? `Round equipment exceeds pad edge (${fmtIn(lenSideIn)} × ${fmtIn(widSideIn)}).`
        : `${fmtIn(lenSideIn)} end border · ${fmtIn(widSideIn)} side border`,
    };
  }

  if (pad.shape === 'circle' && diameterFt !== null) {
    const padRadiusFt = diameterFt / 2;
    if (eqShape === 'circle') {
      if (!isPositiveFinite(pad.equipmentDiameter)) return null;
      const eqRadiusFt = toFeet(pad.equipmentDiameter, pad.unit) / 2;
      const radialIn = (padRadiusFt - eqRadiusFt) * 12;
      const exceeds = radialIn < -EPSILON;
      return {
        applicable: true,
        exceedsPad: exceeds,
        lengthSideInches: null,
        widthSideInches: null,
        radialInches: radialIn,
        summary: exceeds
          ? `Equipment diameter exceeds pad by ${fmtIn(Math.abs(radialIn) * 2)}.`
          : `${fmtIn(radialIn)} radial border around equipment`,
      };
    }
    if (!isPositiveFinite(pad.equipmentLength) || !isPositiveFinite(pad.equipmentWidth)) {
      return null;
    }
    const eqLFt = toFeet(pad.equipmentLength, pad.unit);
    const eqWFt = toFeet(pad.equipmentWidth, pad.unit);
    const cornerRadiusFt = Math.hypot(eqLFt / 2, eqWFt / 2);
    const radialIn = (padRadiusFt - cornerRadiusFt) * 12;
    const exceeds = radialIn < -EPSILON;
    return {
      applicable: true,
      exceedsPad: exceeds,
      lengthSideInches: null,
      widthSideInches: null,
      radialInches: radialIn,
      summary: exceeds
        ? `Equipment corners extend past circular pad (${fmtIn(radialIn)} corner clearance).`
        : `${fmtIn(radialIn)} clearance from equipment corners to edge`,
    };
  }

  return null;
}

export function calculateConcretePads(input: ConcretePadInput): ConcretePadResult {
  const validationErrors: string[] = [];
  const validationWarnings: string[] = [];

  if (!input.pads.length) {
    validationErrors.push('Add at least one concrete pad to calculate quantities.');
  }

  if (!isNonNegativeFinite(input.wastePercent) || input.wastePercent > 100) {
    validationErrors.push('Waste allowance must be between 0% and 100%.');
  } else if (input.wastePercent > 30) {
    validationWarnings.push(
      `Waste allowance (${input.wastePercent}%) is unusually high — confirm before ordering.`
    );
  }
  const wastePercent = isNonNegativeFinite(input.wastePercent)
    ? Math.min(input.wastePercent, 100)
    : 0;

  if (!isPositiveFinite(input.concreteDensityLbsPerCuFt)) {
    validationErrors.push('Concrete reference density must be greater than zero.');
  }
  const concreteDensity = isPositiveFinite(input.concreteDensityLbsPerCuFt)
    ? input.concreteDensityLbsPerCuFt
    : DEFAULT_CONCRETE_DENSITY_LBS_PER_CU_FT;

  // Evaluate each pad
  const padResults: PadEntryResult[] = input.pads.map((pad, idx) => {
    const label = pad.name.trim() || `Pad ${idx + 1}`;
    const errors: string[] = [];
    const warnings: string[] = [];

    const qtyValid =
      isPositiveFinite(pad.quantity) && Number.isInteger(pad.quantity) && pad.quantity >= 1;
    if (!qtyValid) {
      errors.push(`${label}: Quantity must be a whole number of 1 or more.`);
    }
    const quantity = qtyValid ? (pad.quantity as number) : 0;

    if (!isPositiveFinite(pad.thickness)) {
      errors.push(`${label}: Thickness must be greater than zero.`);
    }
    const thicknessInches = isPositiveFinite(pad.thickness)
      ? thicknessToInches(pad.thickness, pad.thicknessUnit)
      : 0;
    const thicknessFt = thicknessInches / 12;

    let lengthFt: number | null = null;
    let widthFt: number | null = null;
    let diameterFt: number | null = null;
    let areaSqFtPerPad = 0;
    let grossPerimeterFtPerPad = 0;

    if (pad.shape === 'rectangle') {
      if (!isPositiveFinite(pad.length)) {
        errors.push(`${label}: Length must be greater than zero.`);
      }
      if (!isPositiveFinite(pad.width)) {
        errors.push(`${label}: Width must be greater than zero.`);
      }
      if (isPositiveFinite(pad.length) && isPositiveFinite(pad.width)) {
        lengthFt = toFeet(pad.length, pad.unit);
        widthFt = toFeet(pad.width, pad.unit);
        areaSqFtPerPad = lengthFt * widthFt;
        grossPerimeterFtPerPad = 2 * (lengthFt + widthFt);
      }
    } else {
      if (!isPositiveFinite(pad.diameter)) {
        errors.push(`${label}: Diameter must be greater than zero.`);
      }
      if (isPositiveFinite(pad.diameter)) {
        diameterFt = toFeet(pad.diameter, pad.unit);
        const radiusFt = diameterFt / 2;
        areaSqFtPerPad = Math.PI * radiusFt * radiusFt;
        grossPerimeterFtPerPad = Math.PI * diameterFt;
      }
    }

    // Unformed edge deduction (shared/existing wall)
    let unformedFt = 0;
    if (pad.unformedEdgeLength !== null && pad.unformedEdgeLength !== undefined) {
      if (!isNonNegativeFinite(pad.unformedEdgeLength)) {
        errors.push(`${label}: Unformed edge length cannot be negative.`);
      } else {
        unformedFt = toFeet(pad.unformedEdgeLength, pad.unit);
        if (grossPerimeterFtPerPad > 0 && unformedFt > grossPerimeterFtPerPad + EPSILON) {
          warnings.push(
            `${label}: Unformed edge deduction exceeds pad perimeter; exposed formwork clamped to 0.`
          );
          unformedFt = grossPerimeterFtPerPad;
        }
      }
    }
    const exposedPerimeterFtPerPad = Math.max(0, grossPerimeterFtPerPad - unformedFt);

    // Non-overlapping thickened edge modeled strictly BELOW the uniform slab bottom
    let thickenedEdgeAreaSqFtPerPad = 0;
    let thickenedEdgeCuFtPerPad = 0;
    if (pad.thickenedEdgeEnabled && areaSqFtPerPad > 0) {
      if (
        !isPositiveFinite(pad.thickenedEdgeDepthBelowSlab) ||
        !isPositiveFinite(pad.thickenedEdgeWidth)
      ) {
        errors.push(
          `${label}: Enter positive values for thickened edge added depth and width (or turn it off).`
        );
      } else {
        const extraDepthFt = thicknessToFeet(pad.thickenedEdgeDepthBelowSlab, pad.thicknessUnit);
        const edgeWidthFt = thicknessToFeet(pad.thickenedEdgeWidth, pad.thicknessUnit);

        if (pad.thickenedEdgePerimeterMode === 'full') {
          if (pad.shape === 'rectangle' && lengthFt !== null && widthFt !== null) {
            const innerL = Math.max(0, lengthFt - 2 * edgeWidthFt);
            const innerW = Math.max(0, widthFt - 2 * edgeWidthFt);
            if (innerL === 0 || innerW === 0) {
              warnings.push(
                `${label}: Thickened edge width covers the entire pad footprint; volume capped at full pad area × added depth.`
              );
            }
            thickenedEdgeAreaSqFtPerPad = areaSqFtPerPad - innerL * innerW;
          } else if (pad.shape === 'circle' && diameterFt !== null) {
            const outerR = diameterFt / 2;
            const innerR = Math.max(0, outerR - edgeWidthFt);
            if (innerR === 0) {
              warnings.push(
                `${label}: Thickened edge width covers the full circle radius; volume capped at full pad area × added depth.`
              );
            }
            thickenedEdgeAreaSqFtPerPad = Math.PI * (outerR * outerR - innerR * innerR);
          }
        } else {
          if (!isPositiveFinite(pad.thickenedEdgeCustomLength)) {
            errors.push(`${label}: Enter a positive custom thickened edge length.`);
          } else {
            const edgeLenFt = toFeet(pad.thickenedEdgeCustomLength, pad.unit);
            if (edgeLenFt > grossPerimeterFtPerPad + EPSILON) {
              warnings.push(
                `${label}: Custom thickened edge length exceeds the pad perimeter.`
              );
            }
            thickenedEdgeAreaSqFtPerPad = edgeLenFt * edgeWidthFt;
            if (thickenedEdgeAreaSqFtPerPad > areaSqFtPerPad + EPSILON) {
              warnings.push(
                `${label}: Custom thickened edge footprint exceeds total pad area — verify edge length and width.`
              );
            }
          }
        }
        thickenedEdgeCuFtPerPad = thickenedEdgeAreaSqFtPerPad * extraDepthFt;
      }
    }

    const clearance = computeClearance(pad, lengthFt, widthFt, diameterFt);
    if (clearance?.exceedsPad) {
      warnings.push(`${label}: ${clearance.summary}`);
    }

    const valid = errors.length === 0;
    const slabNetCuFtPerPad = valid ? areaSqFtPerPad * thicknessFt : 0;
    const netCuFtPerPad = valid ? slabNetCuFtPerPad + thickenedEdgeCuFtPerPad : 0;
    const totalAreaSqFt = valid ? areaSqFtPerPad * quantity : 0;
    const totalExposedPerimeterFt = valid ? exposedPerimeterFtPerPad * quantity : 0;
    const totalNetCuFt = valid ? netCuFtPerPad * quantity : 0;
    const totalNetCuYd = totalNetCuFt / CUBIC_FEET_PER_CUBIC_YARD;
    const totalNetCuM = totalNetCuYd * CUBIC_METERS_PER_CUBIC_YARD;

    errors.forEach((e) => validationErrors.push(e));
    warnings.forEach((w) => validationWarnings.push(w));

    return {
      id: pad.id,
      name: label,
      useCase: pad.useCase,
      shape: pad.shape,
      quantity,
      lengthFt,
      widthFt,
      diameterFt,
      thicknessInches,
      thicknessFt,
      areaSqFtPerPad: valid ? areaSqFtPerPad : 0,
      totalAreaSqFt,
      grossPerimeterFtPerPad: valid ? grossPerimeterFtPerPad : 0,
      exposedPerimeterFtPerPad: valid ? exposedPerimeterFtPerPad : 0,
      totalExposedPerimeterFt,
      slabNetCuFtPerPad,
      thickenedEdgeAreaSqFtPerPad: valid ? thickenedEdgeAreaSqFtPerPad : 0,
      thickenedEdgeCuFtPerPad: valid ? thickenedEdgeCuFtPerPad : 0,
      netCuFtPerPad,
      totalNetCuFt,
      totalNetCuYd,
      totalNetCuM,
      clearance,
      valid,
      errors,
      warnings,
    };
  });

  // Aggregate valid geometry totals
  const totalPadCount = padResults.reduce((sum, p) => sum + (p.valid ? p.quantity : 0), 0);
  const totalAreaSqFt = padResults.reduce((sum, p) => sum + p.totalAreaSqFt, 0);
  const totalAreaSqM = totalAreaSqFt / (FEET_PER_METER * FEET_PER_METER);
  const totalGrossPerimeterFt = padResults.reduce(
    (sum, p) => sum + (p.valid ? p.grossPerimeterFtPerPad * p.quantity : 0),
    0
  );
  const totalExposedPerimeterFt = padResults.reduce((sum, p) => sum + p.totalExposedPerimeterFt, 0);
  const totalSlabNetCuFt = padResults.reduce(
    (sum, p) => sum + (p.valid ? p.slabNetCuFtPerPad * p.quantity : 0),
    0
  );
  const totalThickenedEdgeCuFt = padResults.reduce(
    (sum, p) => sum + (p.valid ? p.thickenedEdgeCuFtPerPad * p.quantity : 0),
    0
  );
  const netCuFt = totalSlabNetCuFt + totalThickenedEdgeCuFt;
  const netCuYd = netCuFt / CUBIC_FEET_PER_CUBIC_YARD;
  const netCuM = netCuYd * CUBIC_METERS_PER_CUBIC_YARD;

  // Separate waste allowance
  const wasteCuFt = netCuFt * (wastePercent / 100);
  const wasteCuYd = wasteCuFt / CUBIC_FEET_PER_CUBIC_YARD;
  const orderTargetCuFt = netCuFt + wasteCuFt;
  const orderTargetCuYd = orderTargetCuFt / CUBIC_FEET_PER_CUBIC_YARD;
  const orderTargetCuM = orderTargetCuYd * CUBIC_METERS_PER_CUBIC_YARD;

  // Explicit supplier billing rules (never silent generic rounding)
  const { minOrderYards, orderIncrementYards, shortLoadThresholdYards, truckCapacityYards } =
    input.supplier;
  const hasMinOrder = isPositiveFinite(minOrderYards);
  const hasIncrement = isPositiveFinite(orderIncrementYards);
  const afterMinCuYd =
    orderTargetCuYd > 0 && hasMinOrder ? Math.max(orderTargetCuYd, minOrderYards) : orderTargetCuYd;
  const minimumOrderApplied = orderTargetCuYd > 0 && hasMinOrder && minOrderYards > orderTargetCuYd + EPSILON;
  const billedCuYd =
    afterMinCuYd > 0 && hasIncrement
      ? Math.ceil(afterMinCuYd / orderIncrementYards - EPSILON) * orderIncrementYards
      : afterMinCuYd;
  const supplierRoundingApplied =
    afterMinCuYd > 0 && hasIncrement && billedCuYd > afterMinCuYd + EPSILON;
  const billedCuM = billedCuYd * CUBIC_METERS_PER_CUBIC_YARD;
  const minimumPaddingCuYd = Math.max(0, billedCuYd - orderTargetCuYd);
  const shortLoadApplied =
    billedCuYd > 0 &&
    isPositiveFinite(shortLoadThresholdYards) &&
    billedCuYd < shortLoadThresholdYards - EPSILON;
  const truckloadsNeeded =
    billedCuYd > 0 && isPositiveFinite(truckCapacityYards)
      ? Math.ceil(billedCuYd / truckCapacityYards - EPSILON)
      : null;

  // Wet poured concrete weight (explicit density, distinct from dry bag mass)
  const wetNetWeightLbs = netCuFt * concreteDensity;
  const wetOrderWeightLbs = orderTargetCuFt * concreteDensity;
  const wetOrderWeightTons = wetOrderWeightLbs / LBS_PER_US_TON;
  const wetOrderWeightKg = wetOrderWeightLbs * KG_PER_LB;

  // Bagged concrete calculation (product-specific or user-entered yield ONLY)
  const bagProduct = PAD_BAG_PRODUCTS[input.bagSize];
  const isCustomYield =
    input.bagSize === 'custom' || isPositiveFinite(input.bagYieldOverrideCuFt);
  const yieldCuFtPerBag = isPositiveFinite(input.bagYieldOverrideCuFt)
    ? input.bagYieldOverrideCuFt
    : bagProduct.defaultYieldCuFt;
  const weightLbsPerBag =
    input.bagSize === 'custom'
      ? isPositiveFinite(input.customBagWeightLbs)
        ? input.customBagWeightLbs
        : null
      : bagProduct.weightLbs;

  let bags: BagEstimateResult;
  if (orderTargetCuFt > 0 && isPositiveFinite(yieldCuFtPerBag)) {
    const exactBags = orderTargetCuFt / yieldCuFtPerBag;
    const bagCount = Math.ceil(exactBags - EPSILON);
    const totalBagVolumeCuFt = bagCount * yieldCuFtPerBag;
    const leftoverCuFt = Math.max(0, totalBagVolumeCuFt - orderTargetCuFt);
    const dryBagWeightLbs = weightLbsPerBag !== null ? bagCount * weightLbsPerBag : null;
    bags = {
      available: true,
      bagSize: input.bagSize,
      bagLabel:
        input.bagSize === 'custom'
          ? weightLbsPerBag
            ? `Custom ${weightLbsPerBag}-lb Bag`
            : 'Custom Bag'
          : bagProduct.label,
      weightLbsPerBag,
      yieldCuFtPerBag,
      isCustomYield,
      sourceNote: isCustomYield
        ? 'Using user-entered bag yield override.'
        : bagProduct.sourceNote,
      exactBags,
      bagCount,
      totalBagVolumeCuFt,
      leftoverCuFt,
      dryBagWeightLbs,
      dryBagWeightKg: dryBagWeightLbs !== null ? dryBagWeightLbs * KG_PER_LB : null,
      unavailableReason: null,
    };
  } else {
    bags = {
      available: false,
      bagSize: input.bagSize,
      bagLabel: bagProduct.label,
      weightLbsPerBag,
      yieldCuFtPerBag: isPositiveFinite(yieldCuFtPerBag) ? yieldCuFtPerBag : null,
      isCustomYield,
      sourceNote: bagProduct.sourceNote,
      exactBags: null,
      bagCount: null,
      totalBagVolumeCuFt: null,
      leftoverCuFt: null,
      dryBagWeightLbs: null,
      dryBagWeightKg: null,
      unavailableReason:
        orderTargetCuFt <= 0
          ? 'Enter valid pad dimensions to calculate bag counts.'
          : 'Enter bag yield (cu ft per bag) from the product label to compute bag counts.',
    };
  }

  // Independent site preparation quantities
  const sp = input.sitePrep;
  const overhangFt = isNonNegativeFinite(sp.baseOverhangPerSide)
    ? thicknessToFeet(sp.baseOverhangPerSide, sp.prepDepthUnit)
    : 0;

  let baseFootprintSqFt = 0;
  padResults.forEach((p) => {
    if (!p.valid) return;
    if (overhangFt <= 0) {
      baseFootprintSqFt += p.totalAreaSqFt;
    } else if (p.shape === 'rectangle' && p.lengthFt !== null && p.widthFt !== null) {
      baseFootprintSqFt += (p.lengthFt + 2 * overhangFt) * (p.widthFt + 2 * overhangFt) * p.quantity;
    } else if (p.shape === 'circle' && p.diameterFt !== null) {
      const r = p.diameterFt / 2 + overhangFt;
      baseFootprintSqFt += Math.PI * r * r * p.quantity;
    }
  });

  const baseDepthInches =
    sp.baseEnabled && isPositiveFinite(sp.baseDepth)
      ? thicknessToInches(sp.baseDepth, sp.prepDepthUnit)
      : 0;
  if (sp.baseEnabled && !isPositiveFinite(sp.baseDepth)) {
    validationWarnings.push('Sub-base is enabled, but base depth is blank or zero.');
  }
  const baseCompactedCuFt = sp.baseEnabled ? baseFootprintSqFt * (baseDepthInches / 12) : 0;
  const baseCompactedCuYd = baseCompactedCuFt / CUBIC_FEET_PER_CUBIC_YARD;
  const baseCompactionPercent = isNonNegativeFinite(sp.baseCompactionPercent)
    ? sp.baseCompactionPercent
    : 0;
  const baseLooseOrderCuYd = baseCompactedCuYd * (1 + baseCompactionPercent / 100);
  if (sp.baseEnabled && !isPositiveFinite(sp.baseDensityLbsPerCuYd)) {
    validationWarnings.push(
      `Sub-base density invalid — using ${DEFAULT_BASE_DENSITY_LBS_PER_CU_YD.toLocaleString('en-US')} lb/yd³ reference.`
    );
  }
  const baseDensity = isPositiveFinite(sp.baseDensityLbsPerCuYd)
    ? sp.baseDensityLbsPerCuYd
    : DEFAULT_BASE_DENSITY_LBS_PER_CU_YD;
  const baseEstimatedTons = (baseLooseOrderCuYd * baseDensity) / LBS_PER_US_TON;
  const baseEstimatedTonnes = (baseLooseOrderCuYd * baseDensity) / LBS_PER_METRIC_TONNE;

  const excavationDepthInches =
    sp.excavationEnabled && isPositiveFinite(sp.excavationDepth)
      ? thicknessToInches(sp.excavationDepth, sp.prepDepthUnit)
      : 0;
  if (sp.excavationEnabled && !isPositiveFinite(sp.excavationDepth)) {
    validationWarnings.push('Excavation is enabled, but dig depth is blank or zero.');
  }
  const excavationBankCuYd = sp.excavationEnabled
    ? (baseFootprintSqFt * (excavationDepthInches / 12)) / CUBIC_FEET_PER_CUBIC_YARD
    : 0;
  const soilSwellPercent = isNonNegativeFinite(sp.soilSwellPercent) ? sp.soilSwellPercent : 0;
  const disposalLooseCuYd = excavationBankCuYd * (1 + soilSwellPercent / 100);

  const formworkIsOverridden = isNonNegativeFinite(sp.formworkOverrideLinFt);
  const formworkLinFt = formworkIsOverridden
    ? (sp.formworkOverrideLinFt as number)
    : totalExposedPerimeterFt;
  const formworkLinM = formworkLinFt / FEET_PER_METER;

  const vaporBarrierWastePct = isNonNegativeFinite(sp.vaporBarrierWastePercent)
    ? sp.vaporBarrierWastePercent
    : 0;
  const vaporBarrierSqFt = sp.vaporBarrierEnabled
    ? totalAreaSqFt * (1 + vaporBarrierWastePct / 100)
    : 0;

  const rebarUserQuantitySqFt =
    sp.rebarEnabled && isNonNegativeFinite(sp.rebarUserQuantitySqFt)
      ? sp.rebarUserQuantitySqFt
      : 0;

  const anchorBoltCount =
    sp.anchorBoltsEnabled && isNonNegativeFinite(sp.anchorBoltCount)
      ? Math.round(sp.anchorBoltCount)
      : 0;

  // Ready-mix vs Bagged procurement comparison
  const c = input.costs;
  const baggedMissing: string[] = [];
  if (!bags.available || bags.bagCount === null) baggedMissing.push('bag yield');
  if (!isNonNegativeFinite(c.bagPricePerBag)) baggedMissing.push('price per bag');
  const baggedComplete = baggedMissing.length === 0 && bags.bagCount !== null;
  const baggedMaterialCost = baggedComplete
    ? (bags.bagCount as number) * (c.bagPricePerBag as number)
    : null;
  const baggedDeliveryCost = baggedComplete && isNonNegativeFinite(c.bagDeliveryFee)
    ? c.bagDeliveryFee
    : 0;
  const baggedTotalCost =
    baggedComplete && baggedMaterialCost !== null
      ? baggedMaterialCost + baggedDeliveryCost
      : null;

  const readyMixMissing: string[] = [];
  if (billedCuYd <= 0) readyMixMissing.push('pad dimensions');
  if (!isNonNegativeFinite(c.readyMixRate)) readyMixMissing.push('ready-mix price');
  const readyMixComplete = readyMixMissing.length === 0;
  const normalizedReadyMixPerYd = isNonNegativeFinite(c.readyMixRate)
    ? normalizeReadyMixRatePerCuYd(c.readyMixRate, c.readyMixRateUnit)
    : null;
  const readyMixMaterialCost =
    readyMixComplete && normalizedReadyMixPerYd !== null
      ? billedCuYd * normalizedReadyMixPerYd
      : null;
  const readyMixDeliveryCost =
    readyMixComplete && isNonNegativeFinite(c.deliveryFee) ? c.deliveryFee : 0;
  const readyMixShortLoadCost =
    readyMixComplete && shortLoadApplied && isNonNegativeFinite(c.shortLoadFee)
      ? c.shortLoadFee
      : 0;
  const readyMixTotalCost =
    readyMixComplete && readyMixMaterialCost !== null
      ? readyMixMaterialCost + readyMixDeliveryCost + readyMixShortLoadCost
      : null;

  let readyMixFeeNote: string | null = null;
  if (readyMixComplete && c.deliveryFee === null) {
    readyMixFeeNote =
      'Delivery fee is blank (counted as $0). Enter supplier delivery charge for an exact landed comparison.';
  } else if (readyMixComplete && shortLoadApplied && c.shortLoadFee === null) {
    readyMixFeeNote =
      'Order is below short-load threshold; enter short-load fee (or $0 if waived) to include it.';
  }

  const comparable =
    baggedComplete &&
    readyMixComplete &&
    baggedTotalCost !== null &&
    readyMixTotalCost !== null;
  let lowerOption: 'bagged' | 'ready_mix' | 'tie' | null = null;
  let savingsAmount: number | null = null;
  if (comparable && baggedTotalCost !== null && readyMixTotalCost !== null) {
    const diff = baggedTotalCost - readyMixTotalCost;
    if (Math.abs(diff) < 0.01) {
      lowerOption = 'tie';
      savingsAmount = 0;
    } else if (diff > 0) {
      lowerOption = 'ready_mix';
      savingsAmount = diff;
    } else {
      lowerOption = 'bagged';
      savingsAmount = -diff;
    }
  }

  // Cost line items (no fabricated prices; anti-double-count turnkey mode)
  const lineItems: CostLineItem[] = [];
  const missingPriceKeys: string[] = [];
  let materialOnlySum = 0;
  let materialLineEntered = false;
  let deliverySum = 0;
  let deliveryLineEntered = false;
  let laborAndSiteSum = 0;
  let turnkeySum = 0;
  let hasAnyPrice = false;

  const isTurnkey = c.pricingMode === 'turnkey';

  if (isTurnkey) {
    const turnkeyEntered =
      c.turnkeyQuoteType === 'per_sq_ft'
        ? isNonNegativeFinite(c.turnkeyRatePerSqFt) && totalAreaSqFt > 0
        : isNonNegativeFinite(c.turnkeyFlatTotal);
    if (turnkeyEntered) {
      const amount =
        c.turnkeyQuoteType === 'per_sq_ft'
          ? (c.turnkeyRatePerSqFt as number) * totalAreaSqFt
          : (c.turnkeyFlatTotal as number);
      turnkeySum += amount;
      hasAnyPrice = true;
      lineItems.push({
        key: 'turnkey',
        label: 'Contractor All-In / Turnkey Quote',
        category: 'turnkey',
        quantityLabel:
          c.turnkeyQuoteType === 'per_sq_ft' ? `${totalAreaSqFt.toFixed(1)} sq ft` : '1 lump sum',
        unitRateLabel:
          c.turnkeyQuoteType === 'per_sq_ft'
            ? `$${(c.turnkeyRatePerSqFt as number).toFixed(2)}/sq ft`
            : `$${(c.turnkeyFlatTotal as number).toFixed(2)} flat`,
        amount,
      });
    } else {
      missingPriceKeys.push('turnkey_quote');
    }
  } else {
    // Concrete procurement line
    if (c.preferredProcurement === 'bagged') {
      if (bags.available && bags.bagCount !== null && isNonNegativeFinite(c.bagPricePerBag)) {
        const amt = bags.bagCount * c.bagPricePerBag;
        materialOnlySum += amt;
        materialLineEntered = true;
        hasAnyPrice = true;
        lineItems.push({
          key: 'concrete_bags',
          label: `Bagged Concrete (${bags.bagLabel})`,
          category: 'material',
          quantityLabel: `${bags.bagCount} bags`,
          unitRateLabel: `$${c.bagPricePerBag.toFixed(2)}/bag`,
          amount: amt,
        });
      } else {
        missingPriceKeys.push('concrete_bags');
      }

      if (isNonNegativeFinite(c.bagDeliveryFee) && c.bagDeliveryFee > 0) {
        deliverySum += c.bagDeliveryFee;
        hasAnyPrice = true;
        lineItems.push({
          key: 'bag_delivery',
          label: 'Bagged Material Delivery',
          category: 'delivery',
          quantityLabel: '1 load',
          unitRateLabel: `$${c.bagDeliveryFee.toFixed(2)} flat`,
          amount: c.bagDeliveryFee,
        });
      }
    } else {
      if (billedCuYd > 0 && normalizedReadyMixPerYd !== null && isNonNegativeFinite(c.readyMixRate)) {
        const amt = billedCuYd * normalizedReadyMixPerYd;
        materialOnlySum += amt;
        materialLineEntered = true;
        hasAnyPrice = true;
        lineItems.push({
          key: 'concrete_ready_mix',
          label: 'Ready-Mix Concrete (Billed)',
          category: 'material',
          quantityLabel: `${billedCuYd.toFixed(2)} yd³`,
          unitRateLabel:
            c.readyMixRateUnit === 'per_cu_m'
              ? `$${c.readyMixRate.toFixed(2)}/m³`
              : `$${c.readyMixRate.toFixed(2)}/yd³`,
          amount: amt,
        });
      } else {
        missingPriceKeys.push('concrete_ready_mix');
      }

      if (isNonNegativeFinite(c.deliveryFee) && c.deliveryFee > 0) {
        deliverySum += c.deliveryFee;
        deliveryLineEntered = true;
        hasAnyPrice = true;
        lineItems.push({
          key: 'delivery',
          label: 'Ready-Mix Delivery Fee',
          category: 'delivery',
          quantityLabel: '1 delivery',
          unitRateLabel: `$${c.deliveryFee.toFixed(2)} flat`,
          amount: c.deliveryFee,
        });
      } else if (c.deliveryFee === null) {
        missingPriceKeys.push('delivery');
      }

      if (shortLoadApplied) {
        if (isNonNegativeFinite(c.shortLoadFee) && c.shortLoadFee > 0) {
          deliverySum += c.shortLoadFee;
          hasAnyPrice = true;
          lineItems.push({
            key: 'short_load',
            label: 'Short-Load Fee',
            category: 'delivery',
            quantityLabel: `< ${shortLoadThresholdYards} yd³`,
            unitRateLabel: `$${c.shortLoadFee.toFixed(2)} flat`,
            amount: c.shortLoadFee,
          });
        } else if (c.shortLoadFee === null) {
          missingPriceKeys.push('short_load');
        }
      }
    }

    if (isNonNegativeFinite(c.handlingFee) && c.handlingFee > 0) {
      deliverySum += c.handlingFee;
      hasAnyPrice = true;
      lineItems.push({
        key: 'handling',
        label: 'Handling / Offload Fee',
        category: 'delivery',
        quantityLabel: '1 charge',
        unitRateLabel: `$${c.handlingFee.toFixed(2)} flat`,
        amount: c.handlingFee,
      });
    }

    // Sub-base aggregate
    if (sp.baseEnabled && baseLooseOrderCuYd > 0) {
      if (isNonNegativeFinite(c.baseRate)) {
        const amt = normalizeBaseTotal(
          c.baseRate,
          c.baseRateUnit,
          baseLooseOrderCuYd,
          baseEstimatedTons,
          baseEstimatedTonnes
        );
        materialOnlySum += amt;
        hasAnyPrice = true;
        const unitLabel =
          c.baseRateUnit === 'per_cu_yd'
            ? 'yd³'
            : c.baseRateUnit === 'per_ton'
              ? 'ton'
              : 'tonne';
        const qtyVal =
          c.baseRateUnit === 'per_cu_yd'
            ? baseLooseOrderCuYd
            : c.baseRateUnit === 'per_ton'
              ? baseEstimatedTons
              : baseEstimatedTonnes;
        lineItems.push({
          key: 'base_material',
          label: 'Sub-Base Aggregate (Loose Order)',
          category: 'material',
          quantityLabel: `${qtyVal.toFixed(2)} ${unitLabel}`,
          unitRateLabel: `$${c.baseRate.toFixed(2)}/${unitLabel}`,
          amount: amt,
        });
      } else {
        missingPriceKeys.push('base_material');
      }

      if (isNonNegativeFinite(c.baseDeliveryFee) && c.baseDeliveryFee > 0) {
        deliverySum += c.baseDeliveryFee;
        hasAnyPrice = true;
        lineItems.push({
          key: 'base_delivery',
          label: 'Sub-Base Aggregate Delivery',
          category: 'delivery',
          quantityLabel: '1 delivery',
          unitRateLabel: `$${c.baseDeliveryFee.toFixed(2)} flat`,
          amount: c.baseDeliveryFee,
        });
      }

      if (isNonNegativeFinite(c.baseCompactionLaborCost) && c.baseCompactionLaborCost > 0) {
        laborAndSiteSum += c.baseCompactionLaborCost;
        hasAnyPrice = true;
        lineItems.push({
          key: 'base_compaction',
          label: 'Base Placement & Compaction Labor',
          category: 'labor_and_site',
          quantityLabel: `${baseFootprintSqFt.toFixed(0)} sq ft`,
          unitRateLabel: 'flat entry',
          amount: c.baseCompactionLaborCost,
        });
      }
    }

    // Excavation & disposal
    if (sp.excavationEnabled && excavationBankCuYd > 0) {
      if (isNonNegativeFinite(c.excavationAndGradingCost) && c.excavationAndGradingCost > 0) {
        laborAndSiteSum += c.excavationAndGradingCost;
        hasAnyPrice = true;
        lineItems.push({
          key: 'excavation',
          label: 'Excavation & Grading',
          category: 'labor_and_site',
          quantityLabel: `${excavationBankCuYd.toFixed(2)} bank yd³`,
          unitRateLabel: 'flat entry',
          amount: c.excavationAndGradingCost,
        });
      }
      if (isNonNegativeFinite(c.disposalRatePerCuYd) && c.disposalRatePerCuYd > 0) {
        const amt = disposalLooseCuYd * c.disposalRatePerCuYd;
        laborAndSiteSum += amt;
        hasAnyPrice = true;
        lineItems.push({
          key: 'disposal',
          label: 'Spoil / Soil Disposal',
          category: 'labor_and_site',
          quantityLabel: `${disposalLooseCuYd.toFixed(2)} yd³`,
          unitRateLabel: `$${c.disposalRatePerCuYd.toFixed(2)}/yd³`,
          amount: amt,
        });
      }
    }

    // Formwork
    if (formworkLinFt > 0) {
      if (isNonNegativeFinite(c.formworkMaterialRate) && c.formworkMaterialRate > 0) {
        const amt = normalizeFormworkTotal(c.formworkMaterialRate, c.formworkRateUnit, formworkLinFt);
        materialOnlySum += amt;
        hasAnyPrice = true;
        lineItems.push({
          key: 'formwork_material',
          label: 'Formwork Lumber & Stakes',
          category: 'material',
          quantityLabel: `${formworkLinFt.toFixed(1)} lin ft`,
          unitRateLabel:
            c.formworkRateUnit === 'per_lin_m'
              ? `$${c.formworkMaterialRate.toFixed(2)}/m`
              : `$${c.formworkMaterialRate.toFixed(2)}/lin ft`,
          amount: amt,
        });
      }
      if (isNonNegativeFinite(c.formworkLaborRate) && c.formworkLaborRate > 0) {
        const amt = normalizeFormworkTotal(
          c.formworkLaborRate,
          c.formworkLaborRateUnit,
          formworkLinFt
        );
        laborAndSiteSum += amt;
        hasAnyPrice = true;
        lineItems.push({
          key: 'formwork_labor',
          label: 'Formwork Setup & Strip Labor',
          category: 'labor_and_site',
          quantityLabel: `${formworkLinFt.toFixed(1)} lin ft`,
          unitRateLabel:
            c.formworkLaborRateUnit === 'per_lin_m'
              ? `$${c.formworkLaborRate.toFixed(2)}/m`
              : `$${c.formworkLaborRate.toFixed(2)}/lin ft`,
          amount: amt,
        });
      }
    }

    // Vapor barrier
    if (sp.vaporBarrierEnabled && vaporBarrierSqFt > 0) {
      if (isNonNegativeFinite(c.vaporBarrierRatePerSqFt) && c.vaporBarrierRatePerSqFt > 0) {
        const amt = vaporBarrierSqFt * c.vaporBarrierRatePerSqFt;
        materialOnlySum += amt;
        hasAnyPrice = true;
        lineItems.push({
          key: 'vapor_barrier',
          label: 'Vapor Barrier Sheeting',
          category: 'material',
          quantityLabel: `${vaporBarrierSqFt.toFixed(0)} sq ft`,
          unitRateLabel: `$${c.vaporBarrierRatePerSqFt.toFixed(2)}/sq ft`,
          amount: amt,
        });
      } else {
        missingPriceKeys.push('vapor_barrier');
      }
    }

    // User-specified reinforcement
    if (sp.rebarEnabled) {
      if (isNonNegativeFinite(c.rebarMaterialCost) && c.rebarMaterialCost > 0) {
        materialOnlySum += c.rebarMaterialCost;
        hasAnyPrice = true;
        lineItems.push({
          key: 'rebar_material',
          label: 'Reinforcement Material (User-Specified)',
          category: 'material',
          quantityLabel:
            rebarUserQuantitySqFt > 0 ? `${rebarUserQuantitySqFt.toFixed(0)} sq ft` : 'per spec',
          unitRateLabel: 'flat entry',
          amount: c.rebarMaterialCost,
        });
      }
      if (isNonNegativeFinite(c.rebarLaborCost) && c.rebarLaborCost > 0) {
        laborAndSiteSum += c.rebarLaborCost;
        hasAnyPrice = true;
        lineItems.push({
          key: 'rebar_labor',
          label: 'Reinforcement Tie/Place Labor',
          category: 'labor_and_site',
          quantityLabel: 'per spec',
          unitRateLabel: 'flat entry',
          amount: c.rebarLaborCost,
        });
      }
    }

    // Anchor bolts / hold-downs
    if (sp.anchorBoltsEnabled && anchorBoltCount > 0) {
      if (isNonNegativeFinite(c.anchorBoltUnitPrice) && c.anchorBoltUnitPrice > 0) {
        const amt = anchorBoltCount * c.anchorBoltUnitPrice;
        materialOnlySum += amt;
        hasAnyPrice = true;
        lineItems.push({
          key: 'anchor_bolts',
          label: 'Anchor Bolts / Hardware (Per Manual)',
          category: 'material',
          quantityLabel: `${anchorBoltCount} ea`,
          unitRateLabel: `$${c.anchorBoltUnitPrice.toFixed(2)}/ea`,
          amount: amt,
        });
      } else {
        missingPriceKeys.push('anchor_bolts');
      }
    }

    // Pump / equipment rental
    if (isNonNegativeFinite(c.pumpOrEquipmentRental) && c.pumpOrEquipmentRental > 0) {
      laborAndSiteSum += c.pumpOrEquipmentRental;
      hasAnyPrice = true;
      lineItems.push({
        key: 'pump_rental',
        label: 'Pump / Mixer / Equipment Rental',
        category: 'labor_and_site',
        quantityLabel: '1 rental',
        unitRateLabel: 'flat entry',
        amount: c.pumpOrEquipmentRental,
      });
    }

    // Placement & finish labor
    if (isNonNegativeFinite(c.placementAndFinishLaborPerSqFt) && totalAreaSqFt > 0) {
      const amt = totalAreaSqFt * c.placementAndFinishLaborPerSqFt;
      laborAndSiteSum += amt;
      hasAnyPrice = true;
      lineItems.push({
        key: 'placement_labor',
        label: 'Placement & Finishing Labor',
        category: 'labor_and_site',
        quantityLabel: `${totalAreaSqFt.toFixed(1)} sq ft`,
        unitRateLabel: `$${c.placementAndFinishLaborPerSqFt.toFixed(2)}/sq ft`,
        amount: amt,
      });
    } else if (c.placementAndFinishLaborPerSqFt === null) {
      missingPriceKeys.push('placement_labor');
    }
  }

  const subtotalBeforeMarkups = hasAnyPrice
    ? isTurnkey
      ? turnkeySum
      : materialOnlySum + deliverySum + laborAndSiteSum
    : null;

  const taxPct = isNonNegativeFinite(c.salesTaxPercent) ? c.salesTaxPercent : 0;
  const taxBase = isTurnkey ? turnkeySum : materialOnlySum;
  const taxAmount =
    hasAnyPrice && taxPct > 0 ? taxBase * (taxPct / 100) : null;

  const contingencyPct = isNonNegativeFinite(c.contingencyPercent) ? c.contingencyPercent : 0;
  const contingencyAmount =
    subtotalBeforeMarkups !== null && contingencyPct > 0
      ? (subtotalBeforeMarkups + (taxAmount ?? 0)) * (contingencyPct / 100)
      : null;

  const installedTotal =
    subtotalBeforeMarkups !== null
      ? subtotalBeforeMarkups + (taxAmount ?? 0) + (contingencyAmount ?? 0)
      : null;

  const materialOnlyTotal = !isTurnkey && materialLineEntered ? materialOnlySum : null;
  const deliveredMaterialTotal =
    !isTurnkey && (materialLineEntered || deliveryLineEntered || deliverySum > 0 || materialOnlySum > 0)
      ? materialOnlySum + deliverySum
      : null;

  const scopeLabel = isTurnkey
    ? 'Turnkey all-in quote (itemized concrete/labor lines excluded to prevent double counting)'
    : laborAndSiteSum > 0
      ? 'Itemized installed total (entered material + delivery + site/labor lines)'
      : deliverySum > 0
        ? 'Delivered material total (labor not entered)'
        : materialOnlySum > 0
          ? 'Material-only total (delivery & labor not entered)'
          : 'Quantity-only mode (no unit prices entered)';

  return {
    valid: validationErrors.length === 0 && totalAreaSqFt > 0,
    validationErrors,
    validationWarnings,
    padResults,
    totalPadCount,
    totalAreaSqFt,
    totalAreaSqM,
    totalGrossPerimeterFt,
    totalExposedPerimeterFt,
    totalSlabNetCuFt,
    totalThickenedEdgeCuFt,
    netCuFt,
    netCuYd,
    netCuM,
    wastePercent,
    wasteCuFt,
    wasteCuYd,
    orderTargetCuFt,
    orderTargetCuYd,
    orderTargetCuM,
    supplierRoundingApplied,
    minimumOrderApplied,
    billedCuYd,
    billedCuM,
    minimumPaddingCuYd,
    shortLoadApplied,
    truckloadsNeeded,
    concreteDensityLbsPerCuFt: concreteDensity,
    wetNetWeightLbs,
    wetOrderWeightLbs,
    wetOrderWeightTons,
    wetOrderWeightKg,
    bags,
    sitePrep: {
      baseEnabled: sp.baseEnabled,
      baseFootprintSqFt,
      baseDepthInches,
      baseCompactedCuFt,
      baseCompactedCuYd,
      baseCompactionPercent,
      baseLooseOrderCuYd,
      baseEstimatedTons,
      baseEstimatedTonnes,
      excavationEnabled: sp.excavationEnabled,
      excavationDepthInches,
      excavationBankCuYd,
      soilSwellPercent,
      disposalLooseCuYd,
      formworkLinFt,
      formworkLinM,
      formworkIsOverridden,
      vaporBarrierEnabled: sp.vaporBarrierEnabled,
      vaporBarrierSqFt,
      rebarEnabled: sp.rebarEnabled,
      rebarUserQuantitySqFt,
      anchorBoltsEnabled: sp.anchorBoltsEnabled,
      anchorBoltCount,
    },
    procurement: {
      baggedComplete,
      baggedMaterialCost,
      baggedDeliveryCost: baggedComplete ? baggedDeliveryCost : null,
      baggedTotalCost,
      baggedMissing,
      readyMixComplete,
      readyMixMaterialCost,
      readyMixDeliveryCost: readyMixComplete ? readyMixDeliveryCost : null,
      readyMixShortLoadCost: readyMixComplete ? readyMixShortLoadCost : null,
      readyMixTotalCost,
      readyMixMissing,
      readyMixFeeNote,
      comparable,
      lowerOption,
      savingsAmount,
    },
    costs: {
      hasAnyPrice,
      pricingMode: c.pricingMode,
      preferredProcurement: c.preferredProcurement,
      lineItems,
      materialOnlyTotal,
      deliveredMaterialTotal,
      subtotalBeforeMarkups,
      taxAmount,
      contingencyAmount,
      installedTotal,
      materialCostPerSqFt:
        materialOnlyTotal !== null && totalAreaSqFt > 0
          ? materialOnlyTotal / totalAreaSqFt
          : null,
      deliveredCostPerSqFt:
        deliveredMaterialTotal !== null && totalAreaSqFt > 0
          ? deliveredMaterialTotal / totalAreaSqFt
          : null,
      installedCostPerSqFt:
        installedTotal !== null && totalAreaSqFt > 0
          ? installedTotal / totalAreaSqFt
          : null,
      missingPriceKeys,
      scopeLabel,
    },
  };
}
