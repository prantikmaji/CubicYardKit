import { toFeet, KG_PER_LB, LBS_PER_US_TON } from './units';
import type { LengthUnit } from './units';

export type RebarStandardId = 'astm-a615' | 'is-1786' | 'en-10080' | 'custom';
export type RebarMode = 'quick' | 'grid' | 'member' | 'bbs';
export type RebarMemberType = 'footing' | 'beam' | 'column' | 'wall' | 'pad';
export type OffsetConvention = 'clear_cover' | 'centerline';
export type SpacingUnit = 'inches' | 'millimeters' | 'centimeters' | 'feet';
export type RebarPriceUnit = 'per_lb' | 'per_short_ton' | 'per_kg' | 'per_metric_tonne' | 'per_stock_bar' | 'per_ft' | 'per_m';

export const FEET_PER_METER = 3.280839895;
export const METERS_PER_FOOT = 0.3048;
export const INCHES_PER_FOOT = 12;
export const MM_PER_INCH = 25.4;
export const STEEL_DENSITY_KG_PER_M3 = 7850;

export interface RebarBarSpec {
  id: string;
  standardId: RebarStandardId;
  designation: string;
  label: string;
  nominalDiameterMm: number;
  nominalDiameterIn: number;
  nominalAreaMm2: number;
  nominalAreaIn2: number;
  massKgPerM: number;
  weightLbPerFt: number;
  sourceStandard: string;
  sourceRevision: string;
}

export interface RebarStandardMeta {
  id: RebarStandardId;
  name: string;
  shortName: string;
  regionLabel: string;
  system: 'imperial' | 'metric';
  sourceCitation: string;
  revisionDate: string;
  defaultStockLength: number;
  defaultStockUnit: LengthUnit;
  defaultBarId: string;
  bars: RebarBarSpec[];
}

const LB_PER_FT_TO_KG_PER_M = KG_PER_LB / METERS_PER_FOOT; // ~1.48816394357

function makeAstmBar(
  id: string,
  designation: string,
  nominalDiameterIn: number,
  nominalDiameterMm: number,
  nominalAreaIn2: number,
  nominalAreaMm2: number,
  weightLbPerFt: number,
  massKgPerM: number
): RebarBarSpec {
  return {
    id,
    standardId: 'astm-a615',
    designation,
    label: `${designation} (${nominalDiameterIn}" / ${nominalDiameterMm} mm)`,
    nominalDiameterMm,
    nominalDiameterIn,
    nominalAreaMm2,
    nominalAreaIn2,
    massKgPerM,
    weightLbPerFt,
    sourceStandard: 'ASTM A615 / A615M (CRSI)',
    sourceRevision: '2024 Edition',
  };
}

function makeMetricBar(
  standardId: 'is-1786' | 'en-10080',
  id: string,
  designation: string,
  nominalDiameterMm: number,
  massKgPerM: number,
  sourceStandard: string,
  sourceRevision: string
): RebarBarSpec {
  const nominalDiameterIn = Number((nominalDiameterMm / MM_PER_INCH).toFixed(4));
  const nominalAreaMm2 = Number(((Math.PI * Math.pow(nominalDiameterMm, 2)) / 4).toFixed(1));
  const nominalAreaIn2 = Number((nominalAreaMm2 / (MM_PER_INCH * MM_PER_INCH)).toFixed(4));
  const weightLbPerFt = massKgPerM / LB_PER_FT_TO_KG_PER_M;

  return {
    id,
    standardId,
    designation,
    label: `${designation} (${nominalDiameterMm} mm · ${massKgPerM.toFixed(3)} kg/m)`,
    nominalDiameterMm,
    nominalDiameterIn,
    nominalAreaMm2,
    nominalAreaIn2,
    massKgPerM,
    weightLbPerFt,
    sourceStandard,
    sourceRevision,
  };
}

export const REBAR_STANDARDS: Record<RebarStandardId, RebarStandardMeta> = {
  'astm-a615': {
    id: 'astm-a615',
    name: 'ASTM A615 / US Customary (#3–#18)',
    shortName: 'ASTM A615 (US)',
    regionLabel: 'United States & North America',
    system: 'imperial',
    sourceCitation: 'ASTM A615/A615M-24 Standard Specification for Deformed and Plain Carbon-Steel Bars for Concrete Reinforcement',
    revisionDate: '2024',
    defaultStockLength: 20,
    defaultStockUnit: 'feet',
    defaultBarId: '#4',
    bars: [
      makeAstmBar('#3', '#3', 0.375, 9.5, 0.11, 71, 0.376, 0.560),
      makeAstmBar('#4', '#4', 0.500, 12.7, 0.20, 129, 0.668, 0.994),
      makeAstmBar('#5', '#5', 0.625, 15.9, 0.31, 199, 1.043, 1.552),
      makeAstmBar('#6', '#6', 0.750, 19.1, 0.44, 284, 1.502, 2.235),
      makeAstmBar('#7', '#7', 0.875, 22.2, 0.60, 387, 2.044, 3.042),
      makeAstmBar('#8', '#8', 1.000, 25.4, 0.79, 510, 2.670, 3.973),
      makeAstmBar('#9', '#9', 1.128, 28.7, 1.00, 645, 3.400, 5.060),
      makeAstmBar('#10', '#10', 1.270, 32.3, 1.27, 819, 4.303, 6.404),
      makeAstmBar('#11', '#11', 1.410, 35.8, 1.56, 1006, 5.313, 7.907),
      makeAstmBar('#14', '#14', 1.693, 43.0, 2.25, 1452, 7.650, 11.380),
      makeAstmBar('#18', '#18', 2.257, 57.3, 4.00, 2581, 13.600, 20.240),
    ],
  },
  'is-1786': {
    id: 'is-1786',
    name: 'IS 1786 Metric TMT (6–40 mm)',
    shortName: 'IS 1786 (Metric)',
    regionLabel: 'India & Metric Structural',
    system: 'metric',
    sourceCitation: 'BIS IS 1786:2008 High Strength Deformed Steel Bars and Wires for Concrete Reinforcement (Table 1 Nominal Mass)',
    revisionDate: '2008 (Reaffirmed 2018)',
    defaultStockLength: 12,
    defaultStockUnit: 'meters',
    defaultBarId: '12mm',
    bars: [
      makeMetricBar('is-1786', '6mm', '6 mm', 6, 0.222, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '8mm', '8 mm', 8, 0.395, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '10mm', '10 mm', 10, 0.617, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '12mm', '12 mm', 12, 0.888, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '16mm', '16 mm', 16, 1.580, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '20mm', '20 mm', 20, 2.470, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '25mm', '25 mm', 25, 3.850, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '28mm', '28 mm', 28, 4.830, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '32mm', '32 mm', 32, 6.310, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '36mm', '36 mm', 36, 7.990, 'IS 1786:2008', 'Table 1'),
      makeMetricBar('is-1786', '40mm', '40 mm', 40, 9.860, 'IS 1786:2008', 'Table 1'),
    ],
  },
  'en-10080': {
    id: 'en-10080',
    name: 'EN 10080 / BS 4449 Euro Metric (B6–B40)',
    shortName: 'EN 10080 (Euro)',
    regionLabel: 'UK, Europe & ISO Metric',
    system: 'metric',
    sourceCitation: 'BS EN 10080:2005 / BS 4449 Steel for the reinforcement of concrete (7850 kg/m³ nominal mass)',
    revisionDate: '2005+A3:2016',
    defaultStockLength: 12,
    defaultStockUnit: 'meters',
    defaultBarId: 'B12',
    bars: [
      makeMetricBar('en-10080', 'B6', 'B6', 6, 0.222, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B8', 'B8', 8, 0.395, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B10', 'B10', 10, 0.617, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B12', 'B12', 12, 0.888, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B14', 'B14', 14, 1.208, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B16', 'B16', 16, 1.578, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B20', 'B20', 20, 2.466, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B25', 'B25', 25, 3.853, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B32', 'B32', 32, 6.313, 'EN 10080 / BS 4449', 'Table 1'),
      makeMetricBar('en-10080', 'B40', 'B40', 40, 9.865, 'EN 10080 / BS 4449', 'Table 1'),
    ],
  },
  custom: {
    id: 'custom',
    name: 'Custom Bar Diameter & Unit Weight',
    shortName: 'Custom Spec',
    regionLabel: 'User-Specified Parameters',
    system: 'metric',
    sourceCitation: 'User-entered bar diameter & nominal unit mass (cross-checked via 7,850 kg/m³ circular steel formula)',
    revisionDate: 'User Defined',
    defaultStockLength: 20,
    defaultStockUnit: 'feet',
    defaultBarId: 'custom',
    bars: [
      {
        id: 'custom',
        standardId: 'custom',
        designation: 'Custom',
        label: 'Custom Diameter Bar',
        nominalDiameterMm: 12.7,
        nominalDiameterIn: 0.5,
        nominalAreaMm2: 126.7,
        nominalAreaIn2: 0.1963,
        massKgPerM: 0.994,
        weightLbPerFt: 0.668,
        sourceStandard: 'User Specification',
        sourceRevision: 'Custom',
      },
    ],
  },
};

export function toSpacingFeet(value: number, unit: SpacingUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  switch (unit) {
    case 'inches':
      return value / 12;
    case 'feet':
      return value;
    case 'centimeters':
      return toFeet(value, 'centimeters');
    case 'millimeters':
      return toFeet(value / 10, 'centimeters');
  }
}

export function resolveBarSpec(
  standardId: RebarStandardId,
  barId: string,
  customSpec?: {
    diameterValue: number;
    diameterUnit: 'mm' | 'inches';
    customMassValue?: number | null;
    customMassUnit?: 'kg_per_m' | 'lb_per_ft';
    designationLabel?: string;
  }
): RebarBarSpec & { theoreticalMassKgPerM: number; theoreticalWeightLbPerFt: number; isUserUnitMass: boolean } {
  if (standardId === 'custom') {
    const rawD = Math.max(1, customSpec?.diameterValue ?? 12.7);
    const diaMm = customSpec?.diameterUnit === 'inches' ? rawD * MM_PER_INCH : rawD;
    const diaIn = diaMm / MM_PER_INCH;
    const areaMm2 = (Math.PI * Math.pow(diaMm, 2)) / 4;
    const areaIn2 = areaMm2 / (MM_PER_INCH * MM_PER_INCH);
    // Theoretical circular area mass at 7850 kg/m3
    const theoreticalKgM = (areaMm2 / 1e6) * STEEL_DENSITY_KG_PER_M3;
    const theoreticalLbFt = theoreticalKgM / LB_PER_FT_TO_KG_PER_M;

    const hasUserMass =
      customSpec?.customMassValue !== undefined &&
      customSpec.customMassValue !== null &&
      customSpec.customMassValue > 0;

    let massKgPerM = theoreticalKgM;
    let weightLbPerFt = theoreticalLbFt;

    if (hasUserMass && customSpec?.customMassValue) {
      if (customSpec.customMassUnit === 'lb_per_ft') {
        weightLbPerFt = customSpec.customMassValue;
        massKgPerM = weightLbPerFt * LB_PER_FT_TO_KG_PER_M;
      } else {
        massKgPerM = customSpec.customMassValue;
        weightLbPerFt = massKgPerM / LB_PER_FT_TO_KG_PER_M;
      }
    }

    const dLabel = customSpec?.designationLabel?.trim() || `${diaMm.toFixed(1)}mm Custom`;

    return {
      id: 'custom',
      standardId: 'custom',
      designation: dLabel,
      label: `${dLabel} (${massKgPerM.toFixed(3)} kg/m · ${weightLbPerFt.toFixed(3)} lb/ft)`,
      nominalDiameterMm: Number(diaMm.toFixed(2)),
      nominalDiameterIn: Number(diaIn.toFixed(4)),
      nominalAreaMm2: Number(areaMm2.toFixed(1)),
      nominalAreaIn2: Number(areaIn2.toFixed(4)),
      massKgPerM,
      weightLbPerFt,
      theoreticalMassKgPerM: theoreticalKgM,
      theoreticalWeightLbPerFt: theoreticalLbFt,
      isUserUnitMass: hasUserMass,
      sourceStandard: 'User Custom Specification',
      sourceRevision: hasUserMass ? 'User Unit Mass' : 'Theoretical 7,850 kg/m³',
    };
  }

  const std = REBAR_STANDARDS[standardId] || REBAR_STANDARDS['astm-a615'];
  const found = std.bars.find((b) => b.id === barId) || std.bars[0];
  const theoreticalKgM = (found.nominalAreaMm2 / 1e6) * STEEL_DENSITY_KG_PER_M3;
  const theoreticalLbFt = theoreticalKgM / LB_PER_FT_TO_KG_PER_M;

  return {
    ...found,
    theoreticalMassKgPerM: theoreticalKgM,
    theoreticalWeightLbPerFt: theoreticalLbFt,
    isUserUnitMass: false,
  };
}

export interface GridDirectionResult {
  axis: 'X' | 'Y';
  label: string;
  barId: string;
  barDesignation: string;
  barCount: number;
  maxSpacingInches: number;
  maxSpacingMm: number;
  actualSpacingInches: number;
  actualSpacingMm: number;
  usableDistSpanFt: number;
  straightCutLengthFt: number;
  straightCutLengthM: number;
  hookAdditionPerBarFt: number;
  splicesPerBar: number;
  lapAdditionPerBarFt: number;
  cutLengthWithHooksAndLapsFt: number;
  netStraightLengthFt: number;
  hookLengthTotalFt: number;
  lapLengthTotalFt: number;
  scheduleLengthFt: number;
  wasteLengthFt: number;
  orderLengthFt: number;
  netWeightLbs: number;
  orderWeightLbs: number;
  roughStockBars: number;
}

export interface GroupedBarSummary {
  barId: string;
  designation: string;
  standardName: string;
  nominalDiameterIn: number;
  nominalDiameterMm: number;
  unitWeightLbPerFt: number;
  massKgPerM: number;
  totalBarsCount: number;
  netStraightLengthFt: number;
  hookLengthFt: number;
  lapLengthFt: number;
  scheduleLengthFt: number;
  wasteLengthFt: number;
  orderLengthFt: number;
  orderLengthM: number;
  netWeightLbs: number;
  netWeightKg: number;
  orderWeightLbs: number;
  orderWeightKg: number;
  orderWeightShortTons: number;
  orderWeightMetricTonnes: number;
  roughStockBars: number;
  estimatedSteelCost?: number;
}

export interface BBSRowItem {
  id: string;
  barMark: string;
  description: string;
  shapeLabel: string;
  barId: string;
  memberCount: number;
  barsPerMember: number;
  singleSegmentLength: number;
  lengthUnit: LengthUnit;
  hookAdditionPerBar: number;
  hookUnit: LengthUnit | 'inches' | 'millimeters';
  lapAdditionPerBar: number;
  lapUnit: LengthUnit | 'inches' | 'millimeters';
}

export interface CalculatedBBSRow {
  id: string;
  barMark: string;
  description: string;
  shapeLabel: string;
  barId: string;
  barDesignation: string;
  totalBarCount: number;
  singleCutLengthFt: number;
  singleCutLengthM: number;
  netStraightLengthFt: number;
  hookTotalFt: number;
  lapTotalFt: number;
  scheduleLengthFt: number;
  wasteLengthFt: number;
  orderLengthFt: number;
  netWeightLbs: number;
  netWeightKg: number;
  orderWeightLbs: number;
  orderWeightKg: number;
  unitWeightLbPerFt: number;
  massKgPerM: number;
}

export interface RebarCalculationInput {
  mode: RebarMode;
  standardId: RebarStandardId;
  stockBarLength: number;
  stockBarUnit: LengthUnit;
  wastePercent: number;

  // Custom bar specs (when standardId === 'custom')
  customBarSpec?: {
    diameterValue: number;
    diameterUnit: 'mm' | 'inches';
    customMassValue?: number | null;
    customMassUnit?: 'kg_per_m' | 'lb_per_ft';
    designationLabel?: string;
  };

  // Mode 1: Quick Weight
  quickInputType?: 'total_length' | 'count_and_length' | 'stock_bars';
  quickBarId?: string;
  quickTotalLength?: number;
  quickLengthUnit?: LengthUnit;
  quickBarCount?: number;
  quickSingleBarLength?: number;
  quickStockBarCount?: number;

  // Mode 2: Slab / Wall / Mat Grid
  gridPanelLength?: number;
  gridLengthUnit?: LengthUnit;
  gridPanelWidth?: number;
  gridWidthUnit?: LengthUnit;
  gridOffsetConvention?: OffsetConvention;
  gridEdgeOffset?: number;
  gridEdgeOffsetUnit?: 'inches' | 'millimeters' | 'feet';
  gridLayerCount?: 1 | 2;
  gridXBarId?: string;
  gridXMaxSpacing?: number;
  gridXSpacingUnit?: SpacingUnit;
  gridYBarId?: string;
  gridYMaxSpacing?: number;
  gridYSpacingUnit?: SpacingUnit;
  gridEnableAutoLap?: boolean;
  gridUserLapLength?: number;
  gridUserLapUnit?: 'inches' | 'millimeters' | 'feet';
  gridHookPerBar?: number;
  gridHookUnit?: 'inches' | 'millimeters';

  // Mode 3: Member Take-Off
  memberType?: RebarMemberType;
  memberRepeatCount?: number;
  memberSpanLength?: number;
  memberSpanUnit?: LengthUnit;
  memberWidthOrDepth?: number; // secondary cross width/height in same unit or inches
  memberCrossWidthUnit?: LengthUnit;
  memberCover?: number;
  memberCoverUnit?: 'inches' | 'millimeters';
  // Primary/Longitudinal bars
  memberMainBarId?: string;
  memberMainBarCount?: number;
  memberMainAdditionalEndAllowance?: number; // e.g. dowel starter extension / L-hooks per bar
  memberMainAllowanceUnit?: LengthUnit;
  // Secondary / Transverse / Stirrup / Tie bars
  memberIncludeTransverse?: boolean;
  memberTransverseBarId?: string;
  memberTransverseSpacing?: number;
  memberTransverseSpacingUnit?: SpacingUnit;
  memberTransverseCutLength?: number; // explicit stirrup/tie/transverse cut length per bar from user schedule
  memberTransverseCutUnit?: LengthUnit;
  memberTransverseHookAddition?: number;
  memberTransverseHookUnit?: 'inches' | 'millimeters';
  // Wall second curtain / Footing second axis option
  memberCurtainOrLayerCount?: 1 | 2;
  memberWallVerticalSpacing?: number;
  memberWallHorizontalSpacing?: number;
  memberWallSpacingUnit?: SpacingUnit;

  // Mode 4: BBS Bar Schedule Rows
  bbsRows?: BBSRowItem[];

  // Optional Pricing
  priceUnit?: RebarPriceUnit;
  uniformUnitPrice?: number | null;
  pricePerBarMap?: Record<string, number | null>;
  deliveryFee?: number | null;
  fabricationFee?: number | null;
  accessoriesCost?: number | null; // chairs, tie wire, dobies
  taxPercent?: number | null;
}

export interface RebarCalculationResult {
  isValid: boolean;
  validationErrors: string[];
  mode: RebarMode;
  standard: RebarStandardMeta;
  stockLengthFt: number;
  stockLengthM: number;
  wastePercent: number;

  // Summary Totals (aggregated across active mode)
  totalBarCount: number;
  netStraightLengthFt: number;
  netStraightLengthM: number;
  hookBendLengthFt: number;
  lapSpliceLengthFt: number;
  scheduleLengthFt: number; // net + hooks + laps
  scheduleLengthM: number;
  wasteLengthFt: number;
  orderLengthFt: number;
  orderLengthM: number;

  netWeightLbs: number;
  netWeightKg: number;
  netWeightShortTons: number;
  netWeightMetricTonnes: number;

  scheduleWeightLbs: number;
  scheduleWeightKg: number;

  orderWeightLbs: number;
  orderWeightKg: number;
  orderWeightShortTons: number;
  orderWeightMetricTonnes: number;

  roughTotalStockBars: number;

  // Mode-specific details
  quickUnitBarSpec?: ReturnType<typeof resolveBarSpec>;
  gridBreakdown?: {
    panelAreaSqFt: number;
    panelAreaSqM: number;
    layerCount: 1 | 2;
    offsetConvention: OffsetConvention;
    endClearanceInches: number;
    xDirection: GridDirectionResult;
    yDirection: GridDirectionResult;
  };
  memberBreakdown?: {
    memberType: RebarMemberType;
    repeatCount: number;
    rows: CalculatedBBSRow[];
  };
  scheduleRows: CalculatedBBSRow[];
  groupedByBarSize: GroupedBarSummary[];

  // Optional Cost Breakdown
  hasCostData: boolean;
  steelCostSubtotal: number;
  deliverySubtotal: number;
  fabricationSubtotal: number;
  accessoriesSubtotal: number;
  subtotalBeforeTax: number;
  taxSubtotal: number;
  grandTotal: number;
  costPerShortTon?: number;
  costPerMetricTonne?: number;
}

interface RawLineItem {
  id: string;
  barMark: string;
  description: string;
  shapeLabel: string;
  barId: string;
  totalBarCount: number;
  singleSegmentFt: number;
  hookPerBarFt: number;
  lapPerBarFt: number;
}

function getStockSplicesPerRun(runLengthFt: number, stockLengthFt: number, lapLengthFt: number): number {
  if (runLengthFt <= stockLengthFt || stockLengthFt <= 0 || lapLengthFt <= 0) return 0;
  const effectiveGain = stockLengthFt - lapLengthFt;
  if (effectiveGain <= 0.1) return 0;
  return Math.ceil((runLengthFt - stockLengthFt) / effectiveGain);
}

export function calculateRebar(input: RebarCalculationInput): RebarCalculationResult {
  const standard = REBAR_STANDARDS[input.standardId] || REBAR_STANDARDS['astm-a615'];
  const validationErrors: string[] = [];

  const stockLengthFt = Math.max(0, toFeet(input.stockBarLength || standard.defaultStockLength, input.stockBarUnit || standard.defaultStockUnit));
  const stockLengthM = stockLengthFt * METERS_PER_FOOT;
  const wastePercent = Math.max(0, Math.min(100, Number.isFinite(input.wastePercent) ? input.wastePercent : 0));

  if (stockLengthFt <= 0) {
    validationErrors.push('Stock bar length must be greater than zero.');
  }

  const rawLines: RawLineItem[] = [];
  let quickUnitBarSpec: ReturnType<typeof resolveBarSpec> | undefined;
  let gridBreakdown: RebarCalculationResult['gridBreakdown'];
  let memberBreakdown: RebarCalculationResult['memberBreakdown'];

  // ── 1. QUICK REBAR WEIGHT ──────────────────────────────────────────────────
  if (input.mode === 'quick') {
    const barId = input.quickBarId || standard.defaultBarId;
    const spec = resolveBarSpec(standard.id, barId, input.customBarSpec);
    quickUnitBarSpec = spec;
    const quickType = input.quickInputType || 'total_length';

    if (quickType === 'total_length') {
      const lenFt = Math.max(0, toFeet(input.quickTotalLength ?? 0, input.quickLengthUnit || standard.defaultStockUnit));
      if (lenFt > 0) {
        rawLines.push({
          id: 'quick-1',
          barMark: 'Q1',
          description: `Total Linear Run (${spec.designation})`,
          shapeLabel: 'Linear Run',
          barId: spec.id,
          totalBarCount: 1,
          singleSegmentFt: lenFt,
          hookPerBarFt: 0,
          lapPerBarFt: 0,
        });
      }
    } else if (quickType === 'count_and_length') {
      const count = Math.max(0, Math.floor(input.quickBarCount ?? 0));
      const eachFt = Math.max(0, toFeet(input.quickSingleBarLength ?? 0, input.quickLengthUnit || standard.defaultStockUnit));
      if (count > 0 && eachFt > 0) {
        rawLines.push({
          id: 'quick-2',
          barMark: 'Q1',
          description: `${count} × Bars @ ${input.quickSingleBarLength} ${input.quickLengthUnit || standard.defaultStockUnit}`,
          shapeLabel: 'Straight Bar',
          barId: spec.id,
          totalBarCount: count,
          singleSegmentFt: eachFt,
          hookPerBarFt: 0,
          lapPerBarFt: 0,
        });
      }
    } else if (quickType === 'stock_bars') {
      const bars = Math.max(0, Math.floor(input.quickStockBarCount ?? 0));
      if (bars > 0 && stockLengthFt > 0) {
        rawLines.push({
          id: 'quick-3',
          barMark: 'Q1',
          description: `${bars} Full Stock Bars (${input.stockBarLength} ${input.stockBarUnit})`,
          shapeLabel: 'Stock Length',
          barId: spec.id,
          totalBarCount: bars,
          singleSegmentFt: stockLengthFt,
          hookPerBarFt: 0,
          lapPerBarFt: 0,
        });
      }
    }
  }

  // ── 2. SLAB / WALL / MAT GRID ──────────────────────────────────────────────
  if (input.mode === 'grid') {
    const panelLenFt = Math.max(0, toFeet(input.gridPanelLength ?? 0, input.gridLengthUnit || standard.defaultStockUnit));
    const panelWidFt = Math.max(0, toFeet(input.gridPanelWidth ?? 0, input.gridWidthUnit || standard.defaultStockUnit));
    const layerCount: 1 | 2 = input.gridLayerCount === 2 ? 2 : 1;
    const offsetConv: OffsetConvention = input.gridOffsetConvention || 'clear_cover';
    const rawOffsetVal = Math.max(0, input.gridEdgeOffset ?? 0);
    const edgeOffsetFt =
      input.gridEdgeOffsetUnit === 'millimeters'
        ? toFeet(rawOffsetVal / 10, 'centimeters')
        : input.gridEdgeOffsetUnit === 'feet'
        ? rawOffsetVal
        : toFeet(rawOffsetVal, 'inches');

    const xBarSpec = resolveBarSpec(standard.id, input.gridXBarId || standard.defaultBarId, input.customBarSpec);
    const yBarSpec = resolveBarSpec(standard.id, input.gridYBarId || standard.defaultBarId, input.customBarSpec);

    const xMaxSpacingFt = toSpacingFeet(input.gridXMaxSpacing ?? 18, input.gridXSpacingUnit || 'inches');
    const yMaxSpacingFt = toSpacingFeet(input.gridYMaxSpacing ?? 18, input.gridYSpacingUnit || 'inches');

    if (panelLenFt <= 0 || panelWidFt <= 0) {
      validationErrors.push('Panel length and width must both be greater than zero.');
    }
    if (xMaxSpacingFt <= 0 || yMaxSpacingFt <= 0) {
      validationErrors.push('Maximum bar spacing must be greater than zero in both X and Y directions.');
    }

    // Check clear cover / offset feasibility
    const xBarDistOffsetFt = offsetConv === 'clear_cover' ? edgeOffsetFt + toFeet(xBarSpec.nominalDiameterMm / 20, 'centimeters') : edgeOffsetFt;
    const yBarDistOffsetFt = offsetConv === 'clear_cover' ? edgeOffsetFt + toFeet(yBarSpec.nominalDiameterMm / 20, 'centimeters') : edgeOffsetFt;

    if (panelLenFt > 0 && 2 * edgeOffsetFt >= panelLenFt) {
      validationErrors.push('Combined edge clearance/offset meets or exceeds panel length.');
    }
    if (panelWidFt > 0 && 2 * edgeOffsetFt >= panelWidFt) {
      validationErrors.push('Combined edge clearance/offset meets or exceeds panel width.');
    }

    const hookPerBarRaw = Math.max(0, input.gridHookPerBar ?? 0);
    const hookPerBarFt =
      input.gridHookUnit === 'millimeters' ? toFeet(hookPerBarRaw / 10, 'centimeters') : toFeet(hookPerBarRaw, 'inches');

    const lapPerSpliceRaw = Math.max(0, input.gridUserLapLength ?? 0);
    const lapPerSpliceFt =
      input.gridUserLapUnit === 'millimeters'
        ? toFeet(lapPerSpliceRaw / 10, 'centimeters')
        : input.gridUserLapUnit === 'feet'
        ? lapPerSpliceRaw
        : toFeet(lapPerSpliceRaw, 'inches');

    if (input.gridEnableAutoLap && stockLengthFt > 0 && lapPerSpliceFt >= stockLengthFt) {
      validationErrors.push('User lap length cannot equal or exceed stock bar length.');
    }

    if (validationErrors.length === 0 && panelLenFt > 0 && panelWidFt > 0) {
      // X-direction bars run ALONG X (length), distributed ACROSS Y (width)
      const xCutLenFt = Math.max(0, panelLenFt - 2 * edgeOffsetFt);
      const usableDistYFt = Math.max(0, panelWidFt - 2 * xBarDistOffsetFt);
      const xIntervals = usableDistYFt <= 1e-9 ? 0 : Math.ceil(Math.max(0, usableDistYFt / xMaxSpacingFt - 1e-9));
      const xBarsPerMat = usableDistYFt <= 1e-9 ? 1 : xIntervals + 1;
      const xActualSpacingFt = xIntervals > 0 ? usableDistYFt / xIntervals : 0;
      const xTotalBars = xBarsPerMat * layerCount;

      const xSplices = input.gridEnableAutoLap ? getStockSplicesPerRun(xCutLenFt, stockLengthFt, lapPerSpliceFt) : 0;
      const xLapPerBarFt = xSplices * lapPerSpliceFt;

      // Y-direction bars run ALONG Y (width), distributed ACROSS X (length)
      const yCutLenFt = Math.max(0, panelWidFt - 2 * edgeOffsetFt);
      const usableDistXFt = Math.max(0, panelLenFt - 2 * yBarDistOffsetFt);
      const yIntervals = usableDistXFt <= 1e-9 ? 0 : Math.ceil(Math.max(0, usableDistXFt / yMaxSpacingFt - 1e-9));
      const yBarsPerMat = usableDistXFt <= 1e-9 ? 1 : yIntervals + 1;
      const yActualSpacingFt = yIntervals > 0 ? usableDistXFt / yIntervals : 0;
      const yTotalBars = yBarsPerMat * layerCount;

      const ySplices = input.gridEnableAutoLap ? getStockSplicesPerRun(yCutLenFt, stockLengthFt, lapPerSpliceFt) : 0;
      const yLapPerBarFt = ySplices * lapPerSpliceFt;

      rawLines.push(
        {
          id: 'grid-x',
          barMark: 'X1',
          description: `Longitudinal Bars (along Length, ${layerCount === 2 ? 'Double Mat' : 'Single Mat'})`,
          shapeLabel: hookPerBarFt > 0 ? 'With Schedule Hooks' : 'Straight Cut',
          barId: xBarSpec.id,
          totalBarCount: xTotalBars,
          singleSegmentFt: xCutLenFt,
          hookPerBarFt,
          lapPerBarFt: xLapPerBarFt,
        },
        {
          id: 'grid-y',
          barMark: 'Y1',
          description: `Transverse Bars (along Width, ${layerCount === 2 ? 'Double Mat' : 'Single Mat'})`,
          shapeLabel: hookPerBarFt > 0 ? 'With Schedule Hooks' : 'Straight Cut',
          barId: yBarSpec.id,
          totalBarCount: yTotalBars,
          singleSegmentFt: yCutLenFt,
          hookPerBarFt,
          lapPerBarFt: yLapPerBarFt,
        }
      );

      // Build grid detail summaries later after line calculations
      const makeGridDir = (
        axis: 'X' | 'Y',
        label: string,
        spec: ReturnType<typeof resolveBarSpec>,
        barCount: number,
        maxSpFt: number,
        actSpFt: number,
        usableDistFt: number,
        cutFt: number,
        splicesPerBar: number,
        lapPerBarFt: number
      ): GridDirectionResult => {
        const netLen = barCount * cutFt;
        const hookLen = barCount * hookPerBarFt;
        const lapLen = barCount * lapPerBarFt;
        const schedLen = netLen + hookLen + lapLen;
        const wasteLen = schedLen * (wastePercent / 100);
        const ordLen = schedLen + wasteLen;
        return {
          axis,
          label,
          barId: spec.id,
          barDesignation: spec.designation,
          barCount,
          maxSpacingInches: maxSpFt * 12,
          maxSpacingMm: maxSpFt * 12 * MM_PER_INCH,
          actualSpacingInches: actSpFt * 12,
          actualSpacingMm: actSpFt * 12 * MM_PER_INCH,
          usableDistSpanFt: usableDistFt,
          straightCutLengthFt: cutFt,
          straightCutLengthM: cutFt * METERS_PER_FOOT,
          hookAdditionPerBarFt: hookPerBarFt,
          splicesPerBar,
          lapAdditionPerBarFt: lapPerBarFt,
          cutLengthWithHooksAndLapsFt: cutFt + hookPerBarFt + lapPerBarFt,
          netStraightLengthFt: netLen,
          hookLengthTotalFt: hookLen,
          lapLengthTotalFt: lapLen,
          scheduleLengthFt: schedLen,
          wasteLengthFt: wasteLen,
          orderLengthFt: ordLen,
          netWeightLbs: netLen * spec.weightLbPerFt,
          orderWeightLbs: ordLen * spec.weightLbPerFt,
          roughStockBars: ordLen > 0 && stockLengthFt > 0 ? Math.ceil(ordLen / stockLengthFt) : 0,
        };
      };

      const areaSqFt = panelLenFt * panelWidFt;
      gridBreakdown = {
        panelAreaSqFt: areaSqFt,
        panelAreaSqM: areaSqFt * (METERS_PER_FOOT * METERS_PER_FOOT),
        layerCount,
        offsetConvention: offsetConv,
        endClearanceInches: edgeOffsetFt * 12,
        xDirection: makeGridDir('X', 'Along Length (X)', xBarSpec, xTotalBars, xMaxSpacingFt, xActualSpacingFt, usableDistYFt, xCutLenFt, xSplices, xLapPerBarFt),
        yDirection: makeGridDir('Y', 'Along Width (Y)', yBarSpec, yTotalBars, yMaxSpacingFt, yActualSpacingFt, usableDistXFt, yCutLenFt, ySplices, yLapPerBarFt),
      };
    }
  }

  // ── 3. MEMBER TAKE-OFF (User-Specified Drawings Only) ──────────────────────
  if (input.mode === 'member') {
    const memberType = input.memberType || 'footing';
    const repeats = Math.max(1, Math.floor(input.memberRepeatCount ?? 1));
    const spanFt = Math.max(0, toFeet(input.memberSpanLength ?? 0, input.memberSpanUnit || standard.defaultStockUnit));
    const crossFt = Math.max(0, toFeet(input.memberWidthOrDepth ?? 0, input.memberCrossWidthUnit || standard.defaultStockUnit));
    const rawCover = Math.max(0, input.memberCover ?? 0);
    const coverFt = input.memberCoverUnit === 'millimeters' ? toFeet(rawCover / 10, 'centimeters') : toFeet(rawCover, 'inches');

    const mainSpec = resolveBarSpec(standard.id, input.memberMainBarId || standard.defaultBarId, input.customBarSpec);
    const transSpec = resolveBarSpec(standard.id, input.memberTransverseBarId || standard.bars[0].id, input.customBarSpec);

    const endAllowanceFt = Math.max(
      0,
      toFeet(input.memberMainAdditionalEndAllowance ?? 0, input.memberMainAllowanceUnit || 'feet')
    );

    if (spanFt <= 0) {
      validationErrors.push('Member length / height must be greater than zero.');
    }
    if (2 * coverFt >= spanFt && spanFt > 0 && memberType !== 'column') {
      validationErrors.push('Combined cover exceeds member length.');
    }

    if (memberType === 'wall') {
      const wallHeightFt = crossFt;
      if (wallHeightFt <= 0) {
        validationErrors.push('Wall height must be greater than zero.');
      }
      const curtains: 1 | 2 = input.memberCurtainOrLayerCount === 2 ? 2 : 1;
      const vertSpacingFt = toSpacingFeet(input.memberWallVerticalSpacing ?? 16, input.memberWallSpacingUnit || 'inches');
      const horizSpacingFt = toSpacingFeet(input.memberWallHorizontalSpacing ?? 16, input.memberWallSpacingUnit || 'inches');

      if (vertSpacingFt <= 0 || horizSpacingFt <= 0) {
        validationErrors.push('Wall vertical and horizontal spacing must be greater than zero.');
      }

      if (validationErrors.length === 0 && wallHeightFt > 0) {
        const usableSpan = Math.max(0, spanFt - 2 * coverFt);
        const usableHeight = Math.max(0, wallHeightFt - 2 * coverFt);

        const vertCountPerCurtain = Math.ceil(Math.max(0, usableSpan / vertSpacingFt - 1e-9)) + 1;
        const horizCountPerCurtain = Math.ceil(Math.max(0, usableHeight / horizSpacingFt - 1e-9)) + 1;

        rawLines.push(
          {
            id: 'mem-wall-v',
            barMark: 'WV1',
            description: `Wall Vertical Bars (${curtains === 2 ? 'Double Curtain' : 'Single Curtain'} × ${repeats})`,
            shapeLabel: endAllowanceFt > 0 ? 'Vertical + Dowel Lap' : 'Straight Vertical',
            barId: mainSpec.id,
            totalBarCount: vertCountPerCurtain * curtains * repeats,
            singleSegmentFt: Math.max(0, wallHeightFt - 2 * coverFt),
            hookPerBarFt: endAllowanceFt,
            lapPerBarFt: 0,
          },
          {
            id: 'mem-wall-h',
            barMark: 'WH1',
            description: `Wall Horizontal Bars (${curtains === 2 ? 'Double Curtain' : 'Single Curtain'} × ${repeats})`,
            shapeLabel: 'Straight Horizontal',
            barId: transSpec.id,
            totalBarCount: horizCountPerCurtain * curtains * repeats,
            singleSegmentFt: Math.max(0, spanFt - 2 * coverFt),
            hookPerBarFt: 0,
            lapPerBarFt: 0,
          }
        );
      }
    } else if (memberType === 'pad') {
      const padWidFt = crossFt;
      if (padWidFt <= 0) {
        validationErrors.push('Pad footing width must be greater than zero.');
      }
      const xSpFt = toSpacingFeet(input.memberTransverseSpacing ?? 12, input.memberTransverseSpacingUnit || 'inches');
      const mainCountPerPad = Math.max(1, Math.floor(input.memberMainBarCount ?? 0));
      const yCountPerPad =
        xSpFt > 0 && padWidFt > 2 * coverFt
          ? Math.ceil(Math.max(0, (spanFt - 2 * coverFt) / xSpFt - 1e-9)) + 1
          : mainCountPerPad;

      if (validationErrors.length === 0 && padWidFt > 0) {
        rawLines.push(
          {
            id: 'mem-pad-x',
            barMark: 'PF1',
            description: `Pad Bottom X-Bars (${repeats} Pad${repeats > 1 ? 's' : ''})`,
            shapeLabel: endAllowanceFt > 0 ? 'Straight + End Hooks' : 'Straight',
            barId: mainSpec.id,
            totalBarCount: mainCountPerPad * repeats,
            singleSegmentFt: Math.max(0, spanFt - 2 * coverFt),
            hookPerBarFt: endAllowanceFt,
            lapPerBarFt: 0,
          },
          {
            id: 'mem-pad-y',
            barMark: 'PF2',
            description: `Pad Bottom Y-Bars (${repeats} Pad${repeats > 1 ? 's' : ''})`,
            shapeLabel: endAllowanceFt > 0 ? 'Straight + End Hooks' : 'Straight',
            barId: transSpec.id,
            totalBarCount: yCountPerPad * repeats,
            singleSegmentFt: Math.max(0, padWidFt - 2 * coverFt),
            hookPerBarFt: endAllowanceFt,
            lapPerBarFt: 0,
          }
        );
      }
    } else {
      // Footing, Beam, Column
      const mainCount = Math.max(1, Math.floor(input.memberMainBarCount ?? 4));
      const mainSingleCut = memberType === 'column' ? Math.max(0, spanFt - coverFt) : Math.max(0, spanFt - 2 * coverFt);

      if (validationErrors.length === 0) {
        const markPrefix = memberType === 'footing' ? 'F' : memberType === 'beam' ? 'B' : 'C';
        rawLines.push({
          id: `mem-${memberType}-main`,
          barMark: `${markPrefix}1`,
          description:
            memberType === 'column'
              ? `Column Longitudinal Bars (${repeats} Col${repeats > 1 ? 's' : ''})`
              : memberType === 'beam'
              ? `Beam Main Longitudinal Bars (${repeats} Beam${repeats > 1 ? 's' : ''})`
              : `Continuous Footing Main Bars (${repeats} Run${repeats > 1 ? 's' : ''})`,
          shapeLabel: endAllowanceFt > 0 ? 'Main + Starter/Hook' : 'Straight Run',
          barId: mainSpec.id,
          totalBarCount: mainCount * repeats,
          singleSegmentFt: mainSingleCut,
          hookPerBarFt: endAllowanceFt,
          lapPerBarFt: 0,
        });

        if (input.memberIncludeTransverse) {
          const tSpacingFt = toSpacingFeet(input.memberTransverseSpacing ?? 8, input.memberTransverseSpacingUnit || 'inches');
          const tCutLenFt = Math.max(0, toFeet(input.memberTransverseCutLength ?? 0, input.memberTransverseCutUnit || 'feet'));
          const tHookRaw = Math.max(0, input.memberTransverseHookAddition ?? 0);
          const tHookFt =
            input.memberTransverseHookUnit === 'millimeters'
              ? toFeet(tHookRaw / 10, 'centimeters')
              : toFeet(tHookRaw, 'inches');

          if (tSpacingFt <= 0 || tCutLenFt <= 0) {
            validationErrors.push('Transverse/stirrup spacing and cut length must be greater than zero.');
          } else {
            const distributeSpanFt = Math.max(0, spanFt - 2 * coverFt);
            const tCount = Math.ceil(Math.max(0, distributeSpanFt / tSpacingFt - 1e-9)) + 1;
            rawLines.push({
              id: `mem-${memberType}-trans`,
              barMark: `${markPrefix}2`,
              description:
                memberType === 'footing'
                  ? `Transverse Footing Cross-Bars`
                  : memberType === 'beam'
                  ? `Beam Closed Stirrups / Links`
                  : `Column Lateral Ties`,
              shapeLabel: tHookFt > 0 ? 'Tie / Stirrup + Hooks' : 'Scheduled Tie / Cross Bar',
              barId: transSpec.id,
              totalBarCount: tCount * repeats,
              singleSegmentFt: tCutLenFt,
              hookPerBarFt: tHookFt,
              lapPerBarFt: 0,
            });
          }
        }
      }
    }
  }

  // ── 4. BAR BENDING SCHEDULE (BBS) ──────────────────────────────────────────
  if (input.mode === 'bbs') {
    const rows = input.bbsRows || [];
    for (const r of rows) {
      const mCount = Math.max(0, Math.floor(r.memberCount));
      const bCount = Math.max(0, Math.floor(r.barsPerMember));
      const totalBars = mCount * bCount;
      const segFt = Math.max(0, toFeet(r.singleSegmentLength, r.lengthUnit || standard.defaultStockUnit));
      const hookFt =
        r.hookUnit === 'millimeters'
          ? toFeet(Math.max(0, r.hookAdditionPerBar) / 10, 'centimeters')
          : toFeet(Math.max(0, r.hookAdditionPerBar), r.hookUnit || 'inches');
      const lapFt =
        r.lapUnit === 'millimeters'
          ? toFeet(Math.max(0, r.lapAdditionPerBar) / 10, 'centimeters')
          : toFeet(Math.max(0, r.lapAdditionPerBar), r.lapUnit || 'inches');

      if (totalBars > 0 && segFt > 0) {
        rawLines.push({
          id: r.id,
          barMark: r.barMark.trim() || 'M1',
          description: r.description.trim() || 'Scheduled Reinforcement',
          shapeLabel: r.shapeLabel.trim() || 'Custom Schedule',
          barId: r.barId || standard.defaultBarId,
          totalBarCount: totalBars,
          singleSegmentFt: segFt,
          hookPerBarFt: hookFt,
          lapPerBarFt: lapFt,
        });
      }
    }
  }

  // ── COMPUTE LINE RESULTS & AGGREGATIONS ────────────────────────────────────
  const scheduleRows: CalculatedBBSRow[] = [];
  const groupedMap = new Map<string, { spec: ReturnType<typeof resolveBarSpec>; bars: number; net: number; hooks: number; laps: number }>();

  let totalBarCount = 0;
  let netStraightLengthFt = 0;
  let hookBendLengthFt = 0;
  let lapSpliceLengthFt = 0;
  let scheduleLengthFt = 0;
  let wasteLengthFt = 0;
  let orderLengthFt = 0;

  let netWeightLbs = 0;
  let netWeightKg = 0;
  let scheduleWeightLbs = 0;
  let scheduleWeightKg = 0;
  let orderWeightLbs = 0;
  let orderWeightKg = 0;

  for (const line of rawLines) {
    const spec = resolveBarSpec(standard.id, line.barId, input.customBarSpec);
    const singleCutFt = line.singleSegmentFt + line.hookPerBarFt + line.lapPerBarFt;
    const netFt = line.totalBarCount * line.singleSegmentFt;
    const hooksFt = line.totalBarCount * line.hookPerBarFt;
    const lapsFt = line.totalBarCount * line.lapPerBarFt;
    const schedFt = netFt + hooksFt + lapsFt;
    const wasteFt = schedFt * (wastePercent / 100);
    const ordFt = schedFt + wasteFt;

    const lineNetLbs = netFt * spec.weightLbPerFt;
    const lineNetKg = netFt * METERS_PER_FOOT * spec.massKgPerM;
    const lineSchedLbs = schedFt * spec.weightLbPerFt;
    const lineSchedKg = schedFt * METERS_PER_FOOT * spec.massKgPerM;
    const lineOrdLbs = ordFt * spec.weightLbPerFt;
    const lineOrdKg = ordFt * METERS_PER_FOOT * spec.massKgPerM;

    scheduleRows.push({
      id: line.id,
      barMark: line.barMark,
      description: line.description,
      shapeLabel: line.shapeLabel,
      barId: spec.id,
      barDesignation: spec.designation,
      totalBarCount: line.totalBarCount,
      singleCutLengthFt: singleCutFt,
      singleCutLengthM: singleCutFt * METERS_PER_FOOT,
      netStraightLengthFt: netFt,
      hookTotalFt: hooksFt,
      lapTotalFt: lapsFt,
      scheduleLengthFt: schedFt,
      wasteLengthFt: wasteFt,
      orderLengthFt: ordFt,
      netWeightLbs: lineNetLbs,
      netWeightKg: lineNetKg,
      orderWeightLbs: lineOrdLbs,
      orderWeightKg: lineOrdKg,
      unitWeightLbPerFt: spec.weightLbPerFt,
      massKgPerM: spec.massKgPerM,
    });

    totalBarCount += line.totalBarCount;
    netStraightLengthFt += netFt;
    hookBendLengthFt += hooksFt;
    lapSpliceLengthFt += lapsFt;
    scheduleLengthFt += schedFt;
    wasteLengthFt += wasteFt;
    orderLengthFt += ordFt;

    netWeightLbs += lineNetLbs;
    netWeightKg += lineNetKg;
    scheduleWeightLbs += lineSchedLbs;
    scheduleWeightKg += lineSchedKg;
    orderWeightLbs += lineOrdLbs;
    orderWeightKg += lineOrdKg;

    const existing = groupedMap.get(spec.id);
    if (existing) {
      existing.bars += line.totalBarCount;
      existing.net += netFt;
      existing.hooks += hooksFt;
      existing.laps += lapsFt;
    } else {
      groupedMap.set(spec.id, {
        spec,
        bars: line.totalBarCount,
        net: netFt,
        hooks: hooksFt,
        laps: lapsFt,
      });
    }
  }

  if (input.mode === 'member') {
    memberBreakdown = {
      memberType: input.memberType || 'footing',
      repeatCount: Math.max(1, Math.floor(input.memberRepeatCount ?? 1)),
      rows: scheduleRows,
    };
  }

  // Group summary & pricing by Bar Size
  const priceUnit = input.priceUnit || 'per_short_ton';
  const uniformPrice =
    input.uniformUnitPrice !== undefined && input.uniformUnitPrice !== null && input.uniformUnitPrice > 0
      ? input.uniformUnitPrice
      : null;

  let steelCostSubtotal = 0;
  let anySteelPriced = false;

  const groupedByBarSize: GroupedBarSummary[] = [];
  let roughTotalStockBars = 0;

  for (const [, grp] of groupedMap.entries()) {
    const schedFt = grp.net + grp.hooks + grp.laps;
    const wasteFt = schedFt * (wastePercent / 100);
    const ordFt = schedFt + wasteFt;
    const ordM = ordFt * METERS_PER_FOOT;

    const gNetLbs = grp.net * grp.spec.weightLbPerFt;
    const gNetKg = grp.net * METERS_PER_FOOT * grp.spec.massKgPerM;
    const gOrdLbs = ordFt * grp.spec.weightLbPerFt;
    const gOrdKg = ordM * grp.spec.massKgPerM;
    const gShortTons = gOrdLbs / LBS_PER_US_TON;
    const gMetricTonnes = gOrdKg / 1000;
    const gStockBars = ordFt > 0 && stockLengthFt > 0 ? Math.ceil(ordFt / stockLengthFt) : 0;
    roughTotalStockBars += gStockBars;

    const mapRate = input.pricePerBarMap?.[grp.spec.id];
    const effectiveRate = mapRate !== undefined && mapRate !== null && mapRate > 0 ? mapRate : uniformPrice;

    let grpCost: number | undefined;
    if (effectiveRate !== null && effectiveRate > 0 && ordFt > 0) {
      anySteelPriced = true;
      switch (priceUnit) {
        case 'per_lb':
          grpCost = gOrdLbs * effectiveRate;
          break;
        case 'per_short_ton':
          grpCost = gShortTons * effectiveRate;
          break;
        case 'per_kg':
          grpCost = gOrdKg * effectiveRate;
          break;
        case 'per_metric_tonne':
          grpCost = gMetricTonnes * effectiveRate;
          break;
        case 'per_stock_bar':
          grpCost = gStockBars * effectiveRate;
          break;
        case 'per_ft':
          grpCost = ordFt * effectiveRate;
          break;
        case 'per_m':
          grpCost = ordM * effectiveRate;
          break;
      }
      steelCostSubtotal += grpCost;
    }

    groupedByBarSize.push({
      barId: grp.spec.id,
      designation: grp.spec.designation,
      standardName: grp.spec.sourceStandard,
      nominalDiameterIn: grp.spec.nominalDiameterIn,
      nominalDiameterMm: grp.spec.nominalDiameterMm,
      unitWeightLbPerFt: grp.spec.weightLbPerFt,
      massKgPerM: grp.spec.massKgPerM,
      totalBarsCount: grp.bars,
      netStraightLengthFt: grp.net,
      hookLengthFt: grp.hooks,
      lapLengthFt: grp.laps,
      scheduleLengthFt: schedFt,
      wasteLengthFt: wasteFt,
      orderLengthFt: ordFt,
      orderLengthM: ordM,
      netWeightLbs: gNetLbs,
      netWeightKg: gNetKg,
      orderWeightLbs: gOrdLbs,
      orderWeightKg: gOrdKg,
      orderWeightShortTons: gShortTons,
      orderWeightMetricTonnes: gMetricTonnes,
      roughStockBars: gStockBars,
      estimatedSteelCost: grpCost,
    });
  }

  const deliverySubtotal = Math.max(0, input.deliveryFee ?? 0);
  const fabricationSubtotal = Math.max(0, input.fabricationFee ?? 0);
  const accessoriesSubtotal = Math.max(0, input.accessoriesCost ?? 0);
  const hasAnyOtherFee =
    (input.deliveryFee !== undefined && input.deliveryFee !== null && input.deliveryFee > 0) ||
    (input.fabricationFee !== undefined && input.fabricationFee !== null && input.fabricationFee > 0) ||
    (input.accessoriesCost !== undefined && input.accessoriesCost !== null && input.accessoriesCost > 0);

  const hasCostData = (anySteelPriced || hasAnyOtherFee) && orderLengthFt > 0;
  const subtotalBeforeTax = steelCostSubtotal + deliverySubtotal + fabricationSubtotal + accessoriesSubtotal;
  const taxRate = Math.max(0, input.taxPercent ?? 0);
  const taxSubtotal = hasCostData ? subtotalBeforeTax * (taxRate / 100) : 0;
  const grandTotal = hasCostData ? subtotalBeforeTax + taxSubtotal : 0;

  const orderWeightShortTons = orderWeightLbs / LBS_PER_US_TON;
  const orderWeightMetricTonnes = orderWeightKg / 1000;

  return {
    isValid: validationErrors.length === 0,
    validationErrors,
    mode: input.mode,
    standard,
    stockLengthFt,
    stockLengthM,
    wastePercent,
    totalBarCount,
    netStraightLengthFt,
    netStraightLengthM: netStraightLengthFt * METERS_PER_FOOT,
    hookBendLengthFt,
    lapSpliceLengthFt,
    scheduleLengthFt,
    scheduleLengthM: scheduleLengthFt * METERS_PER_FOOT,
    wasteLengthFt,
    orderLengthFt,
    orderLengthM: orderLengthFt * METERS_PER_FOOT,
    netWeightLbs,
    netWeightKg,
    netWeightShortTons: netWeightLbs / LBS_PER_US_TON,
    netWeightMetricTonnes: netWeightKg / 1000,
    scheduleWeightLbs,
    scheduleWeightKg,
    orderWeightLbs,
    orderWeightKg,
    orderWeightShortTons,
    orderWeightMetricTonnes,
    roughTotalStockBars,
    quickUnitBarSpec,
    gridBreakdown,
    memberBreakdown,
    scheduleRows,
    groupedByBarSize,
    hasCostData,
    steelCostSubtotal,
    deliverySubtotal,
    fabricationSubtotal,
    accessoriesSubtotal,
    subtotalBeforeTax,
    taxSubtotal,
    grandTotal,
    costPerShortTon: hasCostData && orderWeightShortTons > 0 ? grandTotal / orderWeightShortTons : undefined,
    costPerMetricTonne: hasCostData && orderWeightMetricTonnes > 0 ? grandTotal / orderWeightMetricTonnes : undefined,
  };
}

/**
 * Generates CSV content for a preliminary bar schedule export.
 */
export function buildRebarBBSCSV(result: RebarCalculationResult): string {
  const rows = [
    ['PRELIMINARY REBAR TAKE-OFF SCHEDULE — NOT CERTIFIED STRUCTURAL ENGINEERING OR FABRICATION BBS'],
    ['Standard', result.standard.name, 'Source', result.standard.sourceCitation],
    ['Stock Length', `${result.stockLengthFt.toFixed(2)} ft (${result.stockLengthM.toFixed(2)} m)`, 'Waste %', `${result.wastePercent}%`],
    [],
    [
      'Bar Mark',
      'Description',
      'Shape / Note',
      'Bar Size',
      'Total Bars',
      'Cut Length (ft)',
      'Cut Length (m)',
      'Net Length (ft)',
      'Hooks (ft)',
      'Laps (ft)',
      'Order Length + Waste (ft)',
      'Net Weight (lb)',
      'Order Weight (lb)',
      'Order Weight (kg)',
    ],
  ];

  for (const r of result.scheduleRows) {
    rows.push([
      r.barMark,
      r.description,
      r.shapeLabel,
      r.barDesignation,
      String(r.totalBarCount),
      r.singleCutLengthFt.toFixed(2),
      r.singleCutLengthM.toFixed(3),
      r.netStraightLengthFt.toFixed(2),
      r.hookTotalFt.toFixed(2),
      r.lapTotalFt.toFixed(2),
      r.orderLengthFt.toFixed(2),
      r.netWeightLbs.toFixed(1),
      r.orderWeightLbs.toFixed(1),
      r.orderWeightKg.toFixed(1),
    ]);
  }

  rows.push([]);
  rows.push(['GROUPED PROCUREMENT SUMMARY BY BAR SIZE (INCLUDES WASTE)']);
  rows.push(['Bar Size', 'Total Bars', 'Order Length (ft)', 'Order Length (m)', 'Net Weight (lb)', 'Order Weight (lb)', 'Order Weight (Short Tons)', 'Order Weight (Metric Tonnes)', 'Rough Stock Bars']);

  for (const g of result.groupedByBarSize) {
    rows.push([
      g.designation,
      String(g.totalBarsCount),
      g.orderLengthFt.toFixed(1),
      g.orderLengthM.toFixed(1),
      g.netWeightLbs.toFixed(1),
      g.orderWeightLbs.toFixed(1),
      g.orderWeightShortTons.toFixed(3),
      g.orderWeightMetricTonnes.toFixed(3),
      String(g.roughStockBars),
    ]);
  }

  return rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
}
