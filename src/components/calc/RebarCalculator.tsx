import React, { useState, useId } from 'react';
import { formatNumber } from '../../lib/calc/units';
import type { LengthUnit } from '../../lib/calc/units';
import type {
  RebarStandardId,
  RebarMode,
  RebarMemberType,
  OffsetConvention,
  SpacingUnit,
  RebarPriceUnit,
  BBSRowItem,
  RebarCalculationInput,
} from '../../lib/calc/rebar';
import {
  REBAR_STANDARDS,
  resolveBarSpec,
  calculateRebar,
  buildRebarBBSCSV,
  METERS_PER_FOOT,
} from '../../lib/calc/rebar';
import { saveProject } from '../../lib/storage/projects';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import {
  Bookmark,
  Check,
  RotateCcw,
  PlusCircle,
  Trash2,
  DollarSign,
  Scale,
  Table2,
  Building2,
  Grid,
  Printer,
  Copy,
  Download,
  AlertTriangle,
  Info,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | null;
  onNumberChange?: (val: number) => void;
  onNullableChange?: (val: number | null) => void;
  fallback?: number;
  minVal?: number;
  maxVal?: number;
  integer?: boolean;
}

/**
 * Controlled numeric input that preserves empty/partial decimal drafts during editing
 * so clearing or backspacing never snaps a box prematurely back to "0".
 */
function NumericInput({
  value,
  onNumberChange,
  onNullableChange,
  fallback = 0,
  minVal = 0,
  maxVal,
  integer = false,
  onFocus,
  onBlur,
  ...rest
}: NumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (raw: string) => {
    if (raw.trim() === '') {
      if (onNullableChange) onNullableChange(null);
      else onNumberChange?.(fallback);
      return;
    }
    const parsed = integer ? parseInt(raw, 10) : parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    let clamped = parsed;
    if (minVal !== undefined && clamped < minVal) clamped = minVal;
    if (maxVal !== undefined && clamped > maxVal) clamped = maxVal;
    if (onNullableChange) onNullableChange(clamped);
    else onNumberChange?.(clamped);
  };

  return (
    <input
      {...rest}
      type="number"
      inputMode={integer ? 'numeric' : 'decimal'}
      value={draft !== null ? draft : value === null ? '' : String(value)}
      onFocus={(e) => {
        setDraft(value === null ? '' : String(value));
        onFocus?.(e);
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        commit(next);
      }}
      onBlur={(e) => {
        setDraft(null);
        onBlur?.(e);
      }}
    />
  );
}

type ActiveWorkspaceTab = RebarMode | 'budget';

const LENGTH_UNIT_OPTIONS: { value: LengthUnit; label: string }[] = [
  { value: 'feet', label: 'ft' },
  { value: 'inches', label: 'in' },
  { value: 'yards', label: 'yd' },
  { value: 'meters', label: 'm' },
  { value: 'centimeters', label: 'cm' },
];

const SPACING_UNIT_OPTIONS: { value: SpacingUnit; label: string }[] = [
  { value: 'inches', label: 'in' },
  { value: 'millimeters', label: 'mm' },
  { value: 'centimeters', label: 'cm' },
  { value: 'feet', label: 'ft' },
];

export default function RebarCalculator() {
  const uid = useId();

  // Active Tab ('quick' | 'grid' | 'member' | 'bbs' | 'budget')
  const [activeTab, setActiveTab] = useState<ActiveWorkspaceTab>('quick');
  // Last active take-off calculation mode (stays active when switching to 'budget' cost tab)
  const [calcMode, setCalcMode] = useState<RebarMode>('quick');

  // Global Standard & Procurement Config (preserved across modes)
  const [standardId, setStandardId] = useState<RebarStandardId>('astm-a615');
  const [pendingStandard, setPendingStandard] = useState<RebarStandardId | null>(null);
  const [stockBarLength, setStockBarLength] = useState<number>(20);
  const [stockBarUnit, setStockBarUnit] = useState<LengthUnit>('feet');
  const [wastePercent, setWastePercent] = useState<number>(5);
  const [displayMassSystem, setDisplayMassSystem] = useState<'imperial' | 'metric'>('imperial');

  // Custom Diameter / Unit Weight Config
  const [customDiaValue, setCustomDiaValue] = useState<number>(12.7);
  const [customDiaUnit, setCustomDiaUnit] = useState<'mm' | 'inches'>('mm');
  const [customUnitMass, setCustomUnitMass] = useState<number | null>(null);
  const [customUnitMassUnit, setCustomUnitMassUnit] = useState<'kg_per_m' | 'lb_per_ft'>('kg_per_m');
  const [customBarLabel, setCustomBarLabel] = useState<string>('Custom Bar');

  // Mode 1: Quick Weight
  const [quickInputType, setQuickInputType] = useState<'total_length' | 'count_and_length' | 'stock_bars'>('total_length');
  const [quickBarId, setQuickBarId] = useState<string>('#4');
  const [quickTotalLength, setQuickTotalLength] = useState<number>(200);
  const [quickLengthUnit, setQuickLengthUnit] = useState<LengthUnit>('feet');
  const [quickBarCount, setQuickBarCount] = useState<number>(20);
  const [quickSingleBarLength, setQuickSingleBarLength] = useState<number>(20);
  const [quickStockBarCount, setQuickStockBarCount] = useState<number>(15);

  // Mode 2: Slab / Wall / Mat Grid
  const [gridPanelLength, setGridPanelLength] = useState<number>(20);
  const [gridLengthUnit, setGridLengthUnit] = useState<LengthUnit>('feet');
  const [gridPanelWidth, setGridPanelWidth] = useState<number>(12);
  const [gridWidthUnit, setGridWidthUnit] = useState<LengthUnit>('feet');
  const [gridOffsetConvention, setGridOffsetConvention] = useState<OffsetConvention>('clear_cover');
  const [gridEdgeOffset, setGridEdgeOffset] = useState<number>(3);
  const [gridEdgeOffsetUnit, setGridEdgeOffsetUnit] = useState<'inches' | 'millimeters' | 'feet'>('inches');
  const [gridLayerCount, setGridLayerCount] = useState<1 | 2>(1);
  const [gridXBarId, setGridXBarId] = useState<string>('#4');
  const [gridXMaxSpacing, setGridXMaxSpacing] = useState<number>(18);
  const [gridXSpacingUnit, setGridXSpacingUnit] = useState<SpacingUnit>('inches');
  const [gridYBarId, setGridYBarId] = useState<string>('#4');
  const [gridYMaxSpacing, setGridYMaxSpacing] = useState<number>(18);
  const [gridYSpacingUnit, setGridYSpacingUnit] = useState<SpacingUnit>('inches');
  const [gridEnableAutoLap, setGridEnableAutoLap] = useState<boolean>(false);
  const [gridUserLapLength, setGridUserLapLength] = useState<number>(24);
  const [gridUserLapUnit, setGridUserLapUnit] = useState<'inches' | 'millimeters' | 'feet'>('inches');
  const [gridHookPerBar, setGridHookPerBar] = useState<number>(0);
  const [gridHookUnit, setGridHookUnit] = useState<'inches' | 'millimeters'>('inches');

  // Mode 3: Structural Member Take-Off
  const [memberType, setMemberType] = useState<RebarMemberType>('footing');
  const [memberRepeatCount, setMemberRepeatCount] = useState<number>(1);
  const [memberSpanLength, setMemberSpanLength] = useState<number>(40);
  const [memberSpanUnit, setMemberSpanUnit] = useState<LengthUnit>('feet');
  const [memberWidthOrDepth, setMemberWidthOrDepth] = useState<number>(8); // Wall height or Pad width
  const [memberCrossWidthUnit, setMemberCrossWidthUnit] = useState<LengthUnit>('feet');
  const [memberCover, setMemberCover] = useState<number>(3);
  const [memberCoverUnit, setMemberCoverUnit] = useState<'inches' | 'millimeters'>('inches');
  const [memberMainBarId, setMemberMainBarId] = useState<string>('#5');
  const [memberMainBarCount, setMemberMainBarCount] = useState<number>(4);
  const [memberMainEndAllowance, setMemberMainEndAllowance] = useState<number>(0);
  const [memberMainAllowanceUnit, setMemberMainAllowanceUnit] = useState<LengthUnit>('inches');
  const [memberIncludeTransverse, setMemberIncludeTransverse] = useState<boolean>(true);
  const [memberTransverseBarId, setMemberTransverseBarId] = useState<string>('#3');
  const [memberTransverseSpacing, setMemberTransverseSpacing] = useState<number>(12);
  const [memberTransverseSpacingUnit, setMemberTransverseSpacingUnit] = useState<SpacingUnit>('inches');
  const [memberTransverseCutLength, setMemberTransverseCutLength] = useState<number>(1.5);
  const [memberTransverseCutUnit, setMemberTransverseCutUnit] = useState<LengthUnit>('feet');
  const [memberTransverseHook, setMemberTransverseHook] = useState<number>(0);
  const [memberTransverseHookUnit, setMemberTransverseHookUnit] = useState<'inches' | 'millimeters'>('inches');
  const [memberWallCurtains, setMemberWallCurtains] = useState<1 | 2>(1);
  const [memberWallVertSpacing, setMemberWallVertSpacing] = useState<number>(16);
  const [memberWallHorizSpacing, setMemberWallHorizSpacing] = useState<number>(16);
  const [memberWallSpacingUnit, setMemberWallSpacingUnit] = useState<SpacingUnit>('inches');

  // Mode 4: BBS Bar Schedule Rows
  const [bbsRows, setBbsRows] = useState<BBSRowItem[]>([
    {
      id: 'bbs-row-1',
      barMark: 'S1',
      description: 'Slab X-Direction Bottom Mat',
      shapeLabel: 'Straight',
      barId: '#4',
      memberCount: 1,
      barsPerMember: 9,
      singleSegmentLength: 19.5,
      lengthUnit: 'feet',
      hookAdditionPerBar: 0,
      hookUnit: 'inches',
      lapAdditionPerBar: 0,
      lapUnit: 'inches',
    },
    {
      id: 'bbs-row-2',
      barMark: 'S2',
      description: 'Slab Y-Direction Bottom Mat',
      shapeLabel: 'Straight',
      barId: '#4',
      memberCount: 1,
      barsPerMember: 14,
      singleSegmentLength: 11.5,
      lengthUnit: 'feet',
      hookAdditionPerBar: 0,
      hookUnit: 'inches',
      lapAdditionPerBar: 0,
      lapUnit: 'inches',
    },
  ]);
  const [bbsEditedByUser, setBbsEditedByUser] = useState<boolean>(false);

  // Mode 5: Optional Pricing
  const [priceUnit, setPriceUnit] = useState<RebarPriceUnit>('per_short_ton');
  const [uniformUnitPrice, setUniformUnitPrice] = useState<number | null>(null);
  const [pricePerBarMap, setPricePerBarMap] = useState<Record<string, number | null>>({});
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [fabricationFee, setFabricationFee] = useState<number | null>(null);
  const [accessoriesCost, setAccessoriesCost] = useState<number | null>(null);
  const [taxPercent, setTaxPercent] = useState<number | null>(null);

  // Validation / Blur & Live Status Announcements
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const markTouched = (field: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
  };

  const activeStd = REBAR_STANDARDS[standardId];

  // Apply standard change cleanly
  const applyStandardSwitch = (targetStdId: RebarStandardId) => {
    const nextStd = REBAR_STANDARDS[targetStdId];
    setStandardId(targetStdId);
    setPendingStandard(null);

    const defBar = nextStd.defaultBarId;
    const altSmallBar = nextStd.bars[1]?.id || nextStd.bars[0].id;
    const altMedBar = nextStd.bars[2]?.id || nextStd.bars[0].id;

    setStockBarLength(nextStd.defaultStockLength);
    setStockBarUnit(nextStd.defaultStockUnit);
    setQuickBarId(defBar);
    setQuickLengthUnit(nextStd.defaultStockUnit);
    setGridXBarId(defBar);
    setGridYBarId(defBar);
    setMemberMainBarId(altMedBar);
    setMemberTransverseBarId(nextStd.bars[0].id);

    if (nextStd.system === 'metric') {
      setDisplayMassSystem('metric');
      setGridLengthUnit('meters');
      setGridWidthUnit('meters');
      setGridXSpacingUnit('millimeters');
      setGridYSpacingUnit('millimeters');
      setGridXMaxSpacing(200);
      setGridYMaxSpacing(200);
      setGridEdgeOffsetUnit('millimeters');
      setGridEdgeOffset(50);
      setGridHookUnit('millimeters');
      setGridUserLapUnit('millimeters');
      setGridUserLapLength(600);
      setMemberSpanUnit('meters');
      setMemberCrossWidthUnit('meters');
      setMemberCoverUnit('millimeters');
      setMemberCover(50);
      setMemberTransverseSpacingUnit('millimeters');
      setMemberTransverseSpacing(200);
      setMemberWallSpacingUnit('millimeters');
      setMemberWallVertSpacing(200);
      setMemberWallHorizSpacing(200);
      if (priceUnit === 'per_short_ton' || priceUnit === 'per_lb' || priceUnit === 'per_ft') {
        setPriceUnit('per_metric_tonne');
      }
      setBbsRows([
        {
          id: `bbs-m-1`,
          barMark: 'S1',
          description: 'Panel Main Bars (Metric)',
          shapeLabel: 'Straight',
          barId: defBar,
          memberCount: 1,
          barsPerMember: 16,
          singleSegmentLength: 5.9,
          lengthUnit: 'meters',
          hookAdditionPerBar: 0,
          hookUnit: 'millimeters',
          lapAdditionPerBar: 0,
          lapUnit: 'millimeters',
        },
        {
          id: `bbs-m-2`,
          barMark: 'S2',
          description: 'Distribution Bars (Metric)',
          shapeLabel: 'Straight',
          barId: altSmallBar,
          memberCount: 1,
          barsPerMember: 24,
          singleSegmentLength: 3.9,
          lengthUnit: 'meters',
          hookAdditionPerBar: 0,
          hookUnit: 'millimeters',
          lapAdditionPerBar: 0,
          lapUnit: 'millimeters',
        },
      ]);
    } else {
      setDisplayMassSystem('imperial');
      setGridLengthUnit('feet');
      setGridWidthUnit('feet');
      setGridXSpacingUnit('inches');
      setGridYSpacingUnit('inches');
      setGridXMaxSpacing(18);
      setGridYMaxSpacing(18);
      setGridEdgeOffsetUnit('inches');
      setGridEdgeOffset(3);
      setGridHookUnit('inches');
      setGridUserLapUnit('inches');
      setGridUserLapLength(24);
      setMemberSpanUnit('feet');
      setMemberCrossWidthUnit('feet');
      setMemberCoverUnit('inches');
      setMemberCover(3);
      setMemberTransverseSpacingUnit('inches');
      setMemberTransverseSpacing(12);
      setMemberWallSpacingUnit('inches');
      setMemberWallVertSpacing(16);
      setMemberWallHorizSpacing(16);
      if (priceUnit === 'per_metric_tonne' || priceUnit === 'per_kg' || priceUnit === 'per_m') {
        setPriceUnit('per_short_ton');
      }
      setBbsRows([
        {
          id: `bbs-us-1`,
          barMark: 'S1',
          description: 'Slab X-Direction Bottom Mat',
          shapeLabel: 'Straight',
          barId: defBar,
          memberCount: 1,
          barsPerMember: 9,
          singleSegmentLength: 19.5,
          lengthUnit: 'feet',
          hookAdditionPerBar: 0,
          hookUnit: 'inches',
          lapAdditionPerBar: 0,
          lapUnit: 'inches',
        },
        {
          id: `bbs-us-2`,
          barMark: 'S2',
          description: 'Slab Y-Direction Bottom Mat',
          shapeLabel: 'Straight',
          barId: defBar,
          memberCount: 1,
          barsPerMember: 14,
          singleSegmentLength: 11.5,
          lengthUnit: 'feet',
          hookAdditionPerBar: 0,
          hookUnit: 'inches',
          lapAdditionPerBar: 0,
          lapUnit: 'inches',
        },
      ]);
    }
    setBbsEditedByUser(false);
    setPricePerBarMap({});
    setStatusMessage(`Switched rebar standard to ${nextStd.name}.`);
  };

  const handleStandardChangeRequest = (nextId: RebarStandardId) => {
    if (nextId === standardId) return;
    if (bbsEditedByUser && bbsRows.length > 0 && nextId !== 'custom' && standardId !== 'custom') {
      setPendingStandard(nextId);
      return;
    }
    applyStandardSwitch(nextId);
  };

  const handleTabChange = (val: string) => {
    const nextTab = val as ActiveWorkspaceTab;
    setActiveTab(nextTab);
    if (nextTab === 'quick' || nextTab === 'grid' || nextTab === 'member' || nextTab === 'bbs') {
      setCalcMode(nextTab);
    }
  };

  // Switch Member Template cleanly with typical template defaults (never structurally designing)
  const handleMemberTemplateSelect = (mType: RebarMemberType) => {
    setMemberType(mType);
    const isMetric = activeStd.system === 'metric';
    if (mType === 'footing') {
      setMemberSpanLength(isMetric ? 12 : 40);
      setMemberSpanUnit(isMetric ? 'meters' : 'feet');
      setMemberMainBarCount(3);
      setMemberIncludeTransverse(true);
      setMemberTransverseCutLength(isMetric ? 0.45 : 1.5);
      setMemberTransverseCutUnit(isMetric ? 'meters' : 'feet');
      setMemberTransverseSpacing(isMetric ? 300 : 12);
    } else if (mType === 'beam') {
      setMemberSpanLength(isMetric ? 6 : 20);
      setMemberSpanUnit(isMetric ? 'meters' : 'feet');
      setMemberMainBarCount(4);
      setMemberIncludeTransverse(true);
      setMemberTransverseCutLength(isMetric ? 1.4 : 4.5);
      setMemberTransverseCutUnit(isMetric ? 'meters' : 'feet');
      setMemberTransverseSpacing(isMetric ? 150 : 6);
    } else if (mType === 'column') {
      setMemberSpanLength(isMetric ? 3.2 : 10);
      setMemberSpanUnit(isMetric ? 'meters' : 'feet');
      setMemberMainBarCount(4);
      setMemberIncludeTransverse(true);
      setMemberTransverseCutLength(isMetric ? 1.1 : 3.5);
      setMemberTransverseCutUnit(isMetric ? 'meters' : 'feet');
      setMemberTransverseSpacing(isMetric ? 200 : 8);
    } else if (mType === 'wall') {
      setMemberSpanLength(isMetric ? 10 : 30);
      setMemberSpanUnit(isMetric ? 'meters' : 'feet');
      setMemberWidthOrDepth(isMetric ? 2.4 : 8);
      setMemberCrossWidthUnit(isMetric ? 'meters' : 'feet');
      setMemberWallCurtains(1);
    } else if (mType === 'pad') {
      setMemberSpanLength(isMetric ? 1.5 : 5);
      setMemberSpanUnit(isMetric ? 'meters' : 'feet');
      setMemberWidthOrDepth(isMetric ? 1.5 : 5);
      setMemberCrossWidthUnit(isMetric ? 'meters' : 'feet');
      setMemberMainBarCount(6);
      setMemberTransverseSpacing(isMetric ? 250 : 10);
    }
  };

  // Assemble calculation input
  const calculationInput: RebarCalculationInput = {
    mode: calcMode,
    standardId,
    stockBarLength,
    stockBarUnit,
    wastePercent,
    customBarSpec:
      standardId === 'custom'
        ? {
            diameterValue: customDiaValue,
            diameterUnit: customDiaUnit,
            customMassValue: customUnitMass,
            customMassUnit: customUnitMassUnit,
            designationLabel: customBarLabel,
          }
        : undefined,
    quickInputType,
    quickBarId,
    quickTotalLength,
    quickLengthUnit,
    quickBarCount,
    quickSingleBarLength,
    quickStockBarCount,
    gridPanelLength,
    gridLengthUnit,
    gridPanelWidth,
    gridWidthUnit,
    gridOffsetConvention,
    gridEdgeOffset,
    gridEdgeOffsetUnit,
    gridLayerCount,
    gridXBarId,
    gridXMaxSpacing,
    gridXSpacingUnit,
    gridYBarId,
    gridYMaxSpacing,
    gridYSpacingUnit,
    gridEnableAutoLap,
    gridUserLapLength,
    gridUserLapUnit,
    gridHookPerBar,
    gridHookUnit,
    memberType,
    memberRepeatCount,
    memberSpanLength,
    memberSpanUnit,
    memberWidthOrDepth,
    memberCrossWidthUnit,
    memberCover,
    memberCoverUnit,
    memberMainBarId,
    memberMainBarCount,
    memberMainAdditionalEndAllowance: memberMainEndAllowance,
    memberMainAllowanceUnit,
    memberIncludeTransverse,
    memberTransverseBarId,
    memberTransverseSpacing,
    memberTransverseSpacingUnit,
    memberTransverseCutLength,
    memberTransverseCutUnit,
    memberTransverseHookAddition: memberTransverseHook,
    memberTransverseHookUnit,
    memberCurtainOrLayerCount: memberWallCurtains,
    memberWallVerticalSpacing: memberWallVertSpacing,
    memberWallHorizontalSpacing: memberWallHorizSpacing,
    memberWallSpacingUnit,
    bbsRows,
    priceUnit,
    uniformUnitPrice,
    pricePerBarMap,
    deliveryFee,
    fabricationFee,
    accessoriesCost,
    taxPercent,
  };

  const result = calculateRebar(calculationInput);

  // Push active Grid or Member lines into the Project BBS Schedule
  const handlePushToBBS = () => {
    if (result.scheduleRows.length === 0) return;
    const isMetric = activeStd.system === 'metric';
    const newRows: BBSRowItem[] = result.scheduleRows.map((sr, i) => ({
      id: `bbs-push-${Date.now()}-${i}`,
      barMark: `${sr.barMark}`,
      description: sr.description,
      shapeLabel: sr.shapeLabel,
      barId: sr.barId,
      memberCount: 1,
      barsPerMember: sr.totalBarCount,
      singleSegmentLength: Number((isMetric ? sr.singleCutLengthM : sr.singleCutLengthFt).toFixed(3)),
      lengthUnit: isMetric ? 'meters' : 'feet',
      hookAdditionPerBar: 0,
      hookUnit: isMetric ? 'millimeters' : 'inches',
      lapAdditionPerBar: 0,
      lapUnit: isMetric ? 'millimeters' : 'inches',
    }));

    setBbsRows((prev) => [...prev, ...newRows]);
    setBbsEditedByUser(true);
    setCalcMode('bbs');
    setActiveTab('bbs');
    setStatusMessage(`Added ${newRows.length} bar mark row(s) to the Project Bar Schedule.`);
  };

  // BBS row editors
  const addBBSRow = () => {
    const isMetric = activeStd.system === 'metric';
    setBbsRows((prev) => [
      ...prev,
      {
        id: `bbs-row-${Date.now()}`,
        barMark: `M${prev.length + 1}`,
        description: `Bar Mark M${prev.length + 1}`,
        shapeLabel: 'Straight',
        barId: activeStd.defaultBarId,
        memberCount: 1,
        barsPerMember: 10,
        singleSegmentLength: isMetric ? 4.0 : 12,
        lengthUnit: isMetric ? 'meters' : 'feet',
        hookAdditionPerBar: 0,
        hookUnit: isMetric ? 'millimeters' : 'inches',
        lapAdditionPerBar: 0,
        lapUnit: isMetric ? 'millimeters' : 'inches',
      },
    ]);
    setBbsEditedByUser(true);
  };

  const updateBBSRow = (id: string, patch: Partial<BBSRowItem>) => {
    setBbsRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setBbsEditedByUser(true);
  };

  const removeBBSRow = (id: string) => {
    setBbsRows((prev) => prev.filter((r) => r.id !== id));
    setBbsEditedByUser(true);
  };

  // Export Actions
  const handleDownloadCSV = () => {
    const csvText = buildRebarBBSCSV(result);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cubicyardkit_rebar_${calcMode}_schedule.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage('Downloaded preliminary rebar BBS CSV.');
  };

  const handleCopySummary = () => {
    const weightLine =
      displayMassSystem === 'metric'
        ? `${formatNumber(result.orderWeightKg, 1)} kg (${result.orderWeightMetricTonnes.toFixed(3)} t) | Net: ${formatNumber(result.netWeightKg, 1)} kg`
        : `${formatNumber(result.orderWeightLbs, 1)} lb (${result.orderWeightShortTons.toFixed(3)} US short tons) | Net: ${formatNumber(result.netWeightLbs, 1)} lb`;

    const sizeSummary = result.groupedByBarSize
      .map((g) => `  - ${g.designation}: ${g.totalBarsCount} bars | ${formatNumber(g.orderLengthFt, 1)} ft (${formatNumber(g.orderLengthM, 1)} m) | Rough ${g.roughStockBars} stock bars`)
      .join('\n');

    const text = `CubicYardKit Preliminary Rebar Take-off (${result.standard.shortName}):
- Mode: ${calcMode.toUpperCase()} | Stock Bar: ${stockBarLength} ${stockBarUnit} | Waste: ${wastePercent}%
- Net Straight Length: ${formatNumber(result.netStraightLengthFt, 1)} ft (${formatNumber(result.netStraightLengthM, 1)} m)
- Hooks/Bends Added: ${formatNumber(result.hookBendLengthFt, 1)} ft | Laps Added: ${formatNumber(result.lapSpliceLengthFt, 1)} ft
- Order Length (incl. ${wastePercent}% waste): ${formatNumber(result.orderLengthFt, 1)} ft (${formatNumber(result.orderLengthM, 1)} m)
- Order Steel Weight: ${weightLine}
- Rough Stock Bar Count: ${result.roughTotalStockBars} bars (no cut-nesting optimization)
${sizeSummary ? `By Size:\n${sizeSummary}` : ''}
${result.hasCostData ? `- Estimated Total Cost: $${formatNumber(result.grandTotal, 2)}` : ''}
Disclaimer: Preliminary take-off only — not structural design or certified fabrication BBS.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setStatusMessage('Copied preliminary rebar take-off summary to clipboard.');
    setTimeout(() => setCopied(false), 2400);
  };

  const handleSaveProject = () => {
    const labelMode =
      calcMode === 'quick'
        ? 'Quick Weight'
        : calcMode === 'grid'
        ? `Slab Grid (${gridPanelLength}×${gridPanelWidth})`
        : calcMode === 'member'
        ? `Member: ${memberType}`
        : `BBS (${result.scheduleRows.length} marks)`;

    saveProject({
      id: `rebar-project-${Date.now()}`,
      name: `Rebar — ${labelMode} (${formatNumber(result.orderWeightLbs, 0)} lb)`,
      projectType: 'rebar',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      inputs: {
        mode: calcMode,
        standardId,
        stockBarLength,
        stockBarUnit,
        wastePercent,
      },
      summary: {
        totalTons: result.orderWeightShortTons,
        totalCost: result.hasCostData ? result.grandTotal : undefined,
        itemCount: result.groupedByBarSize.length,
        primaryDescription: `${labelMode} using ${result.standard.shortName}: ${formatNumber(result.orderLengthFt, 1)} ft (${formatNumber(result.orderWeightLbs, 0)} lb / ${result.orderWeightKg.toFixed(0)} kg), rough ${result.roughTotalStockBars} stock bars.`,
      },
      billOfMaterials: result.groupedByBarSize.map((g) => ({
        item: `Rebar ${g.designation} (${g.standardName})`,
        quantity: g.roughStockBars,
        unit: `stock bars (${stockBarLength} ${stockBarUnit}) · ${formatNumber(g.orderWeightLbs, 0)} lb`,
        estimatedCost: g.estimatedSteelCost,
      })),
    });
    setSaveSuccess(true);
    setStatusMessage('Saved rebar take-off project to browser storage.');
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleReset = () => {
    setStandardId('astm-a615');
    setPendingStandard(null);
    setDisplayMassSystem('imperial');
    setStockBarLength(20);
    setStockBarUnit('feet');
    setWastePercent(5);
    setQuickInputType('total_length');
    setQuickBarId('#4');
    setQuickTotalLength(200);
    setQuickLengthUnit('feet');
    setGridPanelLength(20);
    setGridPanelWidth(12);
    setGridLengthUnit('feet');
    setGridWidthUnit('feet');
    setGridXBarId('#4');
    setGridYBarId('#4');
    setGridXMaxSpacing(18);
    setGridYMaxSpacing(18);
    setGridXSpacingUnit('inches');
    setGridYSpacingUnit('inches');
    setGridLayerCount(1);
    setGridEdgeOffset(3);
    setGridEdgeOffsetUnit('inches');
    setGridHookPerBar(0);
    setGridEnableAutoLap(false);
    setTouchedFields({});
    setUniformUnitPrice(null);
    setPricePerBarMap({});
    setDeliveryFee(null);
    setFabricationFee(null);
    setAccessoriesCost(null);
    setTaxPercent(null);
    setStatusMessage('Reset rebar calculator to ASTM default inputs.');
  };

  // Helper specs for UI inline info
  const activeQuickSpec = resolveBarSpec(standardId, quickBarId, {
    diameterValue: customDiaValue,
    diameterUnit: customDiaUnit,
    customMassValue: customUnitMass,
    customMassUnit: customUnitMassUnit,
    designationLabel: customBarLabel,
  });

  // Format length helper according to displayMassSystem
  const fmtLen = (ft: number) =>
    displayMassSystem === 'metric'
      ? `${formatNumber(ft * METERS_PER_FOOT, 2)} m`
      : `${formatNumber(ft, 2)} ft`;

  const fmtWt = (lbs: number, kg: number) =>
    displayMassSystem === 'metric' ? `${formatNumber(kg, 1)} kg` : `${formatNumber(lbs, 1)} lb`;

  return (
    <div className="space-y-6">
      {/* Screen-reader polite status announcer */}
      <div className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {/* Standard Switch Confirmation Guard when custom BBS exists */}
      {pendingStandard && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Confirm Standard Switch ({activeStd.shortName} → {REBAR_STANDARDS[pendingStandard].shortName})</span>
              <span>
                You have custom entries in your Bar Schedule (BBS). Because ASTM US sizes (#3–#18) and Metric sizes (mm) never mix directly, switching standards will reset the BBS table to clean {REBAR_STANDARDS[pendingStandard].shortName} bar marks.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPendingStandard(null)}
              className="text-xs h-8 border-amber-400 bg-white text-amber-900 hover:bg-amber-100"
            >
              Keep Current
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => applyStandardSwitch(pendingStandard)}
              className="text-xs h-8 bg-amber-700 hover:bg-amber-800 text-white"
            >
              Switch & Reset Schedule
            </Button>
          </div>
        </div>
      )}

      {/* Main Calculator Card */}
      <form
        onSubmit={(e) => e.preventDefault()}
        aria-labelledby={`${uid}-calc-heading`}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
      >
        <h2 id={`${uid}-calc-heading`} className="sr-only">
          Rebar Quantity, Spacing, Weight and Cost Calculator
        </h2>

        {/* Top Global Configuration Bar: Standard Selector, Stock Bar, Waste & Display System */}
        <div className="border-b border-slate-200 bg-slate-50/90 px-4 sm:px-6 py-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Standard Selector */}
            <div className="md:col-span-4">
              <Label htmlFor={`${uid}-std`} className="text-xs font-bold text-slate-800 block mb-1">
                Rebar Standard / Bar Table
              </Label>
              <select
                id={`${uid}-std`}
                name="rebar_standard"
                value={pendingStandard || standardId}
                onChange={(e) => handleStandardChangeRequest(e.target.value as RebarStandardId)}
                aria-describedby={`${uid}-std-hint`}
                className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-xs font-semibold text-slate-900 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <option value="astm-a615">ASTM A615 / US (#3–#18)</option>
                <option value="is-1786">IS 1786 / Metric TMT (6–40 mm)</option>
                <option value="en-10080">EN 10080 / BS 4449 Euro (B6–B40)</option>
                <option value="custom">Custom Diameter & Unit Weight</option>
              </select>
            </div>

            {/* Stock Bar Length */}
            <div className="md:col-span-3">
              <Label htmlFor={`${uid}-stock-len`} className="text-xs font-bold text-slate-800 block mb-1">
                Stock Bar Length (Procurement)
              </Label>
              <div className="flex gap-1.5">
                <NumericInput
                  id={`${uid}-stock-len`}
                  name="stock_bar_length"
                  min="1"
                  minVal={0}
                  step="any"
                  value={stockBarLength}
                  onBlur={() => markTouched('stockLen')}
                  onNumberChange={setStockBarLength}
                  aria-invalid={touchedFields.stockLen && stockBarLength <= 0}
                  className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
                <select
                  aria-label="Stock bar length unit"
                  value={stockBarUnit}
                  onChange={(e) => setStockBarUnit(e.target.value as LengthUnit)}
                  className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <option value="feet">ft</option>
                  <option value="meters">m</option>
                </select>
              </div>
            </div>

            {/* Waste Allowance % */}
            <div className="md:col-span-3">
              <Label htmlFor={`${uid}-waste`} className="text-xs font-bold text-slate-800 block mb-1">
                Offcut / Waste Allowance (%)
              </Label>
              <div className="flex items-center gap-1.5">
                <NumericInput
                  id={`${uid}-waste`}
                  name="waste_percent"
                  min="0"
                  max="50"
                  minVal={0}
                  maxVal={50}
                  step="1"
                  value={wastePercent}
                  onNumberChange={setWastePercent}
                  className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2.5 text-base sm:text-xs font-mono-numbers bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
                {[0, 5, 10].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setWastePercent(pct)}
                    className={`px-2 py-1.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                      wastePercent === pct
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-600 border-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Output Weight Display Units */}
            <div className="md:col-span-2">
              <span className="text-xs font-bold text-slate-800 block mb-1">Display Outputs</span>
              <div className="grid grid-cols-2 rounded-lg border border-slate-300 bg-white p-0.5 min-h-11 sm:min-h-9">
                <button
                  type="button"
                  onClick={() => setDisplayMassSystem('imperial')}
                  className={`rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    displayMassSystem === 'imperial' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  lb / ft
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMassSystem('metric')}
                  className={`rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    displayMassSystem === 'metric' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  kg / m
                </button>
              </div>
            </div>
          </div>

          <div id={`${uid}-std-hint`} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5">
            <span>
              <strong className="text-slate-700">Active Source:</strong> {activeStd.sourceCitation}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded font-semibold">
              <ShieldAlert className="w-3 h-3" /> Quantity Take-Off Only (User-Supplied Specs)
            </span>
          </div>
        </div>

        {/* Custom Bar Specification Drawer (shown whenever standardId === 'custom') */}
        {standardId === 'custom' && (
          <div className="bg-emerald-50/50 border-b border-emerald-200/70 px-4 sm:px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-emerald-950">Custom Rebar Bar Specification</span>
              <span className="text-[11px] text-emerald-800 font-mono-numbers">
                Circular steel check: {activeQuickSpec.theoreticalMassKgPerM.toFixed(3)} kg/m ({activeQuickSpec.theoreticalWeightLbPerFt.toFixed(3)} lb/ft) @ 7,850 kg/m³
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor={`${uid}-custom-label`} className="text-xs">Designation Label</Label>
                <input
                  id={`${uid}-custom-label`}
                  type="text"
                  value={customBarLabel}
                  onChange={(e) => setCustomBarLabel(e.target.value)}
                  className="mt-1 w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs bg-white"
                />
              </div>
              <div>
                <Label htmlFor={`${uid}-custom-dia`} className="text-xs">Nominal Diameter</Label>
                <div className="flex gap-1.5 mt-1">
                  <NumericInput
                    id={`${uid}-custom-dia`}
                    min="1"
                    minVal={1}
                    fallback={1}
                    step="0.1"
                    value={customDiaValue}
                    onNumberChange={setCustomDiaValue}
                    className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                  <select
                    aria-label="Custom diameter unit"
                    value={customDiaUnit}
                    onChange={(e) => setCustomDiaUnit(e.target.value as 'mm' | 'inches')}
                    className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs bg-white font-semibold"
                  >
                    <option value="mm">mm</option>
                    <option value="inches">in</option>
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor={`${uid}-custom-mass`} className="text-xs">Optional Unit Mass Override</Label>
                <div className="flex gap-1.5 mt-1">
                  <NumericInput
                    id={`${uid}-custom-mass`}
                    min="0"
                    minVal={0}
                    step="0.001"
                    value={customUnitMass}
                    onNullableChange={setCustomUnitMass}
                    placeholder={activeQuickSpec.theoreticalMassKgPerM.toFixed(3)}
                    className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                  <select
                    aria-label="Custom unit mass unit"
                    value={customUnitMassUnit}
                    onChange={(e) => setCustomUnitMassUnit(e.target.value as 'kg_per_m' | 'lb_per_ft')}
                    className="w-24 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs bg-white font-semibold"
                  >
                    <option value="kg_per_m">kg/m</option>
                    <option value="lb_per_ft">lb/ft</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mode Navigation Tabs — Strictly Single-Row Horizontally Scrollable on Mobile */}
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <div className="border-b border-slate-200 bg-slate-50/60 px-4 sm:px-6 pt-3">
            <TabsList
              aria-label="Rebar calculation modes"
              className="flex w-full overflow-x-auto sm:grid sm:grid-cols-5 h-auto bg-slate-200/80 p-1 gap-1 no-scrollbar"
            >
              <TabsTrigger
                value="quick"
                className="flex-none sm:flex-1 py-2 px-3 text-xs gap-1.5 border-b-2 border-transparent data-[state=active]:border-b-emerald-600 data-[state=active]:bg-white"
              >
                <Scale className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>1. Quick Weight</span>
              </TabsTrigger>
              <TabsTrigger
                value="grid"
                className="flex-none sm:flex-1 py-2 px-3 text-xs gap-1.5 border-b-2 border-transparent data-[state=active]:border-b-emerald-600 data-[state=active]:bg-white"
              >
                <Grid className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>2. Slab / Mat Grid</span>
              </TabsTrigger>
              <TabsTrigger
                value="member"
                className="flex-none sm:flex-1 py-2 px-3 text-xs gap-1.5 border-b-2 border-transparent data-[state=active]:border-b-emerald-600 data-[state=active]:bg-white"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>3. Member Take-Off</span>
              </TabsTrigger>
              <TabsTrigger
                value="bbs"
                className="flex-none sm:flex-1 py-2 px-3 text-xs gap-1.5 border-b-2 border-transparent data-[state=active]:border-b-emerald-600 data-[state=active]:bg-white"
              >
                <Table2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>4. Bar Schedule ({bbsRows.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="budget"
                className="flex-none sm:flex-1 py-2 px-3 text-xs gap-1.5 border-b-2 border-transparent data-[state=active]:border-b-emerald-600 data-[state=active]:bg-white"
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>5. Cost & Quote</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            {/* Inline Validation Summary Alert if Errors Exist */}
            {!result.isValid && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">Please adjust conflicting geometric inputs:</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {result.validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* ── TAB 1: QUICK REBAR WEIGHT ─────────────────────────────────── */}
            <TabsContent value="quick" className="mt-0 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 space-y-5">
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-bold text-slate-800 mb-1.5">Measurement Entry Method</legend>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'total_length', label: 'By Total Run Length', sub: 'e.g. 200 ft or 60 m' },
                          { id: 'count_and_length', label: 'Bars × Cut Length', sub: 'e.g. 20 pcs @ 15 ft' },
                          { id: 'stock_bars', label: 'Full Stock Bars', sub: 'e.g. 15 × stock sticks' },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.id}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                            quickInputType === opt.id
                              ? 'bg-emerald-50/90 border-emerald-500 text-emerald-950'
                              : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70 text-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="quick_input_type"
                            value={opt.id}
                            checked={quickInputType === opt.id}
                            onChange={() => setQuickInputType(opt.id)}
                            className="mt-0.5 accent-emerald-700"
                          />
                          <div>
                            <div className="text-xs font-bold leading-tight">{opt.label}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Bar Designation */}
                    {standardId !== 'custom' && (
                      <div>
                        <Label htmlFor={`${uid}-q-bar`} className="block mb-1.5">
                          Bar Designation ({activeStd.shortName})
                        </Label>
                        <select
                          id={`${uid}-q-bar`}
                          value={quickBarId}
                          onChange={(e) => setQuickBarId(e.target.value)}
                          className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-xs font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                        >
                          {activeStd.bars.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Input Fields by Quick Type */}
                    {quickInputType === 'total_length' && (
                      <div>
                        <Label htmlFor={`${uid}-q-totlen`} className="block mb-1.5">
                          Total Linear Length
                        </Label>
                        <div className="flex gap-1.5">
                          <NumericInput
                            id={`${uid}-q-totlen`}
                            min="0"
                            minVal={0}
                            step="any"
                            value={quickTotalLength}
                            onNumberChange={setQuickTotalLength}
                            className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                          />
                          <select
                            aria-label="Total length unit"
                            value={quickLengthUnit}
                            onChange={(e) => setQuickLengthUnit(e.target.value as LengthUnit)}
                            className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold text-slate-700"
                          >
                            {LENGTH_UNIT_OPTIONS.map((u) => (
                              <option key={u.value} value={u.value}>{u.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {quickInputType === 'count_and_length' && (
                      <>
                        <div>
                          <Label htmlFor={`${uid}-q-cnt`} className="block mb-1.5">Number of Pieces</Label>
                          <NumericInput
                            id={`${uid}-q-cnt`}
                            min="0"
                            minVal={0}
                            integer
                            step="1"
                            value={quickBarCount}
                            onNumberChange={setQuickBarCount}
                            className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`${uid}-q-eachlen`} className="block mb-1.5">Length per Bar</Label>
                          <div className="flex gap-1.5">
                            <NumericInput
                              id={`${uid}-q-eachlen`}
                              min="0"
                              minVal={0}
                              step="any"
                              value={quickSingleBarLength}
                              onNumberChange={setQuickSingleBarLength}
                              className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                            />
                            <select
                              aria-label="Single bar length unit"
                              value={quickLengthUnit}
                              onChange={(e) => setQuickLengthUnit(e.target.value as LengthUnit)}
                              className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold text-slate-700"
                            >
                              {LENGTH_UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>{u.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </>
                    )}

                    {quickInputType === 'stock_bars' && (
                      <div>
                        <Label htmlFor={`${uid}-q-stockcnt`} className="block mb-1.5">
                          Stock Bar Quantity (@ {stockBarLength} {stockBarUnit} each)
                        </Label>
                        <NumericInput
                          id={`${uid}-q-stockcnt`}
                          min="0"
                          minVal={0}
                          integer
                          step="1"
                          value={quickStockBarCount}
                          onNumberChange={setQuickStockBarCount}
                          className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Bar Spec Card */}
                <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Selected Bar Properties
                    </span>
                    <span className="text-xs font-mono-numbers font-bold text-slate-900">
                      {activeQuickSpec.designation}
                    </span>
                  </div>
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Nominal Diameter:</dt>
                      <dd className="font-mono-numbers font-semibold text-slate-900">
                        {activeQuickSpec.nominalDiameterIn.toFixed(3)}" ({activeQuickSpec.nominalDiameterMm} mm)
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Cross-Sectional Area:</dt>
                      <dd className="font-mono-numbers font-semibold text-slate-900">
                        {activeQuickSpec.nominalAreaIn2.toFixed(2)} in² ({activeQuickSpec.nominalAreaMm2} mm²)
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Standard Unit Weight:</dt>
                      <dd className="font-mono-numbers font-bold text-emerald-700">
                        {activeQuickSpec.weightLbPerFt.toFixed(3)} lb/ft · {activeQuickSpec.massKgPerM.toFixed(3)} kg/m
                      </dd>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200/70">
                      <dt className="text-slate-500">7,850 kg/m³ Area Cross-Check:</dt>
                      <dd className="font-mono-numbers text-slate-600">
                        {activeQuickSpec.theoreticalMassKgPerM.toFixed(3)} kg/m
                      </dd>
                    </div>
                  </dl>
                  <p className="text-[10px] text-slate-500 leading-snug pt-1">
                    Ref: {activeQuickSpec.sourceStandard} ({activeQuickSpec.sourceRevision}). Nominal table mass takes precedence over theoretical cross-checks.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* ── TAB 2: SLAB / WALL / MAT GRID ────────────────────────────── */}
            <TabsContent value="grid" className="mt-0 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 space-y-5">
                  {/* Panel Dimensions & Mat Layers */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor={`${uid}-g-len`} className="block mb-1.5">
                        Panel Length (X Span)
                      </Label>
                      <div className="flex gap-1.5">
                        <NumericInput
                          id={`${uid}-g-len`}
                          min="0.1"
                          minVal={0}
                          step="any"
                          value={gridPanelLength}
                          onBlur={() => markTouched('gridLen')}
                          onNumberChange={setGridPanelLength}
                          aria-invalid={touchedFields.gridLen && gridPanelLength <= 0}
                          className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                        <select
                          aria-label="Panel length unit"
                          value={gridLengthUnit}
                          onChange={(e) => setGridLengthUnit(e.target.value as LengthUnit)}
                          className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                        >
                          {LENGTH_UNIT_OPTIONS.map((u) => (
                            <option key={u.value} value={u.value}>{u.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor={`${uid}-g-wid`} className="block mb-1.5">
                        Panel Width (Y Span)
                      </Label>
                      <div className="flex gap-1.5">
                        <NumericInput
                          id={`${uid}-g-wid`}
                          min="0.1"
                          minVal={0}
                          step="any"
                          value={gridPanelWidth}
                          onBlur={() => markTouched('gridWid')}
                          onNumberChange={setGridPanelWidth}
                          aria-invalid={touchedFields.gridWid && gridPanelWidth <= 0}
                          className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                        <select
                          aria-label="Panel width unit"
                          value={gridWidthUnit}
                          onChange={(e) => setGridWidthUnit(e.target.value as LengthUnit)}
                          className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                        >
                          {LENGTH_UNIT_OPTIONS.map((u) => (
                            <option key={u.value} value={u.value}>{u.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-slate-700 block mb-1.5">Reinforcement Layers</span>
                      <div className="grid grid-cols-2 rounded-lg border border-slate-300 p-0.5 bg-slate-50 min-h-11 sm:min-h-9">
                        <button
                          type="button"
                          onClick={() => setGridLayerCount(1)}
                          className={`rounded-md text-xs font-bold transition-colors cursor-pointer ${
                            gridLayerCount === 1 ? 'bg-emerald-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Single Mat
                        </button>
                        <button
                          type="button"
                          onClick={() => setGridLayerCount(2)}
                          className={`rounded-md text-xs font-bold transition-colors cursor-pointer ${
                            gridLayerCount === 2 ? 'bg-emerald-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Double Mat
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Cover vs Centerline Offset */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <div>
                      <Label htmlFor={`${uid}-g-conv`} className="block mb-1.5">
                        Edge Clearance Convention
                      </Label>
                      <select
                        id={`${uid}-g-conv`}
                        value={gridOffsetConvention}
                        onChange={(e) => setGridOffsetConvention(e.target.value as OffsetConvention)}
                        className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-xs font-semibold"
                      >
                        <option value="clear_cover">Clear Cover (edge to bar face)</option>
                        <option value="centerline">Centerline Offset (edge to bar center)</option>
                      </select>
                    </div>

                    <div>
                      <Label htmlFor={`${uid}-g-off`} className="block mb-1.5">
                        {gridOffsetConvention === 'clear_cover' ? 'Clear End/Side Cover' : 'Centerline Edge Offset'}
                      </Label>
                      <div className="flex gap-1.5">
                        <NumericInput
                          id={`${uid}-g-off`}
                          min="0"
                          minVal={0}
                          step="0.25"
                          value={gridEdgeOffset}
                          onNumberChange={setGridEdgeOffset}
                          className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                        <select
                          aria-label="Edge offset unit"
                          value={gridEdgeOffsetUnit}
                          onChange={(e) => setGridEdgeOffsetUnit(e.target.value as 'inches' | 'millimeters' | 'feet')}
                          className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                        >
                          <option value="inches">in</option>
                          <option value="millimeters">mm</option>
                          <option value="feet">ft</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor={`${uid}-g-hook`} className="block mb-1.5">
                        Schedule Hook Add / Bar (Optional)
                      </Label>
                      <div className="flex gap-1.5">
                        <NumericInput
                          id={`${uid}-g-hook`}
                          min="0"
                          minVal={0}
                          step="1"
                          value={gridHookPerBar}
                          onNumberChange={setGridHookPerBar}
                          className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                        <select
                          aria-label="Hook addition unit"
                          value={gridHookUnit}
                          onChange={(e) => setGridHookUnit(e.target.value as 'inches' | 'millimeters')}
                          className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                        >
                          <option value="inches">in</option>
                          <option value="millimeters">mm</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Independent X & Y Directions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* X Direction */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-900">X-Direction Bars (Along Length)</span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          Spaced across Width
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <Label htmlFor={`${uid}-g-xbar`} className="text-[11px] block mb-1">X Bar Size</Label>
                          <select
                            id={`${uid}-g-xbar`}
                            disabled={standardId === 'custom'}
                            value={gridXBarId}
                            onChange={(e) => setGridXBarId(e.target.value)}
                            className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold disabled:opacity-60"
                          >
                            {activeStd.bars.map((b) => (
                              <option key={b.id} value={b.id}>{b.designation}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor={`${uid}-g-xsp`} className="text-[11px] block mb-1">Max O.C. Spacing</Label>
                          <div className="flex gap-1">
                            <NumericInput
                              id={`${uid}-g-xsp`}
                              min="1"
                              minVal={0}
                              step="any"
                              value={gridXMaxSpacing}
                              onNumberChange={setGridXMaxSpacing}
                              className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs font-mono-numbers bg-white"
                            />
                            <select
                              aria-label="X bar spacing unit"
                              value={gridXSpacingUnit}
                              onChange={(e) => setGridXSpacingUnit(e.target.value as SpacingUnit)}
                              className="w-14 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1 text-base sm:text-xs font-semibold"
                            >
                              {SPACING_UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>{u.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                      {result.gridBreakdown && (
                        <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-100 flex justify-between font-mono-numbers">
                          <span>Actual Equalized O.C.:</span>
                          <span className="font-bold text-slate-900">
                            {result.gridBreakdown.xDirection.actualSpacingInches.toFixed(2)}" ({result.gridBreakdown.xDirection.actualSpacingMm.toFixed(0)} mm)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Y Direction */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-900">Y-Direction Bars (Along Width)</span>
                        <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                          Spaced across Length
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <Label htmlFor={`${uid}-g-ybar`} className="text-[11px] block mb-1">Y Bar Size</Label>
                          <select
                            id={`${uid}-g-ybar`}
                            disabled={standardId === 'custom'}
                            value={gridYBarId}
                            onChange={(e) => setGridYBarId(e.target.value)}
                            className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold disabled:opacity-60"
                          >
                            {activeStd.bars.map((b) => (
                              <option key={b.id} value={b.id}>{b.designation}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor={`${uid}-g-ysp`} className="text-[11px] block mb-1">Max O.C. Spacing</Label>
                          <div className="flex gap-1">
                            <NumericInput
                              id={`${uid}-g-ysp`}
                              min="1"
                              minVal={0}
                              step="any"
                              value={gridYMaxSpacing}
                              onNumberChange={setGridYMaxSpacing}
                              className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs font-mono-numbers bg-white"
                            />
                            <select
                              aria-label="Y bar spacing unit"
                              value={gridYSpacingUnit}
                              onChange={(e) => setGridYSpacingUnit(e.target.value as SpacingUnit)}
                              className="w-14 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1 text-base sm:text-xs font-semibold"
                            >
                              {SPACING_UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>{u.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                      {result.gridBreakdown && (
                        <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-100 flex justify-between font-mono-numbers">
                          <span>Actual Equalized O.C.:</span>
                          <span className="font-bold text-slate-900">
                            {result.gridBreakdown.yDirection.actualSpacingInches.toFixed(2)}" ({result.gridBreakdown.yDirection.actualSpacingMm.toFixed(0)} mm)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Explicit User-Specified Lap Splice Rule */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gridEnableAutoLap}
                          onChange={(e) => setGridEnableAutoLap(e.target.checked)}
                          className="rounded accent-emerald-700 w-4 h-4"
                        />
                        <span>Include Lap Splices when Bar Cut Length Exceeds Stock Length ({stockBarLength} {stockBarUnit})</span>
                      </label>
                    </div>
                    {gridEnableAutoLap && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <Label htmlFor={`${uid}-g-laplen`} className="text-[11px] block mb-1">
                            User-Specified Lap Splice Length (from drawings)
                          </Label>
                          <div className="flex gap-1.5">
                            <NumericInput
                              id={`${uid}-g-laplen`}
                              min="1"
                              minVal={0}
                              step="any"
                              value={gridUserLapLength}
                              onNumberChange={setGridUserLapLength}
                              className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                            />
                            <select
                              aria-label="Lap splice length unit"
                              value={gridUserLapUnit}
                              onChange={(e) => setGridUserLapUnit(e.target.value as 'inches' | 'millimeters' | 'feet')}
                              className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                            >
                              <option value="inches">in</option>
                              <option value="millimeters">mm</option>
                              <option value="feet">ft</option>
                            </select>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed self-center">
                          Required lap/development length varies by concrete compressive strength (f&#39;c), bar coating, tension vs compression, and ACI 318 / IS 456 clauses. Enter the lap length specified on your project drawings.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live SVG Schematic Preview & Equalized Spacing Rule */}
                <div className="lg:col-span-4 space-y-3">
                  <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        Grid Orientation Schematic
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono-numbers">
                        {gridLayerCount === 2 ? 'Top + Bottom (2 Mats)' : 'Single Layer (1 Mat)'}
                      </span>
                    </div>

                    <svg
                      role="img"
                      viewBox="0 0 240 150"
                      className="w-full h-36 bg-slate-950 rounded-lg border border-slate-800"
                    >
                      <title>Rebar slab grid schematic showing X longitudinal bars, Y transverse bars, and perimeter edge cover</title>
                      {/* Concrete outline */}
                      <rect x="14" y="14" width="212" height="122" fill="none" stroke="#475569" strokeWidth="1.5" strokeDasharray="4 2" />
                      {/* Perimeter edge clearance zone */}
                      <rect x="24" y="24" width="192" height="102" fill="none" stroke="#334155" strokeWidth="1" />
                      {/* X longitudinal bars (horizontal, green) */}
                      {[32, 54, 76, 98, 120].map((yPos, i) => (
                        <line key={`x-${i}`} x1="24" y1={yPos} x2="216" y2={yPos} stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                      ))}
                      {/* Y transverse bars (vertical, sky blue) */}
                      {[32, 62, 92, 122, 152, 182, 208].map((xPos, i) => (
                        <line key={`y-${i}`} x1={xPos} y1="24" x2={xPos} y2="126" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
                      ))}
                      <text x="120" y="10" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                        X Length ({gridPanelLength} {gridLengthUnit})
                      </text>
                    </svg>

                    {result.gridBreakdown && (
                      <div className="space-y-2 text-[11px] pt-1">
                        <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/70 flex justify-between items-center">
                          <div>
                            <div className="font-bold text-emerald-400">X Bars ({result.gridBreakdown.xDirection.barDesignation})</div>
                            <div className="text-slate-400">Cut: {fmtLen(result.gridBreakdown.xDirection.straightCutLengthFt)} each</div>
                          </div>
                          <div className="text-right font-mono-numbers">
                            <div className="font-black text-white text-sm">{result.gridBreakdown.xDirection.barCount} pcs</div>
                            <div className="text-slate-400">{result.gridBreakdown.xDirection.splicesPerBar > 0 ? `${result.gridBreakdown.xDirection.splicesPerBar} splice/run` : 'No splices'}</div>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/70 flex justify-between items-center">
                          <div>
                            <div className="font-bold text-sky-400">Y Bars ({result.gridBreakdown.yDirection.barDesignation})</div>
                            <div className="text-slate-400">Cut: {fmtLen(result.gridBreakdown.yDirection.straightCutLengthFt)} each</div>
                          </div>
                          <div className="text-right font-mono-numbers">
                            <div className="font-black text-white text-sm">{result.gridBreakdown.yDirection.barCount} pcs</div>
                            <div className="text-slate-400">{result.gridBreakdown.yDirection.splicesPerBar > 0 ? `${result.gridBreakdown.yDirection.splicesPerBar} splice/run` : 'No splices'}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      onClick={handlePushToBBS}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1.5"
                    >
                      <span>Push X & Y Bars to BBS Schedule</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                    <strong className="text-slate-800 block mb-0.5">Spacing Rule Applied:</strong>
                    <code>Count = ceil(Usable Span ÷ Max Spacing) + 1</code> guarantees equalized spacing never exceeds your specified maximum O.C.
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ── TAB 3: MEMBER TAKE-OFF TEMPLATES ────────────────────────── */}
            <TabsContent value="member" className="mt-0 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    { id: 'footing', label: 'Strip Footing', sub: 'Continuous + cross bars' },
                    { id: 'pad', label: 'Pad Footing', sub: 'Isolated X & Y mat' },
                    { id: 'beam', label: 'Rect. Beam', sub: 'Main bars + stirrups' },
                    { id: 'column', label: 'Column / Pier', sub: 'Vertical + lateral ties' },
                    { id: 'wall', label: 'Concrete Wall', sub: 'Vert/Horiz 1 or 2 curtains' },
                  ] as const
                ).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleMemberTemplateSelect(tpl.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      memberType === tpl.id
                        ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 text-emerald-950 font-bold'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{tpl.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">{tpl.sub}</div>
                  </button>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Drawing-Driven Quantity Template:</strong> Enter bar counts, spacing, stirrup cut lengths, and hooks from your approved structural schedule. This calculator never auto-designs minimum steel ratios, bar sizes, or seismic detailing.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor={`${uid}-m-len`} className="block mb-1.5">
                    {memberType === 'column' ? 'Column Clear Height' : 'Member Span / Length'}
                  </Label>
                  <div className="flex gap-1.5">
                    <NumericInput
                      id={`${uid}-m-len`}
                      min="0.1"
                      minVal={0}
                      step="any"
                      value={memberSpanLength}
                      onNumberChange={setMemberSpanLength}
                      className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                    />
                    <select
                      aria-label="Member length unit"
                      value={memberSpanUnit}
                      onChange={(e) => setMemberSpanUnit(e.target.value as LengthUnit)}
                      className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                    >
                      {LENGTH_UNIT_OPTIONS.map((u) => (
                        <option key={u.value} value={u.value}>{u.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {(memberType === 'wall' || memberType === 'pad') && (
                  <div>
                    <Label htmlFor={`${uid}-m-cross`} className="block mb-1.5">
                      {memberType === 'wall' ? 'Wall Height' : 'Pad Width'}
                    </Label>
                    <div className="flex gap-1.5">
                      <NumericInput
                        id={`${uid}-m-cross`}
                        min="0.1"
                        minVal={0}
                        step="any"
                        value={memberWidthOrDepth}
                        onNumberChange={setMemberWidthOrDepth}
                        className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                      />
                      <select
                        aria-label="Member secondary dimension unit"
                        value={memberCrossWidthUnit}
                        onChange={(e) => setMemberCrossWidthUnit(e.target.value as LengthUnit)}
                        className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                      >
                        {LENGTH_UNIT_OPTIONS.map((u) => (
                          <option key={u.value} value={u.value}>{u.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor={`${uid}-m-cov`} className="block mb-1.5">End / Edge Clear Cover</Label>
                  <div className="flex gap-1.5">
                    <NumericInput
                      id={`${uid}-m-cov`}
                      min="0"
                      minVal={0}
                      step="0.25"
                      value={memberCover}
                      onNumberChange={setMemberCover}
                      className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                    />
                    <select
                      aria-label="Member cover unit"
                      value={memberCoverUnit}
                      onChange={(e) => setMemberCoverUnit(e.target.value as 'inches' | 'millimeters')}
                      className="w-16 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                    >
                      <option value="inches">in</option>
                      <option value="millimeters">mm</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor={`${uid}-m-rep`} className="block mb-1.5">Identical Members (Qty)</Label>
                  <NumericInput
                    id={`${uid}-m-rep`}
                    min="1"
                    minVal={1}
                    fallback={1}
                    integer
                    step="1"
                    value={memberRepeatCount}
                    onNumberChange={setMemberRepeatCount}
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                </div>
              </div>

              {/* Member Reinforcement Controls */}
              {memberType === 'wall' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div>
                    <Label htmlFor={`${uid}-mw-curt`} className="block mb-1.5">Curtain Layers</Label>
                    <select
                      id={`${uid}-mw-curt`}
                      value={memberWallCurtains}
                      onChange={(e) => setMemberWallCurtains(parseInt(e.target.value, 10) === 2 ? 2 : 1)}
                      className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-xs font-semibold"
                    >
                      <option value={1}>Single Curtain (1 Layer)</option>
                      <option value={2}>Double Curtain (2 Faces)</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor={`${uid}-mw-vbar`} className="block mb-1.5">Vertical Bar Size & Spacing</Label>
                    <div className="flex gap-1.5">
                      <select
                        id={`${uid}-mw-vbar`}
                        disabled={standardId === 'custom'}
                        value={memberMainBarId}
                        onChange={(e) => setMemberMainBarId(e.target.value)}
                        className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                      >
                        {activeStd.bars.map((b) => (
                          <option key={b.id} value={b.id}>{b.designation}</option>
                        ))}
                      </select>
                      <NumericInput
                        aria-label="Wall vertical bar max spacing"
                        min="1"
                        minVal={0}
                        step="any"
                        value={memberWallVertSpacing}
                        onNumberChange={setMemberWallVertSpacing}
                        className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2.5 text-base sm:text-xs font-mono-numbers bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor={`${uid}-mw-hbar`} className="block mb-1.5">Horizontal Bar Size & Spacing</Label>
                    <div className="flex gap-1.5">
                      <select
                        id={`${uid}-mw-hbar`}
                        disabled={standardId === 'custom'}
                        value={memberTransverseBarId}
                        onChange={(e) => setMemberTransverseBarId(e.target.value)}
                        className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1.5 text-base sm:text-xs font-semibold"
                      >
                        {activeStd.bars.map((b) => (
                          <option key={b.id} value={b.id}>{b.designation}</option>
                        ))}
                      </select>
                      <NumericInput
                        aria-label="Wall horizontal bar max spacing"
                        min="1"
                        minVal={0}
                        step="any"
                        value={memberWallHorizSpacing}
                        onNumberChange={setMemberWallHorizSpacing}
                        className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2.5 text-base sm:text-xs font-mono-numbers bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor={`${uid}-mw-spu`} className="block mb-1.5">Spacing Unit & Dowel Add</Label>
                    <div className="flex gap-1.5">
                      <select
                        id={`${uid}-mw-spu`}
                        value={memberWallSpacingUnit}
                        onChange={(e) => setMemberWallSpacingUnit(e.target.value as SpacingUnit)}
                        className="w-20 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold"
                      >
                        {SPACING_UNIT_OPTIONS.map((u) => (
                          <option key={u.value} value={u.value}>{u.label}</option>
                        ))}
                      </select>
                      <NumericInput
                        aria-label="Vertical dowel/starter lap extension"
                        min="0"
                        minVal={0}
                        step="any"
                        value={memberMainEndAllowance}
                        onNumberChange={setMemberMainEndAllowance}
                        placeholder="+dowel"
                        className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs font-mono-numbers bg-white"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Main Longitudinal Bars */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-2">
                      Primary / Longitudinal Reinforcement
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <Label htmlFor={`${uid}-mm-bar`} className="text-[11px] block mb-1">Bar Size</Label>
                        <select
                          id={`${uid}-mm-bar`}
                          disabled={standardId === 'custom'}
                          value={memberMainBarId}
                          onChange={(e) => setMemberMainBarId(e.target.value)}
                          className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold"
                        >
                          {activeStd.bars.map((b) => (
                            <option key={b.id} value={b.id}>{b.designation}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label htmlFor={`${uid}-mm-cnt`} className="text-[11px] block mb-1">
                          {memberType === 'beam' ? 'Total Top + Bot Bars' : 'Bars per Member'}
                        </Label>
                        <NumericInput
                          id={`${uid}-mm-cnt`}
                          min="1"
                          minVal={1}
                          fallback={1}
                          integer
                          step="1"
                          value={memberMainBarCount}
                          onNumberChange={setMemberMainBarCount}
                          className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2.5 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`${uid}-mm-allow`} className="text-[11px] block mb-1">
                          End Hook / Starter Add
                        </Label>
                        <div className="flex gap-1">
                          <NumericInput
                            id={`${uid}-mm-allow`}
                            min="0"
                            minVal={0}
                            step="any"
                            value={memberMainEndAllowance}
                            onNumberChange={setMemberMainEndAllowance}
                            className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs font-mono-numbers bg-white"
                          />
                          <select
                            aria-label="End allowance unit"
                            value={memberMainAllowanceUnit}
                            onChange={(e) => setMemberMainAllowanceUnit(e.target.value as LengthUnit)}
                            className="w-14 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1 text-base sm:text-xs font-semibold"
                          >
                            {LENGTH_UNIT_OPTIONS.map((u) => (
                              <option key={u.value} value={u.value}>{u.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Secondary / Stirrup / Cross-Bar */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={memberType === 'pad' ? true : memberIncludeTransverse}
                          disabled={memberType === 'pad'}
                          onChange={(e) => setMemberIncludeTransverse(e.target.checked)}
                          className="rounded accent-emerald-700 w-4 h-4"
                        />
                        <span>
                          {memberType === 'beam'
                            ? 'Beam Stirrups / Links'
                            : memberType === 'column'
                            ? 'Column Lateral Ties'
                            : memberType === 'pad'
                            ? 'Transverse Pad Y-Bars'
                            : 'Transverse Cross-Bars'}
                        </span>
                      </label>
                    </div>
                    {(memberIncludeTransverse || memberType === 'pad') && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <Label htmlFor={`${uid}-mt-bar`} className="text-[11px] block mb-1">Bar Size</Label>
                          <select
                            id={`${uid}-mt-bar`}
                            disabled={standardId === 'custom'}
                            value={memberTransverseBarId}
                            onChange={(e) => setMemberTransverseBarId(e.target.value)}
                            className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-base sm:text-xs font-semibold"
                          >
                            {activeStd.bars.map((b) => (
                              <option key={b.id} value={b.id}>{b.designation}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor={`${uid}-mt-sp`} className="text-[11px] block mb-1">Spacing O.C.</Label>
                          <div className="flex gap-1">
                            <NumericInput
                              id={`${uid}-mt-sp`}
                              min="1"
                              minVal={0}
                              step="any"
                              value={memberTransverseSpacing}
                              onNumberChange={setMemberTransverseSpacing}
                              className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs font-mono-numbers bg-white"
                            />
                            <select
                              aria-label="Transverse spacing unit"
                              value={memberTransverseSpacingUnit}
                              onChange={(e) => setMemberTransverseSpacingUnit(e.target.value as SpacingUnit)}
                              className="w-14 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1 text-base sm:text-xs font-semibold"
                            >
                              {SPACING_UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>{u.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        {memberType !== 'pad' && (
                          <div>
                            <Label htmlFor={`${uid}-mt-cut`} className="text-[11px] block mb-1">Cut Length / Piece</Label>
                            <div className="flex gap-1">
                              <NumericInput
                                id={`${uid}-mt-cut`}
                                min="0.1"
                                minVal={0}
                                step="any"
                                value={memberTransverseCutLength}
                                onNumberChange={setMemberTransverseCutLength}
                                className="flex-1 min-w-0 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-2 text-base sm:text-xs font-mono-numbers bg-white"
                              />
                              <select
                                aria-label="Transverse cut length unit"
                                value={memberTransverseCutUnit}
                                onChange={(e) => setMemberTransverseCutUnit(e.target.value as LengthUnit)}
                                className="w-14 min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-1 text-base sm:text-xs font-semibold"
                              >
                                {LENGTH_UNIT_OPTIONS.map((u) => (
                                  <option key={u.value} value={u.value}>{u.label}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={handlePushToBBS}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs gap-1.5"
                >
                  <span>Append {memberRepeatCount > 1 ? `${memberRepeatCount}× ` : ''}Member Marks to BBS Schedule</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </TabsContent>

            {/* ── TAB 4: BAR BENDING SCHEDULE (BBS) ────────────────────────── */}
            <TabsContent value="bbs" className="mt-0 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>Preliminary Quantity Bar Schedule ({activeStd.shortName}):</strong> Combine multiple structural elements and custom bar marks here. Hook bends and lap splices are user-entered schedule lengths — verify against shop drawings before fabrication.
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={addBBSRow}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs gap-1.5 shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add Bar Mark</span>
                </Button>
              </div>

              {/* Editable BBS Rows */}
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={`${uid}-bbs-caption`}
                className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs"
              >
                <table className="w-full text-left text-xs border-collapse min-w-[820px]">
                  <caption id={`${uid}-bbs-caption`} className="sr-only">
                    Editable Preliminary Bar Bending Schedule Input Table
                  </caption>
                  <thead className="bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th scope="col" className="py-2.5 px-3 w-20">Mark</th>
                      <th scope="col" className="py-2.5 px-3">Description / Element</th>
                      <th scope="col" className="py-2.5 px-3 w-24">Bar Size</th>
                      <th scope="col" className="py-2.5 px-3 w-20">Members</th>
                      <th scope="col" className="py-2.5 px-3 w-24">Bars / Mem</th>
                      <th scope="col" className="py-2.5 px-3 w-36">Segment Length</th>
                      <th scope="col" className="py-2.5 px-3 w-24">+Hook</th>
                      <th scope="col" className="py-2.5 px-3 w-24">+Lap</th>
                      <th scope="col" className="py-2.5 px-3 text-right w-28">Order Wt (incl. {wastePercent}%)</th>
                      <th scope="col" className="py-2.5 px-2 text-center w-12">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {bbsRows.map((row, idx) => {
                      const calcRow = result.scheduleRows.find((r) => r.id === row.id);
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <th scope="row" className="p-2 font-mono-numbers font-bold">
                            <input
                              aria-label={`Row ${idx + 1} bar mark`}
                              type="text"
                              value={row.barMark}
                              onChange={(e) => updateBBSRow(row.id, { barMark: e.target.value })}
                              className="w-16 h-9 rounded-md border border-slate-300 px-2 text-xs font-bold uppercase bg-white"
                            />
                          </th>
                          <td className="p-2">
                            <input
                              aria-label={`Row ${idx + 1} description`}
                              type="text"
                              value={row.description}
                              onChange={(e) => updateBBSRow(row.id, { description: e.target.value })}
                              className="w-full h-9 rounded-md border border-slate-300 px-2.5 text-xs bg-white"
                            />
                          </td>
                          <td className="p-2">
                            <select
                              aria-label={`Row ${idx + 1} bar size`}
                              disabled={standardId === 'custom'}
                              value={row.barId}
                              onChange={(e) => updateBBSRow(row.id, { barId: e.target.value })}
                              className="w-full h-9 rounded-md border border-slate-300 px-1.5 text-xs font-semibold bg-white"
                            >
                              {activeStd.bars.map((b) => (
                                <option key={b.id} value={b.id}>{b.designation}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2">
                            <NumericInput
                              aria-label={`Row ${idx + 1} member count`}
                              min="1"
                              minVal={1}
                              fallback={1}
                              integer
                              step="1"
                              value={row.memberCount}
                              onNumberChange={(val) => updateBBSRow(row.id, { memberCount: val })}
                              className="w-full h-9 rounded-md border border-slate-300 px-2 text-xs font-mono-numbers bg-white"
                            />
                          </td>
                          <td className="p-2">
                            <NumericInput
                              aria-label={`Row ${idx + 1} bars per member`}
                              min="1"
                              minVal={1}
                              fallback={1}
                              integer
                              step="1"
                              value={row.barsPerMember}
                              onNumberChange={(val) => updateBBSRow(row.id, { barsPerMember: val })}
                              className="w-full h-9 rounded-md border border-slate-300 px-2 text-xs font-mono-numbers bg-white"
                            />
                          </td>
                          <td className="p-2">
                            <div className="flex gap-1">
                              <NumericInput
                                aria-label={`Row ${idx + 1} straight segment length`}
                                min="0"
                                minVal={0}
                                step="any"
                                value={row.singleSegmentLength}
                                onNumberChange={(val) => updateBBSRow(row.id, { singleSegmentLength: val })}
                                className="flex-1 min-w-0 h-9 rounded-md border border-slate-300 px-2 text-xs font-mono-numbers bg-white"
                              />
                              <select
                                aria-label={`Row ${idx + 1} length unit`}
                                value={row.lengthUnit}
                                onChange={(e) => updateBBSRow(row.id, { lengthUnit: e.target.value as LengthUnit })}
                                className="w-14 h-9 rounded-md border border-slate-300 px-1 text-xs font-semibold bg-white"
                              >
                                <option value="feet">ft</option>
                                <option value="meters">m</option>
                                <option value="inches">in</option>
                              </select>
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex gap-1 items-center">
                              <NumericInput
                                aria-label={`Row ${idx + 1} hook addition per bar in ${row.hookUnit}`}
                                min="0"
                                minVal={0}
                                step="any"
                                value={row.hookAdditionPerBar}
                                onNumberChange={(val) => updateBBSRow(row.id, { hookAdditionPerBar: val })}
                                className="w-16 h-9 rounded-md border border-slate-300 px-2 text-xs font-mono-numbers bg-white"
                              />
                              <span className="text-[10px] text-slate-500 font-mono">
                                {row.hookUnit === 'millimeters' ? 'mm' : 'in'}
                              </span>
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex gap-1 items-center">
                              <NumericInput
                                aria-label={`Row ${idx + 1} lap splice addition per bar in ${row.lapUnit}`}
                                min="0"
                                minVal={0}
                                step="any"
                                value={row.lapAdditionPerBar}
                                onNumberChange={(val) => updateBBSRow(row.id, { lapAdditionPerBar: val })}
                                className="w-16 h-9 rounded-md border border-slate-300 px-2 text-xs font-mono-numbers bg-white"
                              />
                              <span className="text-[10px] text-slate-500 font-mono">
                                {row.lapUnit === 'millimeters' ? 'mm' : 'in'}
                              </span>
                            </div>
                          </td>
                          <td className="p-2 text-right font-mono-numbers font-bold text-slate-900">
                            {calcRow ? fmtWt(calcRow.orderWeightLbs, calcRow.orderWeightKg) : '0'}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              aria-label={`Remove row ${row.barMark}`}
                              onClick={() => removeBBSRow(row.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {bbsRows.length === 0 && (
                      <tr>
                        <td colSpan={10} className="p-6 text-center text-slate-500">
                          No bar marks in schedule. Click <strong>Add Bar Mark</strong> or push bars from the Grid or Member tabs.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            {/* ── TAB 5: OPTIONAL COST & PROCUREMENT QUOTE ─────────────────── */}
            <TabsContent value="budget" className="mt-0 space-y-6">
              <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <DollarSign className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>User-Controlled Cost Estimation:</strong> Pricing is 100% optional. Enter your local steel distributor quote per pound, short ton, kg, metric tonne, or stock bar stick below. We never fabricate market prices.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(calcMode)}
                  className="text-[11px] font-bold bg-white border border-emerald-300 text-emerald-800 px-2.5 py-1 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer shrink-0"
                >
                  Pricing Mode: {calcMode === 'quick' ? 'Quick Weight' : calcMode === 'grid' ? 'Slab Grid' : calcMode === 'member' ? `Member (${memberType})` : 'Bar Schedule'} ({fmtWt(result.orderWeightLbs, result.orderWeightKg)})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor={`${uid}-c-unit`} className="block mb-1.5">Supplier Pricing Basis</Label>
                  <select
                    id={`${uid}-c-unit`}
                    value={priceUnit}
                    onChange={(e) => setPriceUnit(e.target.value as RebarPriceUnit)}
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-xs font-semibold"
                  >
                    <option value="per_short_ton">Per US Short Ton ($ / 2,000 lb)</option>
                    <option value="per_lb">Per Pound ($ / lb)</option>
                    <option value="per_stock_bar">Per Stock Bar ($ / {stockBarLength} {stockBarUnit} stick)</option>
                    <option value="per_metric_tonne">Per Metric Tonne ($ / 1,000 kg)</option>
                    <option value="per_kg">Per Kilogram ($ / kg)</option>
                    <option value="per_ft">Per Linear Foot ($ / ft)</option>
                    <option value="per_m">Per Linear Meter ($ / m)</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor={`${uid}-c-rate`} className="block mb-1.5">Uniform Steel Unit Price ($)</Label>
                  <NumericInput
                    id={`${uid}-c-rate`}
                    min="0"
                    minVal={0}
                    step="0.01"
                    value={uniformUnitPrice}
                    onNullableChange={setUniformUnitPrice}
                    placeholder="Optional supplier quote"
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                </div>

                <div>
                  <Label htmlFor={`${uid}-c-deliv`} className="block mb-1.5">Truck Delivery / Freight ($)</Label>
                  <NumericInput
                    id={`${uid}-c-deliv`}
                    min="0"
                    minVal={0}
                    step="1"
                    value={deliveryFee}
                    onNullableChange={setDeliveryFee}
                    placeholder="Optional flat fee"
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                </div>

                <div>
                  <Label htmlFor={`${uid}-c-fab`} className="block mb-1.5">Cutting & Bending Fabrication ($)</Label>
                  <NumericInput
                    id={`${uid}-c-fab`}
                    min="0"
                    minVal={0}
                    step="1"
                    value={fabricationFee}
                    onNullableChange={setFabricationFee}
                    placeholder="Optional shop bend charge"
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                </div>

                <div>
                  <Label htmlFor={`${uid}-c-acc`} className="block mb-1.5">Bar Chairs, Tie Wire & Accessories ($)</Label>
                  <NumericInput
                    id={`${uid}-c-acc`}
                    min="0"
                    minVal={0}
                    step="1"
                    value={accessoriesCost}
                    onNullableChange={setAccessoriesCost}
                    placeholder="Optional accessories"
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                </div>

                <div>
                  <Label htmlFor={`${uid}-c-tax`} className="block mb-1.5">Sales Tax (%)</Label>
                  <NumericInput
                    id={`${uid}-c-tax`}
                    min="0"
                    max="25"
                    minVal={0}
                    maxVal={25}
                    step="0.25"
                    value={taxPercent}
                    onNullableChange={setTaxPercent}
                    placeholder="e.g. 6.5"
                    className="w-full min-h-11 sm:min-h-9 rounded-lg border border-slate-300 px-3 text-base sm:text-xs font-mono-numbers bg-white"
                  />
                </div>
              </div>

              {/* Per-Size Rate Overrides when multiple bar sizes exist */}
              {result.groupedByBarSize.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="text-xs font-bold text-slate-800">
                    Optional Per-Size Price Overrides (using same {priceUnit.replace(/_/g, ' ')} basis)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {result.groupedByBarSize.map((g) => (
                      <div key={g.barId}>
                        <Label htmlFor={`${uid}-c-rate-${g.barId}`} className="text-[11px] block mb-1">
                          {g.designation} Rate ($)
                        </Label>
                        <NumericInput
                          id={`${uid}-c-rate-${g.barId}`}
                          min="0"
                          minVal={0}
                          step="0.01"
                          value={pricePerBarMap[g.barId] ?? null}
                          onNullableChange={(val) =>
                            setPricePerBarMap((prev) => ({
                              ...prev,
                              [g.barId]: val,
                            }))
                          }
                          placeholder={uniformUnitPrice ? `Inherits $${uniformUnitPrice}` : 'Optional'}
                          className="w-full min-h-10 sm:min-h-8 rounded-lg border border-slate-300 px-2.5 text-base sm:text-xs font-mono-numbers bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.hasCostData && (
                <div className="p-5 rounded-xl bg-slate-900 text-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Estimated Procurement Total (User Quote Rates)
                    </span>
                    <span className="text-xs text-slate-400 font-mono-numbers">
                      {displayMassSystem === 'metric' && result.costPerMetricTonne
                        ? `$${formatNumber(result.costPerMetricTonne, 2)} / metric tonne`
                        : result.costPerShortTon
                        ? `$${formatNumber(result.costPerShortTon, 2)} / US short ton`
                        : ''}
                    </span>
                  </div>
                  <div className="text-3xl font-black font-mono-numbers">
                    ${formatNumber(result.grandTotal, 2)}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-2 border-t border-slate-800 text-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Rebar Steel</span>
                      <span className="font-mono-numbers font-bold">${formatNumber(result.steelCostSubtotal, 2)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Fabrication</span>
                      <span className="font-mono-numbers font-bold">${formatNumber(result.fabricationSubtotal, 2)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Chairs / Wire</span>
                      <span className="font-mono-numbers font-bold">${formatNumber(result.accessoriesSubtotal, 2)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Delivery</span>
                      <span className="font-mono-numbers font-bold">${formatNumber(result.deliverySubtotal, 2)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Sales Tax</span>
                      <span className="font-mono-numbers font-bold">${formatNumber(result.taxSubtotal, 2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </form>

      {/* Primary Results Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Order Weight & Rough Stock Bars (Hero Card) */}
        <div className="sm:col-span-2 bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 relative overflow-hidden shadow-md">
          <div className="relative space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                Total Order Steel Weight ({wastePercent}% Waste Incl.)
              </span>
              <span className="text-xs text-slate-400 font-mono-numbers">
                {activeStd.shortName}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <div className="text-4xl sm:text-5xl font-black tracking-tight font-mono-numbers text-white">
                {displayMassSystem === 'metric'
                  ? formatNumber(result.orderWeightKg, 1)
                  : formatNumber(result.orderWeightLbs, 1)}
              </div>
              <span className="text-base font-bold text-slate-300">
                {displayMassSystem === 'metric' ? 'kg' : 'lbs'}
              </span>
              <span className="text-sm font-mono-numbers text-emerald-400 font-bold">
                {displayMassSystem === 'metric'
                  ? `(${result.orderWeightMetricTonnes.toFixed(3)} metric t)`
                  : `(${result.orderWeightShortTons.toFixed(3)} US short tons)`}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <div>
                <span className="text-slate-400">Rough Stock Bars: </span>
                <span className="font-bold text-white font-mono-numbers">
                  {formatNumber(result.roughTotalStockBars, 0)} sticks
                </span>
                <span className="text-slate-500 text-[11px]"> (@ {stockBarLength} {stockBarUnit})</span>
              </div>
              <div>
                <span className="text-slate-400">Dual Units: </span>
                <span className="font-mono-numbers text-slate-200">
                  {displayMassSystem === 'metric'
                    ? `${formatNumber(result.orderWeightLbs, 0)} lb`
                    : `${formatNumber(result.orderWeightKg, 1)} kg`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Net Theoretical Weight (Excludes Hooks, Laps & Waste) */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Net Straight Steel Weight
            </span>
            <div className="text-2xl font-black text-slate-900 font-mono-numbers mt-1.5">
              {fmtWt(result.netWeightLbs, result.netWeightKg)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 font-mono-numbers">
              Before hooks, laps & {wastePercent}% waste
            </p>
          </div>
          <div className="pt-2.5 mt-3 text-[11px] text-slate-600 border-t border-slate-100 flex justify-between">
            <span>Schedule Wt (incl. bends):</span>
            <span className="font-mono-numbers font-semibold">
              {fmtWt(result.scheduleWeightLbs, result.scheduleWeightKg)}
            </span>
          </div>
        </div>

        {/* Card 3: Running Length Breakdown */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Total Order Running Length
            </span>
            <div className="text-2xl font-black text-slate-900 font-mono-numbers mt-1.5">
              {fmtLen(result.orderLengthFt)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 font-mono-numbers">
              Net: {fmtLen(result.netStraightLengthFt)} · +{fmtLen(result.hookBendLengthFt + result.lapSpliceLengthFt)} allow.
            </p>
          </div>
          <div className="pt-2.5 mt-3 text-[11px] text-slate-600 border-t border-slate-100 flex justify-between">
            <span>Cut Pieces Count:</span>
            <span className="font-mono-numbers font-semibold">{formatNumber(result.totalBarCount, 0)} bars</span>
          </div>
        </div>
      </div>

      {/* Grouped Procurement Breakdown Table by Bar Size */}
      {result.groupedByBarSize.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 id={`${uid}-grp-heading`} className="text-sm font-bold text-slate-900">
                Procurement Summary by Bar Designation (Includes Waste)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Rough stock bar counts equal <code>ceil(Order Length ÷ Stock Bar Length)</code> without 1D bin-packing offcut optimization.
              </p>
            </div>
            {result.hasCostData && (
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-mono-numbers">
                Estimated Quote Total: ${formatNumber(result.grandTotal, 2)}
              </span>
            )}
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={`${uid}-grp-heading`}
            className="overflow-x-auto rounded-xl border border-slate-200"
          >
            <table className="w-full text-left text-xs border-collapse">
              <caption className="sr-only">Grouped Rebar Procurement Summary by Bar Size</caption>
              <thead className="bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th scope="col" className="py-2.5 px-3">Bar Size</th>
                  <th scope="col" className="py-2.5 px-3">Pieces</th>
                  <th scope="col" className="py-2.5 px-3">Order Length</th>
                  <th scope="col" className="py-2.5 px-3">Net Weight</th>
                  <th scope="col" className="py-2.5 px-3">Order Weight</th>
                  <th scope="col" className="py-2.5 px-3">Tons / Tonnes</th>
                  <th scope="col" className="py-2.5 px-3">Rough Stock ({stockBarLength} {stockBarUnit})</th>
                  {result.hasCostData && <th scope="col" className="py-2.5 px-3 text-right">Steel Cost</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono-numbers">
                {result.groupedByBarSize.map((g) => (
                  <tr key={g.barId} className="hover:bg-slate-50/80">
                    <th scope="row" className="py-2.5 px-3 font-bold text-slate-900 font-sans">
                      {g.designation}
                      <span className="block text-[10px] font-normal text-slate-500">
                        {g.unitWeightLbPerFt.toFixed(3)} lb/ft ({g.massKgPerM.toFixed(3)} kg/m)
                      </span>
                    </th>
                    <td className="py-2.5 px-3 text-slate-700">{g.totalBarsCount}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {formatNumber(g.orderLengthFt, 1)} ft <span className="text-slate-600">({formatNumber(g.orderLengthM, 1)} m)</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{fmtWt(g.netWeightLbs, g.netWeightKg)}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{fmtWt(g.orderWeightLbs, g.orderWeightKg)}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {displayMassSystem === 'metric'
                        ? `${g.orderWeightMetricTonnes.toFixed(3)} t`
                        : `${g.orderWeightShortTons.toFixed(3)} US ton`}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-emerald-700">~{g.roughStockBars} bars</td>
                    {result.hasCostData && (
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {g.estimatedSteelCost !== undefined ? `$${formatNumber(g.estimatedSteelCost, 2)}` : '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Line-by-Line Preliminary Schedule Output (shown for Grid, Member, and BBS modes & Print) */}
      {result.scheduleRows.length > 0 && (calcMode !== 'quick' || result.scheduleRows.length > 1) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-2xs space-y-4 print-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                Preliminary Bar Schedule · Not Structural Design or Certified BBS
              </span>
              <h3 id={`${uid}-sched-heading`} className="text-sm font-bold text-slate-900 mt-1.5">
                Detailed Line-by-Line Reinforcement Schedule ({result.standard.shortName})
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-mono-numbers">
              Stock: {stockBarLength} {stockBarUnit} · Waste: {wastePercent}%
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={`${uid}-sched-heading`}
            className="overflow-x-auto rounded-xl border border-slate-200"
          >
            <table className="w-full text-left text-xs border-collapse">
              <caption className="sr-only">
                Preliminary Rebar Bar Schedule Output Table
              </caption>
              <thead className="bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th scope="col" className="py-2.5 px-3">Mark</th>
                  <th scope="col" className="py-2.5 px-3">Description & Shape</th>
                  <th scope="col" className="py-2.5 px-3">Size</th>
                  <th scope="col" className="py-2.5 px-3">Qty</th>
                  <th scope="col" className="py-2.5 px-3">Cut Len / Bar</th>
                  <th scope="col" className="py-2.5 px-3">Net Length</th>
                  <th scope="col" className="py-2.5 px-3">Hooks / Laps</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Order Wt (incl. waste)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono-numbers">
                {result.scheduleRows.map((sr) => (
                  <tr key={sr.id} className="hover:bg-slate-50/70">
                    <th scope="row" className="py-2.5 px-3 font-bold text-slate-900">{sr.barMark}</th>
                    <td className="py-2.5 px-3 font-sans">
                      <span className="font-semibold text-slate-900 block">{sr.description}</span>
                      <span className="text-[10px] text-slate-500">{sr.shapeLabel}</span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-emerald-700">{sr.barDesignation}</td>
                    <td className="py-2.5 px-3 text-slate-800">{sr.totalBarCount}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {displayMassSystem === 'metric'
                        ? `${sr.singleCutLengthM.toFixed(3)} m`
                        : `${sr.singleCutLengthFt.toFixed(2)} ft`}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{fmtLen(sr.netStraightLengthFt)}</td>
                    <td className="py-2.5 px-3 text-slate-600">{fmtLen(sr.hookTotalFt + sr.lapTotalFt)}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {fmtWt(sr.orderWeightLbs, sr.orderWeightKg)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Action Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleSaveProject}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs gap-1.5 shadow-xs"
          >
            {saveSuccess ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{saveSuccess ? 'Saved to Projects' : 'Save Project'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySummary}
            className="text-xs gap-1.5 border-slate-300"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadCSV}
            className="text-xs gap-1.5 border-slate-300"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV Schedule</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="text-xs gap-1.5 border-slate-300"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Schedule</span>
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="text-xs text-slate-500 hover:text-slate-900 gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </Button>
      </div>
    </div>
  );
}
