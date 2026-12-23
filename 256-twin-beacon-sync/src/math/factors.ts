import type {
  AttemptResult,
  FactorToken,
  GameModeOption,
  ShiftMode,
  ShiftPuzzle,
  VennData,
} from '../types';

export function primeFactors(n: number): number[] {
  const result: number[] = [];
  let v = Math.max(2, Math.floor(n));
  let d = 2;
  while (d * d <= v) {
    while (v % d === 0) {
      result.push(d);
      v = Math.floor(v / d);
    }
    d += d === 2 ? 1 : 2;
  }
  if (v > 1) result.push(v);
  return result;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.floor(a));
  let y = Math.abs(Math.floor(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  return Math.floor((a * b) / gcd(a, b));
}

export function buildVennData(a: number, b: number): VennData {
  const fa = primeFactors(a);
  const fb = primeFactors(b);

  const leftOnly: FactorToken[] = [];
  const shared: FactorToken[] = [];
  const rightOnly: FactorToken[] = [];

  const bPool = [...fb];
  let idx = 0;

  for (const p of fa) {
    const matchIdx = bPool.indexOf(p);
    if (matchIdx !== -1) {
      bPool.splice(matchIdx, 1);
      shared.push({ id: `s_${idx++}_${p}`, prime: p, region: 'shared' });
    } else {
      leftOnly.push({ id: `l_${idx++}_${p}`, prime: p, region: 'left' });
    }
  }

  for (const p of bPool) {
    rightOnly.push({ id: `r_${idx++}_${p}`, prime: p, region: 'right' });
  }

  return {
    a,
    b,
    leftOnly,
    shared,
    rightOnly,
    allTokens: [...leftOnly, ...shared, ...rightOnly],
  };
}

interface PairSpec {
  mode: ShiftMode;
  a: number;
  b: number;
  timeLimit: number;
  flavorTitle: string;
}

const CURATED_MIXED: PairSpec[] = [
  { mode: 'lcm', a: 4, b: 6, timeLimit: 45, flavorTitle: 'Dusk Fog Signal' },
  { mode: 'gcf', a: 12, b: 18, timeLimit: 45, flavorTitle: 'Lantern Oil Crates' },
  { mode: 'lcm', a: 6, b: 8, timeLimit: 45, flavorTitle: 'Harbor Channel Sweep' },
  { mode: 'gcf', a: 18, b: 24, timeLimit: 45, flavorTitle: 'Rope & Buoy Kits' },
  { mode: 'lcm', a: 9, b: 12, timeLimit: 50, flavorTitle: 'High Tide Crossing' },
  { mode: 'gcf', a: 24, b: 36, timeLimit: 50, flavorTitle: 'Storm Ration Bundles' },
  { mode: 'lcm', a: 8, b: 10, timeLimit: 50, flavorTitle: 'Midnight Ferry Guide' },
  { mode: 'gcf', a: 30, b: 45, timeLimit: 55, flavorTitle: 'Flare Signal Packs' },
  { mode: 'lcm', a: 12, b: 15, timeLimit: 55, flavorTitle: 'Outer Reef Alignment' },
  { mode: 'gcf', a: 36, b: 48, timeLimit: 55, flavorTitle: 'Dawn Relief Shipment' },
];

const CURATED_LCM: PairSpec[] = [
  { mode: 'lcm', a: 4, b: 6, timeLimit: 45, flavorTitle: 'Dusk Fog Signal' },
  { mode: 'lcm', a: 6, b: 8, timeLimit: 45, flavorTitle: 'Harbor Channel Sweep' },
  { mode: 'lcm', a: 6, b: 9, timeLimit: 45, flavorTitle: 'Shoal Marker Sync' },
  { mode: 'lcm', a: 8, b: 12, timeLimit: 48, flavorTitle: 'Breakwater Pulse' },
  { mode: 'lcm', a: 9, b: 12, timeLimit: 50, flavorTitle: 'High Tide Crossing' },
  { mode: 'lcm', a: 8, b: 10, timeLimit: 50, flavorTitle: 'Midnight Ferry Guide' },
  { mode: 'lcm', a: 10, b: 15, timeLimit: 52, flavorTitle: 'Cape Foghorn Relay' },
  { mode: 'lcm', a: 12, b: 16, timeLimit: 55, flavorTitle: 'Deepwater Convoy' },
  { mode: 'lcm', a: 12, b: 15, timeLimit: 55, flavorTitle: 'Outer Reef Alignment' },
  { mode: 'lcm', a: 14, b: 21, timeLimit: 55, flavorTitle: 'First Light Harmony' },
];

const CURATED_GCF: PairSpec[] = [
  { mode: 'gcf', a: 12, b: 18, timeLimit: 45, flavorTitle: 'Lantern Oil Crates' },
  { mode: 'gcf', a: 16, b: 24, timeLimit: 45, flavorTitle: 'Brass Lens Cases' },
  { mode: 'gcf', a: 18, b: 24, timeLimit: 45, flavorTitle: 'Rope & Buoy Kits' },
  { mode: 'gcf', a: 20, b: 30, timeLimit: 48, flavorTitle: 'Harbor Biscuit Tins' },
  { mode: 'gcf', a: 24, b: 36, timeLimit: 50, flavorTitle: 'Storm Ration Bundles' },
  { mode: 'gcf', a: 28, b: 42, timeLimit: 50, flavorTitle: 'Anchor Chain Links' },
  { mode: 'gcf', a: 30, b: 45, timeLimit: 52, flavorTitle: 'Flare Signal Packs' },
  { mode: 'gcf', a: 32, b: 48, timeLimit: 55, flavorTitle: 'Compass Repair Kits' },
  { mode: 'gcf', a: 36, b: 48, timeLimit: 55, flavorTitle: 'Dawn Relief Shipment' },
  { mode: 'gcf', a: 42, b: 56, timeLimit: 55, flavorTitle: 'Lighthouse Keeper Cargo' },
];

export function createShiftPuzzle(shiftNumber: number, modeOption: GameModeOption): ShiftPuzzle {
  const list =
    modeOption === 'lcm'
      ? CURATED_LCM
      : modeOption === 'gcf'
        ? CURATED_GCF
        : CURATED_MIXED;

  const idx = (shiftNumber - 1) % list.length;
  const spec = list[idx];
  const answer = spec.mode === 'lcm' ? lcm(spec.a, spec.b) : gcd(spec.a, spec.b);
  const maxDial =
    spec.mode === 'lcm'
      ? Math.max(36, Math.min(72, Math.ceil((answer * 1.4) / 6) * 6))
      : Math.max(24, Math.min(48, Math.min(spec.a, spec.b)));

  return {
    shiftNumber,
    mode: spec.mode,
    a: spec.a,
    b: spec.b,
    answer,
    maxDial,
    timeLimit: spec.timeLimit,
    venn: buildVennData(spec.a, spec.b),
    flavorTitle: spec.flavorTitle,
  };
}

export function evaluateAttempt(puzzle: ShiftPuzzle, dialValue: number): AttemptResult {
  const v = Math.max(1, Math.floor(dialValue));

  if (puzzle.mode === 'lcm') {
    const westActive = v % puzzle.a === 0;
    const eastActive = v % puzzle.b === 0;

    if (v === puzzle.answer) {
      return {
        correct: true,
        status: 'harmony',
        headline: 'LIGHTHOUSE HARMONY!',
        detail: `Both beams lock in phase at ${v}s — LCM(${puzzle.a}, ${puzzle.b}) = ${v}.`,
        westActive: true,
        eastActive: true,
      };
    }

    if (westActive && eastActive && v > puzzle.answer) {
      return {
        correct: false,
        status: 'too_late',
        headline: 'SYNCED TOO LATE',
        detail: `Both flash at ${v}s, but they meet earlier! Multiply each Venn prime once.`,
        westActive: true,
        eastActive: true,
      };
    }

    if (westActive && !eastActive) {
      return {
        correct: false,
        status: 'phase_mismatch',
        headline: 'BEAMS OUT OF PHASE',
        detail: `At ${v}s, West (${puzzle.a}s) flashes but East (${puzzle.b}s) is dark.`,
        westActive: true,
        eastActive: false,
      };
    }

    if (!westActive && eastActive) {
      return {
        correct: false,
        status: 'phase_mismatch',
        headline: 'BEAMS OUT OF PHASE',
        detail: `At ${v}s, East (${puzzle.b}s) flashes but West (${puzzle.a}s) is dark.`,
        westActive: false,
        eastActive: true,
      };
    }

    return {
      correct: false,
      status: 'phase_mismatch',
      headline: 'BOTH BEACONS DARK',
      detail: `Neither ${puzzle.a}s nor ${puzzle.b}s divides ${v}s. Check all Venn factors!`,
      westActive: false,
      eastActive: false,
    };
  }

  // GCF Cargo Packing mode
  const westRem = puzzle.a % v;
  const eastRem = puzzle.b % v;

  if (v === puzzle.answer) {
    const kitsA = puzzle.a / v;
    const kitsB = puzzle.b / v;
    return {
      correct: true,
      status: 'packed',
      headline: 'CARGO PACKED CLEANLY!',
      detail: `${kitsA} West kits + ${kitsB} East kits of ${v} crates each — GCF(${puzzle.a}, ${puzzle.b}) = ${v}.`,
      westRem: 0,
      eastRem: 0,
    };
  }

  if (westRem === 0 && eastRem === 0 && v < puzzle.answer) {
    return {
      correct: false,
      status: 'too_small',
      headline: 'KITS CAN BE LARGER!',
      detail: `Size ${v} leaves 0 leftovers, but multiply ALL shared center primes for the GREATEST kit size.`,
      westRem: 0,
      eastRem: 0,
    };
  }

  const parts: string[] = [];
  if (westRem > 0) parts.push(`West has ${westRem} leftover`);
  if (eastRem > 0) parts.push(`East has ${eastRem} leftover`);

  return {
    correct: false,
    status: 'leftovers',
    headline: 'HALF-EMPTY CRATES!',
    detail: `Kit size ${v} doesn't divide evenly: ${parts.join(' and ')}.`,
    westRem,
    eastRem,
  };
}
