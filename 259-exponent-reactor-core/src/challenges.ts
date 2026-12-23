import { Challenge, ExponentChallenge, PrimeChallenge, PrimeSlot, PrimeTerm } from './types';

export const ALLOWED_PRIMES = [2, 3, 5, 7] as const;

export const MIN_BASE = 1;
export const MAX_BASE = 10;
export const MIN_EXP = 0;
export const MAX_EXP = 6;

const STAGE1_EXPONENTS: Array<[number, number]> = [
  [2, 4], // 16 (classic 2^4 vs 2x4=8)
  [2, 3], // 8
  [3, 2], // 9
  [3, 3], // 27
  [5, 2], // 25
  [4, 2], // 16
  [2, 5], // 32
];

const STAGE2_EXPONENTS: Array<[number, number]> = [
  [3, 4], // 81
  [4, 3], // 64
  [5, 3], // 125
  [6, 2], // 36
  [7, 2], // 49
  [2, 6], // 64
  [10, 2], // 100
  [8, 2], // 64
];

const STAGE3_EXPONENTS: Array<[number, number]> = [
  [10, 3], // 1000
  [6, 3], // 216
  [3, 5], // 243
  [4, 4], // 256
  [7, 3], // 343
  [5, 4], // 625
  [9, 2], // 81
  [8, 3], // 512
  [9, 3], // 729
];

const PRIME_POOLS_2: PrimeTerm[][] = [
  [{ base: 2, exp: 2 }, { base: 3, exp: 3 }], // 2×2×3×3×3 = 108
  [{ base: 2, exp: 3 }, { base: 3, exp: 2 }], // 2×2×2×3×3 = 72
  [{ base: 2, exp: 2 }, { base: 5, exp: 2 }], // 2×2×5×5 = 100
  [{ base: 2, exp: 3 }, { base: 5, exp: 2 }], // 2×2×2×5×5 = 200
  [{ base: 3, exp: 2 }, { base: 5, exp: 2 }], // 3×3×5×5 = 225
  [{ base: 2, exp: 4 }, { base: 3, exp: 2 }], // 144
  [{ base: 2, exp: 2 }, { base: 7, exp: 2 }], // 196
  [{ base: 3, exp: 3 }, { base: 5, exp: 2 }], // 675
  [{ base: 2, exp: 3 }, { base: 7, exp: 2 }], // 392
];

const PRIME_POOLS_3: PrimeTerm[][] = [
  [{ base: 2, exp: 2 }, { base: 3, exp: 2 }, { base: 5, exp: 1 }], // 180
  [{ base: 2, exp: 3 }, { base: 3, exp: 1 }, { base: 5, exp: 2 }], // 600
  [{ base: 2, exp: 2 }, { base: 3, exp: 3 }, { base: 5, exp: 1 }], // 540
  [{ base: 2, exp: 1 }, { base: 3, exp: 2 }, { base: 7, exp: 2 }], // 882
  [{ base: 2, exp: 2 }, { base: 5, exp: 2 }, { base: 7, exp: 1 }], // 700
];

export function evalPower(base: number, exp: number): number {
  return Math.pow(base, exp);
}

export function toSuperscript(n: number): string {
  const map: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  return String(n)
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('');
}

export function formatExpanded(base: number, exp: number): string {
  if (exp === 0) return '1';
  if (exp === 1) return String(base);
  return Array(exp).fill(String(base)).join(' × ');
}

export function makeExponentChallenge(
  base: number,
  exp: number,
  allowExpOneOrZero = false
): ExponentChallenge {
  const target = evalPower(base, exp);
  const hintText = allowExpOneOrZero
    ? 'Any non-zero base to the 0 power equals 1'
    : 'Dial Base ^ Exponent';
  return {
    mode: 'exponent',
    target,
    allowExpOneOrZero,
    hintText,
    canonicalBase: base,
    canonicalExp: exp,
  };
}

export function makePrimeChallenge(terms: PrimeTerm[]): PrimeChallenge {
  const factors: number[] = [];
  let product = 1;
  for (const t of terms) {
    for (let i = 0; i < t.exp; i++) {
      factors.push(t.base);
      product *= t.base;
    }
  }
  return {
    mode: 'prime',
    factors,
    terms: terms.map((t) => ({ ...t })),
    product,
    slotCount: terms.length,
  };
}

export function generateChallenge(
  checksCleared: number,
  prevTarget: number
): Challenge {
  // First check is always the signature 2^4 = 16 lesson!
  if (checksCleared === 0) {
    return makeExponentChallenge(2, 4, false);
  }
  // Second check is another quick exponent check (e.g. 3^3 = 27)
  if (checksCleared === 1) {
    return makeExponentChallenge(3, 3, false);
  }
  // Third check introduces Prime-Factorization Compression!
  if (checksCleared === 2) {
    return makePrimeChallenge([
      { base: 2, exp: 2 },
      { base: 3, exp: 3 },
    ]);
  }

  const stage = Math.floor(checksCleared / 3) + 1;
  // Alternate between exponent and prime compression (~45% prime from stage 2+)
  const wantPrime = checksCleared % 2 === 0;

  if (wantPrime) {
    const pool = stage >= 4 && checksCleared % 4 === 0 ? PRIME_POOLS_3 : PRIME_POOLS_2;
    for (let attempt = 0; attempt < 8; attempt++) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const ch = makePrimeChallenge(pick);
      if (ch.product !== prevTarget) return ch;
    }
    return makePrimeChallenge(pool[0]);
  }

  // Occasional zero-exponent check in stage 3+
  if (stage >= 3 && checksCleared % 7 === 0 && prevTarget !== 1) {
    return makeExponentChallenge(5, 0, true);
  }

  const pool =
    stage <= 1
      ? STAGE1_EXPONENTS
      : stage === 2
      ? STAGE2_EXPONENTS
      : [...STAGE2_EXPONENTS, ...STAGE3_EXPONENTS];

  for (let attempt = 0; attempt < 10; attempt++) {
    const [b, e] = pool[Math.floor(Math.random() * pool.length)];
    if (evalPower(b, e) !== prevTarget) {
      return makeExponentChallenge(b, e, false);
    }
  }
  const [b, e] = pool[0];
  return makeExponentChallenge(b, e, false);
}

export interface ExponentCheckResult {
  status: 'correct' | 'mult_trap' | 'exp_one_hint' | 'too_low' | 'too_high';
  message: string;
}

export function evaluateExponentSubmission(
  challenge: ExponentChallenge,
  base: number,
  exp: number
): ExponentCheckResult {
  const actual = evalPower(base, exp);
  const multValue = base * exp;

  // Check if player fell for the simple multiplication trap (base * exp === target)
  // while actual !== target (e.g. target=8, player submits 2^4 because 2x4=8, or target=9, submits 3^3)
  if (actual !== challenge.target && multValue === challenge.target && exp >= 2) {
    return {
      status: 'mult_trap',
      message: `TURBINE STALL! ${base}${toSuperscript(exp)} = ${formatExpanded(base, exp)} = ${actual}, not ${base} × ${exp} = ${multValue}!`,
    };
  }

  if (actual === challenge.target) {
    if (!challenge.allowExpOneOrZero && exp === 1 && challenge.target > 1) {
      return {
        status: 'exp_one_hint',
        message: `AMPLIFY WITH EXPONENT ≥ 2 (don't just use ${base}¹ = ${base})`,
      };
    }
    return {
      status: 'correct',
      message: `RESONANCE LOCKED! ${base}${toSuperscript(exp)} = ${actual} MW`,
    };
  }

  if (actual < challenge.target) {
    return {
      status: 'too_low',
      message: `OUTPUT ${base}${toSuperscript(exp)} = ${actual} MW — TOO LOW (Need ${challenge.target} MW)`,
    };
  }
  return {
    status: 'too_high',
    message: `OUTPUT ${base}${toSuperscript(exp)} = ${actual} MW — TOO HIGH (Need ${challenge.target} MW)`,
  };
}

export interface PrimeCheckResult {
  status: 'correct' | 'mult_trap' | 'wrong';
  message: string;
}

export function evaluatePrimeSubmission(
  challenge: PrimeChallenge,
  slots: PrimeSlot[]
): PrimeCheckResult {
  // Build target map: base -> exp
  const targetMap = new Map<number, number>();
  for (const t of challenge.terms) {
    targetMap.set(t.base, (targetMap.get(t.base) ?? 0) + t.exp);
  }

  // Build player map: base -> exp (combining duplicate bases if any)
  const playerMap = new Map<number, number>();
  let playerProduct = 1;
  for (const s of slots) {
    playerMap.set(s.base, (playerMap.get(s.base) ?? 0) + s.exp);
    playerProduct *= evalPower(s.base, s.exp);
  }

  // Exact factor exponent match (order-independent)
  if (playerMap.size === targetMap.size) {
    let allMatch = true;
    for (const [b, e] of targetMap.entries()) {
      if (playerMap.get(b) !== e) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      const expr = challenge.terms
        .map((t) => `${t.base}${toSuperscript(t.exp)}`)
        .join(' × ');
      return {
        status: 'correct',
        message: `STREAM COMPRESSED! ${expr} = ${challenge.product}`,
      };
    }
  }

  // Detect if player set exponent equal to the sum/product of factors instead of count
  for (const s of slots) {
    const targetExp = targetMap.get(s.base);
    if (targetExp && s.exp === s.base * targetExp) {
      return {
        status: 'mult_trap',
        message: `TURBINE STALL! Count how many ${s.base}s appear (${targetExp}), don't multiply ${s.base}×${targetExp}!`,
      };
    }
  }

  // Give specific helpful feedback
  for (const [b, e] of targetMap.entries()) {
    const got = playerMap.get(b) ?? 0;
    if (got === 0) {
      return {
        status: 'wrong',
        message: `MISSING PRIME BASE ${b} — check each factor in the stream!`,
      };
    }
    if (got !== e) {
      return {
        status: 'wrong',
        message: `COUNT PRIME ${b} AGAIN — stream has ${e} factor${e > 1 ? 's' : ''} of ${b}, not ${got}`,
      };
    }
  }

  return {
    status: 'wrong',
    message: `STREAM MISMATCH (${playerProduct} ≠ ${challenge.product}) — check prime bases & exponents`,
  };
}
