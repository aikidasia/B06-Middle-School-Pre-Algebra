import { Vec2 } from './types';

/**
 * Computes the angle (in degrees, 0..90) between a drag segment and the horizontal base.
 * A perfectly vertical perpendicular altitude cut returns 90.0°.
 */
export function computeAngleToBaseDeg(p0: Vec2, p1: Vec2): number {
  const dx = Math.abs(p1.x - p0.x);
  const dy = Math.abs(p1.y - p0.y);
  if (dx < 0.001 && dy < 0.001) return 0;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * Returns how far off from a true 90° perpendicular cut the segment is (0° = perfect).
 */
export function perpendicularErrorDeg(p0: Vec2, p1: Vec2): number {
  return Math.abs(90 - computeAngleToBaseDeg(p0, p1));
}

/**
 * Converts a perpendicular error in degrees into a 0..100 accuracy percentage.
 */
export function accuracyFromErrorDeg(errDeg: number): number {
  if (errDeg <= 1.5) return 100;
  if (errDeg <= 12) {
    // Smooth 100 -> 82 across valid perpendicular zone
    return Math.round(100 - ((errDeg - 1.5) / 10.5) * 18);
  }
  return Math.max(0, Math.round(75 - (errDeg - 12) * 1.8));
}

/**
 * Computes the slant side length of a right triangle with horizontal shear s and height h.
 */
export function slantLength(shear: number, height: number): number {
  return Math.round(Math.hypot(shear, height) * 10) / 10;
}

/**
 * Returns the X coordinate where segment (p0->p1) crosses horizontal line y = yTarget.
 */
export function segmentIntersectHorizontal(p0: Vec2, p1: Vec2, yTarget: number): number | null {
  const dy = p1.y - p0.y;
  if (Math.abs(dy) < 0.001) return null;
  const t = (yTarget - p0.y) / dy;
  if (t < -0.25 || t > 1.25) return null;
  return p0.x + t * (p1.x - p0.x);
}

/**
 * Checks whether a drag segment spans enough vertical height across [topY, bottomY] to count as a slice.
 */
export function segmentCrossesBand(p0: Vec2, p1: Vec2, topY: number, bottomY: number): boolean {
  const minY = Math.min(p0.y, p1.y);
  const maxY = Math.max(p0.y, p1.y);
  const bandH = bottomY - topY;
  const overlap = Math.min(maxY, bottomY) - Math.max(minY, topY);
  return overlap >= bandH * 0.55;
}

/**
 * Computes the bounding box of a polygon.
 */
export function polygonBounds(pts: Vec2[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
