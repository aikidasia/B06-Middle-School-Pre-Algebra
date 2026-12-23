export interface Fraction {
  num: number;
  den: number;
}

export interface MixedNumber {
  whole: number;
  remNum: number;
  remDen: number;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export type BatchPhase =
  | 'align_gauge'
  | 'invert_valve'
  | 'pouring'
  | 'result_ok'
  | 'result_err';

export interface BatchProblem {
  batchNumber: number;
  dividend: Fraction;       // Storage tank fluid level (<= 1 L)
  divisor: Fraction;        // Sample vial capacity
  lcmDen: number;           // Least common denominator
  exactQuotient: Fraction;  // Simplified exact quotient
  rawProduct: Fraction;     // Unsimplified dividend.num*divisor.den / (dividend.den*divisor.num)
  isColdSyrup: boolean;     // Higher viscosity slow-pour batch
  tier: number;
}

export interface ValveUpgradeInfo {
  level: number;
  maxLevel: number;
  flowMultiplier: number;
  nextCost: number | null;
}

export interface PersistentRecords {
  highScore: number;
  bestStreak: number;
  totalBatches: number;
}

export interface RefineryStateSnapshot {
  screen: GameScreen;
  phase: BatchPhase;
  score: number;
  lives: number;            // Remaining pressure capacity (maxPressure - pressure)
  pressure: number;
  maxPressure: number;
  credits: number;
  streak: number;
  batchNumber: number;
  batchesCleared: number;
  valveLevel: number;
  commonDen: number;
  gaugeAligned: boolean;
  valveInverted: boolean;
  quotientNum: number;
  quotientDen: number;
  isColdSyrup: boolean;
  pourProgress: number;
  dividend: Fraction;
  divisor: Fraction;
  exactQuotient: Fraction;
  player: {
    valveLevel: number;
    pressure: number;
    credits: number;
  };
}

export interface GameHandle {
  state: RefineryStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restartGame(): void;
  setCommonDen(den: number): void;
  invertValve(): void;
  setQuotient(num: number, den: number): void;
  triggerPour(): void;
  buyUpgrade(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
