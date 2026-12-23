import { PanState, PuzzleDef } from './types';

export const PUZZLES: PuzzleDef[] = [
  {
    id: 1,
    kind: 'add',
    pouches: 1,
    leftGrams: 3,
    rightGrams: 8,
    solution: 5,
    subOptions: [1, 2, 3, 5],
    divOptions: [2, 3, 4],
  },
  {
    id: 2,
    kind: 'add',
    pouches: 1,
    leftGrams: 5,
    rightGrams: 12,
    solution: 7,
    subOptions: [1, 2, 5, 10],
    divOptions: [2, 3, 4],
  },
  {
    id: 3,
    kind: 'mul',
    pouches: 2,
    leftGrams: 0,
    rightGrams: 10,
    solution: 5,
    subOptions: [1, 2, 5, 10],
    divOptions: [2, 3, 4, 5],
  },
  {
    id: 4,
    kind: 'add',
    pouches: 1,
    leftGrams: 7,
    rightGrams: 15,
    solution: 8,
    subOptions: [1, 2, 5, 7],
    divOptions: [2, 3, 4],
  },
  {
    id: 5,
    kind: 'mul',
    pouches: 3,
    leftGrams: 0,
    rightGrams: 15,
    solution: 5,
    subOptions: [1, 3, 5, 10],
    divOptions: [2, 3, 4, 5],
  },
  {
    id: 6,
    kind: 'add',
    pouches: 1,
    leftGrams: 9,
    rightGrams: 21,
    solution: 12,
    subOptions: [1, 3, 5, 9],
    divOptions: [2, 3, 4],
  },
  {
    id: 7,
    kind: 'mul',
    pouches: 4,
    leftGrams: 0,
    rightGrams: 24,
    solution: 6,
    subOptions: [2, 4, 6, 10],
    divOptions: [2, 3, 4, 6],
  },
  {
    id: 8,
    kind: 'add',
    pouches: 1,
    leftGrams: 12,
    rightGrams: 27,
    solution: 15,
    subOptions: [2, 5, 10, 12],
    divOptions: [2, 3, 5],
  },
  {
    id: 9,
    kind: 'mul',
    pouches: 5,
    leftGrams: 0,
    rightGrams: 35,
    solution: 7,
    subOptions: [1, 5, 7, 10],
    divOptions: [2, 3, 5, 7],
  },
  {
    id: 10,
    kind: 'mul',
    pouches: 6,
    leftGrams: 0,
    rightGrams: 42,
    solution: 7,
    subOptions: [2, 6, 7, 10],
    divOptions: [2, 3, 4, 6],
  },
];

/**
 * Decomposes a gram total into tactile brass weights (10g, 5g, 2g, 1g).
 * For multiplication puzzles, optionally groups nicely by pouch count when small.
 */
export function decomposeWeights(grams: number, preferredGroupSize = 0): number[] {
  if (grams <= 0) return [];
  // If we have a multiplication puzzle where grams = k * perGroup and k <= 6,
  // try to represent each group cleanly so partitioning looks intuitive!
  if (preferredGroupSize >= 2 && grams % preferredGroupSize === 0) {
    const share = grams / preferredGroupSize;
    const perGroup = decomposeStandard(share);
    if (perGroup.length * preferredGroupSize <= 12) {
      const out: number[] = [];
      for (let g = 0; g < preferredGroupSize; g++) {
        out.push(...perGroup);
      }
      return out;
    }
  }
  return decomposeStandard(grams);
}

function decomposeStandard(grams: number): number[] {
  const denoms = [10, 5, 2, 1];
  const result: number[] = [];
  let rem = Math.max(0, Math.floor(grams));
  for (const d of denoms) {
    while (rem >= d) {
      result.push(d);
      rem -= d;
    }
  }
  return result;
}

export function formatSideText(pouches: number, grams: number, includeUnit = false): string {
  const parts: string[] = [];
  if (pouches === 1) parts.push('x');
  else if (pouches > 1) parts.push(`${pouches}x`);
  const suffix = includeUnit ? 'g' : '';
  if (grams > 0 || parts.length === 0) parts.push(`${grams}${suffix}`);
  return parts.join(' + ');
}

export function formatEquationPlain(pans: PanState): string {
  return `${formatSideText(pans.leftPouches, pans.leftGrams)} = ${formatSideText(pans.rightPouches, pans.rightGrams)}`;
}

export function formatEquationHtml(pans: PanState): string {
  const fmtSide = (p: number, g: number) => {
    const segs: string[] = [];
    if (p === 1) segs.push('<span class="var-x">x</span>');
    else if (p > 1) segs.push(`${p}<span class="var-x">x</span>`);
    if (g > 0 || segs.length === 0) segs.push(`${g}`);
    return segs.join(' + ');
  };
  return `${fmtSide(pans.leftPouches, pans.leftGrams)} <span class="eq-sign">=</span> ${fmtSide(pans.rightPouches, pans.rightGrams)}`;
}

export function getHintMessage(pans: PanState): string {
  if (pans.leftGrams > 0) {
    return `Psst... there is + ${pans.leftGrams}g beside x. Try subtracting ${pans.leftGrams}g from both pans!`;
  }
  if (pans.leftPouches > 1) {
    return `Psst... you have ${pans.leftPouches} pouches of x! Try splitting both pans into ${pans.leftPouches} equal groups (÷ ${pans.leftPouches})!`;
  }
  return 'The mystery pouch x is already isolated!';
}
