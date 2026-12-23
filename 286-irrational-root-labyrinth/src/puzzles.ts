import type { ChamberSpec, RootKind, RootPuzzleSpec } from './types';

function makeRootPuzzle(
  id: string,
  kind: RootKind,
  radicand: number,
  minInt: number,
  maxInt: number,
): RootPuzzleSpec {
  const trueValue = kind === 'square' ? Math.sqrt(radicand) : Math.cbrt(radicand);
  const intLow = Math.floor(trueValue);
  const intHigh = intLow + 1;
  const tenthLow = Math.floor(trueValue * 10) / 10;
  const tenthHigh = Math.round((tenthLow + 0.1) * 10) / 10;
  const symbol = kind === 'square' ? '√' : '³√';
  return {
    id,
    kind,
    radicand,
    label: `${symbol}${radicand}`,
    trueValue,
    minInt,
    maxInt,
    intLow,
    intHigh,
    tenthLow,
    tenthHigh,
  };
}

export function evalPower(value: number, kind: RootKind): number {
  return kind === 'square' ? value * value : value * value * value;
}

export function formatPowerEq(value: number, kind: RootKind, isTenths: boolean): string {
  const vStr = isTenths ? value.toFixed(1) : String(Math.round(value));
  const pow = evalPower(value, kind);
  const pStr = isTenths
    ? (kind === 'square' ? pow.toFixed(2) : pow.toFixed(3))
    : String(Math.round(pow));
  const exp = kind === 'square' ? '²' : '³';
  return `${vStr}${exp} = ${pStr}`;
}

export const CHAMBERS: ChamberSpec[] = [
  {
    index: 0,
    name: 'Chamber 1: Hall of Squares',
    subtitle: 'Trap square roots between consecutive integers and tenths, and sort ancient vault runes.',
    worldWidth: 2600,
    spawnX: 220,
    exitX: 2360,
    doors: [
      {
        x: 780,
        type: 'root',
        rootPuzzle: makeRootPuzzle('c1_sqrt50', 'square', 50, 2, 12),
      },
      {
        x: 1360,
        type: 'vault',
        vaultPuzzle: {
          id: 'c1_vault1',
          title: 'Hall of Fractions Vault',
          items: [
            {
              label: '3/4',
              isRational: true,
              explanation: '3/4 is a ratio of two integers (0.75) — Rational!',
            },
            {
              label: '√11',
              isRational: false,
              explanation: '11 is not a perfect square, so √11 is non-repeating — Irrational!',
            },
            {
              label: '0.333...',
              isRational: true,
              explanation: '0.333... is a repeating decimal equal to 1/3 — Rational!',
            },
          ],
        },
      },
      {
        x: 1920,
        type: 'root',
        rootPuzzle: makeRootPuzzle('c1_sqrt20', 'square', 20, 0, 10),
      },
    ],
    golems: [
      { x: 1080, minX: 860, maxX: 1290, patrolSpeed: 72, chaseSpeed: 215 },
      { x: 1650, minX: 1430, maxX: 1850, patrolSpeed: 78, chaseSpeed: 220 },
    ],
  },
  {
    index: 1,
    name: 'Chamber 2: Vault of Cubes',
    subtitle: 'Wield cube-volume brackets for ³√30 and classify perfect roots vs. irrationals.',
    worldWidth: 2700,
    spawnX: 220,
    exitX: 2460,
    doors: [
      {
        x: 800,
        type: 'root',
        rootPuzzle: makeRootPuzzle('c2_cbrt30', 'cube', 30, 0, 8),
      },
      {
        x: 1400,
        type: 'vault',
        vaultPuzzle: {
          id: 'c2_vault1',
          title: 'Perfect Root Vault',
          items: [
            {
              label: '√16',
              isRational: true,
              explanation: '√16 = 4, an exact integer — Rational!',
            },
            {
              label: 'π',
              isRational: false,
              explanation: 'π = 3.14159... never terminates or repeats — Irrational!',
            },
            {
              label: '³√8',
              isRational: true,
              explanation: '³√8 = 2 because 2³ = 8 — Rational!',
            },
            {
              label: '³√25',
              isRational: false,
              explanation: '25 is not a perfect cube (between 2³=8 and 3³=27) — Irrational!',
            },
          ],
        },
      },
      {
        x: 1980,
        type: 'root',
        rootPuzzle: makeRootPuzzle('c2_sqrt75', 'square', 75, 4, 14),
      },
    ],
    golems: [
      { x: 1120, minX: 880, maxX: 1320, patrolSpeed: 84, chaseSpeed: 228 },
      { x: 1700, minX: 1480, maxX: 1910, patrolSpeed: 88, chaseSpeed: 232 },
    ],
  },
  {
    index: 2,
    name: 'Chamber 3: Sanctum of the Unbounded',
    subtitle: 'Master high-order roots like ³√100 and √110 to unseal the final ancient exit.',
    worldWidth: 2800,
    spawnX: 220,
    exitX: 2540,
    doors: [
      {
        x: 820,
        type: 'root',
        rootPuzzle: makeRootPuzzle('c3_cbrt100', 'cube', 100, 1, 9),
      },
      {
        x: 1440,
        type: 'vault',
        vaultPuzzle: {
          id: 'c3_vault1',
          title: 'Unbounded Rune Vault',
          items: [
            {
              label: '0.666...',
              isRational: true,
              explanation: '0.666... is a repeating decimal equal to 2/3 — Rational!',
            },
            {
              label: '√2',
              isRational: false,
              explanation: '√2 ≈ 1.4142... is a classic irrational root — Irrational!',
            },
            {
              label: '2/3',
              isRational: true,
              explanation: '2/3 is a fraction of integers — Rational!',
            },
            {
              label: '√45',
              isRational: false,
              explanation: '45 is not a perfect square (between 6²=36 and 7²=49) — Irrational!',
            },
          ],
        },
      },
      {
        x: 2040,
        type: 'root',
        rootPuzzle: makeRootPuzzle('c3_sqrt110', 'square', 110, 6, 16),
      },
    ],
    golems: [
      { x: 1150, minX: 900, maxX: 1360, patrolSpeed: 92, chaseSpeed: 238 },
      { x: 1740, minX: 1520, maxX: 1960, patrolSpeed: 96, chaseSpeed: 242 },
    ],
  },
];
