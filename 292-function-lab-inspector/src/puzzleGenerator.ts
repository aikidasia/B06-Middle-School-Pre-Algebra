import {
  ControllerUnit,
  GraphData,
  InspectionMode,
  MappingData,
  Point2D,
  TableData,
} from './types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeSerial(id: number, mode: InspectionMode): string {
  const prefix = mode === 'graph' ? 'OSC' : mode === 'mapping' ? 'MAP' : 'TBL';
  const suffix = String.fromCharCode(65 + ((id * 7) % 26));
  return `${prefix}-${String(id).padStart(2, '0')}${suffix}`;
}

/**
 * Computes all intersections of a vertical line x = xVal with a GraphData object.
 * Grid bounds: x in [-5, 5], y in [-4, 4].
 */
export function getGraphIntersections(graph: GraphData, xVal: number): Point2D[] {
  const hits: Point2D[] = [];
  if (graph.kind === 'points') {
    const tol = 0.34;
    for (const pt of graph.points) {
      if (Math.abs(pt.x - xVal) <= tol) {
        hits.push({ x: pt.x, y: pt.y });
      }
    }
    return hits;
  }

  // Continuous curve: intersect x = xVal with each polyline segment
  for (const poly of graph.polylines) {
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i];
      const b = poly[i + 1];
      const dx = b.x - a.x;

      if (Math.abs(dx) < 1e-4) {
        // Near-vertical segment
        if (Math.abs(a.x - xVal) <= 0.14) {
          const yLow = Math.min(a.y, b.y);
          const yHigh = Math.max(a.y, b.y);
          hits.push({ x: xVal, y: yLow + (yHigh - yLow) * 0.25 });
          hits.push({ x: xVal, y: yLow + (yHigh - yLow) * 0.75 });
        }
        continue;
      }

      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      if (xVal >= minX && xVal <= maxX) {
        const t = (xVal - a.x) / dx;
        if (t >= 0 && t <= 1) {
          const y = a.y + t * (b.y - a.y);
          // Avoid duplicate hits at shared polyline vertices
          if (!hits.some((h) => Math.abs(h.y - y) < 0.28)) {
            hits.push({ x: xVal, y });
          }
        }
      }
    }
  }
  return hits;
}

function generateGraphUnit(id: number, isFunction: boolean, difficulty: number): {
  graph: GraphData;
  reason: string;
} {
  const useCurve = difficulty >= 1 ? Math.random() < 0.56 : Math.random() < 0.45;

  if (!useCurve) {
    // Discrete scatter plot on [-4, 4] x [-3, 3]
    const xPool = shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4]);
    const yPool = [-3, -2, -1, 0, 1, 2, 3];
    const count = 5;

    if (isFunction) {
      const xs = xPool.slice(0, count).sort((a, b) => a - b);
      // Occasionally repeat a y-value to reinforce that repeated y is still a function
      const sharedY = pick(yPool);
      const points: Point2D[] = xs.map((x, idx) => ({
        x,
        y: idx === 1 || idx === 3 ? sharedY : pick(yPool),
      }));
      return {
        graph: {
          kind: 'points',
          points,
          polylines: [],
          subtitle: 'DISCRETE SIGNAL PLOT',
        },
        reason: 'Every x-value has at most 1 plotted point — valid Function!',
      };
    } else {
      const conflictX = pick([-3, -2, -1, 0, 1, 2, 3]);
      const y1 = pick([-3, -2, -1]);
      const y2 = pick([1, 2, 3]);
      const otherXs = xPool.filter((x) => x !== conflictX).slice(0, count - 2);
      const points: Point2D[] = [
        { x: conflictX, y: y1 },
        { x: conflictX, y: y2 },
        ...otherXs.map((x) => ({ x, y: pick(yPool) })),
      ];
      return {
        graph: {
          kind: 'points',
          points,
          polylines: [],
          conflictX,
          subtitle: 'DISCRETE SIGNAL PLOT',
        },
        reason: `Vertical line hit 2 points at x = ${conflictX}!`,
      };
    }
  }

  // Continuous curve on [-4.6, 4.6] x [-3.4, 3.4]
  if (isFunction) {
    const variant = randInt(0, 4);
    const poly: Point2D[] = [];
    const steps = 64;

    if (variant === 0) {
      // Linear
      const m = pick([-0.65, -0.45, 0.45, 0.65]);
      const b = randInt(-1, 1);
      for (let i = 0; i <= steps; i++) {
        const x = -4.4 + (8.8 * i) / steps;
        const y = m * x + b;
        if (Math.abs(y) <= 3.5) poly.push({ x, y });
      }
    } else if (variant === 1) {
      // Upright or inverted parabola
      const sign = Math.random() < 0.5 ? 1 : -1;
      const shiftX = pick([-1, 0, 1]);
      const shiftY = sign > 0 ? -2.4 : 2.4;
      for (let i = 0; i <= steps; i++) {
        const x = -4.4 + (8.8 * i) / steps;
        const y = sign * 0.26 * (x - shiftX) * (x - shiftX) + shiftY;
        if (Math.abs(y) <= 3.5) poly.push({ x, y });
      }
    } else if (variant === 2) {
      // Sine wave
      const amp = pick([1.8, 2.3]);
      const freq = pick([0.75, 0.95]);
      const phase = pick([0, 1.2]);
      for (let i = 0; i <= steps; i++) {
        const x = -4.4 + (8.8 * i) / steps;
        poly.push({ x, y: amp * Math.sin(freq * x + phase) });
      }
    } else if (variant === 3) {
      // Absolute value V-shape
      const sign = Math.random() < 0.5 ? 1 : -1;
      const h = pick([-1, 0, 1]);
      const k = sign > 0 ? -2.2 : 2.2;
      for (let i = 0; i <= steps; i++) {
        const x = -4.4 + (8.8 * i) / steps;
        const y = sign * 0.85 * Math.abs(x - h) + k;
        if (Math.abs(y) <= 3.5) poly.push({ x, y });
      }
    } else {
      // Smooth cubic
      const sign = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i <= steps; i++) {
        const x = -4.2 + (8.4 * i) / steps;
        const y = sign * (0.065 * x * x * x - 0.55 * x);
        if (Math.abs(y) <= 3.5) poly.push({ x, y });
      }
    }

    return {
      graph: {
        kind: 'curve',
        points: [],
        polylines: [poly],
        subtitle: 'CONTINUOUS WAVEFORM',
      },
      reason: 'Every vertical line crosses the curve at most once — valid Function!',
    };
  } else {
    const variant = randInt(0, 3);
    const poly: Point2D[] = [];
    const steps = 68;
    let conflictX = 0;

    if (variant === 0) {
      // Sideways parabola x = sign * 0.42 * y^2 + shiftX
      const openRight = Math.random() < 0.5;
      const shiftX = openRight ? -2.8 : 2.8;
      conflictX = openRight ? 0 : 0;
      for (let i = 0; i <= steps; i++) {
        const y = -3.1 + (6.2 * i) / steps;
        const x = (openRight ? 0.52 : -0.52) * y * y + shiftX;
        if (Math.abs(x) <= 4.5) poly.push({ x, y });
      }
    } else if (variant === 1) {
      // Circle or Ellipse
      const cx = pick([-1, 0, 1]);
      const rx = pick([2.4, 2.8]);
      const ry = pick([2.2, 2.6]);
      conflictX = cx;
      for (let i = 0; i <= steps; i++) {
        const theta = (Math.PI * 2 * i) / steps;
        poly.push({ x: cx + rx * Math.cos(theta), y: ry * Math.sin(theta) });
      }
    } else if (variant === 2) {
      // Horizontal S-curve (x = 2.6 sin(1.25 y)) -> crosses x = 0 at y = -2.51, 0, +2.51
      conflictX = 0;
      for (let i = 0; i <= steps; i++) {
        const y = -3.2 + (6.4 * i) / steps;
        const x = 2.6 * Math.sin(1.25 * y);
        poly.push({ x, y });
      }
    } else {
      // Vertical line segment
      conflictX = pick([-2, -1, 1, 2]);
      poly.push({ x: conflictX, y: -3.0 }, { x: conflictX, y: 3.0 });
    }

    return {
      graph: {
        kind: 'curve',
        points: [],
        polylines: [poly],
        conflictX,
        subtitle: 'CONTINUOUS WAVEFORM',
      },
      reason: `Vertical line crosses the curve multiple times at x = ${conflictX}!`,
    };
  }
}

function generateMappingUnit(isFunction: boolean): {
  mapping: MappingData;
  reason: string;
} {
  const inputCount = randInt(3, 4);
  const outputCount = randInt(3, 4);
  const inputPool = shuffle([-4, -2, -1, 0, 1, 2, 3, 5, 6, 8]);
  const outputPool = shuffle([-5, -3, 0, 2, 4, 7, 9, 10, 12]);
  const inputs = inputPool.slice(0, inputCount).sort((a, b) => a - b);
  const outputs = outputPool.slice(0, outputCount).sort((a, b) => a - b);

  if (isFunction) {
    // Each input fires exactly 1 wire (can share an output — valid!)
    const wires: { fromIdx: number; toIdx: number }[] = [];
    const targetOrder = shuffle(outputs.map((_, idx) => idx));
    for (let i = 0; i < inputCount; i++) {
      const toIdx =
        i < targetOrder.length
          ? targetOrder[i]
          : randInt(0, outputCount - 1);
      wires.push({ fromIdx: i, toIdx });
    }
    return {
      mapping: { inputs, outputs, wires },
      reason: 'Every domain node fires exactly 1 output wire — valid Function!',
    };
  } else {
    // One input forks to 2 distinct outputs!
    const conflictInputIdx = randInt(0, inputCount - 1);
    const outIndices = shuffle(outputs.map((_, idx) => idx));
    const forkOut1 = outIndices[0];
    const forkOut2 = outIndices[1];
    const wires: { fromIdx: number; toIdx: number }[] = [];

    for (let i = 0; i < inputCount; i++) {
      if (i === conflictInputIdx) {
        wires.push({ fromIdx: i, toIdx: forkOut1 });
        wires.push({ fromIdx: i, toIdx: forkOut2 });
      } else {
        wires.push({ fromIdx: i, toIdx: randInt(0, outputCount - 1) });
      }
    }

    return {
      mapping: { inputs, outputs, wires, conflictInputIdx },
      reason: `Input ${inputs[conflictInputIdx]} forked to two outputs (${outputs[forkOut1]} and ${outputs[forkOut2]})!`,
    };
  }
}

function generateTableUnit(isFunction: boolean): {
  table: TableData;
  reason: string;
} {
  const rowCount = 5;
  const xPool = shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]);
  const yPool = [-6, -4, -2, -1, 0, 1, 3, 5, 7, 9];

  if (isFunction) {
    const xs = xPool.slice(0, rowCount);
    const repeatedY = pick(yPool);
    const rows = xs.map((x, idx) => ({
      x,
      y: idx === 1 || idx === 3 ? repeatedY : pick(yPool),
    }));
    return {
      table: { rows },
      reason: 'Every input x appears once with a single output — valid Function!',
    };
  } else {
    const conflictX = xPool[0];
    const yChoices = shuffle(yPool);
    const y1 = yChoices[0];
    const y2 = yChoices[1];
    const others = xPool.slice(1, rowCount - 1).map((x) => ({ x, y: pick(yPool) }));
    const rawRows = [{ x: conflictX, y: y1 }, { x: conflictX, y: y2 }, ...others];
    const rows = shuffle(rawRows);
    const indices: number[] = [];
    rows.forEach((r, idx) => {
      if (r.x === conflictX) indices.push(idx);
    });
    return {
      table: {
        rows,
        conflictX,
        conflictRowIndices: [indices[0], indices[1]],
      },
      reason: `Input x = ${conflictX} mapped to two outputs (${y1} and ${y2})!`,
    };
  }
}

export class PuzzleGenerator {
  private nextId = 1;
  private lastMode: InspectionMode | null = null;

  public reset(): void {
    this.nextId = 1;
    this.lastMode = null;
  }

  public nextUnit(streak: number): ControllerUnit {
    const id = this.nextId++;

    // Ensure first 3 units cycle cleanly through all 3 modes (starting with graph so the scanner shines right away!)
    let mode: InspectionMode;
    if (id === 1) {
      mode = 'graph';
    } else if (id === 2) {
      mode = 'mapping';
    } else if (id === 3) {
      mode = 'table';
    } else {
      const modes: InspectionMode[] = ['graph', 'mapping', 'table'];
      const candidates = modes.filter((m) => m !== this.lastMode || Math.random() < 0.25);
      mode = pick(candidates);
    }
    this.lastMode = mode;

    const isFunction = Math.random() < 0.5;
    const difficulty = Math.floor(streak / 3);
    const glitchy = id >= 3 && Math.random() < Math.min(0.4, 0.22 + difficulty * 0.05);
    const timeLimit = Math.max(9.5, 16.5 - streak * 0.45);
    const serial = makeSerial(id, mode);

    if (mode === 'graph') {
      const { graph, reason } = generateGraphUnit(id, isFunction, difficulty);
      return { id, serial, mode, isFunction, reason, glitchy, graph, timeLimit };
    } else if (mode === 'mapping') {
      const { mapping, reason } = generateMappingUnit(isFunction);
      return { id, serial, mode, isFunction, reason, glitchy, mapping, timeLimit };
    } else {
      const { table, reason } = generateTableUnit(isFunction);
      return { id, serial, mode, isFunction, reason, glitchy, table, timeLimit };
    }
  }
}
