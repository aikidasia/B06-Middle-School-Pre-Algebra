import type { PolygonSlide } from './types';

export const GRID_HALF_X = 12;
export const GRID_HALF_Y = 8;

export function formatScaleFactor(k: number): string {
  switch (k) {
    case 0.25:
      return '0.25';
    case 0.5:
      return '0.5';
    case 0.75:
      return '0.75';
    default:
      return String(k);
  }
}

export function formatScaleFraction(k: number): string {
  switch (k) {
    case 0.25:
      return '¼';
    case 0.5:
      return '½';
    case 0.75:
      return '¾';
    case 1.5:
      return '3/2';
    case 2.5:
      return '5/2';
    default:
      return String(k);
  }
}

/**
 * Curated Grade 8 Dilation Slides across 4 progressive tiers.
 * Every pre-image vertex (x, y) and dilated vertex (k*x, k*y) is an exact integer
 * strictly inside [-12..12] x [-8..8], with no vertex at (0, 0).
 */
export const SLIDE_LIBRARY: PolygonSlide[] = [
  // ===== TIER 1: Clean Triangles (k = 2, 0.5, 3) =====
  {
    id: 't1-tri-enlarge-2',
    name: 'Aperture Triangle',
    tier: 1,
    vertices: [
      { x: 1, y: 1 },
      { x: 4, y: 1 },
      { x: 2, y: 3 },
    ],
    labels: ['A', 'B', 'C'],
    targetK: 2,
  },
  {
    id: 't1-tri-shrink-05',
    name: 'Condenser Triangle',
    tier: 1,
    vertices: [
      { x: 2, y: 2 },
      { x: 10, y: 2 },
      { x: 6, y: 8 },
    ],
    labels: ['A', 'B', 'C'],
    targetK: 0.5,
  },
  {
    id: 't1-tri-enlarge-3',
    name: 'Prism Triangle',
    tier: 1,
    vertices: [
      { x: 1, y: 1 },
      { x: 3, y: 1 },
      { x: 1, y: 2 },
    ],
    labels: ['A', 'B', 'C'],
    targetK: 3,
  },
  {
    id: 't1-tri-q2-enlarge-2',
    name: 'Lantern Triangle',
    tier: 1,
    vertices: [
      { x: -1, y: 1 },
      { x: -5, y: 2 },
      { x: -2, y: 4 },
    ],
    labels: ['A', 'B', 'C'],
    targetK: 2,
  },

  // ===== TIER 2: Rectangles & Multi-Quadrant Triangles (k = 0.5, 1.5, 2, 0.25) =====
  {
    id: 't2-rect-enlarge-2',
    name: 'Cinema Frame',
    tier: 2,
    vertices: [
      { x: -2, y: 1 },
      { x: 3, y: 1 },
      { x: 3, y: 3 },
      { x: -2, y: 3 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 2,
  },
  {
    id: 't2-tri-enlarge-15',
    name: 'Shutter Delta',
    tier: 2,
    vertices: [
      { x: 2, y: -2 },
      { x: 6, y: -2 },
      { x: 4, y: 4 },
    ],
    labels: ['A', 'B', 'C'],
    targetK: 1.5,
  },
  {
    id: 't2-rect-shrink-05',
    name: '35mm Slide Plate',
    tier: 2,
    vertices: [
      { x: -8, y: -4 },
      { x: 4, y: -4 },
      { x: 4, y: 6 },
      { x: -8, y: 6 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 0.5,
  },
  {
    id: 't2-rect-shrink-025',
    name: 'Wide Reel Plate',
    tier: 2,
    vertices: [
      { x: 4, y: 4 },
      { x: 12, y: 4 },
      { x: 12, y: 8 },
      { x: 4, y: 8 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 0.25,
  },
  {
    id: 't2-tri-multi-enlarge-2',
    name: 'Cross-Axis Delta',
    tier: 2,
    vertices: [
      { x: -3, y: -2 },
      { x: 4, y: -1 },
      { x: 1, y: 3 },
    ],
    labels: ['A', 'B', 'C'],
    targetK: 2,
  },

  // ===== TIER 3: Trapezoids & Parallelograms (k = 0.75, 1.5, 2.5, 3, 4) =====
  {
    id: 't3-trap-shrink-075',
    name: 'Optical Trapezoid',
    tier: 3,
    vertices: [
      { x: -8, y: -4 },
      { x: 8, y: -4 },
      { x: 4, y: 4 },
      { x: -4, y: 4 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 0.75,
  },
  {
    id: 't3-para-enlarge-25',
    name: 'Beam Parallelogram',
    tier: 3,
    vertices: [
      { x: -2, y: -2 },
      { x: 2, y: -2 },
      { x: 4, y: 2 },
      { x: 0, y: 2 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 2.5,
  },
  {
    id: 't3-trap-enlarge-15',
    name: 'Spotlight Hood',
    tier: 3,
    vertices: [
      { x: -6, y: -2 },
      { x: -2, y: -2 },
      { x: 0, y: 4 },
      { x: -8, y: 4 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 1.5,
  },
  {
    id: 't3-rect-enlarge-4',
    name: 'Micro-Slide Frame',
    tier: 3,
    vertices: [
      { x: 1, y: -1 },
      { x: 3, y: -1 },
      { x: 3, y: 2 },
      { x: 1, y: 2 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 4,
  },
  {
    id: 't3-trap-enlarge-3',
    name: 'Condenser Hood',
    tier: 3,
    vertices: [
      { x: -3, y: -2 },
      { x: 3, y: -2 },
      { x: 2, y: 2 },
      { x: -1, y: 2 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 3,
  },

  // ===== TIER 4: Complex L-Shapes, Pentagons & Master Optics =====
  {
    id: 't4-lshape-enlarge-2',
    name: 'Aperture L-Bracket',
    tier: 4,
    vertices: [
      { x: 1, y: 1 },
      { x: 4, y: 1 },
      { x: 4, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 4 },
      { x: 1, y: 4 },
    ],
    labels: ['A', 'B', 'C', 'D', 'E', 'F'],
    targetK: 2,
  },
  {
    id: 't4-pent-shrink-05',
    name: 'Pentagon Prism',
    tier: 4,
    vertices: [
      { x: -6, y: -4 },
      { x: 6, y: -4 },
      { x: 8, y: 2 },
      { x: 0, y: 8 },
      { x: -8, y: 2 },
    ],
    labels: ['A', 'B', 'C', 'D', 'E'],
    targetK: 0.5,
  },
  {
    id: 't4-lshape-shrink-075',
    name: 'Mirror L-Mount',
    tier: 4,
    vertices: [
      { x: -12, y: -4 },
      { x: -4, y: -4 },
      { x: -4, y: 0 },
      { x: -8, y: 0 },
      { x: -8, y: 8 },
      { x: -12, y: 8 },
    ],
    labels: ['A', 'B', 'C', 'D', 'E', 'F'],
    targetK: 0.75,
  },
  {
    id: 't4-pent-enlarge-15',
    name: 'Crown Lens Slide',
    tier: 4,
    vertices: [
      { x: -4, y: -4 },
      { x: 4, y: -4 },
      { x: 6, y: 0 },
      { x: 0, y: 4 },
      { x: -6, y: 0 },
    ],
    labels: ['A', 'B', 'C', 'D', 'E'],
    targetK: 1.5,
  },
  {
    id: 't4-kite-enlarge-25',
    name: 'Diamond Aperture',
    tier: 4,
    vertices: [
      { x: 0, y: 2 },
      { x: 4, y: 0 },
      { x: 0, y: -2 },
      { x: -2, y: 0 },
    ],
    labels: ['A', 'B', 'C', 'D'],
    targetK: 2.5,
  },
  {
    id: 't4-lshape-shrink-025',
    name: 'Master Rail Slide',
    tier: 4,
    vertices: [
      { x: -12, y: -8 },
      { x: 4, y: -8 },
      { x: 4, y: -4 },
      { x: -4, y: -4 },
      { x: -4, y: 8 },
      { x: -12, y: 8 },
    ],
    labels: ['A', 'B', 'C', 'D', 'E', 'F'],
    targetK: 0.25,
  },
];

export function tierForAlignmentCount(alignments: number): number {
  if (alignments < 2) return 1;
  if (alignments < 5) return 2;
  if (alignments < 8) return 3;
  return 4;
}

export function pickNextSlide(tier: number, recentIds: string[]): PolygonSlide {
  const tierPool = SLIDE_LIBRARY.filter((s) => s.tier === tier);
  const fresh = tierPool.filter((s) => !recentIds.includes(s.id));
  const candidates = fresh.length > 0 ? fresh : tierPool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}
