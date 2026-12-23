import { RULE_BY_ID } from '../data/parts';
import type { EquationSpec, ExprNode, RuleStepResult, RuleType } from '../types';

const SUPERSCRIPTS: Record<string, string> = {
  '-': '⁻',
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

export function toSuperscript(n: number): string {
  return String(n)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join('');
}

export function formatExpr(node: ExprNode, parentPrecedence = 0): string {
  switch (node.kind) {
    case 'one':
      return '1';
    case 'pow':
      return node.exp === 1 ? node.base : `${node.base}${toSuperscript(node.exp)}`;
    case 'recip': {
      const innerStr =
        node.inner.kind === 'mul' || node.inner.kind === 'div'
          ? `(${formatExpr(node.inner, 0)})`
          : formatExpr(node.inner, 2);
      return `1 / ${innerStr}`;
    }
    case 'nested': {
      const innerStr = formatExpr(node.inner, 0);
      return `(${innerStr})${toSuperscript(node.exp)}`;
    }
    case 'mul': {
      const s = `${formatExpr(node.left, 1)} · ${formatExpr(node.right, 1)}`;
      return parentPrecedence > 1 ? `(${s})` : s;
    }
    case 'div': {
      const numStr = node.num.kind === 'mul' || node.num.kind === 'div'
        ? `(${formatExpr(node.num, 0)})`
        : formatExpr(node.num, 1);
      const denStr = node.den.kind === 'mul' || node.den.kind === 'div'
        ? `(${formatExpr(node.den, 0)})`
        : formatExpr(node.den, 2);
      const s = `${numStr} ÷ ${denStr}`;
      return parentPrecedence > 1 ? `(${s})` : s;
    }
  }
}

export function exprEquals(a: ExprNode, b: ExprNode): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'one':
      return true;
    case 'pow':
      return b.kind === 'pow' && a.base === b.base && a.exp === b.exp;
    case 'recip':
      return b.kind === 'recip' && exprEquals(a.inner, b.inner);
    case 'nested':
      return b.kind === 'nested' && a.exp === b.exp && exprEquals(a.inner, b.inner);
    case 'mul':
      return b.kind === 'mul' && exprEquals(a.left, b.left) && exprEquals(a.right, b.right);
    case 'div':
      return b.kind === 'div' && exprEquals(a.num, b.num) && exprEquals(a.den, b.den);
  }
}

export function evaluateNetExponent(node: ExprNode): number {
  switch (node.kind) {
    case 'one':
      return 0;
    case 'pow':
      return node.exp;
    case 'recip':
      return -evaluateNetExponent(node.inner);
    case 'nested':
      return evaluateNetExponent(node.inner) * node.exp;
    case 'mul':
      return evaluateNetExponent(node.left) + evaluateNetExponent(node.right);
    case 'div':
      return evaluateNetExponent(node.num) - evaluateNetExponent(node.den);
  }
}

export function canonicalTarget(base: string, netExp: number): ExprNode {
  if (netExp === 0) return { kind: 'one' };
  if (netExp < 0) return { kind: 'recip', inner: { kind: 'pow', base, exp: -netExp } };
  return { kind: 'pow', base, exp: netExp };
}

function tryPower(node: ExprNode): { next: ExprNode; math: string } | null {
  if (node.kind === 'nested') {
    if (node.inner.kind === 'pow') {
      const a = node.inner.exp;
      const b = node.exp;
      const prod = a * b;
      const next: ExprNode = { kind: 'pow', base: node.inner.base, exp: prod };
      return {
        next,
        math: `(${formatExpr(node.inner)})${toSuperscript(b)} → ${a} × ${b} = ${prod} → ${formatExpr(next)}`,
      };
    }
    const innerRes = tryPower(node.inner);
    if (innerRes) {
      return { next: { kind: 'nested', inner: innerRes.next, exp: node.exp }, math: innerRes.math };
    }
  }
  if (node.kind === 'mul') {
    const l = tryPower(node.left);
    if (l) return { next: { kind: 'mul', left: l.next, right: node.right }, math: l.math };
    const r = tryPower(node.right);
    if (r) return { next: { kind: 'mul', left: node.left, right: r.next }, math: r.math };
  }
  if (node.kind === 'div') {
    const n = tryPower(node.num);
    if (n) return { next: { kind: 'div', num: n.next, den: node.den }, math: n.math };
    const d = tryPower(node.den);
    if (d) return { next: { kind: 'div', num: node.num, den: d.next }, math: d.math };
  }
  if (node.kind === 'recip') {
    const inner = tryPower(node.inner);
    if (inner) return { next: { kind: 'recip', inner: inner.next }, math: inner.math };
  }
  return null;
}

function tryMerger(node: ExprNode): { next: ExprNode; math: string } | null {
  if (node.kind === 'mul') {
    if (node.left.kind === 'pow' && node.right.kind === 'pow' && node.left.base === node.right.base) {
      const a = node.left.exp;
      const b = node.right.exp;
      const sum = a + b;
      const next: ExprNode = { kind: 'pow', base: node.left.base, exp: sum };
      return {
        next,
        math: `${formatExpr(node.left)} · ${formatExpr(node.right)} → ${a} + (${b}) = ${sum} → ${formatExpr(next)}`,
      };
    }
    if (node.left.kind === 'one') {
      return { next: node.right, math: `1 · ${formatExpr(node.right)} → ${formatExpr(node.right)}` };
    }
    if (node.right.kind === 'one') {
      return { next: node.left, math: `${formatExpr(node.left)} · 1 → ${formatExpr(node.left)}` };
    }
    const l = tryMerger(node.left);
    if (l) return { next: { kind: 'mul', left: l.next, right: node.right }, math: l.math };
    const r = tryMerger(node.right);
    if (r) return { next: { kind: 'mul', left: node.left, right: r.next }, math: r.math };
  }
  if (node.kind === 'nested') {
    const inner = tryMerger(node.inner);
    if (inner) return { next: { kind: 'nested', inner: inner.next, exp: node.exp }, math: inner.math };
  }
  if (node.kind === 'div') {
    const n = tryMerger(node.num);
    if (n) return { next: { kind: 'div', num: n.next, den: node.den }, math: n.math };
    const d = tryMerger(node.den);
    if (d) return { next: { kind: 'div', num: node.num, den: d.next }, math: d.math };
  }
  if (node.kind === 'recip') {
    const inner = tryMerger(node.inner);
    if (inner) return { next: { kind: 'recip', inner: inner.next }, math: inner.math };
  }
  return null;
}

function trySplitter(node: ExprNode): { next: ExprNode; math: string } | null {
  if (node.kind === 'div') {
    if (node.num.kind === 'pow' && node.den.kind === 'pow' && node.num.base === node.den.base) {
      const a = node.num.exp;
      const b = node.den.exp;
      const diff = a - b;
      const next: ExprNode = { kind: 'pow', base: node.num.base, exp: diff };
      const bDisp = b < 0 ? `(${b})` : `${b}`;
      return {
        next,
        math: `${formatExpr(node.num)} ÷ ${formatExpr(node.den)} → ${a} − ${bDisp} = ${diff} → ${formatExpr(next)}`,
      };
    }
    if (node.den.kind === 'one') {
      return { next: node.num, math: `${formatExpr(node.num)} ÷ 1 → ${formatExpr(node.num)}` };
    }
    const n = trySplitter(node.num);
    if (n) return { next: { kind: 'div', num: n.next, den: node.den }, math: n.math };
    const d = trySplitter(node.den);
    if (d) return { next: { kind: 'div', num: node.num, den: d.next }, math: d.math };
  }
  if (node.kind === 'nested') {
    const inner = trySplitter(node.inner);
    if (inner) return { next: { kind: 'nested', inner: inner.next, exp: node.exp }, math: inner.math };
  }
  if (node.kind === 'mul') {
    const l = trySplitter(node.left);
    if (l) return { next: { kind: 'mul', left: l.next, right: node.right }, math: l.math };
    const r = trySplitter(node.right);
    if (r) return { next: { kind: 'mul', left: node.left, right: r.next }, math: r.math };
  }
  return null;
}

function tryInverter(node: ExprNode): { next: ExprNode; math: string } | null {
  // 1 / x^-a -> x^a
  if (node.kind === 'recip' && node.inner.kind === 'pow' && node.inner.exp < 0) {
    const pos = -node.inner.exp;
    const next: ExprNode = { kind: 'pow', base: node.inner.base, exp: pos };
    return {
      next,
      math: `1 / ${formatExpr(node.inner)} → flip across bar → ${formatExpr(next)}`,
    };
  }
  // Standalone x^-a -> 1 / x^a
  if (node.kind === 'pow' && node.exp < 0) {
    const pos = -node.exp;
    const next: ExprNode = { kind: 'recip', inner: { kind: 'pow', base: node.base, exp: pos } };
    return {
      next,
      math: `${formatExpr(node)} → flip across bar → ${formatExpr(next)}`,
    };
  }
  // A ÷ x^-b -> A · x^b (flip negative denominator across fraction bar)
  if (node.kind === 'div' && node.den.kind === 'pow' && node.den.exp < 0) {
    const flipped: ExprNode = { kind: 'pow', base: node.den.base, exp: -node.den.exp };
    const next: ExprNode = { kind: 'mul', left: node.num, right: flipped };
    return {
      next,
      math: `÷ ${formatExpr(node.den)} → flip across bar → · ${formatExpr(flipped)}`,
    };
  }
  return null;
}

function tryZero(node: ExprNode): { next: ExprNode; math: string } | null {
  if (node.kind === 'pow' && node.exp === 0) {
    return { next: { kind: 'one' }, math: `${node.base}⁰ → 1 (Zero Exponent Law)` };
  }
  if (node.kind === 'nested' && node.exp === 0) {
    return { next: { kind: 'one' }, math: `(${formatExpr(node.inner)})⁰ → 1 (Zero Exponent Law)` };
  }
  if (node.kind === 'mul') {
    const l = tryZero(node.left);
    if (l) return { next: { kind: 'mul', left: l.next, right: node.right }, math: l.math };
    const r = tryZero(node.right);
    if (r) return { next: { kind: 'mul', left: node.left, right: r.next }, math: r.math };
  }
  if (node.kind === 'div') {
    const n = tryZero(node.num);
    if (n) return { next: { kind: 'div', num: n.next, den: node.den }, math: n.math };
    const d = tryZero(node.den);
    if (d) return { next: { kind: 'div', num: node.num, den: d.next }, math: d.math };
  }
  if (node.kind === 'recip') {
    const inner = tryZero(node.inner);
    if (inner) return { next: { kind: 'one' }, math: `1 / ${formatExpr(node.inner)} → 1 / 1 = 1` };
  }
  return null;
}

export function getValidRules(node: ExprNode): RuleType[] {
  const valid: RuleType[] = [];
  if (tryPower(node)) valid.push('power');
  if (tryMerger(node)) valid.push('merger');
  if (trySplitter(node)) valid.push('splitter');
  if (tryInverter(node)) valid.push('inverter');
  if (tryZero(node)) valid.push('zero');
  return valid;
}

function repeatBase(base: string, count: number): string {
  const abs = Math.abs(count);
  if (abs === 0) return '1';
  if (abs <= 5) {
    return Array.from({ length: abs }, () => base).join('·');
  }
  return `${base}·${base}·…·${base} (${abs}×)`;
}

export function buildExpandedClue(node: ExprNode): string {
  if (node.kind === 'nested' && node.inner.kind === 'pow') {
    const b = node.inner.base;
    const a = node.inner.exp;
    const c = node.exp;
    if (c === 0) {
      return `(${formatExpr(node.inner)})⁰ = 1 (any nonzero expression raised to 0 equals 1).`;
    }
    if (a > 0 && c > 0 && c <= 4) {
      const group = `(${repeatBase(b, a)})`;
      const repeated = Array.from({ length: c }, () => group).join('·');
      return `${formatExpr(node)} = ${repeated} = ${a * c} factors of ${b} = ${b}${toSuperscript(a * c)}`;
    }
    return `${formatExpr(node)} multiplies the exponents: ${a} × ${c} = ${a * c} → ${b}${toSuperscript(a * c)}`;
  }
  if (node.kind === 'mul' && node.left.kind === 'pow' && node.right.kind === 'pow') {
    const b = node.left.base;
    const a = node.left.exp;
    const c = node.right.exp;
    if (a > 0 && c > 0) {
      return `${formatExpr(node)} = (${repeatBase(b, a)}) · (${repeatBase(b, c)}) = ${a + c} factors of ${b} = ${b}${toSuperscript(a + c)}`;
    }
    return `${formatExpr(node)} combines same-base factors: add exponents ${a} + (${c}) = ${a + c} → ${b}${toSuperscript(a + c)}`;
  }
  if (node.kind === 'div' && node.num.kind === 'pow' && node.den.kind === 'pow') {
    const b = node.num.base;
    const a = node.num.exp;
    const c = node.den.exp;
    if (a > 0 && c > 0 && a >= c) {
      return `${formatExpr(node)} = (${repeatBase(b, a)}) / (${repeatBase(b, c)}) → cancel ${c} factors → ${b}${toSuperscript(a - c)}`;
    }
    return `${formatExpr(node)} subtracts denominator exponent: ${a} − (${c}) = ${a - c} → ${b}${toSuperscript(a - c)}`;
  }
  if (node.kind === 'pow' && node.exp < 0) {
    const pos = -node.exp;
    return `${formatExpr(node)} = 1 / (${repeatBase(node.base, pos)}) = 1 / ${node.base}${toSuperscript(pos)}`;
  }
  if (node.kind === 'recip' && node.inner.kind === 'pow' && node.inner.exp < 0) {
    const pos = -node.inner.exp;
    return `${formatExpr(node)} flips negative power to numerator: ${node.inner.base}${toSuperscript(pos)} = ${repeatBase(node.inner.base, pos)}`;
  }
  if (node.kind === 'pow' && node.exp === 0) {
    return `${node.base}⁰ = ${node.base}² ÷ ${node.base}² = (${node.base}·${node.base}) / (${node.base}·${node.base}) = 1`;
  }
  // Recursive fallback: explain the first reducible sub-expression
  if (node.kind === 'mul') return `Start with sub-term: ${buildExpandedClue(node.left.kind === 'pow' ? node.right : node.left)}`;
  if (node.kind === 'div') return `Start with sub-term: ${buildExpandedClue(node.num.kind === 'pow' ? node.den : node.num)}`;
  if (node.kind === 'nested') return `Simplify inside first: ${buildExpandedClue(node.inner)}`;
  return `Expression ${formatExpr(node)} is already in simplest form.`;
}

export function applyRuleToExpr(node: ExprNode, rule: RuleType): RuleStepResult {
  let res: { next: ExprNode; math: string } | null = null;
  if (rule === 'power') res = tryPower(node);
  else if (rule === 'merger') res = tryMerger(node);
  else if (rule === 'splitter') res = trySplitter(node);
  else if (rule === 'inverter') res = tryInverter(node);
  else if (rule === 'zero') res = tryZero(node);

  if (res) {
    return {
      valid: true,
      rule,
      nextExpr: res.next,
      stepMath: res.math,
    };
  }

  const validRules = getValidRules(node);
  const recommended = validRules[0];
  const wrongSpec = RULE_BY_ID[rule];
  const recSpec = recommended ? RULE_BY_ID[recommended] : null;

  const mismatchHints: Record<RuleType, string> = {
    merger: 'Merger Gear adds exponents when multiplying two powers (xᵃ · xᵇ).',
    splitter: 'Splitter Gear subtracts exponents when dividing two powers (xᵃ ÷ xᵇ).',
    power: 'Power Gear multiplies exponents on a nested power like (xᵃ)ᵇ.',
    inverter: 'Inverter Gear flips a negative exponent across the fraction bar (x⁻ᵃ ↔ 1/xᵃ).',
    zero: 'Zero Stabilizer turns a zero-exponent term (x⁰) into 1.',
  };

  return {
    valid: false,
    rule,
    recommendedRule: recommended,
    overloadTitle: `${wrongSpec.name} GEAR OVERLOAD!`,
    overloadReason: `${mismatchHints[rule]}${recSpec ? ` Try ${recSpec.name} (${recSpec.lawName}).` : ''}`,
    expandedCorrection: buildExpandedClue(node),
  };
}

// Curated + procedural Grade 8 curriculum generator
const BASES = ['x', 'y', 'a', 'm', 'n', '2', '3', '5'];

function pick<T>(arr: T[], idxSeed: number): T {
  return arr[Math.abs(idxSeed) % arr.length];
}

function makeEquation(id: string, tier: number, base: string, initial: ExprNode): EquationSpec {
  const net = evaluateNetExponent(initial);
  const target = canonicalTarget(base, net);
  return {
    id,
    tier,
    base,
    initial,
    target,
    targetText: formatExpr(target),
  };
}

export function generateEquation(solvedCount: number): EquationSpec {
  // First 6 equations follow a clean handcrafted Grade 8 onboarding arc
  const handcrafted: Array<() => EquationSpec> = [
    () => makeEquation('eq_0', 1, 'x', { kind: 'mul', left: { kind: 'pow', base: 'x', exp: 3 }, right: { kind: 'pow', base: 'x', exp: 4 } }),
    () => makeEquation('eq_1', 1, 'x', { kind: 'div', num: { kind: 'pow', base: 'x', exp: 7 }, den: { kind: 'pow', base: 'x', exp: 2 } }),
    () => makeEquation('eq_2', 1, 'a', { kind: 'nested', inner: { kind: 'pow', base: 'a', exp: 3 }, exp: 4 }),
    () => makeEquation('eq_3', 2, 'x', { kind: 'pow', base: 'x', exp: -3 }),
    () => makeEquation('eq_4', 2, 'm', { kind: 'div', num: { kind: 'pow', base: 'm', exp: 5 }, den: { kind: 'pow', base: 'm', exp: 5 } }),
    () => makeEquation('eq_5', 3, 'x', {
      kind: 'div',
      num: { kind: 'nested', inner: { kind: 'pow', base: 'x', exp: 3 }, exp: 4 },
      den: { kind: 'pow', base: 'x', exp: -2 },
    }),
  ];

  if (solvedCount < handcrafted.length) {
    return handcrafted[solvedCount]();
  }

  const tier = solvedCount < 10 ? 2 : solvedCount < 16 ? 3 : 4;
  const seed = solvedCount * 37 + Math.floor(Math.random() * 997);
  const base = pick(BASES, seed);
  const r = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

  if (tier === 2) {
    const pattern = solvedCount % 5;
    if (pattern === 0) {
      const a = r(2, 6);
      const b = -r(1, 5);
      return makeEquation(`eq_${solvedCount}`, 2, base, {
        kind: 'mul',
        left: { kind: 'pow', base, exp: a },
        right: { kind: 'pow', base, exp: b },
      });
    }
    if (pattern === 1) {
      const a = r(2, 5);
      const b = -r(1, 4);
      return makeEquation(`eq_${solvedCount}`, 2, base, {
        kind: 'div',
        num: { kind: 'pow', base, exp: a },
        den: { kind: 'pow', base, exp: b },
      });
    }
    if (pattern === 2) {
      const a = -r(2, 4);
      const b = r(2, 3);
      return makeEquation(`eq_${solvedCount}`, 2, base, {
        kind: 'nested',
        inner: { kind: 'pow', base, exp: a },
        exp: b,
      });
    }
    if (pattern === 3) {
      const a = -r(2, 6);
      return makeEquation(`eq_${solvedCount}`, 2, base, {
        kind: 'recip',
        inner: { kind: 'pow', base, exp: a },
      });
    }
    const a = r(2, 6);
    return makeEquation(`eq_${solvedCount}`, 2, base, {
      kind: 'nested',
      inner: { kind: 'pow', base, exp: a },
      exp: 0,
    });
  }

  if (tier === 3) {
    const pattern = solvedCount % 4;
    if (pattern === 0) {
      const a = r(2, 4), b = r(2, 3), c = -r(1, 4);
      return makeEquation(`eq_${solvedCount}`, 3, base, {
        kind: 'div',
        num: { kind: 'nested', inner: { kind: 'pow', base, exp: a }, exp: b },
        den: { kind: 'pow', base, exp: c },
      });
    }
    if (pattern === 1) {
      const a = r(2, 4), b = r(2, 3), c = r(2, 5);
      return makeEquation(`eq_${solvedCount}`, 3, base, {
        kind: 'mul',
        left: { kind: 'nested', inner: { kind: 'pow', base, exp: a }, exp: b },
        right: { kind: 'pow', base, exp: c },
      });
    }
    if (pattern === 2) {
      const a = r(3, 6);
      return makeEquation(`eq_${solvedCount}`, 3, base, {
        kind: 'mul',
        left: { kind: 'pow', base, exp: a },
        right: { kind: 'pow', base, exp: -a },
      });
    }
    const a = -r(2, 3), b = r(2, 3), c = r(2, 7);
    return makeEquation(`eq_${solvedCount}`, 3, base, {
      kind: 'mul',
      left: { kind: 'nested', inner: { kind: 'pow', base, exp: a }, exp: b },
      right: { kind: 'pow', base, exp: c },
    });
  }

  // Tier 4 Master Quantum Circuits
  const pattern = solvedCount % 3;
  if (pattern === 0) {
    const a = r(2, 3), b = r(2, 3), c = r(2, 3), d = r(3, 7);
    return makeEquation(`eq_${solvedCount}`, 4, base, {
      kind: 'div',
      num: {
        kind: 'nested',
        inner: { kind: 'mul', left: { kind: 'pow', base, exp: a }, right: { kind: 'pow', base, exp: b } },
        exp: c,
      },
      den: { kind: 'pow', base, exp: d },
    });
  }
  if (pattern === 1) {
    const a = -r(2, 3), b = -r(2, 3), c = r(2, 5);
    return makeEquation(`eq_${solvedCount}`, 4, base, {
      kind: 'div',
      num: { kind: 'nested', inner: { kind: 'pow', base, exp: a }, exp: b },
      den: { kind: 'pow', base, exp: c },
    });
  }
  const a = r(3, 6), b = -r(1, 3), c = -(a - b);
  return makeEquation(`eq_${solvedCount}`, 4, base, {
    kind: 'mul',
    left: { kind: 'div', num: { kind: 'pow', base, exp: a }, den: { kind: 'pow', base, exp: b } },
    right: { kind: 'pow', base, exp: c },
  });
}
