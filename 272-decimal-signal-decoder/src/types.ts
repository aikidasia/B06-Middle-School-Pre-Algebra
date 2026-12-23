export type GameScreen = 'title' | 'playing' | 'overload' | 'shift_complete' | 'gameover';

export interface SignalAnalysis {
  numerator: number;
  denominator: number;
  integerPart: number;
  initialRemainder: number;
  isTerminating: boolean;
  /** Non-repeating fractional digits (before the repeating cycle starts). */
  nonRepeating: string;
  /** Minimal canonical repeating digit block (empty string if terminating). */
  repeating: string;
  /** 0-based index of the first digit of the repeating block, or -1 if terminating. */
  cycleStartDigitIndex: number;
  /** 0-based index of the last digit of the minimal repeating block, or -1 if terminating. */
  cycleEndDigitIndex: number;
  /** Total steps needed to either hit remainder 0 or close the first cycle. */
  minStepsToResolve: number;
}

export interface SignalDef {
  id: string;
  numerator: number;
  denominator: number;
  shift: number;
  bandMhz: number;
  callsign: string;
  analysis: SignalAnalysis;
}

export interface DivisionStep {
  /** 0-based fractional digit index. */
  index: number;
  /** Remainder entering this step (before multiplying by 10). */
  incomingRemainder: number;
  /** incomingRemainder * 10 */
  dividend: number;
  /** Quotient digit computed at this step (0-9). */
  digit: number;
  /** digit * denominator */
  product: number;
  /** Remainder after subtraction: dividend - product. */
  remainder: number;
  /** True if remainder === 0. */
  isZero: boolean;
  /** If remainder matches a prior remainder, index of the step whose incomingRemainder matched (0..index). Otherwise -1. */
  matchedStartIndex: number;
}

export interface LedgerEntry {
  fraction: string;
  integerPart: number;
  nonRepeating: string;
  repeating: string;
  isTerminating: boolean;
  points: number;
  shift: number;
  callsign: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestShift: number;
  totalDecoded: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  stability: number;
  maxStability: number;
  shift: number;
  signalIndex: number;
  signalsPerShift: number;
  streak: number;
  decodedCount: number;
  currentFraction: string;
  currentSteps: number;
  cycleDetected: boolean;
  terminated: boolean;
  vinculumStart: number | null;
  vinculumEnd: number | null;
  overloadProgress: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  stepDivision(): void;
  selectVinculum(start: number, end: number): void;
  submitTerminating(): void;
  submitRepeating(): void;
  setDialFreq(freq: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
