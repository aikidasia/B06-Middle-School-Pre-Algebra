import type { LevelConfig } from './types';

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    orderNumber: 'ORDER #01',
    title: 'Ribbon Cubelet',
    client: 'Momo Bakery',
    solidType: 'rectangular_prism',
    solidLabel: 'Rectangular Prism',
    wrapPattern: 'polka',
    wrapName: 'Blush Polka',
    dims: { length: 3, width: 2, height: 2 },
    worldScale: 0.72,
    faces: [
      { id: 'bottom', label: 'Bottom Base', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2', isHiddenWhenClosed: true },
      { id: 'top', label: 'Top Lid', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2' },
      { id: 'front', label: 'Front Face', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2' },
      { id: 'back', label: 'Back Face', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2', isHiddenWhenClosed: true },
      { id: 'left', label: 'Left Side', shape: 'rectangle', dimA: 2, dimB: 2, area: 4, formulaHint: '2 × 2' },
      { id: 'right', label: 'Right Side', shape: 'rectangle', dimA: 2, dimB: 2, area: 4, formulaHint: '2 × 2' },
    ],
    totalSurfaceArea: 32,
    tip: 'Unfold the box flat so you don’t miss the hidden Bottom Base or Back Face!',
  },
  {
    id: 2,
    orderNumber: 'ORDER #02',
    title: 'Matcha Tea Tin',
    client: 'Koto Tea House',
    solidType: 'rectangular_prism',
    solidLabel: 'Rectangular Prism',
    wrapPattern: 'stripes',
    wrapName: 'Mint Stripes',
    dims: { length: 4, width: 3, height: 2 },
    worldScale: 0.62,
    faces: [
      { id: 'bottom', label: 'Bottom Base', shape: 'rectangle', dimA: 4, dimB: 3, area: 12, formulaHint: '4 × 3', isHiddenWhenClosed: true },
      { id: 'top', label: 'Top Lid', shape: 'rectangle', dimA: 4, dimB: 3, area: 12, formulaHint: '4 × 3' },
      { id: 'front', label: 'Front Face', shape: 'rectangle', dimA: 4, dimB: 2, area: 8, formulaHint: '4 × 2' },
      { id: 'back', label: 'Back Face', shape: 'rectangle', dimA: 4, dimB: 2, area: 8, formulaHint: '4 × 2', isHiddenWhenClosed: true },
      { id: 'left', label: 'Left Side', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2' },
      { id: 'right', label: 'Right Side', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2' },
    ],
    totalSurfaceArea: 52,
    tip: 'Opposite faces of a rectangular prism have matching areas: Top = Bottom, Front = Back, Left = Right.',
  },
  {
    id: 3,
    orderNumber: 'ORDER #03',
    title: 'Alpine Chocolate Box',
    client: 'Edelweiss Sweets',
    solidType: 'triangular_prism',
    solidLabel: 'Triangular Prism',
    wrapPattern: 'stars',
    wrapName: 'Buttercup Stars',
    // Pythagorean 3-4-5 half-triangle: base = 6, altitude = 4, slant = 5, length = 4
    dims: { length: 6, width: 4, height: 4, slant: 5 },
    worldScale: 0.44,
    faces: [
      { id: 'bottom', label: 'Bottom Base', shape: 'rectangle', dimA: 6, dimB: 4, area: 24, formulaHint: '6 × 4', isHiddenWhenClosed: true },
      { id: 'front', label: 'Front Triangle', shape: 'triangle', dimA: 6, dimB: 4, area: 12, formulaHint: '½ × 6 × 4' },
      { id: 'back', label: 'Back Triangle', shape: 'triangle', dimA: 6, dimB: 4, area: 12, formulaHint: '½ × 6 × 4', isHiddenWhenClosed: true },
      { id: 'left', label: 'Left Slant', shape: 'rectangle', dimA: 5, dimB: 4, area: 20, formulaHint: '5 × 4' },
      { id: 'right', label: 'Right Slant', shape: 'rectangle', dimA: 5, dimB: 4, area: 20, formulaHint: '5 × 4' },
    ],
    totalSurfaceArea: 88,
    tip: 'Remember triangle area is ½ × base × height! A triangular prism has 2 triangles + 3 rectangles.',
  },
  {
    id: 4,
    orderNumber: 'ORDER #04',
    title: 'Boutique Pyramid Box',
    client: 'Solstice Candles',
    solidType: 'square_pyramid',
    solidLabel: 'Square Pyramid',
    wrapPattern: 'gingham',
    wrapName: 'Lavender Gingham',
    // Base = 4x4, slant height (triangle altitude) = 5 -> pyramid vertical height = sqrt(25 - 4) ≈ 4.58
    dims: { length: 4, width: 4, height: 5 },
    worldScale: 0.48,
    faces: [
      { id: 'bottom', label: 'Square Base', shape: 'rectangle', dimA: 4, dimB: 4, area: 16, formulaHint: '4 × 4', isHiddenWhenClosed: true },
      { id: 'front', label: 'Front Triangle', shape: 'triangle', dimA: 4, dimB: 5, area: 10, formulaHint: '½ × 4 × 5' },
      { id: 'back', label: 'Back Triangle', shape: 'triangle', dimA: 4, dimB: 5, area: 10, formulaHint: '½ × 4 × 5', isHiddenWhenClosed: true },
      { id: 'left', label: 'Left Triangle', shape: 'triangle', dimA: 4, dimB: 5, area: 10, formulaHint: '½ × 4 × 5' },
      { id: 'right', label: 'Right Triangle', shape: 'triangle', dimA: 4, dimB: 5, area: 10, formulaHint: '½ × 4 × 5' },
    ],
    totalSurfaceArea: 56,
    tip: 'A square pyramid unfolds like a star: 1 square base + 4 identical triangular faces.',
  },
  {
    id: 5,
    orderNumber: 'ORDER #05',
    title: 'Zero-Waste Stationery',
    client: 'Paperleaf Studio',
    solidType: 'rectangular_prism',
    solidLabel: 'Rectangular Prism + Scrap Budget',
    wrapPattern: 'stripes',
    wrapName: 'Mint Stripes',
    dims: { length: 3, width: 2, height: 1 },
    worldScale: 0.76,
    faces: [
      { id: 'bottom', label: 'Bottom Base', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2', isHiddenWhenClosed: true },
      { id: 'top', label: 'Top Lid', shape: 'rectangle', dimA: 3, dimB: 2, area: 6, formulaHint: '3 × 2' },
      { id: 'front', label: 'Front Face', shape: 'rectangle', dimA: 3, dimB: 1, area: 3, formulaHint: '3 × 1' },
      { id: 'back', label: 'Back Face', shape: 'rectangle', dimA: 3, dimB: 1, area: 3, formulaHint: '3 × 1', isHiddenWhenClosed: true },
      { id: 'left', label: 'Left Side', shape: 'rectangle', dimA: 2, dimB: 1, area: 2, formulaHint: '2 × 1' },
      { id: 'right', label: 'Right Side', shape: 'rectangle', dimA: 2, dimB: 1, area: 2, formulaHint: '2 × 1' },
    ],
    totalSurfaceArea: 22,
    tip: 'Scrap Budget Order! Measure all 6 faces, then pack them onto an exact 11 × 2 cm scrap sheet with ZERO waste.',
    // Total area = 22 cm² -> exact 11 x 2 grid!
    // Tiles: 3x2 (bottom), 3x2 (top), 3x1 (front), 3x1 (back), 2x1 (left), 2x1 (right)
    // Solution: col 0..2: 3x2; col 3..5: 3x2; col 6..8 row 0: 3x1; col 6..8 row 1: 3x1; col 9..10 row 0: 2x1; col 9..10 row 1: 2x1!
    scrapBudget: {
      gridCols: 11,
      gridRows: 2,
      tiles: [
        { id: 'bottom', label: 'Bottom (3×2)', w: 3, h: 2, area: 6, color: '#8ad8b8' },
        { id: 'top', label: 'Top (3×2)', w: 3, h: 2, area: 6, color: '#6fc8a4' },
        { id: 'front', label: 'Front (3×1)', w: 3, h: 1, area: 3, color: '#f7b2c4' },
        { id: 'back', label: 'Back (3×1)', w: 3, h: 1, area: 3, color: '#f295ae' },
        { id: 'left', label: 'Left (2×1)', w: 2, h: 1, area: 2, color: '#f9d87c' },
        { id: 'right', label: 'Right (2×1)', w: 2, h: 1, area: 2, color: '#f4c553' },
      ],
    },
  },
  {
    id: 6,
    orderNumber: 'ORDER #06',
    title: 'Grand Origami Pyramid',
    client: 'Origami Museum',
    solidType: 'square_pyramid',
    solidLabel: 'Square Pyramid + Scrap Budget',
    wrapPattern: 'polka',
    wrapName: 'Blush Polka',
    // Base = 6x6 (36 cm²), 4 triangles base=6, slant=5 (each 15 cm², total 60 cm²). Total SA = 96 cm²!
    // Exact 12 x 8 cm scrap sheet = 96 cm²!
    dims: { length: 6, width: 6, height: 5 },
    worldScale: 0.40,
    faces: [
      { id: 'bottom', label: 'Square Base', shape: 'rectangle', dimA: 6, dimB: 6, area: 36, formulaHint: '6 × 6', isHiddenWhenClosed: true },
      { id: 'front', label: 'Front Triangle', shape: 'triangle', dimA: 6, dimB: 5, area: 15, formulaHint: '½ × 6 × 5' },
      { id: 'back', label: 'Back Triangle', shape: 'triangle', dimA: 6, dimB: 5, area: 15, formulaHint: '½ × 6 × 5', isHiddenWhenClosed: true },
      { id: 'left', label: 'Left Triangle', shape: 'triangle', dimA: 6, dimB: 5, area: 15, formulaHint: '½ × 6 × 5' },
      { id: 'right', label: 'Right Triangle', shape: 'triangle', dimA: 6, dimB: 5, area: 15, formulaHint: '½ × 6 × 5' },
    ],
    totalSurfaceArea: 96,
    tip: 'Master Order! Two identical triangles pair into one 6×5 rectangle. Pack the 6×6 base + two triangle pairs onto the 16×6 sheet!',
    // Wait: 12x8 = 96. Can we pack 6x6 + 6x5 + 6x5 into 12x8?
    // Let's check! 6x6 leaves 6x8 on the right and 6x2 below! Wait: 6x5 + 6x5 = 60, can two 6x5 rectangles fit in 12x8 minus 6x6?
    // Let's check exact tiling: 16 x 6 = 96!
    // In 16 x 6: col 0..5 (6x6), col 6..10 (5x6), col 11..15 (5x6)! 6 + 5 + 5 = 16! Exact 100% zero-waste tiling!
    scrapBudget: {
      gridCols: 16,
      gridRows: 6,
      tiles: [
        { id: 'bottom', label: 'Base (6×6)', w: 6, h: 6, area: 36, color: '#f7a8be' },
        { id: 'tri_pair_1', label: 'Front+Back Pair (6×5)', w: 6, h: 5, area: 30, pairNote: '2 triangles = 6×5 rect', color: '#9edbc3' },
        { id: 'tri_pair_2', label: 'Left+Right Pair (6×5)', w: 6, h: 5, area: 30, pairNote: '2 triangles = 6×5 rect', color: '#b7a9ee' },
      ],
    },
  },
];

/** Generate 4 tactile multiple-choice area options (always including exact answer) */
export function buildAreaChoices(area: number, shape: 'rectangle' | 'triangle', dimA: number, dimB: number): number[] {
  const candidates = new Set<number>([area]);
  if (shape === 'triangle') {
    // Common Grade 6 mistake: forgetting the 1/2 factor!
    candidates.add(dimA * dimB);
    candidates.add(dimA + dimB);
    candidates.add(Math.max(2, area + dimA));
    candidates.add(Math.max(2, area - 2));
  } else {
    // Common Grade 6 mistake: perimeter / addition instead of multiplication
    candidates.add(dimA + dimB);
    candidates.add(2 * (dimA + dimB));
    candidates.add(area + dimA);
    candidates.add(Math.max(2, area - dimB));
  }
  const distractors = [...candidates].filter((v) => v !== area && v > 0);
  // Deterministic sort/pick so choices are clean and readable
  const picked = distractors.slice(0, 3);
  while (picked.length < 3) {
    const fallback = area + (picked.length + 1) * 2;
    if (!picked.includes(fallback) && fallback !== area) picked.push(fallback);
  }
  const all = [area, ...picked];
  all.sort((a, b) => a - b);
  return all;
}
