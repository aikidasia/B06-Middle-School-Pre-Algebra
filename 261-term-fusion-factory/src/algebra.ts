import type { TermSpec, TermType } from './types';

export const TERM_ORDER: TermType[] = ['x2', 'x', 'y', 'const'];

export interface TermVisualMeta {
  type: TermType;
  name: string;
  shortName: string;
  textureKey: string;
  accentHex: number;
  accentCss: string;
  /** Target display width/height in 1280x720 virtual pixels */
  displayW: number;
  displayH: number;
  /** Hit radius for magnetic proximity */
  radius: number;
}

export const TERM_META: Record<TermType, TermVisualMeta> = {
  x2: {
    type: 'x2',
    name: 'x² Plate',
    shortName: 'x²',
    textureKey: 'tile_x2',
    accentHex: 0x00e5d4,
    accentCss: '#00e5d4',
    displayW: 94,
    displayH: 94,
    radius: 52,
  },
  x: {
    type: 'x',
    name: 'x Rod',
    shortName: 'x',
    textureKey: 'tile_x',
    accentHex: 0xffb32c,
    accentCss: '#ffb32c',
    displayW: 132,
    displayH: 48,
    radius: 54,
  },
  y: {
    type: 'y',
    name: 'y Hex',
    shortName: 'y',
    textureKey: 'tile_y',
    accentHex: 0xd066ff,
    accentCss: '#d066ff',
    displayW: 84,
    displayH: 94,
    radius: 50,
  },
  const: {
    type: 'const',
    name: 'Unit Cube',
    shortName: '1',
    textureKey: 'tile_const',
    accentHex: 0xff6e4a,
    accentCss: '#ff6e4a',
    displayW: 68,
    displayH: 68,
    radius: 40,
  },
};

export function formatTerm(type: TermType, coeff: number): string {
  if (coeff === 0) return '0';
  if (type === 'const') return `${coeff}`;
  const symbol = type === 'x2' ? 'x²' : type;
  if (coeff === 1) return symbol;
  if (coeff === -1) return `-${symbol}`;
  return `${coeff}${symbol}`;
}

export function formatExpression(terms: TermSpec[], preserveOrder = false): string {
  const filtered = terms.filter((t) => t.coeff !== 0);
  if (filtered.length === 0) return '0';

  const ordered = preserveOrder
    ? filtered
    : [...filtered].sort((a, b) => TERM_ORDER.indexOf(a.type) - TERM_ORDER.indexOf(b.type));

  return ordered
    .map((term, idx) => {
      const absCoeff = Math.abs(term.coeff);
      const positiveText = formatTerm(term.type, absCoeff);
      if (idx === 0) {
        return term.coeff < 0 ? `-${positiveText}` : positiveText;
      }
      return term.coeff < 0 ? ` - ${positiveText}` : ` + ${positiveText}`;
    })
    .join('');
}

export function computeTargetTerms(terms: TermSpec[]): TermSpec[] {
  const totals: Record<TermType, number> = { x2: 0, x: 0, y: 0, const: 0 };
  for (const t of terms) {
    totals[t.type] += t.coeff;
  }
  const result: TermSpec[] = [];
  for (const type of TERM_ORDER) {
    if (totals[type] !== 0) {
      result.push({ type, coeff: totals[type] });
    }
  }
  return result;
}

export function countRemainingMerges(terms: TermSpec[]): number {
  const counts: Record<TermType, number> = { x2: 0, x: 0, y: 0, const: 0 };
  for (const t of terms) {
    counts[t.type] += 1;
  }
  let merges = 0;
  for (const type of TERM_ORDER) {
    if (counts[type] > 1) {
      merges += counts[type] - 1;
    }
  }
  return merges;
}

export function isFullySimplified(terms: TermSpec[]): boolean {
  return countRemainingMerges(terms) === 0;
}

export function getUnlikeReason(a: TermType, b: TermType): string {
  const pair = new Set<TermType>([a, b]);
  if (pair.has('x2') && pair.has('x')) {
    return 'x² plates and x rods have different exponents!';
  }
  if (pair.has('x') && pair.has('y')) {
    return 'x rods and y hexes are different variables!';
  }
  if (pair.has('x2') && pair.has('y')) {
    return 'x² plates and y hexes are different variables!';
  }
  if (pair.has('const')) {
    const other = a === 'const' ? b : a;
    return `Unit cubes (constants) cannot fuse with ${TERM_META[other].shortName} terms!`;
  }
  return 'Only matching shapes with the same variable and power can fuse!';
}
