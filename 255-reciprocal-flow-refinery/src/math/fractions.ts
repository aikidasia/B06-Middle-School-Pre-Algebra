import type { BatchProblem, Fraction, MixedNumber } from '../types';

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

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export function simplify(f: Fraction): Fraction {
  const g = gcd(f.num, f.den);
  return { num: f.num / g, den: f.den / g };
}

export function fractionsEqual(a: Fraction, b: Fraction): boolean {
  return a.num * b.den === b.num * a.den;
}

export function divideFractions(dividend: Fraction, divisor: Fraction): {
  raw: Fraction;
  simplified: Fraction;
} {
  const raw: Fraction = {
    num: dividend.num * divisor.den,
    den: dividend.den * divisor.num,
  };
  return { raw, simplified: simplify(raw) };
}

export function isCommonMultiple(candidate: number, denA: number, denB: number): boolean {
  return candidate >= 2 && candidate % denA === 0 && candidate % denB === 0;
}

export function toMixedNumber(f: Fraction): MixedNumber {
  const s = simplify(f);
  const whole = Math.floor(s.num / s.den);
  const remNum = s.num % s.den;
  return { whole, remNum, remDen: s.den };
}

export function formatMixedText(f: Fraction): string {
  const m = toMixedNumber(f);
  if (m.remNum === 0) return `${m.whole}`;
  if (m.whole === 0) return `${m.remNum}/${m.remDen}`;
  return `${m.whole} ${m.remNum}/${m.remDen}`;
}

export function fractionValue(f: Fraction): number {
  return f.den > 0 ? f.num / f.den : 0;
}

interface RawBatchSpec {
  dividend: Fraction;
  divisor: Fraction;
  tier: number;
}

// Curated progression: Batch 1 is approachable, Batch 2 is the iconic 3/4 ÷ 2/5,
// Batch 3 introduces Cold Syrup, then escalates through Grade 6 denominators.
const CURATED_BATCHES: RawBatchSpec[] = [
  { dividend: { num: 3, den: 4 }, divisor: { num: 1, den: 2 }, tier: 1 }, // 3/2 = 1 1/2 (LCM 4)
  { dividend: { num: 3, den: 4 }, divisor: { num: 2, den: 5 }, tier: 1 }, // 15/8 = 1 7/8 (LCM 20)
  { dividend: { num: 5, den: 6 }, divisor: { num: 1, den: 3 }, tier: 2 }, // 5/2 = 2 1/2 (LCM 6, Cold Syrup!)
  { dividend: { num: 2, den: 3 }, divisor: { num: 1, den: 4 }, tier: 2 }, // 8/3 = 2 2/3 (LCM 12)
  { dividend: { num: 4, den: 5 }, divisor: { num: 1, den: 2 }, tier: 2 }, // 8/5 = 1 3/5 (LCM 10)
  { dividend: { num: 7, den: 8 }, divisor: { num: 1, den: 3 }, tier: 3 }, // 21/8 = 2 5/8 (LCM 24, Cold Syrup!)
  { dividend: { num: 5, den: 6 }, divisor: { num: 2, den: 5 }, tier: 3 }, // 25/12 = 2 1/12 (LCM 30)
  { dividend: { num: 7, den: 10 }, divisor: { num: 1, den: 4 }, tier: 3 }, // 14/5 = 2 4/5 (LCM 20)
  { dividend: { num: 11, den: 12 }, divisor: { num: 3, den: 8 }, tier: 4 }, // 22/9 = 2 4/9 (LCM 24, Cold Syrup!)
  { dividend: { num: 5, den: 8 }, divisor: { num: 2, den: 7 }, tier: 4 }, // 35/16 = 2 3/16 (LCM 56 -> let's keep LCM <= 36!)
];

// Keep curated batch 10 clean with LCM <= 36 for crisp laser ticks
CURATED_BATCHES[9] = { dividend: { num: 5, den: 8 }, divisor: { num: 3, den: 10 }, tier: 4 }; // 25/12 = 2 1/12 (LCM 40 -> let's use 5/9 ÷ 1/4 = 20/9, LCM 36)
CURATED_BATCHES[9] = { dividend: { num: 5, den: 9 }, divisor: { num: 1, den: 4 }, tier: 4 }; // 20/9 = 2 2/9 (LCM 36)

const EXTRA_POOL: RawBatchSpec[] = [
  { dividend: { num: 3, den: 5 }, divisor: { num: 1, den: 4 }, tier: 4 },
  { dividend: { num: 7, den: 8 }, divisor: { num: 2, den: 5 }, tier: 4 },
  { dividend: { num: 5, den: 6 }, divisor: { num: 3, den: 8 }, tier: 4 },
  { dividend: { num: 9, den: 10 }, divisor: { num: 2, den: 5 }, tier: 4 },
  { dividend: { num: 7, den: 12 }, divisor: { num: 1, den: 4 }, tier: 4 },
  { dividend: { num: 4, den: 5 }, divisor: { num: 3, den: 10 }, tier: 4 },
  { dividend: { num: 7, den: 9 }, divisor: { num: 1, den: 3 }, tier: 4 },
  { dividend: { num: 5, den: 8 }, divisor: { num: 1, den: 6 }, tier: 4 },
  { dividend: { num: 11, den: 12 }, divisor: { num: 1, den: 3 }, tier: 4 },
  { dividend: { num: 2, den: 3 }, divisor: { num: 2, den: 9 }, tier: 4 },
];

export function createBatchProblem(batchNumber: number): BatchProblem {
  const index = Math.max(0, batchNumber - 1);
  const spec =
    index < CURATED_BATCHES.length
      ? CURATED_BATCHES[index]
      : EXTRA_POOL[(index - CURATED_BATCHES.length) % EXTRA_POOL.length];

  const { raw, simplified } = divideFractions(spec.dividend, spec.divisor);
  const common = lcm(spec.dividend.den, spec.divisor.den);
  // Every 3rd batch (3, 6, 9, ...) is a sluggish Cold Syrup Batch
  const isColdSyrup = batchNumber >= 3 && batchNumber % 3 === 0;

  return {
    batchNumber,
    dividend: { ...spec.dividend },
    divisor: { ...spec.divisor },
    lcmDen: common,
    exactQuotient: simplified,
    rawProduct: raw,
    isColdSyrup,
    tier: spec.tier,
  };
}

export const VALVE_UPGRADE_LEVELS = [
  { level: 1, flowMultiplier: 1.0, cost: 0 },
  { level: 2, flowMultiplier: 1.45, cost: 40 },
  { level: 3, flowMultiplier: 1.95, cost: 75 },
  { level: 4, flowMultiplier: 2.55, cost: 120 },
  { level: 5, flowMultiplier: 3.3, cost: 180 },
] as const;

export function getValveUpgradeInfo(level: number) {
  const clamped = Math.max(1, Math.min(VALVE_UPGRADE_LEVELS.length, level));
  const current = VALVE_UPGRADE_LEVELS[clamped - 1];
  const next = VALVE_UPGRADE_LEVELS[clamped] ?? null;
  return {
    level: current.level,
    maxLevel: VALVE_UPGRADE_LEVELS.length,
    flowMultiplier: current.flowMultiplier,
    nextCost: next ? next.cost : null,
  };
}
