import { GateChoice, MathMission } from '../types';

export const TOTAL_MISSIONS = 10;

export function formatElevation(n: number): string {
  if (n > 0) return `+${n}m`;
  if (n < 0) return `−${Math.abs(n)}m`;
  return '0m';
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickInt(min: number, max: number, exclude: number[] = []): number {
  for (let tries = 0; tries < 40; tries++) {
    const val = min + Math.floor(Math.random() * (max - min + 1));
    if (!exclude.includes(val)) return val;
  }
  return min;
}

/**
 * Generates a balanced 10-mission Grade 6 expedition covering:
 * 1. Zero-Pair Opposite Elevations (+n <-> -n)
 * 2. Absolute-Value Distance from 0m (|depth| = k)
 * 3. Comparing Absolute Values (farthest/closest to 0m, targeting the negative-magnitude trap)
 * 4. Absolute-Value Distance Between Two Depths (|a - b|)
 */
export function buildExpeditionMissions(): MathMission[] {
  const sequence: Array<MathMission['kind']> = [
    'zero-pair',
    'abs-exact',
    'abs-compare',
    'zero-pair',
    'abs-distance',
    'abs-compare',
    'zero-pair',
    'abs-distance',
    'abs-exact',
    'abs-distance',
  ];

  return sequence.map((kind, idx) => createMission(idx + 1, kind));
}

function createMission(id: number, kind: MathMission['kind']): MathMission {
  if (kind === 'zero-pair') {
    const mag = pickInt(8, 22);
    const startPositive = id % 2 === 1;
    const first = startPositive ? mag : -mag;
    const opposite = -first;

    // Distractors: same-sign trap, and a wrong magnitude on the target side
    const wrongMag = opposite > 0
      ? pickInt(4, 24, [mag, Math.abs(mag - 2), Math.abs(mag + 2)])
      : -pickInt(4, 24, [mag, Math.abs(mag - 2), Math.abs(mag + 2)]);

    const rawChoices: GateChoice[] = [
      { elevation: opposite, label: formatElevation(opposite), isCorrect: true },
      { elevation: first, label: formatElevation(first), isCorrect: false },
      { elevation: wrongMag, label: formatElevation(wrongMag), isCorrect: false },
    ];
    // Ensure vertical separation between the 3 choices (>= 8m apart)
    const separated = enforceElevationSpacing(rawChoices);

    return {
      id,
      kind,
      prompt: `ZERO-PAIR: Survey ${formatElevation(first)}, then match its opposite!`,
      subPrompt: `Equidistant from 0m on the opposite side`,
      explanation: `Opposite of ${formatElevation(first)} is ${formatElevation(opposite)} (both ${mag}m from 0m)`,
      firstElevation: first,
      targetElevation: opposite,
      referenceElevations: [first],
      choices: separated,
    };
  }

  if (kind === 'abs-exact') {
    const dist = pickInt(10, 22);
    const wantBelow = Math.random() < 0.65;
    const correctElev = wantBelow ? -dist : dist;
    const sideWord = wantBelow ? 'BELOW' : 'ABOVE';

    // Distractors: opposite sign (wrong side) and wrong distance on right side
    const wrongDist = pickInt(4, 24, [dist, dist - 2, dist - 1, dist + 1, dist + 2]);
    const wrongSameSide = wantBelow ? -wrongDist : wrongDist;
    const wrongOtherSide = -correctElev;

    const choices = enforceElevationSpacing([
      { elevation: correctElev, label: formatElevation(correctElev), isCorrect: true },
      { elevation: wrongOtherSide, label: formatElevation(wrongOtherSide), isCorrect: false },
      { elevation: wrongSameSide, label: formatElevation(wrongSameSide), isCorrect: false },
    ]);

    return {
      id,
      kind,
      prompt: `SONAR GATE: Navigate to |depth| = ${dist}m (${sideWord} sea level)`,
      subPrompt: `Absolute value = distance from 0m`,
      explanation: `|${formatElevation(correctElev)}| = ${dist}m ${sideWord.toLowerCase()} 0m!`,
      targetElevation: correctElev,
      referenceElevations: [0],
      choices,
    };
  }

  if (kind === 'abs-compare') {
    const askFarthest = id % 2 === 1;
    if (askFarthest) {
      // Classic Grade 6 trap: negative depth has larger absolute value than positive elevation
      const deepNeg = -pickInt(18, 25);
      const midPos = pickInt(10, 16);
      const shallowNeg = -pickInt(4, 9);

      const choices = enforceElevationSpacing([
        { elevation: deepNeg, label: formatElevation(deepNeg), isCorrect: true },
        { elevation: midPos, label: formatElevation(midPos), isCorrect: false },
        { elevation: shallowNeg, label: formatElevation(shallowNeg), isCorrect: false },
      ]);

      return {
        id,
        kind,
        prompt: `SONAR GATE: Enter the elevation FARTHEST from 0m!`,
        subPrompt: `Compare |depth| — largest absolute value wins`,
        explanation: `|${formatElevation(deepNeg)}| = ${Math.abs(deepNeg)}m is farthest from 0m!`,
        targetElevation: deepNeg,
        referenceElevations: [0],
        choices,
      };
    } else {
      // Closest to 0m: small negative vs larger positive vs deep negative
      const closeNeg = -pickInt(4, 8);
      const midPos = pickInt(12, 20);
      const deepNeg = -pickInt(18, 25);

      const choices = enforceElevationSpacing([
        { elevation: closeNeg, label: formatElevation(closeNeg), isCorrect: true },
        { elevation: midPos, label: formatElevation(midPos), isCorrect: false },
        { elevation: deepNeg, label: formatElevation(deepNeg), isCorrect: false },
      ]);

      return {
        id,
        kind,
        prompt: `SONAR GATE: Enter the elevation CLOSEST to 0m!`,
        subPrompt: `Compare |depth| — smallest absolute value wins`,
        explanation: `|${formatElevation(closeNeg)}| = ${Math.abs(closeNeg)}m is closest to 0m!`,
        targetElevation: closeNeg,
        referenceElevations: [0],
        choices,
      };
    }
  }

  // kind === 'abs-distance': Distance between two depths across 0m (or same side)
  const crossZero = Math.random() < 0.72;
  let a: number;
  let b: number;
  if (crossZero) {
    a = -pickInt(6, 18);
    b = pickInt(4, 16);
  } else {
    a = -pickInt(16, 26);
    b = -pickInt(4, 12);
  }
  const trueDist = Math.abs(a - b);
  // Classic Grade 6 distractor: subtracting magnitudes instead of adding across 0m!
  const wrongSub = crossZero
    ? Math.max(2, Math.abs(Math.abs(a) - Math.abs(b)))
    : Math.abs(a) + Math.abs(b);
  const wrongOther = trueDist + (Math.random() < 0.5 ? 4 : -4);
  const safeWrongOther = wrongOther === wrongSub || wrongOther <= 0 ? trueDist + 6 : wrongOther;

  // Place the 3 distance-labeled gates at 3 well-spaced vertical slots
  const slots = shuffle([18, 0, -18]);
  const choices: GateChoice[] = [
    { elevation: slots[0], label: `${trueDist}m`, isCorrect: true },
    { elevation: slots[1], label: `${wrongSub}m`, isCorrect: false },
    { elevation: slots[2], label: `${safeWrongOther}m`, isCorrect: false },
  ];

  return {
    id,
    kind,
    prompt: `SONAR DISTANCE: From ${formatElevation(a)} to ${formatElevation(b)} = ?`,
    subPrompt: `Fly through the gate with the exact vertical distance`,
    explanation: `Distance from ${formatElevation(a)} to ${formatElevation(b)} is ${trueDist}m!`,
    referenceElevations: [a, b],
    choices,
  };
}

/**
 * Ensures choices don't visually overlap on the vertical elevation axis.
 * Keeps the correct choice at its exact mathematical elevation and nudges distractors if needed.
 */
function enforceElevationSpacing(choices: GateChoice[]): GateChoice[] {
  const result = choices.map((c) => ({ ...c }));
  const correct = result.find((c) => c.isCorrect)!;
  const others = result.filter((c) => !c.isCorrect);

  for (let i = 0; i < others.length; i++) {
    const o = others[i];
    if (Math.abs(o.elevation - correct.elevation) < 8) {
      o.elevation = correct.elevation > 0 ? Math.max(-24, correct.elevation - 14) : Math.min(24, correct.elevation + 14);
      o.label = formatElevation(o.elevation);
    }
  }
  if (others.length === 2 && Math.abs(others[0].elevation - others[1].elevation) < 8) {
    const candidate = others[1].elevation > 0 ? others[1].elevation - 12 : others[1].elevation + 12;
    if (Math.abs(candidate - correct.elevation) >= 7) {
      others[1].elevation = Math.max(-24, Math.min(24, candidate));
      others[1].label = formatElevation(others[1].elevation);
    }
  }
  return result;
}
