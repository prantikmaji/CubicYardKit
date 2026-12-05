import React, { useId, useState } from 'react';
import { formatNumber } from '../../lib/calc/units';
import type {
  PatioUnit,
  PatioAreaUnit,
  PatioScope,
  PatioShape,
  PatioFinishId,
  PatioBagSize,
  GravelBaseRateUnit,
  PatioSectionInput,
  PatioCutoutInput,
  PatioContractorQuoteInput,
  PatioQuoteInclusions,
} from '../../lib/calc/concrete-patio-cost';
import {
  PATIO_BAG_YIELDS_CU_FT,
  PATIO_FINISH_PROFILES,
  PATIO_BENCHMARK_PROVENANCE,
  DEFAULT_PATIO_BASE_DENSITY_LBS_PER_CY,
  getPatioBenchmarkRates,
  calculateConcretePatio,
  evaluatePatioContractorQuotes,
} from '../../lib/calc/concrete-patio-cost';
import { saveProject } from '../../lib/storage/projects';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { NumericInput } from '../ui/numeric-input';
import {
  AlertCircle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  DollarSign,
  Info,
  Layers,
  Package,
  PlusCircle,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

type ActiveTab = 'quick' | 'detailed' | 'quotes';

const LENGTH_UNIT_OPTIONS: { value: PatioUnit; label: string }[] = [
  { value: 'feet', label: 'ft' },
  { value: 'inches', label: 'in' },
  { value: 'yards', label: 'yd' },
  { value: 'meters', label: 'm' },
  { value: 'centimeters', label: 'cm' },
];

const AREA_UNIT_OPTIONS: { value: PatioAreaUnit; label: string }[] = [
  { value: 'sq_ft', label: 'sq ft' },
  { value: 'sq_yd', label: 'sq yd' },
  { value: 'sq_m', label: 'sq m' },
];

const SCOPE_OPTIONS: { id: PatioScope; label: string; short: string }[] = [
  { id: 'new', label: 'New Patio', short: 'Fresh pour' },
  { id: 'replacement', label: 'Replacement', short: 'Demo + haul' },
  { id: 'extension', label: 'Extension', short: 'Add-on slab' },
  { id: 'resurfacing', label: 'Resurfacing', short: 'Surface overlay' },
];

const THICKNESS_PRESETS = [4, 5, 6];
const WASTE_PRESETS = [0, 5, 10, 15];

const QUOTE_INCLUSION_OPTIONS: { key: keyof PatioQuoteInclusions; label: string }[] = [
  { key: 'demolition', label: 'Old patio demo & haul' },
  { key: 'excavationAndBase', label: 'Excavation & gravel base' },
  { key: 'rebar', label: 'Rebar / wire mesh' },
  { key: 'finishAndColor', label: 'Finish, color & stamp' },
  { key: 'sealer', label: 'Curing & sealer coat' },
  { key: 'cleanupAndPermits', label: 'Permits & cleanup' },
  { key: 'salesTax', label: 'Sales tax included' },
];

const MISSING_KEY_LABELS: Record<string, string> = {
  concrete: 'Ready-mix concrete ($/yd³)',
  delivery: 'Transit mixer delivery ($)',
  labor: 'Placement labor ($/sq ft)',
  finish: 'Surface finish tooling ($/sq ft)',
  demolition: 'Existing patio demolition ($/sq ft)',
  disposal: 'Concrete debris disposal ($/sq ft)',
  gravelBase: 'Aggregate sub-base rate',
  surfacePrep: 'Overlay surface preparation ($/sq ft)',
  overlayMaterial: 'Resurfacer overlay product rate',
  turnkeyContract: 'Contractor All-In Package ($/sq ft)',
};

function makeSection(id: string, label = 'Main Patio Slab'): PatioSectionInput {
  return {
    id,
    label,
    shape: 'rectangle',
    length: 16,
    lengthUnit: 'feet',
    width: 12,
    widthUnit: 'feet',
    diameter: 14,
    diameterUnit: 'feet',
    knownArea: 192,
    knownAreaUnit: 'sq_ft',
    knownPerimeter: 0,
    knownPerimeterUnit: 'feet',
    unformedEdgeLength: 0,
    unformedEdgeUnit: 'feet',
  };
}

function makeCutout(id: string, label = 'Fire Pit / Planter Cutout'): PatioCutoutInput {
  return {
    id,
    label,
    shape: 'circle',
    length: 4,
    lengthUnit: 'feet',
    width: 4,
    widthUnit: 'feet',
    diameter: 4,
    diameterUnit: 'feet',
    knownArea: 16,
    knownAreaUnit: 'sq_ft',
    addsInternalFormwork: true,
  };
}

function makeDefaultQuotes(): PatioContractorQuoteInput[] {
  return [
    {
      id: 'q-1',
      contractorName: 'Contractor Bid A',
      quotedTotal: 0,
      missingScopeAllowance: 0,
      inclusions: {
        demolition: false,
        excavationAndBase: true,
        rebar: true,
        finishAndColor: true,
        sealer: false,
        cleanupAndPermits: true,
        salesTax: false,
      },
      notes: '',
    },
    {
      id: 'q-2',
      contractorName: 'Contractor Bid B',
      quotedTotal: 0,
      missingScopeAllowance: 0,
      inclusions: {
        demolition: true,
        excavationAndBase: true,
        rebar: true,
        finishAndColor: true,
        sealer: true,
        cleanupAndPermits: true,
        salesTax: true,
      },
      notes: '',
    },
  ];
}

interface RateInputRowProps {
  id: string;
  label: string;
  unitHint: string;
  value: number | null;
  onChange: (val: number | null) => void;
  placeholder?: string;
  step?: string;
  maxVal?: number;
}

function RateInputRow({
  id,
  label,
  unitHint,
  value,
  onChange,
  placeholder = '0.00',
  step = '0.25',
  maxVal,
}: RateInputRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold text-slate-700">
          {label}
        </Label>
        <span className="text-[11px] font-medium text-slate-600">{unitHint}</span>
      </div>
      <NumericInput
        id={id}
        minVal={0}
        maxVal={maxVal}
        step={step}
        placeholder={placeholder}
        value={value}
        onNullableChange={onChange}
        className="w-full"
      />
    </div>
  );
}

const SELECT_CLS =
  'min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-xs font-medium text-slate-900 shadow-2xs focus-visible:outline-none focus-visible:border-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-600/20';

export default function ConcretePatioCostCalculator() {
  const uid = useId();
  const [tab, setTab] = useState<ActiveTab>('quick');
  const [scope, setScope] = useState<PatioScope>('new');
  const [finish, setFinish] = useState<PatioFinishId>('broom');
  const [scopeNotice, setScopeNotice] = useState<string>('');

  // Geometry state (preserved across scope changes)
  const [sections, setSections] = useState<PatioSectionInput[]>([
    makeSection('sec-1', 'Main Patio Slab'),
  ]);
  const [cutouts, setCutouts] = useState<PatioCutoutInput[]>([]);
  const [sharedInternalEdgeFt, setSharedInternalEdgeFt] = useState<number>(0);
  const [overrideExposedPerimeterFt, setOverrideExposedPerimeterFt] = useState<number | null>(null);

  // Pour thickness & ordering rules
  const [thicknessInches, setThicknessInches] = useState<number>(4);
  const [wastePercent, setWastePercent] = useState<number>(10);
  const [minOrderYards, setMinOrderYards] = useState<number>(1);
  const [orderIncrementYards, setOrderIncrementYards] = useState<number>(0.25);
  const [shortLoadThresholdYards, setShortLoadThresholdYards] = useState<number>(4);

  // Sub-base aggregate & extension tie-in
  const [baseDepthInches, setBaseDepthInches] = useState<number | null>(4);
  const [baseCompactionPercent, setBaseCompactionPercent] = useState<number | null>(15);
  const [tieInLengthFt, setTieInLengthFt] = useState<number | null>(16);

  // Resurfacing / overlay parameters (isolated from slab pours)
  const [overlayThicknessInches, setOverlayThicknessInches] = useState<number>(0.25);
  const [overlayCoverageSqFtPerBag, setOverlayCoverageSqFtPerBag] = useState<number | null>(40);
  const [overlayWastePercent, setOverlayWastePercent] = useState<number>(5);

  // Bagged concrete selection
  const [bagSize, setBagSize] = useState<PatioBagSize>('80lb');
  const [pricePerBag, setPricePerBag] = useState<number | null>(null);
  const [bagDeliveryFee, setBagDeliveryFee] = useState<number | null>(null);

  // User-entered cost rates (start blank / null — no hidden fabricated prices)
  const [pricingMode, setPricingMode] = useState<'itemized' | 'turnkey'>('itemized');
  const [turnkeyRatePerSqFt, setTurnkeyRatePerSqFt] = useState<number | null>(null);
  const [ratesSourceMode, setRatesSourceMode] = useState<'none' | 'user' | 'benchmark'>('none');
  const [pricePerCubicYard, setPricePerCubicYard] = useState<number | null>(null);
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [shortLoadFee, setShortLoadFee] = useState<number | null>(null);
  const [excavationCostPerSqFt, setExcavationCostPerSqFt] = useState<number | null>(null);
  const [demolitionCostPerSqFt, setDemolitionCostPerSqFt] = useState<number | null>(null);
  const [disposalCostPerSqFt, setDisposalCostPerSqFt] = useState<number | null>(null);
  const [tieInCostPerLinFt, setTieInCostPerLinFt] = useState<number | null>(null);
  const [gravelBaseRate, setGravelBaseRate] = useState<number | null>(null);
  const [gravelBaseRateUnit, setGravelBaseRateUnit] = useState<GravelBaseRateUnit>('per_sq_ft');
  const [formworkCostPerLinFt, setFormworkCostPerLinFt] = useState<number | null>(null);
  const [rebarCostPerSqFt, setRebarCostPerSqFt] = useState<number | null>(null);
  const [vaporBarrierCostPerSqFt, setVaporBarrierCostPerSqFt] = useState<number | null>(null);
  const [laborCostPerSqFt, setLaborCostPerSqFt] = useState<number | null>(null);
  const [finishCostPerSqFt, setFinishCostPerSqFt] = useState<number | null>(null);
  const [integralColorCostPerCuYd, setIntegralColorCostPerCuYd] = useState<number | null>(null);
  const [stampReleaseCostPerSqFt, setStampReleaseCostPerSqFt] = useState<number | null>(null);
  const [stampMatRentalFee, setStampMatRentalFee] = useState<number | null>(null);
  const [controlJointLinFt, setControlJointLinFt] = useState<number | null>(null);
  const [controlJointCostPerLinFt, setControlJointCostPerLinFt] = useState<number | null>(null);
  const [sealingCostPerSqFt, setSealingCostPerSqFt] = useState<number | null>(null);
  const [pumpFee, setPumpFee] = useState<number | null>(null);
  const [accessSurchargeFee, setAccessSurchargeFee] = useState<number | null>(null);
  const [permitFee, setPermitFee] = useState<number | null>(null);
  const [otherCost, setOtherCost] = useState<number | null>(null);

  // Resurfacing-specific rates
  const [surfacePrepCostPerSqFt, setSurfacePrepCostPerSqFt] = useState<number | null>(null);
  const [overlayMaterialCostPerSqFt, setOverlayMaterialCostPerSqFt] = useState<number | null>(null);
  const [pricePerOverlayBag, setPricePerOverlayBag] = useState<number | null>(null);

  // Taxes, contingency, DIY comparison & Contractor quotes
  const [taxPercent, setTaxPercent] = useState<number | null>(null);
  const [contingencyPercent, setContingencyPercent] = useState<number | null>(null);
  const [contractorTurnkeyPrice, setContractorTurnkeyPrice] = useState<number | null>(null);
  const [quotes, setQuotes] = useState<PatioContractorQuoteInput[]>(makeDefaultQuotes);

  const [actionMessage, setActionMessage] = useState<string>('');

  const result = calculateConcretePatio({
    scope,
    finish,
    pricingMode,
    turnkeyRatePerSqFt,
    rateOrigin: ratesSourceMode === 'benchmark' ? 'benchmark' : 'user_entered',
    sections,
    cutouts,
    sharedInternalEdgeFt: sections.length > 1 ? sharedInternalEdgeFt : 0,
    overrideExposedPerimeterFt,
    thicknessInches,
    wastePercent,
    minOrderYards,
    orderIncrementYards,
    shortLoadThresholdYards,
    baseDepthInches,
    baseCompactionPercent,
    baseDensityLbsPerCuYd: DEFAULT_PATIO_BASE_DENSITY_LBS_PER_CY,
    overlayThicknessInches,
    overlayCoverageSqFtPerBag,
    overlayWastePercent,
    tieInLengthFt,
    bagSize,
    pricePerBag,
    bagDeliveryFee,
    pricePerCubicYard,
    deliveryFee,
    shortLoadFee,
    excavationCostPerSqFt,
    demolitionCostPerSqFt,
    disposalCostPerSqFt,
    tieInCostPerLinFt,
    gravelBaseRate,
    gravelBaseRateUnit,
    formworkCostPerLinFt,
    rebarCostPerSqFt,
    vaporBarrierCostPerSqFt,
    laborCostPerSqFt,
    finishCostPerSqFt,
    integralColorCostPerCuYd,
    stampReleaseCostPerSqFt,
    stampMatRentalFee,
    controlJointLinFt,
    controlJointCostPerLinFt,
    sealingCostPerSqFt,
    pumpFee,
    accessSurchargeFee,
    permitFee,
    otherCost,
    surfacePrepCostPerSqFt,
    overlayMaterialCostPerSqFt,
    pricePerOverlayBag,
    taxPercent,
    contingencyPercent,
    contractorTurnkeyPrice,
  });

  const evaluatedQuotes = evaluatePatioContractorQuotes(
    quotes,
    result.netAreaSqFt,
    scope === 'replacement'
  );

  const finishProfile = PATIO_FINISH_PROFILES[finish];

  const markUserRateEdit = (setter: (v: number | null) => void) => (val: number | null) => {
    setter(val);
    setRatesSourceMode((prev) => (prev === 'benchmark' ? 'user' : val !== null ? 'user' : prev));
  };

  const handleScopeChange = (nextScope: PatioScope) => {
    if (nextScope === scope) return;
    if (nextScope === 'resurfacing') {
      setScopeNotice(
        'Switched to Resurfacing / Overlay mode: ready-mix slab volume is paused while preserving your dimensions and thickness.'
      );
    } else if (scope === 'resurfacing') {
      setScopeNotice(
        'Switched back to full-depth pour calculations with your preserved patio dimensions and thickness.'
      );
    } else if (nextScope === 'replacement') {
      setScopeNotice(
        'Replacement scope active: old patio demolition and haul-away cost lines are now enabled.'
      );
    } else if (nextScope === 'extension') {
      setScopeNotice(
        'Extension scope active: only the added patio area and optional dowel tie-in length are priced.'
      );
    } else {
      setScopeNotice('');
    }
    setScope(nextScope);
  };

  const loadBenchmarkRates = (targetScope = scope, targetFinish = finish) => {
    const sample = getPatioBenchmarkRates(targetScope, targetFinish);
    setPricePerCubicYard(sample.pricePerCubicYard || null);
    setDeliveryFee(sample.deliveryFee || null);
    setShortLoadFee(sample.shortLoadFee || null);
    setExcavationCostPerSqFt(sample.excavationCostPerSqFt);
    setDemolitionCostPerSqFt(sample.demolitionCostPerSqFt);
    setDisposalCostPerSqFt(sample.disposalCostPerSqFt);
    setTieInCostPerLinFt(sample.tieInCostPerLinFt);
    setGravelBaseRate(sample.gravelBaseRate);
    setGravelBaseRateUnit(sample.gravelBaseRateUnit);
    setFormworkCostPerLinFt(sample.formworkCostPerLinFt);
    setRebarCostPerSqFt(sample.rebarCostPerSqFt);
    setLaborCostPerSqFt(sample.laborCostPerSqFt);
    setFinishCostPerSqFt(sample.finishCostPerSqFt);
    setIntegralColorCostPerCuYd(sample.integralColorCostPerCuYd);
    setStampReleaseCostPerSqFt(sample.stampReleaseCostPerSqFt);
    setStampMatRentalFee(sample.stampMatRentalFee);
    setControlJointCostPerLinFt(sample.controlJointCostPerLinFt);
    setSealingCostPerSqFt(sample.sealingCostPerSqFt);
    setSurfacePrepCostPerSqFt(sample.surfacePrepCostPerSqFt);
    setOverlayMaterialCostPerSqFt(sample.overlayMaterialCostPerSqFt);
    setPricePerOverlayBag(sample.pricePerOverlayBag);
    setRatesSourceMode('benchmark');
    setActionMessage('Loaded editable US planning benchmarks.');
    setTimeout(() => setActionMessage(''), 3500);
  };

  const clearAllPrices = () => {
    setPricePerCubicYard(null);
    setDeliveryFee(null);
    setShortLoadFee(null);
    setPricePerBag(null);
    setBagDeliveryFee(null);
    setExcavationCostPerSqFt(null);
    setDemolitionCostPerSqFt(null);
    setDisposalCostPerSqFt(null);
    setTieInCostPerLinFt(null);
    setGravelBaseRate(null);
    setFormworkCostPerLinFt(null);
    setRebarCostPerSqFt(null);
    setVaporBarrierCostPerSqFt(null);
    setLaborCostPerSqFt(null);
    setFinishCostPerSqFt(null);
    setIntegralColorCostPerCuYd(null);
    setStampReleaseCostPerSqFt(null);
    setStampMatRentalFee(null);
    setControlJointCostPerLinFt(null);
    setSealingCostPerSqFt(null);
    setPumpFee(null);
    setAccessSurchargeFee(null);
    setPermitFee(null);
    setOtherCost(null);
    setSurfacePrepCostPerSqFt(null);
    setOverlayMaterialCostPerSqFt(null);
    setPricePerOverlayBag(null);
    setTaxPercent(null);
    setContingencyPercent(null);
    setContractorTurnkeyPrice(null);
    setRatesSourceMode('none');
  };

  const handleReset = () => {
    setScope('new');
    setFinish('broom');
    setScopeNotice('');
    setSections([makeSection('sec-1', 'Main Patio Slab')]);
    setCutouts([]);
    setSharedInternalEdgeFt(0);
    setOverrideExposedPerimeterFt(null);
    setThicknessInches(4);
    setWastePercent(10);
    setMinOrderYards(1);
    setOrderIncrementYards(0.25);
    setShortLoadThresholdYards(4);
    setBaseDepthInches(4);
    setBaseCompactionPercent(15);
    setTieInLengthFt(16);
    setOverlayThicknessInches(0.25);
    setOverlayCoverageSqFtPerBag(40);
    setOverlayWastePercent(5);
    setControlJointLinFt(null);
    setQuotes(makeDefaultQuotes());
    clearAllPrices();
    setActionMessage('Reset to quantity-only defaults.');
    setTimeout(() => setActionMessage(''), 3000);
  };

  const handleSaveProject = () => {
    const label = `Concrete Patio (${SCOPE_OPTIONS.find((s) => s.id === scope)?.label}) — ${formatNumber(result.netAreaSqFt, 0)} sq ft`;
    saveProject({
      id: `concrete-patio-${Date.now()}`,
      name: `${label}${result.hasCostData ? ` · $${formatNumber(result.grandTotal, 0)}` : ''}`,
      projectType: 'concrete-patio',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      inputs: {
        scope,
        finish,
        sections,
        cutouts,
        thicknessInches,
        wastePercent,
      },
      summary: {
        totalCubicYards: scope === 'resurfacing' ? undefined : result.billedCubicYards,
        totalCost: result.hasCostData ? result.grandTotal : undefined,
        primaryDescription:
          scope === 'resurfacing'
            ? `${formatNumber(result.netAreaSqFt, 0)} sq ft resurfacing (${finishProfile.label})${
                result.overlayBagsNeeded > 0 ? ` · ${result.overlayBagsNeeded} overlay bags` : ''
              }`
            : `${formatNumber(result.billedCubicYards, 2)} yd³ billed (${formatNumber(result.netAreaSqFt, 0)} sq ft × ${thicknessInches}", ${finishProfile.label})${
                result.costPerSqFt ? ` · $${formatNumber(result.costPerSqFt, 2)}/sq ft` : ''
              }`,
      },
      billOfMaterials: [
        { item: 'Net Patio Area', quantity: formatNumber(result.netAreaSqFt, 1), unit: 'sq ft' },
        ...(scope === 'resurfacing'
          ? [
              { item: 'Overlay Product Bags', quantity: result.overlayBagsNeeded, unit: 'bags' },
            ]
          : [
              { item: 'Supplier Billed Ready-Mix', quantity: result.billedCubicYards.toFixed(2), unit: 'cu yd' },
              { item: 'Waste-Adjusted Concrete', quantity: result.wasteAdjustedCubicYards.toFixed(2), unit: 'cu yd' },
              { item: 'Net Concrete Volume', quantity: result.netCubicYards.toFixed(2), unit: 'cu yd' },
              { item: `${bagSize} Concrete Bags Alt.`, quantity: result.selectedBagCount, unit: 'bags' },
              ...(result.baseOrderCubicYards > 0
                ? [{ item: 'Crushed Stone Sub-Base', quantity: result.baseEstimatedTons.toFixed(2), unit: 'tons' }]
                : []),
            ]),
        ...result.costLines
          .filter((l) => l.included)
          .map((l) => ({
            item: l.label,
            quantity: formatNumber(l.quantity, l.unit === 'yd³' || l.unit === 'tons' ? 2 : 1),
            unit: l.unit,
            estimatedCost: l.subtotal,
          })),
      ],
    });
    setActionMessage('Saved estimate to My Saved Projects.');
    setTimeout(() => setActionMessage(''), 3000);
  };

  const handleCopySummary = async () => {
    const lines = [
      `Concrete Patio Estimate (${SCOPE_OPTIONS.find((s) => s.id === scope)?.label} · ${finishProfile.label})`,
      `Net Area: ${formatNumber(result.netAreaSqFt, 1)} sq ft (${formatNumber(result.netAreaSqMeters, 1)} m²)`,
      `Exposed Formwork Perimeter: ${formatNumber(result.exposedPerimeterFt, 1)} lin ft`,
      ...(scope === 'resurfacing'
        ? [
            `Overlay Coverage Area (+${overlayWastePercent}% waste): ${formatNumber(result.overlayAdjustedAreaSqFt, 1)} sq ft`,
            `Estimated Overlay Bags (${overlayCoverageSqFtPerBag || 'N/A'} sq ft/bag): ${result.overlayBagsNeeded}`,
          ]
        : [
            `Thickness: ${thicknessInches}" · Waste Allowance: ${wastePercent}%`,
            `Net Concrete: ${formatNumber(result.netCubicYards, 2)} yd³ (${formatNumber(result.netCubicFeet, 1)} ft³)`,
            `Waste-Adjusted Order Target: ${formatNumber(result.wasteAdjustedCubicYards, 2)} yd³`,
            `Supplier Billed Concrete (${orderIncrementYards} yd³ increment, min ${minOrderYards} yd³): ${formatNumber(result.billedCubicYards, 2)} yd³`,
            `Bags Alternative (${bagSize}): ${result.selectedBagCount} bags`,
            result.baseOrderCubicYards > 0
              ? `Sub-Base Aggregate (${baseDepthInches}" depth + ${baseCompactionPercent || 0}% factor): ${formatNumber(result.baseOrderCubicYards, 2)} yd³ (~${formatNumber(result.baseEstimatedTons, 2)} tons)`
              : '',
          ]),
      result.hasCostData
        ? `Estimated Total: $${formatNumber(result.grandTotal, 2)} ($${formatNumber(result.costPerSqFt || 0, 2)}/sq ft)`
        : 'Cost: Quantity-only mode (no unit rates entered)',
      result.missingPriceKeys.length > 0
        ? `Excluded / Unpriced Items: ${result.missingPriceKeys.map((k) => MISSING_KEY_LABELS[k] || k).join(', ')}`
        : '',
      'Note: Preliminary planning estimate only; verify slab thickness, site drainage, and supplier weigh/batch tickets before ordering.',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setActionMessage('Copied patio estimate summary.');
    } catch {
      setActionMessage('Copy failed — use Print Estimate to export.');
    }
    setTimeout(() => setActionMessage(''), 3000);
  };

  const addSection = () => {
    if (sections.length >= 4) return;
    const nextIdx = sections.length + 1;
    setSections([
      ...sections,
      makeSection(`sec-${Date.now()}`, nextIdx === 2 ? 'Dining Extension' : `Zone ${nextIdx}`),
    ]);
  };

  const updateSection = (id: string, patch: Partial<PatioSectionInput>) => {
    setSections(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeSection = (id: string) => {
    if (sections.length <= 1) return;
    setSections(sections.filter((s) => s.id !== id));
  };

  const addCutout = () => {
    if (cutouts.length >= 3) return;
    setCutouts([...cutouts, makeCutout(`cut-${Date.now()}`, `Cutout ${cutouts.length + 1}`)]);
  };

  const updateCutout = (id: string, patch: Partial<PatioCutoutInput>) => {
    setCutouts(cutouts.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeCutout = (id: string) => {
    setCutouts(cutouts.filter((c) => c.id !== id));
  };

  const updateQuote = (id: string, patch: Partial<PatioContractorQuoteInput>) => {
    setQuotes(quotes.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const toggleQuoteInclusion = (id: string, key: keyof PatioQuoteInclusions) => {
    setQuotes(
      quotes.map((q) =>
        q.id === id
          ? { ...q, inclusions: { ...q.inclusions, [key]: !q.inclusions[key] } }
          : q
      )
    );
  };

  return (
    <Card className="overflow-hidden border-slate-200/90 shadow-sm">
      {/* Dark slate summary header bar */}
      <div className="bg-slate-900 text-white px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Concrete Patio Cost Estimator
              </h2>
              <Badge className="text-[11px] py-0 px-2 bg-emerald-700 hover:bg-emerald-700 text-white border-none">
                Finish · Volume · Installed Cost
              </Badge>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Separate net volume, waste, supplier rounding, site prep, and finish pricing
            </p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as ActiveTab)}>
          <TabsList className="bg-slate-800 border-slate-700 text-slate-200">
            <TabsTrigger
              value="quick"
              className="data-[state=active]:bg-emerald-700 data-[state=active]:text-white text-slate-200 font-semibold"
            >
              1. Quick Estimate
            </TabsTrigger>
            <TabsTrigger
              value="detailed"
              className="data-[state=active]:bg-emerald-700 data-[state=active]:text-white text-slate-200 font-semibold"
            >
              2. Detailed Budget
            </TabsTrigger>
            <TabsTrigger
              value="quotes"
              className="data-[state=active]:bg-emerald-700 data-[state=active]:text-white text-slate-200 font-semibold"
            >
              3. Compare Bids
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as ActiveTab)}>
        {/* Main calculator tabs (Quick Estimate & Detailed Budget share results panel) */}
        <div
          className={
            tab === 'quotes'
              ? 'hidden'
              : 'p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8'
          }
        >
            {/* LEFT INPUT PANEL */}
            <div className="lg:col-span-6 space-y-5 no-print">
              {/* Project Scope Selector (<fieldset> radio group for 4 options) */}
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Project Scope
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SCOPE_OPTIONS.map((opt) => {
                    const checked = scope === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center transition-colors focus-within:ring-2 focus-within:ring-emerald-600 ${
                          checked
                            ? 'bg-emerald-700 border-emerald-700 text-white shadow-2xs'
                            : 'bg-white border-slate-300 text-slate-800 hover:border-emerald-600'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`${uid}-scope`}
                          value={opt.id}
                          checked={checked}
                          onChange={() => handleScopeChange(opt.id)}
                          className="sr-only"
                        />
                        <span className="text-xs font-bold block">{opt.label}</span>
                        <span
                          className={`text-[11px] block mt-0.5 ${
                            checked ? 'text-emerald-100' : 'text-slate-600'
                          }`}
                        >
                          {opt.short}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {scopeNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2"
                >
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{scopeNotice}</span>
                </div>
              )}

              {/* Surface Finish Selector (6 options -> <select>) */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <Label htmlFor={`${uid}-finish`} className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Surface Finish Specification
                </Label>
                <select
                  id={`${uid}-finish`}
                  value={finish}
                  onChange={(e) => setFinish(e.target.value as PatioFinishId)}
                  className={`${SELECT_CLS} w-full`}
                >
                  {Object.values(PATIO_FINISH_PROFILES).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {finishProfile.shortNote} Finish changes cost only via explicit finish/color rates you enter or load—no hidden multipliers.
                </p>
              </div>

              <TabsContent value="quick" className="mt-0 space-y-5">
                {/* Patio Sections */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Patio Shape &amp; Dimensions
                    </h3>
                    {sections.length < 4 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addSection}
                        className="h-8 text-xs px-2.5 border-emerald-300 text-emerald-800 hover:bg-emerald-50 gap-1"
                      >
                        <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Add Section
                      </Button>
                    )}
                  </div>

                  {/* Quick Standard Patio Size Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-600 mr-1">Common sizes:</span>
                    {[
                      { l: 10, w: 10, label: "10'×10'" },
                      { l: 12, w: 16, label: "12'×16'" },
                      { l: 16, w: 20, label: "16'×20'" },
                      { l: 20, w: 20, label: "20'×20'" },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setSections([
                            {
                              ...makeSection('sec-1', `Patio ${preset.label}`),
                              length: preset.l,
                              width: preset.w,
                            },
                          ])
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold font-mono-numbers rounded-md border border-slate-300 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-800 transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor={`${uid}-sec-label-${sec.id}`} className="sr-only">
                          Section {idx + 1} name
                        </label>
                        <input
                          id={`${uid}-sec-label-${sec.id}`}
                          type="text"
                          value={sec.label}
                          onChange={(e) => updateSection(sec.id, { label: e.target.value })}
                          className="min-h-9 px-2 py-1 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-md w-44"
                        />
                        <div className="flex items-center gap-2">
                          <label htmlFor={`${uid}-sec-shape-${sec.id}`} className="sr-only">
                            Shape for {sec.label}
                          </label>
                          <select
                            id={`${uid}-sec-shape-${sec.id}`}
                            value={sec.shape}
                            onChange={(e) =>
                              updateSection(sec.id, { shape: e.target.value as PatioShape })
                            }
                            className={SELECT_CLS}
                          >
                            <option value="rectangle">Rectangle</option>
                            <option value="circle">Circle / Round</option>
                            <option value="known_area">Known Area</option>
                          </select>
                          {sections.length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Remove ${sec.label}`}
                              onClick={() => removeSection(sec.id)}
                              className="h-9 px-2 text-red-700 border-red-200 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                      </div>

                      {sec.shape === 'rectangle' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor={`${uid}-len-${sec.id}`} className="text-xs font-semibold text-slate-700">
                              Length
                            </Label>
                            <div className="flex gap-1.5">
                              <NumericInput
                                id={`${uid}-len-${sec.id}`}
                                step="any"
                                minVal={0}
                                value={sec.length ?? 0}
                                onNumberChange={(val) => updateSection(sec.id, { length: val })}
                                className="w-full"
                              />
                              <select
                                aria-label={`${sec.label} length unit`}
                                value={sec.lengthUnit ?? 'feet'}
                                onChange={(e) =>
                                  updateSection(sec.id, { lengthUnit: e.target.value as PatioUnit })
                                }
                                className={SELECT_CLS}
                              >
                                {LENGTH_UNIT_OPTIONS.map((u) => (
                                  <option key={u.value} value={u.value}>
                                    {u.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <Label htmlFor={`${uid}-wid-${sec.id}`} className="text-xs font-semibold text-slate-700">
                              Width
                            </Label>
                            <div className="flex gap-1.5">
                              <NumericInput
                                id={`${uid}-wid-${sec.id}`}
                                step="any"
                                minVal={0}
                                value={sec.width ?? 0}
                                onNumberChange={(val) => updateSection(sec.id, { width: val })}
                                className="w-full"
                              />
                              <select
                                aria-label={`${sec.label} width unit`}
                                value={sec.widthUnit ?? 'feet'}
                                onChange={(e) =>
                                  updateSection(sec.id, { widthUnit: e.target.value as PatioUnit })
                                }
                                className={SELECT_CLS}
                              >
                                {LENGTH_UNIT_OPTIONS.map((u) => (
                                  <option key={u.value} value={u.value}>
                                    {u.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      )}

                      {sec.shape === 'circle' && (
                        <div className="space-y-1">
                          <Label htmlFor={`${uid}-dia-${sec.id}`} className="text-xs font-semibold text-slate-700">
                            Patio Diameter
                          </Label>
                          <div className="flex gap-1.5">
                            <NumericInput
                              id={`${uid}-dia-${sec.id}`}
                              step="any"
                              minVal={0}
                              value={sec.diameter ?? 0}
                              onNumberChange={(val) => updateSection(sec.id, { diameter: val })}
                              className="w-full"
                            />
                            <select
                              aria-label={`${sec.label} diameter unit`}
                              value={sec.diameterUnit ?? 'feet'}
                              onChange={(e) =>
                                updateSection(sec.id, { diameterUnit: e.target.value as PatioUnit })
                              }
                              className={SELECT_CLS}
                            >
                              {LENGTH_UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>
                                  {u.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      {sec.shape === 'known_area' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor={`${uid}-karea-${sec.id}`} className="text-xs font-semibold text-slate-700">
                              Measured Area
                            </Label>
                            <div className="flex gap-1.5">
                              <NumericInput
                                id={`${uid}-karea-${sec.id}`}
                                step="any"
                                minVal={0}
                                value={sec.knownArea ?? 0}
                                onNumberChange={(val) => updateSection(sec.id, { knownArea: val })}
                                className="w-full"
                              />
                              <select
                                aria-label={`${sec.label} area unit`}
                                value={sec.knownAreaUnit ?? 'sq_ft'}
                                onChange={(e) =>
                                  updateSection(sec.id, {
                                    knownAreaUnit: e.target.value as PatioAreaUnit,
                                  })
                                }
                                className={SELECT_CLS}
                              >
                                {AREA_UNIT_OPTIONS.map((u) => (
                                  <option key={u.value} value={u.value}>
                                    {u.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <Label htmlFor={`${uid}-kperim-${sec.id}`} className="text-xs font-semibold text-slate-700">
                              Measured Perimeter (Optional)
                            </Label>
                            <div className="flex gap-1.5">
                              <NumericInput
                                id={`${uid}-kperim-${sec.id}`}
                                step="any"
                                minVal={0}
                                value={sec.knownPerimeter ?? 0}
                                onNumberChange={(val) =>
                                  updateSection(sec.id, { knownPerimeter: val })
                                }
                                className="w-full"
                              />
                              <select
                                aria-label={`${sec.label} perimeter unit`}
                                value={sec.knownPerimeterUnit ?? 'feet'}
                                onChange={(e) =>
                                  updateSection(sec.id, {
                                    knownPerimeterUnit: e.target.value as PatioUnit,
                                  })
                                }
                                className={SELECT_CLS}
                              >
                                {LENGTH_UNIT_OPTIONS.map((u) => (
                                  <option key={u.value} value={u.value}>
                                    {u.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Unformed / House Wall Edge */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <Label
                          htmlFor={`${uid}-unformed-${sec.id}`}
                          className="text-[11px] font-medium text-slate-600"
                        >
                          Edge flush against house / existing slab (no formwork needed):
                        </Label>
                        <div className="flex items-center gap-1.5">
                          <NumericInput
                            id={`${uid}-unformed-${sec.id}`}
                            step="any"
                            minVal={0}
                            value={sec.unformedEdgeLength ?? 0}
                            onNumberChange={(val) =>
                              updateSection(sec.id, { unformedEdgeLength: val })
                            }
                            className="w-24"
                          />
                          <select
                            aria-label={`${sec.label} unformed edge unit`}
                            value={sec.unformedEdgeUnit ?? 'feet'}
                            onChange={(e) =>
                              updateSection(sec.id, {
                                unformedEdgeUnit: e.target.value as PatioUnit,
                              })
                            }
                            className={SELECT_CLS}
                          >
                            {LENGTH_UNIT_OPTIONS.map((u) => (
                              <option key={u.value} value={u.value}>
                                {u.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}

                  {sections.length > 1 && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
                      <Label htmlFor={`${uid}-shared-edge`} className="text-xs font-semibold text-slate-700">
                        Shared internal edge between poured sections (deducted once):
                      </Label>
                      <div className="flex items-center gap-1.5">
                        <NumericInput
                          id={`${uid}-shared-edge`}
                          minVal={0}
                          step="any"
                          value={sharedInternalEdgeFt}
                          onNumberChange={setSharedInternalEdgeFt}
                          className="w-24"
                        />
                        <span className="text-xs text-slate-600 font-medium">ft</span>
                      </div>
                    </div>
                  )}

                  {/* Cutouts & Openings */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Cutouts / Excluded Openings (Fire Pit, Spa, Columns)
                      </span>
                      {cutouts.length < 3 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addCutout}
                          className="h-8 text-xs px-2.5 border-slate-300 text-slate-700 hover:bg-slate-50 gap-1"
                        >
                          <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Add Cutout
                        </Button>
                      )}
                    </div>

                    {cutouts.map((cut) => (
                      <div
                        key={cut.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">{cut.label}</span>
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`${cut.label} cutout shape`}
                              value={cut.shape}
                              onChange={(e) =>
                                updateCutout(cut.id, { shape: e.target.value as PatioShape })
                              }
                              className={SELECT_CLS}
                            >
                              <option value="circle">Circle</option>
                              <option value="rectangle">Rectangle</option>
                              <option value="known_area">Known Area</option>
                            </select>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Remove ${cut.label}`}
                              onClick={() => removeCutout(cut.id)}
                              className="h-9 px-2 text-red-700 border-red-200 hover:bg-red-50 bg-white"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>

                        {cut.shape === 'circle' && (
                          <div className="flex items-center gap-2">
                            <Label htmlFor={`${uid}-cut-dia-${cut.id}`} className="text-xs text-slate-700">
                              Diameter
                            </Label>
                            <NumericInput
                              id={`${uid}-cut-dia-${cut.id}`}
                              minVal={0}
                              step="any"
                              value={cut.diameter ?? 0}
                              onNumberChange={(val) => updateCutout(cut.id, { diameter: val })}
                              className="w-28"
                            />
                            <span className="text-xs text-slate-600">ft</span>
                          </div>
                        )}

                        {cut.shape === 'rectangle' && (
                          <div className="grid grid-cols-2 gap-2">
                            <div className="flex items-center gap-1.5">
                              <Label htmlFor={`${uid}-cut-l-${cut.id}`} className="text-xs text-slate-700">
                                L (ft)
                              </Label>
                              <NumericInput
                                id={`${uid}-cut-l-${cut.id}`}
                                minVal={0}
                                step="any"
                                value={cut.length ?? 0}
                                onNumberChange={(val) => updateCutout(cut.id, { length: val })}
                                className="w-full"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Label htmlFor={`${uid}-cut-w-${cut.id}`} className="text-xs text-slate-700">
                                W (ft)
                              </Label>
                              <NumericInput
                                id={`${uid}-cut-w-${cut.id}`}
                                minVal={0}
                                step="any"
                                value={cut.width ?? 0}
                                onNumberChange={(val) => updateCutout(cut.id, { width: val })}
                                className="w-full"
                              />
                            </div>
                          </div>
                        )}

                        {cut.shape === 'known_area' && (
                          <div className="flex items-center gap-2">
                            <Label htmlFor={`${uid}-cut-area-${cut.id}`} className="text-xs text-slate-700">
                              Cutout Area (sq ft)
                            </Label>
                            <NumericInput
                              id={`${uid}-cut-area-${cut.id}`}
                              minVal={0}
                              step="any"
                              value={cut.knownArea ?? 0}
                              onNumberChange={(val) => updateCutout(cut.id, { knownArea: val })}
                              className="w-28"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Thickness & Order Allowance */}
                {scope !== 'resurfacing' ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor={`${uid}-thickness`} className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Specified Slab Thickness (in)
                        </Label>
                        <span className="text-[11px] text-slate-600 font-mono-numbers">
                          {formatNumber(thicknessInches * 2.54, 1)} cm
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {THICKNESS_PRESETS.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setThicknessInches(t)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${
                              thicknessInches === t
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-600'
                            }`}
                          >
                            {t}"
                          </button>
                        ))}
                        <NumericInput
                          id={`${uid}-thickness`}
                          minVal={0}
                          maxVal={24}
                          step="0.5"
                          value={thicknessInches}
                          onNumberChange={setThicknessInches}
                          className="w-24"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Enter thickness from your project plans or contractor quote; this tool estimates material volume and does not perform structural design.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                      <div className="space-y-1.5">
                        <Label htmlFor={`${uid}-waste`} className="text-xs font-semibold text-slate-700">
                          Order Waste Allowance (%)
                        </Label>
                        <div className="flex flex-wrap gap-1.5">
                          {WASTE_PRESETS.map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => setWastePercent(w)}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${
                                wastePercent === w
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-slate-50 text-slate-700 border-slate-300'
                              }`}
                            >
                              {w}%
                            </button>
                          ))}
                          <NumericInput
                            id={`${uid}-waste`}
                            minVal={0}
                            maxVal={40}
                            step="1"
                            value={wastePercent}
                            onNumberChange={setWastePercent}
                            className="w-20"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`${uid}-bagsize`} className="text-xs font-semibold text-slate-700">
                          Bag Comparison Product
                        </Label>
                        <select
                          id={`${uid}-bagsize`}
                          value={bagSize}
                          onChange={(e) => setBagSize(e.target.value as PatioBagSize)}
                          className={`${SELECT_CLS} w-full`}
                        >
                          {Object.entries(PATIO_BAG_YIELDS_CU_FT).map(([k, spec]) => (
                            <option key={k} value={k}>
                              {spec.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Resurfacing Parameters */
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Resurfacing / Overlay Specification
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <RateInputRow
                        id={`${uid}-ov-thick`}
                        label="Overlay Depth"
                        unitHint="in"
                        value={overlayThicknessInches}
                        onChange={(v) => setOverlayThicknessInches(v ?? 0)}
                        step="0.0625"
                        placeholder="0.25"
                      />
                      <RateInputRow
                        id={`${uid}-ov-cov`}
                        label="Product Yield"
                        unitHint="sq ft/bag"
                        value={overlayCoverageSqFtPerBag}
                        onChange={setOverlayCoverageSqFtPerBag}
                        step="1"
                        placeholder="40"
                      />
                      <RateInputRow
                        id={`${uid}-ov-waste`}
                        label="Overlay Waste"
                        unitHint="%"
                        value={overlayWastePercent}
                        onChange={(v) => setOverlayWastePercent(v ?? 0)}
                        step="1"
                        maxVal={40}
                        placeholder="5"
                      />
                    </div>
                  </div>
                )}

                {/* Quick Optional Pricing */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      Optional Project Rates
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setPricingMode('itemized')}
                          className={`px-2 py-1 rounded-md transition-colors ${
                            pricingMode === 'itemized'
                              ? 'bg-emerald-700 text-white'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Itemized Rates
                        </button>
                        <button
                          type="button"
                          onClick={() => setPricingMode('turnkey')}
                          className={`px-2 py-1 rounded-md transition-colors ${
                            pricingMode === 'turnkey'
                              ? 'bg-emerald-700 text-white'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          All-In $/sq ft
                        </button>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPricingMode('itemized');
                          loadBenchmarkRates();
                        }}
                        className="h-8 text-xs px-2.5 border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50"
                      >
                        Load US Benchmarks
                      </Button>
                      {ratesSourceMode !== 'none' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setTurnkeyRatePerSqFt(null);
                            clearAllPrices();
                          }}
                          className="h-8 text-xs px-2.5 border-slate-300 bg-white text-slate-700"
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>

                  {pricingMode === 'turnkey' ? (
                    <div className="space-y-2">
                      <RateInputRow
                        id={`${uid}-q-turnkey`}
                        label="Contractor All-In Package Rate"
                        unitHint="$ / sq ft"
                        value={turnkeyRatePerSqFt}
                        onChange={markUserRateEdit(setTurnkeyRatePerSqFt)}
                        placeholder="e.g. 12.50"
                      />
                      <p className="text-[11px] text-slate-600">
                        Itemized concrete, form, base, and finish sub-rates are disabled in All-In mode to prevent duplicate charges.
                      </p>
                    </div>
                  ) : scope !== 'resurfacing' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <RateInputRow
                        id={`${uid}-q-rm`}
                        label="Ready-Mix Concrete"
                        unitHint="$ / yd³"
                        value={pricePerCubicYard}
                        onChange={markUserRateEdit(setPricePerCubicYard)}
                        placeholder="e.g. 160"
                        step="1"
                      />
                      <RateInputRow
                        id={`${uid}-q-labor`}
                        label="Pour Labor"
                        unitHint="$ / sq ft"
                        value={laborCostPerSqFt}
                        onChange={markUserRateEdit(setLaborCostPerSqFt)}
                        placeholder="e.g. 3.75"
                      />
                      <RateInputRow
                        id={`${uid}-q-fin`}
                        label="Finish Tooling"
                        unitHint="$ / sq ft"
                        value={finishCostPerSqFt}
                        onChange={markUserRateEdit(setFinishCostPerSqFt)}
                        placeholder="e.g. 1.50"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <RateInputRow
                        id={`${uid}-q-prep`}
                        label="Surface Prep"
                        unitHint="$ / sq ft"
                        value={surfacePrepCostPerSqFt}
                        onChange={markUserRateEdit(setSurfacePrepCostPerSqFt)}
                        placeholder="e.g. 1.75"
                      />
                      <RateInputRow
                        id={`${uid}-q-ovmat`}
                        label="Overlay Material"
                        unitHint="$ / sq ft"
                        value={overlayMaterialCostPerSqFt}
                        onChange={markUserRateEdit(setOverlayMaterialCostPerSqFt)}
                        placeholder="e.g. 2.25"
                      />
                      <RateInputRow
                        id={`${uid}-q-ovbag`}
                        label="Or Per Bag Price"
                        unitHint="$ / bag"
                        value={pricePerOverlayBag}
                        onChange={markUserRateEdit(setPricePerOverlayBag)}
                        placeholder="Optional"
                      />
                    </div>
                  )}

                  <p className="text-[11px] text-slate-600">
                    Open <strong>Detailed Budget</strong> above for site prep, removal, base stone, reinforcement, stamping, delivery, tax, and DIY vs. pro rates.
                  </p>
                </div>
              </TabsContent>

              {/* DETAILED BUDGET TAB INPUTS */}
              <TabsContent value="detailed" className="mt-0 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Editable Line-Item Rates &amp; Provenance
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => loadBenchmarkRates()}
                        className="h-8 text-xs px-2.5 bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                      >
                        Load US Benchmarks
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearAllPrices}
                        className="h-8 text-xs px-2.5 bg-white border-slate-300 text-slate-700"
                      >
                        Clear Rates
                      </Button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {ratesSourceMode === 'benchmark' ? (
                      <>
                        <strong>Benchmark Planning Values Loaded:</strong>{' '}
                        {PATIO_BENCHMARK_PROVENANCE.source} ({PATIO_BENCHMARK_PROVENANCE.geography}, reviewed {PATIO_BENCHMARK_PROVENANCE.reviewDate}). Replace with local supplier quotes before ordering.
                      </>
                    ) : (
                      'Leave fields blank for any item not yet quoted. Missing rates are flagged cleanly rather than treated as $0.'
                    )}
                  </p>
                </div>

                {scope !== 'resurfacing' && (
                  <>
                    {/* Concrete, Ordering & Bags */}
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        Concrete Ordering &amp; Bagged Rate
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <RateInputRow
                          id={`${uid}-d-rm`}
                          label="Ready-Mix Concrete"
                          unitHint="$ / yd³"
                          value={pricePerCubicYard}
                          onChange={markUserRateEdit(setPricePerCubicYard)}
                          step="1"
                        />
                        <RateInputRow
                          id={`${uid}-d-del`}
                          label="Delivery Fee"
                          unitHint="$ / load"
                          value={deliveryFee}
                          onChange={markUserRateEdit(setDeliveryFee)}
                          step="5"
                        />
                        <RateInputRow
                          id={`${uid}-d-min`}
                          label="Supplier Minimum"
                          unitHint="yd³"
                          value={minOrderYards}
                          onChange={(v) => setMinOrderYards(v ?? 0)}
                          step="0.25"
                        />
                        <RateInputRow
                          id={`${uid}-d-inc`}
                          label="Truck Increment"
                          unitHint="yd³"
                          value={orderIncrementYards}
                          onChange={(v) => setOrderIncrementYards(v ?? 0.25)}
                          step="0.25"
                        />
                        <RateInputRow
                          id={`${uid}-d-slthr`}
                          label="Short-Load Threshold"
                          unitHint="yd³"
                          value={shortLoadThresholdYards}
                          onChange={(v) => setShortLoadThresholdYards(v ?? 0)}
                          step="0.5"
                        />
                        <RateInputRow
                          id={`${uid}-d-slfee`}
                          label="Short-Load Surcharge"
                          unitHint="$"
                          value={shortLoadFee}
                          onChange={markUserRateEdit(setShortLoadFee)}
                          step="5"
                        />
                        <RateInputRow
                          id={`${uid}-d-bagp`}
                          label={`${bagSize} Bag Price (DIY Compare)`}
                          unitHint="$ / bag"
                          value={pricePerBag}
                          onChange={markUserRateEdit(setPricePerBag)}
                          step="0.1"
                        />
                        <RateInputRow
                          id={`${uid}-d-bagd`}
                          label="Pallet / Bag Delivery"
                          unitHint="$"
                          value={bagDeliveryFee}
                          onChange={markUserRateEdit(setBagDeliveryFee)}
                          step="5"
                        />
                      </div>
                    </div>

                    {/* Site Prep, Demo, Base & Formwork */}
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        Site Prep, Base, Formwork &amp; Reinforcement
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <RateInputRow
                          id={`${uid}-d-exc`}
                          label="Excavation & Grading"
                          unitHint="$ / sq ft"
                          value={excavationCostPerSqFt}
                          onChange={markUserRateEdit(setExcavationCostPerSqFt)}
                        />
                        {scope === 'replacement' && (
                          <>
                            <RateInputRow
                              id={`${uid}-d-demo`}
                              label="Old Concrete Demolition"
                              unitHint="$ / sq ft"
                              value={demolitionCostPerSqFt}
                              onChange={markUserRateEdit(setDemolitionCostPerSqFt)}
                            />
                            <RateInputRow
                              id={`${uid}-d-disp`}
                              label="Debris Disposal / Haul"
                              unitHint="$ / sq ft"
                              value={disposalCostPerSqFt}
                              onChange={markUserRateEdit(setDisposalCostPerSqFt)}
                            />
                          </>
                        )}
                        {scope === 'extension' && (
                          <>
                            <RateInputRow
                              id={`${uid}-d-tielen`}
                              label="Tie-In Edge Length"
                              unitHint="lin ft"
                              value={tieInLengthFt}
                              onChange={setTieInLengthFt}
                              step="1"
                            />
                            <RateInputRow
                              id={`${uid}-d-tierate`}
                              label="Dowel / Edge Tie-In Rate"
                              unitHint="$ / lin ft"
                              value={tieInCostPerLinFt}
                              onChange={markUserRateEdit(setTieInCostPerLinFt)}
                            />
                          </>
                        )}
                        <RateInputRow
                          id={`${uid}-d-bdep`}
                          label="Gravel Base Depth"
                          unitHint="in"
                          value={baseDepthInches}
                          onChange={setBaseDepthInches}
                          step="0.5"
                          placeholder="e.g. 4"
                        />
                        <RateInputRow
                          id={`${uid}-d-bcomp`}
                          label="Base Compaction Factor"
                          unitHint="%"
                          value={baseCompactionPercent}
                          onChange={setBaseCompactionPercent}
                          step="1"
                          placeholder="15"
                        />
                        <div className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <Label htmlFor={`${uid}-d-base`} className="text-xs font-semibold text-slate-700">
                              Gravel Base Rate
                            </Label>
                            <select
                              aria-label="Gravel base pricing unit"
                              value={gravelBaseRateUnit}
                              onChange={(e) =>
                                setGravelBaseRateUnit(e.target.value as GravelBaseRateUnit)
                              }
                              className="text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded px-1.5 py-0.5"
                            >
                              <option value="per_sq_ft">$ / sq ft</option>
                              <option value="per_ton">$ / ton</option>
                              <option value="per_cu_yd">$ / yd³</option>
                            </select>
                          </div>
                          <NumericInput
                            id={`${uid}-d-base`}
                            minVal={0}
                            step="0.25"
                            placeholder="0.00"
                            value={gravelBaseRate}
                            onNullableChange={markUserRateEdit(setGravelBaseRate)}
                            className="w-full"
                          />
                        </div>
                        <RateInputRow
                          id={`${uid}-d-form`}
                          label="Lumber Formwork"
                          unitHint="$ / lin ft"
                          value={formworkCostPerLinFt}
                          onChange={markUserRateEdit(setFormworkCostPerLinFt)}
                        />
                        <RateInputRow
                          id={`${uid}-d-formlen`}
                          label="Formwork Length Override"
                          unitHint={`Auto: ${formatNumber(result.exposedPerimeterFt, 0)} ft`}
                          value={overrideExposedPerimeterFt}
                          onChange={setOverrideExposedPerimeterFt}
                          step="1"
                          placeholder="Auto"
                        />
                        <RateInputRow
                          id={`${uid}-d-rebar`}
                          label="Rebar / Mesh Allowance"
                          unitHint="$ / sq ft"
                          value={rebarCostPerSqFt}
                          onChange={markUserRateEdit(setRebarCostPerSqFt)}
                        />
                        <RateInputRow
                          id={`${uid}-d-vapor`}
                          label="Vapor Barrier Poly"
                          unitHint="$ / sq ft"
                          value={vaporBarrierCostPerSqFt}
                          onChange={markUserRateEdit(setVaporBarrierCostPerSqFt)}
                        />
                      </div>
                    </div>
                  </>
                )}

                {scope === 'resurfacing' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Surface Prep &amp; Overlay Rates
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <RateInputRow
                        id={`${uid}-d-sprep`}
                        label="Grinding & Crack Repair"
                        unitHint="$ / sq ft"
                        value={surfacePrepCostPerSqFt}
                        onChange={markUserRateEdit(setSurfacePrepCostPerSqFt)}
                      />
                      <RateInputRow
                        id={`${uid}-d-ovmat`}
                        label="Overlay Product (per sq ft)"
                        unitHint="$ / sq ft"
                        value={overlayMaterialCostPerSqFt}
                        onChange={markUserRateEdit(setOverlayMaterialCostPerSqFt)}
                      />
                      <RateInputRow
                        id={`${uid}-d-ovbag`}
                        label="Or Resurfacer Bag Price"
                        unitHint="$ / bag"
                        value={pricePerOverlayBag}
                        onChange={markUserRateEdit(setPricePerOverlayBag)}
                      />
                    </div>
                  </div>
                )}

                {/* Finish, Color, Stamping, Joints & Extras */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Placement, Finish, Sealer &amp; Taxes
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <RateInputRow
                      id={`${uid}-d-lab`}
                      label="Placement Labor"
                      unitHint="$ / sq ft"
                      value={laborCostPerSqFt}
                      onChange={markUserRateEdit(setLaborCostPerSqFt)}
                    />
                    <RateInputRow
                      id={`${uid}-d-fin`}
                      label={`${finishProfile.label} Labor`}
                      unitHint="$ / sq ft"
                      value={finishCostPerSqFt}
                      onChange={markUserRateEdit(setFinishCostPerSqFt)}
                    />
                    {finishProfile.includesColorFields && scope !== 'resurfacing' && (
                      <RateInputRow
                        id={`${uid}-d-col`}
                        label="Integral Color Additive"
                        unitHint="$ / yd³"
                        value={integralColorCostPerCuYd}
                        onChange={markUserRateEdit(setIntegralColorCostPerCuYd)}
                        step="1"
                      />
                    )}
                    {finishProfile.includesStampingFields && (
                      <>
                        <RateInputRow
                          id={`${uid}-d-stmp`}
                          label="Color Hardener & Release"
                          unitHint="$ / sq ft"
                          value={stampReleaseCostPerSqFt}
                          onChange={markUserRateEdit(setStampReleaseCostPerSqFt)}
                        />
                        <RateInputRow
                          id={`${uid}-d-mrent`}
                          label="Stamp Mat Rental"
                          unitHint="$"
                          value={stampMatRentalFee}
                          onChange={markUserRateEdit(setStampMatRentalFee)}
                          step="5"
                        />
                      </>
                    )}
                    {scope !== 'resurfacing' && (
                      <>
                        <RateInputRow
                          id={`${uid}-d-jlen`}
                          label="Control Joint Length"
                          unitHint={`Auto: ${result.estimatedJointLinFt} ft`}
                          value={controlJointLinFt}
                          onChange={setControlJointLinFt}
                          step="1"
                          placeholder="Auto"
                        />
                        <RateInputRow
                          id={`${uid}-d-jrate`}
                          label="Saw-Cut / Control Joints"
                          unitHint="$ / lin ft"
                          value={controlJointCostPerLinFt}
                          onChange={markUserRateEdit(setControlJointCostPerLinFt)}
                        />
                      </>
                    )}
                    <RateInputRow
                      id={`${uid}-d-seal`}
                      label="Sealer & Curing Coat"
                      unitHint="$ / sq ft"
                      value={sealingCostPerSqFt}
                      onChange={markUserRateEdit(setSealingCostPerSqFt)}
                    />
                    {scope !== 'resurfacing' && (
                      <>
                        <RateInputRow
                          id={`${uid}-d-pump`}
                          label="Line Pump Equipment"
                          unitHint="$"
                          value={pumpFee}
                          onChange={markUserRateEdit(setPumpFee)}
                          step="25"
                        />
                        <RateInputRow
                          id={`${uid}-d-acc`}
                          label="Tight-Access Surcharge"
                          unitHint="$"
                          value={accessSurchargeFee}
                          onChange={markUserRateEdit(setAccessSurchargeFee)}
                          step="25"
                        />
                      </>
                    )}
                    <RateInputRow
                      id={`${uid}-d-perm`}
                      label="Permits"
                      unitHint="$"
                      value={permitFee}
                      onChange={markUserRateEdit(setPermitFee)}
                      step="10"
                    />
                    <RateInputRow
                      id={`${uid}-d-oth`}
                      label="Other Allowance"
                      unitHint="$"
                      value={otherCost}
                      onChange={markUserRateEdit(setOtherCost)}
                      step="10"
                    />
                    <RateInputRow
                      id={`${uid}-d-tax`}
                      label="Sales Tax Rate"
                      unitHint="%"
                      value={taxPercent}
                      onChange={markUserRateEdit(setTaxPercent)}
                      step="0.25"
                      maxVal={25}
                    />
                    <RateInputRow
                      id={`${uid}-d-cont`}
                      label="Contingency Reserve"
                      unitHint="%"
                      value={contingencyPercent}
                      onChange={markUserRateEdit(setContingencyPercent)}
                      step="1"
                      maxVal={50}
                    />
                    <RateInputRow
                      id={`${uid}-d-turnkey`}
                      label="Contractor Quote (Optional DIY Compare)"
                      unitHint="$ total"
                      value={contractorTurnkeyPrice}
                      onChange={setContractorTurnkeyPrice}
                      step="50"
                    />
                  </div>
                </div>
              </TabsContent>
            </div>

            {/* RIGHT RESULTS DASHBOARD */}
            <div className="lg:col-span-6 space-y-4">
              {/* Screen-reader live summary */}
              <div className="sr-only" aria-live="polite">
                {scope === 'resurfacing'
                  ? `Resurfacing area ${formatNumber(result.netAreaSqFt, 1)} square feet, estimated ${result.overlayBagsNeeded} overlay bags.`
                  : `Patio area ${formatNumber(result.netAreaSqFt, 1)} square feet, billed concrete ${formatNumber(result.billedCubicYards, 2)} cubic yards.`}
              </div>

              {result.validationErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 space-y-1"
                >
                  <strong className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 text-red-700" aria-hidden="true" />
                    Input Validation Needed
                  </strong>
                  <ul className="list-disc list-inside space-y-0.5">
                    {result.validationErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.validationWarnings.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950">
                  {result.validationWarnings.map((w, i) => (
                    <p key={i}>{w}</p>
                  ))}
                </div>
              )}

              {/* Primary Quantity Hero Card */}
              <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-5 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    {scope === 'resurfacing'
                      ? 'Surface Overlay Estimate'
                      : 'Supplier Ready-Mix Order (Billed)'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {result.shortLoadApplied && (
                      <Badge className="bg-amber-100 text-amber-900 border-amber-300">
                        Short-Load Applies
                      </Badge>
                    )}
                    <Badge variant="outline" className="bg-white text-slate-700 border-slate-300">
                      {SCOPE_OPTIONS.find((s) => s.id === scope)?.label}
                    </Badge>
                  </div>
                </div>

                {scope === 'resurfacing' ? (
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-numbers text-4xl sm:text-5xl font-bold text-slate-900 tabular-nums leading-none">
                        {result.overlayBagsNeeded > 0
                          ? result.overlayBagsNeeded
                          : formatNumber(result.overlayAdjustedAreaSqFt, 0)}
                      </span>
                      <span className="text-lg font-semibold text-slate-600">
                        {result.overlayBagsNeeded > 0 ? 'overlay bags' : 'sq ft adjusted'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-mono-numbers">
                      Net area: <strong className="text-slate-900">{formatNumber(result.netAreaSqFt, 1)} sq ft</strong> · +{overlayWastePercent}% waste = {formatNumber(result.overlayAdjustedAreaSqFt, 1)} sq ft
                      {result.overlayCubicFeet > 0 && ` · ~${formatNumber(result.overlayCubicFeet, 1)} ft³`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-numbers text-4xl sm:text-5xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                        {formatNumber(result.billedCubicYards, 2)}
                      </span>
                      <span className="text-xl font-semibold text-slate-600">yd³ billed</span>
                    </div>

                    {/* Explicit Volume State Separation */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-200/70 text-xs">
                      <div className="bg-white rounded-lg p-2 border border-slate-200">
                        <span className="text-[11px] font-semibold text-slate-600 block">
                          Net Geometric
                        </span>
                        <span className="font-mono-numbers font-bold text-slate-900">
                          {formatNumber(result.netCubicYards, 2)} yd³
                        </span>
                        <span className="text-[11px] text-slate-600 block font-mono-numbers">
                          {formatNumber(result.netCubicFeet, 1)} ft³ · {formatNumber(result.netCubicMeters, 2)} m³
                        </span>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-slate-200">
                        <span className="text-[11px] font-semibold text-slate-600 block">
                          +{wastePercent}% Waste
                        </span>
                        <span className="font-mono-numbers font-bold text-slate-900">
                          {formatNumber(result.wasteAdjustedCubicYards, 2)} yd³
                        </span>
                        <span className="text-[11px] text-slate-600 block font-mono-numbers">
                          {formatNumber(result.wasteAdjustedCubicFeet, 1)} ft³ order target
                        </span>
                      </div>
                      <div className="bg-emerald-700 text-white rounded-lg p-2">
                        <span className="text-[11px] font-semibold text-emerald-50 block">
                          Truckloads
                        </span>
                        <span className="font-mono-numbers font-bold text-white">
                          {result.truckloadsNeeded}
                        </span>
                        <span className="text-[11px] text-emerald-50 block font-mono-numbers">
                          @ 10 yd³/load
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Geometry & Edge Metrics Bento */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-100 rounded-xl p-3">
                  <span className="text-[11px] font-semibold text-slate-600 block">Net Area</span>
                  <span className="font-mono-numbers text-base font-bold text-slate-900">
                    {formatNumber(result.netAreaSqFt, 1)} sq ft
                  </span>
                  <span className="text-[11px] text-slate-600 block font-mono-numbers">
                    {formatNumber(result.netAreaSqMeters, 1)} m²
                  </span>
                </div>
                <div className="bg-slate-100 rounded-xl p-3">
                  <span className="text-[11px] font-semibold text-slate-600 block">Exposed Forms</span>
                  <span className="font-mono-numbers text-base font-bold text-slate-900">
                    {formatNumber(result.exposedPerimeterFt, 1)} ft
                  </span>
                  <span className="text-[11px] text-slate-600 block">
                    Gross {formatNumber(result.grossPerimeterFt, 0)} ft
                  </span>
                </div>
                <div className="bg-slate-100 rounded-xl p-3">
                  <span className="text-[11px] font-semibold text-slate-600 block">
                    {scope === 'resurfacing' ? 'Cutouts' : 'Base Aggregate'}
                  </span>
                  <span className="font-mono-numbers text-base font-bold text-slate-900">
                    {scope === 'resurfacing'
                      ? `${formatNumber(result.cutoutAreaSqFt, 1)} ft²`
                      : result.baseOrderCubicYards > 0
                      ? `${formatNumber(result.baseEstimatedTons, 2)} t`
                      : '—'}
                  </span>
                  <span className="text-[11px] text-slate-600 block font-mono-numbers">
                    {scope === 'resurfacing'
                      ? 'Subtracted area'
                      : result.baseOrderCubicYards > 0
                      ? `${formatNumber(result.baseOrderCubicYards, 2)} yd³ stone`
                      : 'Set base depth'}
                  </span>
                </div>
                <div className="bg-slate-100 rounded-xl p-3">
                  <span className="text-[11px] font-semibold text-slate-600 block">
                    {scope === 'resurfacing' ? 'Finish' : 'Excavation Spoil'}
                  </span>
                  <span className="font-mono-numbers text-base font-bold text-slate-900">
                    {scope === 'resurfacing'
                      ? finishProfile.label.split(' ')[0]
                      : `${formatNumber(result.excavationCubicYards, 2)} yd³`}
                  </span>
                  <span className="text-[11px] text-slate-600 block">
                    {scope === 'resurfacing' ? 'Selected spec' : 'In-situ bank vol.'}
                  </span>
                </div>
              </div>

              {/* Pre-Mixed Bags vs Ready-Mix Procurement Card */}
              {scope !== 'resurfacing' && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      Bagged Mix Equivalent vs. Ready-Mix
                    </h3>
                    <Badge variant="outline" className="text-[11px] text-slate-700">
                      {result.recommendedMethod === 'ready-mix'
                        ? 'Ready-mix volume range'
                        : 'Small batch bag range'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div
                      className={`rounded-lg p-2.5 border ${
                        bagSize === '80lb'
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="font-mono-numbers text-lg font-bold text-slate-900">
                        {result.bags80lb}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700">80-lb bags</div>
                      <div className="text-[11px] text-slate-600">0.60 ft³ yield</div>
                    </div>
                    <div
                      className={`rounded-lg p-2.5 border ${
                        bagSize === '60lb'
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="font-mono-numbers text-lg font-bold text-slate-900">
                        {result.bags60lb}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700">60-lb bags</div>
                      <div className="text-[11px] text-slate-600">0.45 ft³ yield</div>
                    </div>
                    <div
                      className={`rounded-lg p-2.5 border ${
                        bagSize === '50lb'
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="font-mono-numbers text-lg font-bold text-slate-900">
                        {result.bags50lb}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700">50-lb bags</div>
                      <div className="text-[11px] text-slate-600">0.375 ft³ yield</div>
                    </div>
                  </div>

                  {result.procurementComparison.canCompare && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-slate-900 block">
                          Material &amp; Delivery Only Comparison:
                        </strong>
                        <span className="text-slate-600 font-mono-numbers">
                          Ready-Mix ${formatNumber(result.procurementComparison.readyMixMaterialTotal || 0, 2)} vs. Bags ${formatNumber(result.procurementComparison.baggedMaterialTotal || 0, 2)}
                        </span>
                      </div>
                      <Badge className="bg-emerald-700 text-white">
                        {result.procurementComparison.cheaperOption === 'ready-mix'
                          ? `Ready-mix saves $${formatNumber(result.procurementComparison.difference || 0, 2)}`
                          : result.procurementComparison.cheaperOption === 'bags'
                          ? `Bags save $${formatNumber(result.procurementComparison.difference || 0, 2)}`
                          : 'Equal material cost'}
                      </Badge>
                    </div>
                  )}
                </div>
              )}

              {/* Total Budget / Missing Rate Card */}
              <div className="rounded-2xl border-2 border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
                {result.hasCostData ? (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                          Estimated Project Total ({ratesSourceMode === 'benchmark' ? 'US Benchmark Reference' : 'User Rates'})
                        </span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="text-xl font-bold text-slate-600">$</span>
                          <span className="font-mono-numbers text-3xl sm:text-4xl font-bold text-slate-900">
                            {formatNumber(result.grandTotal, 2)}
                          </span>
                        </div>
                      </div>
                      {result.costPerSqFt !== null && (
                        <div className="text-right">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                            Cost / Sq Ft
                          </span>
                          <span className="font-mono-numbers text-2xl font-bold text-emerald-700">
                            ${formatNumber(result.costPerSqFt, 2)}
                          </span>
                        </div>
                      )}
                    </div>

                    {result.diyVsContractor.canCompare && (
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 text-xs space-y-1">
                        <strong className="text-emerald-950 block">
                          DIY Materials/Rentals vs. Turnkey Quote
                        </strong>
                        <p className="text-slate-700 font-mono-numbers">
                          Non-labor cost estimate: <strong>${formatNumber(result.diyVsContractor.diyEstimate || 0, 2)}</strong> vs. Turnkey Quote: <strong>${formatNumber(result.diyVsContractor.contractorQuote || 0, 2)}</strong>{' '}
                          ({(result.diyVsContractor.savings ?? 0) >= 0 ? 'DIY saves ' : 'Contractor saves '}$
                          {formatNumber(Math.abs(result.diyVsContractor.savings || 0), 2)})
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-4 space-y-2">
                    <DollarSign className="w-6 h-6 mx-auto text-slate-500" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Quantity-Only Mode (No Cost Rates Entered)
                    </h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Enter your supplier or contractor rates—or click <strong>Load US Benchmarks</strong>—to calculate project cost. Unpriced items are excluded rather than assumed $0.
                    </p>
                  </div>
                )}

                {result.missingPriceKeys.length > 0 && (
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs text-amber-950 space-y-1">
                    <strong className="block font-bold">
                      Excluded / Unpriced Items for {SCOPE_OPTIONS.find((s) => s.id === scope)?.label}:
                    </strong>
                    <p className="text-slate-700">
                      {result.missingPriceKeys
                        .map((k) => MISSING_KEY_LABELS[k] || k)
                        .join(' · ')}
                    </p>
                  </div>
                )}

                {/* Inspectable Line-Item Table */}
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Itemized cost and quantity breakdown"
                  className="overflow-x-auto rounded-xl border border-slate-200"
                >
                  <table className="w-full text-xs text-left border-collapse">
                    <caption className="sr-only">
                      Itemized Concrete Patio Cost and Quantity Breakdown
                    </caption>
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                      <tr>
                        <th scope="col" className="py-2 px-3 font-bold">
                          Line Item
                        </th>
                        <th scope="col" className="py-2 px-3 font-bold text-right">
                          Qty
                        </th>
                        <th scope="col" className="py-2 px-3 font-bold text-right">
                          Rate
                        </th>
                        <th scope="col" className="py-2 px-3 font-bold text-right">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.costLines.map((line) => (
                        <tr key={line.key} className={line.included ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="py-2 px-3 text-slate-800 font-medium">
                            {line.label}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-numbers text-slate-700 whitespace-nowrap">
                            {formatNumber(line.quantity, line.unit === 'yd³' || line.unit === 'tons' ? 2 : 1)} {line.unit}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-numbers text-slate-700 whitespace-nowrap">
                            {line.rate !== null ? `$${formatNumber(line.rate, 2)}` : 'Not set'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-numbers font-bold text-slate-900 whitespace-nowrap">
                            {line.included ? `$${formatNumber(line.subtotal, 2)}` : '—'}
                          </td>
                        </tr>
                      ))}
                      {result.taxSubtotal > 0 && (
                        <tr className="bg-slate-50">
                          <td colSpan={3} className="py-2 px-3 font-semibold text-slate-700">
                            Sales Tax ({taxPercent}%)
                          </td>
                          <td className="py-2 px-3 text-right font-mono-numbers font-bold text-slate-900">
                            ${formatNumber(result.taxSubtotal, 2)}
                          </td>
                        </tr>
                      )}
                      {result.contingencySubtotal > 0 && (
                        <tr className="bg-slate-50">
                          <td colSpan={3} className="py-2 px-3 font-semibold text-slate-700">
                            Contingency Reserve ({contingencyPercent}%)
                          </td>
                          <td className="py-2 px-3 text-right font-mono-numbers font-bold text-slate-900">
                            ${formatNumber(result.contingencySubtotal, 2)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-2 no-print">
                  <Button
                    type="button"
                    onClick={handleSaveProject}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1.5 text-xs"
                  >
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    Save Estimate
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopySummary}
                    className="text-xs border-slate-300 text-slate-700 gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Summary
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => window.print()}
                    className="text-xs border-slate-300 text-slate-700 gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Print Estimate
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    className="text-xs border-slate-300 text-slate-700 gap-1.5 ml-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reset
                  </Button>
                </div>

                {actionMessage && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {actionMessage}
                  </div>
                )}

                <p className="text-[11px] text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                  Planning-only tool: calculated totals are based on your inputs and do not replace contractor site inspections, soil bearing checks, municipal permits, or local supplier batch tickets.
                </p>
              </div>
            </div>
          </div>

        {/* TAB 3: CONTRACTOR QUOTE COMPARISON */}
        <TabsContent value="quotes" className="mt-0 p-4 sm:p-6 lg:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  Apples-to-Apples Patio Contractor Quote Normalizer
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Enter up to 4 contractor quotes for your <strong>{formatNumber(result.netAreaSqFt, 0)} sq ft</strong> patio and mark included scope items to expose hidden exclusions before comparing price.
                </p>
              </div>
              {quotes.length < 4 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setQuotes([
                      ...quotes,
                      {
                        id: `q-${Date.now()}`,
                        contractorName: `Contractor Bid ${String.fromCharCode(65 + quotes.length)}`,
                        quotedTotal: 0,
                        missingScopeAllowance: 0,
                        inclusions: {
                          demolition: false,
                          excavationAndBase: false,
                          rebar: false,
                          finishAndColor: false,
                          sealer: false,
                          cleanupAndPermits: false,
                          salesTax: false,
                        },
                      },
                    ])
                  }
                  className="text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-50 gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  Add Bid
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quotes.map((q) => {
                const evalRow = evaluatedQuotes.find((e) => e.id === q.id);
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-4 space-y-4 ${
                      evalRow?.isLowestNormalized
                        ? 'border-emerald-500 bg-emerald-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`${uid}-qname-${q.id}`} className="sr-only">
                        Contractor name
                      </label>
                      <input
                        id={`${uid}-qname-${q.id}`}
                        type="text"
                        value={q.contractorName}
                        onChange={(e) => updateQuote(q.id, { contractorName: e.target.value })}
                        className="min-h-9 px-2.5 py-1 text-sm font-bold text-slate-900 border border-slate-200 rounded-lg bg-slate-50 w-48"
                      />
                      <div className="flex items-center gap-2">
                        {evalRow?.isLowestNormalized && (
                          <Badge className="bg-emerald-700 text-white gap-1">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Lowest Normalized
                          </Badge>
                        )}
                        {quotes.length > 2 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Remove ${q.contractorName}`}
                            onClick={() => setQuotes(quotes.filter((x) => x.id !== q.id))}
                            className="h-8 px-2 text-red-700 border-red-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <RateInputRow
                        id={`${uid}-qtot-${q.id}`}
                        label="Quoted Bid Total"
                        unitHint="$"
                        value={q.quotedTotal || null}
                        onChange={(v) => updateQuote(q.id, { quotedTotal: v ?? 0 })}
                        step="50"
                        placeholder="e.g. 2800"
                      />
                      <RateInputRow
                        id={`${uid}-qallow-${q.id}`}
                        label="Excluded Scope Allowance"
                        unitHint="+ $"
                        value={q.missingScopeAllowance || null}
                        onChange={(v) => updateQuote(q.id, { missingScopeAllowance: v ?? 0 })}
                        step="25"
                        placeholder="0"
                      />
                    </div>

                    <fieldset className="space-y-1.5">
                      <legend className="text-xs font-semibold text-slate-700">
                        Included in this bid:
                      </legend>
                      <div className="grid grid-cols-2 gap-1.5">
                        {QUOTE_INCLUSION_OPTIONS.map((opt) => {
                          if (opt.key === 'demolition' && scope !== 'replacement') return null;
                          const cbId = `${uid}-qinc-${q.id}-${opt.key}`;
                          return (
                            <label
                              key={opt.key}
                              htmlFor={cbId}
                              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-1"
                            >
                              <input
                                id={cbId}
                                type="checkbox"
                                checked={q.inclusions[opt.key]}
                                onChange={() => toggleQuoteInclusion(q.id, opt.key)}
                                className="w-4 h-4 accent-emerald-700 rounded"
                              />
                              <span>{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    {evalRow && (
                      <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-700">Normalized Total:</span>
                          <span className="font-mono-numbers text-base font-bold text-slate-900">
                            ${formatNumber(evalRow.normalizedTotal, 2)}
                            {evalRow.normalizedPerSqFt !== null &&
                              ` ($${formatNumber(evalRow.normalizedPerSqFt, 2)}/sq ft)`}
                          </span>
                        </div>
                        {evalRow.missingScopes.length > 0 ? (
                          <div className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            <strong>Missing from bid:</strong> {evalRow.missingScopes.join(', ')}
                          </div>
                        ) : (
                          <div className="text-emerald-800 flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Full scope checklist accounted for.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
}
