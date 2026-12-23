import type { ExpandPuzzle, FactorPuzzle, Puzzle, Rat, ShiftMode } from '../types';
import {
  formatFactoredExpr,
  formatLinearExpr,
  gcd,
  rat,
  ratAbs,
  ratDiv,
  ratEq,
  ratIsInt,
  ratMul,
  ratSign,
  uniqueSortedMags,
} from './rational';

function buildExpandPuzzle(
  orderNumber: number,
  multiplier: Rat,
  innerX: Rat,
  innerC: Rat
): ExpandPuzzle {
  const targetX = ratMul(multiplier, innerX);
  const targetC = ratMul(multiplier, innerC);

  const absTX = ratAbs(targetX);
  const absTC = ratAbs(targetC);
  const absIX = ratAbs(innerX);
  const absIC = ratAbs(innerC);

  // Build clean, pedagogically meaningful magnitude options for Term 1
  const rawMags1: Rat[] = [
    absTX,
    absIX,
    rat(Math.max(1, absTX.n + absTX.d), absTX.d),
    rat(Math.max(1, absTX.n - absTX.d), absTX.d),
    ratMul(absTX, rat(2, 1)),
    rat(absTX.n + 1, absTX.d),
    rat(Math.max(1, absTX.n + 2), absTX.d),
  ];
  const magOptions1 = uniqueSortedMags(rawMags1).slice(0, 6);
  if (!magOptions1.some((m) => ratEq(m, absTX))) {
    magOptions1.push(absTX);
    magOptions1.sort((a, b) => a.n / a.d - b.n / b.d);
  }

  // Build magnitude options for Term 2 (including un-multiplied innerC as classic distractor)
  const rawMags2: Rat[] = [
    absTC,
    absIC,
    rat(Math.max(1, absTC.n + absTC.d), absTC.d),
    rat(Math.max(1, absTC.n - absTC.d), absTC.d),
    rat(absTC.n + 2, absTC.d),
    rat(Math.max(1, absTC.n + 3), absTC.d),
  ];
  const magOptions2 = uniqueSortedMags(rawMags2).slice(0, 6);
  if (!magOptions2.some((m) => ratEq(m, absTC))) {
    magOptions2.push(absTC);
    magOptions2.sort((a, b) => a.n / a.d - b.n / b.d);
  }

  // Initial uncalibrated state: starts at inner term magnitude & inner sign (so player actively multiplies & flips signs!)
  const idx1 = Math.max(0, magOptions1.findIndex((m) => ratEq(m, absIX)));
  const idx2 = Math.max(0, magOptions2.findIndex((m) => ratEq(m, absIC)));

  // Ensure initial state is never accidentally already solved
  let initSign1: 1 | -1 = ratSign(innerX);
  let initMagIdx1 = idx1;
  if (ratEq(magOptions1[initMagIdx1], absTX) && initSign1 === ratSign(targetX)) {
    initMagIdx1 = (initMagIdx1 + 1) % magOptions1.length;
  }

  let initSign2: 1 | -1 = ratSign(innerC);
  let initMagIdx2 = idx2;
  if (ratEq(magOptions2[initMagIdx2], absTC) && initSign2 === ratSign(targetC)) {
    initSign2 = initSign2 === 1 ? -1 : 1;
  }

  return {
    id: `exp_${orderNumber}`,
    type: 'expand',
    orderNumber,
    label: formatFactoredExpr(multiplier, innerX, innerC),
    multiplier,
    innerX,
    innerC,
    targetX,
    targetC,
    magOptions1,
    magOptions2,
    initSign1,
    initMagIdx1,
    initSign2,
    initMagIdx2,
  };
}

function buildFactorPuzzle(
  orderNumber: number,
  origX: Rat,
  origC: Rat,
  targetGcf: Rat,
  candidateMagnitudes: Rat[],
  preferNegative = false
): FactorPuzzle {
  const cands = uniqueSortedMags([rat(1, 1), targetGcf, ...candidateMagnitudes]);
  return {
    id: `fac_${orderNumber}`,
    type: 'factor',
    orderNumber,
    label: formatLinearExpr(origX, origC),
    origX,
    origC,
    targetGcf: ratAbs(targetGcf),
    preferNegative,
    candidateMagnitudes: cands,
    initMagIdx: 0, // Starts at 1 (uncompressed)
  };
}

/** Curated Grade 7 Linear Expressions Curriculum (12 progressive orders) */
interface RawExpandSpec {
  type: 'expand';
  m: Rat;
  ix: Rat;
  ic: Rat;
}

interface RawFactorSpec {
  type: 'factor';
  ox: Rat;
  oc: Rat;
  gcf: Rat;
  cands: Rat[];
  preferNeg?: boolean;
}

type RawSpec = RawExpandSpec | RawFactorSpec;

const CURRICULUM: RawSpec[] = [
  // 1. Clean positive distribution warm-up
  { type: 'expand', m: rat(3), ix: rat(2), ic: rat(4) },
  // 2. Classic negative multiplier with sign flip: -3(2x - 5) -> -6x + 15
  { type: 'expand', m: rat(-3), ix: rat(2), ic: rat(-5) },
  // 3. Classic integer GCF factoring: 12x - 18 -> 6(2x - 3)
  { type: 'factor', ox: rat(12), oc: rat(-18), gcf: rat(6), cands: [rat(2), rat(3), rat(6), rat(9)] },
  // 4. Negative times negative x-term: -4(-2x + 3) -> 8x - 12
  { type: 'expand', m: rat(-4), ix: rat(-2), ic: rat(3) },
  // 5. Positive fractional multiplier: 1/2(4x - 6) -> 2x - 3
  { type: 'expand', m: rat(1, 2), ix: rat(4), ic: rat(-6) },
  // 6. Negative leading term GCF: -8x + 12 -> -4(2x - 3) or 4(-2x + 3)
  { type: 'factor', ox: rat(-8), oc: rat(12), gcf: rat(4), cands: [rat(2), rat(4), rat(6), rat(8)], preferNeg: true },
  // 7. Negative fractional multiplier: -2/3(6x + 9) -> -4x - 6
  { type: 'expand', m: rat(-2, 3), ix: rat(6), ic: rat(9) },
  // 8. Fractional GCF extraction: 1/2 x - 3/2 -> 1/2(x - 3)
  { type: 'factor', ox: rat(1, 2), oc: rat(-3, 2), gcf: rat(1, 2), cands: [rat(1, 2), rat(1), rat(3, 2), rat(3)] },
  // 9. Negative quarter fraction with double flip: -1/4(8x - 12) -> -2x + 3
  { type: 'expand', m: rat(-1, 4), ix: rat(8), ic: rat(-12) },
  // 10. Mixed rational GCF: 3/2 x - 3 -> 3/2(x - 2)
  { type: 'factor', ox: rat(3, 2), oc: rat(-3), gcf: rat(3, 2), cands: [rat(1, 2), rat(1), rat(3, 2), rat(3)] },
  // 11. Improper rational multiplier: -3/2(4x - 6) -> -6x + 9
  { type: 'expand', m: rat(-3, 2), ix: rat(4), ic: rat(-6) },
  // 12. Larger integer GCF: 18x - 24 -> 6(3x - 4)
  { type: 'factor', ox: rat(18), oc: rat(-24), gcf: rat(6), cands: [rat(2), rat(3), rat(6), rat(8), rat(12)] },
];

export function getPuzzleForOrder(orderNumber: number, mode: ShiftMode): Puzzle {
  // Filter curriculum if player selected expand-only or factor-only
  const pool =
    mode === 'mixed'
      ? CURRICULUM
      : CURRICULUM.filter((spec) => spec.type === mode);

  if (orderNumber <= pool.length) {
    const spec = pool[orderNumber - 1];
    if (spec.type === 'expand') {
      return buildExpandPuzzle(orderNumber, spec.m, spec.ix, spec.ic);
    }
    return buildFactorPuzzle(orderNumber, spec.ox, spec.oc, spec.gcf, spec.cands, Boolean(spec.preferNeg));
  }

  // Deterministic endless generator for orders beyond curriculum
  const seed = orderNumber * 2654435761;
  const pick = (arr: number[], offset: number) => arr[Math.abs(seed + offset * 97) % arr.length];
  const wantExpand =
    mode === 'expand' ? true : mode === 'factor' ? false : orderNumber % 2 === 1;

  if (wantExpand) {
    const mults: Rat[] = [
      rat(-3), rat(-4), rat(-5), rat(1, 2), rat(-1, 2), rat(2, 3), rat(-2, 3), rat(-3, 4), rat(3, 2),
    ];
    const m = mults[Math.abs(orderNumber * 7) % mults.length];
    const scale = m.d;
    const ix = rat(pick([1, 2, 3, -2, -3], 1) * scale);
    const ic = rat(pick([-3, -2, 2, 3, -4, 4], 2) * scale);
    return buildExpandPuzzle(orderNumber, m, ix, ic);
  } else {
    const gcfVal = pick([3, 4, 5, 6, 8], 3);
    let a = pick([2, 3, 4, 5], 4);
    let b = pick([-3, -5, 3, -7, 5], 5);
    while (gcd(a, b) !== 1) {
      b += b > 0 ? 1 : -1;
    }
    const leadNeg = orderNumber % 3 === 0 ? -1 : 1;
    const ox = rat(leadNeg * gcfVal * a);
    const oc = rat(gcfVal * b);
    const cands: Rat[] = [rat(2), rat(3), rat(gcfVal), rat(gcfVal * 2)];
    if (gcfVal % 2 === 0 && gcfVal > 2) cands.push(rat(gcfVal / 2));
    return buildFactorPuzzle(orderNumber, ox, oc, rat(gcfVal), cands, leadNeg < 0);
  }
}

/** Check whether a candidate extracted factor cleanly factors origX & origC to integers and is maximal */
export function evaluateFactorAttempt(
  puzzle: FactorPuzzle,
  extracted: Rat
): {
  valid: boolean;
  reason: 'ok' | 'unit' | 'not_divisible' | 'not_gcf';
  innerX: Rat;
  innerC: Rat;
} {
  const innerX = ratDiv(puzzle.origX, extracted);
  const innerC = ratDiv(puzzle.origC, extracted);
  const absExt = ratAbs(extracted);

  if (ratEq(absExt, rat(1))) {
    return { valid: false, reason: 'unit', innerX, innerC };
  }

  // Exact match to target GCF (either +gcf or -gcf is mathematically valid!)
  if (ratEq(absExt, puzzle.targetGcf)) {
    return { valid: true, reason: 'ok', innerX, innerC };
  }

  // Check if it divides cleanly into integers (a common factor, just not the greatest)
  if (ratIsInt(innerX) && ratIsInt(innerC)) {
    return { valid: false, reason: 'not_gcf', innerX, innerC };
  }

  return { valid: false, reason: 'not_divisible', innerX, innerC };
}
