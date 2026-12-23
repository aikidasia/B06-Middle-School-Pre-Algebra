import type { CardinalDir, GridPoint, Mission, ReflectionAxis } from './types';

export const GRID_MIN = -8;
export const GRID_MAX = 8;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function fmtCoord(p: GridPoint): string {
  return `(${p.x}, ${p.y})`;
}

export function quadrantOf(p: GridPoint): string {
  if (p.x > 0 && p.y > 0) return 'Quadrant I (+, +)';
  if (p.x < 0 && p.y > 0) return 'Quadrant II (-, +)';
  if (p.x < 0 && p.y < 0) return 'Quadrant III (-, -)';
  if (p.x > 0 && p.y < 0) return 'Quadrant IV (+, -)';
  if (p.x === 0 && p.y === 0) return 'the Origin (0, 0)';
  return p.x === 0 ? 'the y-axis' : 'the x-axis';
}

function pointKey(p: GridPoint): string {
  return `${p.x},${p.y}`;
}

function pickQuadrantPoint(quadrant: 1 | 2 | 3 | 4, used: Set<string>, maxAbs = 7): GridPoint {
  for (let tries = 0; tries < 80; tries++) {
    const ax = randInt(2, maxAbs);
    const ay = randInt(2, maxAbs);
    let x = ax;
    let y = ay;
    if (quadrant === 2) x = -ax;
    if (quadrant === 3) { x = -ax; y = -ay; }
    if (quadrant === 4) y = -ay;
    if (ax === ay && tries < 40) continue; // Prefer non-diagonal points so x/y swaps are distinguishable
    const p = { x, y };
    if (!used.has(pointKey(p))) {
      used.add(pointKey(p));
      return p;
    }
  }
  const fallback: Record<1 | 2 | 3 | 4, GridPoint> = {
    1: { x: 4, y: 3 },
    2: { x: -5, y: 2 },
    3: { x: -3, y: -6 },
    4: { x: 6, y: -4 },
  };
  return fallback[quadrant];
}

/**
 * Builds a complete 12-mission Grade 6 survey campaign:
 * - Phase 1 (Missions 1-4): Plot signed ordered pairs across Quadrants I-IV
 * - Phase 2 (Missions 5-8): Reflect beacons across x-axis and y-axis
 * - Phase 3 (Missions 9-12): Plot at horizontal/vertical distance & Measure distance between aligned beacons
 */
export function buildCampaignMissions(): Mission[] {
  const missions: Mission[] = [];
  const used = new Set<string>();

  // === PHASE 1: Ordered Pairs across all 4 Quadrants ===
  const qOrder = shuffle<1 | 2 | 3 | 4>([1, 2, 3, 4]);
  qOrder.forEach((q, idx) => {
    const target = pickQuadrantPoint(q, used, 7);
    const coord = fmtCoord(target);
    missions.push({
      id: `p1_${idx + 1}`,
      phase: 1,
      kind: 'plot',
      target,
      tag: 'PLOT',
      promptText: `Plot star beacon at ${coord}`,
      promptHtml: `Plot star beacon at <span class="coord-hi">${coord}</span>`,
    });
  });

  // === PHASE 2: Axis Reflections (Mirror Defense Shields) ===
  const reflSpecs: Array<{ q: 1 | 2 | 3 | 4; axis: ReflectionAxis }> = shuffle([
    { q: 1 as const, axis: 'y' as const },
    { q: 2 as const, axis: 'x' as const },
    { q: 3 as const, axis: 'y' as const },
    { q: 4 as const, axis: 'x' as const },
  ]);
  const usedPhase2 = new Set<string>();
  reflSpecs.forEach((spec, idx) => {
    const anchor = pickQuadrantPoint(spec.q, usedPhase2, 7);
    const target: GridPoint =
      spec.axis === 'x'
        ? { x: anchor.x, y: -anchor.y }
        : { x: -anchor.x, y: anchor.y };
    usedPhase2.add(pointKey(target));
    const anchorStr = fmtCoord(anchor);
    const axisLabel = spec.axis === 'x' ? 'x-axis' : 'y-axis';
    missions.push({
      id: `p2_${idx + 1}`,
      phase: 2,
      kind: 'reflect',
      anchor,
      target,
      axis: spec.axis,
      tag: 'MIRROR',
      promptText: `Reflect ${anchorStr} across the ${axisLabel} to deploy Mirror Shield`,
      promptHtml: `Reflect <span class="coord-hi">${anchorStr}</span> across the <span class="axis-hi">${axisLabel}</span> to deploy Mirror Shield`,
    });
  });

  // === PHASE 3: Horizontal & Vertical Grid Distances ===
  // Mission 9: distance_plot (horizontal crossing y-axis)
  missions.push(buildDistancePlotMission('p3_1', true));
  // Mission 10: distance_measure (horizontal across y-axis)
  missions.push(buildDistanceMeasureMission('p3_2', true));
  // Mission 11: distance_plot (vertical crossing x-axis)
  missions.push(buildDistancePlotMission('p3_3', false));
  // Mission 12: distance_measure (vertical across x-axis)
  missions.push(buildDistanceMeasureMission('p3_4', false));

  return missions;
}

function buildDistancePlotMission(id: string, horizontal: boolean): Mission {
  const dir: CardinalDir = horizontal
    ? Math.random() < 0.5 ? 'left' : 'right'
    : Math.random() < 0.5 ? 'up' : 'down';

  let anchor: GridPoint;
  let dist: number;
  let target: GridPoint;

  if (dir === 'left') {
    const ax = randInt(1, 5);
    const ay = randInt(-6, 6) || 3;
    dist = randInt(ax + 2, Math.min(ax + 6, 10));
    anchor = { x: ax, y: ay };
    target = { x: ax - dist, y: ay };
  } else if (dir === 'right') {
    const ax = randInt(-5, -1);
    const ay = randInt(-6, 6) || -3;
    dist = randInt(-ax + 2, Math.min(-ax + 6, 10));
    anchor = { x: ax, y: ay };
    target = { x: ax + dist, y: ay };
  } else if (dir === 'up') {
    const ax = randInt(-6, 6) || -4;
    const ay = randInt(-5, -1);
    dist = randInt(-ay + 2, Math.min(-ay + 6, 10));
    anchor = { x: ax, y: ay };
    target = { x: ax, y: ay + dist };
  } else {
    const ax = randInt(-6, 6) || 4;
    const ay = randInt(1, 5);
    dist = randInt(ay + 2, Math.min(ay + 6, 10));
    anchor = { x: ax, y: ay };
    target = { x: ax, y: ay - dist };
  }

  // Clamp safeguard
  target.x = Math.max(GRID_MIN + 1, Math.min(GRID_MAX - 1, target.x));
  target.y = Math.max(GRID_MIN + 1, Math.min(GRID_MAX - 1, target.y));
  dist = Math.abs(target.x - anchor.x) + Math.abs(target.y - anchor.y);

  const dirUpper = dir.toUpperCase();
  const anchorStr = fmtCoord(anchor);
  return {
    id,
    phase: 3,
    kind: 'distance_plot',
    anchor,
    target,
    direction: dir,
    distance: dist,
    tag: 'RANGE',
    promptText: `Plot a beacon ${dist} units ${dirUpper} of ${anchorStr}`,
    promptHtml: `Plot a beacon <span class="coord-hi">${dist} units ${dirUpper}</span> of <span class="coord-hi">${anchorStr}</span>`,
  };
}

function buildDistanceMeasureMission(id: string, horizontal: boolean): Mission {
  let a: GridPoint;
  let b: GridPoint;
  let dist: number;
  let commonDistractor: number;

  if (horizontal) {
    const y = randInt(-6, 6) || 4;
    const x1 = -randInt(2, 6);
    const x2 = randInt(2, 6);
    a = { x: x1, y };
    b = { x: x2, y };
    dist = Math.abs(x2 - x1);
    commonDistractor = Math.max(1, Math.abs(Math.abs(x2) - Math.abs(x1)));
  } else {
    const x = randInt(-6, 6) || -3;
    const y1 = -randInt(2, 6);
    const y2 = randInt(2, 6);
    a = { x, y: y1 };
    b = { x, y: y2 };
    dist = Math.abs(y2 - y1);
    commonDistractor = Math.max(1, Math.abs(Math.abs(y2) - Math.abs(y1)));
  }

  const choiceSet = new Set<number>([dist]);
  if (commonDistractor !== dist && commonDistractor > 0) {
    choiceSet.add(commonDistractor);
  }
  const offsets = shuffle([-2, -1, 1, 2, 3, -3]);
  for (const off of offsets) {
    if (choiceSet.size >= 4) break;
    const cand = dist + off;
    if (cand >= 1 && cand <= 16) {
      choiceSet.add(cand);
    }
  }
  const choices = Array.from(choiceSet).sort((u, v) => u - v);

  return {
    id,
    phase: 3,
    kind: 'distance_measure',
    anchor: a,
    secondBeacon: b,
    distance: dist,
    choices,
    tag: 'MEASURE',
    promptText: `What is the distance between ${fmtCoord(a)} and ${fmtCoord(b)}?`,
    promptHtml: `Distance between <span class="coord-hi">${fmtCoord(a)}</span> and <span class="coord-hi">${fmtCoord(b)}</span>?`,
  };
}

export function buildCometMission(cometIndex: number, avoid: GridPoint[]): Mission {
  const used = new Set(avoid.map(pointKey));
  const q = ((cometIndex % 4) + 1) as 1 | 2 | 3 | 4;
  const target = pickQuadrantPoint(q, used, 7);
  const coord = fmtCoord(target);
  return {
    id: `comet_${cometIndex + 1}`,
    phase: 1,
    kind: 'comet',
    target,
    timeLimit: 12,
    tag: 'COMET FLYBY',
    promptText: `COMET FLYBY! Plot ${coord} before it vanishes!`,
    promptHtml: `COMET FLYBY! Intercept at <span class="coord-hi">${coord}</span> before it vanishes!`,
  };
}

/**
 * Generates friendly, mathematically accurate Grade 6 feedback when a player plots an incorrect point.
 */
export function analyzePlotMistake(mission: Mission, clicked: GridPoint): string {
  const target = mission.target;
  if (!target) return 'Check your coordinates and try again!';

  // 1. Reflection-specific sign-flip diagnostics
  if (mission.kind === 'reflect' && mission.anchor && mission.axis) {
    const a = mission.anchor;
    if (mission.axis === 'y') {
      if (clicked.x === a.x && clicked.y === -a.y) {
        return 'Check your sign! Reflecting across the y-axis flips x -> (-x, y), not y.';
      }
      if (clicked.x === -a.x && clicked.y === -a.y) {
        return 'Careful! Reflecting across the y-axis flips only x — keep y the same.';
      }
      if (clicked.x === a.x && clicked.y === a.y) {
        return `That's the original beacon! Mirror it to the opposite side of the y-axis.`;
      }
    } else {
      if (clicked.x === -a.x && clicked.y === a.y) {
        return 'Check your sign! Reflecting across the x-axis flips y -> (x, -y), not x.';
      }
      if (clicked.x === -a.x && clicked.y === -a.y) {
        return 'Careful! Reflecting across the x-axis flips only y — keep x the same.';
      }
      if (clicked.x === a.x && clicked.y === a.y) {
        return `That's the original beacon! Mirror it to the opposite side of the x-axis.`;
      }
    }
  }

  // 2. Swapped x and y coordinates
  if (clicked.x === target.y && clicked.y === target.x && target.x !== target.y) {
    return `Watch the order! (x, y) means horizontal x = ${target.x} first, then vertical y = ${target.y}.`;
  }

  // 3. Distance-plot direction mistake
  if (mission.kind === 'distance_plot' && mission.anchor && mission.direction && mission.distance) {
    const a = mission.anchor;
    if (mission.direction === 'left' || mission.direction === 'right') {
      if (clicked.y !== a.y) {
        return `Stay aligned horizontally on y = ${a.y}, then move ${mission.distance} units ${mission.direction}.`;
      }
      return `Count ${mission.distance} grid steps ${mission.direction} from x = ${a.x} (remember to count across 0!).`;
    } else {
      if (clicked.x !== a.x) {
        return `Stay aligned vertically on x = ${a.x}, then move ${mission.distance} units ${mission.direction}.`;
      }
      return `Count ${mission.distance} grid steps ${mission.direction} from y = ${a.y} (remember to count across 0!).`;
    }
  }

  // 4. Right magnitude, wrong sign
  if (Math.abs(clicked.x) === Math.abs(target.x) && Math.abs(clicked.y) === Math.abs(target.y)) {
    if (clicked.x !== target.x && clicked.y === target.y) {
      return `Close! Your y-value is right, but check the sign of x (${target.x < 0 ? 'negative is left' : 'positive is right'}).`;
    }
    if (clicked.y !== target.y && clicked.x === target.x) {
      return `Close! Your x-value is right, but check the sign of y (${target.y < 0 ? 'negative is down' : 'positive is up'}).`;
    }
    return `Check both signs! Target ${fmtCoord(target)} lies in ${quadrantOf(target)}.`;
  }

  // 5. General quadrant guidance
  if (mission.kind === 'reflect' && mission.axis) {
    const rule = mission.axis === 'y' ? 'flip x, keep y' : 'keep x, flip y';
    return `Shield node misplaced at ${fmtCoord(clicked)}! For the ${mission.axis}-axis, ${rule}.`;
  }

  return `Node missed at ${fmtCoord(clicked)} — aim for ${quadrantOf(target)}.`;
}
