import type { AngleProblem, AngleRule, LinearExpr } from '../types';

function formatLinearExpr(coeff: number, constant: number): string {
  if (coeff === 0) {
    return `${constant}°`;
  }
  const xPart = coeff === 1 ? 'x' : `${coeff}x`;
  if (constant === 0) {
    return `${xPart}°`;
  }
  if (constant > 0) {
    return `${xPart} + ${constant}°`;
  }
  return `${xPart} - ${Math.abs(constant)}°`;
}

function makeExpr(coeff: number, constant: number): LinearExpr {
  return {
    coeff,
    constant,
    text: formatLinearExpr(coeff, constant),
  };
}

function exprBare(e: LinearExpr): string {
  return e.text.replace(/°/g, '');
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a Grade 7 algebraic angle-pair problem with guaranteed:
 * - Clean positive integer solution x
 * - Realistic positive integer angle measures (15°..165°, or 15°..75° for complementary)
 * - Clean human-friendly coefficients and constants
 */
export function generateAngleProblem(
  rule: AngleRule,
  difficulty: 1 | 2 | 3 | 4,
  rng: () => number = Math.random
): AngleProblem {
  for (let attempt = 0; attempt < 80; attempt++) {
    const candidate = tryGenerate(rule, difficulty, rng);
    if (candidate) return candidate;
  }

  // Deterministic fallback guaranteed valid
  if (rule === 'vertical') {
    return buildProblem('vertical', null, makeExpr(3, 15), makeExpr(2, 40), 25, 90, 90, 'A');
  }
  if (rule === 'complementary') {
    return buildProblem('complementary', 90, makeExpr(3, 5), makeExpr(2, 10), 15, 50, 40, 'A');
  }
  if (rule === 'adjacent') {
    return buildProblem('adjacent', 120, makeExpr(3, 10), makeExpr(2, 10), 20, 70, 50, 'A');
  }
  return buildProblem('supplementary', 180, makeExpr(3, 15), makeExpr(2, -10), 35, 120, 60, 'A');
}

function tryGenerate(
  rule: AngleRule,
  difficulty: 1 | 2 | 3 | 4,
  rng: () => number
): AngleProblem | null {
  const twoSided = difficulty >= 2 || rng() < 0.55;

  if (rule === 'vertical') {
    const x = randInt(5, difficulty >= 3 ? 28 : 20, rng);
    const angle = randInt(32, 142, rng);
    const aCoeff = randInt(2, difficulty >= 3 ? 6 : 4, rng);
    const aConst = angle - aCoeff * x;
    if (Math.abs(aConst) > 45) return null;

    let bCoeff = 0;
    let bConst = angle;
    if (twoSided) {
      const diffs = difficulty >= 3 ? [1, 2, 3] : [1, 2];
      const delta = pick(diffs, rng) * (rng() < 0.5 ? 1 : -1);
      bCoeff = aCoeff + delta;
      if (bCoeff < 1 || bCoeff > 7 || bCoeff === aCoeff) return null;
      bConst = angle - bCoeff * x;
      if (Math.abs(bConst) > 50) return null;
    }

    const targetSlot: 'A' | 'B' = rng() < 0.55 ? 'A' : 'B';
    return buildProblem(
      'vertical',
      null,
      makeExpr(aCoeff, aConst),
      makeExpr(bCoeff, bConst),
      x,
      angle,
      angle,
      targetSlot
    );
  }

  // Sum-based rules: complementary (90), supplementary (180), adjacent (T)
  const total =
    rule === 'complementary'
      ? 90
      : rule === 'supplementary'
        ? 180
        : pick([110, 120, 125, 130, 135, 140, 150, 160], rng);

  const minAngle = rule === 'complementary' ? 18 : 25;
  const maxAngle = total - minAngle;
  const angleA = randInt(minAngle, maxAngle, rng);
  const angleB = total - angleA;

  // Avoid trivial 45/45 or 90/90 too often so diagrams look asymmetric and informative
  if (Math.abs(angleA - angleB) < 8) return null;

  const x = randInt(4, difficulty >= 3 ? 26 : 18, rng);
  const aCoeff = randInt(1, difficulty >= 3 ? 5 : 3, rng);
  const aConst = angleA - aCoeff * x;
  if (Math.abs(aConst) > 40) return null;

  let bCoeff = 0;
  let bConst = angleB;
  if (twoSided) {
    bCoeff = randInt(1, difficulty >= 3 ? 5 : 3, rng);
    bConst = angleB - bCoeff * x;
    if (Math.abs(bConst) > 40) return null;
  }

  // Ensure combined coefficient isn't absurd and constants are clean
  if (aCoeff === 0 && bCoeff === 0) return null;
  if (aCoeff === 1 && aConst === 0 && bCoeff === 0) return null; // Too trivial (x + 50 = 90)

  const targetSlot: 'A' | 'B' = bCoeff > 0 && rng() < 0.45 ? 'B' : 'A';
  return buildProblem(
    rule,
    total,
    makeExpr(aCoeff, aConst),
    makeExpr(bCoeff, bConst),
    x,
    angleA,
    angleB,
    targetSlot
  );
}

function buildProblem(
  rule: AngleRule,
  totalDegrees: number | null,
  exprA: LinearExpr,
  exprB: LinearExpr,
  xSolution: number,
  angleA: number,
  angleB: number,
  targetSlot: 'A' | 'B'
): AngleProblem {
  const aStr = exprBare(exprA);
  const bStr = exprBare(exprB);
  let equationText = '';
  let hintText = '';

  if (rule === 'vertical') {
    equationText = `${aStr} = ${bStr}`;
    hintText = 'Opposite angles across intersecting ribs are vertical and equal (A = B).';
  } else if (rule === 'complementary') {
    equationText = `(${aStr}) + (${bStr}) = 90`;
    hintText = 'The square corner marks a 90° right angle — these complementary angles sum to 90°.';
  } else if (rule === 'supplementary') {
    equationText = `(${aStr}) + (${bStr}) = 180`;
    hintText = 'These angles sit on a straight steel rib — supplementary angles sum to 180°.';
  } else {
    equationText = `(${aStr}) + (${bStr}) = ${totalDegrees}`;
    hintText = `Both adjacent angles sit inside the marked ${totalDegrees}° span — they sum to ${totalDegrees}°.`;
  }

  return {
    rule,
    totalDegrees,
    exprA,
    exprB,
    xSolution,
    angleA,
    angleB,
    targetSlot,
    targetDegrees: targetSlot === 'A' ? angleA : angleB,
    equationText,
    hintText,
  };
}
