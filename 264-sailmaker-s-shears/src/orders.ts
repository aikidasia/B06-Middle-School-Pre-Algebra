import { SailOrder } from './types';

export const DAILY_BOLT_SUPPLY = 180; // sq ft of cream sailcloth in daily pile

export const SAIL_ORDERS: SailOrder[] = [
  {
    id: 1,
    name: 'Harbor Jib',
    subtitle: 'Parallelogram Decomposition',
    kind: 'parallelogram',
    base: 8,
    height: 5,
    shearOffset: 3,
    targetArea: 40,
    formulaText: 'Area = b × h = 8 ft × 5 ft = 40 sq ft',
    lessonNote:
      'Slicing along the 90° perpendicular altitude turns any parallelogram into a rectangle with the exact same base and height.',
    baseReward: 120,
    showGuideHint: true,
  },
  {
    id: 2,
    name: 'Trade Mainsail',
    subtitle: 'Steep Parallelogram',
    kind: 'parallelogram',
    base: 10,
    height: 4,
    shearOffset: 4,
    targetArea: 40,
    formulaText: 'Area = b × h = 10 ft × 4 ft = 40 sq ft',
    lessonNote:
      'Even with a long slant side (5.7 ft), only the true perpendicular height (4 ft) determines the sail area.',
    baseReward: 140,
    showGuideHint: false,
  },
  {
    id: 3,
    name: 'Gaff Topsail',
    subtitle: 'Triangle — Duplicate & Halve',
    kind: 'triangle',
    base: 8,
    height: 6,
    shearOffset: 3,
    targetArea: 24,
    formulaText: 'Area = ½ × b × h = ½ × 8 × 6 = 24 sq ft',
    lessonNote:
      'Two identical triangles form a parallelogram of area b × h — so one triangle is always exactly half!',
    baseReward: 160,
    showGuideHint: true,
  },
  {
    id: 4,
    name: 'Storm Staysail',
    subtitle: 'Wide Triangle — Duplicate & Halve',
    kind: 'triangle',
    base: 10,
    height: 5,
    shearOffset: 4,
    targetArea: 25,
    formulaText: 'Area = ½ × b × h = ½ × 10 × 5 = 25 sq ft',
    lessonNote:
      'Duplicate to build a 10 × 5 parallelogram, slice straight down at 90°, then halve the 50 sq ft rectangle to get 25 sq ft.',
    baseReward: 180,
    showGuideHint: false,
  },
  {
    id: 5,
    name: 'Brigantine Course',
    subtitle: 'Trapezoid Decomposition',
    kind: 'trapezoid',
    base: 12,
    topBase: 6,
    height: 4,
    shearOffset: 3,
    targetArea: 36,
    formulaText: 'Area = ½ × (12 + 6) × 4 = 9 ft × 4 ft = 36 sq ft',
    lessonNote:
      'Slicing both perpendicular altitudes detaches two wing triangles that pair into a 3 × 4 rectangle beside the 6 × 4 core!',
    baseReward: 210,
    showGuideHint: true,
  },
  {
    id: 6,
    name: 'Master Bolt Challenge',
    subtitle: 'Massive Trapezoid + 2 Triangles',
    kind: 'multipanel',
    base: 14,
    topBase: 8,
    height: 4,
    shearOffset: 3,
    boltWidth: 14,
    cornerTriBase: 3,
    targetArea: 56,
    formulaText: 'Trapezoid (44) + 2 Triangles (6 + 6) = 56 sq ft Bolt!',
    lessonNote:
      'Master craft! Trimming two 3×4 corner triangles frees a massive 44 sq ft trapezoid from a single 14×4 bolt with zero waste.',
    baseReward: 280,
    showGuideHint: false,
  },
];

export function getOrderById(id: number): SailOrder {
  return SAIL_ORDERS.find((o) => o.id === id) ?? SAIL_ORDERS[0];
}
