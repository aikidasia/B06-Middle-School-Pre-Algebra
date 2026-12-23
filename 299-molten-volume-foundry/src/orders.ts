import type { OrderSpec, VesselShape, VesselSpec } from './types';

export const PI_APPROX = 3.14;

/** Exact volume coefficient in terms of pi: V = vesselVolumePi(v) * pi */
export function vesselVolumePi(v: Pick<VesselSpec, 'shape' | 'radius' | 'height'>): number {
  const r = v.radius;
  const h = v.height;
  switch (v.shape) {
    case 'cylinder':
      return r * r * h;
    case 'cone':
      return (r * r * h) / 3;
    case 'sphere':
      return (4 * r * r * r) / 3;
  }
}

/** Format a number cleanly without ugly floating point tails */
export function formatNum(n: number): string {
  if (Math.abs(n - Math.round(n)) < 0.005) {
    return `${Math.round(n)}`;
  }
  const fixed2 = n.toFixed(2);
  return fixed2.endsWith('0') ? n.toFixed(1) : fixed2;
}

/** Format volume in either exact pi form or 3.14 decimal form */
export function formatVolume(volumePi: number, mode: 'pi' | 'decimal'): string {
  if (mode === 'pi') {
    // Check common thirds fractions for clean Grade 8 math notation
    const times3 = volumePi * 3;
    if (Math.abs(volumePi - Math.round(volumePi)) < 0.005) {
      return `${Math.round(volumePi)}π cm³`;
    }
    if (Math.abs(times3 - Math.round(times3)) < 0.01) {
      return `${Math.round(times3)}/3 π cm³`;
    }
    return `${formatNum(volumePi)}π cm³`;
  }
  const dec = volumePi * PI_APPROX;
  return `≈ ${formatNum(dec)} cm³`;
}

export function shapeDisplayName(shape: VesselShape): string {
  switch (shape) {
    case 'cylinder':
      return 'Cylinder';
    case 'cone':
      return 'Cone';
    case 'sphere':
      return 'Sphere';
  }
}

export function formatVesselDims(v: VesselSpec): string {
  if (v.shape === 'sphere') {
    return `r=${v.radius} cm`;
  }
  return `r=${v.radius}, h=${v.height} cm`;
}

export const CURATED_ORDERS: OrderSpec[] = [
  // Order 1: Discovery Lab — 3 Cones fill 1 equal-height Cylinder
  {
    id: 1,
    kind: 'discovery',
    badge: 'Discovery Lab',
    title: '3 Cones into 1 Cylinder',
    prompt:
      'Your crucible holds 3 full cones (r = 3, h = 6 cm). Select the matching-radius cylinder that fills to the exact brim across 3 pours!',
    totalVolumePi: 54, // 3 * (1/3 * pi * 3^2 * 6) = 3 * 18pi = 54pi
    pourSteps: 3,
    targetFillRatio: 1.0,
    sourceLabelPi: '3 Cones (r=3, h=6) = 54π cm³',
    sourceLabelDecimal: '3 Cones (r=3, h=6) ≈ 169.56 cm³',
    mathTakeawayPi: '3 × (⅓π·3²·6) = 3 × 18π = 54π cm³ = Cylinder (r=3, h=6)!',
    mathTakeawayDecimal: '3 cones (56.52 cm³ each) = 169.56 cm³ = 1 equal-height cylinder!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 3, height: 4, gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 3, height: 6, gridDivisions: 3 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 3, height: 9, gridDivisions: 3 },
    ],
  },

  // Order 2: Discovery Lab — Sphere fills 2/3 of its bounding cylinder
  {
    id: 2,
    kind: 'discovery',
    badge: 'Discovery Lab',
    title: 'Sphere in Bounding Cylinder',
    prompt:
      'Pour a molten sphere (r = 3 cm) into its bounding cylinder (r = 3, h = 2r = 6 cm) to see what fraction it fills!',
    totalVolumePi: 36, // 4/3 * pi * 3^3 = 36pi
    pourSteps: 1,
    targetFillRatio: 2 / 3,
    sourceLabelPi: '1 Sphere (r=3) = 36π cm³ → Target ⅔ Full',
    sourceLabelDecimal: '1 Sphere (r=3) ≈ 113.04 cm³ → Target ⅔ Full',
    mathTakeawayPi: 'Sphere 36π ÷ Bounding Cylinder 54π = ⅔! A sphere always fills ⅔ of its bounding cylinder.',
    mathTakeawayDecimal: '113.04 ÷ 169.56 = ⅔! A sphere always fills ⅔ of its bounding cylinder.',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 3, height: 3, gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 3, height: 6, gridDivisions: 3 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 3, height: 9, gridDivisions: 3 },
    ],
  },

  // Order 3: Exact Sphere-to-Cylinder Transfer
  {
    id: 3,
    kind: 'volume',
    badge: 'Sphere → Cylinder',
    title: 'Exact Sphere Cast',
    prompt:
      'Pour a molten sphere (r = 3 cm) into the cylinder that fills to 100% with zero overflow.',
    totalVolumePi: 36,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Sphere (r=3 cm) → V = ⁴⁄₃πr³',
    sourceLabelDecimal: 'Sphere (r=3 cm) → V ≈ 113.04 cm³',
    mathTakeawayPi: 'V_sphere = ⁴⁄₃π(3³) = 36π cm³. Cylinder r=3, h=4 gives π(3²)(4) = 36π cm³!',
    mathTakeawayDecimal: 'V_sphere ≈ 113.04 cm³ matches Cylinder r=3, h=4 (3.14 × 9 × 4 = 113.04 cm³)!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 3, height: 3, gridDivisions: 4 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 3, height: 4, gridDivisions: 4 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 3, height: 6, gridDivisions: 4 },
    ],
  },

  // Order 4: Cylinder Volume Calculation
  {
    id: 4,
    kind: 'volume',
    badge: 'Cylinder Volume',
    title: 'Amber Column Order',
    prompt:
      'The crucible contains 48π cm³ of molten glaze. Choose the cylinder mold with the exact matching volume.',
    totalVolumePi: 48,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Crucible Volume: 48π cm³',
    sourceLabelDecimal: 'Crucible Volume: ≈ 150.72 cm³',
    mathTakeawayPi: 'V = πr²h = π(4²)(3) = 48π cm³!',
    mathTakeawayDecimal: 'V = 3.14 × 4² × 3 = 150.72 cm³!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 2, height: 8, gridDivisions: 4 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 4, height: 3, gridDivisions: 4 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 3, height: 6, gridDivisions: 4 },
      { id: 'D', label: 'D', shape: 'cylinder', radius: 4, height: 5, gridDivisions: 4 },
    ],
  },

  // Order 5: Cone Volume Calculation
  {
    id: 5,
    kind: 'volume',
    badge: 'Cone Volume',
    title: 'Kiln Funnel Pour',
    prompt:
      'Compute the volume of a cone with r = 3 cm and h = 9 cm, then pour it into the exact matching cylinder.',
    totalVolumePi: 27, // 1/3 * 9 * 9 = 27pi
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Source Cone: r=3, h=9 cm',
    sourceLabelDecimal: 'Source Cone: r=3, h=9 cm',
    mathTakeawayPi: 'V_cone = ⅓π(3²)(9) = 27π cm³ = Cylinder (r=3, h=3)!',
    mathTakeawayDecimal: 'V_cone = ⅓ × 3.14 × 9 × 9 = 84.78 cm³ = Cylinder (r=3, h=3)!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 3, height: 2, gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 3, height: 3, gridDivisions: 3 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 3, height: 6, gridDivisions: 3 },
      { id: 'D', label: 'D', shape: 'cylinder', radius: 3, height: 9, gridDivisions: 3 },
    ],
  },

  // Order 6: Missing Height (Cylinder)
  {
    id: 6,
    kind: 'missing_dim',
    badge: 'Find Missing h',
    title: 'Tall Vessel Calibration',
    prompt:
      'A cylinder mold needs radius r = 5 cm to hold exactly 100π cm³. Which height h fits without spilling?',
    totalVolumePi: 100,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Target: 100π cm³ (r = 5 cm, h = ?)',
    sourceLabelDecimal: 'Target: ≈ 314 cm³ (r = 5 cm, h = ?)',
    mathTakeawayPi: '100π = π(5²)h → 100 = 25h → h = 4 cm!',
    mathTakeawayDecimal: '314 ÷ (3.14 × 25) = 4 cm!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 5, height: 2, highlightDim: 'h', gridDivisions: 4 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 5, height: 4, highlightDim: 'h', gridDivisions: 4 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 5, height: 5, highlightDim: 'h', gridDivisions: 4 },
      { id: 'D', label: 'D', shape: 'cylinder', radius: 5, height: 8, highlightDim: 'h', gridDivisions: 4 },
    ],
  },

  // Order 7: Missing Radius (Cylinder)
  {
    id: 7,
    kind: 'missing_dim',
    badge: 'Find Missing r',
    title: 'Wide Crucible Cast',
    prompt:
      'Pour 64π cm³ into a cylinder of height h = 4 cm. Solve for the exact radius r!',
    totalVolumePi: 64,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Target: 64π cm³ (h = 4 cm, r = ?)',
    sourceLabelDecimal: 'Target: ≈ 200.96 cm³ (h = 4 cm, r = ?)',
    mathTakeawayPi: '64π = πr²(4) → r² = 16 → r = 4 cm!',
    mathTakeawayDecimal: '200.96 ÷ (3.14 × 4) = 16 → r = √16 = 4 cm!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cylinder', radius: 2, height: 4, highlightDim: 'r', gridDivisions: 4 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 3, height: 4, highlightDim: 'r', gridDivisions: 4 },
      { id: 'C', label: 'C', shape: 'cylinder', radius: 4, height: 4, highlightDim: 'r', gridDivisions: 4 },
      { id: 'D', label: 'D', shape: 'cylinder', radius: 6, height: 4, highlightDim: 'r', gridDivisions: 4 },
    ],
  },

  // Order 8: Cone-to-Cone Missing Height
  {
    id: 8,
    kind: 'missing_dim',
    badge: 'Cone Missing h',
    title: 'Spire Mold Tuning',
    prompt:
      'A cone with radius r = 4 cm must hold exactly 32π cm³ of amber glaze. Pick the cone with the right height h!',
    totalVolumePi: 32,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Target: 32π cm³ (Cone r = 4, h = ?)',
    sourceLabelDecimal: 'Target: ≈ 100.48 cm³ (Cone r = 4, h = ?)',
    mathTakeawayPi: '32π = ⅓π(4²)h → 96 = 16h → h = 6 cm!',
    mathTakeawayDecimal: '100.48 × 3 ÷ (3.14 × 16) = 6 cm!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cone', radius: 4, height: 3, highlightDim: 'h', gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cone', radius: 4, height: 4, highlightDim: 'h', gridDivisions: 3 },
      { id: 'C', label: 'C', shape: 'cone', radius: 4, height: 6, highlightDim: 'h', gridDivisions: 3 },
      { id: 'D', label: 'D', shape: 'cone', radius: 4, height: 9, highlightDim: 'h', gridDivisions: 3 },
    ],
  },

  // Order 9: Mixed Shapes — Match 36π across Sphere, Cone, Cylinder
  {
    id: 9,
    kind: 'volume',
    badge: 'Mixed Solids',
    title: 'Artisan Trio Challenge',
    prompt:
      'Only one vessel on the bench holds exactly 36π cm³. Check each shape formula carefully before pouring!',
    totalVolumePi: 36,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Crucible Volume: 36π cm³',
    sourceLabelDecimal: 'Crucible Volume: ≈ 113.04 cm³',
    mathTakeawayPi: 'Sphere (r=3): ⁴⁄₃π(27) = 36π cm³! (Cone r=3,h=9 is 27π; Cyl r=2,h=8 is 32π; Cyl r=4,h=3 is 48π.)',
    mathTakeawayDecimal: 'Sphere (r=3) holds 113.04 cm³ exactly!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cone', radius: 3, height: 9, gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cylinder', radius: 2, height: 8, gridDivisions: 4 },
      { id: 'C', label: 'C', shape: 'sphere', radius: 3, height: 6, gridDivisions: 3 },
      { id: 'D', label: 'D', shape: 'cylinder', radius: 4, height: 3, gridDivisions: 4 },
    ],
  },

  // Order 10: Cylinder-to-Cone Conversion (Same Radius, 3× Height!)
  {
    id: 10,
    kind: 'volume',
    badge: 'Cylinder → Cone',
    title: 'Triple-Height Rule',
    prompt:
      'Your crucible holds a full cylinder (r = 2, h = 4 cm). Which cone with the same radius r = 2 cm holds the exact same glaze?',
    totalVolumePi: 16,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Cylinder (r=2, h=4) = 16π cm³',
    sourceLabelDecimal: 'Cylinder (r=2, h=4) ≈ 50.24 cm³',
    mathTakeawayPi: 'Same radius? A cone needs 3× the height! h = 3 × 4 = 12 cm → ⅓π(2²)(12) = 16π cm³.',
    mathTakeawayDecimal: 'Cone (r=2, h=12) holds ⅓ × 3.14 × 4 × 12 = 50.24 cm³!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cone', radius: 2, height: 4, gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cone', radius: 2, height: 8, gridDivisions: 3 },
      { id: 'C', label: 'C', shape: 'cone', radius: 2, height: 12, gridDivisions: 3 },
    ],
  },

  // Order 11: Large Sphere to Cone Match
  {
    id: 11,
    kind: 'volume',
    badge: 'Sphere → Cone',
    title: 'Grand Orb Transfer',
    prompt:
      'Pour a large sphere of radius r = 6 cm (V = 288π cm³) into the matching cone mold.',
    totalVolumePi: 288,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Sphere (r=6) = 288π cm³',
    sourceLabelDecimal: 'Sphere (r=6) ≈ 904.32 cm³',
    mathTakeawayPi: 'V_sphere = ⁴⁄₃π(6³) = 288π cm³. Cone r=6, h=24 gives ⅓π(36)(24) = 288π cm³!',
    mathTakeawayDecimal: '904.32 cm³ matches Cone r=6, h=24 (h = 4r)!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cone', radius: 6, height: 12, gridDivisions: 4 },
      { id: 'B', label: 'B', shape: 'cone', radius: 6, height: 18, gridDivisions: 4 },
      { id: 'C', label: 'C', shape: 'cone', radius: 6, height: 24, gridDivisions: 4 },
    ],
  },

  // Order 12: Master Artisan Final — Missing Radius of a Cone
  {
    id: 12,
    kind: 'missing_dim',
    badge: 'Master Order',
    title: 'Master Glassblower Exam',
    prompt:
      'Final order: Pour 75π cm³ into a cone of height h = 9 cm. Find the exact radius r to earn your Master seal!',
    totalVolumePi: 75,
    pourSteps: 1,
    targetFillRatio: 1.0,
    sourceLabelPi: 'Target: 75π cm³ (Cone h = 9, r = ?)',
    sourceLabelDecimal: 'Target: ≈ 235.5 cm³ (Cone h = 9, r = ?)',
    mathTakeawayPi: '75π = ⅓πr²(9) → 75 = 3r² → r² = 25 → r = 5 cm!',
    mathTakeawayDecimal: '235.5 = ⅓ × 3.14 × r² × 9 → r² = 25 → r = 5 cm!',
    candidates: [
      { id: 'A', label: 'A', shape: 'cone', radius: 3, height: 9, highlightDim: 'r', gridDivisions: 3 },
      { id: 'B', label: 'B', shape: 'cone', radius: 4, height: 9, highlightDim: 'r', gridDivisions: 3 },
      { id: 'C', label: 'C', shape: 'cone', radius: 5, height: 9, highlightDim: 'r', gridDivisions: 3 },
      { id: 'D', label: 'D', shape: 'cone', radius: 6, height: 9, highlightDim: 'r', gridDivisions: 3 },
    ],
  },
];

/** Deterministic-seeded procedural Grade 8 order generator for Endless Foundry mode */
export function generateEndlessOrder(orderNum: number): OrderSpec {
  const shapes: VesselShape[] = ['cylinder', 'cone', 'sphere'];
  const pattern = orderNum % 3;

  if (pattern === 0) {
    // Cylinder volume / missing h
    const r = 2 + (orderNum % 4); // 2..5
    const h = 3 + ((orderNum * 2) % 6); // 3..8
    const volPi = r * r * h;
    const wrongHeights = [Math.max(1, h - 2), h + 2, h + 4];
    const heights = [wrongHeights[0], h, wrongHeights[1], wrongHeights[2]].sort((a, b) => a - b);
    const labels = ['A', 'B', 'C', 'D'];
    return {
      id: orderNum,
      kind: 'missing_dim',
      badge: `Endless #${orderNum}`,
      title: 'Cylinder Calibration',
      prompt: `Crucible holds ${volPi}π cm³. Select the cylinder with radius r = ${r} cm that fits cleanly!`,
      totalVolumePi: volPi,
      pourSteps: 1,
      targetFillRatio: 1.0,
      sourceLabelPi: `Crucible: ${volPi}π cm³ (r = ${r}, h = ?)`,
      sourceLabelDecimal: `Crucible: ≈ ${formatNum(volPi * PI_APPROX)} cm³ (r = ${r}, h = ?)`,
      mathTakeawayPi: `V = π(${r}²)(${h}) = ${volPi}π cm³!`,
      mathTakeawayDecimal: `V ≈ 3.14 × ${r * r} × ${h} = ${formatNum(volPi * PI_APPROX)} cm³!`,
      candidates: heights.map((candH, i) => ({
        id: labels[i],
        label: labels[i],
        shape: 'cylinder',
        radius: r,
        height: candH,
        highlightDim: 'h',
        gridDivisions: 4,
      })),
    };
  } else if (pattern === 1) {
    // Cone volume
    const r = 3 + (orderNum % 3); // 3..5
    const h = 3 * (2 + (orderNum % 3)); // 6, 9, 12
    const volPi = (r * r * h) / 3;
    const labels = ['A', 'B', 'C', 'D'];
    const hs = [h - 3, h, h + 3, h + 6];
    return {
      id: orderNum,
      kind: 'volume',
      badge: `Endless #${orderNum}`,
      title: 'Cone Crucible Pour',
      prompt: `Pour ${volPi}π cm³ into the matching cone mold (r = ${r} cm).`,
      totalVolumePi: volPi,
      pourSteps: 1,
      targetFillRatio: 1.0,
      sourceLabelPi: `Crucible: ${volPi}π cm³`,
      sourceLabelDecimal: `Crucible: ≈ ${formatNum(volPi * PI_APPROX)} cm³`,
      mathTakeawayPi: `V_cone = ⅓π(${r}²)(${h}) = ${volPi}π cm³!`,
      mathTakeawayDecimal: `V_cone ≈ ${formatNum(volPi * PI_APPROX)} cm³!`,
      candidates: hs.map((candH, i) => ({
        id: labels[i],
        label: labels[i],
        shape: 'cone',
        radius: r,
        height: candH,
        gridDivisions: 3,
      })),
    };
  } else {
    // Mixed sphere / cylinder
    const r = 3;
    const shape = shapes[orderNum % 2];
    const volPi = 36;
    return {
      id: orderNum,
      kind: 'volume',
      badge: `Endless #${orderNum}`,
      title: 'Foundry Master Pour',
      prompt: `Select the mold that holds exactly ${volPi}π cm³ of molten glaze.`,
      totalVolumePi: volPi,
      pourSteps: 1,
      targetFillRatio: 1.0,
      sourceLabelPi: `Crucible: ${volPi}π cm³`,
      sourceLabelDecimal: `Crucible: ≈ ${formatNum(volPi * PI_APPROX)} cm³`,
      mathTakeawayPi:
        shape === 'cylinder'
          ? `Cylinder (r=3, h=4) = π(9)(4) = 36π cm³!`
          : `Sphere (r=3) = ⁴⁄₃π(27) = 36π cm³!`,
      mathTakeawayDecimal: `Exact match: ${formatNum(volPi * PI_APPROX)} cm³!`,
      candidates: [
        { id: 'A', label: 'A', shape: 'cone', radius: 3, height: 6, gridDivisions: 3 },
        { id: 'B', label: 'B', shape: shape === 'cylinder' ? 'cylinder' : 'sphere', radius: r, height: shape === 'cylinder' ? 4 : 6, gridDivisions: 4 },
        { id: 'C', label: 'C', shape: 'cylinder', radius: 3, height: 6, gridDivisions: 3 },
      ],
    };
  }
}
