import type { LevelConfig, RationalUnit } from './types';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Format an integer count of rational units (e.g., 3 units of 1/4 -> "+3/4" or "0.75")
 */
export function formatUnits(units: number, unit: RationalUnit, showPlus = true): string {
  if (units === 0) return '0';
  const sign = units > 0 ? (showPlus ? '+' : '') : '−';
  const absNum = Math.abs(units * unit.num);
  const den = unit.den;

  if (unit.format === 'int') {
    return `${sign}${absNum / den}`;
  }

  if (unit.format === 'dec') {
    const val = absNum / den;
    // Clean decimal representation without trailing zeroes
    const str = Number(val.toFixed(4)).toString();
    return `${sign}${str}`;
  }

  // Fraction format (simplified)
  const g = gcd(absNum, den);
  const sNum = absNum / g;
  const sDen = den / g;
  if (sDen === 1) {
    return `${sign}${sNum}`;
  }
  return `${sign}${sNum}/${sDen}`;
}

export function formatUnitLabel(unit: RationalUnit): string {
  if (unit.format === 'int') return `${unit.num}`;
  if (unit.format === 'dec') return Number((unit.num / unit.den).toFixed(4)).toString();
  const g = gcd(unit.num, unit.den);
  return `${unit.num / g}/${unit.den / g}`;
}

export function formatChipText(sign: 1 | -1, unit: RationalUnit): string {
  const s = sign > 0 ? '+' : '−';
  return `${s}${formatUnitLabel(unit)}`;
}

const U_INT: RationalUnit = { num: 1, den: 1, format: 'int' };
const U_HALF_DEC: RationalUnit = { num: 1, den: 2, format: 'dec' };
const U_QTR_DEC: RationalUnit = { num: 1, den: 4, format: 'dec' };
const U_QTR_FRAC: RationalUnit = { num: 1, den: 4, format: 'frac' };

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    sectorName: 'Sector 01',
    category: 'Integer Addition',
    expression: '3 + (−2)',
    unit: U_INT,
    startUnits: 3,
    op: 'add',
    operandUnits: -2,
    targetUnits: 1,
    prompt: 'Add 2 negative (−1) ions, annihilate opposite pairs, then predict & Stabilize.',
    hint: 'Click "Add −1" twice, press "Annihilate Pairs" (or drag + and − together), set Net Charge to +1, and click Stabilize.',
    takeaway: '2 positive and 2 negative ions canceled as zero-pairs, leaving +1 net charge.',
  },
  {
    id: 2,
    sectorName: 'Sector 02',
    category: 'Integer Addition',
    expression: '−4 + 1',
    unit: U_INT,
    startUnits: -4,
    op: 'add',
    operandUnits: 1,
    targetUnits: -3,
    prompt: 'Add 1 positive (+1) ion, cancel the zero-pair, and stabilize the net charge.',
    hint: 'Start with 4 negative ions. Add 1 positive (+1) ion, cancel 1 zero-pair, and predict −3.',
    takeaway: 'Adding +1 cancels one negative ion, moving −4 up to −3.',
  },
  {
    id: 3,
    sectorName: 'Sector 03',
    category: 'Integer Subtraction',
    expression: '−3 − (−1)',
    unit: U_INT,
    startUnits: -3,
    op: 'sub',
    operandUnits: -1,
    targetUnits: -2,
    prompt: 'Extract 1 negative (−1) ion using Extract Mode or by dragging it to the right port.',
    hint: 'Toggle "Extract Mode" (or drag a −1 ion into the right Extraction Port) to remove 1 negative ion. Predict −2.',
    takeaway: 'Pulling out a negative ion makes the chamber less negative: −3 − (−1) = −2.',
  },
  {
    id: 4,
    sectorName: 'Sector 04',
    category: 'Zero-Pair Lab',
    expression: '2 − (−3)',
    unit: U_INT,
    startUnits: 2,
    op: 'sub',
    operandUnits: -3,
    targetUnits: 5,
    prompt: 'Need to remove 3 (−1) ions, but none are here! Spawn 3 Zero-Pairs (±), then extract the 3 (−1) ions.',
    hint: 'Click "Zero-Pair (±)" 3 times (net charge stays +2). Then extract all 3 negative (−1) ions. Count the +1 ions left: +5!',
    takeaway: 'Removing 3 negatives from zero-pairs left 3 extra positives behind: 2 − (−3) = 2 + 3 = +5!',
    highlightZeroPair: true,
  },
  {
    id: 5,
    sectorName: 'Sector 05',
    category: 'Zero-Pair Lab',
    expression: '−2 − 3',
    unit: U_INT,
    startUnits: -2,
    op: 'sub',
    operandUnits: 3,
    targetUnits: -5,
    prompt: 'Subtract 3 positive (+1) ions. Spawn Zero-Pairs (±) so you have (+1) ions to extract!',
    hint: 'Spawn 3 Zero-Pairs (±), then extract the 3 positive (+1) ions. You are left with 5 negative ions (−5).',
    takeaway: 'Subtracting +3 is the same as adding −3: −2 − 3 = −5.',
    highlightZeroPair: true,
  },
  {
    id: 6,
    sectorName: 'Sector 06',
    category: 'Decimal Addition',
    expression: '−1.5 + 2.5',
    unit: U_HALF_DEC,
    startUnits: -3,
    op: 'add',
    operandUnits: 5,
    targetUnits: 2,
    prompt: 'Each chip is 0.5. Add +2.5 (five +0.5 ions), cancel zero-pairs, and predict the net charge.',
    hint: 'Add five (+0.5) ions, annihilate the 3 zero-pairs, and two (+0.5) ions remain = +1.',
    takeaway: 'Three 0.5 zero-pairs canceled out, leaving two +0.5 ions = +1.',
  },
  {
    id: 7,
    sectorName: 'Sector 07',
    category: 'Decimal Subtraction',
    expression: '1.5 − (−0.5)',
    unit: U_HALF_DEC,
    startUnits: 3,
    op: 'sub',
    operandUnits: -1,
    targetUnits: 4,
    prompt: 'Subtract −0.5! Spawn a Zero-Pair (±) of 0.5 chips, then extract the (−0.5) ion.',
    hint: 'Click "Zero-Pair (±)" once, extract the −0.5 ion, and four +0.5 ions remain = +2.',
    takeaway: 'Subtracting −0.5 increases the charge by +0.5: 1.5 − (−0.5) = +2.',
    highlightZeroPair: true,
  },
  {
    id: 8,
    sectorName: 'Sector 08',
    category: 'Decimal Mastery',
    expression: '−0.5 − (−1.25)',
    unit: U_QTR_DEC,
    startUnits: -2,
    op: 'sub',
    operandUnits: -5,
    targetUnits: 3,
    prompt: 'Each chip is 0.25. Remove 5 (−0.25) ions—spawn 3 Zero-Pairs (±) to supply the extra negatives!',
    hint: 'You already have 2 (−0.25) ions. Spawn 3 Zero-Pairs (±) to get 5 total (−0.25) ions, then extract all 5 negatives. Remaining: +0.75.',
    takeaway: 'Extracting 5 negative quarters left 3 positive quarters behind: −0.5 − (−1.25) = +0.75.',
    highlightZeroPair: true,
  },
  {
    id: 9,
    sectorName: 'Sector 09',
    category: 'Fraction Addition',
    expression: '1/2 + (−3/4)',
    unit: U_QTR_FRAC,
    startUnits: 2,
    op: 'add',
    operandUnits: -3,
    targetUnits: -1,
    prompt: 'Chamber holds 1/2 (two +1/4 ions). Add −3/4 (three −1/4 ions) and annihilate pairs.',
    hint: 'Add three (−1/4) ions, annihilate 2 zero-pairs, and one (−1/4) ion remains: −1/4.',
    takeaway: '2/4 + (−3/4) leaves one negative quarter: −1/4.',
  },
  {
    id: 10,
    sectorName: 'Sector 10',
    category: 'Fraction Mastery',
    expression: '−1/4 − (−3/4)',
    unit: U_QTR_FRAC,
    startUnits: -1,
    op: 'sub',
    operandUnits: -3,
    targetUnits: 2,
    prompt: 'Final Sector! Remove three (−1/4) ions by spawning 2 Zero-Pairs (±) and extracting all negatives.',
    hint: 'Spawn 2 Zero-Pairs (±), extract all 3 (−1/4) ions, and two (+1/4) ions remain = +1/2!',
    takeaway: '−1/4 − (−3/4) = −1/4 + 3/4 = +2/4 = +1/2. Reactor fully stabilized!',
    highlightZeroPair: true,
  },
];
