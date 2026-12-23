import type {
  CompositeMetrics,
  ExhibitLevel,
  PillarSpec,
  PlacedPrism,
  PrismBreakdown,
  PrismKind,
  PrismModuleSpec,
  RotationDeg,
  Vec2,
  WeldedSeam,
} from '../types';

const EPS = 1e-4;

/**
 * Rotate a local point (lx, lz) around (0, 0) in 90-degree clockwise steps on the XZ grid,
 * then translate by (gx, gz).
 */
function transformPoint(lx: number, lz: number, gx: number, gz: number, rot: RotationDeg): Vec2 {
  switch (rot) {
    case 0:
      return { x: gx + lx, z: gz + lz };
    case 90:
      return { x: gx + lz, z: gz - lx };
    case 180:
      return { x: gx - lx, z: gz - lz };
    case 270:
      return { x: gx - lz, z: gz + lx };
  }
}

/**
 * Returns the 2D base polygon vertices in consistent counter-clockwise (CCW) order
 * in XZ plane (where +X is right, +Z is down/forward; signed area > 0 in standard (x, z)).
 */
export function getPrismPolygon(
  kind: PrismKind,
  width: number,
  depth: number,
  gx: number,
  gz: number,
  rot: RotationDeg,
): Vec2[] {
  const local: Vec2[] =
    kind === 'rect'
      ? [
          { x: 0, z: 0 },
          { x: width, z: 0 },
          { x: width, z: depth },
          { x: 0, z: depth },
        ]
      : [
          { x: 0, z: 0 },
          { x: width, z: 0 },
          { x: 0, z: depth },
        ];

  const world = local.map((p) => transformPoint(p.x, p.z, gx, gz, rot));
  // Ensure consistent winding (positive signed area in XZ)
  if (signedArea(world) < 0) {
    world.reverse();
  }
  return world;
}

export function getPillarPolygon(pillar: PillarSpec): Vec2[] {
  return [
    { x: pillar.gx, z: pillar.gz },
    { x: pillar.gx + pillar.width, z: pillar.gz },
    { x: pillar.gx + pillar.width, z: pillar.gz + pillar.depth },
    { x: pillar.gx, z: pillar.gz + pillar.depth },
  ];
}

export function signedArea(poly: Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return sum * 0.5;
}

export function getPolygonCentroid(poly: Vec2[]): Vec2 {
  let x = 0;
  let z = 0;
  for (const p of poly) {
    x += p.x;
    z += p.z;
  }
  return { x: x / poly.length, z: z / poly.length };
}

export function getPrismHypotenuse(spec: PrismModuleSpec): number {
  if (spec.kind === 'rect') return 0;
  return Math.hypot(spec.width, spec.depth);
}

export function getPrismBaseArea(spec: PrismModuleSpec): number {
  if (spec.kind === 'rect') {
    return spec.width * spec.depth;
  }
  return 0.5 * spec.width * spec.depth;
}

export function getPrismPerimeter(spec: PrismModuleSpec): number {
  if (spec.kind === 'rect') {
    return 2 * (spec.width + spec.depth);
  }
  return spec.width + spec.depth + Math.hypot(spec.width, spec.depth);
}

export function getPrismBreakdown(spec: PrismModuleSpec): PrismBreakdown {
  const baseArea = Math.round(getPrismBaseArea(spec) * 100) / 100;
  const perimeter = Math.round(getPrismPerimeter(spec) * 100) / 100;
  const hypotenuse = Math.round(getPrismHypotenuse(spec) * 100) / 100;
  const volume = Math.round(baseArea * spec.height * 100) / 100;
  const rawSurfaceArea = Math.round((2 * baseArea + perimeter * spec.height) * 100) / 100;
  return {
    id: spec.id,
    label: spec.label,
    kind: spec.kind,
    width: spec.width,
    depth: spec.depth,
    height: spec.height,
    hypotenuse,
    baseArea,
    perimeter,
    volume,
    rawSurfaceArea,
  };
}

/**
 * Exact 2D convex polygon interior overlap test via Separating Axis Theorem (SAT).
 * Returns true ONLY if interiors overlap strictly (> EPS), so flush touching edges return false.
 */
export function polygonsOverlap(a: Vec2[], b: Vec2[]): boolean {
  const polys = [a, b];
  for (let pIdx = 0; pIdx < 2; pIdx++) {
    const poly = polys[pIdx];
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const nx = -(p2.z - p1.z);
      const nz = p2.x - p1.x;
      const len = Math.hypot(nx, nz);
      if (len < EPS) continue;
      const ax = nx / len;
      const az = nz / len;

      let minA = Infinity;
      let maxA = -Infinity;
      for (const v of a) {
        const proj = v.x * ax + v.z * az;
        if (proj < minA) minA = proj;
        if (proj > maxA) maxA = proj;
      }

      let minB = Infinity;
      let maxB = -Infinity;
      for (const v of b) {
        const proj = v.x * ax + v.z * az;
        if (proj < minB) minB = proj;
        if (proj > maxB) maxB = proj;
      }

      // If separated or merely touching along an edge, no interior overlap
      if (maxA <= minB + EPS || maxB <= minA + EPS) {
        return false;
      }
    }
  }
  return true;
}

export function isPolygonInBounds(poly: Vec2[], gridWidth: number, gridDepth: number): boolean {
  for (const v of poly) {
    if (v.x < -EPS || v.x > gridWidth + EPS || v.z < -EPS || v.z > gridDepth + EPS) {
      return false;
    }
  }
  return true;
}

export function isPlacementValid(
  candidate: PlacedPrism,
  level: ExhibitLevel,
  existingPrisms: PlacedPrism[],
  ignoreModuleId?: string,
): { valid: boolean; reason: string } {
  const poly = getPrismPolygon(
    candidate.spec.kind,
    candidate.spec.width,
    candidate.spec.depth,
    candidate.gx,
    candidate.gz,
    candidate.rot,
  );

  if (!isPolygonInBounds(poly, level.gridWidth, level.gridDepth)) {
    return { valid: false, reason: 'Outside exhibit floor' };
  }

  for (const pillar of level.pillars) {
    const pillarPoly = getPillarPolygon(pillar);
    if (polygonsOverlap(poly, pillarPoly)) {
      return { valid: false, reason: 'Blocked by structural pillar' };
    }
  }

  for (const other of existingPrisms) {
    if (ignoreModuleId && other.spec.id === ignoreModuleId) continue;
    const otherPoly = getPrismPolygon(
      other.spec.kind,
      other.spec.width,
      other.spec.depth,
      other.gx,
      other.gz,
      other.rot,
    );
    if (polygonsOverlap(poly, otherPoly)) {
      return { valid: false, reason: 'Overlaps another tank section' };
    }
  }

  return { valid: true, reason: 'Ready to weld' };
}

/**
 * Checks if two 2D line segments (a0->a1) and (b0->b1) are collinear and overlap with length > EPS.
 * Returns the overlapping sub-segment [p0, p1] and its length, or null.
 */
function segmentOverlap(a0: Vec2, a1: Vec2, b0: Vec2, b1: Vec2): { p0: Vec2; p1: Vec2; length: number } | null {
  const dax = a1.x - a0.x;
  const daz = a1.z - a0.z;
  const lenA = Math.hypot(dax, daz);
  if (lenA < EPS) return null;

  const dbx = b1.x - b0.x;
  const dbz = b1.z - b0.z;
  const lenB = Math.hypot(dbx, dbz);
  if (lenB < EPS) return null;

  const ux = dax / lenA;
  const uz = daz / lenA;

  // Check parallel (cross product near 0)
  const crossDir = Math.abs(ux * (dbz / lenB) - uz * (dbx / lenB));
  if (crossDir > 1e-3) return null;

  // Check collinearity (distance from b0 to line through a0)
  const distB0 = Math.abs((b0.x - a0.x) * (-uz) + (b0.z - a0.z) * ux);
  if (distB0 > 1e-3) return null;

  // Project onto axis u from origin a0
  const tb0 = (b0.x - a0.x) * ux + (b0.z - a0.z) * uz;
  const tb1 = (b1.x - a0.x) * ux + (b1.z - a0.z) * uz;
  const bMin = Math.min(tb0, tb1);
  const bMax = Math.max(tb0, tb1);

  const overlapStart = Math.max(0, bMin);
  const overlapEnd = Math.min(lenA, bMax);
  const overlapLen = overlapEnd - overlapStart;

  if (overlapLen <= EPS) return null;

  return {
    p0: { x: a0.x + ux * overlapStart, z: a0.z + uz * overlapStart },
    p1: { x: a0.x + ux * overlapEnd, z: a0.z + uz * overlapEnd },
    length: Math.round(overlapLen * 1000) / 1000,
  };
}

/**
 * Computes exact composite volume, raw surface area, shared internal welded walls,
 * true exterior glass surface area, and connectedness across all placed prisms.
 */
export function computeCompositeMetrics(placedPrisms: PlacedPrism[]): CompositeMetrics {
  const breakdowns = placedPrisms.map((p) => getPrismBreakdown(p.spec));
  const polys = placedPrisms.map((p) =>
    getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot),
  );

  let totalVolume = 0;
  let rawSurfaceArea = 0;
  for (const b of breakdowns) {
    totalVolume += b.volume;
    rawSurfaceArea += b.rawSurfaceArea;
  }

  const seams: WeldedSeam[] = [];
  const adj = new Map<string, Set<string>>();
  for (const p of placedPrisms) {
    adj.set(p.spec.id, new Set());
  }

  for (let i = 0; i < placedPrisms.length; i++) {
    for (let j = i + 1; j < placedPrisms.length; j++) {
      const pA = placedPrisms[i];
      const pB = placedPrisms[j];
      const polyA = polys[i];
      const polyB = polys[j];

      for (let ea = 0; ea < polyA.length; ea++) {
        const a0 = polyA[ea];
        const a1 = polyA[(ea + 1) % polyA.length];
        for (let eb = 0; eb < polyB.length; eb++) {
          const b0 = polyB[eb];
          const b1 = polyB[(eb + 1) % polyB.length];
          const ov = segmentOverlap(a0, a1, b0, b1);
          if (ov) {
            const seamHeight = Math.min(pA.spec.height, pB.spec.height);
            const area = Math.round(ov.length * seamHeight * 100) / 100;
            if (area > EPS) {
              seams.push({
                id: `${pA.spec.id}__${pB.spec.id}__${seams.length}`,
                prismAId: pA.spec.id,
                prismBId: pB.spec.id,
                p0: ov.p0,
                p1: ov.p1,
                length: ov.length,
                height: seamHeight,
                area,
              });
              adj.get(pA.spec.id)?.add(pB.spec.id);
              adj.get(pB.spec.id)?.add(pA.spec.id);
            }
          }
        }
      }
    }
  }

  let totalSeamArea = 0;
  for (const s of seams) {
    totalSeamArea += s.area;
  }
  totalSeamArea = Math.round(totalSeamArea * 100) / 100;
  totalVolume = Math.round(totalVolume * 100) / 100;
  rawSurfaceArea = Math.round(rawSurfaceArea * 100) / 100;
  const exteriorSurfaceArea = Math.round((rawSurfaceArea - 2 * totalSeamArea) * 100) / 100;

  // Check connectivity via BFS
  let isConnected = placedPrisms.length > 0;
  if (placedPrisms.length > 1) {
    const visited = new Set<string>();
    const queue = [placedPrisms[0].spec.id];
    visited.add(placedPrisms[0].spec.id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const next of adj.get(curr) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    isConnected = visited.size === placedPrisms.length;
  }

  return {
    totalVolume,
    rawSurfaceArea,
    totalSeamArea,
    exteriorSurfaceArea,
    seams,
    isConnected,
    breakdowns,
  };
}

/**
 * Point-in-convex-polygon test (used to keep fish swimming safely inside placed tank volumes).
 */
export function pointInPolygon(x: number, z: number, poly: Vec2[], margin = 0.28): boolean {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const len = Math.hypot(ex, ez);
    if (len < EPS) continue;
    // Inward normal for positive-signed-area polygon
    const cross = ex * (z - a.z) - ez * (x - a.x);
    if (cross / len < margin) {
      return false;
    }
  }
  return true;
}
