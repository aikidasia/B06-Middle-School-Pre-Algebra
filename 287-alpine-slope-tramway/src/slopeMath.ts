import type {
  BeamSegment,
  DetectedSpan,
  DetectedTriangle,
  EvaluationResult,
  GridPoint,
  LevelConfig,
} from './types';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function simplifyRatio(rise: number, run: number): { rise: number; run: number } {
  if (run === 0) return { rise: rise >= 0 ? 1 : -1, run: 0 };
  if (rise === 0) return { rise: 0, run: 1 };
  const g = gcd(rise, run);
  const sign = run < 0 ? -1 : 1;
  return {
    rise: (rise / g) * sign,
    run: (run / g) * sign,
  };
}

export function formatRatio(rise: number, run: number): string {
  if (run === 0) return 'undefined';
  if (rise === 0) return '0';
  if (run === 1) return `${rise}`;
  return `${rise}/${run}`;
}

export function isPointOnCableSegment(p: GridPoint, level: LevelConfig): boolean {
  const { stationA: a, stationB: b } = level;
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) return false;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return (p.x - a.x) * dy === (p.y - a.y) * dx;
}

export function projectParamT(p: GridPoint, level: LevelConfig): number {
  const { stationA: a, stationB: b } = level;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return 0;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  return Math.max(0.05, Math.min(0.95, t));
}

function edgeKeyH(x: number, y: number): string {
  return `h:${x},${y}`;
}

function edgeKeyV(x: number, y: number): string {
  return `v:${x},${y}`;
}

function decomposeEdges(beams: BeamSegment[]): { hEdges: Set<string>; vEdges: Set<string> } {
  const hEdges = new Set<string>();
  const vEdges = new Set<string>();
  for (const b of beams) {
    if (b.kind === 'run') {
      const y = b.y1;
      const xStart = Math.min(b.x1, b.x2);
      const xEnd = Math.max(b.x1, b.x2);
      for (let x = xStart; x < xEnd; x++) {
        hEdges.add(edgeKeyH(x, y));
      }
    } else {
      const x = b.x1;
      const yStart = Math.min(b.y1, b.y2);
      const yEnd = Math.max(b.y1, b.y2);
      for (let y = yStart; y < yEnd; y++) {
        vEdges.add(edgeKeyV(x, y));
      }
    }
  }
  return { hEdges, vEdges };
}

export function evaluateStructure(beams: BeamSegment[], level: LevelConfig): EvaluationResult {
  const { hEdges, vEdges } = decomposeEdges(beams);

  // Special Case 1: Zero Slope (horizontal cable)
  if (level.slopeCategory === 'zero') {
    return evaluateZeroSlope(hEdges, vEdges, level);
  }

  // Special Case 2: Undefined Slope (vertical cliff lift)
  if (level.slopeCategory === 'undefined') {
    return evaluateUndefinedSlope(hEdges, vEdges, level);
  }

  // General Case: Positive or Negative Sloped Cable
  const triangles: DetectedTriangle[] = [];
  const faults: EvaluationResult['faults'] = [];

  // Collect all candidate nodes
  const nodes = new Map<string, GridPoint>();
  const addNode = (x: number, y: number) => {
    nodes.set(`${x},${y}`, { x, y });
  };
  for (const key of hEdges) {
    const [x, y] = key.slice(2).split(',').map(Number);
    addNode(x, y);
    addNode(x + 1, y);
  }
  for (const key of vEdges) {
    const [x, y] = key.slice(2).split(',').map(Number);
    addNode(x, y);
    addNode(x, y + 1);
  }

  const seenTriKeys = new Set<string>();

  for (const node of nodes.values()) {
    // A right-angle corner of a slope triangle cannot lie directly on an angled cable
    if (isPointOnCableSegment(node, level)) continue;

    const hasLeft = hEdges.has(edgeKeyH(node.x - 1, node.y));
    const hasRight = hEdges.has(edgeKeyH(node.x, node.y));
    const hasDown = vEdges.has(edgeKeyV(node.x, node.y - 1));
    const hasUp = vEdges.has(edgeKeyV(node.x, node.y));

    if (!((hasLeft || hasRight) && (hasDown || hasUp))) continue;

    const horizDirs: number[] = [];
    if (hasLeft) horizDirs.push(-1);
    if (hasRight) horizDirs.push(1);

    const vertDirs: number[] = [];
    if (hasDown) vertDirs.push(-1);
    if (hasUp) vertDirs.push(1);

    for (const hd of horizDirs) {
      let hx = node.x;
      while (hEdges.has(edgeKeyH(hd > 0 ? hx : hx - 1, node.y))) {
        hx += hd;
      }
      const horizEnd: GridPoint = { x: hx, y: node.y };

      for (const vd of vertDirs) {
        let vy = node.y;
        while (vEdges.has(edgeKeyV(node.x, vd > 0 ? vy : vy - 1))) {
          vy += vd;
        }
        const vertEnd: GridPoint = { x: node.x, y: vy };

        const triKey = `${node.x},${node.y}|${horizEnd.x},${horizEnd.y}|${vertEnd.x},${vertEnd.y}`;
        if (seenTriKeys.has(triKey)) continue;
        seenTriKeys.add(triKey);

        // Compute left-to-right rise and run
        const leftVertex = horizEnd.x < vertEnd.x ? horizEnd : vertEnd;
        const rightVertex = horizEnd.x < vertEnd.x ? vertEnd : horizEnd;
        const run = rightVertex.x - leftVertex.x;
        const rise = rightVertex.y - leftVertex.y;
        const simp = simplifyRatio(rise, run);

        const bothOnCable =
          isPointOnCableSegment(horizEnd, level) && isPointOnCableSegment(vertEnd, level);
        const slopeMatches = rise * level.targetRun === level.targetRise * run;
        const isValid = bothOnCable && slopeMatches;

        let reason = '';
        if (!slopeMatches) {
          reason = `Tower ratio ${rise}/${run} (${formatRatio(simp.rise, simp.run)}) ≠ Cable slope ${formatRatio(level.targetRise, level.targetRun)}`;
        } else if (!bothOnCable) {
          reason = `Slope ${formatRatio(simp.rise, simp.run)} matches, but triangle must anchor directly to the cable!`;
        } else {
          reason = `Matched! ${rise}/${run} = ${formatRatio(simp.rise, simp.run)}`;
        }

        const mid: GridPoint = {
          x: (leftVertex.x + rightVertex.x) / 2,
          y: (leftVertex.y + rightVertex.y) / 2,
        };
        const cableT = projectParamT(mid, level);

        triangles.push({
          id: triKey,
          corner: node,
          horizEnd,
          vertEnd,
          leftVertex,
          rightVertex,
          rise,
          run,
          simplifiedRise: simp.rise,
          simplifiedRun: simp.run,
          bothOnCable,
          slopeMatches,
          isValid,
          reason,
          cableT,
        });

        if (!isValid) {
          faults.push({
            x: mid.x,
            y: mid.y,
            cableT,
            message: reason,
          });
        }
      }
    }
  }

  triangles.sort((a, b) => a.cableT - b.cableT);
  const validTris = triangles.filter((t) => t.isValid);

  // Deduplicate distinct sizes by (|rise|, run)
  const distinctSizes = new Set(validTris.map((t) => `${Math.abs(t.rise)}x${t.run}`));

  // Check if there are stray beams that didn't form any triangle
  if (beams.length > 0 && triangles.length === 0) {
    faults.push({
      x: (level.stationA.x + level.stationB.x) / 2,
      y: (level.stationA.y + level.stationB.y) / 2,
      cableT: 0.45,
      message: 'Connect a horizontal run beam and vertical rise pillar at a 90° corner to form a right triangle!',
    });
  }

  let passed = false;
  let summaryReason = '';

  if (faults.length > 0) {
    faults.sort((a, b) => a.cableT - b.cableT);
    summaryReason = faults[0].message;
  } else if (validTris.length < level.requiredTriangles) {
    const needed = level.requiredTriangles;
    summaryReason = `Need ${needed} valid right slope triangle${needed > 1 ? 's' : ''} (built ${validTris.length}/${needed}).`;
    faults.push({
      x: (level.stationA.x + level.stationB.x) / 2,
      y: (level.stationA.y + level.stationB.y) / 2,
      cableT: 0.55,
      message: summaryReason,
    });
  } else if (level.requireDistinctSizes && distinctSizes.size < 2) {
    summaryReason = 'Build 2 DIFFERENT-SIZED similar right triangles (for example, one small and one larger) with the same slope!';
    faults.push({
      x: (level.stationA.x + level.stationB.x) / 2,
      y: (level.stationA.y + level.stationB.y) / 2,
      cableT: 0.65,
      message: summaryReason,
    });
  } else {
    passed = true;
    const ratioList = validTris.map((t) => `${t.rise}/${t.run}`).join(' = ');
    summaryReason = `Constant Slope Verified: ${ratioList} = ${formatRatio(level.targetRise, level.targetRun)}`;
  }

  return {
    triangles,
    spans: [],
    validCount: validTris.length,
    distinctSizeCount: distinctSizes.size,
    faults,
    passed,
    summaryReason,
  };
}

function evaluateZeroSlope(
  hEdges: Set<string>,
  vEdges: Set<string>,
  level: LevelConfig
): EvaluationResult {
  const spans: DetectedSpan[] = [];
  const faults: EvaluationResult['faults'] = [];
  const cableY = level.stationA.y;
  const minX = Math.min(level.stationA.x, level.stationB.x);
  const maxX = Math.max(level.stationA.x, level.stationB.x);

  // Any vertical edge is a fault on a zero-slope cable
  if (vEdges.size > 0) {
    const first = Array.from(vEdges)[0].slice(2).split(',').map(Number);
    faults.push({
      x: first[0],
      y: first[1] + 0.5,
      cableT: projectParamT({ x: first[0], y: cableY }, level),
      message: 'Zero slope (m = 0) has NO vertical rise! Remove vertical pillars.',
    });
  }

  // Group horizontal edges by row y
  const rows = new Map<number, number[]>();
  for (const key of hEdges) {
    const [x, y] = key.slice(2).split(',').map(Number);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y)!.push(x);
  }

  let totalValidLen = 0;
  for (const [y, xs] of rows.entries()) {
    xs.sort((a, b) => a - b);
    let runStart = xs[0];
    let prev = xs[0];
    const flush = (s: number, e: number) => {
      const len = e - s + 1;
      const onCable = y === cableY && s >= minX && e + 1 <= maxX;
      const midX = (s + e + 1) / 2;
      const cableT = projectParamT({ x: midX, y }, level);
      const isValid = onCable && vEdges.size === 0;
      const reason = onCable
        ? `rise = 0, run = ${len} → m = 0/${len} = 0`
        : 'Horizontal beam must sit directly along the flat cable!';
      spans.push({
        id: `hspan:${s},${y}-${e + 1},${y}`,
        start: { x: s, y },
        end: { x: e + 1, y },
        kind: 'run',
        length: len,
        onCable,
        isValid,
        reason,
        cableT,
      });
      if (onCable) {
        totalValidLen += len;
      } else {
        faults.push({ x: midX, y, cableT, message: reason });
      }
    };
    for (let i = 1; i < xs.length; i++) {
      if (xs[i] !== prev + 1) {
        flush(runStart, prev);
        runStart = xs[i];
      }
      prev = xs[i];
    }
    flush(runStart, prev);
  }

  const reqLen = level.minSpanLength ?? 4;
  let passed = false;
  let summaryReason = '';

  if (faults.length > 0) {
    faults.sort((a, b) => a.cableT - b.cableT);
    summaryReason = faults[0].message;
  } else if (totalValidLen < reqLen) {
    summaryReason = `Place at least ${reqLen} units of horizontal run beam along the flat cable (built ${totalValidLen}/${reqLen}).`;
    faults.push({
      x: (minX + maxX) / 2,
      y: cableY,
      cableT: 0.5,
      message: summaryReason,
    });
  } else {
    passed = true;
    summaryReason = `Zero Slope Verified: rise = 0, run = ${totalValidLen} → m = 0/${totalValidLen} = 0`;
  }

  return {
    triangles: [],
    spans,
    validCount: totalValidLen >= reqLen && faults.length === 0 ? 1 : 0,
    distinctSizeCount: 0,
    faults,
    passed,
    summaryReason,
  };
}

function evaluateUndefinedSlope(
  hEdges: Set<string>,
  vEdges: Set<string>,
  level: LevelConfig
): EvaluationResult {
  const spans: DetectedSpan[] = [];
  const faults: EvaluationResult['faults'] = [];
  const cableX = level.stationA.x;
  const minY = Math.min(level.stationA.y, level.stationB.y);
  const maxY = Math.max(level.stationA.y, level.stationB.y);

  // Any horizontal edge is a fault on an undefined-slope vertical lift
  if (hEdges.size > 0) {
    const first = Array.from(hEdges)[0].slice(2).split(',').map(Number);
    faults.push({
      x: first[0] + 0.5,
      y: first[1],
      cableT: projectParamT({ x: cableX, y: first[1] }, level),
      message: 'Undefined vertical slope has NO horizontal run (run = 0)! Remove horizontal beams.',
    });
  }

  const cols = new Map<number, number[]>();
  for (const key of vEdges) {
    const [x, y] = key.slice(2).split(',').map(Number);
    if (!cols.has(x)) cols.set(x, []);
    cols.get(x)!.push(y);
  }

  let totalValidLen = 0;
  for (const [x, ys] of cols.entries()) {
    ys.sort((a, b) => a - b);
    let riseStart = ys[0];
    let prev = ys[0];
    const flush = (s: number, e: number) => {
      const len = e - s + 1;
      const onCable = x === cableX && s >= minY && e + 1 <= maxY;
      const midY = (s + e + 1) / 2;
      const cableT = projectParamT({ x, y: midY }, level);
      const isValid = onCable && hEdges.size === 0;
      const reason = onCable
        ? `rise = ${len}, run = 0 → m = ${len}/0 = undefined`
        : 'Vertical pillar must align with the cliff lift shaft!';
      spans.push({
        id: `vspan:${x},${s}-${x},${e + 1}`,
        start: { x, y: s },
        end: { x, y: e + 1 },
        kind: 'rise',
        length: len,
        onCable,
        isValid,
        reason,
        cableT,
      });
      if (onCable) {
        totalValidLen += len;
      } else {
        faults.push({ x, y: midY, cableT, message: reason });
      }
    };
    for (let i = 1; i < ys.length; i++) {
      if (ys[i] !== prev + 1) {
        flush(riseStart, prev);
        riseStart = ys[i];
      }
      prev = ys[i];
    }
    flush(riseStart, prev);
  }

  const reqLen = level.minSpanLength ?? 4;
  let passed = false;
  let summaryReason = '';

  if (faults.length > 0) {
    faults.sort((a, b) => a.cableT - b.cableT);
    summaryReason = faults[0].message;
  } else if (totalValidLen < reqLen) {
    summaryReason = `Place at least ${reqLen} units of vertical rise pillar along the lift shaft (built ${totalValidLen}/${reqLen}).`;
    faults.push({
      x: cableX,
      y: (minY + maxY) / 2,
      cableT: 0.5,
      message: summaryReason,
    });
  } else {
    passed = true;
    summaryReason = `Undefined Slope Verified: rise = ${totalValidLen}, run = 0 → m = ${totalValidLen}/0 (undefined)`;
  }

  return {
    triangles: [],
    spans,
    validCount: totalValidLen >= reqLen && faults.length === 0 ? 1 : 0,
    distinctSizeCount: 0,
    faults,
    passed,
    summaryReason,
  };
}
