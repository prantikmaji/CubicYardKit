import { describe, it, expect } from 'vitest';
import { toFeet, fromCubicFeet, CUBIC_FEET_PER_CUBIC_YARD } from '../../src/lib/calc/units';
import { calculateRectangularVolume, calculateCircularVolume } from '../../src/lib/calc/geometry';
import { calculateGravel } from '../../src/lib/calc/gravel';
import { calculateDirt } from '../../src/lib/calc/dirt';
import { calculateTopsoil } from '../../src/lib/calc/topsoil';
import { calculateConcrete } from '../../src/lib/calc/concrete';
import { calculateConcreteBlock } from '../../src/lib/calc/concrete-block';
import { calculatePatioPlan } from '../../src/lib/calc/patio-planner';
import {
  calculateConcretePatio,
  evaluatePatioContractorQuotes,
} from '../../src/lib/calc/concrete-patio-cost';
import {
  calculateConcretePads,
  createDefaultConcretePadInput,
  createDefaultPadEntry,
} from '../../src/lib/calc/concrete-pad';
import { evaluateSupplierQuotes } from '../../src/lib/calc/quotes';
import type { SupplierQuote } from '../../src/lib/calc/quotes';

describe('Unit Conversions', () => {
  it('converts inches, yards, meters, and centimeters to feet accurately', () => {
    expect(toFeet(12, 'inches')).toBeCloseTo(1.0, 5);
    expect(toFeet(4, 'inches')).toBeCloseTo(4 / 12, 5);
    expect(toFeet(1, 'yards')).toBeCloseTo(3.0, 5);
    expect(toFeet(1, 'meters')).toBeCloseTo(3.28084, 4);
    expect(toFeet(100, 'centimeters')).toBeCloseTo(3.28084, 4);
  });

  it('handles negative or zero dimension inputs safely', () => {
    expect(toFeet(-10, 'feet')).toBe(0);
    expect(toFeet(0, 'feet')).toBe(0);
  });

  it('converts cubic feet to cubic yards and cubic meters', () => {
    expect(fromCubicFeet(27, 'cubic_yards')).toBe(1.0);
    expect(fromCubicFeet(54, 'cubic_yards')).toBe(2.0);
    expect(fromCubicFeet(27, 'cubic_meters')).toBeCloseTo(0.764555, 5);
  });
});

describe('Geometry Calculations', () => {
  it('matches prompt benchmark: 20 ft x 10 ft x 4 in rectangular volume', () => {
    // Benchmark from Section 13: 20 ft × 10 ft × 4 in
    // Depth in feet = 4 / 12
    // Volume = approx 66.6667 cu ft = approx 2.4691 cu yd
    const result = calculateRectangularVolume({
      length: 20,
      lengthUnit: 'feet',
      width: 10,
      widthUnit: 'feet',
      depth: 4,
      depthUnit: 'inches',
      wastePercent: 0,
    });

    expect(result.cubicFeet).toBeCloseTo(66.6667, 3);
    expect(result.cubicYards).toBeCloseTo(2.4691, 3);
    expect(result.areaSqFt).toBe(200);
  });

  it('applies waste percentage correctly to rectangular volume', () => {
    const result = calculateRectangularVolume({
      length: 20,
      lengthUnit: 'feet',
      width: 10,
      widthUnit: 'feet',
      depth: 4,
      depthUnit: 'inches',
      wastePercent: 10,
    });

    expect(result.wasteAdjustedCubicFeet).toBeCloseTo(66.6667 * 1.1, 3);
    expect(result.wasteAdjustedCubicYards).toBeCloseTo(2.4691 * 1.1, 3);
  });

  it('calculates circular cylinder volume correctly', () => {
    // 10 ft diameter circle, 6 in depth
    // radius = 5 ft, area = π * 25 = 78.5398 sq ft
    // depth = 0.5 ft, cu ft = 39.2699 cu ft, cu yds = 39.2699 / 27 = 1.4544
    const result = calculateCircularVolume({
      diameter: 10,
      diameterUnit: 'feet',
      depth: 6,
      depthUnit: 'inches',
      wastePercent: 0,
    });

    expect(result.areaSqFt).toBeCloseTo(78.5398, 3);
    expect(result.cubicFeet).toBeCloseTo(39.2699, 3);
    expect(result.cubicYards).toBeCloseTo(1.4544, 3);
  });
});

describe('Gravel Calculations', () => {
  it('calculates gravel volume, tonnage, and bags with density', () => {
    // 20 ft x 10 ft x 3 in = 50 cu ft = 1.8519 cu yd
    // With 10% waste = 2.037 cu yd
    // At 2700 lb/cu yd = 5,500 lbs = 2.75 tons
    const result = calculateGravel({
      shape: 'rectangle',
      length: 20,
      lengthUnit: 'feet',
      width: 10,
      widthUnit: 'feet',
      depth: 3,
      depthUnit: 'inches',
      wastePercent: 10,
      materialId: 'crushed-stone-base',
      bagSizeCuFt: 0.5,
    });

    expect(result.cubicFeet).toBeCloseTo(50, 2);
    expect(result.wasteAdjustedCubicYards).toBeCloseTo(2.037, 2);
    expect(result.totalTons).toBeCloseTo(2.75, 2);
    expect(result.bagsNeeded).toBe(Math.ceil(result.wasteAdjustedCubicFeet / 0.5));
  });

  it('supports custom density overrides', () => {
    const result = calculateGravel({
      shape: 'rectangle',
      length: 10,
      lengthUnit: 'feet',
      width: 10,
      widthUnit: 'feet',
      depth: 12,
      depthUnit: 'inches',
      wastePercent: 0,
      customDensityLbsPerCuYd: 3000,
    });

    // 100 cu ft = 3.7037 cu yd * 3000 = 11,111.11 lbs = 5.555 tons
    expect(result.totalTons).toBeCloseTo(5.556, 2);
  });
});

describe('Dirt & Settlement Calculations', () => {
  it('calculates fill dirt settlement and truckload estimates', () => {
    // 30 ft x 20 ft x 6 in = 300 cu ft = 11.111 cu yds
    // 15% settlement allowance = 12.778 cu yds
    const result = calculateDirt({
      shape: 'rectangle',
      length: 30,
      lengthUnit: 'feet',
      width: 20,
      widthUnit: 'feet',
      depth: 6,
      depthUnit: 'inches',
      settlementPercent: 15,
    });

    expect(result.cubicYards).toBeCloseTo(11.111, 2);
    expect(result.compactedAdjustedCubicYards).toBeCloseTo(12.778, 2);
    expect(result.estimatedDumpTruckloads).toBe(2); // 12.78 / 10 = 2 trucks
  });
});

describe('Topsoil & Coverage Calculations', () => {
  it('calculates square feet coverage for lawn applications', () => {
    // 1,000 sq ft lawn at 2 inches topdressing
    // 1,000 * (2/12) = 166.67 cu ft = 6.1728 cu yds
    // with 10% waste/settling = 6.79 cu yds
    const result = calculateTopsoil({
      inputMode: 'area',
      areaSqFt: 1000,
      depthInches: 2,
      wastePercent: 10,
    });

    expect(result.areaSqFt).toBe(1000);
    expect(result.cubicFeet).toBeCloseTo(166.67, 1);
    expect(result.wasteAdjustedCubicYards).toBeCloseTo(6.79, 1);
    expect(result.bags075CuFt).toBe(Math.ceil(result.wasteAdjustedCubicFeet / 0.75));
    expect(result.bags100CuFt).toBe(Math.ceil(result.wasteAdjustedCubicFeet / 1.0));
  });
});

describe('Concrete Slabs, Columns & Bag Yields', () => {
  it('calculates 10x10 slab at 4 inches with 80lb and 60lb bag yields', () => {
    // 10 x 10 x (4/12) = 33.333 cu ft = 1.2346 cu yd
    // With 10% waste = 36.667 cu ft = 1.358 cu yd
    // 80lb bag yield = 0.60 cu ft -> 36.667 / 0.60 = 61.11 -> 62 bags
    // 60lb bag yield = 0.45 cu ft -> 36.667 / 0.45 = 81.48 -> 82 bags
    const result = calculateConcrete({
      structureType: 'slab',
      length: 10,
      lengthUnit: 'feet',
      width: 10,
      widthUnit: 'feet',
      thicknessInches: 4,
      wastePercent: 10,
    });

    expect(result.cubicFeet).toBeCloseTo(33.333, 2);
    expect(result.wasteAdjustedCubicYards).toBeCloseTo(1.358, 2);
    expect(result.bags80lb).toBe(62);
    expect(result.bags60lb).toBe(82);
  });

  it('calculates cylindrical concrete post holes correctly', () => {
    // 12 in diameter = 1 ft diam, r = 0.5 ft
    // area = π * 0.25 = 0.7854 sq ft
    // depth = 3 ft, single hole = 2.3562 cu ft
    // 4 holes = 9.4248 cu ft
    const result = calculateConcrete({
      structureType: 'column',
      columnDiameterInches: 12,
      columnDepthFeet: 3,
      columnQuantity: 4,
      wastePercent: 10,
    });

    expect(result.cubicFeet).toBeCloseTo(9.4248, 2);
    expect(result.bags80lb).toBe(Math.ceil((9.4248 * 1.1) / 0.6));
  });
});

describe('Concrete Masonry Block (CMU)', () => {
  it('calculates block count, openings deduction, mortar, and core fill', () => {
    // Wall 20 ft long x 8 ft high = 160 sq ft
    // 1 door opening 3 ft x 7 ft = 21 sq ft
    // Net area = 139 sq ft
    // At 1.125 blocks/sq ft = 156.375 -> 157 base blocks
    // With 5% waste = 165 blocks
    const result = calculateConcreteBlock({
      wallLengthFeet: 20,
      wallHeightFeet: 8,
      openings: [{ widthFeet: 3, heightFeet: 7 }],
      wastePercent: 5,
      coreFillOption: 'all',
    });

    expect(result.grossWallAreaSqFt).toBe(160);
    expect(result.netWallAreaSqFt).toBe(139);
    expect(result.baseBlockCount).toBe(157);
    expect(result.totalBlocksNeeded).toBe(165);
    expect(result.mortarBagsNeeded).toBe(Math.ceil((165 / 100) * 3.5));
    // 165 blocks * 0.44 cu ft core fill = 72.6 cu ft = 2.689 cu yds
    expect(result.coreFillGroutCuFt).toBeCloseTo(72.6, 1);
    expect(result.coreFillGroutCuYd).toBeCloseTo(2.689, 2);
  });
});

describe('Patio Material Planner', () => {
  it('calculates multi-material bill of materials for 12x16 patio', () => {
    const plan = calculatePatioPlan({
      patioLengthFeet: 12,
      patioWidthFeet: 16,
      paverLengthInches: 8,
      paverWidthInches: 4,
      paverWastePercent: 10,
      baseDepthInches: 4,
      baseWastePercent: 10,
      beddingDepthInches: 1,
      beddingWastePercent: 5,
      includeEdgeRestraints: true,
      includeGeotextileFabric: true,
    });

    expect(plan.patioAreaSqFt).toBe(192);
    expect(plan.patioPerimeterLinearFt).toBe(56);
    expect(plan.edgeRestraintLinearFt).toBe(56);
    expect(plan.baseCubicYards).toBeGreaterThan(0);
    expect(plan.beddingCubicYards).toBeGreaterThan(0);
    expect(plan.totalPaverCountWithWaste).toBeGreaterThan(plan.basePaverCount);
    expect(plan.polymericSandBags50lb).toBe(Math.ceil(192 / 70));
  });
});

describe('Supplier Quote Evaluation', () => {
  it('normalizes bulk yards, tons, and bags to find true lowest cost', () => {
    const quotes: SupplierQuote[] = [
      {
        id: '1',
        supplierName: 'Bulk Yard Delivery',
        pricingType: 'per_cubic_yard',
        unitPrice: 45,
        deliveryFee: 75,
      },
      {
        id: '2',
        supplierName: 'Quarry By The Ton',
        pricingType: 'per_ton',
        unitPrice: 30,
        deliveryFee: 100,
      },
      {
        id: '3',
        supplierName: 'Big Box Bagged',
        pricingType: 'per_bag',
        unitPrice: 4.5,
        deliveryFee: 0,
        bagYieldCuFt: 0.5,
      },
    ];

    const evaluations = evaluateSupplierQuotes(
      { requiredCubicYards: 5, densityLbsPerCuYd: 2700 },
      quotes
    );

    expect(evaluations).toHaveLength(3);
    const lowest = evaluations.find((e) => e.isLowestCost);
    expect(lowest).toBeDefined();
    // Quote 1: 5 yd * $45 + $75 = $300
    // Quote 2: 5 yd * 1.35 = 6.75 tons -> rounded to 7 tons * $30 + $100 = $310
    // Quote 3: 5 yd = 135 cu ft / 0.5 = 270 bags * $4.5 = $1215
    expect(lowest?.supplierName).toBe('Bulk Yard Delivery');
  });
});


import { calculateConcreteSlabCost } from '../../src/lib/calc/concrete-slab-cost';

describe('Concrete Slab Cost Calculator', () => {
  const baseInput = {
    areas: [{ length: 12, lengthUnit: 'feet' as const, width: 20, widthUnit: 'feet' as const }],
    thicknessInches: 4,
    wastePercent: 10,
    minOrderYards: 1,
    orderIncrementYards: 0.25,
    bagSizeLabel: '80lb' as const,
    pricePerBag: null,
    pricePerCubicYard: null,
    deliveryFee: null,
    shortLoadFee: null,
    shortLoadThresholdYards: 4,
    excavationCostPerSqFt: null,
    gravelBaseCostPerSqFt: null,
    formworkCostPerLinFt: null,
    rebarCostPerSqFt: null,
    vaporBarrierCostPerSqFt: null,
    laborCostPerSqFt: null,
    finishCostPerSqFt: null,
    pumpFee: null,
    taxPercent: null,
    contingencyPercent: null,
    otherCost: null,
  };

  it('1. 12×20 slab, 4" thick, 10% waste, no cost data — geometry & volumes', () => {
    const r = calculateConcreteSlabCost(baseInput);
    expect(r.totalAreaSqFt).toBe(240);
    expect(r.netCubicFeet).toBeCloseTo(80, 5);
    expect(r.netCubicYards).toBeCloseTo(80 / 27, 5);
    expect(r.wasteAdjustedCubicYards).toBeCloseTo((80 / 27) * 1.10, 5);
    expect(r.hasCostData).toBe(false);
  });

  it('2. billedCubicYards with 0.25 increment rounds up correctly', () => {
    const r = calculateConcreteSlabCost(baseInput);
    // wasteAdjusted ≈ 3.2593: ceil(3.2593/0.25)*0.25 = ceil(13.037)*0.25 = 14*0.25 = 3.5
    expect(r.billedCubicYards).toBeCloseTo(3.5, 5);
  });

  it('3. short-load: small slab triggers shortLoadApplied when fee is set', () => {
    const r = calculateConcreteSlabCost({
      ...baseInput,
      areas: [{ length: 0.5, lengthUnit: 'feet', width: 0.5, widthUnit: 'feet' }],
      shortLoadFee: 200,
    });
    // billedCubicYards will be < 4, so short-load applies
    expect(r.shortLoadApplied).toBe(true);
    expect(r.shortLoadSubtotal).toBe(200);
  });

  it('4. cost: 12×20, $150/yd³, $75 delivery — grandTotal correct', () => {
    const r = calculateConcreteSlabCost({
      ...baseInput,
      pricePerCubicYard: 150,
      deliveryFee: 75,
    });
    // billedCubicYards = 3.5, concrete = 3.5 * 150 = 525, delivery = 75
    expect(r.concreteSubtotal).toBeCloseTo(3.5 * 150, 2);
    expect(r.deliverySubtotal).toBe(75);
    expect(r.grandTotal).toBeCloseTo(3.5 * 150 + 75, 2);
  });

  it('5. tax and contingency applied to subtotal correctly', () => {
    const r = calculateConcreteSlabCost({
      ...baseInput,
      pricePerCubicYard: 150,
      taxPercent: 10,
      contingencyPercent: 5,
    });
    const expectedSubtotal = r.concreteSubtotal;
    expect(r.subtotalBeforeTax).toBeCloseTo(expectedSubtotal, 2);
    expect(r.taxSubtotal).toBeCloseTo(expectedSubtotal * 0.10, 2);
    expect(r.contingencySubtotal).toBeCloseTo(expectedSubtotal * 0.05, 2);
    expect(r.grandTotal).toBeCloseTo(expectedSubtotal * 1.15, 2);
  });

  it('6. multiple slabs: two 10×10 = one 20×10 in total area', () => {
    const twoSlabs = calculateConcreteSlabCost({
      ...baseInput,
      areas: [
        { length: 10, lengthUnit: 'feet', width: 10, widthUnit: 'feet' },
        { length: 10, lengthUnit: 'feet', width: 10, widthUnit: 'feet' },
      ],
    });
    const oneRect = calculateConcreteSlabCost({
      ...baseInput,
      areas: [{ length: 20, lengthUnit: 'feet', width: 10, widthUnit: 'feet' }],
    });
    expect(twoSlabs.totalAreaSqFt).toBe(200);
    expect(twoSlabs.totalAreaSqFt).toBe(oneRect.totalAreaSqFt);
    expect(twoSlabs.netCubicYards).toBeCloseTo(oneRect.netCubicYards, 8);
  });

  it('7. wastePercent = 0 → wasteAdjustedCubicYards === netCubicYards', () => {
    const r = calculateConcreteSlabCost({ ...baseInput, wastePercent: 0 });
    expect(r.wasteAdjustedCubicYards).toBeCloseTo(r.netCubicYards, 10);
  });

  it('8. bags80lb = ceil(wasteAdjusted × 27 / 0.60)', () => {
    const r = calculateConcreteSlabCost(baseInput);
    // wasteAdjusted ≈ 3.2593
    const expectedBags = Math.ceil((r.wasteAdjustedCubicYards * 27) / 0.60);
    expect(r.bags80lb).toBe(expectedBags);
    // Per spec: ceil(3.259 × 27 / 0.60) = ceil(146.65) = 147
    expect(r.bags80lb).toBe(147);
  });

  it('9. missingPriceKeys includes "labor" when laborCostPerSqFt is null', () => {
    const r = calculateConcreteSlabCost({ ...baseInput, laborCostPerSqFt: null });
    expect(r.missingPriceKeys).toContain('labor');
  });

  it('10. hasCostData = true when any single price is provided', () => {
    const r = calculateConcreteSlabCost({ ...baseInput, pricePerCubicYard: 150 });
    expect(r.hasCostData).toBe(true);
    expect(r.grandTotal).toBeGreaterThan(0);
  });
});

import { calculateConcreteDriveway } from '../../src/lib/calc/concrete-driveway-cost';

describe('Concrete Driveway Cost Calculator', () => {
  const baseDrivewayInput = {
    scope: 'new' as const,
    sections: [
      {
        id: 'sec-1',
        label: 'Main Driveway',
        length: 20,
        lengthUnit: 'feet' as const,
        width: 10,
        widthUnit: 'feet' as const,
      },
    ],
    thicknessInches: 5,
    wastePercent: 10,
    minOrderYards: 1,
    orderIncrementYards: 0.25,
    shortLoadThresholdYards: 4,
    gravelBaseDepthInches: null,
    pricePerCubicYard: null,
    deliveryFee: null,
    shortLoadFee: null,
    excavationCostPerSqFt: null,
    demolitionCostPerSqFt: null,
    disposalCostPerSqFt: null,
    gravelBaseCostPerSqFt: null,
    formworkCostPerLinFt: null,
    rebarCostPerSqFt: null,
    vaporBarrierCostPerSqFt: null,
    laborCostPerSqFt: null,
    finishCostPerSqFt: null,
    controlJointCostPerLinFt: null,
    sealingCostPerSqFt: null,
    pumpFee: null,
    taxPercent: null,
    contingencyPercent: null,
    otherCost: null,
  };

  it('1. Single-car: 10×20, 5" thick, 10% waste, no cost — geometry & volumes', () => {
    const r = calculateConcreteDriveway(baseDrivewayInput);
    expect(r.totalAreaSqFt).toBe(200);
    expect(r.netCubicFeet).toBeCloseTo((200 * 5) / 12, 5);
    expect(r.netCubicYards).toBeCloseTo((200 * 5) / 324, 5);
    expect(r.wasteAdjustedCubicYards).toBeCloseTo(((200 * 5) / 324) * 1.10, 5);
    expect(r.billedCubicYards).toBeCloseTo(3.50, 5);
    expect(r.hasCostData).toBe(false);
    expect(r.costPerSqFt).toBeNull();
  });

  it('2. Two-car: 20×20, 5" thick, 10% waste — billed 7.00 yd³', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      sections: [
        {
          id: 'sec-1',
          label: 'Double Driveway',
          length: 20,
          lengthUnit: 'feet',
          width: 20,
          widthUnit: 'feet',
        },
      ],
    });
    expect(r.totalAreaSqFt).toBe(400);
    expect(r.netCubicYards).toBeCloseTo((400 * 5) / 324, 5);
    expect(r.wasteAdjustedCubicYards).toBeCloseTo(((400 * 5) / 324) * 1.10, 5);
    expect(r.billedCubicYards).toBeCloseTo(7.00, 5);
  });

  it('3. Multi-section: 10×20 + 10×10 parking apron sums areas & returns per-section breakdown', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      sections: [
        {
          id: 'sec-1',
          label: 'Main Driveway',
          length: 20,
          lengthUnit: 'feet',
          width: 10,
          widthUnit: 'feet',
        },
        {
          id: 'sec-2',
          label: 'Parking Apron',
          length: 10,
          lengthUnit: 'feet',
          width: 10,
          widthUnit: 'feet',
        },
      ],
    });
    expect(r.totalAreaSqFt).toBe(300);
    expect(r.sections.length).toBe(2);
    expect(r.sections[0].areaSquareFeet).toBe(200);
    expect(r.sections[1].areaSquareFeet).toBe(100);
  });

  it('4. Short-load surcharge applies when billedYards < 4 and shortLoadFee is provided', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      shortLoadFee: 175,
    });
    // billedCubicYards = 3.50 < 4
    expect(r.shortLoadApplied).toBe(true);
    expect(r.shortLoadSubtotal).toBe(175);
  });

  it('5. Replacement scope: demolitionSubtotal and disposalSubtotal are included in budget', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      scope: 'replacement',
      demolitionCostPerSqFt: 2.0,
      disposalCostPerSqFt: 1.5,
    });
    expect(r.scopeIncludesDemo).toBe(true);
    expect(r.demolitionSubtotal).toBe(200 * 2.0); // 400
    expect(r.disposalSubtotal).toBe(200 * 1.5);   // 300
    expect(r.subtotalBeforeTax).toBe(700);
  });

  it('6. New scope: demolitionSubtotal and disposalSubtotal are 0 even if rates are passed', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      scope: 'new',
      demolitionCostPerSqFt: 2.0,
      disposalCostPerSqFt: 1.5,
    });
    expect(r.scopeIncludesDemo).toBe(false);
    expect(r.demolitionSubtotal).toBe(0);
    expect(r.disposalSubtotal).toBe(0);
    expect(r.subtotalBeforeTax).toBe(0);
  });

  it('7. Cost calculation: $150/yd³, $75 delivery — correctly computes grandTotal', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      pricePerCubicYard: 150,
      deliveryFee: 75,
    });
    // 3.50 billed yards * 150 = 525 + 75 = 600
    expect(r.concreteSubtotal).toBeCloseTo(3.50 * 150, 2);
    expect(r.deliverySubtotal).toBe(75);
    expect(r.grandTotal).toBeCloseTo(600, 2);
  });

  it('8. Tax and contingency applied to subtotalBeforeTax correctly', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      pricePerCubicYard: 150,
      taxPercent: 8,
      contingencyPercent: 10,
    });
    const subtotal = 3.50 * 150;
    expect(r.subtotalBeforeTax).toBeCloseTo(subtotal, 2);
    expect(r.taxSubtotal).toBeCloseTo(subtotal * 0.08, 2);
    expect(r.contingencySubtotal).toBeCloseTo(subtotal * 0.10, 2);
    expect(r.grandTotal).toBeCloseTo(subtotal * (1 + 0.08 + 0.10), 2);
  });

  it('9. costPerSqFt = grandTotal / totalAreaSqFt when hasCostData', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      pricePerCubicYard: 150,
      deliveryFee: 75,
    });
    expect(r.costPerSqFt).toBeCloseTo(600 / 200, 2); // 3.00/sq ft
  });

  it('10. wastePercent = 0 -> wasteAdjustedCubicYards equals netCubicYards exactly', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      wastePercent: 0,
    });
    expect(r.wasteAdjustedCubicYards).toBeCloseTo(r.netCubicYards, 8);
  });

  it('11. gravelBaseCubicYards computed when depth provided', () => {
    const r = calculateConcreteDriveway({
      ...baseDrivewayInput,
      gravelBaseDepthInches: 4,
    });
    // 200 sq ft * (4/12) ft = 66.6667 cu ft / 27 = 2.4691 cu yd
    expect(r.gravelBaseCubicYards).toBeCloseTo((200 * (4 / 12)) / 27, 4);
  });

  it('12. truckloadsNeeded = ceil(billedCubicYards / 10)', () => {
    const r1 = calculateConcreteDriveway(baseDrivewayInput); // 3.5 yd -> 1 truck
    expect(r1.truckloadsNeeded).toBe(1);

    const r2 = calculateConcreteDriveway({
      ...baseDrivewayInput,
      sections: [{ id: 's1', label: 'Huge', length: 100, lengthUnit: 'feet', width: 20, widthUnit: 'feet' }],
    }); // 2000 sq ft * 5/12 / 27 = 30.86 yd -> ~34 yd -> 4 trucks
    expect(r2.truckloadsNeeded).toBe(4);
  });
});

import { calculateBricks, BRICK_PRESETS } from '../../src/lib/calc/brick';

describe('Brick Calculator', () => {
  const baseBrickInput = {
    walls: [
      {
        id: 'w1',
        name: 'Main Wall',
        length: 20,
        lengthUnit: 'feet' as const,
        height: 10,
        heightUnit: 'feet' as const,
        wythes: 1 as const,
        openings: [],
      },
    ],
    presetId: 'us-modular',
    jointThicknessInches: 0.375, // 3/8"
    wastePercent: 10,
    mortarLossPercent: 10,
    mortarMixRatio: '1:4' as const,
    packSize: 500,
  };

  it('1. US Modular standard yield: ~6.86 bricks per sq ft', () => {
    const r = calculateBricks(baseBrickInput);
    // Face module: (7.625 + 0.375) * (2.25 + 0.375) = 8.0 * 2.625 = 21 sq in
    // 144 / 21 = 6.85714...
    expect(r.bricksPerSqFtSingleWythe).toBeCloseTo(144 / 21, 4);
    // 200 sq ft wall * (144 / 21) = 1371.43
    expect(r.theoreticalBricks).toBe(1371);
    // with 10% waste: ceil(1371.43 * 1.10) = 1509
    expect(r.orderBricks).toBe(1509);
    // packs (500/pack): ceil(1509 / 500) = 4 packs
    expect(r.packsNeeded).toBe(4);
  });

  it('2. Double wythe wall doubles the theoretical bricks', () => {
    const rSingle = calculateBricks(baseBrickInput);
    const rDouble = calculateBricks({
      ...baseBrickInput,
      walls: [{ ...baseBrickInput.walls[0], wythes: 2 }],
    });
    // 200 sq ft * (144 / 21) * 2 = 2742.86 -> 2743 bricks
    expect(rDouble.theoreticalBricks).toBe(2743);
    expect(rDouble.theoreticalBricks).toBe(Math.round(rSingle.theoreticalBricks * 2 + 1));
    expect(rDouble.totalMasonryVolumeCuFt).toBeGreaterThan(rSingle.totalMasonryVolumeCuFt);
  });

  it('3. Opening deductions subtract opening square footage accurately', () => {
    const r = calculateBricks({
      ...baseBrickInput,
      walls: [
        {
          ...baseBrickInput.walls[0],
          openings: [
            {
              id: 'op-1',
              label: 'Window',
              width: 3,
              widthUnit: 'feet',
              height: 4,
              heightUnit: 'feet',
              count: 2, // 2 windows of 12 sq ft = 24 sq ft total
            },
          ],
        },
      ],
    });
    // 200 gross - 24 openings = 176 net sq ft
    expect(r.totalGrossAreaSqFt).toBe(200);
    expect(r.totalOpeningsAreaSqFt).toBe(24);
    expect(r.totalNetAreaSqFt).toBe(176);
    expect(r.theoreticalBricks).toBe(Math.round(176 * (144 / 21)));
  });

  it('4. UK Standard preset resolves correct dimensions and coverage (~59.3 bricks/m²)', () => {
    const r = calculateBricks({
      ...baseBrickInput,
      presetId: 'uk-standard',
      jointThicknessInches: 0.3937, // 10 mm
    });
    expect(r.preset.name).toContain('UK Standard');
    // UK nominal: 225 x 75 mm face = 0.016875 m2 -> 59.26 bricks/m2 = 5.505 bricks/sq ft
    expect(r.bricksPerSqFtSingleWythe).toBeCloseTo(5.505, 2);
  });

  it('5. Indian Modular preset has exactly 500 bricks per cubic meter of masonry', () => {
    // 190 x 90 x 90 mm with 10 mm joint gives 200 x 100 x 100 mm module = 0.002 m3
    // 1 m3 / 0.002 m3 = 500 bricks/m3
    const p = BRICK_PRESETS['in-modular'];
    const moduleVolM3 = (0.19 + 0.01) * (0.09 + 0.01) * (0.09 + 0.01);
    expect(Math.round(1 / moduleVolM3)).toBe(500);
    expect(p.lengthInches).toBeCloseTo(190 / 25.4, 2);
  });

  it('6. Mortar calculations: wet void, dry factor (1.33), cement & sand split for 1:4 mix', () => {
    const r = calculateBricks({
      ...baseBrickInput,
      mortarMixRatio: '1:4',
      dryVolumeFactor: 1.33,
    });
    expect(r.wetMortarVolumeCuFt).toBeGreaterThan(0);
    // dryMortar = wetMortar * 1.33
    expect(r.dryMortarVolumeCuFt).toBeCloseTo(r.wetMortarVolumeCuFt * 1.33, 4);
    // 1:4 mix: cement is 1/5 of dry volume, sand is 4/5
    expect(r.cementVolumeCuFt).toBeCloseTo(r.dryMortarVolumeCuFt / 5, 4);
    expect(r.sandVolumeCuFt).toBeCloseTo((r.dryMortarVolumeCuFt * 4) / 5, 4);
    // Bags: ceil(cementWeight / 94)
    expect(r.cementBags94lb).toBe(Math.ceil((r.cementVolumeCuFt * 94) / 94));
    // Premixed 80lb bags: ceil(wetMortar / 0.67)
    expect(r.premixMortarBags80lb).toBe(Math.ceil(r.wetMortarVolumeCuFt / 0.67));
  });

  it('7. Multi-wall aggregation: two 10×10 walls equal one 20×10 wall', () => {
    const twoWalls = calculateBricks({
      ...baseBrickInput,
      walls: [
        { id: 'w1', name: 'Wall A', length: 10, lengthUnit: 'feet', height: 10, heightUnit: 'feet', wythes: 1, openings: [] },
        { id: 'w2', name: 'Wall B', length: 10, lengthUnit: 'feet', height: 10, heightUnit: 'feet', wythes: 1, openings: [] },
      ],
    });
    const oneWall = calculateBricks(baseBrickInput);
    expect(twoWalls.totalNetAreaSqFt).toBe(200);
    expect(twoWalls.totalNetAreaSqFt).toBe(oneWall.totalNetAreaSqFt);
    expect(twoWalls.theoreticalBricks).toBe(oneWall.theoreticalBricks);
    expect(twoWalls.orderBricks).toBe(oneWall.orderBricks);
    expect(twoWalls.walls.length).toBe(2);
  });

  it('8. Cost calculation correctly computes grand total from prices', () => {
    const r = calculateBricks({
      ...baseBrickInput,
      pricePerBrick: 0.60,
      pricePerPremixMortarBag: 8.0,
      laborCostPerSqFt: 5.0,
      deliveryFee: 100,
    });
    expect(r.hasCostData).toBe(true);
    expect(r.brickSubtotal).toBeCloseTo(r.orderBricks * 0.60, 2);
    expect(r.mortarSubtotal).toBeCloseTo(r.premixMortarBags80lb * 8.0, 2);
    expect(r.laborSubtotal).toBeCloseTo(200 * 5.0, 2);
    expect(r.deliverySubtotal).toBe(100);
    const expectedTotal = r.brickSubtotal + r.mortarSubtotal + r.laborSubtotal + 100;
    expect(r.grandTotal).toBeCloseTo(expectedTotal, 2);
    expect(r.costPerSqFt).toBeCloseTo(expectedTotal / 200, 2);
  });

  it('9. Zero waste test: orderBricks equals ceiling of theoretical count', () => {
    const r = calculateBricks({
      ...baseBrickInput,
      wastePercent: 0,
    });
    // 1371.43 unrounded theoretical bricks rounds up to 1372 whole units
    expect(r.orderBricks).toBe(1372);
  });

  it('10. Custom brick dimensions are honored', () => {
    const r = calculateBricks({
      ...baseBrickInput,
      presetId: 'custom',
      customDimensions: {
        lengthInches: 10,
        widthInches: 4,
        heightInches: 3,
      },
      jointThicknessInches: 0.5,
    });
    expect(r.preset.id).toBe('custom');
    // Module: (10 + 0.5) * (3 + 0.5) = 10.5 * 3.5 = 36.75 sq in
    // 144 / 36.75 = 3.918 bricks / sq ft
    expect(r.bricksPerSqFtSingleWythe).toBeCloseTo(144 / 36.75, 4);
  });
});

import { calculateSand, convertSandVolumeWeight } from '../../src/lib/calc/sand';

describe('Sand Calculator', () => {
  const baseSandInput = {
    inputMode: 'dimensions' as const,
    sections: [
      {
        id: 'sec-1',
        name: 'Patio Bedding Base',
        shape: 'rectangle' as const,
        length: 20,
        lengthUnit: 'feet' as const,
        width: 10,
        widthUnit: 'feet' as const,
        depth: 2,
        depthUnit: 'inches' as const,
      },
    ],
    materialId: 'concrete-sand' as const,
    compactionPercent: 0,
    wastePercent: 0,
  };

  it('1. Quick rectangular volume: 20x10 at 2" depth, 0% waste/compaction', () => {
    const r = calculateSand(baseSandInput);
    expect(r.totalAreaSqFt).toBe(200);
    // 200 * (2 / 12) = 33.333 cu ft
    expect(r.netCubicFeet).toBeCloseTo(200 / 6, 4);
    // 33.333 / 27 = 1.234567 cu yd
    expect(r.netCubicYards).toBeCloseTo(200 / (6 * 27), 4);
    expect(r.orderVolumeCubicYards).toBeCloseTo(r.netCubicYards, 4);
    // ASTM C33 concrete sand = 2700 lbs/cu yd
    expect(r.densityLbsPerCuYd).toBe(2700);
    // totalPounds = 1.234567 * 2700 = 3333.33 lbs
    expect(r.totalPounds).toBeCloseTo((200 / 162) * 2700, 2);
    // totalTons = 3333.33 / 2000 = 1.6667 tons
    expect(r.totalTons).toBeCloseTo(r.totalPounds / 2000, 4);
  });

  it('2. Compaction and waste separation: net -> placed -> ordered', () => {
    const r = calculateSand({
      ...baseSandInput,
      compactionPercent: 10,
      wastePercent: 10,
    });
    // netCuYds = 1.234567
    const net = 200 / 162;
    // compactedPlaced = net * 1.10
    expect(r.compactedPlacedCubicYards).toBeCloseTo(net * 1.10, 4);
    // orderVolume = compactedPlaced * 1.10 = net * 1.21
    expect(r.orderVolumeCubicYards).toBeCloseTo(net * 1.10 * 1.10, 4);
    expect(r.orderVolumeCubicFeet).toBeCloseTo(r.orderVolumeCubicYards * 27, 4);
  });

  it('3. Bag counts use verified yield (50 lb bag = 0.50 cu ft yield)', () => {
    const r = calculateSand(baseSandInput);
    // netCubicFeet = 33.333 cu ft
    // bags needed = ceil(33.333 / 0.50) = ceil(66.666) = 67 bags
    expect(r.bags50lbNeeded).toBe(67);
    expect(r.leftoverBagCuFt).toBeCloseTo(67 * 0.50 - 33.3333, 3);
  });

  it('4. Circular geometry: 10 ft diameter circle at 3" depth', () => {
    const r = calculateSand({
      inputMode: 'dimensions',
      sections: [
        {
          id: 'circle-pool',
          name: 'Round Pool Base',
          shape: 'circle',
          diameter: 10,
          diameterUnit: 'feet',
          depth: 3,
          depthUnit: 'inches',
        },
      ],
      materialId: 'masonry-sand',
      compactionPercent: 0,
      wastePercent: 0,
    });
    const expectedArea = Math.PI * 25; // 78.5398 sq ft
    expect(r.totalAreaSqFt).toBeCloseTo(expectedArea, 4);
    const expectedCuFt = expectedArea * 0.25; // 19.635 cu ft
    expect(r.netCubicFeet).toBeCloseTo(expectedCuFt, 4);
    expect(r.densityLbsPerCuYd).toBe(2600); // Masonry sand
  });

  it('5. Multi-section take-off aggregates area and volumes cleanly', () => {
    const r = calculateSand({
      inputMode: 'dimensions',
      sections: [
        {
          id: 's1',
          name: 'Zone A',
          shape: 'rectangle',
          length: 10,
          lengthUnit: 'feet',
          width: 10,
          widthUnit: 'feet',
          depth: 2,
          depthUnit: 'inches',
        },
        {
          id: 's2',
          name: 'Zone B',
          shape: 'rectangle',
          length: 10,
          lengthUnit: 'feet',
          width: 10,
          widthUnit: 'feet',
          depth: 2,
          depthUnit: 'inches',
        },
      ],
      materialId: 'concrete-sand',
      compactionPercent: 0,
      wastePercent: 0,
    });
    expect(r.totalAreaSqFt).toBe(200);
    expect(r.sectionBreakdown.length).toBe(2);
    expect(r.netCubicFeet).toBeCloseTo(200 / 6, 4);
  });

  it('6. Known area mode calculates volume from direct surface area', () => {
    const r = calculateSand({
      inputMode: 'area',
      sections: [],
      knownArea: 500,
      knownAreaUnit: 'sqFt',
      knownAreaDepth: 1,
      knownAreaDepthUnit: 'inches',
      materialId: 'paver-bedding-sand',
      compactionPercent: 5,
      wastePercent: 5,
    });
    expect(r.totalAreaSqFt).toBe(500);
    // 500 * (1 / 12) = 41.6667 cu ft
    expect(r.netCubicFeet).toBeCloseTo(500 / 12, 4);
  });

  it('7. Direct volume mode converts direct cubic yards accurately', () => {
    const r = calculateSand({
      inputMode: 'direct-volume',
      sections: [],
      directVolume: 5,
      directVolumeUnit: 'cubicYards',
      materialId: 'dry-sand',
      compactionPercent: 0,
      wastePercent: 0,
    });
    expect(r.netCubicYards).toBe(5);
    expect(r.netCubicFeet).toBe(135);
    // 5 cu yd * 2600 lbs = 13000 lbs = 6.5 tons
    expect(r.totalPounds).toBe(13000);
    expect(r.totalTons).toBe(6.5);
  });

  it('8. Custom density override is applied accurately', () => {
    const r = calculateSand({
      ...baseSandInput,
      materialId: 'custom',
      customDensityLbsPerCuYd: 3000,
    });
    expect(r.densityLbsPerCuYd).toBe(3000);
    expect(r.densityTonsPerCuYd).toBe(1.5);
    expect(r.totalPounds).toBeCloseTo(r.orderVolumeCubicYards * 3000, 2);
  });

  it('9. Bag vs Bulk comparison calculates costs and cheaper option', () => {
    const r = calculateSand({
      ...baseSandInput,
      pricingUnit: 'cubic_yard',
      unitPrice: 50, // $50/yd bulk
      deliveryFee: 75, // $75 delivery
      bagPrice: 5.0, // $5.00 per 50lb bag
    });
    expect(r.bagVsBulkComparison.canCompare).toBe(true);
    // 67 bags * $5 = $335
    expect(r.bagVsBulkComparison.bagTotalCost).toBe(67 * 5.0);
    // Bulk: 1.234567 yds * $50 + $75 = $61.73 + $75 = $136.73
    const expectedBulk = r.orderVolumeCubicYards * 50 + 75;
    expect(r.bagVsBulkComparison.bulkTotalCost).toBeCloseTo(expectedBulk, 2);
    expect(r.bagVsBulkComparison.cheaperOption).toBe('bulk');
  });

  it('10. Reverse volume/weight converter works bidirectionally', () => {
    // 2 cu yds at 2700 lbs/cu yd = 5400 lbs = 2.7 tons
    const res1 = convertSandVolumeWeight({ volumeCuYds: 2, densityLbsPerCuYd: 2700 });
    expect(res1.weightTons).toBe(2.7);
    expect(res1.weightLbs).toBe(5400);
    expect(res1.volumeCuFt).toBe(54);

    // 5.4 tons at 2700 lbs/cu yd = 10800 lbs / 2700 = 4.0 cu yds
    const res2 = convertSandVolumeWeight({ weightTons: 5.4, densityLbsPerCuYd: 2700 });
    expect(res2.volumeCuYds).toBe(4.0);
    expect(res2.volumeCuFt).toBe(108);
  });
});

import { calculateAsphalt, convertAsphaltTonnageCoverage } from '../../src/lib/calc/asphalt';

describe('Asphalt Calculator', () => {
  const baseAsphaltInput = {
    inputMode: 'dimensions' as const,
    sections: [
      {
        id: 'sec-1',
        name: 'Main Driveway',
        shape: 'rectangle' as const,
        length: 20,
        lengthUnit: 'feet' as const,
        width: 10,
        widthUnit: 'feet' as const,
        compactedThicknessInches: 2.5,
      },
    ],
    materialId: 'hma-dense' as const,
    wastePercent: 0,
  };

  it('1. Standard rectangular driveway: 20×10 at 2.5" thick, 145 lb/cu ft, 0% waste', () => {
    const r = calculateAsphalt(baseAsphaltInput);
    expect(r.totalAreaSqFt).toBe(200);
    expect(r.totalAreaSqYards).toBeCloseTo(200 / 9, 4);
    // 200 * (2.5 / 12) = 41.6667 cu ft
    expect(r.compactedVolumeCuFt).toBeCloseTo(200 * (2.5 / 12), 4);
    // 41.6667 / 27 = 1.5432 cu yds
    expect(r.compactedVolumeCuYds).toBeCloseTo(200 * (2.5 / 324), 4);
    // 41.6667 * 145 = 6041.67 lbs
    expect(r.totalPounds).toBeCloseTo((200 * (2.5 / 12)) * 145, 2);
    // 6041.67 / 2000 = 3.0208 tons
    expect(r.netTons).toBeCloseTo(r.totalPounds / 2000, 4);
    expect(r.orderTons).toBeCloseTo(r.netTons, 4);
    // Loose thickness: 2.5 * 1.25 = 3.125"
    expect(r.estimatedLooseThicknessInches).toBeCloseTo(3.125, 3);
  });

  it('2. Waste allowance correctly increases order tonnage', () => {
    const r = calculateAsphalt({
      ...baseAsphaltInput,
      wastePercent: 10,
    });
    expect(r.orderTons).toBeCloseTo(r.netTons * 1.10, 4);
  });

  it('3. Supplier order increment rounding works (e.g. 0.5 ton increments)', () => {
    const r = calculateAsphalt({
      ...baseAsphaltInput,
      wastePercent: 0,
      supplierIncrementTons: 0.5,
    });
    // netTons = 3.0208 -> rounds up to 3.50 tons
    expect(r.billedTons).toBe(3.5);
  });

  it('4. Recycled Asphalt Millings (RAP) uses correct lower density (105 lb/cu ft)', () => {
    const r = calculateAsphalt({
      ...baseAsphaltInput,
      materialId: 'millings',
    });
    expect(r.densityLbPerCuFt).toBe(105.0);
    // 41.6667 * 105 = 4375 lbs = 2.1875 tons
    expect(r.netTons).toBeCloseTo((200 * (2.5 / 12) * 105) / 2000, 4);
    expect(r.netTons).toBeLessThan(3.0); // Definitely lighter than hot mix!
  });

  it('5. Trapezoidal flared driveway apron calculates accurate area and tonnage', () => {
    const r = calculateAsphalt({
      inputMode: 'dimensions',
      sections: [
        {
          id: 'apron',
          name: 'Flared Apron',
          shape: 'trapezoid',
          length: 10,
          lengthUnit: 'feet',
          width: 12, // top width
          width2: 18, // road flared width
          widthUnit: 'feet',
          compactedThicknessInches: 2.5,
        },
      ],
      materialId: 'hma-dense',
      wastePercent: 0,
    });
    // Trapezoid area: 10 * ((12 + 18) / 2) = 10 * 15 = 150 sq ft
    expect(r.totalAreaSqFt).toBe(150);
    expect(r.compactedVolumeCuFt).toBeCloseTo(150 * (2.5 / 12), 4);
  });

  it('6. Multi-section paving takeoff aggregates areas and volumes cleanly', () => {
    const r = calculateAsphalt({
      inputMode: 'dimensions',
      sections: [
        {
          id: 's1',
          name: 'Main Driveway',
          shape: 'rectangle',
          length: 40,
          lengthUnit: 'feet',
          width: 12,
          widthUnit: 'feet',
          compactedThicknessInches: 2.5,
        },
        {
          id: 's2',
          name: 'Parking Turnaround',
          shape: 'rectangle',
          length: 20,
          lengthUnit: 'feet',
          width: 20,
          widthUnit: 'feet',
          compactedThicknessInches: 2.5,
        },
      ],
      materialId: 'hma-dense',
      wastePercent: 5,
    });
    // 40*12 = 480 sq ft; 20*20 = 400 sq ft -> Total = 880 sq ft
    expect(r.totalAreaSqFt).toBe(880);
    expect(r.sectionBreakdown.length).toBe(2);
    expect(r.netTons).toBeCloseTo(((880 * (2.5 / 12) * 145) / 2000), 4);
  });

  it('7. Known surface area input mode computes tonnage directly', () => {
    const r = calculateAsphalt({
      inputMode: 'area',
      sections: [],
      knownArea: 1000,
      knownAreaUnit: 'sqFt',
      knownThicknessInches: 3.0,
      materialId: 'hma-dense',
      wastePercent: 0,
    });
    expect(r.totalAreaSqFt).toBe(1000);
    // 1000 * (3.0 / 12) = 250 cu ft
    expect(r.compactedVolumeCuFt).toBe(250);
    // 250 * 145 / 2000 = 18.125 tons
    expect(r.netTons).toBe(18.125);
  });

  it('8. Direct tonnage input mode reverse-infers volume', () => {
    const r = calculateAsphalt({
      inputMode: 'tonnage',
      sections: [],
      directTonnage: 10.0,
      materialId: 'hma-dense',
      wastePercent: 0,
    });
    expect(r.netTons).toBe(10.0);
    // 10 tons = 20,000 lbs. Cu ft = 20000 / 145 = 137.931 cu ft
    expect(r.compactedVolumeCuFt).toBeCloseTo(20000 / 145, 3);
  });

  it('9. Truckload planning accurately computes loads and remaining capacity', () => {
    const r = calculateAsphalt({
      ...baseAsphaltInput,
      inputMode: 'area',
      knownArea: 1500,
      knownAreaUnit: 'sqFt',
      knownThicknessInches: 2.5,
      truckCapacityTons: 14.0, // standard tandem
      wastePercent: 0,
    });
    // Net tons = (1500 * (2.5 / 12) * 145) / 2000 = 22.656 tons
    // 22.656 / 14 = 1.618 -> 2 truckloads
    expect(r.truckloadsNeeded).toBe(2);
    expect(r.lastTruckloadTons).toBeCloseTo(22.65625 - 14.0, 3);
    expect(r.unusedTruckCapacityTons).toBeCloseTo(14.0 - r.lastTruckloadTons, 3);
  });

  it('10. Optional gravel base layer calculations', () => {
    const r = calculateAsphalt({
      ...baseAsphaltInput,
      includeGravelBase: true,
      gravelBaseDepthInches: 6.0,
    });
    // 200 sq ft at 6" (0.5 ft) = 100 cu ft
    // 100 / 27 * 1.10 = 4.074 cu yds
    expect(r.gravelBaseVolumeCuYds).toBeCloseTo((100 / 27) * 1.10, 3);
    // 4.074 cu yds * 1.35 tons/yd = 5.50 tons
    expect(r.gravelBaseTons).toBeCloseTo(r.gravelBaseVolumeCuYds * 1.35, 3);
  });

  it('11. Optional two-lift breakdown computes separate binder and surface tonnage', () => {
    const r = calculateAsphalt({
      ...baseAsphaltInput,
      hasTwoLifts: true,
      binderThicknessInches: 2.0,
      surfaceThicknessInches: 1.5,
      wastePercent: 0,
    });
    expect(r.liftBreakdown).toBeDefined();
    // 200 sq ft, 2" binder at 147 lb/ft³
    const expectedBinder = (200 * (2 / 12) * 147) / 2000;
    expect(r.liftBreakdown?.binderTons).toBeCloseTo(expectedBinder, 4);
    // 200 sq ft, 1.5" surface at 143 lb/ft³
    const expectedSurface = (200 * (1.5 / 12) * 143) / 2000;
    expect(r.liftBreakdown?.surfaceTons).toBeCloseTo(expectedSurface, 4);
  });

  it('12. Reversible conversion helper: tonnage <-> coverage works accurately', () => {
    // 1 ton of HMA (145 lb/ft³) at 2.5" thick
    // Cu ft = 2000 / 145 = 13.7931 cu ft. Sq ft = 13.7931 * (12 / 2.5) = 66.2069 sq ft
    const res1 = convertAsphaltTonnageCoverage({ tons: 1.0, thicknessInches: 2.5, densityLbPerCuFt: 145.0 });
    expect(res1.sqFt).toBeCloseTo(66.2069, 3);
    expect(res1.sqYards).toBeCloseTo(66.2069 / 9, 3);

    // 66.2069 sq ft should convert back to 1.0 ton
    const res2 = convertAsphaltTonnageCoverage({ sqFt: 66.2069, thicknessInches: 2.5, densityLbPerCuFt: 145.0 });
    expect(res2.tons).toBeCloseTo(1.0, 3);
  });
});

describe('Pre-Live Audit Edge Case & Regression Tests', () => {
  it('1. Patio planner handles 0 length/width safely without phantom base or geotextile', () => {
    const r = calculatePatioPlan({
      patioLengthFeet: 0,
      patioWidthFeet: 0,
      paverLengthInches: 8,
      paverWidthInches: 4,
      paverWastePercent: 10,
      baseDepthInches: 4,
      baseWastePercent: 10,
      beddingDepthInches: 1,
      beddingWastePercent: 5,
      includeEdgeRestraints: true,
      includeGeotextileFabric: true,
    });
    expect(r.patioAreaSqFt).toBe(0);
    expect(r.baseCubicFeet).toBe(0);
    expect(r.baseTons).toBe(0);
    expect(r.beddingCubicFeet).toBe(0);
    expect(r.polymericSandBags50lb).toBe(0);
    expect(r.geotextileSqFt).toBe(0);
    expect(r.edgeRestraintLinearFt).toBe(0);
  });

  it('2. Concrete slab cost calculator with zero area returns 0 billed yards and no short load fee', () => {
    const r = calculateConcreteSlabCost({
      areas: [{ length: 0, lengthUnit: 'feet', width: 0, widthUnit: 'feet' }],
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      bagSizeLabel: '80lb',
      pricePerBag: null,
      pricePerCubicYard: 150,
      deliveryFee: null,
      shortLoadFee: 120,
      shortLoadThresholdYards: 4,
      excavationCostPerSqFt: null,
      gravelBaseCostPerSqFt: null,
      formworkCostPerLinFt: null,
      rebarCostPerSqFt: null,
      vaporBarrierCostPerSqFt: null,
      laborCostPerSqFt: null,
      finishCostPerSqFt: null,
      pumpFee: null,
      taxPercent: null,
      contingencyPercent: null,
      otherCost: null,
    });
    expect(r.totalAreaSqFt).toBe(0);
    expect(r.netCubicYards).toBe(0);
    expect(r.billedCubicYards).toBe(0);
    expect(r.shortLoadApplied).toBe(false);
    expect(r.concreteSubtotal).toBe(0);
  });

  it('3. Asphalt calculator multi-section breakdown stores individual section cubic feet', () => {
    const r = calculateAsphalt({
      inputMode: 'dimensions',
      sections: [
        { id: 'sec-1', name: 'Main Driveway', shape: 'rectangle', length: 20, lengthUnit: 'feet', width: 10, widthUnit: 'feet', compactedThicknessInches: 2.5 },
        { id: 'sec-2', name: 'Turnaround Pad', shape: 'rectangle', length: 10, lengthUnit: 'feet', width: 10, widthUnit: 'feet', compactedThicknessInches: 2.5 },
      ],
      materialId: 'hma-dense',
      wastePercent: 0,
    });
    expect(r.sectionBreakdown).toHaveLength(2);
    // sec-1: 200 sq ft * (2.5/12) = 41.6667 cu ft
    expect(r.sectionBreakdown[0].netCuFt).toBeCloseTo(41.6667, 3);
    // sec-2: 100 sq ft * (2.5/12) = 20.8333 cu ft (must NOT be cumulative 62.5!)
    expect(r.sectionBreakdown[1].netCuFt).toBeCloseTo(20.8333, 3);
  });
});

import { calculatePavers, PAVER_PRESETS, LAYING_PATTERNS } from '../../src/lib/calc/paver';

describe('Paver Calculator', () => {
  const basePaverInput = {
    projectType: 'patio' as const,
    inputMode: 'dimensions' as const,
    length: 16,
    lengthUnit: 'feet' as const,
    width: 12,
    widthUnit: 'feet' as const,
    presetId: '4x8-holland' as const,
    jointWidthInches: 0.125,
    patternId: 'running-bond' as const,
    wastePercent: 0,
    unrestrainedSides: 3 as const,
    includeBase: true,
    baseDepthInches: 4,
    baseCompactionPercent: 15,
    includeBaseShoulder: true,
    includeBedding: true,
    beddingDepthInches: 1.0,
    beddingWastePercent: 5,
    includeJointSand: true,
    jointSandCoverageSqFtPerBag: 75,
    includeEdgeRestraints: true,
    edgeSectionLengthFt: 7.5,
    spikeSpacingInches: 18,
    includeGeotextile: true,
  };

  it('1. Standard rectangular patio: 16×12 (192 sq ft) Holland 4×8 piece count at 0% waste', () => {
    const r = calculatePavers(basePaverInput);
    expect(r.netPavedAreaSqFt).toBe(192);
    // Holland 4x8: (7.87 + 0.125) * (3.94 + 0.125) = 7.995 * 4.065 = 32.499675 sq in = 0.22569 sq ft
    // Pavers per sq ft = 1 / 0.22569 = ~4.4308
    // Theoretical = 192 * 4.4308 = ~850.7 -> round to 851
    expect(r.theoreticalPaverCount).toBeCloseTo(850.7, 0);
    expect(r.orderPaverCount).toBe(851);
  });

  it('2. Waste percentage correctly increases order paver count', () => {
    const r = calculatePavers({
      ...basePaverInput,
      wastePercent: 10,
    });
    // 850.7 * 1.10 = 935.8 -> Math.ceil = 936
    expect(r.orderPaverCount).toBe(936);
    expect(r.wastePercent).toBe(10);
  });

  it('3. Pallet and bundle packaging rounding calculates accurately', () => {
    const r = calculatePavers({
      ...basePaverInput,
      wastePercent: 10,
      piecesPerPallet: 432,
      piecesPerPack: 108,
    });
    // 936 pavers / 432 = 2.16 -> ceil = 3 pallets
    expect(r.palletsNeeded).toBe(3);
    // 936 pavers / 108 = 8.66 -> ceil = 9 packs
    expect(r.packsNeeded).toBe(9);
  });

  it('4. Compacted base aggregate layer includes 15% compaction and 6" shoulder', () => {
    const r = calculatePavers(basePaverInput);
    expect(r.baseIncluded).toBe(true);
    // 3 exposed sides for 16x12: length 16 against house -> exposed = 12 + 12 + 16 = 40 linear feet
    // Shoulder footprint = 192 + (40 * 0.5) = 212 sq ft
    expect(r.baseFootprintSqFt).toBe(212);
    // Compacted Cu Ft = 212 * (4/12) = 70.6667 cu ft = 2.617 cu yds
    expect(r.baseCompactedVolumeCuYds).toBeCloseTo(2.617, 2);
    // Loose bulk with 15% compaction = 2.617 * 1.15 = 3.01 cu yds
    expect(r.baseLooseOrderVolumeCuYds).toBeCloseTo(3.01, 2);
    // Weight at 1.35 tons/yd = 3.01 * 1.35 = ~4.06 tons
    expect(r.baseWeightTons).toBeCloseTo(4.06, 1);
  });

  it('5. Bedding sand layer computes accurate tons and 50-lb bag equivalents', () => {
    const r = calculatePavers(basePaverInput);
    expect(r.beddingIncluded).toBe(true);
    // 192 sq ft * (1/12) ft = 16 cu ft. With 5% waste = 16.8 cu ft = 0.622 cu yds
    expect(r.beddingVolumeCuYds).toBeCloseTo(0.622, 2);
    // Weight = 0.622 * 1.35 tons/yd = 0.84 tons (1,680 lbs)
    expect(r.beddingWeightTons).toBeCloseTo(0.84, 1);
    // Bags: 16.8 cu ft / 0.50 cu ft per 50lb bag = ceil(33.6) = 34 bags
    expect(r.beddingBags50lb).toBe(34);
  });

  it('6. Polymeric joint sand bags calculate based on bag coverage', () => {
    const r = calculatePavers({
      ...basePaverInput,
      jointSandCoverageSqFtPerBag: 75,
    });
    // 192 sq ft / 75 sq ft per bag = 2.56 -> ceil = 3 bags
    expect(r.jointSandBags50lb).toBe(3);
  });

  it('7. Edge restraints and anchoring spikes calculate exposed perimeter', () => {
    const r = calculatePavers(basePaverInput);
    // 3 unrestrained sides: 12 + 12 + 16 = 40 linear feet
    expect(r.edgeRestraintLinearFt).toBe(40);
    // 40 ft / 7.5 ft sticks = 5.33 -> ceil = 6 sticks
    expect(r.edgeRestraintSectionsNeeded).toBe(6);
    // 40 ft / 1.5 ft (18") = 26.66 -> ceil = 27 spikes
    expect(r.edgeSpikesNeeded).toBe(27);
  });

  it('8. Multi-section take-off aggregates independent sections and openings', () => {
    const r = calculatePavers({
      ...basePaverInput,
      inputMode: 'dimensions',
      sections: [
        { id: 'sec-1', name: 'Main Patio', shape: 'rectangle', length: 15, lengthUnit: 'feet', width: 10, widthUnit: 'feet', sharedEdgeFeet: 15 },
        { id: 'sec-2', name: 'Grill Bump-out', shape: 'rectangle', length: 6, lengthUnit: 'feet', width: 5, widthUnit: 'feet', sharedEdgeFeet: 6 },
      ],
      openings: [
        { id: 'op-1', name: 'Fire Pit', length: 3, lengthUnit: 'feet', width: 3, widthUnit: 'feet', count: 1 },
      ],
    });
    // Gross: (15*10) + (6*5) = 150 + 30 = 180 sq ft
    expect(r.totalGrossAreaSqFt).toBe(180);
    // Opening: 3*3 = 9 sq ft
    expect(r.totalOpeningsAreaSqFt).toBe(9);
    // Net: 180 - 9 = 171 sq ft
    expect(r.netPavedAreaSqFt).toBe(171);
    expect(r.sections).toHaveLength(2);
  });

  it('9. Known surface area input mode computes take-off directly', () => {
    const r = calculatePavers({
      ...basePaverInput,
      inputMode: 'area',
      knownArea: 300,
      knownAreaUnit: 'sqFt',
    });
    expect(r.netPavedAreaSqFt).toBe(300);
    expect(r.theoreticalPaverCount).toBeCloseTo(300 * r.paversPerSqFt, 0);
  });

  it('10. Itemized project cost estimating reconciles materials, labor, and grand total', () => {
    const r = calculatePavers({
      ...basePaverInput,
      pricePerPaverPiece: 1.00,
      pricePerBaseTon: 35.00,
      pricePerSandTon: 45.00,
      pricePerJointSandBag: 25.00,
      pricePerEdgingPiece: 12.00,
      deliveryFee: 100,
      laborCostPerSqFt: 10.00,
      salesTaxPercent: 6,
    });
    expect(r.hasCostData).toBe(true);
    // Paver cost: 851 * 1.00 = $851
    // Base cost: ~4.06 tons * 35 = ~$142.10
    // Bedding: ~0.84 tons * 45 = ~$37.80
    // Joint sand: 3 * 25 = $75
    // Edging: 6 * 12 = $72
    // Labor: 192 * 10 = $1,920
    // Delivery: $100
    expect(r.materialSubtotal).toBeGreaterThan(1100);
    expect(r.laborSubtotal).toBe(1920);
    expect(r.deliverySubtotal).toBe(100);
    expect(r.grandTotal).toBeCloseTo(r.subtotalBeforeTax * 1.06, 1);
    expect(r.costPerSqFt).toBeCloseTo(r.grandTotal / 192, 2);
  });

  it('11. Edge cases: zero length/width returns safe 0 quantities without NaN', () => {
    const r = calculatePavers({
      ...basePaverInput,
      length: 0,
      width: 0,
    });
    expect(r.netPavedAreaSqFt).toBe(0);
    expect(r.orderPaverCount).toBe(0);
    expect(r.palletsNeeded).toBe(0);
    expect(r.baseWeightTons).toBe(0);
    expect(r.beddingWeightTons).toBe(0);
    expect(r.jointSandBags50lb).toBe(0);
    expect(r.edgeRestraintSectionsNeeded).toBe(0);
  });

  it('12. Custom paver dimensions are accurately supported', () => {
    const r = calculatePavers({
      ...basePaverInput,
      presetId: 'custom',
      customDimensions: {
        lengthInches: 12.0,
        widthInches: 12.0,
        thicknessInches: 2.0,
      },
      jointWidthInches: 0.25, // 1/4" joint
    });
    // Module: 12.25 * 12.25 = 150.0625 sq in = 1.0421 sq ft
    expect(r.moduleAreaSqFt).toBeCloseTo(150.0625 / 144, 4);
    // 192 / 1.0421 = ~184.2 -> round to 184
    expect(r.theoreticalPaverCount).toBeCloseTo(184.2, 0);
  });
});

import {
  calculateRebar,
  resolveBarSpec,
  buildRebarBBSCSV,
  REBAR_STANDARDS,
} from '../../src/lib/calc/rebar';

describe('Rebar Calculator (TEA-283)', () => {
  it('1. Quick Weight ASTM #4: 200 ft run at 0% waste returns exact nominal mass and rough stock count', () => {
    const r = calculateRebar({
      mode: 'quick',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 0,
      quickInputType: 'total_length',
      quickBarId: '#4',
      quickTotalLength: 200,
      quickLengthUnit: 'feet',
    });
    expect(r.isValid).toBe(true);
    expect(r.netStraightLengthFt).toBe(200);
    // 200 * 0.668 = 133.6 lb
    expect(r.netWeightLbs).toBeCloseTo(133.6, 2);
    expect(r.orderWeightLbs).toBeCloseTo(133.6, 2);
    expect(r.roughTotalStockBars).toBe(10);
  });

  it('2. Quick Weight IS 1786 Metric 12mm stock bars with 10% waste separates net from order quantity', () => {
    const r = calculateRebar({
      mode: 'quick',
      standardId: 'is-1786',
      stockBarLength: 12,
      stockBarUnit: 'meters',
      wastePercent: 10,
      quickInputType: 'stock_bars',
      quickBarId: '12mm',
      quickStockBarCount: 25,
    });
    // 25 * 12m = 300m. IS 1786 12mm = 0.888 kg/m -> net = 266.4 kg
    expect(r.netWeightKg).toBeCloseTo(266.4, 2);
    // With 10% waste -> 330m -> 293.04 kg -> ceil(330 / 12) = 28 rough stock sticks
    expect(r.orderLengthM).toBeCloseTo(330, 1);
    expect(r.orderWeightKg).toBeCloseTo(293.04, 2);
    expect(r.orderWeightMetricTonnes).toBeCloseTo(0.29304, 4);
    expect(r.roughTotalStockBars).toBe(28);
  });

  it('3. Standard tables stay isolated: ASTM #4 vs IS 1786 12mm vs EN 10080 B16', () => {
    const astm4 = resolveBarSpec('astm-a615', '#4');
    const is12 = resolveBarSpec('is-1786', '12mm');
    const is16 = resolveBarSpec('is-1786', '16mm');
    const en16 = resolveBarSpec('en-10080', 'B16');

    expect(astm4.weightLbPerFt).toBe(0.668);
    expect(is12.massKgPerM).toBe(0.888);
    expect(is12.massKgPerM).not.toBeCloseTo(astm4.massKgPerM, 2);
    expect(is16.massKgPerM).toBe(1.580);
    expect(en16.massKgPerM).toBe(1.578);
  });

  it('4. Custom bar specification computes 7850 kg/m³ cross-check and honors user unit mass override', () => {
    const theo = resolveBarSpec('custom', 'custom', {
      diameterValue: 16,
      diameterUnit: 'mm',
    });
    expect(theo.isUserUnitMass).toBe(false);
    // pi * 16^2 / 4 * 7850 / 1e6 = 1.5783 kg/m
    expect(theo.massKgPerM).toBeCloseTo(1.5783, 3);

    const override = resolveBarSpec('custom', 'custom', {
      diameterValue: 16,
      diameterUnit: 'mm',
      customMassValue: 1.62,
      customMassUnit: 'kg_per_m',
    });
    expect(override.isUserUnitMass).toBe(true);
    expect(override.massKgPerM).toBe(1.62);
    expect(override.theoreticalMassKgPerM).toBeCloseTo(1.5783, 3);
  });

  it('5. Slab grid guarantees equalized actual spacing never exceeds max spacing', () => {
    // Worked example: 20' x 12' slab, 3" clear cover, #4 bars, 18" max spacing, single mat
    const r = calculateRebar({
      mode: 'grid',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 5,
      gridPanelLength: 20,
      gridLengthUnit: 'feet',
      gridPanelWidth: 12,
      gridWidthUnit: 'feet',
      gridOffsetConvention: 'clear_cover',
      gridEdgeOffset: 3,
      gridEdgeOffsetUnit: 'inches',
      gridLayerCount: 1,
      gridXBarId: '#4',
      gridXMaxSpacing: 18,
      gridXSpacingUnit: 'inches',
      gridYBarId: '#4',
      gridYMaxSpacing: 18,
      gridYSpacingUnit: 'inches',
    });
    expect(r.isValid).toBe(true);
    expect(r.gridBreakdown).toBeDefined();
    const x = r.gridBreakdown!.xDirection;
    const y = r.gridBreakdown!.yDirection;

    // X cut = 20 - 0.5 = 19.5 ft. Usable across Y = 144 - 2*(3 + 0.25) = 137.5" -> ceil(137.5/18) + 1 = 8 + 1 = 9 bars!
    expect(x.barCount).toBe(9);
    expect(x.straightCutLengthFt).toBeCloseTo(19.5, 4);
    expect(x.actualSpacingInches).toBeCloseTo(137.5 / 8, 2);
    expect(x.actualSpacingInches).toBeLessThanOrEqual(18 + 1e-6);

    expect(y.barCount).toBe(14);
    expect(y.straightCutLengthFt).toBeCloseTo(11.5, 4);
    expect(y.actualSpacingInches).toBeCloseTo(233.5 / 13, 2);
    expect(y.actualSpacingInches).toBeLessThanOrEqual(18 + 1e-6);

    // Worked example totals
    expect(r.netStraightLengthFt).toBeCloseTo(336.5, 2);
    expect(r.netWeightLbs).toBeCloseTo(224.78, 1);
    expect(r.orderLengthFt).toBeCloseTo(353.325, 2);
    expect(r.orderWeightLbs).toBeCloseTo(236.02, 1);
    expect(r.roughTotalStockBars).toBe(18);
  });

  it('6. Double mat doubles bar count and weight vs single mat; centerline vs clear cover distinction', () => {
    const base = {
      mode: 'grid' as const,
      standardId: 'astm-a615' as const,
      stockBarLength: 20,
      stockBarUnit: 'feet' as const,
      wastePercent: 0,
      gridPanelLength: 10,
      gridLengthUnit: 'feet' as const,
      gridPanelWidth: 10,
      gridWidthUnit: 'feet' as const,
      gridOffsetConvention: 'centerline' as const,
      gridEdgeOffset: 3,
      gridEdgeOffsetUnit: 'inches' as const,
      gridXBarId: '#4',
      gridXMaxSpacing: 18,
      gridXSpacingUnit: 'inches' as const,
      gridYBarId: '#4',
      gridYMaxSpacing: 18,
      gridYSpacingUnit: 'inches' as const,
    };
    const single = calculateRebar({ ...base, gridLayerCount: 1 });
    const double = calculateRebar({ ...base, gridLayerCount: 2 });
    expect(double.totalBarCount).toBe(single.totalBarCount * 2);
    expect(double.netWeightLbs).toBeCloseTo(single.netWeightLbs * 2, 4);

    // Centerline 3" on 10 ft = 114" usable -> ceil(114/18) + 1 = 7 + 1 = 8 bars -> 114/7 = 16.286"
    expect(single.gridBreakdown!.xDirection.barCount).toBe(8);
    expect(single.gridBreakdown!.xDirection.actualSpacingInches).toBeCloseTo(114 / 7, 3);
  });

  it('7. Grid lap splices and hooks add explicitly without duplicate waste application', () => {
    // 35 ft x 10 ft grid with 3" cover -> X cut length = 34.5 ft > 20 ft stock -> 1 splice per X bar!
    const r = calculateRebar({
      mode: 'grid',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 10,
      gridPanelLength: 35,
      gridLengthUnit: 'feet',
      gridPanelWidth: 10,
      gridWidthUnit: 'feet',
      gridOffsetConvention: 'centerline',
      gridEdgeOffset: 3,
      gridEdgeOffsetUnit: 'inches',
      gridLayerCount: 1,
      gridXBarId: '#4',
      gridXMaxSpacing: 18,
      gridXSpacingUnit: 'inches',
      gridYBarId: '#4',
      gridYMaxSpacing: 18,
      gridYSpacingUnit: 'inches',
      gridEnableAutoLap: true,
      gridUserLapLength: 24, // 2 ft user lap
      gridUserLapUnit: 'inches',
      gridHookPerBar: 12, // 1 ft schedule hook per bar
      gridHookUnit: 'inches',
    });
    const x = r.gridBreakdown!.xDirection;
    const y = r.gridBreakdown!.yDirection;
    expect(x.splicesPerBar).toBe(1);
    expect(y.splicesPerBar).toBe(0);
    expect(r.lapSpliceLengthFt).toBeCloseTo(x.barCount * 2.0, 4);
    expect(r.hookBendLengthFt).toBeCloseTo((x.barCount + y.barCount) * 1.0, 4);
    expect(r.orderLengthFt).toBeCloseTo((r.netStraightLengthFt + r.hookBendLengthFt + r.lapSpliceLengthFt) * 1.1, 4);
  });

  it('8. Member take-off (4 repeated columns) multiplies vertical and tie steel accurately', () => {
    const r = calculateRebar({
      mode: 'member',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 0,
      memberType: 'column',
      memberRepeatCount: 4,
      memberSpanLength: 10,
      memberSpanUnit: 'feet',
      memberCover: 1.5,
      memberCoverUnit: 'inches',
      memberMainBarId: '#6',
      memberMainBarCount: 6, // 6 #6 vertical bars per column -> 24 total
      memberIncludeTransverse: true,
      memberTransverseBarId: '#3',
      memberTransverseSpacing: 6,
      memberTransverseSpacingUnit: 'inches',
      memberTransverseCutLength: 4.5,
      memberTransverseCutUnit: 'feet',
    });
    expect(r.isValid).toBe(true);
    expect(r.groupedByBarSize).toHaveLength(2);
    const colMain = r.groupedByBarSize.find((g) => g.barId === '#6')!;
    const colTies = r.groupedByBarSize.find((g) => g.barId === '#3')!;
    expect(colMain.totalBarsCount).toBe(24);
    // Column cover subtracted once at top: 10 - 0.125 = 9.875 ft per vertical bar
    expect(colMain.netStraightLengthFt).toBeCloseTo(24 * 9.875, 3);
    expect(colTies.totalBarsCount).toBeGreaterThan(0);
  });

  it('9. Multi-row BBS aggregates by bar size and generates preliminary CSV export', () => {
    const r = calculateRebar({
      mode: 'bbs',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 5,
      bbsRows: [
        {
          id: 'r1',
          barMark: 'B1',
          description: 'Beam Bottom',
          shapeLabel: 'Straight',
          barId: '#5',
          memberCount: 2,
          barsPerMember: 3,
          singleSegmentLength: 18,
          lengthUnit: 'feet',
          hookAdditionPerBar: 12,
          hookUnit: 'inches',
          lapAdditionPerBar: 0,
          lapUnit: 'inches',
        },
        {
          id: 'r2',
          barMark: 'S1',
          description: 'Slab Grid',
          shapeLabel: 'Straight',
          barId: '#4',
          memberCount: 1,
          barsPerMember: 10,
          singleSegmentLength: 12,
          lengthUnit: 'feet',
          hookAdditionPerBar: 0,
          hookUnit: 'inches',
          lapAdditionPerBar: 0,
          lapUnit: 'inches',
        },
      ],
    });
    expect(r.totalBarCount).toBe(16);
    expect(r.groupedByBarSize).toHaveLength(2);
    const csv = buildRebarBBSCSV(r);
    expect(csv).toContain('PRELIMINARY REBAR TAKE-OFF SCHEDULE');
    expect(csv).toContain('B1');
    expect(csv).toContain('S1');
  });

  it('10. Pricing is completely optional and reconciles weight rate + fabrication + delivery + tax', () => {
    const noPrice = calculateRebar({
      mode: 'quick',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 0,
      quickInputType: 'total_length',
      quickBarId: '#5',
      quickTotalLength: 1000,
      quickLengthUnit: 'feet',
    });
    expect(noPrice.hasCostData).toBe(false);
    expect(noPrice.grandTotal).toBe(0);

    const priced = calculateRebar({
      mode: 'quick',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 0,
      quickInputType: 'total_length',
      quickBarId: '#5',
      quickTotalLength: 1000, // 1043 lb = 0.5215 short tons
      quickLengthUnit: 'feet',
      priceUnit: 'per_lb',
      uniformUnitPrice: 1.0, // $1.00 / lb -> $1,043
      deliveryFee: 100,
      fabricationFee: 50,
      accessoriesCost: 25,
      taxPercent: 10,
    });
    expect(priced.hasCostData).toBe(true);
    expect(priced.steelCostSubtotal).toBeCloseTo(1043.0, 2);
    expect(priced.subtotalBeforeTax).toBeCloseTo(1218.0, 2);
    expect(priced.taxSubtotal).toBeCloseTo(121.8, 2);
    expect(priced.grandTotal).toBeCloseTo(1339.8, 2);
  });

  it('11. Validation rejects impossible cover and prevents NaN outputs', () => {
    const bad = calculateRebar({
      mode: 'grid',
      standardId: 'astm-a615',
      stockBarLength: 20,
      stockBarUnit: 'feet',
      wastePercent: 0,
      gridPanelLength: 2,
      gridLengthUnit: 'feet',
      gridPanelWidth: 2,
      gridWidthUnit: 'feet',
      gridOffsetConvention: 'clear_cover',
      gridEdgeOffset: 15, // 30" total > 24" panel
      gridEdgeOffsetUnit: 'inches',
    });
    expect(bad.isValid).toBe(false);
    expect(bad.validationErrors.length).toBeGreaterThan(0);
    expect(bad.totalBarCount).toBe(0);
    expect(Number.isNaN(bad.orderWeightLbs)).toBe(false);
  });
});

describe('Concrete Patio Cost Calculator', () => {
  it('1. 12×16 patio @ 4" w/ 10% waste separates net, waste, billed yards, bags & unformed wall edge', () => {
    const res = calculateConcretePatio({
      scope: 'new',
      finish: 'broom',
      sections: [
        {
          id: 's1',
          label: 'Main Patio',
          shape: 'rectangle',
          length: 16,
          lengthUnit: 'feet',
          width: 12,
          widthUnit: 'feet',
          unformedEdgeLength: 16,
          unformedEdgeUnit: 'feet',
        },
      ],
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
      baseDepthInches: 4,
      baseCompactionPercent: 15,
    });

    expect(res.isValid).toBe(true);
    expect(res.netAreaSqFt).toBeCloseTo(192, 4);
    expect(res.grossPerimeterFt).toBeCloseTo(56, 4);
    expect(res.exposedPerimeterFt).toBeCloseTo(40, 4);
    expect(res.netCubicFeet).toBeCloseTo(64, 4);
    expect(res.netCubicYards).toBeCloseTo(64 / 27, 4);
    expect(res.wasteAdjustedCubicYards).toBeCloseTo((64 / 27) * 1.1, 4);
    expect(res.billedCubicYards).toBe(2.75);
    expect(res.bags80lb).toBe(118);
    expect(res.bags60lb).toBe(157);
    expect(res.bags50lb).toBe(188);
    expect(res.baseCompactedCubicYards).toBeCloseTo(64 / 27, 4);
    expect(res.baseOrderCubicYards).toBeCloseTo((64 / 27) * 1.15, 4);
    expect(res.baseEstimatedTons).toBeCloseTo(((64 / 27) * 1.15 * 2700) / 2000, 4);
    expect(res.hasCostData).toBe(false);
    expect(res.missingPriceKeys).toContain('concrete');
  });

  it('2. Multi-section patio deducts shared internal pour edges cleanly and subtracts circular cutouts', () => {
    const res = calculateConcretePatio({
      scope: 'new',
      finish: 'broom',
      sections: [
        { id: 'a', label: 'Main', shape: 'rectangle', length: 16, lengthUnit: 'feet', width: 10, widthUnit: 'feet' },
        { id: 'b', label: 'Side', shape: 'rectangle', length: 8, lengthUnit: 'feet', width: 8, widthUnit: 'feet' },
      ],
      sharedInternalEdgeFt: 8,
      cutouts: [
        { id: 'c1', label: 'Fire Pit', shape: 'circle', diameter: 4, diameterUnit: 'feet', addsInternalFormwork: true },
      ],
      thicknessInches: 4,
      wastePercent: 0,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
    });

    expect(res.isValid).toBe(true);
    const circleArea = Math.PI * 4;
    const circlePerim = Math.PI * 4;
    expect(res.grossAreaSqFt).toBeCloseTo(224, 4);
    expect(res.cutoutAreaSqFt).toBeCloseTo(circleArea, 4);
    expect(res.netAreaSqFt).toBeCloseTo(224 - circleArea, 4);
    expect(res.exposedPerimeterFt).toBeCloseTo(68 + circlePerim, 4);
  });

  it('3. Rejects excessive cutouts without NaN and preserves metric/imperial parity', () => {
    const invalid = calculateConcretePatio({
      scope: 'new',
      finish: 'broom',
      sections: [{ id: 'a', label: 'Main', shape: 'rectangle', length: 10, lengthUnit: 'feet', width: 10, widthUnit: 'feet' }],
      cutouts: [{ id: 'c', label: 'Huge', shape: 'known_area', knownArea: 120, knownAreaUnit: 'sq_ft' }],
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.netCubicYards).toBe(0);
    expect(Number.isNaN(invalid.billedCubicYards)).toBe(false);

    const impCircle = calculateConcretePatio({
      scope: 'new',
      finish: 'broom',
      sections: [{ id: 'c', label: 'Round', shape: 'circle', diameter: 14, diameterUnit: 'feet' }],
      thicknessInches: 4,
      wastePercent: 0,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
    });
    const metCircle = calculateConcretePatio({
      scope: 'new',
      finish: 'broom',
      sections: [{ id: 'c', label: 'Round', shape: 'circle', diameter: 4.2672, diameterUnit: 'meters' }],
      thicknessInches: 4,
      wastePercent: 0,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
    });
    expect(metCircle.netAreaSqFt).toBeCloseTo(impCircle.netAreaSqFt, 2);
    expect(metCircle.netCubicYards).toBeCloseTo(impCircle.netCubicYards, 3);
  });

  it('4. Resurfacing uses overlay bag model with zero ready-mix/demo/base leakage', () => {
    const res = calculateConcretePatio({
      scope: 'resurfacing',
      finish: 'stamped',
      sections: [{ id: 's1', label: 'Patio', shape: 'rectangle', length: 10, lengthUnit: 'feet', width: 10, widthUnit: 'feet' }],
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
      demolitionCostPerSqFt: 3,
      pricePerCubicYard: 160,
      overlayThicknessInches: 0.25,
      overlayCoverageSqFtPerBag: 40,
      overlayWastePercent: 10,
      surfacePrepCostPerSqFt: 1.5,
      pricePerOverlayBag: 30,
      taxPercent: 10,
    });

    expect(res.isValid).toBe(true);
    expect(res.netCubicYards).toBe(0);
    expect(res.billedCubicYards).toBe(0);
    expect(res.bags80lb).toBe(0);
    expect(res.baseOrderCubicYards).toBe(0);
    expect(res.recommendedMethod).toBe('overlay');
    expect(res.overlayBagsNeeded).toBe(3);
    expect(res.concreteSubtotal).toBe(0);
    expect(res.sitePrepAndDemoSubtotal).toBe(0);
    expect(res.overlaySubtotal).toBeCloseTo(240, 2);
    expect(res.taxSubtotal).toBeCloseTo(24, 2);
    expect(res.grandTotal).toBeCloseTo(264, 2);
  });

  it('5. Isolates replacement demo rates, applies zero secret finish multipliers, and compares procurement & contractor quotes', () => {
    const baseInput = {
      scope: 'new' as const,
      finish: 'broom' as const,
      sections: [{ id: 's1', label: 'Patio', shape: 'rectangle' as const, length: 10, lengthUnit: 'feet' as const, width: 10, widthUnit: 'feet' as const }],
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
      pricePerCubicYard: 160,
      deliveryFee: 100,
      shortLoadFee: 150,
      demolitionCostPerSqFt: 3,
      disposalCostPerSqFt: 2,
      laborCostPerSqFt: 4,
      pricePerBag: 6.5,
      bagSize: '80lb' as const,
    };

    const broomRes = calculateConcretePatio(baseInput);
    const stampedNoRateRes = calculateConcretePatio({ ...baseInput, finish: 'stamped' });
    expect(stampedNoRateRes.grandTotal).toBeCloseTo(broomRes.grandTotal, 4);
    expect(broomRes.sitePrepAndDemoSubtotal).toBe(0);
    expect(broomRes.procurementComparison.canCompare).toBe(true);
    expect(broomRes.procurementComparison.cheaperOption).toBe('bags');
    expect(broomRes.procurementComparison.difference).toBeCloseTo(87, 2);

    const replaceRes = calculateConcretePatio({ ...baseInput, scope: 'replacement' });
    expect(replaceRes.sitePrepAndDemoSubtotal).toBeCloseTo(500, 2);
    expect(replaceRes.grandTotal).toBeCloseTo(broomRes.grandTotal + 500, 2);

    const evaluated = evaluatePatioContractorQuotes(
      [
        {
          id: 'q1',
          contractorName: 'Lowball Bid',
          quotedTotal: 2500,
          missingScopeAllowance: 900,
          inclusions: {
            demolition: false,
            excavationAndBase: true,
            rebar: true,
            finishAndColor: true,
            sealer: false,
            cleanupAndPermits: true,
            salesTax: true,
          },
        },
        {
          id: 'q2',
          contractorName: 'Turnkey Bid',
          quotedTotal: 3200,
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
        },
      ],
      100,
      true
    );
    expect(evaluated[0].isIncomplete).toBe(true);
    expect(evaluated[0].normalizedTotal).toBe(3400);
    expect(evaluated[1].isLowestNormalized).toBe(true);
    expect(evaluated[1].normalizedPerSqFt).toBeCloseTo(32, 2);
  });

  it('6. Turnkey mode prevents double-counting sub-rates and extension prices tie-ins cleanly', () => {
    const turnkey = calculateConcretePatio({
      scope: 'new',
      finish: 'stamped',
      pricingMode: 'turnkey',
      turnkeyRatePerSqFt: 18, // 200 * 18 = 3600
      sections: [
        { id: 's1', label: 'Main', shape: 'rectangle', length: 20, lengthUnit: 'feet', width: 10, widthUnit: 'feet' },
      ],
      houseWallEdgeFt: 20, // perimeter 60 - 20 = 40 exposed form ft
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
      // Even if old itemized rates exist, turnkey mode ignores them so charges aren't doubled
      pricePerCubicYard: 160,
      laborCostPerSqFt: 4,
      finishCostPerSqFt: 5.5,
      permitFee: 150,
    });
    expect(turnkey.exposedPerimeterFt).toBeCloseTo(40, 4);
    expect(turnkey.concreteSubtotal).toBe(0);
    expect(turnkey.placementAndFinishSubtotal).toBeCloseTo(3600, 2);
    expect(turnkey.grandTotal).toBeCloseTo(3750, 2);

    const ext = calculateConcretePatio({
      scope: 'extension',
      finish: 'broom',
      sections: [
        { id: 'e1', label: 'Extension', shape: 'rectangle', length: 12, lengthUnit: 'feet', width: 8, widthUnit: 'feet' },
      ],
      thicknessInches: 4,
      wastePercent: 10,
      minOrderYards: 1,
      orderIncrementYards: 0.25,
      shortLoadThresholdYards: 4,
      tieInLengthFt: 12,
      tieInCostPerLinFt: 10,
      baseDepthInches: 4,
      baseCompactionPercent: 0,
      gravelBaseRateUnit: 'per_ton',
      gravelBaseRate: 50, // ((96 * 4/12)/27 * 2700)/2000 = 1.6 tons * 50 = $80
    });
    expect(ext.sitePrepAndDemoSubtotal).toBeCloseTo(120, 2);
    expect(ext.baseEstimatedTons).toBeCloseTo(1.6, 4);
    expect(ext.baseAndReinforcementSubtotal).toBeCloseTo(80, 2);
    expect(ext.grandTotal).toBeCloseTo(200, 2);
  });
});

describe('Concrete Pad Calculator (TEA-288)', () => {
  it('1. Calculates rectangular AC pad net, waste, billed volume, and 80-lb bags without fabricated prices', () => {
    const input = createDefaultConcretePadInput();
    // Default: 3x3 ft x 4 in, 10% waste, 80-lb @ 0.60 ft³, 0.25 yd³ increment
    const res = calculateConcretePads(input);
    expect(res.valid).toBe(true);
    expect(res.totalAreaSqFt).toBeCloseTo(9, 5);
    expect(res.netCuFt).toBeCloseTo(3, 5);
    expect(res.netCuYd).toBeCloseTo(3 / 27, 5);
    expect(res.wasteCuFt).toBeCloseTo(0.3, 5);
    expect(res.orderTargetCuFt).toBeCloseTo(3.3, 5);
    expect(res.orderTargetCuYd).toBeCloseTo(3.3 / 27, 5);
    expect(res.billedCuYd).toBeCloseTo(0.25, 5);
    expect(res.supplierRoundingApplied).toBe(true);
    expect(res.bags.available).toBe(true);
    expect(res.bags.exactBags).toBeCloseTo(5.5, 5);
    expect(res.bags.bagCount).toBe(6);
    expect(res.bags.leftoverCuFt).toBeCloseTo(0.3, 5);
    // Dry bag mass (6 * 80 = 480 lb) is distinct from wet poured weight (3.3 * 150 = 495 lb)
    expect(res.bags.dryBagWeightLbs).toBeCloseTo(480, 4);
    expect(res.wetOrderWeightLbs).toBeCloseTo(495, 4);
    // Quantity-only mode by default (no fabricated prices)
    expect(res.costs.hasAnyPrice).toBe(false);
    expect(res.costs.installedTotal).toBeNull();
  });

  it('2. Calculates circular pad accurately and matches imperial/metric parity', () => {
    const imperial = createDefaultConcretePadInput();
    imperial.wastePercent = 0;
    imperial.supplier.orderIncrementYards = null;
    imperial.pads = [
      {
        ...createDefaultPadEntry('c1', 'circle', 'Round Pad'),
        shape: 'circle',
        unit: 'feet',
        diameter: 4,
        thicknessUnit: 'inches',
        thickness: 4,
        equipmentEnabled: false,
      },
    ];
    const metric = createDefaultConcretePadInput();
    metric.wastePercent = 0;
    metric.supplier.orderIncrementYards = null;
    metric.pads = [
      {
        ...createDefaultPadEntry('c2', 'circle', 'Round Pad Metric'),
        shape: 'circle',
        unit: 'meters',
        diameter: 4 / 3.280839895,
        thicknessUnit: 'centimeters',
        thickness: 4 * 2.54,
        equipmentEnabled: false,
      },
    ];
    const ri = calculateConcretePads(imperial);
    const rm = calculateConcretePads(metric);
    expect(ri.totalAreaSqFt).toBeCloseTo(Math.PI * 4, 4);
    expect(ri.totalGrossPerimeterFt).toBeCloseTo(Math.PI * 4, 4);
    expect(ri.netCuFt).toBeCloseTo((Math.PI * 4) / 3, 4);
    expect(rm.netCuFt).toBeCloseTo(ri.netCuFt, 3);
    expect(rm.totalAreaSqFt).toBeCloseTo(ri.totalAreaSqFt, 3);
  });

  it('3. Aggregates multiple identical pads and distinct mixed pads accurately', () => {
    const input = createDefaultConcretePadInput();
    input.wastePercent = 10;
    input.pads = [
      {
        ...createDefaultPadEntry('p1', 'ac_heat_pump', 'AC Pads'),
        length: 3,
        width: 3,
        thickness: 4,
        quantity: 2,
      },
      {
        ...createDefaultPadEntry('p2', 'shed', 'Shed Pad'),
        length: 10,
        width: 8,
        thickness: 4,
        quantity: 1,
      },
    ];
    const res = calculateConcretePads(input);
    // 2 * 9 + 80 = 98 sq ft; net = (2*3) + (80/3) = 32.6667 ft³
    expect(res.totalPadCount).toBe(3);
    expect(res.totalAreaSqFt).toBeCloseTo(98, 4);
    expect(res.netCuFt).toBeCloseTo(6 + 80 / 3, 4);
    expect(res.orderTargetCuFt).toBeCloseTo((6 + 80 / 3) * 1.1, 4);
    expect(res.padResults).toHaveLength(2);
  });

  it('4. Models thickened edge strictly below slab soffit with exact annular (no corner double-count) math', () => {
    const input = createDefaultConcretePadInput();
    input.wastePercent = 0;
    input.pads = [
      {
        ...createDefaultPadEntry('te1', 'shed', 'Thickened Shed Pad'),
        length: 10,
        width: 10,
        thickness: 4,
        thicknessUnit: 'inches',
        thickenedEdgeEnabled: true,
        thickenedEdgeDepthBelowSlab: 6, // 0.5 ft below slab bottom
        thickenedEdgeWidth: 12, // 1 ft inward
        thickenedEdgePerimeterMode: 'full',
      },
    ];
    const res = calculateConcretePads(input);
    // Slab = 100 * (4/12) = 33.3333 ft³
    // Annular edge area = 10*10 - 8*8 = 36 sq ft (NOT 4*10*1 = 40!)
    // Edge volume = 36 * 0.5 = 18 ft³
    expect(res.totalSlabNetCuFt).toBeCloseTo(100 / 3, 4);
    expect(res.totalThickenedEdgeCuFt).toBeCloseTo(18, 4);
    expect(res.netCuFt).toBeCloseTo(100 / 3 + 18, 4);
  });

  it('5. Computes equipment clearance border readout and warns without auto-sizing pad', () => {
    const input = createDefaultConcretePadInput();
    input.pads[0].length = 3;
    input.pads[0].width = 3;
    input.pads[0].equipmentEnabled = true;
    input.pads[0].equipmentLength = 3.5; // bigger than pad!
    input.pads[0].equipmentWidth = 2.5;
    const res = calculateConcretePads(input);
    // Pad remains 3x3 (never auto-resized)
    expect(res.totalAreaSqFt).toBeCloseTo(9, 4);
    expect(res.padResults[0].clearance?.exceedsPad).toBe(true);
    expect(res.padResults[0].clearance?.lengthSideInches).toBeCloseTo(-3, 4);
    expect(res.validationWarnings.some((w) => w.includes('exceeds pad'))).toBe(true);
  });

  it('6. Applies supplier minimum order, increment, and short-load threshold separately from waste', () => {
    const input = createDefaultConcretePadInput();
    input.wastePercent = 10;
    input.pads = [
      {
        ...createDefaultPadEntry('g1', 'hot_tub', 'Hot Tub'),
        length: 9,
        width: 9,
        thickness: 5,
        equipmentEnabled: false,
      },
    ];
    input.supplier = {
      minOrderYards: 2,
      orderIncrementYards: 0.5,
      shortLoadThresholdYards: 3,
      truckCapacityYards: 10,
    };
    const res = calculateConcretePads(input);
    // Net = 81 * 5 / 12 = 33.75 ft³ = 1.25 yd³; +10% = 1.375 yd³; min = 2.0 yd³; short load (<3)
    expect(res.netCuYd).toBeCloseTo(1.25, 4);
    expect(res.orderTargetCuYd).toBeCloseTo(1.375, 4);
    expect(res.minimumOrderApplied).toBe(true);
    expect(res.billedCuYd).toBeCloseTo(2.0, 4);
    expect(res.shortLoadApplied).toBe(true);
    expect(res.truckloadsNeeded).toBe(1);
  });

  it('7. Handles custom bag yields and reports unavailable state when yield is unknown', () => {
    const missing = createDefaultConcretePadInput();
    missing.bagSize = 'custom';
    missing.bagYieldOverrideCuFt = null;
    const rMissing = calculateConcretePads(missing);
    expect(rMissing.bags.available).toBe(false);
    expect(rMissing.bags.bagCount).toBeNull();
    expect(rMissing.bags.unavailableReason).toContain('yield');

    const custom = createDefaultConcretePadInput();
    custom.bagSize = 'custom';
    custom.bagYieldOverrideCuFt = 0.5;
    custom.customBagWeightLbs = 70;
    const rCustom = calculateConcretePads(custom);
    // 3.3 ft³ / 0.5 = 6.6 -> 7 bags * 70 lb = 490 lb dry
    expect(rCustom.bags.available).toBe(true);
    expect(rCustom.bags.bagCount).toBe(7);
    expect(rCustom.bags.dryBagWeightLbs).toBeCloseTo(490, 4);
  });

  it('8. Computes independent sub-base, excavation, swell, formwork deduction, and anchor bolts', () => {
    const input = createDefaultConcretePadInput();
    input.pads = [
      {
        ...createDefaultPadEntry('s1', 'shed', 'Shed'),
        length: 10,
        width: 8,
        thickness: 4,
        unformedEdgeLength: 10, // 10 ft side against wall -> 36 - 10 = 26 lin ft exposed
      },
    ];
    input.sitePrep = {
      ...input.sitePrep,
      baseEnabled: true,
      baseDepth: 6,
      baseOverhangPerSide: 0,
      baseCompactionPercent: 20,
      baseDensityLbsPerCuYd: 2700,
      excavationEnabled: true,
      excavationDepth: 9,
      soilSwellPercent: 10,
      anchorBoltsEnabled: true,
      anchorBoltCount: 8,
    };
    const res = calculateConcretePads(input);
    // Base: 80 * 0.5 = 40 ft³ = 1.4815 yd³ compacted; * 1.2 = 1.7778 yd³ loose; * 2700/2000 = 2.4 tons
    expect(res.sitePrep.baseCompactedCuYd).toBeCloseTo(40 / 27, 4);
    expect(res.sitePrep.baseLooseOrderCuYd).toBeCloseTo((40 / 27) * 1.2, 4);
    expect(res.sitePrep.baseEstimatedTons).toBeCloseTo(2.4, 4);
    // Excavation: 80 * 0.75 = 60 ft³ = 2.2222 bank yd³; * 1.1 = 2.4444 loose yd³
    expect(res.sitePrep.excavationBankCuYd).toBeCloseTo(60 / 27, 4);
    expect(res.sitePrep.disposalLooseCuYd).toBeCloseTo((60 / 27) * 1.1, 4);
    expect(res.sitePrep.formworkLinFt).toBeCloseTo(26, 4);
    expect(res.sitePrep.anchorBoltCount).toBe(8);
  });

  it('9. Compares bagged vs ready-mix landed totals including delivery and short-load fees', () => {
    const input = createDefaultConcretePadInput();
    // 3x3x4" + 10% -> 6 bags (80lb), billed 0.25 yd³
    input.supplier.shortLoadThresholdYards = 3;
    input.costs.bagPricePerBag = 7; // 6 * 7 = $42
    input.costs.readyMixRate = 180; // 0.25 * 180 = $45
    input.costs.deliveryFee = 75;
    input.costs.shortLoadFee = 50; // Total RM = 45 + 75 + 50 = $170
    const res = calculateConcretePads(input);
    expect(res.procurement.comparable).toBe(true);
    expect(res.procurement.baggedTotalCost).toBeCloseTo(42, 2);
    expect(res.procurement.readyMixTotalCost).toBeCloseTo(170, 2);
    expect(res.procurement.lowerOption).toBe('bagged');
    expect(res.procurement.savingsAmount).toBeCloseTo(128, 2);
  });

  it('10. Prevents double counting in turnkey mode and rejects invalid non-positive dimensions', () => {
    const turnkey = createDefaultConcretePadInput();
    turnkey.pads = [{ ...createDefaultPadEntry('t1', 'shed', 'Shed'), length: 10, width: 10, thickness: 4 }];
    turnkey.costs.pricingMode = 'turnkey';
    turnkey.costs.turnkeyQuoteType = 'per_sq_ft';
    turnkey.costs.turnkeyRatePerSqFt = 12; // $1,200
    // Stale itemized rates must NOT be added on top of turnkey quote
    turnkey.costs.readyMixRate = 180;
    turnkey.costs.deliveryFee = 100;
    turnkey.costs.placementAndFinishLaborPerSqFt = 5;
    const rt = calculateConcretePads(turnkey);
    expect(rt.costs.installedTotal).toBeCloseTo(1200, 2);
    expect(rt.costs.installedCostPerSqFt).toBeCloseTo(12, 2);
    expect(rt.costs.lineItems).toHaveLength(1);

    const invalid = createDefaultConcretePadInput();
    invalid.pads[0].length = 0;
    invalid.pads[0].thickness = -4;
    const ri = calculateConcretePads(invalid);
    expect(ri.valid).toBe(false);
    expect(ri.validationErrors.length).toBeGreaterThanOrEqual(2);
    expect(Number.isNaN(ri.netCuYd)).toBe(false);
  });

  it('11. Surfaces warnings for custom thickened edge overflow, high waste, blank prep depths, and combined min+increment billing', () => {
    const input = createDefaultConcretePadInput();
    input.wastePercent = 40;
    input.pads[0].length = 3;
    input.pads[0].width = 3;
    input.pads[0].thickenedEdgeEnabled = true;
    input.pads[0].thickenedEdgePerimeterMode = 'custom';
    input.pads[0].thickenedEdgeCustomLength = 10;
    input.pads[0].thickenedEdgeWidth = 24; // 2 ft wide * 10 ft = 20 sq ft > 9 sq ft pad
    input.pads[0].thickenedEdgeDepthBelowSlab = 4;
    input.sitePrep.baseEnabled = true;
    input.sitePrep.baseDepth = null;
    input.sitePrep.excavationEnabled = true;
    input.sitePrep.excavationDepth = 0;
    input.supplier.minOrderYards = 1.1;
    input.supplier.orderIncrementYards = 0.25;
    input.costs.readyMixRate = 0;
    input.costs.deliveryFee = 0;
    const res = calculateConcretePads(input);
    expect(res.validationWarnings.some((w) => w.includes('unusually high'))).toBe(true);
    expect(res.validationWarnings.some((w) => w.includes('exceeds total pad area'))).toBe(true);
    expect(res.validationWarnings.some((w) => w.includes('base depth is blank'))).toBe(true);
    expect(res.validationWarnings.some((w) => w.includes('dig depth is blank'))).toBe(true);
    expect(res.minimumOrderApplied).toBe(true);
    expect(res.supplierRoundingApplied).toBe(true);
    expect(res.billedCuYd).toBeCloseTo(1.25, 4);
    expect(res.costs.materialOnlyTotal).toBe(0);
    expect(res.costs.deliveredMaterialTotal).toBe(0);
  });
});


