import type { DiverterGateState, TrackId } from './types';

export interface Point {
  x: number;
  y: number;
}

export interface TrackSegment {
  id: TrackId;
  points: Point[];
  lengths: number[];
  totalLength: number;
  /** Gate at the end of this segment, if any */
  endGateId?: string;
  /** Next track if no gate or gate disabled */
  nextTrack: TrackId;
}

export const VIRTUAL_W = 1280;
export const VIRTUAL_H = 720;

/** Magnetic Compactor Fusion Zone bounds (virtual coordinates) */
export const COMPACTOR_ZONE = {
  x: 792,
  y: 382,
  w: 288,
  h: 118,
};

function buildSegment(
  id: TrackId,
  points: Point[],
  nextTrack: TrackId,
  endGateId?: string
): TrackSegment {
  const lengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    total += Math.hypot(dx, dy);
    lengths.push(total);
  }
  return { id, points, lengths, totalLength: total, endGateId, nextTrack };
}

/**
 * Closed-loop multi-track conveyor layout inside 1280x720 virtual stage.
 * Top HUD sits in y: 0..108; Bottom legend bar sits in y: 646..720.
 * Conveyor tracks cleanly occupy x: 112..1148, y: 176..586.
 */
export const TRACKS: Record<TrackId, TrackSegment> = {
  intake: buildSegment(
    'intake',
    [
      { x: 112, y: 382 },
      { x: 332, y: 382 },
    ],
    'upper',
    'gate1'
  ),
  upper: buildSegment(
    'upper',
    [
      { x: 332, y: 382 },
      { x: 404, y: 238 },
      { x: 564, y: 238 },
    ],
    'returnUpper',
    'gate2'
  ),
  lower: buildSegment(
    'lower',
    [
      { x: 332, y: 382 },
      { x: 404, y: 526 },
      { x: 564, y: 526 },
    ],
    'returnLower',
    'gate3'
  ),
  centerFromUpper: buildSegment(
    'centerFromUpper',
    [
      { x: 564, y: 238 },
      { x: 634, y: 382 },
    ],
    'center'
  ),
  centerFromLower: buildSegment(
    'centerFromLower',
    [
      { x: 564, y: 526 },
      { x: 634, y: 382 },
    ],
    'center'
  ),
  center: buildSegment(
    'center',
    [
      { x: 634, y: 382 },
      { x: 964, y: 382 },
      { x: 1148, y: 382 },
      { x: 1148, y: 238 },
      { x: 1148, y: 176 },
      { x: 112, y: 176 },
      { x: 112, y: 382 },
    ],
    'intake'
  ),
  returnUpper: buildSegment(
    'returnUpper',
    [
      { x: 564, y: 238 },
      { x: 1148, y: 238 },
      { x: 1148, y: 176 },
      { x: 112, y: 176 },
      { x: 112, y: 382 },
    ],
    'intake'
  ),
  returnLower: buildSegment(
    'returnLower',
    [
      { x: 564, y: 526 },
      { x: 1148, y: 526 },
      { x: 1148, y: 586 },
      { x: 112, y: 586 },
      { x: 112, y: 382 },
    ],
    'intake'
  ),
};

export function createInitialGates(activeCount: number): DiverterGateState[] {
  return [
    {
      id: 'gate1',
      label: 'G1',
      x: 332,
      y: 382,
      enabled: activeCount >= 1,
      flipped: false,
      defaultTarget: 'upper',
      altTarget: 'lower',
    },
    {
      id: 'gate2',
      label: 'G2',
      x: 564,
      y: 238,
      enabled: activeCount >= 2,
      flipped: false,
      defaultTarget: 'returnUpper',
      altTarget: 'centerFromUpper',
    },
    {
      id: 'gate3',
      label: 'G3',
      x: 564,
      y: 526,
      enabled: activeCount >= 3,
      flipped: false,
      defaultTarget: 'returnLower',
      altTarget: 'centerFromLower',
    },
  ];
}

export function sampleTrack(trackId: TrackId, dist: number): { x: number; y: number; angle: number } {
  const seg = TRACKS[trackId];
  const clamped = Math.max(0, Math.min(dist, seg.totalLength));
  for (let i = 1; i < seg.points.length; i++) {
    if (clamped <= seg.lengths[i] || i === seg.points.length - 1) {
      const prevLen = seg.lengths[i - 1];
      const segLen = Math.max(0.001, seg.lengths[i] - prevLen);
      const t = (clamped - prevLen) / segLen;
      const p0 = seg.points[i - 1];
      const p1 = seg.points[i];
      return {
        x: p0.x + (p1.x - p0.x) * t,
        y: p0.y + (p1.y - p0.y) * t,
        angle: Math.atan2(p1.y - p0.y, p1.x - p0.x),
      };
    }
  }
  const last = seg.points[seg.points.length - 1];
  return { x: last.x, y: last.y, angle: 0 };
}

/** Find the closest point on any conveyor track so dropped tiles snap smoothly back onto a belt */
export function findNearestTrackPoint(x: number, y: number): { track: TrackId; dist: number; distanceSq: number } {
  let bestTrack: TrackId = 'center';
  let bestDist = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;

  const trackIds: TrackId[] = ['intake', 'upper', 'lower', 'center', 'returnUpper', 'returnLower'];
  for (const tid of trackIds) {
    const seg = TRACKS[tid];
    // Only snap to the main forward parts of return tracks or active lanes
    const maxSegIdx = tid === 'returnUpper' || tid === 'returnLower' ? 2 : tid === 'center' ? 3 : seg.points.length;
    for (let i = 1; i < maxSegIdx; i++) {
      const a = seg.points[i - 1];
      const b = seg.points[i];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const abLenSq = abx * abx + aby * aby;
      if (abLenSq < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / abLenSq));
      const px = a.x + abx * t;
      const py = a.y + aby * t;
      const dSq = (x - px) * (x - px) + (y - py) * (y - py);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestTrack = tid;
        bestDist = seg.lengths[i - 1] + Math.sqrt(abLenSq) * t;
      }
    }
  }
  return { track: bestTrack, dist: bestDist, distanceSq: bestDistSq };
}

export function isInCompactorZone(x: number, y: number): boolean {
  return (
    x >= COMPACTOR_ZONE.x - COMPACTOR_ZONE.w * 0.5 &&
    x <= COMPACTOR_ZONE.x + COMPACTOR_ZONE.w * 0.5 &&
    y >= COMPACTOR_ZONE.y - COMPACTOR_ZONE.h * 0.5 &&
    y <= COMPACTOR_ZONE.y + COMPACTOR_ZONE.h * 0.5
  );
}
