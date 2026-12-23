import type { Rat } from '../types';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / gcd(a, b);
}

export function rat(n: number, d = 1): Rat {
  if (d === 0) throw new Error('Division by zero in rat()');
  if (n === 0) return { n: 0, d: 1 };
  const sign = d < 0 ? -1 : 1;
  const nn = Math.round(n) * sign;
  const dd = Math.abs(Math.round(d));
  const g = gcd(nn, dd);
  return { n: nn / g, d: dd / g };
}

export function ratAdd(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function ratSub(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function ratMul(a: Rat, b: Rat): Rat {
  return rat(a.n * b.n, a.d * b.d);
}

export function ratDiv(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d, a.d * b.n);
}

export function ratNeg(a: Rat): Rat {
  return { n: -a.n, d: a.d };
}

export function ratAbs(a: Rat): Rat {
  return { n: Math.abs(a.n), d: a.d };
}

export function ratEq(a: Rat, b: Rat): boolean {
  return a.n === b.n && a.d === b.d;
}

export function ratToNumber(a: Rat): number {
  return a.n / a.d;
}

export function ratIsInt(a: Rat): boolean {
  return a.d === 1;
}

export function ratSign(a: Rat): 1 | -1 {
  return a.n < 0 ? -1 : 1;
}

/** Format a rational number cleanly, e.g. "-3", "1/2", "-2/3" */
export function ratFormat(a: Rat): string {
  const sign = a.n < 0 ? '−' : '';
  const absN = Math.abs(a.n);
  if (a.d === 1) return `${sign}${absN}`;
  return `${sign}${absN}/${a.d}`;
}

/** Format a positive rational magnitude without sign */
export function ratMagFormat(a: Rat): string {
  const absN = Math.abs(a.n);
  if (a.d === 1) return `${absN}`;
  return `${absN}/${a.d}`;
}

/** Format a single x-term (standalone, e.g. "-6x", "x", "-x", "3/2 x") */
export function formatXTerm(coef: Rat, explicitPlus = false): string {
  if (coef.n === 0) return '0';
  const sign = coef.n < 0 ? '−' : explicitPlus ? '+' : '';
  const absN = Math.abs(coef.n);
  if (coef.d === 1) {
    if (absN === 1) return `${sign}x`;
    return `${sign}${absN}x`;
  }
  return `${sign}${absN}/${coef.d}x`;
}

/** Format a constant term (standalone, e.g. "-15", "+15", "3/2") */
export function formatConstTerm(val: Rat, explicitPlus = false): string {
  if (val.n === 0) return '0';
  const sign = val.n < 0 ? '−' : explicitPlus ? '+' : '';
  return `${sign}${ratMagFormat(val)}`;
}

/** Format a full linear expression "ax + b" or "ax − b" */
export function formatLinearExpr(xCoef: Rat, cVal: Rat): string {
  const xPart = formatXTerm(xCoef, false);
  if (cVal.n === 0) return xPart;
  const op = cVal.n < 0 ? ' − ' : ' + ';
  return `${xPart}${op}${ratMagFormat(cVal)}`;
}

/** Format a factored expression "a(bx + c)" */
export function formatFactoredExpr(mult: Rat, innerX: Rat, innerC: Rat): string {
  return `${ratFormat(mult)}(${formatLinearExpr(innerX, innerC)})`;
}

/** Deduplicate and sort positive rational magnitudes ascending */
export function uniqueSortedMags(list: Rat[]): Rat[] {
  const out: Rat[] = [];
  for (const item of list) {
    const m = ratAbs(item);
    if (m.n === 0) continue;
    if (!out.some((existing) => ratEq(existing, m))) {
      out.push(m);
    }
  }
  out.sort((a, b) => ratToNumber(a) - ratToNumber(b));
  return out;
}
