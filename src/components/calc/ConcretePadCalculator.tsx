import React, { useId, useMemo, useState } from 'react';
import { formatNumber } from '../../lib/calc/units';
import type {
  ConcretePadInput,
  PadBagSize,
  PadBaseRateUnit,
  PadEntryInput,
  PadFormworkRateUnit,
  PadLengthUnit,
  PadPricingMode,
  PadProcurementChoice,
  PadReadyMixRateUnit,
  PadShape,
  PadThicknessUnit,
  PadUseCase,
} from '../../lib/calc/concrete-pad';
import {
  DEFAULT_BASE_DENSITY_LBS_PER_CU_YD,
  PAD_BAG_PRODUCTS,
  PAD_PRESETS,
  calculateConcretePads,
  createDefaultConcretePadInput,
  createDefaultPadEntry,
} from '../../lib/calc/concrete-pad';
import { saveProject } from '../../lib/storage/projects';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { NumericInput } from '../ui/numeric-input';
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Layers,
  Package,
  PlusCircle,
  Printer,
  RotateCcw,
  Scale,
  Trash2,
  Truck,
} from 'lucide-react';

type ActiveTab = 'quick' | 'detailed';

const PRESET_ORDER: PadUseCase[] = [
  'ac_heat_pump',
  'generator',
  'shed',
  'hot_tub',
  'utility',
  'circle',
  'custom',
];

const LENGTH_UNIT_OPTIONS: { value: PadLengthUnit; label: string }[] = [
  { value: 'feet', label: 'ft' },
  { value: 'inches', label: 'in' },
  { value: 'yards', label: 'yd' },
  { value: 'meters', label: 'm' },
  { value: 'centimeters', label: 'cm' },
];

const WASTE_PRESETS = [0, 5, 10, 15];

const BAG_SIZES: PadBagSize[] = ['40lb', '50lb', '60lb', '80lb', 'custom'];

const MISSING_PRICE_LABELS: Record<string, string> = {
  concrete_ready_mix: 'Ready-mix price ($/yd³ or $/m³)',
  concrete_bags: 'Bagged concrete yield & price per bag',
  delivery: 'Ready-mix delivery fee',
  short_load: 'Short-load fee (order below threshold)',
  base_material: 'Sub-base aggregate unit price',
  vapor_barrier: 'Vapor barrier price ($/sq ft)',
  anchor_bolts: 'Anchor bolt unit price ($/ea)',
  placement_labor: 'Placement & finish labor ($/sq ft)',
  turnkey_quote: 'Contractor all-in turnkey quote',
};

function fmtCurrency(val: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

/**
 * Simple top-down scaled SVG preview showing pad vs optional equipment footprint.
 * Display-only clearance context; never auto-sizes pad.
 */
function PadClearancePreview({
  pad,
  lengthFt,
  widthFt,
  diameterFt,
  exceedsPad,
}: {
  pad: PadEntryInput;
  lengthFt: number | null;
  widthFt: number | null;
  diameterFt: number | null;
  exceedsPad: boolean;
}) {
  const eqShape = pad.equipmentShape ?? pad.shape;
  const padW = pad.shape === 'rectangle' ? lengthFt ?? 4 : diameterFt ?? 4;
  const padH = pad.shape === 'rectangle' ? widthFt ?? 4 : diameterFt ?? 4;
  if (padW <= 0 || padH <= 0) return null;

  const toFtFactor =
    pad.unit === 'inches'
      ? 1 / 12
      : pad.unit === 'yards'
        ? 3
        : pad.unit === 'meters'
          ? 3.280839895
          : pad.unit === 'centimeters'
            ? 0.03280839895
            : 1;

  const eqW =
    eqShape === 'rectangle'
      ? (pad.equipmentLength ?? 0) * toFtFactor
      : (pad.equipmentDiameter ?? 0) * toFtFactor;
  const eqH =
    eqShape === 'rectangle'
      ? (pad.equipmentWidth ?? 0) * toFtFactor
      : (pad.equipmentDiameter ?? 0) * toFtFactor;

  const maxSpan = Math.max(padW, padH, eqW, eqH, 0.1);
  const view = 120;
  const inner = 88;
  const scale = inner / maxSpan;
  const cx = view / 2;
  const cy = view / 2;

  const pw = padW * scale;
  const ph = padH * scale;
  const ew = eqW * scale;
  const eh = eqH * scale;

  return (
    <svg
      viewBox={`0 0 ${view} ${view}`}
      className="w-24 h-24 shrink-0 rounded-lg border border-slate-200 bg-slate-50"
      role="img"
      aria-label={`Top-down pad diagram for ${pad.name}`}
    >
      {pad.shape === 'rectangle' ? (
        <rect
          x={cx - pw / 2}
          y={cy - ph / 2}
          width={pw}
          height={ph}
          rx={3}
          fill="#cbd5e1"
          stroke="#475569"
          strokeWidth={1.5}
        />
      ) : (
        <circle
          cx={cx}
          cy={cy}
          r={pw / 2}
          fill="#cbd5e1"
          stroke="#475569"
          strokeWidth={1.5}
        />
      )}
      {pad.equipmentEnabled && ew > 0 && eh > 0 &&
        (eqShape === 'rectangle' ? (
          <rect
            x={cx - ew / 2}
            y={cy - eh / 2}
            width={ew}
            height={eh}
            rx={2}
            fill={exceedsPad ? '#fecaca' : '#a7f3d0'}
            fillOpacity={0.85}
            stroke={exceedsPad ? '#b91c1c' : '#047857'}
            strokeWidth={1.5}
            strokeDasharray={exceedsPad ? '3 2' : undefined}
          />
        ) : (
          <circle
            cx={cx}
            cy={cy}
            r={ew / 2}
            fill={exceedsPad ? '#fecaca' : '#a7f3d0'}
            fillOpacity={0.85}
            stroke={exceedsPad ? '#b91c1c' : '#047857'}
            strokeWidth={1.5}
            strokeDasharray={exceedsPad ? '3 2' : undefined}
          />
        ))}
    </svg>
  );
}

export default function ConcretePadCalculator() {
  const uid = useId();
  const [activeTab, setActiveTab] = useState<ActiveTab>('quick');
  const [state, setState] = useState<ConcretePadInput>(() => createDefaultConcretePadInput());
  const [nextPadNum, setNextPadNum] = useState<number>(2);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [activePreset, setActivePreset] = useState<PadUseCase>('ac_heat_pump');
  const [openExtras, setOpenExtras] = useState<Record<string, boolean>>({});

  const result = useMemo(() => calculateConcretePads(state), [state]);

  const updatePad = (id: string, patch: Partial<PadEntryInput>) => {
    setState((prev) => ({
      ...prev,
      pads: prev.pads.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const applyPresetToFirstPad = (presetId: PadUseCase) => {
    const preset = PAD_PRESETS[presetId];
    setActivePreset(presetId);
    setState((prev) => {
      const target = prev.pads[0];
      if (!target) {
        return {
          ...prev,
          pads: [createDefaultPadEntry('pad-1', presetId, `${preset.label} Pad`)],
        };
      }
      return {
        ...prev,
        pads: prev.pads.map((p, i) =>
          i === 0
            ? {
                ...p,
                name: preset.id === 'custom' ? 'Custom Pad' : `${preset.label} Pad`,
                useCase: presetId,
                shape: preset.defaultShape,
                unit: preset.defaultUnit,
                length: preset.defaultLength,
                width: preset.defaultWidth,
                diameter: preset.defaultDiameter,
                thicknessUnit: 'inches',
                thickness: preset.defaultThicknessInches,
                equipmentEnabled: preset.exampleEquipmentEnabled,
                equipmentShape: preset.defaultShape,
                equipmentLength: preset.exampleEquipmentLength,
                equipmentWidth: preset.exampleEquipmentWidth,
                equipmentDiameter: preset.exampleEquipmentDiameter,
              }
            : p
        ),
      };
    });
  };

  const addPad = () => {
    const id = `pad-${nextPadNum}`;
    const newPad = createDefaultPadEntry(id, 'utility', `Utility Pad ${nextPadNum}`);
    setNextPadNum((n) => n + 1);
    setState((prev) => ({ ...prev, pads: [...prev.pads, newPad] }));
  };

  const removePad = (id: string) => {
    setState((prev) => {
      if (prev.pads.length <= 1) return prev;
      return { ...prev, pads: prev.pads.filter((p) => p.id !== id) };
    });
  };

  const updateSupplier = (patch: Partial<ConcretePadInput['supplier']>) => {
    setState((prev) => ({ ...prev, supplier: { ...prev.supplier, ...patch } }));
  };

  const updateSitePrep = (patch: Partial<ConcretePadInput['sitePrep']>) => {
    setState((prev) => ({ ...prev, sitePrep: { ...prev.sitePrep, ...patch } }));
  };

  const updateCosts = (patch: Partial<ConcretePadInput['costs']>) => {
    setState((prev) => ({ ...prev, costs: { ...prev.costs, ...patch } }));
  };

  const resetAll = () => {
    setState(createDefaultConcretePadInput());
    setActivePreset('ac_heat_pump');
    setNextPadNum(2);
    setOpenExtras({});
  };

  const buildSummaryText = () => {
    const lines = [
      'Concrete Pad Estimate — CubicYardKit.com',
      `Pads: ${result.totalPadCount} total | Footprint: ${formatNumber(result.totalAreaSqFt, 2)} sq ft (${formatNumber(result.totalAreaSqM, 2)} m²)`,
      ...result.padResults.map((p) => {
        if (!p.valid) return `- ${p.name}: incomplete or invalid inputs`;
        return `- ${p.name} (x${p.quantity}): ${
          p.shape === 'rectangle'
            ? `${formatNumber(p.lengthFt ?? 0, 2)} ft x ${formatNumber(p.widthFt ?? 0, 2)} ft`
            : `${formatNumber(p.diameterFt ?? 0, 2)} ft dia`
        } x ${formatNumber(p.thicknessInches, 2)} in -> ${formatNumber(p.totalNetCuFt, 2)} cu ft net`;
      }),
      '',
      `Net Volume: ${formatNumber(result.netCuYd, 2)} yd³ (${formatNumber(result.netCuFt, 2)} ft³ / ${formatNumber(result.netCuM, 2)} m³)`,
      `Order Target (${result.wastePercent}% waste): ${formatNumber(result.orderTargetCuYd, 2)} yd³ (${formatNumber(result.orderTargetCuFt, 2)} ft³)`,
      `Supplier-Billed Ready-Mix: ${formatNumber(result.billedCuYd, 2)} yd³${result.shortLoadApplied ? ' (below short-load threshold)' : ''}`,
    ];
    if (result.bags.available && result.bags.bagCount !== null) {
      lines.push(
        `Bagged Concrete (${result.bags.bagLabel}, ${result.bags.yieldCuFtPerBag} ft³/bag): ${result.bags.bagCount} bags (~${formatNumber(result.bags.leftoverCuFt ?? 0, 2)} ft³ leftover)`
      );
    }
    if (result.sitePrep.baseEnabled) {
      lines.push(
        `Sub-Base (${result.sitePrep.baseDepthInches} in + ${result.sitePrep.baseCompactionPercent}% loose): ${formatNumber(result.sitePrep.baseLooseOrderCuYd, 2)} yd³ / ${formatNumber(result.sitePrep.baseEstimatedTons, 2)} tons`
      );
    }
    lines.push(`Formwork Exposed Perimeter: ${formatNumber(result.sitePrep.formworkLinFt, 1)} lin ft`);
    if (result.costs.installedTotal !== null) {
      lines.push(`Estimated Total (${result.costs.scopeLabel}): ${fmtCurrency(result.costs.installedTotal)}`);
    }
    lines.push(
      'Disclaimer: Non-engineered material quantity estimate only. Not a structural footing design.'
    );
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setCopiedNotice('copied');
      setTimeout(() => setCopiedNotice('idle'), 2200);
    } catch {
      setCopiedNotice('failed');
      setTimeout(() => setCopiedNotice('idle'), 3000);
    }
  };

  const handleSave = () => {
    if (!result.valid) return;
    const firstPad = result.padResults[0];
    const bom: Array<{ item: string; quantity: number | string; unit: string; estimatedCost?: number }> = [
      {
        item: 'Concrete (Order Target w/ Waste)',
        quantity: Number(result.orderTargetCuYd.toFixed(2)),
        unit: 'cu yd',
      },
      {
        item: 'Ready-Mix Concrete (Supplier-Billed)',
        quantity: Number(result.billedCuYd.toFixed(2)),
        unit: 'cu yd',
        estimatedCost: result.procurement.readyMixTotalCost ?? undefined,
      },
    ];
    if (result.bags.available && result.bags.bagCount !== null) {
      bom.push({
        item: `Bagged Concrete (${result.bags.bagLabel})`,
        quantity: result.bags.bagCount,
        unit: 'bags',
        estimatedCost: result.procurement.baggedTotalCost ?? undefined,
      });
    }
    if (result.sitePrep.baseEnabled) {
      bom.push({
        item: 'Sub-Base Aggregate (Loose Order)',
        quantity: Number(result.sitePrep.baseEstimatedTons.toFixed(2)),
        unit: 'tons',
      });
    }
    bom.push({
      item: 'Formwork Perimeter',
      quantity: Number(result.sitePrep.formworkLinFt.toFixed(1)),
      unit: 'lin ft',
    });

    saveProject({
      id: `concrete-pad-${Date.now()}`,
      name: `${firstPad?.name ?? 'Concrete Pad'}${result.totalPadCount > 1 ? ` (+${result.totalPadCount - 1})` : ''}`,
      projectType: 'concrete-pad',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      inputs: state,
      summary: {
        totalCubicYards: Number(result.billedCuYd.toFixed(2)),
        totalTons: result.sitePrep.baseEnabled
          ? Number(result.sitePrep.baseEstimatedTons.toFixed(2))
          : Number(result.wetOrderWeightTons.toFixed(2)),
        totalCost: result.costs.installedTotal ?? undefined,
        itemCount: result.totalPadCount,
        primaryDescription: `${result.totalPadCount} pad(s), ${formatNumber(result.totalAreaSqFt, 1)} sq ft total — ${formatNumber(result.orderTargetCuYd, 2)} yd³ target`,
      },
      billOfMaterials: bom,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const selectClass =
    'min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs font-medium text-slate-900 shadow-2xs transition-colors focus-visible:outline-none focus-visible:border-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-600/20';

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ActiveTab)} className="w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 no-print">
          <TabsList className="bg-slate-100 border border-slate-200 p-1 rounded-xl w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
            <TabsTrigger
              value="quick"
              className="rounded-lg text-xs font-bold px-4 py-2 data-[state=active]:bg-emerald-700 data-[state=active]:text-white text-slate-700"
            >
              1. Quick Pad Estimate
            </TabsTrigger>
            <TabsTrigger
              value="detailed"
              className="rounded-lg text-xs font-bold px-4 py-2 data-[state=active]:bg-emerald-700 data-[state=active]:text-white text-slate-700"
            >
              2. Project Prep &amp; Budget
            </TabsTrigger>
          </TabsList>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetAll}
            className="text-xs font-semibold text-slate-700 border-slate-300 hover:bg-slate-100 self-end sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset Defaults
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: INPUTS */}
          <div className="lg:col-span-7 space-y-5 no-print">
            <TabsContent value="quick" className="mt-0 space-y-5">
              {/* Illustrative Presets */}
              <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Equipment &amp; Utility Pad Presets</h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Illustrative example sizes only — edit all dimensions to match your equipment manual or site plan.
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[11px] font-semibold text-slate-700 border-slate-300">
                    Non-Prescriptive
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_ORDER.map((id) => {
                    const p = PAD_PRESETS[id];
                    const isSelected = activePreset === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => applyPresetToFirstPad(id)}
                        className={`min-h-10 px-2.5 py-2 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                          id === 'custom' ? 'col-span-2 sm:col-span-2' : ''
                        } ${
                          isSelected
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/60'
                        }`}
                      >
                        {p.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <span>{PAD_PRESETS[activePreset].illustrativeNote}</span>
                </p>
              </Card>

              {/* Pad Entries (Multi-Pad Project Support) */}
              <div className="space-y-4">
                {state.pads.map((pad, idx) => {
                  const padRes = result.padResults[idx];
                  const showExtra = !!openExtras[pad.id] || pad.thickenedEdgeEnabled || pad.equipmentEnabled;
                  const unitShort =
                    LENGTH_UNIT_OPTIONS.find((u) => u.value === pad.unit)?.label ?? pad.unit;
                  const thickShort = pad.thicknessUnit === 'centimeters' ? 'cm' : 'in';

                  return (
                    <Card key={pad.id} className="p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono-numbers">
                            #{idx + 1}
                          </span>
                          <label htmlFor={`${uid}-name-${pad.id}`} className="sr-only">
                            Pad {idx + 1} name
                          </label>
                          <input
                            id={`${uid}-name-${pad.id}`}
                            type="text"
                            value={pad.name}
                            onChange={(e) => updatePad(pad.id, { name: e.target.value })}
                            className="flex-1 min-w-0 min-h-9 rounded-lg border border-transparent hover:border-slate-300 focus:border-emerald-700 bg-transparent focus:bg-white px-2 py-1 text-sm font-bold text-slate-900 focus:outline-none"
                          />
                        </div>
                        {state.pads.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removePad(pad.id)}
                            className="text-xs text-rose-700 hover:bg-rose-50 hover:text-rose-800 h-8 px-2"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                            Remove
                          </Button>
                        )}
                      </div>

                      {/* Shape & Units Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <fieldset className="space-y-1.5">
                          <legend className="text-xs font-semibold text-slate-700">Pad Shape</legend>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(['rectangle', 'circle'] as PadShape[]).map((shape) => (
                              <button
                                key={shape}
                                type="button"
                                aria-pressed={pad.shape === shape}
                                onClick={() =>
                                  updatePad(pad.id, {
                                    shape,
                                    length: shape === 'rectangle' ? pad.length ?? 4 : pad.length,
                                    width: shape === 'rectangle' ? pad.width ?? 4 : pad.width,
                                    diameter: shape === 'circle' ? pad.diameter ?? 4 : pad.diameter,
                                    equipmentShape: pad.equipmentShape ?? shape,
                                  })
                                }
                                className={`min-h-10 sm:min-h-9 rounded-lg border text-xs font-semibold capitalize cursor-pointer transition-colors ${
                                  pad.shape === shape
                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {shape}
                              </button>
                            ))}
                          </div>
                        </fieldset>

                        <div className="space-y-1.5">
                          <Label htmlFor={`${uid}-unit-${pad.id}`} className="text-xs font-semibold text-slate-700">
                            Dimension Unit
                          </Label>
                          <select
                            id={`${uid}-unit-${pad.id}`}
                            value={pad.unit}
                            onChange={(e) => updatePad(pad.id, { unit: e.target.value as PadLengthUnit })}
                            className={`${selectClass} w-full`}
                          >
                            {LENGTH_UNIT_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`${uid}-tunit-${pad.id}`} className="text-xs font-semibold text-slate-700">
                            Thickness Unit
                          </Label>
                          <select
                            id={`${uid}-tunit-${pad.id}`}
                            value={pad.thicknessUnit}
                            onChange={(e) =>
                              updatePad(pad.id, { thicknessUnit: e.target.value as PadThicknessUnit })
                            }
                            className={`${selectClass} w-full`}
                          >
                            <option value="inches">Inches (in)</option>
                            <option value="centimeters">Centimeters (cm)</option>
                          </select>
                        </div>
                      </div>

                      {/* Dimensions Row */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {pad.shape === 'rectangle' ? (
                          <>
                            <div className="space-y-1.5">
                              <Label htmlFor={`${uid}-len-${pad.id}`} className="text-xs font-semibold text-slate-700">
                                Length ({unitShort})
                              </Label>
                              <NumericInput
                                id={`${uid}-len-${pad.id}`}
                                value={pad.length}
                                minVal={0}
                                step="any"
                                onNullableChange={(val) => updatePad(pad.id, { length: val })}
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor={`${uid}-wid-${pad.id}`} className="text-xs font-semibold text-slate-700">
                                Width ({unitShort})
                              </Label>
                              <NumericInput
                                id={`${uid}-wid-${pad.id}`}
                                value={pad.width}
                                minVal={0}
                                step="any"
                                onNullableChange={(val) => updatePad(pad.id, { width: val })}
                                className="w-full"
                              />
                            </div>
                          </>
                        ) : (
                          <div className="space-y-1.5 col-span-2">
                            <Label htmlFor={`${uid}-dia-${pad.id}`} className="text-xs font-semibold text-slate-700">
                              Diameter ({unitShort})
                            </Label>
                            <NumericInput
                              id={`${uid}-dia-${pad.id}`}
                              value={pad.diameter}
                              minVal={0}
                              step="any"
                              onNullableChange={(val) => updatePad(pad.id, { diameter: val })}
                              className="w-full"
                            />
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <Label htmlFor={`${uid}-thk-${pad.id}`} className="text-xs font-semibold text-slate-700">
                            Thickness ({thickShort})
                          </Label>
                          <NumericInput
                            id={`${uid}-thk-${pad.id}`}
                            value={pad.thickness}
                            minVal={0}
                            step="any"
                            onNullableChange={(val) => updatePad(pad.id, { thickness: val })}
                            className="w-full"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`${uid}-qty-${pad.id}`} className="text-xs font-semibold text-slate-700">
                            Pad Count
                          </Label>
                          <NumericInput
                            id={`${uid}-qty-${pad.id}`}
                            value={pad.quantity}
                            minVal={1}
                            integer
                            onNullableChange={(val) => updatePad(pad.id, { quantity: val })}
                            className="w-full"
                          />
                        </div>
                      </div>

                      {/* Quick Thickness Presets & Unformed Edge Toggle */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-semibold text-slate-600">Example depth:</span>
                          {(pad.thicknessUnit === 'centimeters' ? [10, 12.5, 15] : [3.5, 4, 5, 6]).map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => updatePad(pad.id, { thickness: val })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold font-mono-numbers border cursor-pointer ${
                                pad.thickness === val
                                  ? 'bg-slate-800 text-white border-slate-800'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {val} {thickShort}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => setOpenExtras((prev) => ({ ...prev, [pad.id]: !showExtra }))}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2 cursor-pointer"
                        >
                          {showExtra ? 'Hide' : 'Show'} clearance &amp; thickened edge
                        </button>
                      </div>

                      {/* Optional Equipment Clearance & Thickened Edge */}
                      {showExtra && (
                        <div className="pt-3 border-t border-slate-200 space-y-4">
                          {/* Equipment Footprint */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={pad.equipmentEnabled}
                                  onChange={(e) => updatePad(pad.id, { equipmentEnabled: e.target.checked })}
                                  className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                                />
                                Compare equipment footprint (clearance border only)
                              </label>
                            </div>

                            {pad.equipmentEnabled && (
                              <div className="flex flex-col sm:flex-row gap-3 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <PadClearancePreview
                                  pad={pad}
                                  lengthFt={padRes?.lengthFt ?? null}
                                  widthFt={padRes?.widthFt ?? null}
                                  diameterFt={padRes?.diameterFt ?? null}
                                  exceedsPad={padRes?.clearance?.exceedsPad ?? false}
                                />
                                <div className="flex-1 space-y-2 w-full">
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    <div className="space-y-1">
                                      <Label htmlFor={`${uid}-eqs-${pad.id}`} className="text-[11px] text-slate-600">
                                        Eq. Shape
                                      </Label>
                                      <select
                                        id={`${uid}-eqs-${pad.id}`}
                                        value={pad.equipmentShape ?? pad.shape}
                                        onChange={(e) =>
                                          updatePad(pad.id, { equipmentShape: e.target.value as PadShape })
                                        }
                                        className={`${selectClass} w-full`}
                                      >
                                        <option value="rectangle">Rectangle</option>
                                        <option value="circle">Circle</option>
                                      </select>
                                    </div>
                                    {(pad.equipmentShape ?? pad.shape) === 'rectangle' ? (
                                      <>
                                        <div className="space-y-1">
                                          <Label htmlFor={`${uid}-eql-${pad.id}`} className="text-[11px] text-slate-600">
                                            Eq. Length ({unitShort})
                                          </Label>
                                          <NumericInput
                                            id={`${uid}-eql-${pad.id}`}
                                            value={pad.equipmentLength}
                                            minVal={0}
                                            step="any"
                                            onNullableChange={(val) =>
                                              updatePad(pad.id, { equipmentLength: val })
                                            }
                                            className="w-full"
                                          />
                                        </div>
                                        <div className="space-y-1">
                                          <Label htmlFor={`${uid}-eqw-${pad.id}`} className="text-[11px] text-slate-600">
                                            Eq. Width ({unitShort})
                                          </Label>
                                          <NumericInput
                                            id={`${uid}-eqw-${pad.id}`}
                                            value={pad.equipmentWidth}
                                            minVal={0}
                                            step="any"
                                            onNullableChange={(val) =>
                                              updatePad(pad.id, { equipmentWidth: val })
                                            }
                                            className="w-full"
                                          />
                                        </div>
                                      </>
                                    ) : (
                                      <div className="space-y-1 col-span-1 sm:col-span-2">
                                        <Label htmlFor={`${uid}-eqd-${pad.id}`} className="text-[11px] text-slate-600">
                                          Eq. Diameter ({unitShort})
                                        </Label>
                                        <NumericInput
                                          id={`${uid}-eqd-${pad.id}`}
                                          value={pad.equipmentDiameter}
                                          minVal={0}
                                          step="any"
                                          onNullableChange={(val) =>
                                            updatePad(pad.id, { equipmentDiameter: val })
                                          }
                                          className="w-full"
                                        />
                                      </div>
                                    )}
                                  </div>
                                  {padRes?.clearance && (
                                    <p
                                      className={`text-xs font-semibold ${
                                        padRes.clearance.exceedsPad ? 'text-rose-700' : 'text-emerald-800'
                                      }`}
                                    >
                                      {padRes.clearance.summary}
                                    </p>
                                  )}
                                  <p className="text-[11px] text-slate-600">
                                    Border readout assumes centered placement; does not verify manufacturer clearances.
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Thickened Edge (Strictly Below Slab Soffit) */}
                          <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={pad.thickenedEdgeEnabled}
                                onChange={(e) =>
                                  updatePad(pad.id, {
                                    thickenedEdgeEnabled: e.target.checked,
                                    thickenedEdgeDepthBelowSlab:
                                      e.target.checked && pad.thickenedEdgeDepthBelowSlab === null
                                        ? 4
                                        : pad.thickenedEdgeDepthBelowSlab,
                                    thickenedEdgeWidth:
                                      e.target.checked && pad.thickenedEdgeWidth === null
                                        ? 8
                                        : pad.thickenedEdgeWidth,
                                  })
                                }
                                className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                              />
                              Add thickened edge (modeled below uniform slab bottom — no overlap)
                            </label>

                            {pad.thickenedEdgeEnabled && (
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <div className="space-y-1">
                                  <Label htmlFor={`${uid}-ted-${pad.id}`} className="text-[11px] text-slate-600">
                                    Added Depth ({thickShort})
                                  </Label>
                                  <NumericInput
                                    id={`${uid}-ted-${pad.id}`}
                                    value={pad.thickenedEdgeDepthBelowSlab}
                                    minVal={0}
                                    step="any"
                                    onNullableChange={(val) =>
                                      updatePad(pad.id, { thickenedEdgeDepthBelowSlab: val })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label htmlFor={`${uid}-tew-${pad.id}`} className="text-[11px] text-slate-600">
                                    Edge Width ({thickShort})
                                  </Label>
                                  <NumericInput
                                    id={`${uid}-tew-${pad.id}`}
                                    value={pad.thickenedEdgeWidth}
                                    minVal={0}
                                    step="any"
                                    onNullableChange={(val) =>
                                      updatePad(pad.id, { thickenedEdgeWidth: val })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label htmlFor={`${uid}-tem-${pad.id}`} className="text-[11px] text-slate-600">
                                    Coverage
                                  </Label>
                                  <select
                                    id={`${uid}-tem-${pad.id}`}
                                    value={pad.thickenedEdgePerimeterMode}
                                    onChange={(e) =>
                                      updatePad(pad.id, {
                                        thickenedEdgePerimeterMode: e.target.value as 'full' | 'custom',
                                      })
                                    }
                                    className={`${selectClass} w-full`}
                                  >
                                    <option value="full">Full Perimeter</option>
                                    <option value="custom">Custom Length</option>
                                  </select>
                                </div>
                                {pad.thickenedEdgePerimeterMode === 'custom' && (
                                  <div className="space-y-1">
                                    <Label htmlFor={`${uid}-tel-${pad.id}`} className="text-[11px] text-slate-600">
                                      Run Length ({unitShort})
                                    </Label>
                                    <NumericInput
                                      id={`${uid}-tel-${pad.id}`}
                                      value={pad.thickenedEdgeCustomLength}
                                      minVal={0}
                                      step="any"
                                      onNullableChange={(val) =>
                                        updatePad(pad.id, { thickenedEdgeCustomLength: val })
                                      }
                                      className="w-full"
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Unformed Shared Edge Deduction */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div className="space-y-1">
                              <Label htmlFor={`${uid}-unf-${pad.id}`} className="text-[11px] font-semibold text-slate-700">
                                Unformed / Shared Edge Deduction ({unitShort}, per pad)
                              </Label>
                              <NumericInput
                                id={`${uid}-unf-${pad.id}`}
                                value={pad.unformedEdgeLength}
                                minVal={0}
                                step="any"
                                placeholder="0 (all sides formed)"
                                onNullableChange={(val) =>
                                  updatePad(pad.id, { unformedEdgeLength: val })
                                }
                                className="w-full"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}

                <Button
                  type="button"
                  variant="outline"
                  onClick={addPad}
                  className="w-full border-dashed border-2 border-slate-300 text-slate-700 hover:border-emerald-600 hover:text-emerald-800 hover:bg-emerald-50/40 min-h-11"
                >
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Add Another Pad to This Project
                </Button>
              </div>

              {/* Waste, Bag Product & Quick Supplier Pricing */}
              <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900">Waste Allowance, Bag Yield &amp; Optional Pricing</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Waste */}
                  <div className="space-y-1.5">
                    <Label htmlFor={`${uid}-waste`} className="text-xs font-semibold text-slate-700">
                      Waste Allowance (%)
                    </Label>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        id={`${uid}-waste`}
                        value={state.wastePercent}
                        minVal={0}
                        maxVal={100}
                        step="any"
                        fallback={0}
                        onNumberChange={(val) => setState((prev) => ({ ...prev, wastePercent: val }))}
                        className="w-24"
                      />
                      <div className="flex gap-1">
                        {WASTE_PRESETS.map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setState((prev) => ({ ...prev, wastePercent: w }))}
                            className={`px-2 py-1.5 rounded text-xs font-semibold font-mono-numbers border cursor-pointer ${
                              state.wastePercent === w
                                ? 'bg-slate-800 text-white border-slate-800'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {w}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Applied separately from supplier rounding and base compaction.
                    </p>
                  </div>

                  {/* Density */}
                  <div className="space-y-1.5">
                    <Label htmlFor={`${uid}-density`} className="text-xs font-semibold text-slate-700">
                      Wet Concrete Density (lb/ft³)
                    </Label>
                    <NumericInput
                      id={`${uid}-density`}
                      value={state.concreteDensityLbsPerCuFt}
                      minVal={50}
                      maxVal={200}
                      step="any"
                      fallback={150}
                      onNumberChange={(val) =>
                        setState((prev) => ({ ...prev, concreteDensityLbsPerCuFt: val }))
                      }
                      className="w-full"
                    />
                    <p className="text-[11px] text-slate-600">
                      Normal-weight reference: 145–150 lb/ft³ (~3,915–4,050 lb/yd³).
                    </p>
                  </div>
                </div>

                {/* Bag Product Selection */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <fieldset className="space-y-1.5">
                    <legend className="text-xs font-semibold text-slate-700">
                      Pre-Mixed Concrete Bag Size
                    </legend>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      {BAG_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          aria-pressed={state.bagSize === sz}
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              bagSize: sz,
                              bagYieldOverrideCuFt: sz === 'custom' ? prev.bagYieldOverrideCuFt : null,
                            }))
                          }
                          className={`min-h-10 sm:min-h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                            state.bagSize === sz
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {sz === 'custom' ? 'Custom' : sz.replace('lb', ' lb')}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-byield`} className="text-xs font-semibold text-slate-700">
                        {state.bagSize === 'custom'
                          ? 'Bag Yield (cu ft/bag — required)'
                          : 'Yield Override (cu ft/bag, optional)'}
                      </Label>
                      <NumericInput
                        id={`${uid}-byield`}
                        value={state.bagYieldOverrideCuFt}
                        minVal={0}
                        step="any"
                        placeholder={
                          PAD_BAG_PRODUCTS[state.bagSize].defaultYieldCuFt !== null
                            ? `Default ${PAD_BAG_PRODUCTS[state.bagSize].defaultYieldCuFt} ft³`
                            : 'Enter printed yield'
                        }
                        onNullableChange={(val) =>
                          setState((prev) => ({ ...prev, bagYieldOverrideCuFt: val }))
                        }
                        className="w-full"
                      />
                    </div>
                    {state.bagSize === 'custom' && (
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bwgt`} className="text-xs font-semibold text-slate-700">
                          Bag Weight (lb/bag, optional)
                        </Label>
                        <NumericInput
                          id={`${uid}-bwgt`}
                          value={state.customBagWeightLbs}
                          minVal={0}
                          step="any"
                          placeholder="e.g. 55"
                          onNullableChange={(val) =>
                            setState((prev) => ({ ...prev, customBagWeightLbs: val }))
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600">{result.bags.sourceNote}</p>
                </div>

                {/* Quick Optional Pricing for Bagged vs Ready-Mix Comparison */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Quick Procurement Prices (Optional — leave blank for quantities only)
                    </h3>
                    <p className="text-[11px] text-slate-600">
                      Enter both ready-mix and bag prices to compare landed costs side by side.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-rmr`} className="text-[11px] font-semibold text-slate-700">
                        Ready-Mix Rate ($)
                      </Label>
                      <NumericInput
                        id={`${uid}-rmr`}
                        value={state.costs.readyMixRate}
                        minVal={0}
                        step="any"
                        placeholder="e.g. quote"
                        onNullableChange={(val) => updateCosts({ readyMixRate: val })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-rmu`} className="text-[11px] font-semibold text-slate-700">
                        Ready-Mix Unit
                      </Label>
                      <select
                        id={`${uid}-rmu`}
                        value={state.costs.readyMixRateUnit}
                        onChange={(e) =>
                          updateCosts({ readyMixRateUnit: e.target.value as PadReadyMixRateUnit })
                        }
                        className={`${selectClass} w-full`}
                      >
                        <option value="per_cu_yd">per yd³</option>
                        <option value="per_cu_m">per m³</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-bpr`} className="text-[11px] font-semibold text-slate-700">
                        Price / Bag ($)
                      </Label>
                      <NumericInput
                        id={`${uid}-bpr`}
                        value={state.costs.bagPricePerBag}
                        minVal={0}
                        step="any"
                        placeholder="e.g. quote"
                        onNullableChange={(val) => updateCosts({ bagPricePerBag: val })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-del`} className="text-[11px] font-semibold text-slate-700">
                        Truck Delivery ($)
                      </Label>
                      <NumericInput
                        id={`${uid}-del`}
                        value={state.costs.deliveryFee}
                        minVal={0}
                        step="any"
                        placeholder="e.g. quote"
                        onNullableChange={(val) => updateCosts({ deliveryFee: val })}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="detailed" className="mt-0 space-y-5">
              {/* Supplier Order Rules */}
              <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-700" />
                  <h2 className="text-sm font-bold text-slate-900">Ready-Mix Supplier Billing Rules</h2>
                </div>
                <p className="text-xs text-slate-600">
                  Leave minimum or increment blank if your supplier bills exact volume.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-minord`} className="text-[11px] font-semibold text-slate-700">
                      Min Order (yd³)
                    </Label>
                    <NumericInput
                      id={`${uid}-minord`}
                      value={state.supplier.minOrderYards}
                      minVal={0}
                      step="any"
                      placeholder="None"
                      onNullableChange={(val) => updateSupplier({ minOrderYards: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-inc`} className="text-[11px] font-semibold text-slate-700">
                      Increment (yd³)
                    </Label>
                    <NumericInput
                      id={`${uid}-inc`}
                      value={state.supplier.orderIncrementYards}
                      minVal={0}
                      step="any"
                      placeholder="e.g. 0.25"
                      onNullableChange={(val) => updateSupplier({ orderIncrementYards: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-slt`} className="text-[11px] font-semibold text-slate-700">
                      Short-Load &lt; (yd³)
                    </Label>
                    <NumericInput
                      id={`${uid}-slt`}
                      value={state.supplier.shortLoadThresholdYards}
                      minVal={0}
                      step="any"
                      placeholder="None"
                      onNullableChange={(val) => updateSupplier({ shortLoadThresholdYards: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-slf`} className="text-[11px] font-semibold text-slate-700">
                      Short-Load Fee ($)
                    </Label>
                    <NumericInput
                      id={`${uid}-slf`}
                      value={state.costs.shortLoadFee}
                      minVal={0}
                      step="any"
                      placeholder="e.g. 0"
                      onNullableChange={(val) => updateCosts({ shortLoadFee: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-tcap`} className="text-[11px] font-semibold text-slate-700">
                      Truck Capacity (yd³)
                    </Label>
                    <NumericInput
                      id={`${uid}-tcap`}
                      value={state.supplier.truckCapacityYards}
                      minVal={1}
                      step="any"
                      onNullableChange={(val) => updateSupplier({ truckCapacityYards: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-bdel`} className="text-[11px] font-semibold text-slate-700">
                      Bag Delivery ($)
                    </Label>
                    <NumericInput
                      id={`${uid}-bdel`}
                      value={state.costs.bagDeliveryFee}
                      minVal={0}
                      step="any"
                      placeholder="Optional"
                      onNullableChange={(val) => updateCosts({ bagDeliveryFee: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-hnd`} className="text-[11px] font-semibold text-slate-700">
                      Handling Fee ($)
                    </Label>
                    <NumericInput
                      id={`${uid}-hnd`}
                      value={state.costs.handlingFee}
                      minVal={0}
                      step="any"
                      placeholder="Optional"
                      onNullableChange={(val) => updateCosts({ handlingFee: val })}
                      className="w-full"
                    />
                  </div>
                </div>
              </Card>

              {/* Independent Site Prep Quantities */}
              <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-700" />
                    <h2 className="text-sm font-bold text-slate-900">Site Preparation &amp; Optional Extras</h2>
                  </div>
                  <select
                    aria-label="Site prep depth unit"
                    value={state.sitePrep.prepDepthUnit}
                    onChange={(e) =>
                      updateSitePrep({ prepDepthUnit: e.target.value as PadThicknessUnit })
                    }
                    className={selectClass}
                  >
                    <option value="inches">Depths in inches</option>
                    <option value="centimeters">Depths in cm</option>
                  </select>
                </div>

                {/* Sub-base */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.sitePrep.baseEnabled}
                      onChange={(e) => updateSitePrep({ baseEnabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                    />
                    Compacted Stone Sub-Base
                  </label>
                  {state.sitePrep.baseEnabled && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bd`} className="text-[11px] text-slate-600">
                          Base Depth ({state.sitePrep.prepDepthUnit === 'centimeters' ? 'cm' : 'in'})
                        </Label>
                        <NumericInput
                          id={`${uid}-bd`}
                          value={state.sitePrep.baseDepth}
                          minVal={0}
                          step="any"
                          onNullableChange={(val) => updateSitePrep({ baseDepth: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bo`} className="text-[11px] text-slate-600">
                          Overhang/Side ({state.sitePrep.prepDepthUnit === 'centimeters' ? 'cm' : 'in'})
                        </Label>
                        <NumericInput
                          id={`${uid}-bo`}
                          value={state.sitePrep.baseOverhangPerSide}
                          minVal={0}
                          step="any"
                          onNullableChange={(val) => updateSitePrep({ baseOverhangPerSide: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bc`} className="text-[11px] text-slate-600">
                          Compaction / Loose %
                        </Label>
                        <NumericInput
                          id={`${uid}-bc`}
                          value={state.sitePrep.baseCompactionPercent}
                          minVal={0}
                          maxVal={60}
                          step="any"
                          onNumberChange={(val) => updateSitePrep({ baseCompactionPercent: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bdens`} className="text-[11px] text-slate-600">
                          Density (lb/yd³)
                        </Label>
                        <NumericInput
                          id={`${uid}-bdens`}
                          value={state.sitePrep.baseDensityLbsPerCuYd}
                          minVal={500}
                          fallback={DEFAULT_BASE_DENSITY_LBS_PER_CU_YD}
                          step="any"
                          onNumberChange={(val) => updateSitePrep({ baseDensityLbsPerCuYd: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-br`} className="text-[11px] text-slate-600">
                          Base Rate ($)
                        </Label>
                        <NumericInput
                          id={`${uid}-br`}
                          value={state.costs.baseRate}
                          minVal={0}
                          step="any"
                          placeholder="Optional"
                          onNullableChange={(val) => updateCosts({ baseRate: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bu`} className="text-[11px] text-slate-600">
                          Rate Unit
                        </Label>
                        <select
                          id={`${uid}-bu`}
                          value={state.costs.baseRateUnit}
                          onChange={(e) =>
                            updateCosts({ baseRateUnit: e.target.value as PadBaseRateUnit })
                          }
                          className={`${selectClass} w-full`}
                        >
                          <option value="per_ton">$/US ton</option>
                          <option value="per_cu_yd">$/yd³</option>
                          <option value="per_tonne">$/tonne</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-bdel2`} className="text-[11px] text-slate-600">
                          Base Delivery ($)
                        </Label>
                        <NumericInput
                          id={`${uid}-bdel2`}
                          value={state.costs.baseDeliveryFee}
                          minVal={0}
                          step="any"
                          placeholder="Optional"
                          onNullableChange={(val) => updateCosts({ baseDeliveryFee: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-blab`} className="text-[11px] text-slate-600">
                          Compaction Labor ($)
                        </Label>
                        <NumericInput
                          id={`${uid}-blab`}
                          value={state.costs.baseCompactionLaborCost}
                          minVal={0}
                          step="any"
                          placeholder="Optional"
                          onNullableChange={(val) => updateCosts({ baseCompactionLaborCost: val })}
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Excavation & Disposal */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.sitePrep.excavationEnabled}
                      onChange={(e) => updateSitePrep({ excavationEnabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                    />
                    Excavation &amp; Spoil Disposal
                  </label>
                  {state.sitePrep.excavationEnabled && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-exd`} className="text-[11px] text-slate-600">
                          Dig Depth ({state.sitePrep.prepDepthUnit === 'centimeters' ? 'cm' : 'in'})
                        </Label>
                        <NumericInput
                          id={`${uid}-exd`}
                          value={state.sitePrep.excavationDepth}
                          minVal={0}
                          step="any"
                          onNullableChange={(val) => updateSitePrep({ excavationDepth: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-swl`} className="text-[11px] text-slate-600">
                          Soil Swell %
                        </Label>
                        <NumericInput
                          id={`${uid}-swl`}
                          value={state.sitePrep.soilSwellPercent}
                          minVal={0}
                          maxVal={60}
                          step="any"
                          onNumberChange={(val) => updateSitePrep({ soilSwellPercent: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-exc`} className="text-[11px] text-slate-600">
                          Dig/Grade Cost ($)
                        </Label>
                        <NumericInput
                          id={`${uid}-exc`}
                          value={state.costs.excavationAndGradingCost}
                          minVal={0}
                          step="any"
                          placeholder="Optional"
                          onNullableChange={(val) => updateCosts({ excavationAndGradingCost: val })}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${uid}-dsp`} className="text-[11px] text-slate-600">
                          Disposal ($/yd³)
                        </Label>
                        <NumericInput
                          id={`${uid}-dsp`}
                          value={state.costs.disposalRatePerCuYd}
                          minVal={0}
                          step="any"
                          placeholder="Optional"
                          onNullableChange={(val) => updateCosts({ disposalRatePerCuYd: val })}
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Formwork */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Formwork (Derived: {formatNumber(result.totalExposedPerimeterFt, 1)} lin ft)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-fwov`} className="text-[11px] text-slate-600">
                        Override (lin ft)
                      </Label>
                      <NumericInput
                        id={`${uid}-fwov`}
                        value={state.sitePrep.formworkOverrideLinFt}
                        minVal={0}
                        step="any"
                        placeholder="Auto perimeter"
                        onNullableChange={(val) => updateSitePrep({ formworkOverrideLinFt: val })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-fwm`} className="text-[11px] text-slate-600">
                        Material Rate ($)
                      </Label>
                      <NumericInput
                        id={`${uid}-fwm`}
                        value={state.costs.formworkMaterialRate}
                        minVal={0}
                        step="any"
                        placeholder="Optional"
                        onNullableChange={(val) => updateCosts({ formworkMaterialRate: val })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-fwu`} className="text-[11px] text-slate-600">
                        Form Unit
                      </Label>
                      <select
                        id={`${uid}-fwu`}
                        value={state.costs.formworkRateUnit}
                        onChange={(e) => {
                          const unit = e.target.value as PadFormworkRateUnit;
                          updateCosts({ formworkRateUnit: unit, formworkLaborRateUnit: unit });
                        }}
                        className={`${selectClass} w-full`}
                      >
                        <option value="per_lin_ft">$/lin ft</option>
                        <option value="per_lin_m">$/m</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-fwl`} className="text-[11px] text-slate-600">
                        Form Labor ($)
                      </Label>
                      <NumericInput
                        id={`${uid}-fwl`}
                        value={state.costs.formworkLaborRate}
                        minVal={0}
                        step="any"
                        placeholder="Optional"
                        onNullableChange={(val) => updateCosts({ formworkLaborRate: val })}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Vapor barrier, Rebar (user-specified), Anchors (per manual) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={state.sitePrep.vaporBarrierEnabled}
                        onChange={(e) => updateSitePrep({ vaporBarrierEnabled: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                      />
                      Vapor Barrier
                    </label>
                    {state.sitePrep.vaporBarrierEnabled && (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <Label htmlFor={`${uid}-vbw`} className="text-[11px] text-slate-600">
                            Overlap Waste %
                          </Label>
                          <NumericInput
                            id={`${uid}-vbw`}
                            value={state.sitePrep.vaporBarrierWastePercent}
                            minVal={0}
                            maxVal={50}
                            onNumberChange={(val) =>
                              updateSitePrep({ vaporBarrierWastePercent: val })
                            }
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`${uid}-vbr`} className="text-[11px] text-slate-600">
                            Rate ($/sq ft)
                          </Label>
                          <NumericInput
                            id={`${uid}-vbr`}
                            value={state.costs.vaporBarrierRatePerSqFt}
                            minVal={0}
                            step="any"
                            placeholder="Optional"
                            onNullableChange={(val) =>
                              updateCosts({ vaporBarrierRatePerSqFt: val })
                            }
                            className="w-full"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={state.sitePrep.rebarEnabled}
                        onChange={(e) => updateSitePrep({ rebarEnabled: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                      />
                      Reinforcement (User Spec)
                    </label>
                    {state.sitePrep.rebarEnabled && (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <Label htmlFor={`${uid}-rbq`} className="text-[11px] text-slate-600">
                            Spec Area (sq ft)
                          </Label>
                          <NumericInput
                            id={`${uid}-rbq`}
                            value={state.sitePrep.rebarUserQuantitySqFt}
                            minVal={0}
                            step="any"
                            placeholder="From plans"
                            onNullableChange={(val) =>
                              updateSitePrep({ rebarUserQuantitySqFt: val })
                            }
                            className="w-full"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="space-y-1">
                            <Label htmlFor={`${uid}-rbm`} className="text-[11px] text-slate-600">
                              Mat. ($)
                            </Label>
                            <NumericInput
                              id={`${uid}-rbm`}
                              value={state.costs.rebarMaterialCost}
                              minVal={0}
                              step="any"
                              onNullableChange={(val) => updateCosts({ rebarMaterialCost: val })}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor={`${uid}-rbl`} className="text-[11px] text-slate-600">
                              Labor ($)
                            </Label>
                            <NumericInput
                              id={`${uid}-rbl`}
                              value={state.costs.rebarLaborCost}
                              minVal={0}
                              step="any"
                              onNullableChange={(val) => updateCosts({ rebarLaborCost: val })}
                              className="w-full"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={state.sitePrep.anchorBoltsEnabled}
                        onChange={(e) => updateSitePrep({ anchorBoltsEnabled: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                      />
                      Anchor Bolts (Per Manual)
                    </label>
                    {state.sitePrep.anchorBoltsEnabled && (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <Label htmlFor={`${uid}-anc`} className="text-[11px] text-slate-600">
                            Bolt Count
                          </Label>
                          <NumericInput
                            id={`${uid}-anc`}
                            value={state.sitePrep.anchorBoltCount}
                            minVal={0}
                            integer
                            placeholder="From manual"
                            onNullableChange={(val) => updateSitePrep({ anchorBoltCount: val })}
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`${uid}-anp`} className="text-[11px] text-slate-600">
                            Unit Price ($/ea)
                          </Label>
                          <NumericInput
                            id={`${uid}-anp`}
                            value={state.costs.anchorBoltUnitPrice}
                            minVal={0}
                            step="any"
                            placeholder="Optional"
                            onNullableChange={(val) => updateCosts({ anchorBoltUnitPrice: val })}
                            className="w-full"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              {/* Pricing Mode & Labor */}
              <Card className="p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900">Labor, Rentals, Turnkey Quote &amp; Markups</h2>

                <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <legend className="sr-only">Budget pricing mode</legend>
                  {([
                    { id: 'itemized', title: 'Itemized Estimate', desc: 'Sum material, delivery & labor lines' },
                    { id: 'turnkey', title: 'All-In Turnkey Quote', desc: 'Replaces itemized lines (no double counting)' },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={state.costs.pricingMode === m.id}
                      onClick={() => updateCosts({ pricingMode: m.id as PadPricingMode })}
                      className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                        state.costs.pricingMode === m.id
                          ? 'bg-emerald-50 border-emerald-700 text-emerald-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-bold block">{m.title}</span>
                      <span className="text-[11px] text-slate-600 block mt-0.5">{m.desc}</span>
                    </button>
                  ))}
                </fieldset>

                {state.costs.pricingMode === 'turnkey' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-emerald-50/50 border border-emerald-200">
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-tkt`} className="text-xs font-semibold text-slate-700">
                        Quote Basis
                      </Label>
                      <select
                        id={`${uid}-tkt`}
                        value={state.costs.turnkeyQuoteType}
                        onChange={(e) =>
                          updateCosts({ turnkeyQuoteType: e.target.value as 'per_sq_ft' | 'flat' })
                        }
                        className={`${selectClass} w-full`}
                      >
                        <option value="per_sq_ft">Per sq ft</option>
                        <option value="flat">Flat lump sum ($)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-tkv`} className="text-xs font-semibold text-slate-700">
                        {state.costs.turnkeyQuoteType === 'per_sq_ft'
                          ? 'All-In Rate ($/sq ft)'
                          : 'All-In Quote ($)'}
                      </Label>
                      <NumericInput
                        id={`${uid}-tkv`}
                        value={
                          state.costs.turnkeyQuoteType === 'per_sq_ft'
                            ? state.costs.turnkeyRatePerSqFt
                            : state.costs.turnkeyFlatTotal
                        }
                        minVal={0}
                        step="any"
                        placeholder="Enter contractor quote"
                        onNullableChange={(val) =>
                          state.costs.turnkeyQuoteType === 'per_sq_ft'
                            ? updateCosts({ turnkeyRatePerSqFt: val })
                            : updateCosts({ turnkeyFlatTotal: val })
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-pref`} className="text-[11px] font-semibold text-slate-700">
                        Budget Concrete Source
                      </Label>
                      <select
                        id={`${uid}-pref`}
                        value={state.costs.preferredProcurement}
                        onChange={(e) =>
                          updateCosts({
                            preferredProcurement: e.target.value as PadProcurementChoice,
                          })
                        }
                        className={`${selectClass} w-full`}
                      >
                        <option value="ready_mix">Ready-Mix Truck</option>
                        <option value="bagged">Bagged Concrete</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-pump`} className="text-[11px] font-semibold text-slate-700">
                        Pump / Equipment Rental ($)
                      </Label>
                      <NumericInput
                        id={`${uid}-pump`}
                        value={state.costs.pumpOrEquipmentRental}
                        minVal={0}
                        step="any"
                        placeholder="Optional"
                        onNullableChange={(val) => updateCosts({ pumpOrEquipmentRental: val })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${uid}-plab`} className="text-[11px] font-semibold text-slate-700">
                        Place &amp; Finish ($/sq ft)
                      </Label>
                      <NumericInput
                        id={`${uid}-plab`}
                        value={state.costs.placementAndFinishLaborPerSqFt}
                        minVal={0}
                        step="any"
                        placeholder="Optional"
                        onNullableChange={(val) =>
                          updateCosts({ placementAndFinishLaborPerSqFt: val })
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-tax`} className="text-[11px] font-semibold text-slate-700">
                      Sales Tax % (materials / quote)
                    </Label>
                    <NumericInput
                      id={`${uid}-tax`}
                      value={state.costs.salesTaxPercent}
                      minVal={0}
                      maxVal={25}
                      step="any"
                      placeholder="0"
                      onNullableChange={(val) => updateCosts({ salesTaxPercent: val })}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${uid}-cont`} className="text-[11px] font-semibold text-slate-700">
                      Contingency %
                    </Label>
                    <NumericInput
                      id={`${uid}-cont`}
                      value={state.costs.contingencyPercent}
                      minVal={0}
                      maxVal={50}
                      step="any"
                      placeholder="0"
                      onNullableChange={(val) => updateCosts({ contingencyPercent: val })}
                      className="w-full"
                    />
                  </div>
                </div>
              </Card>
            </TabsContent>
          </div>

          {/* RIGHT COLUMN: LIVE RESULTS SUMMARY */}
          <div className="lg:col-span-5 print:col-span-12 space-y-4 lg:sticky lg:top-20 print:static">
            {/* Print-Only Checklist Header */}
            <div className="hidden print-only border-b border-slate-300 pb-3 mb-2">
              <div className="text-lg font-black text-slate-900">Concrete Pad Order Checklist</div>
              <div className="text-xs text-slate-600">CubicYardKit.com · Preliminary non-engineered material takeoff</div>
            </div>

            {/* Validation Messages */}
            {result.validationErrors.length > 0 && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Check Inputs</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {result.validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.validationWarnings.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                  <span>Notes &amp; Adjustments</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {result.validationWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Primary Quantity Summary Card */}
            <Card className="print-card p-5 bg-slate-900 print:bg-white text-white print:text-slate-900 border-slate-800 print:border-slate-300 shadow-md print:shadow-none space-y-4">
              {!result.valid && result.totalAreaSqFt > 0 && (
                <div className="text-[11px] font-semibold bg-amber-500/20 text-amber-200 print:text-amber-900 print:bg-amber-50 border border-amber-400/40 rounded-lg px-2.5 py-1.5">
                  Partial estimate — fix input errors above before ordering.
                </div>
              )}
              <div className="flex items-start justify-between gap-3" role="status" aria-live="polite">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 print:text-emerald-800">
                    Concrete Pad Quantity Summary
                  </span>
                  <div className="text-3xl sm:text-4xl font-black font-mono-numbers tracking-tight mt-1">
                    {formatNumber(result.orderTargetCuYd, 2)}{' '}
                    <span className="text-lg font-bold text-slate-300 print:text-slate-600">yd³</span>
                  </div>
                  <p className="text-xs text-slate-300 print:text-slate-700 mt-0.5">
                    Order target incl. {result.wastePercent}% waste ({formatNumber(result.orderTargetCuFt, 2)} ft³ ·{' '}
                    {formatNumber(result.orderTargetCuM, 2)} m³)
                  </p>
                </div>
                <div className="text-right text-xs text-slate-300 print:text-slate-700 shrink-0">
                  <div className="font-bold text-white print:text-slate-900 font-mono-numbers">
                    {formatNumber(result.totalAreaSqFt, 1)} sq ft
                  </div>
                  <div>{result.totalPadCount} {result.totalPadCount === 1 ? 'pad' : 'pads'}</div>
                  <div className="text-[11px] text-slate-400 print:text-slate-600">{formatNumber(result.totalAreaSqM, 2)} m²</div>
                </div>
              </div>

              {/* Net vs Waste vs Billed Separation */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-700/80 print:border-slate-300 text-xs">
                <div className="bg-slate-800/90 print:bg-slate-50 rounded-lg p-2.5 border border-slate-700 print:border-slate-300">
                  <span className="text-[11px] text-slate-300 print:text-slate-600 block">Net Volume</span>
                  <span className="text-sm font-bold text-white print:text-slate-900 font-mono-numbers">
                    {formatNumber(result.netCuYd, 2)} yd³
                  </span>
                  <span className="text-[11px] text-slate-400 print:text-slate-600 block font-mono-numbers">
                    {formatNumber(result.netCuFt, 2)} ft³
                  </span>
                </div>
                <div className="bg-slate-800/90 print:bg-slate-50 rounded-lg p-2.5 border border-slate-700 print:border-slate-300">
                  <span className="text-[11px] text-slate-300 print:text-slate-600 block">+{result.wastePercent}% Waste</span>
                  <span className="text-sm font-bold text-white print:text-slate-900 font-mono-numbers">
                    +{formatNumber(result.wasteCuYd, 2)} yd³
                  </span>
                  <span className="text-[11px] text-slate-400 print:text-slate-600 block font-mono-numbers">
                    +{formatNumber(result.wasteCuFt, 2)} ft³
                  </span>
                </div>
                <div className="bg-emerald-950/90 print:bg-emerald-50 rounded-lg p-2.5 border border-emerald-500/40 print:border-emerald-700">
                  <span className="text-[11px] text-emerald-300 print:text-emerald-800 block">Supplier Billed</span>
                  <span className="text-sm font-bold text-white print:text-slate-900 font-mono-numbers">
                    {formatNumber(result.billedCuYd, 2)} yd³
                  </span>
                  <span className="text-[11px] text-emerald-300 print:text-emerald-800 block">
                    {result.minimumOrderApplied && result.supplierRoundingApplied
                      ? 'Min + rounded'
                      : result.minimumOrderApplied
                        ? 'Min order'
                        : result.supplierRoundingApplied
                          ? 'Rounded up'
                          : 'Exact'}
                  </span>
                </div>
              </div>

              {(result.shortLoadApplied || result.totalThickenedEdgeCuFt > 0) && (
                <div className="text-[11px] text-slate-200 print:text-slate-800 space-y-1">
                  {result.totalThickenedEdgeCuFt > 0 && (
                    <div>
                      Includes{' '}
                      <strong className="text-white print:text-slate-900 font-mono-numbers">
                        {formatNumber(result.totalThickenedEdgeCuFt, 2)} ft³
                      </strong>{' '}
                      thickened edge volume below slab soffit (no overlap).
                    </div>
                  )}
                  {result.shortLoadApplied && (
                    <div className="text-amber-300 print:text-amber-900 font-semibold">
                      Below {state.supplier.shortLoadThresholdYards} yd³ short-load threshold — check supplier fee.
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-700/80 no-print">
                <Button
                  type="button"
                  size="sm"
                  disabled={!result.valid}
                  onClick={handleSave}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex-1"
                >
                  {savedNotice ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Bookmark className="w-3.5 h-3.5 mr-1.5" />}
                  {savedNotice ? 'Saved' : 'Save Project'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700 text-xs font-semibold"
                >
                  {copiedNotice === 'copied' ? (
                    <Check className="w-3.5 h-3.5 mr-1" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 mr-1" />
                  )}
                  {copiedNotice === 'copied'
                    ? 'Copied'
                    : copiedNotice === 'failed'
                      ? 'Copy blocked'
                      : 'Copy'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => window.print()}
                  className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700 text-xs font-semibold"
                >
                  <Printer className="w-3.5 h-3.5 mr-1" />
                  Print
                </Button>
              </div>
            </Card>

            {/* Bag Count & Weights Card */}
            <Card className="print-card p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-bold text-slate-900">Bagged Concrete &amp; Weight</h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-600">{result.bags.bagLabel}</span>
              </div>

              {result.bags.available && result.bags.bagCount !== null ? (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-baseline justify-between gap-2 bg-slate-50 rounded-lg p-3 border border-slate-200">
                    <div>
                      <span className="text-2xl font-black text-slate-900 font-mono-numbers">
                        {result.bags.bagCount}
                      </span>{' '}
                      <span className="text-xs font-bold text-slate-700">whole bags</span>
                      <div className="text-[11px] text-slate-600 mt-0.5 font-mono-numbers">
                        Exact: {formatNumber(result.bags.exactBags ?? 0, 2)} bags @ {result.bags.yieldCuFtPerBag} ft³/bag
                      </div>
                    </div>
                    <div className="text-right font-mono-numbers">
                      <span className="text-[11px] text-slate-600 block">Est. Leftover</span>
                      <span className="font-bold text-slate-900">
                        {formatNumber(result.bags.leftoverCuFt ?? 0, 2)} ft³
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded bg-slate-50 border border-slate-100">
                      <span className="text-slate-600 block">Dry Bag Mass</span>
                      <span className="font-bold text-slate-900 font-mono-numbers">
                        {result.bags.dryBagWeightLbs !== null
                          ? `${formatNumber(result.bags.dryBagWeightLbs, 0)} lb (${formatNumber(result.bags.dryBagWeightKg ?? 0, 0)} kg)`
                          : 'Enter bag weight'}
                      </span>
                    </div>
                    <div className="p-2 rounded bg-slate-50 border border-slate-100">
                      <span className="text-slate-600 block">Wet Poured Weight</span>
                      <span className="font-bold text-slate-900 font-mono-numbers">
                        {formatNumber(result.wetOrderWeightLbs, 0)} lb ({formatNumber(result.wetOrderWeightTons, 2)} tons)
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  {result.bags.unavailableReason}
                </p>
              )}
            </Card>

            {/* Ready-Mix vs Bagged Comparison */}
            <Card className="print-card p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-bold text-slate-900">Bagged vs. Ready-Mix Comparison</h3>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Concrete material + delivery only (excludes mixing labor &amp; tax).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div
                  className={`p-3 rounded-lg border ${
                    result.procurement.lowerOption === 'bagged'
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="text-[11px] font-bold text-slate-700 block">Bagged Total</span>
                  <span className="text-base font-black text-slate-900 font-mono-numbers">
                    {result.procurement.baggedTotalCost !== null
                      ? fmtCurrency(result.procurement.baggedTotalCost)
                      : 'Enter price'}
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    {result.bags.bagCount !== null ? `${result.bags.bagCount} bags` : 'Yield needed'}
                  </span>
                </div>
                <div
                  className={`p-3 rounded-lg border ${
                    result.procurement.lowerOption === 'ready_mix'
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="text-[11px] font-bold text-slate-700 block">Ready-Mix Total</span>
                  <span className="text-base font-black text-slate-900 font-mono-numbers">
                    {result.procurement.readyMixTotalCost !== null
                      ? fmtCurrency(result.procurement.readyMixTotalCost)
                      : 'Enter price'}
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    {formatNumber(result.billedCuYd, 2)} yd³ billed
                  </span>
                </div>
              </div>

              {result.procurement.comparable && result.procurement.lowerOption && (
                <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {result.procurement.lowerOption === 'tie'
                    ? 'Bagged and ready-mix landed costs are equal.'
                    : `${result.procurement.lowerOption === 'bagged' ? 'Bagged concrete' : 'Ready-mix'} is lower by ${fmtCurrency(result.procurement.savingsAmount ?? 0)} (excluding mixing labor).`}
                </p>
              )}
              {result.procurement.readyMixFeeNote && (
                <p className="text-[11px] text-slate-600">{result.procurement.readyMixFeeNote}</p>
              )}
            </Card>

            {/* Per-Pad Breakdown Table (when multiple pads or thickened edge) */}
            {(result.padResults.length > 1 || result.totalThickenedEdgeCuFt > 0) && (
              <Card className="print-card p-4 bg-white border border-slate-200 shadow-2xs space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Per-Pad Breakdown
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <caption className="sr-only">Per-pad dimensions, quantity, and net concrete volume</caption>
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600">
                        <th scope="col" className="py-1.5 pr-2 font-semibold">Pad</th>
                        <th scope="col" className="py-1.5 px-2 font-semibold text-right">Qty</th>
                        <th scope="col" className="py-1.5 px-2 font-semibold text-right">Area</th>
                        <th scope="col" className="py-1.5 pl-2 font-semibold text-right">Net ft³</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-numbers">
                      {result.padResults.map((p) => (
                        <tr key={p.id}>
                          <td className="py-1.5 pr-2 font-sans font-semibold text-slate-900">{p.name}</td>
                          <td className="py-1.5 px-2 text-right text-slate-700">{p.quantity}</td>
                          <td className="py-1.5 px-2 text-right text-slate-700">{formatNumber(p.totalAreaSqFt, 1)} ft²</td>
                          <td className="py-1.5 pl-2 text-right font-bold text-slate-900">{formatNumber(p.totalNetCuFt, 2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Site Prep Quantities & Cost Breakdown */}
            <Card className="print-card p-4 sm:p-5 bg-white border border-slate-200 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Site Prep Quantities &amp; Budget</h3>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs border-b border-slate-100 pb-3">
                <div>
                  <dt className="text-slate-600">Formwork Perimeter</dt>
                  <dd className="font-bold text-slate-900 font-mono-numbers">
                    {formatNumber(result.sitePrep.formworkLinFt, 1)} lin ft
                    {result.sitePrep.formworkIsOverridden ? ' (override)' : ''}
                  </dd>
                </div>
                {result.sitePrep.baseEnabled && (
                  <div>
                    <dt className="text-slate-600">Sub-Base (Loose Order)</dt>
                    <dd className="font-bold text-slate-900 font-mono-numbers">
                      {formatNumber(result.sitePrep.baseLooseOrderCuYd, 2)} yd³ ({formatNumber(result.sitePrep.baseEstimatedTons, 2)} t)
                    </dd>
                  </div>
                )}
                {result.sitePrep.excavationEnabled && (
                  <div>
                    <dt className="text-slate-600">Excavation / Disposal</dt>
                    <dd className="font-bold text-slate-900 font-mono-numbers">
                      {formatNumber(result.sitePrep.excavationBankCuYd, 2)} / {formatNumber(result.sitePrep.disposalLooseCuYd, 2)} yd³
                    </dd>
                  </div>
                )}
                {result.sitePrep.vaporBarrierEnabled && (
                  <div>
                    <dt className="text-slate-600">Vapor Barrier</dt>
                    <dd className="font-bold text-slate-900 font-mono-numbers">
                      {formatNumber(result.sitePrep.vaporBarrierSqFt, 0)} sq ft
                    </dd>
                  </div>
                )}
                {result.sitePrep.anchorBoltsEnabled && result.sitePrep.anchorBoltCount > 0 && (
                  <div>
                    <dt className="text-slate-600">Anchor Bolts (Manual)</dt>
                    <dd className="font-bold text-slate-900 font-mono-numbers">
                      {result.sitePrep.anchorBoltCount} ea
                    </dd>
                  </div>
                )}
              </dl>

              {result.costs.hasAnyPrice ? (
                <div className="space-y-3 text-xs">
                  {result.costs.pricingMode === 'itemized' && (
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-600 block">Material-Only</span>
                        <span className="font-bold text-slate-900 font-mono-numbers">
                          {result.costs.materialOnlyTotal !== null
                            ? fmtCurrency(result.costs.materialOnlyTotal)
                            : '—'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-600 block">Delivered</span>
                        <span className="font-bold text-slate-900 font-mono-numbers">
                          {result.costs.deliveredMaterialTotal !== null
                            ? fmtCurrency(result.costs.deliveredMaterialTotal)
                            : '—'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                        <span className="text-[11px] text-emerald-800 block">Total</span>
                        <span className="font-black text-emerald-950 font-mono-numbers">
                          {result.costs.installedTotal !== null
                            ? fmtCurrency(result.costs.installedTotal)
                            : '—'}
                        </span>
                      </div>
                    </div>
                  )}

                  {result.costs.pricingMode === 'turnkey' && result.costs.installedTotal !== null && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-bold text-emerald-800 block">All-In Turnkey Total</span>
                        <span className="text-lg font-black text-emerald-950 font-mono-numbers">
                          {fmtCurrency(result.costs.installedTotal)}
                        </span>
                      </div>
                      {result.costs.installedCostPerSqFt !== null && (
                        <span className="text-xs font-bold text-emerald-900 font-mono-numbers">
                          {fmtCurrency(result.costs.installedCostPerSqFt)}/sq ft
                        </span>
                      )}
                    </div>
                  )}

                  <ul className="divide-y divide-slate-100">
                    {result.costs.lineItems.map((item) => (
                      <li key={item.key} className="py-1.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 block truncate">{item.label}</span>
                          <span className="text-[11px] text-slate-600">
                            {item.quantityLabel} · {item.unitRateLabel}
                          </span>
                        </div>
                        <span className="font-bold text-slate-900 font-mono-numbers shrink-0">
                          {fmtCurrency(item.amount)}
                        </span>
                      </li>
                    ))}
                    {result.costs.taxAmount !== null && (
                      <li className="py-1.5 flex items-center justify-between">
                        <span className="text-slate-700">
                          Sales Tax ({state.costs.salesTaxPercent}% on{' '}
                          {state.costs.pricingMode === 'turnkey' ? 'quote' : 'materials'})
                        </span>
                        <span className="font-semibold font-mono-numbers">{fmtCurrency(result.costs.taxAmount)}</span>
                      </li>
                    )}
                    {result.costs.contingencyAmount !== null && (
                      <li className="py-1.5 flex items-center justify-between">
                        <span className="text-slate-700">Contingency ({state.costs.contingencyPercent}%)</span>
                        <span className="font-semibold font-mono-numbers">
                          {fmtCurrency(result.costs.contingencyAmount)}
                        </span>
                      </li>
                    )}
                  </ul>

                  <p className="text-[11px] text-slate-600">
                    Scope: {result.costs.scopeLabel}
                    {result.costs.installedCostPerSqFt !== null && result.costs.pricingMode === 'itemized'
                      ? ` (${fmtCurrency(result.costs.installedCostPerSqFt)}/sq ft)`
                      : ''}
                    .
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Quantity-only mode — no local prices fabricated. Enter supplier quotes above or in Project Prep &amp; Budget to estimate costs.
                </p>
              )}

              {result.costs.missingPriceKeys.length > 0 && (
                <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <strong className="text-slate-800">Unpriced / excluded:</strong>{' '}
                  {result.costs.missingPriceKeys
                    .map((k) => MISSING_PRICE_LABELS[k] ?? k)
                    .join(', ')}
                  .
                </div>
              )}
            </Card>

            {/* Non-Engineering Scope Notice */}
            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Scope Boundary:</strong> This calculator estimates material quantities and optional user-entered budgets for small non-engineered equipment and utility pads. It is <strong>not</strong> a structural isolated pad footing or foundation design tool and does not verify soil bearing capacity, punching shear, frost depth, reinforcement sizing, wind/vibration resistance, anchor embedment, or code compliance. Consult project drawings and a qualified professional for structural foundations.
            </div>
          </div>
        </div>
      </Tabs>
    </div>
  );
}
