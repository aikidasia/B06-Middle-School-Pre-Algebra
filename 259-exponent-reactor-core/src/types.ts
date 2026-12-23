export type GameScreen = 'title' | 'playing' | 'gameover';

export type CheckMode = 'exponent' | 'prime';

export interface ExponentChallenge {
  mode: 'exponent';
  target: number;
  allowExpOneOrZero: boolean;
  hintText: string;
  canonicalBase: number;
  canonicalExp: number;
}

export interface PrimeTerm {
  base: number;
  exp: number;
}

export interface PrimeChallenge {
  mode: 'prime';
  factors: number[]; // e.g., [2, 2, 3, 3, 3]
  terms: PrimeTerm[]; // e.g., [{base: 2, exp: 2}, {base: 3, exp: 3}]
  product: number;
  slotCount: number;
}

export type Challenge = ExponentChallenge | PrimeChallenge;

export interface PrimeSlot {
  base: number;
  exp: number;
}

export interface FeedbackState {
  kind: 'none' | 'ok' | 'warn' | 'stall';
  message: string;
  timer: number;
}

export interface ReactorState {
  screen: GameScreen;
  score: number;
  bestScore: number;
  stage: number;
  checksCleared: number;
  streak: number;
  overdrive: number; // 1..4
  heat: number; // 0..100
  lives: number; // 1 while active, 0 on overheat
  base: number;
  exp: number;
  primeSlots: PrimeSlot[];
  challenge: Challenge;
  stallTimer: number;
  resonanceTimer: number;
  driftFlashTimer: number;
  muted: boolean;
  feedback: FeedbackState;
  player: {
    base: number;
    exp: number;
    heat: number;
    overdrive: number;
  };
}

export interface GameHandle {
  state: ReactorState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restartGame(): void;
  setBase(v: number): void;
  setExp(v: number): void;
  setPrimeSlot(index: number, base: number, exp: number): void;
  submitCurrent(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
