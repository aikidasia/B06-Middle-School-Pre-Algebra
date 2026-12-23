import type { ChallengeSpec } from '../types';

/**
 * Curated 10-stage Studio Campaign covering Grade 7 Math 2D Cross-Sections
 * of Right Prisms & Pyramids, including multi-layer nested gemstone peeling
 * where inner cores shift and warp during alignment.
 */
export const STUDIO_CHALLENGES: ChallengeSpec[] = [
  {
    id: 'rect-horizontal',
    title: 'STAGE 01 · BASE PARALLEL',
    layers: [
      {
        solid: 'rectangular_prism',
        color: '#22d3ee',
        emissive: '#0891b2',
        scale: 1.0,
        targetShape: 'rectangle',
        targetPlane: { pitch: 0, yaw: 0, offset: 0.0 },
        toleranceDeg: 8,
        promptHint: 'Align a HORIZONTAL cut (0°) across the Right Rectangular Prism.',
        mathFact: 'A cut parallel to the base of any right prism stamps a cross-section congruent to its base!',
      },
    ],
  },
  {
    id: 'tri-prism-horizontal',
    title: 'STAGE 02 · TRIANGULAR FACET',
    layers: [
      {
        solid: 'triangular_prism',
        color: '#34d399',
        emissive: '#059669',
        scale: 1.0,
        targetShape: 'triangle',
        targetPlane: { pitch: 0, yaw: 0, offset: 0.05 },
        toleranceDeg: 8,
        promptHint: 'Align a HORIZONTAL cut (0°) through the Right Triangular Prism.',
        mathFact: 'Slicing a right triangular prism parallel to its triangular bases always produces a congruent Triangle.',
      },
    ],
  },
  {
    id: 'tri-prism-vertical',
    title: 'STAGE 03 · PERPENDICULAR SLICE',
    layers: [
      {
        solid: 'triangular_prism',
        color: '#38bdf8',
        emissive: '#0284c7',
        scale: 1.0,
        targetShape: 'rectangle',
        targetPlane: { pitch: 90, yaw: 0, offset: 0.0 },
        toleranceDeg: 8,
        promptHint: 'Snap to VERTICAL (90°) perpendicular to the Triangular Prism base.',
        mathFact: 'Any plane perpendicular to the bases of a right prism cuts through two lateral edges to form a Rectangle!',
      },
    ],
  },
  {
    id: 'sq-pyr-apex',
    title: 'STAGE 04 · APEX MERIDIAN',
    layers: [
      {
        solid: 'square_pyramid',
        color: '#c084fc',
        emissive: '#9333ea',
        scale: 1.0,
        targetShape: 'triangle',
        targetPlane: { pitch: 90, yaw: 0, offset: 0.0 },
        toleranceDeg: 8,
        promptHint: 'Slice VERTICALLY (90°) straight through the Square Pyramid apex.',
        mathFact: 'A vertical plane passing through a pyramid’s apex and base always stamps a Triangle.',
      },
    ],
  },
  {
    id: 'sq-pyr-offset',
    title: 'STAGE 05 · OFF-CENTER PYRAMID',
    layers: [
      {
        solid: 'square_pyramid',
        color: '#f472b6',
        emissive: '#db2777',
        scale: 1.0,
        targetShape: 'trapezoid',
        targetPlane: { pitch: 90, yaw: 0, offset: 0.38 },
        toleranceDeg: 9,
        promptHint: 'Set VERTICAL (90°) and shift OFFSET to ~0.38 away from the apex.',
        mathFact: 'A vertical cut parallel to a pyramid’s base edge that misses the apex slices two sloping faces and the base into a Trapezoid!',
      },
    ],
  },
  {
    id: 'hex-prism-horizontal',
    title: 'STAGE 06 · SIX-SIDED GEM',
    layers: [
      {
        solid: 'hexagonal_prism',
        color: '#fbbf24',
        emissive: '#d97706',
        scale: 1.0,
        targetShape: 'hexagon',
        targetPlane: { pitch: 0, yaw: 0, offset: 0.0 },
        toleranceDeg: 8,
        promptHint: 'Align a HORIZONTAL cut (0°) across the Right Hexagonal Prism.',
        mathFact: 'A right hexagonal prism sliced parallel to its base reveals a regular 6-sided Hexagon.',
      },
    ],
  },
  {
    id: 'rect-prism-corner',
    title: 'STAGE 07 · CORNER BEVEL',
    layers: [
      {
        solid: 'rectangular_prism',
        color: '#2dd4bf',
        emissive: '#0d9488',
        scale: 1.0,
        targetShape: 'triangle',
        targetPlane: { pitch: 52, yaw: 45, offset: 0.72 },
        toleranceDeg: 10,
        promptHint: 'Tilt DIAGONAL (~52° pitch, 45° yaw) and push OFFSET high (~0.72) to clip a corner.',
        mathFact: 'Slicing off a single corner of a rectangular prism intersects exactly 3 faces, stamping a Triangle!',
      },
    ],
  },
  {
    id: 'nested-geode-1',
    title: 'STAGE 08 · LAYERED GEODE I',
    layers: [
      {
        solid: 'square_pyramid',
        color: '#818cf8',
        emissive: '#4f46e5',
        scale: 1.05,
        targetShape: 'rectangle',
        targetPlane: { pitch: 0, yaw: 0, offset: -0.15 },
        toleranceDeg: 8,
        promptHint: 'OUTER SHELL: Slice HORIZONTALLY (0°) to peel the Square Pyramid shell.',
        mathFact: 'A horizontal cut parallel to a square pyramid’s base creates a smaller similar Square (Rectangle).',
      },
      {
        solid: 'triangular_pyramid',
        color: '#facc15',
        emissive: '#ca8a04',
        scale: 0.88,
        targetShape: 'triangle',
        targetPlane: { pitch: 0, yaw: 20, offset: -0.1 },
        toleranceDeg: 10,
        promptHint: 'SHIFTING CORE: Track the warping Triangular Pyramid and slice HORIZONTALLY (0°)!',
        mathFact: 'Any cut parallel to the base of a triangular pyramid produces a similar Triangle.',
        warping: true,
      },
    ],
  },
  {
    id: 'rect-prism-pentagon',
    title: 'STAGE 09 · FIVE-FACE DIAGONAL',
    layers: [
      {
        solid: 'rectangular_prism',
        color: '#fb7185',
        emissive: '#e11d48',
        scale: 1.0,
        targetShape: 'pentagon',
        targetPlane: { pitch: 55, yaw: 38, offset: 0.25 },
        toleranceDeg: 10,
        promptHint: 'Tilt DIAGONAL (~55° pitch, ~38° yaw, offset ~0.25) to cut across 5 faces!',
        mathFact: 'A tilted diagonal plane can intersect 5 of a rectangular prism’s 6 faces to stamp a Pentagon!',
      },
    ],
  },
  {
    id: 'nested-geode-2',
    title: 'STAGE 10 · MASTER PRISM CORE',
    layers: [
      {
        solid: 'hexagonal_prism',
        color: '#38bdf8',
        emissive: '#0284c7',
        scale: 1.04,
        targetShape: 'rectangle',
        targetPlane: { pitch: 90, yaw: 0, offset: 0.0 },
        toleranceDeg: 8,
        promptHint: 'OUTER SHELL: Slice VERTICALLY (90°) through the Hexagonal Prism.',
        mathFact: 'Slicing a right hexagonal prism perpendicular to its bases produces a crisp Rectangle.',
      },
      {
        solid: 'rectangular_prism',
        color: '#e879f9',
        emissive: '#c026d3',
        scale: 0.9,
        targetShape: 'hexagon',
        targetPlane: { pitch: 54, yaw: 45, offset: 0.0 },
        toleranceDeg: 10,
        promptHint: 'WARPING CORE: Cut through the center at ~54° pitch, 45° yaw to hit all 6 faces!',
        mathFact: 'A diagonal plane through the center of a rectangular prism can intersect all 6 faces, forming a Hexagon!',
        warping: true,
      },
    ],
  },
];

/** Pool of snappy challenges for Time-Trial Rush mode. */
export const RUSH_POOL: ChallengeSpec[] = [
  STUDIO_CHALLENGES[0],
  STUDIO_CHALLENGES[1],
  STUDIO_CHALLENGES[2],
  STUDIO_CHALLENGES[3],
  STUDIO_CHALLENGES[4],
  STUDIO_CHALLENGES[5],
  STUDIO_CHALLENGES[6],
  STUDIO_CHALLENGES[7],
  STUDIO_CHALLENGES[8],
  STUDIO_CHALLENGES[9],
];
