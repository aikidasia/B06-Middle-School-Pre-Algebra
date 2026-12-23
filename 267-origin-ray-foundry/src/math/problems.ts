import type { MachineProblem, Point2D, RepresentationType } from '../types';

export const GRID_MAX = 12;

interface PropSpec {
  k: number;
  kLabel: string;
  eqLabel: string;
  points: Point2D[];
}

const WAVE1_PROP: PropSpec[] = [
  { k: 1, kLabel: '1', eqLabel: 'y = x', points: [{ x: 2, y: 2 }, { x: 5, y: 5 }, { x: 9, y: 9 }] },
  { k: 2, kLabel: '2', eqLabel: 'y = 2x', points: [{ x: 1, y: 2 }, { x: 3, y: 6 }, { x: 5, y: 10 }] },
  { k: 3, kLabel: '3', eqLabel: 'y = 3x', points: [{ x: 1, y: 3 }, { x: 2, y: 6 }, { x: 4, y: 12 }] },
  { k: 0.5, kLabel: '0.5', eqLabel: 'y = 0.5x', points: [{ x: 2, y: 1 }, { x: 6, y: 3 }, { x: 10, y: 5 }] },
  { k: 2, kLabel: '2', eqLabel: 'y = 2x', points: [{ x: 2, y: 4 }, { x: 4, y: 8 }, { x: 6, y: 12 }] },
];

const WAVE2_PROP: PropSpec[] = [
  { k: 1.5, kLabel: '1.5', eqLabel: 'y = 1.5x', points: [{ x: 2, y: 3 }, { x: 4, y: 6 }, { x: 8, y: 12 }] },
  { k: 2.5, kLabel: '2.5', eqLabel: 'y = 2.5x', points: [{ x: 2, y: 5 }, { x: 4, y: 10 }] },
  { k: 0.5, kLabel: '1/2', eqLabel: 'y = 0.5x', points: [{ x: 4, y: 2 }, { x: 8, y: 4 }, { x: 12, y: 6 }] },
  { k: 3, kLabel: '3', eqLabel: 'y = 3x', points: [{ x: 1, y: 3 }, { x: 3, y: 9 }, { x: 4, y: 12 }] },
  { k: 1, kLabel: '1', eqLabel: 'y = x', points: [{ x: 3, y: 3 }, { x: 7, y: 7 }, { x: 11, y: 11 }] },
];

const WAVE3_PROP: PropSpec[] = [
  { k: 2 / 3, kLabel: '2/3', eqLabel: 'y = (2/3)x', points: [{ x: 3, y: 2 }, { x: 6, y: 4 }, { x: 9, y: 6 }] },
  { k: 3 / 4, kLabel: '3/4', eqLabel: 'y = (3/4)x', points: [{ x: 4, y: 3 }, { x: 8, y: 6 }, { x: 12, y: 9 }] },
  { k: 4 / 3, kLabel: '4/3', eqLabel: 'y = (4/3)x', points: [{ x: 3, y: 4 }, { x: 6, y: 8 }, { x: 9, y: 12 }] },
  { k: 1.5, kLabel: '1.5', eqLabel: 'y = 1.5x', points: [{ x: 2, y: 3 }, { x: 6, y: 9 }, { x: 8, y: 12 }] },
  { k: 0.25, kLabel: '1/4', eqLabel: 'y = 0.25x', points: [{ x: 4, y: 1 }, { x: 8, y: 2 }, { x: 12, y: 3 }] },
  { k: 4, kLabel: '4', eqLabel: 'y = 4x', points: [{ x: 1, y: 4 }, { x: 2, y: 8 }, { x: 3, y: 12 }] },
  { k: 2.5, kLabel: '2.5', eqLabel: 'y = 2.5x', points: [{ x: 2, y: 5 }, { x: 3, y: 7.5 }, { x: 4, y: 10 }] },
];

interface FaultSpec {
  eqLabel: string;
  points: Point2D[];
  reason: 'y_intercept' | 'curve' | 'inconsistent_ratio';
  explanation: string;
}

const WAVE1_FAULT: FaultSpec[] = [
  {
    eqLabel: 'y = x + 3',
    points: [{ x: 1, y: 4 }, { x: 4, y: 7 }, { x: 7, y: 10 }],
    reason: 'y_intercept',
    explanation: 'Nonzero y-intercept (+3): line misses origin (0, 0).',
  },
  {
    eqLabel: 'y = 2x + 2',
    points: [{ x: 1, y: 4 }, { x: 3, y: 8 }, { x: 5, y: 12 }],
    reason: 'y_intercept',
    explanation: 'Nonzero y-intercept (+2): ratios 4/1 ≠ 8/3.',
  },
  {
    eqLabel: 'y = 0.5x + 4',
    points: [{ x: 2, y: 5 }, { x: 6, y: 7 }, { x: 10, y: 9 }],
    reason: 'y_intercept',
    explanation: 'Starts at (0, 4) instead of (0, 0).',
  },
  {
    eqLabel: 'y = x + 4',
    points: [{ x: 2, y: 6 }, { x: 5, y: 9 }, { x: 8, y: 12 }],
    reason: 'y_intercept',
    explanation: 'Constant offset +4 breaks proportionality.',
  },
];

const WAVE2_FAULT: FaultSpec[] = [
  {
    eqLabel: 'y = 2x + 3',
    points: [{ x: 1, y: 5 }, { x: 2, y: 7 }, { x: 4, y: 11 }],
    reason: 'y_intercept',
    explanation: 'Nonzero y-intercept (+3): does not pass through (0, 0).',
  },
  {
    eqLabel: 'y = 0.25x²',
    points: [{ x: 2, y: 1 }, { x: 4, y: 4 }, { x: 6, y: 9 }],
    reason: 'curve',
    explanation: 'Bending curve (x²): ratio y/x changes from 0.5 to 1.5.',
  },
  {
    eqLabel: 'y = 1.5x + 2',
    points: [{ x: 2, y: 5 }, { x: 4, y: 8 }, { x: 6, y: 11 }],
    reason: 'y_intercept',
    explanation: 'Line has y-intercept +2 and misses (0, 0).',
  },
  {
    eqLabel: 'y = 0.5x²',
    points: [{ x: 2, y: 2 }, { x: 3, y: 4.5 }, { x: 4, y: 8 }],
    reason: 'curve',
    explanation: 'Quadratic curve: y/x is not constant.',
  },
];

const WAVE3_FAULT: FaultSpec[] = [
  {
    eqLabel: 'y = 2x + 1',
    points: [{ x: 1, y: 3 }, { x: 3, y: 7 }, { x: 5, y: 11 }],
    reason: 'y_intercept',
    explanation: 'Subtle y-intercept (+1): 3/1 ≠ 7/3.',
  },
  {
    eqLabel: 'y = (2/3)x + 2',
    points: [{ x: 3, y: 4 }, { x: 6, y: 6 }, { x: 9, y: 8 }],
    reason: 'y_intercept',
    explanation: 'Nonzero y-intercept (+2) misses origin (0, 0).',
  },
  {
    eqLabel: 'y = 12 / x',
    points: [{ x: 2, y: 6 }, { x: 4, y: 3 }, { x: 6, y: 2 }],
    reason: 'curve',
    explanation: 'Inverse curve (xy = 12): y/x is not constant.',
  },
  {
    eqLabel: 'y = 0.2x² + 1',
    points: [{ x: 2, y: 1.8 }, { x: 5, y: 6 }, { x: 7, y: 10.8 }],
    reason: 'curve',
    explanation: 'Curving relationship with nonzero intercept.',
  },
  {
    eqLabel: 'Variable Gear',
    points: [{ x: 2, y: 3 }, { x: 4, y: 6 }, { x: 8, y: 10 }],
    reason: 'inconsistent_ratio',
    explanation: 'Third point bends off: 3/2 = 1.5, but 10/8 = 1.25.',
  },
  {
    eqLabel: 'y = 1.5x - 1',
    points: [{ x: 2, y: 2 }, { x: 4, y: 5 }, { x: 8, y: 11 }],
    reason: 'y_intercept',
    explanation: 'Negative y-intercept (-1) misses origin (0, 0).',
  },
];

function pick<T>(arr: T[], seedOffset: number): T {
  const idx = Math.floor(Math.random() * arr.length + seedOffset) % arr.length;
  return arr[idx];
}

export function formatNumber(n: number): string {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return Number(n.toFixed(2)).toString();
}

export function formatSlopeReadout(k: number): string {
  if (!Number.isFinite(k) || k < 0) return '—';
  if (k > 25) return '> 25';
  // Check common clean fractions first
  const fracs: Array<[number, string]> = [
    [1 / 4, '0.25 (1/4)'],
    [1 / 3, '0.33 (1/3)'],
    [1 / 2, '0.5 (1/2)'],
    [2 / 3, '0.67 (2/3)'],
    [3 / 4, '0.75 (3/4)'],
    [4 / 3, '1.33 (4/3)'],
    [3 / 2, '1.5 (3/2)'],
    [5 / 2, '2.5 (5/2)'],
  ];
  for (const [val, label] of fracs) {
    if (Math.abs(k - val) < 0.03) return label;
  }
  if (Math.abs(k - Math.round(k)) < 0.03) {
    return String(Math.round(k));
  }
  return k.toFixed(2);
}

/**
 * Generates a Grade 7 candidate conveyor machine for the given wave & unit index.
 * Guarantees a balanced mix of proportional (~60%) and non-proportional (~40%) machines.
 */
export function generateMachineProblem(
  wave: number,
  unitIndex: number,
  serialCounter: number,
): MachineProblem {
  // Guarantee first machine of Wave 1 is a clean proportional machine so the player experiences firing the gold ray immediately
  const isProportional =
    wave === 1 && unitIndex === 0
      ? true
      : Math.random() < (wave === 1 ? 0.6 : 0.56);

  let representation: RepresentationType = 'table';
  if (wave === 1) {
    representation = 'table';
  } else if (wave === 2) {
    representation = 'equation';
  } else {
    const reps: RepresentationType[] = ['table', 'equation', 'mixed'];
    representation = reps[(unitIndex + wave) % reps.length];
  }

  const id = `BELT #${wave}${String(serialCounter).padStart(2, '0')}`;

  if (isProportional) {
    const pool = wave === 1 ? WAVE1_PROP : wave === 2 ? WAVE2_PROP : WAVE3_PROP;
    const spec = pick(pool, serialCounter);
    return {
      id,
      wave,
      representation,
      isProportional: true,
      k: spec.k,
      kLabel: spec.kLabel,
      equationText: representation === 'table' ? null : spec.eqLabel,
      points: spec.points.map((p) => ({ ...p })),
      faultReason: 'none',
      explanation: `Proportional! Constant k = y/x = ${spec.kLabel} through (0, 0).`,
    };
  }

  const faultPool = wave === 1 ? WAVE1_FAULT : wave === 2 ? WAVE2_FAULT : WAVE3_FAULT;
  const fSpec = pick(faultPool, serialCounter);
  // If Variable Gear is selected on equation-only mode, switch to table so the player can inspect the numbers
  const finalRep: RepresentationType =
    fSpec.reason === 'inconsistent_ratio' && representation === 'equation'
      ? 'table'
      : representation;

  return {
    id,
    wave,
    representation: finalRep,
    isProportional: false,
    k: null,
    kLabel: 'N/A',
    equationText: finalRep === 'table' ? null : fSpec.eqLabel,
    points: fSpec.points.map((p) => ({ ...p })),
    faultReason: fSpec.reason,
    explanation: fSpec.explanation,
  };
}

/**
 * Perpendicular distance from point (x, y) to the ray starting at (0, 0) at angle thetaRad.
 */
export function pointDistanceToOriginRay(pt: Point2D, thetaRad: number): number {
  const dx = Math.cos(thetaRad);
  const dy = Math.sin(thetaRad);
  const dot = pt.x * dx + pt.y * dy;
  if (dot < 0) return Math.hypot(pt.x, pt.y);
  // 2D cross product magnitude gives perpendicular distance to unit ray
  return Math.abs(pt.x * dy - pt.y * dx);
}

/**
 * Checks if a ray at thetaRad from (0, 0) passes cleanly through all points of a proportional machine.
 */
export function isRayAlignedWithProblem(problem: MachineProblem, thetaRad: number): boolean {
  if (!problem.isProportional || problem.k === null) return false;
  const trueAngle = Math.atan(problem.k);
  const angleDiffDeg = Math.abs((thetaRad - trueAngle) * (180 / Math.PI));
  if (angleDiffDeg <= 4.2) return true;
  // Also allow if every plotted point is within 0.52 grid units of the ray
  return problem.points.every((pt) => pointDistanceToOriginRay(pt, thetaRad) <= 0.52);
}
