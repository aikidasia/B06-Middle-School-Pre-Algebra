import type { CircleType, InequalityOp, RayDir, RideAttraction, RiderSpec, WaveRule } from './types';

export const ATTRACTIONS: RideAttraction[] = [
  {
    id: 'coaster',
    name: 'Turbo Loop Coaster',
    iconFrame: 0,
    unlockAtWave: 2,
    tagline: 'Triple-loop blueprint unlocked!',
  },
  {
    id: 'ferris',
    name: 'Skyline Ferris Wheel',
    iconFrame: 1,
    unlockAtWave: 4,
    tagline: 'Panoramic gondola blueprint unlocked!',
  },
  {
    id: 'drop',
    name: 'Gravity Drop Tower',
    iconFrame: 2,
    unlockAtWave: 6,
    tagline: 'Freefall tower blueprint unlocked!',
  },
  {
    id: 'bumper',
    name: 'Volt Bumper Arena',
    iconFrame: 3,
    unlockAtWave: 8,
    tagline: 'Electric bumper arena unlocked!',
  },
];

export function evaluateInequality(value: number, boundary: number, circle: CircleType, ray: RayDir): boolean {
  if (ray === 'right') {
    return circle === 'closed' ? value >= boundary : value > boundary;
  }
  return circle === 'closed' ? value <= boundary : value < boundary;
}

export function operatorToParts(op: InequalityOp): { circle: CircleType; ray: RayDir } {
  switch (op) {
    case '>=':
      return { circle: 'closed', ray: 'right' };
    case '>':
      return { circle: 'open', ray: 'right' };
    case '<=':
      return { circle: 'closed', ray: 'left' };
    case '<':
      return { circle: 'open', ray: 'left' };
  }
}

export function partsToSymbol(circle: CircleType, ray: RayDir): string {
  if (ray === 'right') return circle === 'closed' ? '≥' : '>';
  return circle === 'closed' ? '≤' : '<';
}

export function diagnoseGateError(
  rule: WaveRule,
  actual: { boundary: number; circle: CircleType; ray: RayDir },
  triggerRiderValue?: number
): string {
  const phrase = `"${rule.phrasePrefix} ${rule.boundary} ${rule.unit}"`;
  if (actual.boundary !== rule.boundary) {
    return `Boundary set to ${actual.boundary} ${rule.unit}, but ${phrase} starts at ${rule.boundary} ${rule.unit}!`;
  }
  if (actual.ray !== rule.expectedRay) {
    const dirLabel = rule.expectedRay === 'right' ? 'RIGHT (▶)' : 'LEFT (◀)';
    return `Ray aimed the wrong way! ${phrase} accepts values to the ${dirLabel}.`;
  }
  if (actual.circle !== rule.expectedCircle) {
    const valStr = `${triggerRiderValue ?? rule.boundary} ${rule.unit}`;
    if (rule.expectedCircle === 'closed') {
      return `${valStr} IS allowed for ${phrase} — needs a CLOSED circle (●)!`;
    }
    return `${valStr} is NOT allowed for ${phrase} — needs an OPEN circle (○)!`;
  }
  return `Check the boundary circle and ray for ${phrase}.`;
}

interface RawWaveTemplate {
  rideIndex: number;
  metricName: 'Height' | 'Weight';
  variable: 'h' | 'w';
  unit: 'cm' | 'kg';
  phrasePrefix: string;
  boundary: number;
  operator: InequalityOp;
  minTick: number;
  maxTick: number;
  tickStep: number;
  riderValues: number[];
  hasVipRush: boolean;
  tutorialHint?: string;
}

const HANDCRAFTED_WAVES: RawWaveTemplate[] = [
  {
    rideIndex: 0,
    metricName: 'Height',
    variable: 'h',
    unit: 'cm',
    phrasePrefix: 'At least',
    boundary: 120,
    operator: '>=',
    minTick: 100,
    maxTick: 140,
    tickStep: 5,
    riderValues: [110, 120, 135],
    hasVipRush: false,
    tutorialHint: 'Tap 120 on the line • Pick CLOSED (●) • Aim RAY RIGHT (▶) • Press LOCK GATE!',
  },
  {
    rideIndex: 3,
    metricName: 'Weight',
    variable: 'w',
    unit: 'kg',
    phrasePrefix: 'Under',
    boundary: 50,
    operator: '<',
    minTick: 30,
    maxTick: 70,
    tickStep: 5,
    riderValues: [42, 50, 58],
    hasVipRush: false,
    tutorialHint: '"Under 50 kg" excludes 50 — use an OPEN circle (○) and aim LEFT (◀)!',
  },
  {
    rideIndex: 1,
    metricName: 'Height',
    variable: 'h',
    unit: 'cm',
    phrasePrefix: 'Over',
    boundary: 115,
    operator: '>',
    minTick: 95,
    maxTick: 135,
    tickStep: 5,
    riderValues: [115, 128, 105],
    hasVipRush: true,
  },
  {
    rideIndex: 2,
    metricName: 'Height',
    variable: 'h',
    unit: 'cm',
    phrasePrefix: 'No more than',
    boundary: 140,
    operator: '<=',
    minTick: 120,
    maxTick: 160,
    tickStep: 5,
    riderValues: [130, 140, 152],
    hasVipRush: false,
  },
  {
    rideIndex: 0,
    metricName: 'Weight',
    variable: 'w',
    unit: 'kg',
    phrasePrefix: 'At most',
    boundary: 80,
    operator: '<=',
    minTick: 60,
    maxTick: 100,
    tickStep: 5,
    riderValues: [72, 80, 92],
    hasVipRush: true,
  },
  {
    rideIndex: 2,
    metricName: 'Height',
    variable: 'h',
    unit: 'cm',
    phrasePrefix: 'Greater than',
    boundary: 125,
    operator: '>',
    minTick: 105,
    maxTick: 145,
    tickStep: 5,
    riderValues: [120, 125, 138],
    hasVipRush: false,
  },
  {
    rideIndex: 1,
    metricName: 'Weight',
    variable: 'w',
    unit: 'kg',
    phrasePrefix: 'Minimum',
    boundary: 45,
    operator: '>=',
    minTick: 25,
    maxTick: 65,
    tickStep: 5,
    riderValues: [38, 45, 56],
    hasVipRush: true,
  },
  {
    rideIndex: 3,
    metricName: 'Height',
    variable: 'h',
    unit: 'cm',
    phrasePrefix: 'Less than',
    boundary: 130,
    operator: '<',
    minTick: 110,
    maxTick: 150,
    tickStep: 5,
    riderValues: [118, 130, 142],
    hasVipRush: true,
  },
];

const PHRASES_BY_OP: Record<InequalityOp, { height: string[]; weight: string[] }> = {
  '>=': {
    height: ['At least', 'Minimum', 'No less than'],
    weight: ['At least', 'Minimum', 'No less than'],
  },
  '>': {
    height: ['Over', 'Greater than', 'Taller than'],
    weight: ['Over', 'Greater than', 'More than'],
  },
  '<=': {
    height: ['At most', 'No more than', 'Maximum'],
    weight: ['At most', 'No more than', 'Maximum'],
  },
  '<': {
    height: ['Under', 'Less than', 'Shorter than'],
    weight: ['Under', 'Less than', 'Below'],
  },
};

function buildRiderSpecs(values: number[], metric: 'Height' | 'Weight', hasVipRush: boolean): RiderSpec[] {
  return values.map((val, idx) => {
    const isVip = hasVipRush && idx === 0;
    const kind: RiderSpec['kind'] = isVip
      ? 'vip'
      : metric === 'Height'
        ? val < 125
          ? 'kid'
          : 'adult'
        : val < 50
          ? 'kid'
          : 'adult';
    return { value: val, kind, isVip };
  });
}

export function getWaveRule(waveNumber: number): WaveRule {
  if (waveNumber <= HANDCRAFTED_WAVES.length) {
    const t = HANDCRAFTED_WAVES[waveNumber - 1];
    const parts = operatorToParts(t.operator);
    return {
      waveNumber,
      rideIndex: t.rideIndex,
      metricName: t.metricName,
      variable: t.variable,
      unit: t.unit,
      phrasePrefix: t.phrasePrefix,
      boundary: t.boundary,
      operator: t.operator,
      expectedCircle: parts.circle,
      expectedRay: parts.ray,
      minTick: t.minTick,
      maxTick: t.maxTick,
      tickStep: t.tickStep,
      riders: buildRiderSpecs(t.riderValues, t.metricName, t.hasVipRush),
      hasVipRush: t.hasVipRush,
      tutorialHint: t.tutorialHint,
    };
  }

  // Endless procedural waves beyond wave 8 (deterministic per waveNumber)
  const ops: InequalityOp[] = ['>=', '<', '>', '<='];
  const op = ops[(waveNumber * 3 + 1) % ops.length];
  const isHeight = waveNumber % 2 === 1;
  const tickStep = 5;
  const baseBoundary = isHeight
    ? 105 + ((waveNumber * 7) % 8) * 5
    : 40 + ((waveNumber * 5) % 9) * 5;
  const minTick = baseBoundary - 20;
  const maxTick = baseBoundary + 20;
  const phrases = PHRASES_BY_OP[op][isHeight ? 'height' : 'weight'];
  const phrasePrefix = phrases[waveNumber % phrases.length];
  const parts = operatorToParts(op);
  const hasVipRush = waveNumber % 2 === 0;

  const riderValues = [
    baseBoundary,
    baseBoundary - 12,
    baseBoundary + 11,
  ];
  // Rotate order so boundary rider isn't always first
  const rot = waveNumber % 3;
  const rotated = [...riderValues.slice(rot), ...riderValues.slice(0, rot)];

  return {
    waveNumber,
    rideIndex: (waveNumber - 1) % ATTRACTIONS.length,
    metricName: isHeight ? 'Height' : 'Weight',
    variable: isHeight ? 'h' : 'w',
    unit: isHeight ? 'cm' : 'kg',
    phrasePrefix,
    boundary: baseBoundary,
    operator: op,
    expectedCircle: parts.circle,
    expectedRay: parts.ray,
    minTick,
    maxTick,
    tickStep,
    riders: buildRiderSpecs(rotated, isHeight ? 'Height' : 'Weight', hasVipRush),
    hasVipRush,
  };
}
