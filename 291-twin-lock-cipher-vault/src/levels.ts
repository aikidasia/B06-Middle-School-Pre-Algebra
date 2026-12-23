import type {
  BackSubState,
  IsolatedExpression,
  LinearEquation,
  ReducedEquation,
  VariableName,
  VaultLevel,
} from './types';

export const VAULT_LEVELS: VaultLevel[] = [
  {
    id: 1,
    roman: 'I',
    name: 'THE VESTIBULE',
    subtitle: 'Pre-isolated cipher — ideal for Substitution or simple Elimination',
    // y = 2x + 1  => -2x + 1y = 1
    eqA: { a: -2, b: 1, c: 1, preIsolated: 'y' },
    // 3x + y = 11
    eqB: { a: 3, b: 1, c: 11 },
    solX: 2,
    solY: 5,
    timeLimit: 120,
    surgeInterval: 0,
    recommended: 'substitution',
  },
  {
    id: 2,
    roman: 'II',
    name: 'BRASS MERIDIAN',
    subtitle: 'Opposite y-coefficients aligned — watch for Voltage Surges',
    // 2x + y = 7
    eqA: { a: 2, b: 1, c: 7 },
    // 3x - y = 8
    eqB: { a: 3, b: -1, c: 8 },
    solX: 3,
    solY: 1,
    timeLimit: 115,
    surgeInterval: 22,
    recommended: 'elimination',
  },
  {
    id: 3,
    roman: 'III',
    name: 'CLOCKWORK CISTERN',
    subtitle: 'Scale a row or isolate x to break the inner lock',
    // x + 2y = 10
    eqA: { a: 1, b: 2, c: 10 },
    // 3x + 4y = 22
    eqB: { a: 3, b: 4, c: 22 },
    solX: 2,
    solY: 4,
    timeLimit: 110,
    surgeInterval: 20,
    recommended: 'elimination',
  },
  {
    id: 4,
    roman: 'IV',
    name: 'GILDED DYNAMO',
    subtitle: 'Negative coefficients & voltage surges test your precision',
    // 2x + 3y = 13
    eqA: { a: 2, b: 3, c: 13 },
    // 4x - y = 5
    eqB: { a: 4, b: -1, c: 5 },
    solX: 2,
    solY: 3,
    timeLimit: 110,
    surgeInterval: 18,
    recommended: 'elimination',
  },
  {
    id: 5,
    roman: 'V',
    name: 'OBSIDIAN SANCTUM',
    subtitle: 'Scale both rows to annihilate a variable cleanly',
    // 3x + 2y = 4
    eqA: { a: 3, b: 2, c: 4 },
    // 2x + 5y = -1
    eqB: { a: 2, b: 5, c: -1 },
    solX: 2,
    solY: -1,
    timeLimit: 115,
    surgeInterval: 18,
    recommended: 'elimination',
  },
  {
    id: 6,
    roman: 'VI',
    name: 'THE MASTER CIPHER',
    subtitle: 'Dual-row scaling under high-voltage vault pressure',
    // 4x - 3y = 17
    eqA: { a: 4, b: -3, c: 17 },
    // 3x + 2y = 0
    eqB: { a: 3, b: 2, c: 0 },
    solX: 2,
    solY: -3,
    timeLimit: 120,
    surgeInterval: 17,
    recommended: 'elimination',
  },
];

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function equationGcd(eq: LinearEquation): number {
  return gcd(gcd(eq.a, eq.b), eq.c);
}

export function scaleEquation(eq: LinearEquation, mult: number): LinearEquation {
  return {
    a: eq.a * mult,
    b: eq.b * mult,
    c: eq.c * mult,
    preIsolated: mult === 1 ? eq.preIsolated : undefined,
  };
}

export function formatTerm(coeff: number, variable: string, isFirst: boolean): string {
  if (coeff === 0) return '';
  const abs = Math.abs(coeff);
  const coeffStr = abs === 1 ? '' : String(abs);
  if (isFirst) {
    return coeff < 0 ? `-${coeffStr}${variable}` : `${coeffStr}${variable}`;
  }
  return coeff < 0 ? ` - ${coeffStr}${variable}` : ` + ${coeffStr}${variable}`;
}

export function formatExpression(coeffOther: number, otherVar: VariableName, constant: number): string {
  let out = '';
  if (coeffOther !== 0) {
    out += formatTerm(coeffOther, otherVar, true);
    if (constant > 0) out += ` + ${constant}`;
    else if (constant < 0) out += ` - ${Math.abs(constant)}`;
  } else {
    out = String(constant);
  }
  return out;
}

export function formatStandardEq(eq: LinearEquation): string {
  let lhs = '';
  if (eq.a !== 0) {
    lhs += formatTerm(eq.a, 'x', true);
  }
  if (eq.b !== 0) {
    lhs += formatTerm(eq.b, 'y', lhs.length === 0);
  }
  if (lhs.length === 0) lhs = '0';
  return `${lhs} = ${eq.c}`;
}

/**
 * Checks if `variable` can be cleanly isolated in `eq` with integer coefficients.
 * From a*x + b*y = c:
 *   x = (-b/a)*y + (c/a)
 *   y = (-a/b)*x + (c/b)
 */
export function tryIsolateVariable(
  eq: LinearEquation,
  sourceRow: 'A' | 'B',
  variable: VariableName
): IsolatedExpression | null {
  const denom = variable === 'x' ? eq.a : eq.b;
  if (denom === 0) return null;
  const otherCoeff = variable === 'x' ? eq.b : eq.a;
  const otherVar: VariableName = variable === 'x' ? 'y' : 'x';

  if ((-otherCoeff) % denom !== 0 || eq.c % denom !== 0) {
    return null;
  }

  const coeffOther = (-otherCoeff) / denom;
  const constant = eq.c / denom;
  const exprText = formatExpression(coeffOther, otherVar, constant);
  return {
    sourceRow,
    variable,
    otherVar,
    coeffOther,
    constant,
    exprText,
  };
}

export function formatDisplayEq(eq: LinearEquation, preferPreIsolated = false): string {
  if (preferPreIsolated && eq.preIsolated) {
    const iso = tryIsolateVariable(eq, 'A', eq.preIsolated);
    if (iso) return `${iso.variable} = ${iso.exprText}`;
  }
  return formatStandardEq(eq);
}

export function evaluateElimination(
  eqA: LinearEquation,
  multA: number,
  eqB: LinearEquation,
  multB: number
): { cancels: VariableName | null; reduced: ReducedEquation | null } {
  const sA = scaleEquation(eqA, multA);
  const sB = scaleEquation(eqB, multB);
  const sumA = sA.a + sB.a;
  const sumB = sA.b + sB.b;
  const sumC = sA.c + sB.c;

  if (sumA === 0 && sumB !== 0) {
    return {
      cancels: 'x',
      reduced: {
        variable: 'y',
        coeff: sumB,
        rhs: sumC,
        method: 'elimination',
      },
    };
  }
  if (sumB === 0 && sumA !== 0) {
    return {
      cancels: 'y',
      reduced: {
        variable: 'x',
        coeff: sumA,
        rhs: sumC,
        method: 'elimination',
      },
    };
  }
  return { cancels: null, reduced: null };
}

/**
 * Substitutes `iso` (e.g. y = coeffOther * x + constant) into `targetEq` (a*x + b*y = c).
 */
export function applySubstitution(
  iso: IsolatedExpression,
  targetEq: LinearEquation
): ReducedEquation {
  const subCoeff = iso.variable === 'x' ? targetEq.a : targetEq.b;
  const keepCoeff = iso.variable === 'x' ? targetEq.b : targetEq.a;
  const keepVar = iso.otherVar;

  // Expanded: keepCoeff * keepVar + subCoeff * (coeffOther * keepVar + constant) = targetEq.c
  const totalVarCoeff = keepCoeff + subCoeff * iso.coeffOther;
  const constTerm = subCoeff * iso.constant;
  const finalRhs = targetEq.c - constTerm;

  // Build readable expansion steps
  const keepPart = formatTerm(keepCoeff, keepVar, true);
  let subPart = '';
  const absSub = Math.abs(subCoeff);
  const subCoeffStr = absSub === 1 ? '' : String(absSub);
  if (keepPart) {
    subPart = subCoeff < 0 ? ` - ${subCoeffStr}(${iso.exprText})` : ` + ${subCoeffStr}(${iso.exprText})`;
  } else {
    subPart = subCoeff < 0 ? `-${subCoeffStr}(${iso.exprText})` : `${subCoeffStr}(${iso.exprText})`;
  }

  const step1 = `${keepPart}${subPart} = ${targetEq.c}`;
  const step2Lhs = `${formatTerm(totalVarCoeff, keepVar, true)}${
    constTerm > 0 ? ` + ${constTerm}` : constTerm < 0 ? ` - ${Math.abs(constTerm)}` : ''
  }`;
  const step2 = constTerm !== 0 ? `${step2Lhs} = ${targetEq.c}` : `${formatTerm(totalVarCoeff, keepVar, true)} = ${finalRhs}`;

  return {
    variable: keepVar,
    coeff: totalVarCoeff,
    rhs: finalRhs,
    expansionSteps: constTerm !== 0 ? [step1, step2] : [step1],
    method: 'substitution',
  };
}

export function buildBackSubState(
  eqA: LinearEquation,
  eqB: LinearEquation,
  knownVar: VariableName,
  knownVal: number
): BackSubState {
  const targetVar: VariableName = knownVar === 'x' ? 'y' : 'x';
  // Prefer the equation where the target variable has the smallest |coeff| (especially 1 or -1)
  const coeffA = Math.abs(targetVar === 'x' ? eqA.a : eqA.b);
  const coeffB = Math.abs(targetVar === 'x' ? eqB.a : eqB.b);
  const useA = coeffA > 0 && (coeffB === 0 || coeffA <= coeffB);
  const eq = useA ? eqA : eqB;
  const sourceRow: 'A' | 'B' = useA ? 'A' : 'B';

  const knownCoeff = knownVar === 'x' ? eq.a : eq.b;
  const targetCoeff = targetVar === 'x' ? eq.a : eq.b;
  const product = knownCoeff * knownVal;
  const targetRhs = eq.c - product;

  // Format substitutedText nicely
  let substitutedText = '';
  if (knownVar === 'x') {
    const xPart = knownCoeff === 1 ? `(${knownVal})` : knownCoeff === -1 ? `-(${knownVal})` : `${knownCoeff}(${knownVal})`;
    const yPart = formatTerm(eq.b, 'y', false);
    substitutedText = `${xPart}${yPart} = ${eq.c}`;
  } else {
    const xPart = formatTerm(eq.a, 'x', true);
    const absB = Math.abs(eq.b);
    const bStr = absB === 1 ? '' : String(absB);
    const yPart = eq.b < 0 ? ` - ${bStr}(${knownVal})` : ` + ${bStr}(${knownVal})`;
    substitutedText = `${xPart}${yPart} = ${eq.c}`;
  }

  const targetTermFirst = formatTerm(targetCoeff, targetVar, true);
  const targetTermSecond = formatTerm(targetCoeff, targetVar, false);
  const simplifiedText =
    product === 0
      ? `${targetTermFirst} = ${eq.c}`
      : knownVar === 'x'
      ? `${product}${targetTermSecond} = ${eq.c}`
      : `${targetTermFirst} ${product < 0 ? `- ${Math.abs(product)}` : `+ ${product}`} = ${eq.c}`;

  return {
    sourceRow,
    knownVar,
    knownVal,
    targetVar,
    targetCoeff,
    targetRhs,
    substitutedText,
    simplifiedText,
  };
}

export function formatSingleVarEq(coeff: number, variable: VariableName, rhs: number): string {
  return `${formatTerm(coeff, variable, true)} = ${rhs}`;
}
