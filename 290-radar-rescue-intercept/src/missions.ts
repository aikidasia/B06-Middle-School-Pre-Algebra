import { GridPoint, LinearEquation, MissionConfig } from './types';

export const GRID_MIN = -6;
export const GRID_MAX = 6;

/**
 * 10 progressive Grade 8 Math missions covering:
 * - Positive & negative integer slopes
 * - Negative coordinates & horizontal lines
 * - Parallel lines (No Solution)
 * - Fractional slopes (1/2, -2/3, 3/2)
 * - Coincident / overlapping lines (Infinitely Many)
 * - Standard form equations (Ax + By = C)
 */
export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    codename: 'HARBOR ENTRY',
    amber: {
      display: 'y = x + 1',
      a: -1, b: 1, c: 1,
      yIntercept: 1,
      slopeText: '1',
      samplePoint: { x: 2, y: 3 },
    },
    cyan: {
      display: 'y = -x + 5',
      a: 1, b: 1, c: 5,
      yIntercept: 5,
      slopeText: '-1',
      samplePoint: { x: 2, y: 3 },
    },
    solutionType: 'unique',
    intersection: { x: 2, y: 3 },
  },
  {
    id: 2,
    codename: 'CHANNEL CROSSING',
    amber: {
      display: 'y = 2x - 3',
      a: -2, b: 1, c: -3,
      yIntercept: -3,
      slopeText: '2',
      samplePoint: { x: 2, y: 1 },
    },
    cyan: {
      display: 'y = -x + 3',
      a: 1, b: 1, c: 3,
      yIntercept: 3,
      slopeText: '-1',
      samplePoint: { x: 2, y: 1 },
    },
    solutionType: 'unique',
    intersection: { x: 2, y: 1 },
  },
  {
    id: 3,
    codename: 'NORTHWEST SQUALL',
    amber: {
      display: 'y = x + 4',
      a: -1, b: 1, c: 4,
      yIntercept: 4,
      slopeText: '1',
      samplePoint: { x: -2, y: 2 },
    },
    cyan: {
      display: 'y = -2x - 2',
      a: 2, b: 1, c: -2,
      yIntercept: -2,
      slopeText: '-2',
      samplePoint: { x: -2, y: 2 },
    },
    solutionType: 'unique',
    intersection: { x: -2, y: 2 },
  },
  {
    id: 4,
    codename: 'SOUTHERN DRIFT',
    amber: {
      display: 'y = -2',
      a: 0, b: 1, c: -2,
      yIntercept: -2,
      slopeText: '0 (horizontal)',
      samplePoint: { x: -3, y: -2 },
    },
    cyan: {
      display: 'y = x + 1',
      a: -1, b: 1, c: 1,
      yIntercept: 1,
      slopeText: '1',
      samplePoint: { x: -3, y: -2 },
    },
    solutionType: 'unique',
    intersection: { x: -3, y: -2 },
  },
  {
    id: 5,
    codename: 'TWIN CONVOY',
    amber: {
      display: 'y = 2x + 1',
      a: -2, b: 1, c: 1,
      yIntercept: 1,
      slopeText: '2',
      samplePoint: { x: 1, y: 3 },
    },
    cyan: {
      display: 'y = 2x - 3',
      a: -2, b: 1, c: -3,
      yIntercept: -3,
      slopeText: '2',
      samplePoint: { x: 2, y: 1 },
    },
    solutionType: 'no_solution',
    intersection: null,
  },
  {
    id: 6,
    codename: 'SHOAL VECTOR',
    amber: {
      display: 'y = (1/2)x - 1',
      a: -1, b: 2, c: -2,
      yIntercept: -1,
      slopeText: '1/2',
      samplePoint: { x: 4, y: 1 },
    },
    cyan: {
      display: 'y = -x + 5',
      a: 1, b: 1, c: 5,
      yIntercept: 5,
      slopeText: '-1',
      samplePoint: { x: 4, y: 1 },
    },
    solutionType: 'unique',
    intersection: { x: 4, y: 1 },
  },
  {
    id: 7,
    codename: 'REEF APPROACH',
    amber: {
      display: 'y = (-2/3)x + 2',
      a: 2, b: 3, c: 6,
      yIntercept: 2,
      slopeText: '-2/3',
      samplePoint: { x: 3, y: 0 },
    },
    cyan: {
      display: 'y = x - 3',
      a: -1, b: 1, c: -3,
      yIntercept: -3,
      slopeText: '1',
      samplePoint: { x: 3, y: 0 },
    },
    solutionType: 'unique',
    intersection: { x: 3, y: 0 },
  },
  {
    id: 8,
    codename: 'SHARED CORRIDOR',
    amber: {
      display: 'y = -x + 2',
      a: 1, b: 1, c: 2,
      yIntercept: 2,
      slopeText: '-1',
      samplePoint: { x: 2, y: 0 },
    },
    cyan: {
      display: 'x + y = 2',
      a: 1, b: 1, c: 2,
      yIntercept: 2,
      slopeText: '-1',
      samplePoint: { x: -2, y: 4 },
    },
    solutionType: 'infinite',
    intersection: null,
  },
  {
    id: 9,
    codename: 'STORM FRONT',
    amber: {
      display: '2x + y = 4',
      a: 2, b: 1, c: 4,
      yIntercept: 4,
      slopeText: '-2',
      samplePoint: { x: 2, y: 0 },
    },
    cyan: {
      display: 'y = (1/2)x - 1',
      a: -1, b: 2, c: -2,
      yIntercept: -1,
      slopeText: '1/2',
      samplePoint: { x: 2, y: 0 },
    },
    solutionType: 'unique',
    intersection: { x: 2, y: 0 },
  },
  {
    id: 10,
    codename: 'DEEP SEA RENDEZVOUS',
    amber: {
      display: 'y = (3/2)x - 2',
      a: -3, b: 2, c: -4,
      yIntercept: -2,
      slopeText: '3/2',
      samplePoint: { x: 2, y: 1 },
    },
    cyan: {
      display: 'x + 2y = 4',
      a: 1, b: 2, c: 4,
      yIntercept: 2,
      slopeText: '-1/2',
      samplePoint: { x: 2, y: 1 },
    },
    solutionType: 'unique',
    intersection: { x: 2, y: 1 },
  },
];

export function pointsEqual(p1: GridPoint, p2: GridPoint): boolean {
  return p1.x === p2.x && p1.y === p2.y;
}

export function isPointOnEquation(pt: GridPoint, eq: LinearEquation): boolean {
  return Math.abs(eq.a * pt.x + eq.b * pt.y - eq.c) < 1e-6;
}

export function doesPlottedLineMatchEquation(
  pts: GridPoint[],
  eq: LinearEquation
): boolean {
  if (pts.length < 2) return false;
  if (pointsEqual(pts[0], pts[1])) return false;
  return isPointOnEquation(pts[0], eq) && isPointOnEquation(pts[1], eq);
}

/**
 * Clips the infinite line through p1 and p2 against the box [min, max] x [min, max].
 * Returns two endpoints on the box boundary, or null if p1 == p2 or no intersection.
 */
export function clipLineToGrid(
  p1: GridPoint,
  p2: GridPoint,
  minVal = GRID_MIN,
  maxVal = GRID_MAX
): [GridPoint, GridPoint] | null {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return null;

  const intersections: GridPoint[] = [];
  const pushUnique = (x: number, y: number) => {
    if (x < minVal - 1e-5 || x > maxVal + 1e-5 || y < minVal - 1e-5 || y > maxVal + 1e-5) {
      return;
    }
    const cx = Math.max(minVal, Math.min(maxVal, x));
    const cy = Math.max(minVal, Math.min(maxVal, y));
    for (const existing of intersections) {
      if (Math.hypot(existing.x - cx, existing.y - cy) < 1e-4) return;
    }
    intersections.push({ x: cx, y: cy });
  };

  if (Math.abs(dx) > 1e-9) {
    const tLeft = (minVal - p1.x) / dx;
    pushUnique(minVal, p1.y + tLeft * dy);
    const tRight = (maxVal - p1.x) / dx;
    pushUnique(maxVal, p1.y + tRight * dy);
  }
  if (Math.abs(dy) > 1e-9) {
    const tBottom = (minVal - p1.y) / dy;
    pushUnique(p1.x + tBottom * dx, minVal);
    const tTop = (maxVal - p1.y) / dy;
    pushUnique(p1.x + tTop * dx, maxVal);
  }

  if (intersections.length < 2) return null;
  // Sort deterministically by x then y so ship travel direction is consistent
  intersections.sort((a, b) => (Math.abs(a.x - b.x) > 1e-4 ? a.x - b.x : a.y - b.y));
  return [intersections[0], intersections[intersections.length - 1]];
}
