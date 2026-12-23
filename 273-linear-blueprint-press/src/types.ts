export interface Rat {
  /** Numerator (signed integer) */
  n: number;
  /** Denominator (strictly positive integer, gcd(|n|, d) === 1) */
  d: number;
}

export type PuzzleType = 'expand' | 'factor';
export type ShiftMode = 'mixed' | 'expand' | 'factor';
export type ScreenState = 'title' | 'playing' | 'gameover';

export interface ExpandPuzzle {
  id: string;
  type: 'expand';
  orderNumber: number;
  label: string;
  /** Outer multiplier a in a(bx + c) */
  multiplier: Rat;
  /** Inner x coefficient b */
  innerX: Rat;
  /** Inner constant c */
  innerC: Rat;
  /** Expected expanded x coefficient a*b */
  targetX: Rat;
  /** Expected expanded constant a*c */
  targetC: Rat;
  /** Positive candidate magnitudes for Term 1 stepper */
  magOptions1: Rat[];
  /** Positive candidate magnitudes for Term 2 stepper */
  magOptions2: Rat[];
  /** Initial uncalibrated value shown in Term 1 */
  initSign1: 1 | -1;
  initMagIdx1: number;
  /** Initial uncalibrated value shown in Term 2 */
  initSign2: 1 | -1;
  initMagIdx2: number;
}

export interface FactorPuzzle {
  id: string;
  type: 'factor';
  orderNumber: number;
  label: string;
  /** Original expanded x coefficient */
  origX: Rat;
  /** Original expanded constant */
  origC: Rat;
  /** Canonical positive GCF magnitude (both +gcf and -gcf accepted if valid, or specific sign preference) */
  targetGcf: Rat;
  /** Whether negative GCF is preferred/canonical (e.g. leading negative term) */
  preferNegative: boolean;
  /** Positive candidate magnitudes on the GCF extractor slider */
  candidateMagnitudes: Rat[];
  /** Initial slider index */
  initMagIdx: number;
}

export type Puzzle = ExpandPuzzle | FactorPuzzle;

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestShipped: number;
  bestStreak: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  pressure: number;
  orderNumber: number;
  shipped: number;
  streak: number;
  highScore: number;
  mode: ShiftMode;
  puzzleType: PuzzleType | null;
  puzzleLabel: string;
  player: {
    puckProgress: number;
    term1Reached: boolean;
    term2Reached: boolean;
    locked: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift?: (mode?: ShiftMode) => void;
  solveCurrent?: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
